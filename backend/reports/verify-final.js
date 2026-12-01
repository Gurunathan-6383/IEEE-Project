// Final API verification: cleaned departments/domains, DB-backed counts, detail pages and admin guards.
const BASE = 'http://localhost:4001/api';
const {
  REMOVED_DOMAIN_NAMES,
  REMOVED_DEPARTMENT_NAMES,
} = require('../lib/cleanup-map');

async function api(path, options = {}) {
  const response = await fetch(BASE + path, options);
  let body = null;
  try { body = await response.json(); } catch { /* non-JSON response */ }
  return { status: response.status, body };
}

const EXPECTED_ARTS_DEPARTMENTS = [
  'B.Sc Computer Science / IT',
  'BCA',
  'Data Science',
  'Commerce',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biotechnology',
];

const EXPECTED_CSE_DOMAINS = [
  'Artificial Intelligence', 'Machine Learning', 'Deep Learning', 'Data Science',
  'Web Development', 'Cyber Security', 'Cloud Computing', 'IoT', 'Blockchain',
  'NLP', 'Computer Vision', 'Mobile App Development',
];

const EXPECTED_COMBINED_DOMAINS = [
  'Data Science', 'Web Development', 'Machine Learning', 'Database Systems',
  'Networking', 'Cyber Security', 'Cloud Computing',
];

const EXPECTED_DATA_SCIENCE_DOMAINS = [
  'Data Analytics', 'Machine Learning', 'Visualization', 'Big Data',
  'Artificial Intelligence', 'NLP', 'Computer Vision',
];

const REASSIGNMENTS = {
  28: ['CSE / IT', 'NLP'],
  29: ['CSE / IT', 'Web Development'],
  30: ['CSE / IT', 'Web Development'],
  31: ['CSE / IT', 'IoT'],
  35: ['CSE / IT', 'IoT'],
  36: ['CSE / IT', 'Web Development'],
  37: ['CSE / IT', 'Web Development'],
  38: ['CSE / IT', 'Machine Learning'],
  42: ['CSE / IT', 'Web Development'],
  43: ['CSE / IT', 'Web Development'],
  44: ['CSE / IT', 'Web Development'],
  45: ['CSE / IT', 'Web Development'],
  173: ['B.Sc Computer Science / IT', 'Web Development'],
  174: ['B.Sc Computer Science / IT', 'Web Development'],
  175: ['B.Sc Computer Science / IT', 'Web Development'],
  176: ['B.Sc Computer Science / IT', 'Web Development'],
  181: ['B.Sc Computer Science / IT', 'Web Development'],
  182: ['B.Sc Computer Science / IT', 'Web Development'],
  183: ['B.Sc Computer Science / IT', 'Web Development'],
  184: ['B.Sc Computer Science / IT', 'Web Development'],
  189: ['B.Sc Computer Science / IT', 'Database Systems'],
  190: ['B.Sc Computer Science / IT', 'Database Systems'],
  191: ['B.Sc Computer Science / IT', 'Database Systems'],
  192: ['B.Sc Computer Science / IT', 'Database Systems'],
  212: ['B.Sc Computer Science / IT', 'Web Development'],
  213: ['B.Sc Computer Science / IT', 'Web Development'],
  214: ['B.Sc Computer Science / IT', 'Web Development'],
  215: ['B.Sc Computer Science / IT', 'Web Development'],
  216: ['B.Sc Computer Science / IT', 'Networking'],
  217: ['B.Sc Computer Science / IT', 'Networking'],
  218: ['B.Sc Computer Science / IT', 'Networking'],
  219: ['B.Sc Computer Science / IT', 'Networking'],
  220: ['B.Sc Computer Science / IT', 'Cyber Security'],
  221: ['B.Sc Computer Science / IT', 'Cyber Security'],
  222: ['B.Sc Computer Science / IT', 'Cyber Security'],
  223: ['B.Sc Computer Science / IT', 'Cyber Security'],
  224: ['B.Sc Computer Science / IT', 'Cloud Computing'],
  225: ['B.Sc Computer Science / IT', 'Cloud Computing'],
  226: ['B.Sc Computer Science / IT', 'Cloud Computing'],
  227: ['B.Sc Computer Science / IT', 'Cloud Computing'],
  244: ['Data Science', 'Artificial Intelligence'],
  245: ['Data Science', 'Artificial Intelligence'],
  246: ['Data Science', 'Artificial Intelligence'],
  247: ['Data Science', 'Artificial Intelligence'],
  248: ['Data Science', 'Machine Learning'],
  249: ['Data Science', 'Machine Learning'],
  250: ['Data Science', 'Machine Learning'],
  251: ['Data Science', 'Machine Learning'],
  252: ['Data Science', 'NLP'],
  253: ['Data Science', 'NLP'],
  254: ['Data Science', 'NLP'],
  255: ['Data Science', 'NLP'],
  256: ['Data Science', 'Computer Vision'],
  257: ['Data Science', 'Computer Vision'],
  258: ['Data Science', 'Computer Vision'],
  259: ['Data Science', 'Computer Vision'],
};

const sorted = (values) => [...values].sort((a, b) => a.localeCompare(b));

function expect(condition, message, failures) {
  if (!condition) failures.push(message);
}

async function main() {
  const failures = [];

  const health = await api('/health');
  expect(health.status === 200, 'backend health check failed', failures);

  const login = await api('/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@s3technologies.in', password: 'Admin@123' }),
  });
  if (login.status !== 200 || !login.body?.token) throw new Error(`Admin login failed: ${JSON.stringify(login)}`);
  const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${login.body.token}` };

  const before = await api('/admin/projects', { headers: authHeaders });
  const catalog = await api('/catalog');
  expect(catalog.status === 200 && Array.isArray(catalog.body?.categories), 'catalog API failed', failures);
  const categories = catalog.body?.categories || [];
  const engineering = categories.find((item) => item.slug === 'engineering');
  const arts = categories.find((item) => item.slug === 'arts-science');
  expect(!!engineering && !!arts, 'engineering or arts-science category is missing', failures);
  if (!engineering || !arts) throw new Error('Required categories are missing.');

  const allDepartments = categories.flatMap((category) => category.departments || []);
  const allDomains = allDepartments.flatMap((department) => department.domains || []);
  const staleDepartments = allDepartments
    .filter((department) => REMOVED_DEPARTMENT_NAMES.some((name) => name.toLowerCase() === department.name.toLowerCase()))
    .map((department) => department.name);
  const staleDomains = allDomains
    .filter((domain) => REMOVED_DOMAIN_NAMES.some((name) => name.toLowerCase() === domain.name.toLowerCase()))
    .map((domain) => `${domain.department_id}:${domain.name}`);
  expect(staleDepartments.length === 0, `retired departments still visible: ${staleDepartments.join(', ')}`, failures);
  expect(staleDomains.length === 0, `retired domains still visible: ${staleDomains.join(', ')}`, failures);

  const artsNames = arts.departments.map((department) => department.name);
  expect(JSON.stringify(sorted(artsNames)) === JSON.stringify(sorted(EXPECTED_ARTS_DEPARTMENTS)), `arts departments are ${JSON.stringify(artsNames)}`, failures);
  const cse = engineering.departments.find((department) => department.slug === 'cse-it');
  expect(!!cse, 'CSE / IT department is missing', failures);
  if (cse) {
    const cseDomains = cse.domains.map((domain) => domain.name);
    expect(JSON.stringify(sorted(cseDomains)) === JSON.stringify(sorted(EXPECTED_CSE_DOMAINS)), `CSE domains are ${JSON.stringify(cseDomains)}`, failures);
  }
  const combined = arts.departments.find((department) => department.name === 'B.Sc Computer Science / IT');
  expect(!!combined, 'combined B.Sc Computer Science / IT department is missing', failures);
  if (combined) {
    const domains = combined.domains.map((domain) => domain.name);
    expect(JSON.stringify(sorted(domains)) === JSON.stringify(sorted(EXPECTED_COMBINED_DOMAINS)), `combined department domains are ${JSON.stringify(domains)}`, failures);
  }
  const dataScience = arts.departments.find((department) => department.name === 'Data Science');
  expect(!!dataScience, 'arts Data Science department is missing', failures);
  if (dataScience) {
    const domains = dataScience.domains.map((domain) => domain.name);
    expect(JSON.stringify(sorted(domains)) === JSON.stringify(sorted(EXPECTED_DATA_SCIENCE_DOMAINS)), `Data Science domains are ${JSON.stringify(domains)}`, failures);
  }

  const lowDomains = allDomains.filter((domain) => Number(domain.project_count) < 4);
  expect(lowDomains.length === 0, `domains with fewer than four projects: ${lowDomains.map((domain) => domain.name).join(', ')}`, failures);

  const stats = await api('/stats');
  expect(stats.status === 200 && stats.body.projects === 427, `stats projects=${stats.body?.projects}`, failures);
  const artsProjects = await api('/projects?category=arts-science&limit=500');
  const engineeringProjects = await api('/projects?category=engineering&limit=500');
  expect(artsProjects.body?.projects?.length === Number(arts.project_count), 'arts count is not DB-backed', failures);
  expect(engineeringProjects.body?.projects?.length === Number(engineering.project_count), 'engineering count is not DB-backed', failures);
  for (const project of artsProjects.body?.projects || []) {
    expect(artsNames.includes(project.department_name), `arts project ${project.id} has invalid department ${project.department_name}`, failures);
  }
  for (const project of engineeringProjects.body?.projects || []) {
    const valid = (engineering.departments || []).some((department) => department.name === project.department_name);
    expect(valid, `engineering project ${project.id} has invalid department ${project.department_name}`, failures);
  }

  for (const [idString, [departmentName, domainName]] of Object.entries(REASSIGNMENTS)) {
    const response = await api(`/projects/${idString}`);
    const project = response.body?.project;
    expect(response.status === 200, `detail ${idString} returned ${response.status}`, failures);
    if (project) {
      expect(project.department_name === departmentName, `project ${idString} department=${project.department_name}, expected ${departmentName}`, failures);
      expect(project.domain_name === domainName, `project ${idString} domain=${project.domain_name}, expected ${domainName}`, failures);
      expect(String(project.image_url || '').startsWith('/images/projects/project-'), `project ${idString} image url is invalid`, failures);
    }
  }

  const ece = engineering.departments.find((department) => department.slug === 'ece');
  const badAssociation = await api('/admin/projects', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      title: 'Temporary invalid association test',
      category_id: engineering.id,
      department_id: cse?.id,
      domain_id: ece?.domains?.[0]?.id,
      price: 1,
    }),
  });
  const badDepartment = await api('/admin/departments', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ name: 'B.Sc IT', slug: 'b-sc-it-guard-test', category_id: arts.id, sort_order: 99 }),
  });
  const badDomain = await api('/admin/domains', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ name: 'General Projects', slug: 'general-projects-guard-test', department_id: cse?.id, sort_order: 99 }),
  });
  expect(badAssociation.status === 400, `bad association guard returned ${badAssociation.status}`, failures);
  expect(badDepartment.status === 400, `retired department guard returned ${badDepartment.status}`, failures);
  expect(badDomain.status === 400, `retired domain guard returned ${badDomain.status}`, failures);
  console.log('Admin guards:', badAssociation.status, badAssociation.body?.message, '|', badDepartment.status, badDepartment.body?.message, '|', badDomain.status, badDomain.body?.message);

  const after = await api('/admin/projects', { headers: authHeaders });
  expect(before.body?.projects?.length === after.body?.projects?.length, 'guard tests changed the project count', failures);

  console.log('Arts departments:', JSON.stringify(artsNames));
  console.log('CSE domains:', JSON.stringify(cse?.domains?.map((domain) => domain.name)));
  console.log('DB-backed counts: arts=', arts.project_count, 'engineering=', engineering.project_count, 'stats=', stats.body?.projects);
  console.log('Reassignment details checked:', Object.keys(REASSIGNMENTS).length);

  if (failures.length) throw new Error(`Verification failures (${failures.length}):\n- ${failures.join('\n- ')}`);
  console.log('FINAL API VERIFICATION PASSED');
}

main().catch((error) => { console.error(error.message); process.exit(1); });
