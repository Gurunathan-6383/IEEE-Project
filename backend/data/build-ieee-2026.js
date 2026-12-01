// Expands the compact IEEE 2026 catalogue into complete project records.
// Reference metadata is read only from the Crossref-verified references file.
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SOURCE = path.join(ROOT, 'ieee-2026-projects.json');
const REFERENCES = path.join(ROOT, 'ieee-2026-references.json');
const OUTPUT = path.join(ROOT, 'ieee-2026-projects-full.json');

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function lowerFirst(value) {
  return String(value || '').charAt(0).toLowerCase() + String(value || '').slice(1);
}

function list(items) {
  return items.map((item) => `- ${item}`).join('\n');
}

function numbered(items) {
  return items.map((item, index) => `${index + 1}. ${item}`).join('\n');
}

function modulesText(modules) {
  return modules.map((module) => `- ${module}: design, implement and verify this component with test cases and screenshots.`).join('\n');
}

function softwareFor(project) {
  const common = [
    'Windows, Linux or macOS development environment',
    'Modern web browser and Git version control',
    'VS Code or equivalent IDE with Python support',
  ];
  if (project.project_type === 'Hardware') {
    return list([...common, 'Python 3.10+ with device driver libraries', 'Serial/terminal monitor and firmware flashing tools', 'Plotly or Grafana for telemetry visualisation']);
  }
  if (project.project_type === 'Hybrid') {
    return list([...common, 'Python 3.10+ with data science and IoT libraries', 'MQTT broker or equivalent telemetry service', 'Database: SQLite/PostgreSQL', 'Dashboard framework: React or Streamlit']);
  }
  return list([...common, `Core stack: ${project.technology}`, 'SQLite/PostgreSQL for persisted records', 'Jupyter Notebook or pytest for experiments']);
}

function applicationsFor(project) {
  const general = [
    `${project.department} final-year demonstrations and project exhibitions`,
    'IEEE-style research documentation and viva presentation',
    'Prototype validation in a college or laboratory environment',
  ];
  const byDepartment = {
    'CSE / IT': ['University administrative and academic workflows', 'Cloud-hosted dashboards and decision support', 'AI-assisted software and service platforms'],
    EEE: ['Electrical equipment monitoring and diagnostics', 'Renewable energy and smart-grid operations', 'Industrial energy auditing and safety'],
    ECE: ['Embedded product prototyping and testing', 'Wireless communication and signal-processing laboratories', 'Edge-AI and IoT deployment trials'],
    Civil: ['Construction-site monitoring and safety reviews', 'Infrastructure inspection and maintenance planning', 'Urban planning and environmental risk assessment'],
    Mechanical: ['Manufacturing and workshop condition monitoring', 'Design validation and simulation studies', 'Robotics and assistive-device prototypes'],
    Cybersecurity: ['Security operations and incident triage', 'Privacy-preserving digital services', 'Digital forensics and compliance demonstrations'],
  };
  return list([...general, ...(byDepartment[project.department] || [])]);
}

function buildRecord(project, referenceData) {
  const slug = `${slugify(project.title)}-${slugify(project.code)}`;
  const ref = referenceData?.status === 'verified' && referenceData.selected
    ? referenceData.selected
    : null;
  const referenceText = ref
    ? `${ref.title}. ${ref.venue || 'IEEE'}, ${ref.year}. DOI: ${ref.doi}`
    : 'Reference unavailable — no verified IEEE paper or DOI could be confirmed for this exact project concept.';

  return {
    ...project,
    slug,
    image_url: `/images/projects/${slug}.webp`,
    short_description: `A IEEE 2026 ${project.project_type.toLowerCase()} final-year project for ${project.department} that addresses ${lowerFirst(project.title)}. It combines ${project.domain.toLowerCase()} with a working prototype, measurable evaluation and IEEE-format documentation.`,
    description: `${project.title} is a research-oriented final-year project developed for the existing ${project.department} catalogue. The work focuses on ${project.domain.toLowerCase()} and follows a practical implementation path: problem modelling, prototype development, experimental evaluation and technical reporting.\n\nThe project is suitable for students who want a demonstrable IEEE 2026 system rather than a theoretical survey. It includes clearly separated modules, a test plan, result screenshots and a viva-ready explanation of design decisions.`,
    abstract: `This project presents ${lowerFirst(project.title)}. The system is motivated by the need for reliable, affordable and demonstrable solutions in ${project.domain.toLowerCase()} for ${project.department.toLowerCase()} applications. The proposed work translates the research problem into a working ${project.project_type.toLowerCase()} prototype with clearly defined inputs, processing stages, outputs and evaluation metrics.\n\nThe implementation uses ${project.technology}. The major functions are divided into the following modules: ${project.modules.join(', ')}. Each module is tested independently and then integrated to validate the end-to-end workflow.\n\nThe final deliverable includes source code, configuration files, sample data, test results, screenshots and IEEE-style documentation. The project demonstrates both technical feasibility and practical relevance for final-year engineering students.`,
    problem_statement: `Traditional approaches to ${lowerFirst(project.title)} are often manual, fragmented or dependent on isolated tools. They produce inconsistent results, limited auditability and weak evidence of performance. In academic and small-scale deployment settings, these limitations make it difficult to reproduce experiments or defend design choices during evaluation.\n\nThere is a need for an integrated, reproducible and well-documented solution that can be demonstrated with limited infrastructure while still reflecting current research practice in ${project.domain.toLowerCase()}.`,
    existing_system: `The existing approach typically uses spreadsheets, manual records, standalone scripts or separate hardware modules. Data is entered by different users, validation is weak and results are recorded without a consistent evaluation procedure. Error detection is late, and there is no single dashboard that shows system status, performance metrics and limitations together.`,
    proposed_system: `${project.title} proposes an integrated ${project.project_type.toLowerCase()} workflow built around ${project.domain.toLowerCase()}. The system accepts well-defined inputs, processes them through the implemented modules and produces interpretable outputs with supporting metrics and logs.\n\nKey capabilities include ${project.features.map((feature) => lowerFirst(feature)).join('; ')}. The design emphasises reproducibility, clear module boundaries and evidence-based validation.`,
    system_architecture: `The architecture follows a layered flow:\n\n${numbered(project.modules.map((module) => `${module} stage — receives input from the previous stage, performs its operation and passes validated output forward`))}\n\nA shared configuration and logging layer records run parameters, errors and results so that experiments can be repeated and reviewed.`,
    objectives: list([
      `Design and implement a working prototype for ${project.title}.`,
      `Apply current ${project.domain.toLowerCase()} techniques to a final-year implementation scenario.`,
      `Build modular components that can be tested and demonstrated independently.`,
      `Evaluate the prototype using suitable accuracy, latency, cost, reliability or usability metrics.`,
      `Prepare IEEE-format documentation with architecture, methodology, results and limitations.`,
    ]),
    features: list(project.features),
    modules: modulesText(project.modules),
    technologies_detail: list(project.technology.split(',').map((item) => item.trim())),
    software_requirements: softwareFor(project),
    hardware_requirements: `Hardware requirements: ${project.hardware}.`,
    advantages: list([
      'Demonstrates a current research area with a practical final-year prototype',
      'Modular design makes debugging, explanation and extension straightforward',
      'Includes measurable evaluation instead of only a visual demonstration',
      'Uses documented tools and reproducible experiment steps',
      'Suitable for a clear IEEE-style paper, viva and project exhibition',
    ]),
    applications: applicationsFor(project),
    future_scope: `Future work can extend ${lowerFirst(project.title)} with a larger dataset, stronger baseline comparisons, deployment on target hardware or cloud infrastructure, and a formal user study. Additional validation in a real ${project.department.toLowerCase()} environment would improve confidence and publication quality.`,
    implementation_methodology: numbered([
      'Conduct a focused literature review and record verified references only.',
      'Define the problem, inputs, outputs, assumptions and evaluation metrics.',
      'Prepare or identify a suitable dataset, sample set or hardware test bench.',
      'Implement the modules listed in the modules section.',
      'Integrate the modules into an end-to-end prototype.',
      'Run experiments, capture screenshots and record quantitative results.',
      'Prepare IEEE-format documentation, source-code notes and a viva presentation.',
    ]),
    difficulty_level: project.difficulty,
    project_type: project.project_type,
    ieee_reference: referenceText,
    reference_year: ref?.year ? String(ref.year) : null,
    reference_link: ref?.url || null,
    reference_status: ref ? 'verified' : 'unavailable',
    reference_doi: ref?.doi || null,
    category_name: 'Engineering Projects',
    category_slug: 'engineering',
    project_code: project.code,
    status: 1,
    featured: false,
    duration: '3 - 6 months',
    project_level: 'Final Year',
  };
}

function main() {
  const projects = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
  const references = fs.existsSync(REFERENCES) ? JSON.parse(fs.readFileSync(REFERENCES, 'utf8')) : {};
  const records = projects.map((project) => buildRecord(project, references[project.code]));
  fs.writeFileSync(OUTPUT, `${JSON.stringify(records, null, 2)}\n`);
  console.log(`Built ${records.length} full project records -> ${OUTPUT}`);
  console.log(`Verified references: ${records.filter((record) => record.reference_status === 'verified').length}`);
}

main();
