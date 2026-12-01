require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
(async () => {
  const conn = await mysql.createConnection({ host: process.env.DB_HOST||'127.0.0.1', port:+(process.env.DB_PORT||3306), user:process.env.DB_USER||'root', password:process.env.DB_PASSWORD||'', database:process.env.DB_NAME||'ieee_projects_madurai_new' });
  const cols = {
    base_paper_publisher: 'VARCHAR(255) NULL',
    base_paper_publication: 'VARCHAR(255) NULL',
    base_paper_keywords: 'TEXT NULL',
    base_paper_publication_type: 'VARCHAR(80) NULL',
    base_paper_citation: 'TEXT NULL',
    base_paper_pdf_url: 'VARCHAR(500) NULL',
    base_paper_verified: 'TINYINT(1) NOT NULL DEFAULT 0',
    base_paper_source: 'VARCHAR(80) NULL',
    base_paper_abstract: 'TEXT NULL',
  };
  const [rows] = await conn.query("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='projects'");
  const existing = new Set(rows.map(r=>r.COLUMN_NAME));
  for (const [name, def] of Object.entries(cols)) {
    if (existing.has(name)) { console.log('exists', name); continue; }
    await conn.query(`ALTER TABLE projects ADD COLUMN ${name} ${def}`);
    console.log('added', name);
  }
  await conn.end();
})().catch(e=>{console.error(e.message); process.exit(1);});
