require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

const TEXT_COLUMNS = [
  'short_description', 'description', 'abstract', 'problem_statement', 'existing_system',
  'proposed_system', 'system_architecture', 'objectives', 'features', 'modules',
  'technologies_detail', 'software_requirements', 'hardware_requirements', 'advantages',
  'applications', 'future_scope',
];

const PATTERNS = {
  legacyBscCs: /\bB\.Sc Computer Science\b(?!\s*\/\s*IT)/i,
  legacyBscIt: /\bB\.Sc IT\b/i,
  legacyArtsAiStudent: /\bArtificial Intelligence (students|stream|final year project demonstrations)\b/i,
  removedDomain: /\b(General Projects|Interdisciplinary|Management Systems)\b/i,
  legacyEngineering: /(?<!CSE \/ )(?<!B\.Sc Computer Science \/ )\b(IT|AI & Data Science|Other Departments) (students|stream|final year project demonstrations)\b/i,
};

async function main() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });

  const [rows] = await db.query(`
    SELECT p.id, p.title, d.name AS department, dm.name AS domain, ${TEXT_COLUMNS.map((column) => `p.${column}`).join(', ')}
    FROM projects p
    JOIN departments d ON d.id = p.department_id
    JOIN domains dm ON dm.id = p.domain_id
    ORDER BY p.id
  `);

  const summary = {};
  const samples = [];
  for (const row of rows) {
    for (const column of TEXT_COLUMNS) {
      const value = String(row[column] || '');
      for (const [name, pattern] of Object.entries(PATTERNS)) {
        if (pattern.test(value)) {
          summary[name] = (summary[name] || 0) + 1;
          if (samples.length < 30) {
            samples.push({ id: row.id, column, pattern: name, department: row.department, domain: row.domain, title: row.title, match: value.match(pattern)[0], value: value.slice(0, 240) });
          }
        }
      }
    }
  }

  await db.end();
  console.log(JSON.stringify({ totalProjects: rows.length, summary, samples }, null, 2));
}

main().catch((error) => { console.error(error); process.exit(1); });
