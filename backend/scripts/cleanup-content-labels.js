require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
const { TEXT_COLUMNS, cleanRow, staleFieldCount } = require('../lib/content-cleanup');

const dryRun = process.argv.includes('--dry-run');

async function connect() {
  return mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });
}

async function loadRows(connection) {
  return (await connection.query(`
    SELECT p.id, p.title, d.name AS department_name, dm.name AS domain_name,
           ${TEXT_COLUMNS.map((column) => `p.${column}`).join(', ')}
    FROM projects p
    JOIN departments d ON d.id = p.department_id
    JOIN domains dm ON dm.id = p.domain_id
    ORDER BY p.id
  `))[0];
}

async function snapshot(connection) {
  const one = async (table) => (await connection.query(`SELECT COUNT(*) AS value FROM ${table}`))[0][0].value;
  return {
    projects: await one('projects'),
    students: await one('students'),
    orders: await one('orders'),
    orderItems: await one('order_items'),
  };
}

async function main() {
  const connection = await connect();
  try {
    const before = await snapshot(connection);
    const rows = await loadRows(connection);
    const plans = rows
      .map((row) => ({ id: row.id, title: row.title, ...cleanRow(row) }))
      .filter((plan) => Object.keys(plan.updates).length);
    const changedFields = plans.reduce((total, plan) => total + Object.keys(plan.updates).length, 0);

    console.log('Before:', JSON.stringify(before));
    console.log(`Stale text fields: ${staleFieldCount(rows)}`);
    console.log(`Projects needing label cleanup: ${plans.length}; fields to update: ${changedFields}`);

    if (dryRun) {
      console.log('Dry run only. No database changes were made.');
      console.log('Sample plan:', JSON.stringify(plans.slice(0, 5), null, 2));
      return;
    }

    await connection.query('START TRANSACTION');
    try {
      for (const plan of plans) {
        const columns = Object.keys(plan.updates);
        await connection.query(
          `UPDATE projects SET ${columns.map((column) => `${column} = ?`).join(', ')} WHERE id = ?`,
          [...columns.map((column) => plan.updates[column]), plan.id],
        );
      }

      const afterRows = await loadRows(connection);
      const remaining = staleFieldCount(afterRows);
      if (remaining) throw new Error(`${remaining} stale text field(s) remain after cleanup.`);

      const after = await snapshot(connection);
      if (JSON.stringify(before) !== JSON.stringify(after)) {
        throw new Error(`Preserved-record check failed: before=${JSON.stringify(before)} after=${JSON.stringify(after)}`);
      }

      await connection.query('COMMIT');
      console.log('After:', JSON.stringify(after));
      console.log('Stale text fields: 0');
      console.log(`CONTENT LABEL CLEANUP COMPLETE: ${plans.length} project(s), ${changedFields} field(s) updated.`);
    } catch (error) {
      await connection.query('ROLLBACK');
      throw error;
    }
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('Content cleanup failed:', error.message);
  process.exit(1);
});
