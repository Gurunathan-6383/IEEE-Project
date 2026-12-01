require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
(async () => {
  const c = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });
  const [cols] = await c.query("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='projects' AND COLUMN_NAME='conclusion'");
  if (!cols.length) { await c.query('ALTER TABLE projects ADD COLUMN conclusion TEXT NULL'); console.log('added conclusion'); }
  const [r] = await c.query("UPDATE projects SET conclusion = CONCAT('The ', title, ' project provides a practical and efficient solution for the identified problem. By applying a structured methodology and appropriate technologies, the system improves reliability, usability, and performance. The project can be extended further with advanced features, real-world deployment, and future research enhancements.') WHERE conclusion IS NULL OR TRIM(conclusion)=''");
  console.log('updated', r.affectedRows);
  await c.end();
})().catch((e) => { console.error(e.message); process.exit(1); });