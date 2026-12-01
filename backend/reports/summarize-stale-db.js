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
    SELECT p.id, p.title, d.name AS department, dm.name AS domain, ${TEXT_COLUMNS.map((c) => `p.${c}`).join(', ')}
    FROM projects p JOIN departments d ON d.id = p.department_id JOIN domains dm ON dm.id = p.domain_id
    ORDER BY p.id
  `);
  await db.end();

  for (const [name, pattern] of Object.entries(PATTERNS)) {
    const matches = [];
    for (const row of rows) {
      for (const column of TEXT_COLUMNS) {
        const value = String(row[column] || '');
        const found = value.match(pattern);
        if (found) matches.push({ id: row.id, department: row.department, domain: row.domain, column, match: found[0], title: row.title });
      }
    }
    const ids = [...new Set(matches.map((m) => m.id))];
    const departments = [...new Set(matches.map((m) => m.department))];
    const domains = [...new Set(matches.map((m) => m.domain))];
    console.log(`\n=== ${name}: ${matches.length} fields, ${ids.length} projects ===`);
    console.log('Departments:', JSON.stringify(departments));
    console.log('Domains:', JSON.stringify(domains));
    console.log('IDs:', ids.join(','));
    for (const m of matches.slice(0, 5)) console.log(`  ${m.id}\t${m.department}\t${m.domain}\t${m.column}\t${m.match}\t${m.title}`);
  }
}

main().catch((error) => { console.error(error); process.exit(1); });
