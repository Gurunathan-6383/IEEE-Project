const mysql = require('../node_modules/mysql2/promise');

async function main() {
  const db = await mysql.createConnection({ host: '127.0.0.1', user: 'root', database: 'ieee_projects_madurai_new' });

  const cseRemoved = await db.query(`
    SELECT p.id, p.title, p.domain_id, dm.name AS domain, p.technology,
           p.short_description, p.abstract, p.features, p.applications, p.image_url
    FROM projects p
    JOIN departments d ON d.id = p.department_id
    JOIN domains dm ON dm.id = p.domain_id
    WHERE d.name = 'CSE / IT'
      AND dm.name IN ('General Projects', 'Interdisciplinary', 'Management Systems')
    ORDER BY p.id
  `);

  const affected = await db.query(`
    SELECT p.id, p.title, d.name AS department, dm.id AS domain_id, dm.name AS domain,
           p.technology, p.short_description
    FROM projects p
    JOIN departments d ON d.id = p.department_id
    JOIN domains dm ON dm.id = p.domain_id
    WHERE d.name IN ('B.Sc Computer Science', 'B.Sc IT', 'Artificial Intelligence')
    ORDER BY d.name, p.id
  `);

  const departments = await db.query(`
    SELECT d.id, d.name, d.slug, d.category_id, c.name AS category
    FROM departments d JOIN categories c ON c.id = d.category_id
    WHERE d.name IN ('B.Sc Computer Science', 'B.Sc IT', 'Artificial Intelligence', 'CSE / IT')
    ORDER BY d.id
  `);

  const domains = await db.query(`
    SELECT dm.id, dm.name, dm.slug, dm.department_id, d.name AS department
    FROM domains dm JOIN departments d ON d.id = dm.department_id
    WHERE d.name IN ('B.Sc Computer Science', 'B.Sc IT', 'Artificial Intelligence', 'CSE / IT')
    ORDER BY d.name, dm.name
  `);

  await db.end();
  console.log(JSON.stringify({
    cseRemoved: cseRemoved[0],
    affected: affected[0],
    departments: departments[0],
    domains: domains[0],
  }, null, 2));
}

main().catch((error) => { console.error(error); process.exit(1); });
