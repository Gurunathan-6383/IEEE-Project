// Verifies the IEEE 2026 in-place catalogue migration and its preserved data.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const fs = require('fs');
const path = require('path');
const pool = require('../db');

const DATA_FILE = path.join(__dirname, '..', 'data', 'ieee-2026-projects-full.json');
const IMAGE_DIR = path.join(__dirname, '..', '..', 'frontend', 'public', 'images', 'projects');
const REPORT_FILE = path.join(__dirname, '..', 'reports', 'ieee-2026-verification.json');

const EXPECTED_COUNTS = {
  'CSE / IT': 20,
  EEE: 10,
  ECE: 10,
  Civil: 10,
  Mechanical: 10,
  Cybersecurity: 10,
};

const EXPECTED_PREFIX = {
  'CSE / IT': 'IEEE_CSE',
  EEE: 'IEEE_EEE',
  ECE: 'IEEE_ECE',
  Civil: 'IEEE_CIVIL',
  Mechanical: 'IEEE_MECH',
  Cybersecurity: 'IEEE_CYBER',
};

const REQUIRED_FIELDS = [
  'short_description', 'description', 'technology', 'image_url', 'difficulty_level',
  'project_type', 'implementation_methodology', 'ieee_reference', 'reference_status',
];

function addFailure(failures, condition, message) {
  if (!condition) failures.push(message);
}

async function verify() {
  const expected = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  const failures = [];
  const checks = {};

  const [[totals]] = await pool.query(
    `SELECT COUNT(*) AS total, SUM(status = 1) AS active, SUM(status = 0) AS archived,
            COUNT(project_code) AS coded, COUNT(DISTINCT project_code) AS unique_codes
     FROM projects`,
  );
  checks.totals = totals;
  addFailure(failures, Number(totals.active) === 70, `Expected 70 active projects, found ${totals.active}`);
  addFailure(failures, Number(totals.archived) === 427, `Expected 427 archived projects, found ${totals.archived}`);
  addFailure(failures, Number(totals.coded) === 70, `Expected 70 coded projects, found ${totals.coded}`);
  addFailure(failures, Number(totals.unique_codes) === 70, `Expected 70 unique codes, found ${totals.unique_codes}`);

  const [departmentRows] = await pool.query(
    `SELECT d.id, d.name, d.slug, COUNT(p.id) AS active
     FROM departments d LEFT JOIN projects p ON p.department_id = d.id AND p.status = 1
     WHERE d.category_id = 1 GROUP BY d.id, d.name, d.slug ORDER BY d.id`,
  );
  checks.departments = departmentRows;
  addFailure(
    failures,
    departmentRows.length === 6 && departmentRows.every((row) => EXPECTED_COUNTS[row.name] === row.active),
    `Unexpected engineering departments/counts: ${JSON.stringify(departmentRows)}`,
  );

  const [activeProjects] = await pool.query(
    `SELECT p.*, d.name AS department_name, dm.name AS domain_name
     FROM projects p JOIN departments d ON d.id = p.department_id
     JOIN domains dm ON dm.id = p.domain_id
     WHERE p.status = 1 ORDER BY p.project_code`,
  );
  checks.active_project_count = activeProjects.length;
  addFailure(failures, activeProjects.length === 70, `Expected 70 active rows, found ${activeProjects.length}`);

  const seen = new Map();
  const activeIds = new Set(activeProjects.map((project) => project.id));
  const suffixes = new Map();
  for (const project of activeProjects) {
    const code = String(project.project_code || '');
    const prefix = EXPECTED_PREFIX[project.department_name];
    const match = code.match(/^(IEEE_[A-Z]+)_(\d{2})$/);
    addFailure(failures, Boolean(match), `Invalid project code ${code || '(empty)'} for id ${project.id}`);
    addFailure(failures, prefix === code.split('_').slice(0, 2).join('_'), `Wrong prefix ${code} for ${project.department_name}`);
    addFailure(failures, !code.startsWith('IEEE_IT'), `Forbidden IEEE_IT code found: ${code}`);
    addFailure(failures, !seen.has(code), `Duplicate code ${code}`);
    seen.set(code, project.id);
    if (match) suffixes.set(match[1], [...(suffixes.get(match[1]) || []), Number(match[2])]);
    addFailure(failures, Number(project.price) > 0, `Missing price for ${code}`);
    addFailure(failures, Boolean(project.domain_name), `Missing domain for ${code}`);
    for (const field of REQUIRED_FIELDS) {
      addFailure(failures, Boolean(String(project[field] || '').trim()), `Missing ${field} for ${code}`);
    }
    if (project.reference_status === 'verified') {
      addFailure(failures, Boolean(project.reference_doi), `Verified reference missing DOI for ${code}`);
      addFailure(failures, Boolean(project.reference_link), `Verified reference missing link for ${code}`);
    }
    if (project.reference_status === 'unavailable') {
      addFailure(failures, !project.reference_doi && !project.reference_link, `Unavailable reference still claims DOI/link for ${code}`);
    }
  }
  for (const [prefix, values] of suffixes) {
    const sorted = [...values].sort((a, b) => a - b);
    const expectedSequence = Array.from({ length: values.length }, (_, index) => index + 1);
    addFailure(
      failures,
      JSON.stringify(sorted) === JSON.stringify(expectedSequence),
      `Sequence gap or reuse for ${prefix}: ${sorted.join(',')}`,
    );
  }

  const [counters] = await pool.query('SELECT prefix, next_value FROM project_code_counters ORDER BY prefix');
  checks.counters = counters;
  for (const [prefix, values] of suffixes) {
    const max = Math.max(...values);
    const counter = counters.find((row) => row.prefix === prefix);
    // A counter may be ahead of the active maximum because the API test deliberately
    // consumes and deletes a code to prove that codes are never reused.
    addFailure(failures, counter && counter.next_value >= max + 1, `Counter ${prefix} should be at least ${max + 1}`);
  }

  const [images] = await pool.query('SELECT id, project_id, image_url FROM project_images ORDER BY id');
  const imageRowsForNew = images.filter((image) => activeIds.has(image.project_id));
  checks.project_image_rows = images.length;
  checks.image_rows_for_new_projects = imageRowsForNew.length;
  addFailure(failures, imageRowsForNew.length === 70, `Expected 70 image rows for new projects, found ${imageRowsForNew.length}`);
  addFailure(failures, images.some((image) => image.project_id === 1), 'Legacy project image history was not preserved');

  const [[orders]] = await pool.query('SELECT COUNT(*) AS count FROM orders');
  const [[orderItems]] = await pool.query('SELECT COUNT(*) AS count FROM order_items');
  const [[students]] = await pool.query('SELECT COUNT(*) AS count FROM students');
  const [[legacyProject]] = await pool.query('SELECT id, title, status, archived_at FROM projects WHERE id = 1');
  checks.preserved = { orders: orders.count, order_items: orderItems.count, students: students.count, legacy_project: legacyProject };
  addFailure(failures, orders.count >= 1, 'Existing order was lost');
  addFailure(failures, orderItems.count >= 1, 'Existing order item was lost');
  addFailure(failures, students.count >= 1, 'Existing student was lost');
  addFailure(failures, legacyProject.id === 1 && legacyProject.status === 0 && Boolean(legacyProject.archived_at), 'Legacy project 1 was not safely archived');

  const missingImages = [];
  for (const project of activeProjects) {
    const slug = path.basename(String(project.image_url || ''), path.extname(project.image_url || ''));
    const file = path.join(IMAGE_DIR, `${slug}.webp`);
    if (!fs.existsSync(file) || fs.statSync(file).size < 10000) missingImages.push(project.project_code);
  }
  checks.missing_image_files = missingImages;
  addFailure(failures, missingImages.length === 0, `Missing or empty image files: ${missingImages.join(', ')}`);

  const sourceCodes = expected.map((project) => project.project_code).sort();
  const dbCodes = activeProjects.map((project) => project.project_code).sort();
  addFailure(failures, JSON.stringify(sourceCodes) === JSON.stringify(dbCodes), 'Database codes do not match the generated catalogue');

  const report = {
    checked_at: new Date().toISOString(),
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
    checks,
    failures,
    status: failures.length ? 'failed' : 'passed',
  };
  fs.mkdirSync(path.dirname(REPORT_FILE), { recursive: true });
  fs.writeFileSync(REPORT_FILE, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`IEEE 2026 verification: ${report.status.toUpperCase()}`);
  console.log(`Active ${totals.active}; archived ${totals.archived}; unique codes ${totals.unique_codes}`);
  console.log(`Department counts: ${departmentRows.map((row) => `${row.name}=${row.active}`).join(', ')}`);
  console.log(`Missing image files: ${missingImages.length}`);
  if (failures.length) {
    for (const failure of failures) console.error(`FAIL: ${failure}`);
  }
  console.log(`Wrote ${REPORT_FILE}`);
  return report;
}

verify()
  .then((report) => { if (report.failures.length) process.exitCode = 1; })
  .catch((error) => { console.error('Verification failed:', error); process.exitCode = 1; })
  .finally(() => pool.end());
