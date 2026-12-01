// End-to-end HTTP checks for the IEEE 2026 catalogue, filters and admin workflow.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const fs = require('fs');
const path = require('path');

const BASE = process.env.TEST_BASE_URL || 'http://127.0.0.1:4001';
const REPORT_FILE = path.join(__dirname, '..', 'reports', 'ieee-2026-api-tests.json');
const results = [];

function record(name, passed, detail) {
  results.push({ name, passed: Boolean(passed), detail });
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}${detail ? ` - ${detail}` : ''}`);
}

async function request(endpoint, options = {}) {
  const response = await fetch(`${BASE}${endpoint}`, {
    ...options,
    headers: {
      ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { status: response.status, body };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function run() {
  const health = await request('/api/health');
  record('backend health', health.status === 200 && health.body.ok === true, `status ${health.status}`);

  const catalog = await request('/api/catalog');
  const categories = catalog.body?.categories || [];
  const engineering = categories.find((item) => item.slug === 'engineering');
  const departments = engineering?.departments || [];
  record(
    'public catalog exposes only the six active engineering departments',
    categories.length === 1 && departments.length === 6,
    `categories=${categories.length}, departments=${departments.map((item) => `${item.name}:${item.project_count}`).join(', ')}`,
  );
  const expectedCounts = { 'CSE / IT': 20, EEE: 10, ECE: 10, Civil: 10, Mechanical: 10, Cybersecurity: 10 };
  record(
    'catalog department counts',
    departments.every((item) => expectedCounts[item.name] === item.project_count),
    JSON.stringify(Object.fromEntries(departments.map((item) => [item.name, item.project_count]))),
  );

  const page = await request('/api/projects?limit=12&page=1&sort=code');
  record('public page returns 12 of 70 projects', page.status === 200 && page.body.projects.length === 12 && page.body.total === 70 && page.body.hasMore === true, `total=${page.body?.total}, returned=${page.body?.projects?.length}`);
  record('cards include code, image, price, title and technology', page.body.projects.every((item) => item.project_code && item.image_url && item.price > 0 && item.title && item.technology), `first=${page.body.projects[0]?.project_code}`);

  const byCode = await request('/api/projects?q=IEEE_CSE_01');
  record('search by exact project ID', byCode.status === 200 && byCode.body.total === 1 && byCode.body.projects[0]?.project_code === 'IEEE_CSE_01', `total=${byCode.body?.total}`);

  const dept = await request('/api/projects?department=cse-it&limit=200');
  record('department filter returns 20 CSE / IT projects', dept.status === 200 && dept.body.total === 20, `total=${dept.body?.total}`);

  const combined = await request('/api/projects?department=eee&minPrice=5000&maxPrice=20000&sort=price-asc&page=1&pageSize=3');
  const prices = (combined.body?.projects || []).map((item) => Number(item.price));
  record(
    'department + price + sort + pagination compose',
    combined.status === 200 && combined.body.pageSize === 3 && prices.every((price, index) => index === 0 || prices[index - 1] <= price) && prices.every((price) => price >= 5000 && price <= 20000),
    `total=${combined.body?.total}, prices=${prices.join(',')}`,
  );

  const codeLookup = await request('/api/projects/code/IEEE_CSE_01');
  record('GET /projects/code/:projectCode', codeLookup.status === 200 && codeLookup.body.project?.title, codeLookup.body.project?.title || '');

  const archivedLookup = await request('/api/projects/1');
  record('archived legacy project hidden publicly', archivedLookup.status === 404, `status ${archivedLookup.status}`);

  const invalidLogin = await request('/api/admin/login', { method: 'POST', body: JSON.stringify({ email: 'admin@s3technologies.in', password: 'wrong' }) });
  record('admin login rejects wrong password', invalidLogin.status === 401, `status ${invalidLogin.status}`);

  const login = await request('/api/admin/login', { method: 'POST', body: JSON.stringify({ email: 'admin@s3technologies.in', password: 'Admin@123' }) });
  record('admin login succeeds', login.status === 200 && Boolean(login.body.token), `status ${login.status}`);
  const token = login.body?.token;
  const authHeaders = { Authorization: `Bearer ${token}` };

  const dashboard = await request('/api/admin/dashboard', { headers: authHeaders });
  record(
    'admin dashboard reports active and archived counts',
    dashboard.status === 200 && dashboard.body.stats.active_projects === 70 && dashboard.body.stats.archived_projects === 427,
    `active=${dashboard.body?.stats?.active_projects}, archived=${dashboard.body?.stats?.archived_projects}`,
  );

  const nextCode = await request('/api/admin/projects/next-code?department_id=4', { headers: authHeaders });
  record('next code endpoint returns IEEE_EEE_11', nextCode.status === 200 && nextCode.body.projectCode === 'IEEE_EEE_11', nextCode.body?.projectCode || '');

  const adminProjects = await request('/api/admin/projects?project_code=IEEE_CSE_01', { headers: authHeaders });
  record('admin code filter finds a project', adminProjects.status === 200 && adminProjects.body.total === 1 && adminProjects.body.projects[0].project_code === 'IEEE_CSE_01', `total=${adminProjects.body?.total}`);

  const archivedFilter = await request('/api/admin/projects?status=archived&limit=1', { headers: authHeaders });
  record('admin archived status filter works', archivedFilter.status === 200 && archivedFilter.body.total >= 427, `total=${archivedFilter.body?.total}`);

  const eeeDomain = departments.find((item) => item.name === 'EEE')?.domains?.[0];
  assert(eeeDomain, 'EEE domain missing from catalog');
  const payload = {
    title: 'IEEE Verification Test Project',
    slug: 'ieee-verification-test-project',
    category_id: 1,
    department_id: 4,
    domain_id: eeeDomain.id,
    short_description: 'Temporary project used to verify persistent code allocation and archive workflow.',
    description: 'Temporary project used by the automated API verification script.',
    technology: 'Node.js, MySQL',
    price: 1000,
    duration: '3 - 6 months',
    project_level: 'Final Year',
    difficulty_level: 'Intermediate',
    project_type: 'Software',
    implementation_methodology: 'Create, archive, restore, delete.',
    ieee_reference: 'Reference unavailable — verification project.',
    reference_status: 'unavailable',
    status: 1,
    featured: 0,
  };

  let createdId = null;
  try {
    const created = await request('/api/admin/projects', { method: 'POST', headers: authHeaders, body: JSON.stringify(payload) });
    createdId = created.body?.id || null;
    record('admin create allocates the next persistent code', created.status === 201 && created.body.projectCode === 'IEEE_EEE_11', `code=${created.body?.projectCode}, id=${createdId}`);

    const publicCreated = await request('/api/projects/code/IEEE_EEE_11');
    record('newly created project is publicly searchable', publicCreated.status === 200 && publicCreated.body.project?.id === createdId, `status ${publicCreated.status}`);

    const detail = await request(`/api/projects/${createdId}`);
    record('detail page exposes new research fields', detail.status === 200 && detail.body.project.difficulty_level === 'Intermediate' && detail.body.project.implementation_methodology, `status ${detail.status}`);

    const archived = await request(`/api/admin/projects/${createdId}/archive`, { method: 'POST', headers: authHeaders });
    const hiddenAfterArchive = await request('/api/projects/code/IEEE_EEE_11');
    record('archive hides project without deleting it', archived.status === 200 && hiddenAfterArchive.status === 404, `archive=${archived.status}, public=${hiddenAfterArchive.status}`);

    const restored = await request(`/api/admin/projects/${createdId}/restore`, { method: 'POST', headers: authHeaders });
    const visibleAfterRestore = await request('/api/projects/code/IEEE_EEE_11');
    record('restore returns project to public catalogue', restored.status === 200 && visibleAfterRestore.status === 200, `restore=${restored.status}, public=${visibleAfterRestore.status}`);

    const deleted = await request(`/api/admin/projects/${createdId}`, { method: 'DELETE', headers: authHeaders });
    record('temporary project deleted during cleanup', deleted.status === 200, `status ${deleted.status}`);
    createdId = null;

    const afterDelete = await request('/api/admin/projects/next-code?department_id=4', { headers: authHeaders });
    record('code is not reused after delete', afterDelete.status === 200 && afterDelete.body.projectCode === 'IEEE_EEE_12', afterDelete.body?.projectCode || '');
  } finally {
    if (createdId) {
      await request(`/api/admin/projects/${createdId}`, { method: 'DELETE', headers: authHeaders });
    }
  }
}

run()
  .catch((error) => record('unexpected test error', false, error.message))
  .finally(() => {
    const passed = results.filter((item) => item.passed).length;
    const report = { checked_at: new Date().toISOString(), base: BASE, passed, total: results.length, results };
    fs.mkdirSync(path.dirname(REPORT_FILE), { recursive: true });
    fs.writeFileSync(REPORT_FILE, `${JSON.stringify(report, null, 2)}\n`);
    console.log(`API tests: ${passed}/${results.length} passed`);
    console.log(`Wrote ${REPORT_FILE}`);
    if (passed !== results.length) process.exitCode = 1;
  });
