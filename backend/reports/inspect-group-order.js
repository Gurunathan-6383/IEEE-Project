const mysql = require('../node_modules/mysql2/promise');

async function main() {
  const db = await mysql.createConnection({ host: '127.0.0.1', user: 'root', database: 'ieee_projects_madurai_new' });
  const [rows] = await db.query(`
    SELECT p.id, d.name AS department, dm.name AS domain, p.title
    FROM projects p
    JOIN departments d ON d.id = p.department_id
    JOIN domains dm ON dm.id = p.domain_id
    WHERE d.name IN ('CSE / IT', 'B.Sc Computer Science', 'B.Sc IT', 'Artificial Intelligence', 'Data Science')
    ORDER BY d.name, dm.name, p.id
  `);
  await db.end();
  const groups = {};
  for (const row of rows) {
    const key = `${row.department}|${row.domain}`;
    (groups[key] ||= []).push(`${row.id}:${row.title}`);
  }
  console.log(JSON.stringify(groups, null, 2));
}

main().catch((error) => { console.error(error); process.exit(1); });
