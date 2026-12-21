// Persistent project-code helpers.
// Engineering: IEEE_* codes. Arts & Science: AS_* codes. CSE and IT share IEEE_CSE.
const pool = require('../db');

const ENGINEERING_PREFIXES = new Map([
  ['CSEIT', 'IEEE_CSE'],
  ['CSE', 'IEEE_CSE'],
  ['IT', 'IEEE_CSE'],
  ['EEE', 'IEEE_EEE'],
  ['ELECTRICAL', 'IEEE_EEE'],
  ['ECE', 'IEEE_ECE'],
  ['ELECTRONICS', 'IEEE_ECE'],
  ['CIVIL', 'IEEE_CIVIL'],
  ['MECHANICAL', 'IEEE_MECH'],
  ['MECH', 'IEEE_MECH'],
  ['CYBERSECURITY', 'IEEE_CYBER'],
  ['CYBER', 'IEEE_CYBER'],
]);

const ARTS_SCIENCE_PREFIXES = new Map([
  ['BSCCOMPUTERSCIENCEIT', 'AS_CS'],
  ['COMPUTERSCIENCE', 'AS_CS'],
  ['INFORMATIONTECHNOLOGY', 'AS_IT'],
  ['BCA', 'AS_BCA'],
  ['COMPUTERAPPLICATIONSBCAMCA', 'AS_BCA'],
  ['COMPUTERAPPLICATIONS', 'AS_BCA'],
  ['ARTIFICIALINTELLIGENCE', 'AS_AI'],
  ['DATASCIENCE', 'AS_DS'],
  ['COMMERCEFINANCE', 'AS_CF'],
  ['COMMERCE', 'AS_CF'],
  ['BUSINESSADMINISTRATIONMANAGEMENT', 'AS_BA'],
  ['BUSINESSADMINISTRATION', 'AS_BA'],
  ['MANAGEMENT', 'AS_BA'],
  ['MATHEMATICS', 'AS_MATH'],
  ['STATISTICS', 'AS_STAT'],
  ['PHYSICS', 'AS_PHY'],
  ['CHEMISTRY', 'AS_CHEM'],
  ['ECONOMICS', 'AS_ECO'],
  ['ENGLISHLANGUAGESTUDIES', 'AS_ENG'],
  ['ENGLISH', 'AS_ENG'],
  ['BIOTECHNOLOGY', 'AS_BIO'],
]);

// Application/Hardware sections are domain-driven. Each domain gets its own
// stable code prefix so admin-generated codes stay predictable.
const DOMAIN_PREFIXES = new Map([
  ['dotnet', 'DN'],
  ['java', 'JA'],
  ['matlab', 'ML'],
  ['python', 'PY'],
  ['vlsi', 'VL'],
  ['ns2', 'NS'],
  ['php', 'PH'],
  ['android', 'AN'],
  ['embedded', 'EM'],
  ['iot', 'IOT'],
  ['iot-based', 'IOT'],
  ['raspberry-pi', 'RS'],
  ['power-electronics', 'PE'],
  ['power-system', 'PS'],
]);

function normalize(value) {
  return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function prefixForDepartment(department, domain) {
  if (!department) return 'IEEE_GEN';
  const categorySlug = String(department.category_slug || '').toLowerCase();
  const isArts = Number(department.category_id) === 2 || categorySlug === 'arts-science';
  const isDomainSection = categorySlug === 'application-projects' || categorySlug === 'hardware-projects';
  if (isDomainSection) {
    const domainSlug = String(domain?.slug || domain || '').toLowerCase();
    if (DOMAIN_PREFIXES.has(domainSlug)) return DOMAIN_PREFIXES.get(domainSlug);
  }
  const candidates = [department.slug, department.name, department.code];
  const map = isArts ? ARTS_SCIENCE_PREFIXES : ENGINEERING_PREFIXES;
  for (const candidate of candidates) {
    const key = normalize(candidate);
    if (map.has(key)) return map.get(key);
  }
  if (isArts) {
    for (const candidate of candidates) {
      const key = normalize(candidate);
      if (ARTS_SCIENCE_PREFIXES.has(key)) return ARTS_SCIENCE_PREFIXES.get(key);
    }
  }
  for (const candidate of candidates) {
    const key = normalize(candidate);
    if (ENGINEERING_PREFIXES.has(key)) return ENGINEERING_PREFIXES.get(key);
  }
  const derived = normalize(department.slug || department.name).replace(/^DEPARTMENT$/, '');
  if (isArts) return derived ? `AS_${derived.slice(0, 8)}` : 'AS_GEN';
  return derived ? `IEEE_${derived}` : 'IEEE_GEN';
}

function formatProjectCode(prefix, sequence) {
  return `${prefix}_${String(sequence).padStart(2, '0')}`;
}

async function ensureCounter(connection, prefix, minimum = 1) {
  await connection.query(
    `INSERT INTO project_code_counters (prefix, next_value)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE next_value = GREATEST(next_value, VALUES(next_value))`,
    [prefix, minimum],
  );
}

async function fetchDepartment(connection, departmentId) {
  const [[department]] = await connection.query(
    `SELECT d.id, d.name, d.slug, d.category_id, c.slug AS category_slug
     FROM departments d LEFT JOIN categories c ON c.id = d.category_id
     WHERE d.id = ?`,
    [departmentId],
  );
  return department || null;
}

async function fetchDomain(connection, domainId) {
  if (!domainId) return null;
  const [[domain]] = await connection.query(
    `SELECT dm.id, dm.name, dm.slug, dm.department_id
     FROM domains dm WHERE dm.id = ?`,
    [domainId],
  );
  return domain || null;
}

async function prefixForDepartmentId(connection, departmentId) {
  return prefixForDepartment(await fetchDepartment(connection, departmentId));
}

// Allocates the next sequence for the prefix without ever reusing a number
// after archiving. Caller owns the connection/transaction.
async function allocateProjectCode(connection, department, domain) {
  const prefix = prefixForDepartment(department, domain);
  const [[counter]] = await connection.query(
    'SELECT next_value FROM project_code_counters WHERE prefix = ? FOR UPDATE',
    [prefix],
  );
  if (!counter) {
    await ensureCounter(connection, prefix, 2);
    return formatProjectCode(prefix, 1);
  }
  await connection.query('UPDATE project_code_counters SET next_value = next_value + 1 WHERE prefix = ?', [prefix]);
  return formatProjectCode(prefix, counter.next_value);
}

async function allocateProjectCodeByDepartmentId(departmentId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const department = await fetchDepartment(connection, departmentId);
    if (!department) throw new Error('The selected department does not exist.');
    const code = await allocateProjectCode(connection, department);
    await connection.commit();
    return code;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  PREFIXES: ENGINEERING_PREFIXES,
  ENGINEERING_PREFIXES,
  ARTS_SCIENCE_PREFIXES,
  DOMAIN_PREFIXES,
  formatProjectCode,
  prefixForDepartment,
  prefixForDepartmentId,
  fetchDepartment,
  fetchDomain,
  allocateProjectCode,
  allocateProjectCodeByDepartmentId,
  ensureCounter,
};
