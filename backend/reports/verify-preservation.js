// Read-only comparison of preserved records against the pre-cleanup backup restored to a temporary database.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

const TEMP_DB = 'ieee_projects_madurai_verify_tmp';
const LIVE_DB = process.env.DB_NAME || 'ieee_projects_madurai_new';

function connectionConfig(database) {
  return {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database,
  };
}

async function rows(connection, sql, params = []) {
  return (await connection.query(sql, params))[0];
}

function diffMaps(beforeRows, afterRows, key, fields) {
  const before = new Map(beforeRows.map((row) => [String(row[key]), row]));
  const after = new Map(afterRows.map((row) => [String(row[key]), row]));
  const differences = [];

  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const oldRow = before.get(id);
    const newRow = after.get(id);
    if (!oldRow || !newRow) {
      differences.push(`id ${id}: ${!oldRow ? 'missing before' : 'missing after'}`);
      continue;
    }
    for (const field of fields) {
      if (String(oldRow[field] ?? '') !== String(newRow[field] ?? '')) {
        differences.push(`id ${id}: ${field} changed from ${JSON.stringify(oldRow[field])} to ${JSON.stringify(newRow[field])}`);
      }
    }
  }
  return differences;
}

async function main() {
  const before = await mysql.createConnection(connectionConfig(TEMP_DB));
  const after = await mysql.createConnection(connectionConfig(LIVE_DB));
  const failures = [];

  const countTables = ['projects', 'students', 'orders', 'order_items', 'contact_messages', 'project_images'];
  const beforeCounts = {};
  const afterCounts = {};
  for (const table of countTables) {
    beforeCounts[table] = (await rows(before, `SELECT COUNT(*) AS value FROM ${table}`))[0].value;
    afterCounts[table] = (await rows(after, `SELECT COUNT(*) AS value FROM ${table}`))[0].value;
    if (beforeCounts[table] !== afterCounts[table]) {
      failures.push(`${table} count changed from ${beforeCounts[table]} to ${afterCounts[table]}`);
    }
  }

  const beforeIds = (await rows(before, 'SELECT id FROM projects ORDER BY id')).map((row) => row.id);
  const afterIds = (await rows(after, 'SELECT id FROM projects ORDER BY id')).map((row) => row.id);
  if (JSON.stringify(beforeIds) !== JSON.stringify(afterIds)) failures.push('project ID set changed');
  const missing = [];
  for (let id = 1; id <= Math.max(...afterIds); id += 1) {
    if (!afterIds.includes(id)) missing.push(id);
  }
  if (JSON.stringify(missing) !== JSON.stringify([23])) failures.push(`missing project IDs are ${JSON.stringify(missing)}, expected [23]`);
  for (const id of [1, 2, 3, 4, 10]) {
    if (!afterIds.includes(id)) failures.push(`preserved project ID ${id} is missing`);
  }

  const projectFields = ['id', 'title', 'slug', 'technology', 'image_url', 'price', 'duration', 'project_level', 'featured', 'status', 'created_at'];
  const projectDiffs = diffMaps(
    await rows(before, `SELECT ${projectFields.join(', ')} FROM projects`),
    await rows(after, `SELECT ${projectFields.join(', ')} FROM projects`),
    'id',
    projectFields.filter((field) => field !== 'id'),
  );
  failures.push(...projectDiffs.map((item) => `project ${item}`));

  const studentFields = ['id', 'name', 'email', 'phone', 'college', 'created_at'];
  const orderFields = ['id', 'order_no', 'project_id', 'student_id', 'name', 'email', 'phone', 'college', 'message', 'amount', 'status', 'created_at'];
  const orderItemFields = ['id', 'order_id', 'project_id', 'title', 'price'];
  const contactMessageFields = ['id', 'name', 'email', 'phone', 'subject', 'message', 'status', 'created_at'];
  const projectImageFields = ['id', 'project_id', 'image_url', 'sort_order', 'created_at'];

  for (const [table, fields] of [
    ['students', studentFields],
    ['orders', orderFields],
    ['order_items', orderItemFields],
    ['contact_messages', contactMessageFields],
    ['project_images', projectImageFields],
  ]) {
    const availableBefore = (await rows(before, `SHOW COLUMNS FROM ${table}`)).map((row) => row.Field);
    const availableAfter = (await rows(after, `SHOW COLUMNS FROM ${table}`)).map((row) => row.Field);
    const common = fields.filter((field) => availableBefore.includes(field) && availableAfter.includes(field));
    const diffs = diffMaps(
      await rows(before, `SELECT ${common.join(', ')} FROM ${table}`),
      await rows(after, `SELECT ${common.join(', ')} FROM ${table}`),
      'id',
      common.filter((field) => field !== 'id'),
    );
    failures.push(...diffs.map((item) => `${table} ${item}`));
  }

  const badImages = (await rows(after, "SELECT id, title, image_url FROM projects WHERE image_url IS NULL OR image_url NOT LIKE '/images/projects/project-%' ORDER BY id"));
  if (badImages.length) failures.push(`invalid image URLs: ${badImages.map((row) => row.id).join(', ')}`);

  console.log('Record counts:', JSON.stringify({ before: beforeCounts, after: afterCounts }));
  console.log('Project IDs:', `1-${Math.max(...afterIds)} with ${missing.join(',') || 'none'} absent; first IDs 1,2,3,4,10 intact`);
  console.log('Immutable project fields compared:', projectFields.filter((field) => field !== 'id').join(', '));
  console.log('Support records compared: students, orders, order_items, contact_messages, project_images');

  await before.end();
  await after.end();

  if (failures.length) throw new Error(`Preservation failures (${failures.length}):\n- ${failures.join('\n- ')}`);
  console.log('PRESERVATION VERIFICATION PASSED');
}

main().catch((error) => { console.error(error.message); process.exit(1); });
