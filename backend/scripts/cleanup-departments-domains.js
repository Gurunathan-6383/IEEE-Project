require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
const {
  REMOVED_DOMAIN_NAMES,
  COMBINED_DEPARTMENT_NAME,
  AI_DESTINATION_DEPARTMENT,
  DOMAIN_REASSIGNMENTS,
} = require('../lib/cleanup-map');
const { slugify } = require('../lib/project-catalog');

const dryRun = process.argv.includes('--dry-run');

async function connect() {
  return mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });
}

async function rows(connection, sql, params = []) {
  return (await connection.query(sql, params))[0];
}

async function findDepartment(connection, name, categorySlug) {
  const result = await rows(
    connection,
    `SELECT d.* FROM departments d
     JOIN categories c ON c.id = d.category_id
     WHERE d.name = ? AND c.slug = ?`,
    [name, categorySlug],
  );
  return result[0] || null;
}

async function findDomain(connection, departmentId, name) {
  const result = await rows(connection, 'SELECT * FROM domains WHERE department_id = ? AND name = ?', [departmentId, name]);
  return result[0] || null;
}

async function mergeDepartment(connection, source, target) {
  if (!source || !target || source.id === target.id) return 0;
  const sourceDomains = await rows(connection, 'SELECT * FROM domains WHERE department_id = ? ORDER BY id', [source.id]);
  for (const domain of sourceDomains) {
    const existing = await rows(
      connection,
      'SELECT id FROM domains WHERE department_id = ? AND slug = ?',
      [target.id, domain.slug],
    );
    if (existing.length) {
      await connection.query('UPDATE projects SET domain_id = ? WHERE domain_id = ?', [existing[0].id, domain.id]);
      await connection.query('DELETE FROM domains WHERE id = ?', [domain.id]);
    } else {
      await connection.query('UPDATE domains SET department_id = ? WHERE id = ?', [target.id, domain.id]);
    }
  }
  const [result] = await connection.query(
    'UPDATE projects SET department_id = ?, category_id = ? WHERE department_id = ?',
    [target.id, target.category_id, source.id],
  );
  await connection.query('DELETE FROM departments WHERE id = ?', [source.id]);
  return result.affectedRows;
}

async function runReassignments(connection) {
  let changed = 0;
  for (const [departmentName, titleMap] of Object.entries(DOMAIN_REASSIGNMENTS)) {
    for (const [title, targetDomainName] of Object.entries(titleMap)) {
      const result = await rows(
        connection,
        `SELECT p.id, p.domain_id, dm.name AS old_domain
         FROM projects p
         JOIN departments d ON d.id = p.department_id
         JOIN domains dm ON dm.id = p.domain_id
         WHERE d.name = ? AND p.title = ?`,
        [departmentName, title],
      );
      if (result.length !== 1) {
        throw new Error(`Expected one project "${title}" in ${departmentName}, found ${result.length}.`);
      }
      const department = await findDepartment(connection, departmentName, departmentName.startsWith('B.Sc') ? 'arts-science' : 'engineering');
      const targetDomain = await findDomain(connection, department.id, targetDomainName);
      if (!targetDomain) throw new Error(`Target domain "${targetDomainName}" is missing for ${departmentName}.`);
      if (result[0].domain_id !== targetDomain.id) {
        await connection.query('UPDATE projects SET domain_id = ? WHERE id = ?', [targetDomain.id, result[0].id]);
        changed += 1;
      }
    }
  }
  return changed;
}

async function verify(connection) {
  const one = async (sql, params = []) => (await rows(connection, sql, params))[0];
  const checks = {};
  checks.projects = (await one('SELECT COUNT(*) AS value FROM projects')).value;
  checks.withoutDepartment = (await one('SELECT COUNT(*) AS value FROM projects WHERE department_id IS NULL')).value;
  checks.withoutDomain = (await one('SELECT COUNT(*) AS value FROM projects WHERE domain_id IS NULL')).value;
  checks.wrongDomainDepartment = (await one(`
    SELECT COUNT(*) AS value FROM projects p
    JOIN domains dm ON dm.id = p.domain_id
    WHERE dm.department_id <> p.department_id
  `)).value;
  checks.wrongCategoryDepartment = (await one(`
    SELECT COUNT(*) AS value FROM projects p
    JOIN departments d ON d.id = p.department_id
    WHERE d.category_id <> p.category_id
  `)).value;
  checks.removedDomainProjects = (await one(`
    SELECT COUNT(*) AS value FROM projects p
    JOIN domains dm ON dm.id = p.domain_id
    WHERE dm.name IN (${REMOVED_DOMAIN_NAMES.map(() => '?').join(', ')})
  `, REMOVED_DOMAIN_NAMES)).value;
  checks.removedDomainRows = (await one(`
    SELECT COUNT(*) AS value FROM domains
    WHERE name IN (${REMOVED_DOMAIN_NAMES.map(() => '?').join(', ')})
  `, REMOVED_DOMAIN_NAMES)).value;
  checks.legacyArtsDepartments = (await one(`
    SELECT COUNT(*) AS value FROM departments
    WHERE name IN ('B.Sc Computer Science', 'B.Sc IT', 'Artificial Intelligence')
  `)).value;
  checks.combinedDepartment = (await one('SELECT COUNT(*) AS value FROM departments WHERE name = ?', [COMBINED_DEPARTMENT_NAME])).value;
  checks.domainsBelowFour = (await one(`
    SELECT COUNT(*) AS value FROM (
      SELECT dm.id FROM domains dm
      LEFT JOIN projects p ON p.domain_id = dm.id
      GROUP BY dm.id HAVING COUNT(p.id) < 4
    ) low
  `)).value;

  const invalid = Object.entries(checks).filter(([key, value]) => {
    if (key === 'projects') return value !== 427;
    if (key === 'combinedDepartment') return value !== 1;
    return value !== 0;
  });
  return { checks, invalid };
}

async function snapshot(connection) {
  const [projects] = await rows(connection, 'SELECT COUNT(*) AS value FROM projects');
  const [students] = await rows(connection, 'SELECT COUNT(*) AS value FROM students');
  const [orders] = await rows(connection, 'SELECT COUNT(*) AS value FROM orders');
  const [orderItems] = await rows(connection, 'SELECT COUNT(*) AS value FROM order_items');
  return {
    projects: projects.value,
    students: students.value,
    orders: orders.value,
    orderItems: orderItems.value,
  };
}

async function main() {
  const connection = await connect();
  try {
    const before = await snapshot(connection);
    console.log('Before:', JSON.stringify(before));

    if (dryRun) {
      const plan = await rows(connection, `
        SELECT d.name AS department, dm.name AS domain, COUNT(*) AS count
        FROM projects p
        JOIN departments d ON d.id = p.department_id
        JOIN domains dm ON dm.id = p.domain_id
        WHERE (d.name = 'CSE / IT' OR d.name IN ('B.Sc Computer Science', 'B.Sc IT', 'Artificial Intelligence'))
          AND (dm.name IN (${REMOVED_DOMAIN_NAMES.map(() => '?').join(', ')}) OR d.name IN ('B.Sc IT', 'Artificial Intelligence'))
        GROUP BY d.name, dm.name ORDER BY d.name, dm.name
      `, REMOVED_DOMAIN_NAMES);
      console.log('Dry run only. No database changes were made.');
      console.log('Affected groups:', JSON.stringify(plan, null, 2));
      return;
    }

    await connection.query('START TRANSACTION');
    try {
      const reassigned = await runReassignments(connection);
      const removedDomains = await rows(
        connection,
        `SELECT dm.*, d.name AS department FROM domains dm
         JOIN departments d ON d.id = dm.department_id
         WHERE dm.name IN (${REMOVED_DOMAIN_NAMES.map(() => '?').join(', ')}) ORDER BY dm.id`,
        REMOVED_DOMAIN_NAMES,
      );
      for (const domain of removedDomains) {
        const [[used]] = await connection.query('SELECT COUNT(*) AS count FROM projects WHERE domain_id = ?', [domain.id]);
        if (used.count) throw new Error(`Domain ${domain.id} (${domain.name}) still has ${used.count} project(s).`);
        await connection.query('DELETE FROM domains WHERE id = ?', [domain.id]);
      }

      const bscCs = await rows(connection, `
        SELECT d.* FROM departments d JOIN categories c ON c.id = d.category_id
        WHERE d.name = 'B.Sc Computer Science' AND c.slug = 'arts-science'
      `).then((result) => result[0] || null);
      const bscIt = await rows(connection, `
        SELECT d.* FROM departments d JOIN categories c ON c.id = d.category_id
        WHERE d.name = 'B.Sc IT' AND c.slug = 'arts-science'
      `).then((result) => result[0] || null);
      const aiArts = await rows(connection, `
        SELECT d.* FROM departments d JOIN categories c ON c.id = d.category_id
        WHERE d.name = 'Artificial Intelligence' AND c.slug = 'arts-science'
      `).then((result) => result[0] || null);
      const dataScience = await rows(connection, `
        SELECT d.* FROM departments d JOIN categories c ON c.id = d.category_id
        WHERE d.name = ? AND c.slug = 'arts-science'
      `, [AI_DESTINATION_DEPARTMENT]).then((result) => result[0] || null);

      if (!bscCs || !bscIt || !aiArts || !dataScience) {
        throw new Error(`Required department is missing: bscCs=${!!bscCs}, bscIt=${!!bscIt}, aiArts=${!!aiArts}, dataScience=${!!dataScience}.`);
      }

      await connection.query(
        'UPDATE departments SET name = ?, slug = ? WHERE id = ?',
        [COMBINED_DEPARTMENT_NAME, slugify(COMBINED_DEPARTMENT_NAME), bscCs.id],
      );
      const mergedIt = await mergeDepartment(connection, bscIt, { ...bscCs, name: COMBINED_DEPARTMENT_NAME });
      const mergedAi = await mergeDepartment(connection, aiArts, dataScience);
      await connection.query('COMMIT');

      const after = await snapshot(connection);
      const { checks, invalid } = await verify(connection);
      console.log(`Reassigned ${reassigned} project(s), removed ${removedDomains.length} obsolete domain(s).`);
      console.log(`Merged ${mergedIt} B.Sc IT project(s) and ${mergedAi} Arts AI project(s).`);
      console.log('After:', JSON.stringify(after));
      console.log('Verification:', JSON.stringify(checks));
      if (invalid.length) throw new Error(`Verification failed: ${invalid.map(([key, value]) => `${key}=${value}`).join(', ')}`);
      if (JSON.stringify(before) !== JSON.stringify(after)) {
        throw new Error(`Preserved-record check failed: before=${JSON.stringify(before)} after=${JSON.stringify(after)}`);
      }
      console.log('CLEANUP COMPLETE: no projects, students, orders or order items were deleted.');
    } catch (error) {
      await connection.query('ROLLBACK');
      throw error;
    }
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('Cleanup failed:', error.message);
  process.exit(1);
});
