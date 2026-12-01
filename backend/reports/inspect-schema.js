const mysql = require('../node_modules/mysql2/promise');

async function main() {
  const db = await mysql.createConnection({ host: '127.0.0.1', user: 'root', database: 'ieee_projects_madurai_new' });

  const tables = {};
  for (const table of ['categories', 'departments', 'domains', 'projects']) {
    const [rows] = await db.query(`SHOW CREATE TABLE ${table}`);
    tables[table] = rows[0]['Create Table'];
  }

  const [categoryRows] = await db.query('SELECT * FROM categories ORDER BY id');
  const [departmentRows] = await db.query(`
    SELECT d.id, d.name, d.slug, d.category_id, c.name AS category,
           (SELECT COUNT(*) FROM projects p WHERE p.department_id = d.id) AS project_count,
           (SELECT COUNT(*) FROM domains dm WHERE dm.department_id = d.id) AS domain_count
    FROM departments d JOIN categories c ON c.id = d.category_id
    ORDER BY d.category_id, d.id
  `);
  const [removedDomainRows] = await db.query(`
    SELECT dm.id, dm.name, dm.slug, d.name AS department, c.name AS category,
           (SELECT COUNT(*) FROM projects p WHERE p.domain_id = dm.id) AS project_count
    FROM domains dm JOIN departments d ON d.id = dm.department_id JOIN categories c ON c.id = d.category_id
    WHERE dm.name IN ('General Projects', 'Interdisciplinary', 'Management Systems')
    ORDER BY dm.name, d.name
  `);
  const [dataScienceRows] = await db.query(`
    SELECT p.id, p.title, dm.name AS domain
    FROM projects p JOIN departments d ON d.id = p.department_id JOIN domains dm ON dm.id = p.domain_id
    WHERE d.name = 'Data Science' ORDER BY p.id
  `);
  const [bcaRows] = await db.query(`
    SELECT p.id, p.title, dm.name AS domain
    FROM projects p JOIN departments d ON d.id = p.department_id JOIN domains dm ON dm.id = p.domain_id
    WHERE d.name = 'BCA' ORDER BY p.id
  `);

  await db.end();
  console.log(JSON.stringify({ tables, categoryRows, departmentRows, removedDomainRows, dataScienceRows, bcaRows }, null, 2));
}

main().catch((error) => { console.error(error); process.exit(1); });
