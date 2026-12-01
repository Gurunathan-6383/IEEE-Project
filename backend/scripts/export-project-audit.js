require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });
  const [rows] = await connection.query(`
    SELECT p.id, p.title, p.slug, p.category_id, p.department_id, p.domain_id,
           p.short_description, p.description, p.technology, p.image_url,
           p.abstract, p.features, p.applications, p.hardware_requirements,
           c.name AS category_name, d.name AS department_name, dm.name AS domain_name
    FROM projects p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN departments d ON d.id = p.department_id
    LEFT JOIN domains dm ON dm.id = p.domain_id
    ORDER BY p.id
  `);
  const [departments] = await connection.query('SELECT id, category_id, name, slug FROM departments ORDER BY id');
  const [domains] = await connection.query('SELECT id, department_id, name, slug FROM domains ORDER BY id');
  await connection.end();
  const outDir = path.join(__dirname, '..', 'reports');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'project-audit.json'), JSON.stringify({ projects: rows, departments, domains }, null, 2));
  console.log(`Exported ${rows.length} projects to backend/reports/project-audit.json`);
}
main().catch((error) => { console.error(error); process.exit(1); });
