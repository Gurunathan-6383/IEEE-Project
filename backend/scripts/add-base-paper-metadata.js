// Safe additive migration for base paper metadata fields.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const REPORT = path.join(__dirname, '..', 'reports', 'add-base-paper-metadata-report.json');
const COLUMNS = {
  base_paper_title: 'VARCHAR(500) NULL',
  base_paper_authors: 'VARCHAR(500) NULL',
  base_paper_journal: 'VARCHAR(255) NULL',
  base_paper_year: 'VARCHAR(20) NULL',
  base_paper_doi: 'VARCHAR(255) NULL',
  base_paper_summary: 'TEXT NULL',
  base_paper_contribution: 'TEXT NULL',
};

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });
  try {
    const [rows] = await conn.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME='projects'`
    );
    const existing = new Set(rows.map((r) => r.COLUMN_NAME));
    const added = [];
    for (const [name, def] of Object.entries(COLUMNS)) {
      if (existing.has(name)) continue;
      await conn.query(`ALTER TABLE projects ADD COLUMN ${name} ${def}`);
      added.push(name);
      console.log('Added', name);
    }
    const report = { migratedAt: new Date().toISOString(), added, existing: Object.keys(COLUMNS).filter((n) => existing.has(n)) };
    fs.mkdirSync(path.dirname(REPORT), { recursive: true });
    fs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
    console.log('Report:', REPORT);
  } finally {
    await conn.end();
  }
}

main().catch((e) => { console.error(e.message); process.exit(1); });