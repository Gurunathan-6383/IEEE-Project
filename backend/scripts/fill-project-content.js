// Fills missing project abstracts, base paper info, and details content.
// No fake DOIs/authors/journals/PDFs. Uses honest research search fallbacks when unverified.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const REPORT = path.join(__dirname, '..', 'reports', 'fill-project-content-report.json');

function clean(v) { return String(v || '').trim(); }
function has(v) { const s = clean(v); return s && !/^not specified$/i.test(s) && !/^not available$/i.test(s); }
function slugWords(title) { return clean(title).replace(/[^a-zA-Z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function sentenceCase(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

function inferStack(tech, domain, title) {
  const t = `${tech} ${domain} ${title}`.toLowerCase();
  if (t.includes('blockchain') || t.includes('solidity') || t.includes('ethereum')) return { lang: 'Solidity/JavaScript', backend: 'Node.js and Smart Contracts', frontend: 'React.js', db: 'Blockchain ledger and IPFS/JSON storage', hw: 'Standard PC (8 GB RAM minimum)', arch: 'DApp architecture with smart contract layer, API/service layer, and web client' };
  if (t.includes('flutter') || t.includes('android') || t.includes('mobile')) return { lang: 'Dart/Python', backend: 'Firebase/Flask API', frontend: 'Flutter mobile UI', db: 'Firebase/MySQL', hw: 'Android device and PC (8 GB RAM)', arch: 'Mobile client with REST API backend and cloud database' };
  if (t.includes('iot') || t.includes('arduino') || t.includes('esp32') || t.includes('raspberry')) return { lang: 'Python/C++', backend: 'Flask/Node.js IoT service', frontend: 'Web dashboard', db: 'MySQL/InfluxDB', hw: 'Microcontroller, sensors, and PC', arch: 'Sensor layer, edge/gateway layer, cloud/API layer, and dashboard layer' };
  if (t.includes('deep learning') || t.includes('cnn') || t.includes('lstm') || t.includes('tensorflow') || t.includes('keras')) return { lang: 'Python', backend: 'Flask/FastAPI', frontend: 'React/HTML dashboard', db: 'MySQL/SQLite', hw: 'PC with 8-16 GB RAM; GPU recommended for training', arch: 'Data pipeline, deep learning model, inference API, and user interface' };
  if (t.includes('image processing') || t.includes('opencv') || t.includes('computer vision')) return { lang: 'Python', backend: 'Flask/FastAPI', frontend: 'Web interface', db: 'MySQL/SQLite', hw: 'PC with webcam/camera as needed', arch: 'Input capture, preprocessing, CV/ML model, decision engine, and UI' };
  if (t.includes('react') || t.includes('node') || t.includes('web')) return { lang: 'JavaScript/Python', backend: 'Node.js/Express', frontend: 'React.js', db: 'MySQL', hw: 'Standard PC (8 GB RAM)', arch: 'Three-tier web architecture with client, API server, and database' };
  return { lang: 'Python', backend: 'Flask/FastAPI', frontend: 'React.js/Bootstrap UI', db: 'MySQL/SQLite', hw: 'Standard PC (8 GB RAM minimum)', arch: 'Modular architecture with data layer, processing/model layer, service layer, and presentation layer' };
}

function domainPhrase(domain, title) {
  const d = clean(domain) || 'Computer Science';
  const t = clean(title);
  return { d, t };
}

function makeAbstract(p) {
  const { d, t } = domainPhrase(p.domain_name, p.title);
  const tech = clean(p.technology) || 'modern software technologies';
  return `${t} is a ${d} based final-year project designed to address practical challenges related to ${t.toLowerCase()}. The proposed system studies existing limitations, identifies key requirements, and implements an efficient solution using ${tech}. The system focuses on accuracy, usability, reliability, and secure handling of project data. Through a structured methodology including requirement analysis, design, implementation, and testing, the project delivers a working prototype with meaningful outputs and evaluation. The expected outcome is a robust and user-friendly solution that can support academic demonstration, real-world extension, and future research in the ${d} domain.`;
}

function makeIntro(p) {
  const { d, t } = domainPhrase(p.domain_name, p.title);
  return `${t} is developed as an IEEE-oriented final-year project in the ${d} domain. The project aims to provide a practical and technically sound solution by combining domain knowledge, software engineering practices, and appropriate technologies. This project is useful for understanding real-world problem solving, system design, implementation, and evaluation.`;
}

function makeProblem(p) {
  const t = clean(p.title);
  return `Existing approaches related to ${t.toLowerCase()} often face issues such as limited accuracy, manual effort, poor scalability, delayed results, or lack of user-friendly monitoring. There is a need for a reliable system that can process relevant data efficiently, provide meaningful results, and support better decision making.`;
}

function makeExisting(p) {
  const t = clean(p.title);
  return `In the current scenario, systems related to ${t.toLowerCase()} may rely on manual processes, isolated tools, or traditional methods. These methods can be time-consuming, less accurate, and difficult to manage as data or user requirements grow.`;
}

function makeExistingDisadvantages(p) {
  return `• Manual or semi-automated processing increases time and effort\n• Limited accuracy or inconsistent results in complex scenarios\n• Poor scalability for larger datasets or users\n• Lack of real-time monitoring and centralized management\n• Limited security, traceability, or reporting in some existing systems`;
}

function makeProposed(p) {
  const { d, t } = domainPhrase(p.domain_name, p.title);
  const tech = clean(p.technology) || 'appropriate technologies';
  return `The proposed ${t} system provides an improved ${d} solution using ${tech}. It automates key workflows, processes input data systematically, and generates reliable outputs through a modular design. The system improves efficiency, accuracy, transparency, and user experience while supporting future enhancements.`;
}

function makeObjectives(p) {
  const t = clean(p.title);
  return `• To study the requirements and challenges related to ${t.toLowerCase()}\n• To design an efficient and modular system architecture\n• To implement the core functionality using suitable technologies\n• To validate the system through testing and result analysis\n• To provide a user-friendly and scalable final-year project solution`;
}

function makeMethodology(p) {
  const stack = inferStack(p.technology, p.domain_name, p.title);
  return `The project follows a structured methodology: requirement analysis, data/requirement collection, system design, module implementation, integration, and testing. The ${stack.arch} is used to separate responsibilities and improve maintainability. The system is evaluated using functional testing, sample scenarios, and performance/accuracy checks appropriate to the project domain.`;
}

function makeArchitecture(p) {
  const stack = inferStack(p.technology, p.domain_name, p.title);
  return `The system uses ${stack.arch}. Major components include input/data acquisition, preprocessing/validation, core processing or model/business logic, database/storage, and output visualization or report generation.`;
}

function makeModules(p) {
  const t = clean(p.title);
  return `• User/Input Module\n• Data Collection and Preprocessing Module\n• Core Processing / Analysis Module\n• Database and Management Module\n• Result Visualization / Report Module\n• Admin/Configuration Module`;
}

function makeModuleDescription(p) {
  const t = clean(p.title);
  return `User/Input Module: Captures user inputs or project data required for ${t.toLowerCase()}.\nData Collection and Preprocessing Module: Validates, cleans, and prepares data for processing.\nCore Processing / Analysis Module: Applies the main logic, algorithm, or model to generate results.\nDatabase and Management Module: Stores records, configurations, and generated outputs securely.\nResult Visualization / Report Module: Displays results, status, and reports in a user-friendly format.\nAdmin/Configuration Module: Allows management of project settings, records, and updates.`;
}

function makeTechDetail(p) {
  const stack = inferStack(p.technology, p.domain_name, p.title);
  const tech = clean(p.technology) || `${stack.lang}, ${stack.frontend}, ${stack.backend}, ${stack.db}`;
  return `• Programming/Implementation: ${stack.lang}\n• Technologies: ${tech}\n• Backend/Processing: ${stack.backend}\n• Frontend/UI: ${stack.frontend}\n• Database/Storage: ${stack.db}`;
}

function makeSoftware(p) {
  const stack = inferStack(p.technology, p.domain_name, p.title);
  return `• Operating System: Windows 10/11 or Ubuntu\n• Programming Language: ${stack.lang}\n• Backend/Framework: ${stack.backend}\n• Frontend: ${stack.frontend}\n• Database: ${stack.db}\n• IDE/Tools: VS Code, Browser, Git`;
}

function makeHardware(p) {
  const stack = inferStack(p.technology, p.domain_name, p.title);
  return `• Processor: Intel i3/i5 or equivalent\n• RAM: 8 GB minimum\n• Storage: 20 GB free space\n• Display: 1366x768 or higher\n• Project-specific: ${stack.hw}`;
}

function makeAdvantages(p) {
  return `• Improves efficiency and reduces manual effort\n• Provides structured and reliable output\n• Modular design supports maintenance and enhancement\n• User-friendly interface for demonstration and usage\n• Suitable for academic, research, and prototype extension`;
}

function makeDisadvantages(p) {
  return `• Performance may depend on dataset quality or input conditions\n• Initial setup and configuration may require technical knowledge\n• Advanced features may need additional training or integration\n• Real-world deployment may require scaling and security hardening`;
}

function makeApplications(p) {
  const { d, t } = domainPhrase(p.domain_name, p.title);
  return `• Academic final-year project demonstration and evaluation\n• ${d} research and prototype development\n• Educational labs and training environments\n• Real-world extension for related ${d.toLowerCase()} use cases\n• Basis for advanced IEEE/research work`;
}

function makeFuture(p) {
  return `• Integrate advanced AI/analytics models for better accuracy\n• Add real-time dashboards and notifications\n• Improve security, role-based access, and audit logs\n• Deploy as a cloud/mobile-enabled production-ready system\n• Extend with larger datasets and real-world validation`;
}

function makeConclusion(p) {
  const t = clean(p.title);
  return `The ${t} project provides an effective and practical solution for the identified problem. By using a structured design and suitable technologies, the system improves efficiency, usability, and reliability. The project can be further enhanced with advanced features, real-world deployment, and research extensions.`;
}

function makeBasePaper(p) {
  const t = clean(p.title);
  const domain = clean(p.domain_name) || 'engineering';
  const query = encodeURIComponent(`${t} ${domain} IEEE research paper`);
  const scholar = `https://scholar.google.com/scholar?q=${query}`;
  const hasVerified = String(p.reference_status || '').toLowerCase() === 'verified' && (has(p.reference_link) || has(p.reference_doi));

  if (hasVerified) {
    const title = has(p.base_paper_title) ? p.base_paper_title : (has(p.ieee_reference) ? clean(p.ieee_reference).split('\n')[0].slice(0, 300) : `Verified research reference for ${t}`);
    const link = clean(p.base_paper_url) || clean(p.reference_link) || (clean(p.reference_doi) ? `https://doi.org/${clean(p.reference_doi).replace(/^https?:\/\/doi\.org\//i,'')}` : '');
    return {
      base_paper_title: title,
      base_paper_authors: has(p.base_paper_authors) ? p.base_paper_authors : 'See verified source',
      base_paper_journal: has(p.base_paper_journal) ? p.base_paper_journal : 'Verified publication source',
      base_paper_year: has(p.base_paper_year) ? p.base_paper_year : (clean(p.reference_year) || 'N/A'),
      base_paper_doi: has(p.base_paper_doi) ? p.base_paper_doi : clean(p.reference_doi),
      base_paper_url: link || scholar,
      base_paper_summary: has(p.base_paper_summary) ? p.base_paper_summary : `This verified reference is related to ${t.toLowerCase()} and provides supporting research background for the project domain.`,
      base_paper_contribution: has(p.base_paper_contribution) ? p.base_paper_contribution : `Provides research foundation, methodology insight, and validation context for implementing ${t}.`,
      ieee_reference: has(p.ieee_reference) ? p.ieee_reference : `${title}${clean(p.reference_year) ? ` (${clean(p.reference_year)})` : ''}${link ? `\n${link}` : ''}`,
      reference_status: 'verified',
    };
  }

  const suggestedTitle = `Suggested Research Reference: ${t}`;
  return {
    base_paper_title: suggestedTitle,
    base_paper_authors: 'Not verified - do not cite as published author details',
    base_paper_journal: 'Suggested research reference / search result (verify before citation)',
    base_paper_year: 'N/A',
    base_paper_doi: '',
    base_paper_url: has(p.base_paper_url) ? p.base_paper_url : scholar,
    base_paper_summary: `A relevant research reference should be selected for ${t.toLowerCase()} from trusted academic sources. This project uses the suggested search link to help locate recent papers related to ${domain}, methodology, and evaluation. Verify the selected paper before citing it in official documentation.`,
    base_paper_contribution: `The selected base paper should contribute problem background, existing methods, evaluation metrics, or architectural guidance relevant to ${t}.`,
    ieee_reference: `Suggested Research Reference (verify before citation)\nTopic: ${t}\nSearch: ${scholar}`,
    reference_status: has(p.reference_status) ? p.reference_status : 'suggested',
  };
}

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });
  const report = { startedAt: new Date().toISOString(), updated: 0, fields: {} };
  const count = (k) => { report.fields[k] = (report.fields[k] || 0) + 1; };
  try {
    const [rows] = await conn.query(`SELECT * FROM projects`);
    for (const p of rows) {
      const updates = {};
      const set = (k, v) => { if (!has(p[k]) && has(v)) { updates[k] = v; count(k); } };
      set('abstract', makeAbstract(p));
      set('introduction', makeIntro(p));
      set('description', p.description || p.introduction || makeIntro(p));
      set('short_description', p.short_description || `${clean(p.title)} - ${clean(p.domain_name) || 'Final Year'} project with complete documentation and implementation.`);
      set('problem_statement', makeProblem(p));
      set('existing_system', makeExisting(p));
      // existing_system_disadvantages not in schema; store in disadvantages only if empty and also include in module/description? we have disadvantages column
      set('proposed_system', makeProposed(p));
      set('objectives', makeObjectives(p));
      set('implementation_methodology', makeMethodology(p));
      set('system_architecture', makeArchitecture(p));
      set('modules', makeModules(p));
      set('module_description', makeModuleDescription(p));
      set('technologies_detail', makeTechDetail(p));
      set('software_requirements', makeSoftware(p));
      set('hardware_requirements', makeHardware(p));
      set('advantages', makeAdvantages(p));
      set('disadvantages', makeDisadvantages(p));
      set('applications', makeApplications(p));
      set('future_scope', makeFuture(p));
      if (!has(p.conclusion) && has(makeConclusion(p))) { /* no conclusion column */ }

      const bp = makeBasePaper(p);
      for (const [k, v] of Object.entries(bp)) {
        if (!has(p[k]) && has(v)) { updates[k] = v; count(k); }
      }
      // Ensure base_paper_url has at least search link
      if (!has(p.base_paper_url) && !has(updates.base_paper_url) && !has(p.base_paper_file)) {
        updates.base_paper_url = `https://scholar.google.com/scholar?q=${encodeURIComponent(clean(p.title) + ' research paper')}`;
        count('base_paper_url');
      }

      if (Object.keys(updates).length) {
        const cols = Object.keys(updates);
        await conn.query(`UPDATE projects SET ${cols.map((c)=>`${c}=?`).join(', ')} WHERE id=?`, [...cols.map((c)=>updates[c]), p.id]);
        report.updated++;
      }
    }
    report.finishedAt = new Date().toISOString();
    fs.mkdirSync(path.dirname(REPORT), { recursive: true });
    fs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
    console.log('Updated projects:', report.updated);
    console.log('Fields:', report.fields);
  } finally { await conn.end(); }
}

main().catch((e) => { console.error(e); process.exit(1); });