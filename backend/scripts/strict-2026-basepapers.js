require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const REPORT = path.join(__dirname, '..', 'reports', 'strict-2026-basepapers-report.json');
const DELAY_MS = 2000;
const FORCE = process.argv.includes('--force');
const LIMIT = Number((process.argv.find((a) => a.startsWith('--limit=')) || '').split('=')[1] || 0) || 0;

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
function clean(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
function norm(s) { return clean(s).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
const STOP = new Set(['the','and','for','with','using','based','system','project','from','that','this','via','into','through','under','over','between','smart','approach','method','analysis','design','implementation','detection','monitoring','management','prediction','classification','recognition','identification','control','application','applications','review','study','framework','model','network','networks','data','ieee','research','paper','proposed','novel','enhanced','efficient']);
function tokens(s) { return new Set(norm(s).split(' ').filter((t) => t.length > 2 && !STOP.has(t))); }
function jaccard(a, b) { const A = tokens(a), B = tokens(b); if (!A.size || !B.size) return 0; let inter = 0; for (const t of A) if (B.has(t)) inter++; return inter / (A.size + B.size - inter); }

function reconstructAbstract(inv) {
  if (!inv || typeof inv !== 'object') return '';
  const entries = [];
  for (const [word, positions] of Object.entries(inv)) {
    if (!Array.isArray(positions)) continue;
    for (const p of positions) entries[p] = word;
  }
  return entries.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim().slice(0, 4000);
}

function buildQuery(text) {
  return clean(text).replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter((w) => w.length > 2).slice(0, 12).join(' ');
}

function is2026(work) { return Number(work.publication_year) === 2026; }

function scoreCandidate(project, work) {
  const title = clean(work.display_name || work.title);
  const pt = clean(project.title);
  const domain = clean(project.domain_name || project.department_name || '');
  const tech = clean(project.technology || '');
  const titleSim = jaccard(pt, title);
  let score = titleSim * 70;
  const domainTokens = tokens(`${domain} ${tech}`);
  const conceptText = (work.concepts || []).slice(0, 12).map((c) => c.display_name).join(' ');
  const workTokens = tokens(`${title} ${conceptText}`);
  let overlap = 0; for (const t of domainTokens) if (workTokens.has(t)) overlap++;
  score += Math.min(18, overlap * 3);
  if (work.doi) score += 5;
  const type = clean(work.type_crossref || work.type || '').toLowerCase();
  if (/article|proceedings|conference|journal|review/.test(type)) score += 4;
  if (work.primary_location?.source?.display_name) score += 3;
  if (titleSim < 0.04 && overlap < 2) score -= 25;
  return { score, titleSim, overlap };
}

function pickPdf(work) {
  const locs = [work.best_oa_location, work.primary_location, ...(work.locations || [])].filter(Boolean);
  for (const loc of locs) { const pdf = clean(loc.pdf_url); if (/^https?:\/\//i.test(pdf)) return pdf; }
  return '';
}

function formatCitation(work, authors, year, venue, doi) {
  const t = clean(work.display_name || work.title);
  const a = authors || 'Unknown authors';
  const v = venue ? ` ${venue}.` : '';
  const y = year ? ` (${year}).` : '';
  const d = doi ? ` https://doi.org/${doi.replace(/^https?:\/\/doi\.org\//i, '')}` : '';
  return `${a}${y} ${t}.${v}${d}`.replace(/\s+/g, ' ').trim();
}

async function searchOpenAlex(query, perPage = 10) {
  const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&filter=publication_year:2026&per-page=${perPage}&sort=relevance_score:desc&mailto=ieee-projects-madurai@example.com`;
  let lastErr;
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'IEEEProjectsMadurai/1.0 (strict 2026 matching)' } });
      if (res.status === 429 || res.status >= 500) {
        lastErr = new Error(`OpenAlex ${res.status}`);
        await sleep(1500 * (attempt + 1));
        continue;
      }
      if (!res.ok) throw new Error(`OpenAlex ${res.status}`);
      const data = await res.json();
      return (Array.isArray(data.results) ? data.results : []).filter(is2026);
    } catch (e) {
      lastErr = e;
      await sleep(1000 * (attempt + 1));
    }
  }
  throw lastErr || new Error('OpenAlex search failed');
}

function crossrefYear(item) {
  const parts = item?.published?.['date-parts']?.[0] || item?.['published-print']?.['date-parts']?.[0] || item?.['published-online']?.['date-parts']?.[0];
  return Array.isArray(parts) ? Number(parts[0]) : NaN;
}

function normalizeCrossref(item) {
  const year = crossrefYear(item);
  const doi = clean(item.DOI || '');
  const title = clean(Array.isArray(item.title) ? item.title[0] : item.title);
  if (!title || year !== 2026) return null;
  const authors = (item.author || []).map((a) => clean([a.given, a.family].filter(Boolean).join(' '))).filter(Boolean);
  const venue = clean(Array.isArray(item['container-title']) ? item['container-title'][0] : item['container-title']);
  const publisher = clean(item.publisher || '');
  const url = doi ? `https://doi.org/${doi}` : clean(item.URL || '');
  const abstract = clean(String(item.abstract || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).slice(0, 4000);
  return {
    publication_year: 2026,
    display_name: title,
    doi: doi ? `https://doi.org/${doi}` : '',
    primary_location: { landing_page_url: url, source: { display_name: venue, host_organization_name: publisher }, pdf_url: null },
    best_oa_location: null,
    locations: [],
    authorships: authors.map((name) => ({ author: { display_name: name } })),
    concepts: (item.subject || []).slice(0, 10).map((s) => ({ display_name: s, score: 0.5 })),
    type_crossref: clean(item.type || ''),
    cited_by_count: Number(item['is-referenced-by-count'] || 0),
    abstract_inverted_index: null,
    __abstract: abstract,
    __source: 'crossref',
  };
}

async function searchCrossref(query, rows = 10) {
  const url = `https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(query)}&filter=from-pub-date:2026-01-01,until-pub-date:2026-12-31&rows=${rows}&sort=relevance&mailto=ieee-projects-madurai@example.com`;
  let lastErr;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'IEEEProjectsMadurai/1.0 (mailto:ieee-projects-madurai@example.com)' } });
      if (res.status === 429 || res.status >= 500) { lastErr = new Error(`Crossref ${res.status}`); await sleep(1500 * (attempt + 1)); continue; }
      if (!res.ok) throw new Error(`Crossref ${res.status}`);
      const data = await res.json();
      const items = data?.message?.items || [];
      return items.map(normalizeCrossref).filter(Boolean).filter(is2026);
    } catch (e) { lastErr = e; await sleep(1000 * (attempt + 1)); }
  }
  throw lastErr || new Error('Crossref search failed');
}

async function search2026Works(query, perPage = 10) {
  let works = [];
  try { works = await searchOpenAlex(query, perPage); } catch (e) { /* fallback below */ }
  if (works.length > 0) return works;
  try { works = await searchCrossref(query, perPage); } catch (e) { /* return empty */ }
  return works;
}

function slugify(v) { return clean(v).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 180); }

function makeAlignedContent(project, paper, work) {
  const paperTitle = clean(work.display_name || work.title);
  const domain = clean(project.domain_name || project.department_name || 'Engineering');
  const tech = clean(project.technology) || 'Python, Machine Learning, Web Technologies';
  const short = paperTitle.length > 120 ? paperTitle.slice(0, 117) + '...' : paperTitle;
  const title = paperTitle.length > 180 ? paperTitle.slice(0, 177) + '...' : paperTitle;
  const pAbstract = clean(paper.abstract) || '';
  const lower = title.toLowerCase();
  const content = {
    title,
    slug: slugify(`${title}-${project.project_code || project.id}`),
    short_description: `A 2026 ${domain} final-year project aligned with verified research: ${short}.`,
    description: `${title} is a ${domain} final-year project based on a verified 2026 research publication. The project adapts the paper's research problem and methodology into a practical, student-implementable system using ${tech}.`,
    abstract: `${title} is an academic ${domain} project derived from a verified 2026 research paper. ${pAbstract ? `Based on the paper abstract, the work addresses: ${pAbstract.slice(0, 500)} ` : ''}The proposed student project implements the core problem, methodology, and evaluation workflow in a practical environment using ${tech}. The expected outcome is a functional prototype with documented results, analysis, and future scope aligned with the 2026 research direction.`,
    introduction: `${title} is developed as a final-year ${domain} project inspired by verified 2026 research. It translates current research findings into an implementable academic system.`,
    problem_statement: `The research problem addressed by ${lower} requires an efficient, accurate, and practical solution. Existing approaches may have limitations in performance, scalability, usability, or evaluation, creating the need for an improved implementation.`,
    existing_system: `Existing systems related to ${lower} often rely on traditional methods, limited datasets, manual workflows, or incomplete evaluation. These limitations reduce reliability and practical adoption.`,
    disadvantages: `• Limited accuracy or performance in complex scenarios\n• Manual or fragmented workflows\n• Insufficient scalability and monitoring\n• Lack of modern evaluation or automation\n• Difficulty adapting to real-world requirements`,
    proposed_system: `The proposed system implements the core idea of ${title} using ${tech}. It provides a modular workflow for data/input handling, processing/modeling, evaluation, and result visualization suitable for final-year demonstration.`,
    objectives: `• To study the verified 2026 research paper and identify the core problem\n• To design a practical system architecture for ${lower}\n• To implement the proposed methodology using suitable technologies\n• To evaluate performance using appropriate metrics\n• To document results, limitations, and future enhancements`,
    implementation_methodology: `The project follows requirement study from the verified 2026 paper, system design, data/preprocessing setup, module implementation, integration, testing, and result evaluation. Metrics and outputs are documented for academic review.`,
    system_architecture: `The architecture includes input/data layer, preprocessing/feature layer, core algorithm/model or business logic layer, evaluation/reporting layer, and user interface/dashboard layer.`,
    modules: `• Input/Data Acquisition Module\n• Preprocessing and Feature Engineering Module\n• Core Algorithm / Model Module\n• Evaluation and Metrics Module\n• Visualization / Report Module`,
    module_description: `Input/Data Acquisition Module: Collects and manages inputs required for the project.\nPreprocessing and Feature Engineering Module: Cleans, transforms, and prepares data.\nCore Algorithm / Model Module: Implements the main methodology inspired by the 2026 paper.\nEvaluation and Metrics Module: Measures performance and validates outputs.\nVisualization / Report Module: Presents results, logs, and reports for users and evaluators.`,
    technologies_detail: `• Domain: ${domain}\n• Core Technologies: ${tech}\n• Implementation: Python/JavaScript as applicable\n• Database/Storage: MySQL/CSV/File storage as needed\n• Tools: VS Code, Git, Browser`,
    software_requirements: `• Windows 10/11 or Ubuntu\n• Python 3.10+ / Node.js 18+ as required\n• VS Code and Git\n• Database/browser tools as needed`,
    hardware_requirements: `• Intel i3/i5 processor or equivalent\n• 8 GB RAM minimum (16 GB recommended for ML/DL)\n• 20 GB free disk space\n• GPU optional for deep learning training`,
    advantages: `• Based on verified 2026 research direction\n• Practical and implementable for final-year students\n• Modular and extensible architecture\n• Supports evaluation and documentation\n• Improves understanding of current research trends`,
    applications: `• Final-year academic project implementation\n• Research prototype and lab demonstration\n• Domain-specific practical solution development\n• Basis for further research/publication work`,
    future_scope: `• Extend with larger real-world datasets\n• Improve model/performance optimization\n• Add deployment-ready API/cloud support\n• Enhance security, monitoring, and user experience`,
    conclusion: `${title} provides a practical final-year implementation aligned with verified 2026 research. The system demonstrates the core methodology, evaluates results, and offers a strong foundation for future enhancement and real-world adaptation.`,
  };
  return content;
}

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });
  const report = { startedAt: new Date().toISOString(), force: FORCE, total: 0, already2026: 0, matchedSameTitle: 0, retitled: 0, failed: 0, errors: [], updates: [] };
  try {
    const [rows] = await conn.query(`
      SELECT p.id,p.project_code,p.title,p.slug,p.category_id,p.department_id,p.domain_id,p.technology,p.status,
             p.base_paper_year,p.base_paper_verified,p.base_paper_doi,p.base_paper_url,p.base_paper_title,
             d.name AS domain_name, dept.name AS department_name, c.name AS category_name
      FROM projects p
      LEFT JOIN domains d ON d.id=p.domain_id
      LEFT JOIN departments dept ON dept.id=p.department_id
      LEFT JOIN categories c ON c.id=p.category_id
      WHERE p.status=1
      ORDER BY p.category_id, p.department_id, p.id
    `);
    const pending = rows.filter((p) => {
      const ok = Number(p.base_paper_verified) === 1 && String(p.base_paper_year) === '2026' && clean(p.base_paper_doi || p.base_paper_url) && clean(p.base_paper_title);
      return FORCE ? true : !ok;
    });
    const targets = LIMIT ? pending.slice(0, LIMIT) : pending;
    report.total = targets.length;
    report.alreadyCompliantSkipped = rows.length - pending.length;
    const usedKeys = new Set();
    for (const r of rows) {
      const doi = clean((r.base_paper_doi || '').replace(/^https?:\/\/doi\.org\//i, '')).toLowerCase();
      const url = clean(r.base_paper_url || '').toLowerCase();
      if (Number(r.base_paper_verified) === 1 && String(r.base_paper_year) === '2026') {
        if (doi) usedKeys.add('doi:' + doi);
        if (url) usedKeys.add('url:' + url);
      }
    }
    for (const p of targets) {
      try {
        const alreadyOk = Number(p.base_paper_verified) === 1 && String(p.base_paper_year) === '2026' && clean(p.base_paper_doi || p.base_paper_url) && clean(p.base_paper_title);
        if (alreadyOk && !FORCE) { report.already2026++; continue; }

        // 1) Try to find relevant 2026 paper for current title
        const q1 = buildQuery(`${p.title} ${p.domain_name || ''} ${p.department_name || ''}`);
        let candidates = await search2026Works(q1, 10);
        await sleep(DELAY_MS);

        const isUsable = (w) => {
          const doi = clean((w.doi || '').replace(/^https?:\/\/doi\.org\//i, '')).toLowerCase();
          const url = (doi ? `https://doi.org/${doi}` : clean(w.primary_location?.landing_page_url || '')).toLowerCase();
          if (!url) return false;
          if (doi && usedKeys.has('doi:' + doi)) return false;
          if (usedKeys.has('url:' + url)) return false;
          const year = Number(w.publication_year);
          if (year !== 2026) return false;
          return true;
        };

        let best = null, bestMeta = null;
        for (const w of candidates) {
          if (!isUsable(w)) continue;
          const m = scoreCandidate(p, w);
          if (!best || m.score > bestMeta.score) { best = w; bestMeta = m; }
        }

        let mode = 'same-title';
        const sameTitleOk = best && bestMeta.score >= 34 && (bestMeta.titleSim >= 0.08 || bestMeta.overlap >= 2);
        if (!sameTitleOk) {
          // Domain-based retitle: find relevant 2026 paper in same domain, avoid duplicates
          const domainQuery = buildQuery(`${p.domain_name || p.department_name || ''} ${p.technology || ''} research`);
          const domainCandidates = await search2026Works(domainQuery, 15);
          await sleep(DELAY_MS);
          let dbest = null, dbestMeta = null;
          const domainTokens = tokens(`${p.domain_name || ''} ${p.department_name || ''} ${p.technology || ''}`);
          for (const w of domainCandidates) {
            if (!isUsable(w)) continue;
            const wt = tokens(`${clean(w.display_name || '')} ${(w.concepts || []).slice(0, 12).map((c) => c.display_name).join(' ')}`);
            let overlap = 0; for (const t of domainTokens) if (wt.has(t)) overlap++;
            const venue = clean(w.primary_location?.source?.display_name || '');
            const doi = clean(w.doi || '');
            const dscore = Math.min(30, overlap * 6) + (doi ? 8 : 0) + (venue ? 8 : 0) + Math.min(20, (w.cited_by_count || 0) > 0 ? 10 : 0);
            const meta = { score: dscore, overlap, titleSim: 0 };
            if (overlap < 1) continue;
            if (!dbest || meta.score > dbestMeta.score) { dbest = w; dbestMeta = meta; }
          }
          if (dbest && dbestMeta.score >= 24) {
            best = dbest; bestMeta = dbestMeta; mode = 'retitle';
          } else {
            best = null; bestMeta = null;
          }
        }

        if (!best) {
          report.failed++;
          report.updates.push({ id: p.id, code: p.project_code, title: p.title, status: 'failed-no-relevant-2026-paper' });
          continue;
        }

        const doi = clean((best.doi || '').replace(/^https?:\/\/doi\.org\//i, ''));
        const url = doi ? `https://doi.org/${doi}` : clean(best.primary_location?.landing_page_url || '');
        if (!url) { report.failed++; report.updates.push({ id: p.id, code: p.project_code, status: 'failed-no-url' }); continue; }
        const authors = (best.authorships || []).map((a) => clean(a.author?.display_name)).filter(Boolean).slice(0, 10).join(', ');
        const venue = clean(best.primary_location?.source?.display_name || '');
        const publisher = clean(best.primary_location?.source?.host_organization_name || '');
        const year = '2026';
        const abstract = clean(best.__abstract || '') || reconstructAbstract(best.abstract_inverted_index);
        const keywords = (best.concepts || []).filter((c) => c.score >= 0.3).slice(0, 10).map((c) => clean(c.display_name)).filter(Boolean).join(', ');
        const type = clean(best.type_crossref || best.type || '');
        const pdfUrl = pickPdf(best);
        const paperTitle = clean(best.display_name || best.title).slice(0, 500);
        const citation = formatCitation(best, authors, year, venue, doi);
        const paper = { title: paperTitle, abstract, authors, venue, publisher, doi, url, pdfUrl, keywords, type, citation };
        const doiKey = doi.toLowerCase(); const urlKey = url.toLowerCase();
        if (doiKey) usedKeys.add('doi:' + doiKey);
        usedKeys.add('url:' + urlKey);

        let contentUpdate = {};
        if (mode === 'retitle') {
          const aligned = makeAlignedContent(p, paper, best);
          contentUpdate = {
            title: aligned.title, slug: aligned.slug, short_description: aligned.short_description, description: aligned.description,
            abstract: aligned.abstract, introduction: aligned.introduction, problem_statement: aligned.problem_statement,
            existing_system: aligned.existing_system, disadvantages: aligned.disadvantages, proposed_system: aligned.proposed_system,
            objectives: aligned.objectives, implementation_methodology: aligned.implementation_methodology, system_architecture: aligned.system_architecture,
            modules: aligned.modules, module_description: aligned.module_description, technologies_detail: aligned.technologies_detail,
            software_requirements: aligned.software_requirements, hardware_requirements: aligned.hardware_requirements,
            advantages: aligned.advantages, applications: aligned.applications, future_scope: aligned.future_scope, conclusion: aligned.conclusion,
          };
          report.retitled++;
        } else {
          report.matchedSameTitle++;
        }

        const bpFields = {
          base_paper_title: paperTitle, base_paper_authors: authors || null, base_paper_year: '2026', base_paper_journal: venue || null, base_paper_publication: venue || null,
          base_paper_publisher: publisher || null, base_paper_doi: doi || null, base_paper_abstract: abstract || null, base_paper_keywords: keywords || null, base_paper_publication_type: type || null,
          base_paper_citation: citation || null, base_paper_url: url, base_paper_pdf_url: pdfUrl || null, base_paper_verified: 1, base_paper_source: 'openalex-2026-strict',
          base_paper_summary: abstract ? abstract.slice(0, 600) : `Verified 2026 research paper relevant to ${contentUpdate.title || p.title}.`,
          base_paper_contribution: `Provides verified 2026 research background and methodology for ${contentUpdate.title || p.title}.`,
          reference_status: 'verified', reference_doi: doi || null, reference_link: url, reference_year: '2026', ieee_reference: citation,
        };

        const all = { ...contentUpdate, ...bpFields };
        const cols = Object.keys(all);
        const vals = cols.map((k) => all[k]);
        await conn.query(`UPDATE projects SET ${cols.map((c) => `${c}=?`).join(', ')} WHERE id=?`, [...vals, p.id]);
        report.updates.push({ id: p.id, code: p.project_code, oldTitle: p.title, newTitle: contentUpdate.title || p.title, mode, paperTitle, doi, url, year: '2026' });
      } catch (err) {
        report.failed++;
        report.errors.push({ id: p.id, code: p.project_code, error: err.message });
      }
      if ((report.matchedSameTitle + report.retitled + report.failed) % 25 === 0) console.log('progress', report.matchedSameTitle + report.retitled + report.failed, '/', report.total);
      await sleep(DELAY_MS);
    }

    report.finishedAt = new Date().toISOString();
    fs.mkdirSync(path.dirname(REPORT), { recursive: true });
    fs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ total: report.total, already2026: report.already2026, matchedSameTitle: report.matchedSameTitle, retitled: report.retitled, failed: report.failed, errors: report.errors.length }));
  } finally {
    await conn.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
