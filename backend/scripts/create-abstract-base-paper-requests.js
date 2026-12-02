
// Safe migration: creates the table if missing and adds only missing columns.
// Existing requests and project records are preserved.

require('dotenv').config({
  path: require('path').join(__dirname, '..', '.env'),
});

const mysql = require('mysql2/promise');

const REQUIRED_COLUMNS = {
  project_title: 'VARCHAR(255) NULL',
  category_name: 'VARCHAR(150) NULL',
  category_slug: 'VARCHAR(100) NULL',
  domain_name: 'VARCHAR(150) NULL',
  domain_slug: 'VARCHAR(100) NULL',
  request_type: "VARCHAR(30) NOT NULL DEFAULT 'both'",
  access_token: 'VARCHAR(100) NULL',
  access_token_expires_at: 'DATETIME NULL',
};

async function main() {
  const database = process.env.DB_NAME || 'ieee_projects_madurai_new';

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database,
    ...(process.env.DB_SSL === 'true'
      ? { ssl: { rejectUnauthorized: false } }
      : {}),
  });

  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS abstract_base_paper_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        project_id INT NULL,
        project_code VARCHAR(64) NULL,
        project_name VARCHAR(200) NOT NULL,
        name VARCHAR(150) NOT NULL,
        email VARCHAR(190) NOT NULL,
        mobile VARCHAR(30) NOT NULL,
        college VARCHAR(200) NOT NULL,
        submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_abp_project (project_id),
        INDEX idx_abp_email (email),
        INDEX idx_abp_submitted (submitted_at),
        FOREIGN KEY (project_id)
          REFERENCES projects(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    for (const [column, definition] of Object.entries(REQUIRED_COLUMNS)) {
      const [[existing]] = await connection.query(
        `SELECT COUNT(*) AS total
         FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'abstract_base_paper_requests'
         AND COLUMN_NAME = ?`,
        [column],
      );

      if (Number(existing.total) === 0) {
        await connection.query(
          `ALTER TABLE abstract_base_paper_requests
           ADD COLUMN \`${column}\` ${definition}`,
        );
        console.log(`Added column: ${column}`);
      } else {
        console.log(`Already exists: ${column}`);
      }
    }

    const [[result]] = await connection.query(
      'SELECT COUNT(*) AS total FROM abstract_base_paper_requests',
    );

    console.log(`Migration completed for database: ${database}`);
    console.log(`Existing requests preserved: ${result.total}`);
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('Migration failed:', error.message);
  process.exit(1);
});
