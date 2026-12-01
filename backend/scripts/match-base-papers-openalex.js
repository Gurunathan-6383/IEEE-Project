require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const REPORT = path.join(__dirname, '..', 'reports', 'match-base-papers-openalex-report.json');
const FORCE = process.argv.includes('--force');
const LIMIT = Number((process.argv.find(a => a.startsWith('--limit=')) || '').split('=')[1] || 0) || 0;
const DELAY_MS = 180;

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
function clean(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
function norm(s) { return clean(s).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
const STOP = new Set(['the', 'and', 'for', 'with', 'using', 'based', 'system', 'project', 'from', 'that', 'this', 'via', 'into', 'through', 'under', 'over', 'between', 'smart', 'approach', 'method', 'analysis', 'design', 'implementation', 'detection', 'monitoring', 'management', 'prediction', 'classification', 'recognition', 'identification', 'control', 'application', 'applications', 'review', 'study', 'framework', 'model', 'network', 'networks', 'data', 'ieee', 'research', 'paper', 'proposed']);
function tokens(s) { return new Set(norm(s).split(' ').filter((t) => t.length > 2 && !STOP.has(t))); }

function jaccard(a, b) {
  const A = tokens(a); const B = tokens(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter += 1;
  return inter / (A.size + B.size - inter);
}

function reconstructAbstract(inv) {
  if (!inv || typeof inv !== 'object') return '';
  const entries = [];
  for (const [word, positions] of Object.entries(inv)) {
    if (!Array.isArray(positions)) continue;
    for (const p of positions) entries[p] = word;
  }
  return entries.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim().slice(0, 4000);
}

function scoreCandidate(project, work) {
  const title = clean(work.display_name || work.title);
  const pt = clean(project.title);
  const domain = clean(project.domain_name || project.department_name || '');
  const tech = clean(project.technology || '');
  let score = 0;
  const titleSim = jaccard(pt, title);
  score += titleSim * 60;
  const domainTokens = tokens(`${domain} ${tech}`);
  const conceptText = (work.concepts || []).slice(0, 10).map((c) => c.display_name).join(' ');
  const workTokens = tokens(`${title} ${conceptText}`);
  let overlap = 0;
  for (const t of domainTokens) if (workTokens.has(t)) overlap += 1;
  score += Math.min(20, overlap * 4);
  const year = Number(work.publication_year || 0);
  if (year >= 2022) score += 8;
  else if (year >= 2019) score += 5;
  else if (year >= 2015) score += 2;
  if (work.doi) score += 4;
  const type = clean(work.type_crossref || work.type || '').toLowerCase();
  if (type.includes('article') || type.includes('proceedings') || type.includes('conference') || type.includes('journal')) score += 4;
  if (work.primary_location?.source?.display_name) score += 2;
  if (titleSim < 0.06 && overlap < 2) score -= 20;
  return { score, titleSim, overlap };
}

function buildQuery(project) {
  const title = clean(project.title).replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ').trim();
  const domain = clean(project.domain_name || '').replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ').trim();
  const words = title.split(' ').filter((w) => w.length > 2).slice(0, 12).join(' ');
  return domain ? `${words} ${domain}` : words;
}

function pickPdf(work) {
  const locs = [work.best_oa_location, work.primary_location, ...(work.locations || [])].filter(Boolean);
  for (const loc of locs) {
    const pdf = clean(loc.pdf_url || loc.pdfUrl);
    if (pdf && /^https?:\/\//i.test(pdf)) return pdf;
  }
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

async function searchOpenAlex(query) {
  const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per-page=8&sort=relevance_score:desc&mailto=ieee-projects-madurai@example.com`;
  const res = await fetch(url, { headers: { 'User-Agent': 'IEEEProjectsMadurai/1.0 (academic metadata matching; mailto:ieee-projects-madurai@example.com)' } });
  if (!res.ok) throw new Error(`OpenAlex ${res.status}`);
  const data = await res.json();
  return Array.isArray(data.results) ? data.results : [];
}

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });
  const report = { startedAt: new Date().toISOString(), force: FORCE, checked: 0, matched: 0, unverified: 0, skipped: 0, errors: [], updates: [] };
  try {
    const [rows] = await conn.query(`
      SELECT p.id,p.project_code,p.title,p.technology,p.domain_id,p.department_id,p.base_paper_verified,p.reference_status,p.base_paper_doi,p.base_paper_url,p.base_paper_title,
             d.name AS domain_name, dept.name AS department_name
      FROM projects p
      LEFT JOIN domains d ON d.id=p.domain_id
      LEFT JOIN departments dept ON dept.id=p.department_id
      WHERE p.status=1
      ORDER BY p.department_id, p.id
    `);
    const targets = LIMIT ? rows.slice(0, LIMIT) : rows;
    for (const p of targets) {
      report.checked += 1;
      const alreadyVerified = Number(p.base_paper_verified) === 1 || String(p.reference_status || '').toLowerCase() === 'verified';
      if (alreadyVerified && !FORCE) { report.skipped += 1; continue; }
      try {
        const query = buildQuery(p);
        const works = await searchOpenAlex(query);
        let best = null; let bestScore = -1; let bestMeta = null;
        for (const w of works) {
          const s = scoreCandidate(p, w);
          if (s.score > bestScore) { bestScore = s.score; best = w; bestMeta = s; }
        }
        const minScore = 28;
        if (!best || bestScore < minScore || (bestMeta.titleSim < 0.05 && bestMeta.overlap < 2)) {
          await conn.query(`UPDATE projects SET base_paper_verified=0, base_paper_source=NULL, reference_status='unverified', base_paper_pdf_url=NULL, base_paper_citation=NULL WHERE id=? AND (base_paper_verified=0 OR base_paper_verified IS NULL OR ?=1)`, [p.id, FORCE ? 1 : 0]);
          report.unverified += 1;
          report.updates.push({ id: p.id, code: p.project_code, title: p.title, status: 'unverified', bestScore, bestTitle: best?.display_name || null });
        } else {
          const doi = clean((best.doi || '').replace(/^https?:\/\/doi\.org\//i, ''));
          const url = doi ? `https://doi.org/${doi}` : clean(best.primary_location?.landing_page_url || best.primary_location?.source?.homepage_url || '');
          if (!url) { report.unverified += 1; continue; }
          const authors = (best.authorships || []).map((a) => clean(a.author?.display_name)).filter(Boolean).slice(0, 8).join(', ');
          const venue = clean(best.primary_location?.source?.display_name || '');
          const publisher = clean(best.primary_location?.source?.host_organization_name || '');
          const year = best.publication_year ? String(best.publication_year) : '';
          const abstract = reconstructAbstract(best.abstract_inverted_index);
          const keywords = (best.concepts || []).filter((c) => c.score >= 0.3).slice(0, 8).map((c) => clean(c.display_name)).filter(Boolean).join(', ');
          const type = clean(best.type_crossref || best.type || '');
          const pdfUrl = pickPdf(best);
          const citation = formatCitation(best, authors, year, venue, doi);
          const title = clean(best.display_name || best.title).slice(0, 500);
          await conn.query(`UPDATE projects SET
            base_paper_title=?, base_paper_authors=?, base_paper_year=?, base_paper_journal=?, base_paper_publication=?,
            base_paper_publisher=?, base_paper_doi=?, base_paper_abstract=?, base_paper_keywords=?, base_paper_publication_type=?,
            base_paper_citation=?, base_paper_url=?, base_paper_pdf_url=?, base_paper_verified=1, base_paper_source='openalex',
            base_paper_summary=?, base_paper_contribution=?, reference_status='verified', reference_doi=?, reference_link=?, ieee_reference=?
            WHERE id=?`, [
            title, authors || null, year || null, venue || null, venue || null,
            publisher || null, doi || null, abstract || null, keywords || null, type || null,
            citation || null, url, pdfUrl || null,
            abstract ? abstract.slice(0, 600) : `This paper is relevant to ${p.title} and provides research background, methodology, or evaluation context.`,
            `Provides research background and methodological relevance for ${p.title}.`,
            doi || null, url, citation,
            p.id,
          ]);
          report.matched += 1;
          report.updates.push({ id: p.id, code: p.project_code, title: p.title, status: 'verified', score: bestScore, sim: bestMeta.titleSim, overlap: bestMeta.overlap, doi, url, paperTitle: title });
        }
      } catch (err) {
        report.errors.push({ id: p.id, code: p.project_code, error: err.message });
      }
      if (report.checked % 20 === 0) console.log(`checked ${report.checked}/${targets.length} matched ${report.matched}`);
      await sleep(DELAY_MS);
    }
    report.finishedAt = new Date().toISOString();
    fs.mkdirSync(path.dirname(REPORT), { recursive: true });
    fs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
    console.log('Report:', REPORT);
    console.log({ checked: report.checked, matched: report.matched, unverified: report.unverified, skipped: report.skipped, errors: report.errors.length });
  } finally {
    await conn.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
