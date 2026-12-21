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
  const [cols] = await c.query('DESCRIBE projects');
  console.log('COLS:' + cols.map((x) => x.Field).join(','));
  const [rows] = await c.query(
    `SELECT c.id cid,c.slug cslug,d.id did,d.slug dslug,dm.id dmid,dm.slug dmslug,dm.name dmname
     FROM categories c JOIN departments d ON d.category_id=c.id JOIN domains dm ON dm.department_id=d.id
     WHERE c.slug=? ORDER BY dm.sort_order`, ['application-projects']
  );
  console.log('ROWS:' + JSON.stringify(rows));
  const [counters] = await c.query("SELECT * FROM project_code_counters WHERE prefix LIKE 'DN%' OR prefix LIKE 'IEEE%' ORDER BY prefix LIMIT 20");
  console.log('COUNTERS:' + JSON.stringify(counters));
  await c.end();
})().catch((e) => { console.error(e.message); process.exit(1); });