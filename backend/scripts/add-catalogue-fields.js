// Safe additive migration for catalogue/detail fields.
// Adds missing columns and upload directories only; never deletes or resets data.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const REPORT_FILE = path.join(__dirname, '..', 'reports', 'add-catalogue-fields-report.json');

const COLUMNS = {
  introduction: 'TEXT NULL',
  disadvantages: 'TEXT NULL',
  module_description: 'TEXT NULL',
  discount_percent: 'DECIMAL(5,2) NOT NULL DEFAULT 0',
  base_paper_url: 'VARCHAR(500) NULL',
  base_paper_file: 'VARCHAR(500) NULL',
  video_url: 'VARCHAR(500) NULL',
  video_file: 'VARCHAR(500) NULL',
};

async function ensureDirectories() {
  const dirs = [
    path.join(__dirname, '..', 'uploads', 'papers'),
    path.join(__dirname, '..', 'uploads', 'videos'),
  ];
  for (const dir of dirs) fs.mkdirSync(dir, { recursive: true });
  return dirs;
}

async function runMigration() {
  const createdDirs = await ensureDirectories();
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });

  try {
    const [rows] = await connection.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'projects'`,
    );
    const existing = new Set(rows.map((row) => row.COLUMN_NAME));
    const added = [];
    for (const [name, definition] of Object.entries(COLUMNS)) {
      if (existing.has(name)) continue;
      await connection.query(`ALTER TABLE projects ADD COLUMN ${name} ${definition}`);
      added.push(name);
      console.log(`Added projects.${name}`);
    }

    const report = {
      migratedAt: new Date().toISOString(),
      database: process.env.DB_NAME || 'ieee_projects_madurai_new',
      createdDirectories: createdDirs,
      addedColumns: added,
      existingColumns: Object.keys(COLUMNS).filter((name) => existing.has(name)),
    };
    fs.mkdirSync(path.dirname(REPORT_FILE), { recursive: true });
    fs.writeFileSync(REPORT_FILE, JSON.stringify(report, null, 2));
    console.log(`Report written: ${REPORT_FILE}`);
    return report;
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  runMigration().catch((error) => {
    console.error('Catalogue field migration failed:', error.message);
    process.exit(1);
  });
}

module.exports = { runMigration, COLUMNS };
