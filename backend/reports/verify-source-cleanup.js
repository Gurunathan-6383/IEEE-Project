// Source-level check: user-facing catalogs and runtime pages must not define retired labels.
// Guard constants and migration lookup strings are intentionally excluded.
const fs = require('fs');
const path = require('path');
const { CATALOG } = require('../lib/project-catalog');
const { isRemovedDepartmentName, isRemovedDomainName } = require('../lib/cleanup-map');

const root = path.resolve(__dirname, '..', '..');
const sourceFiles = [
  'backend/lib/project-catalog.js',
  'backend/scripts/init-db.js',
  'backend/routes/public.js',
  'frontend/src/data/fallback.js',
  'frontend/src/pages/Home.jsx',
  'frontend/src/components/Layout.jsx',
  'frontend/src/pages/CategoryPage.jsx',
  'frontend/src/pages/Projects.jsx',
  'frontend/src/pages/ProjectDetails.jsx',
  'frontend/src/pages/Checkout.jsx',
  'frontend/src/pages/Contact.jsx',
];

const retiredTextPatterns = [
  ['B.Sc IT', /\bB\.Sc\s+IT\b/i],
  ['B.Sc Computer Science', /\bB\.Sc\s+Computer Science\b(?!\s*\/\s*IT\b)/i],
  ['General Projects', /\bGeneral Projects\b/i],
  ['Interdisciplinary', /\bInterdisciplinary\b/i],
  ['Management Systems', /\bManagement Systems\b/i],
  ['AI & Data Science', /\bAI\s*&\s*Data Science\b/i],
  ['Other Departments', /\bOther Departments\b/i],
];

const failures = [];

for (const key of Object.keys(CATALOG)) {
  const [department, domain] = key.split('|');
  if (isRemovedDepartmentName(department)) failures.push(`catalog department is retired: ${department}`);
  if (isRemovedDomainName(domain)) failures.push(`catalog domain is retired: ${domain}`);
}

for (const relativePath of sourceFiles) {
  const filePath = path.join(root, relativePath);
  if (!fs.existsSync(filePath)) {
    failures.push(`source file is missing: ${relativePath}`);
    continue;
  }
  const text = fs.readFileSync(filePath, 'utf8');
  for (const [label, pattern] of retiredTextPatterns) {
    if (pattern.test(text)) failures.push(`${relativePath} still contains retired label: ${label}`);
  }
}

const sortNames = (values) => [...values].sort((a, b) => a.localeCompare(b));
const artsDepartments = [...new Set(Object.keys(CATALOG).map((key) => key.split('|')[0]))]
  .filter((name) => ['B.Sc Computer Science / IT', 'BCA', 'Data Science', 'Commerce', 'Mathematics', 'Physics', 'Chemistry', 'Biotechnology'].includes(name));
const expectedArts = sortNames(['B.Sc Computer Science / IT', 'BCA', 'Data Science', 'Commerce', 'Mathematics', 'Physics', 'Chemistry', 'Biotechnology']);
artsDepartments.sort((a, b) => a.localeCompare(b));
if (JSON.stringify(artsDepartments) !== JSON.stringify(expectedArts)) {
  failures.push(`arts departments in catalog are ${JSON.stringify(artsDepartments)}`);
}

console.log(`Catalog groups checked: ${Object.keys(CATALOG).length}`);
console.log('User-facing source files checked:', sourceFiles.length);
console.log('Arts departments in catalog:', JSON.stringify(artsDepartments));

if (failures.length) throw new Error(`Source verification failures (${failures.length}):\n- ${failures.join('\n- ')}`);
console.log('SOURCE CLEANUP VERIFICATION PASSED');
