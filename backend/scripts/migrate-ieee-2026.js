// Safe in-place IEEE 2026 catalogue migration.
// Adds columns, archives legacy rows, inserts/updates 70 coded projects and
// maintains persistent per-prefix counters. Never deletes or renumbers rows.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const fs = require('fs');
const path = require('path');
const pool = require('../db');
const { formatProjectCode, ensureCounter } = require('../lib/project-code');

const DATA_FILE = path.join(__dirname, '..', 'data', 'ieee-2026-projects-full.json');
const REPORT_FILE = path.join(__dirname, '..', 'reports', 'ieee-2026-migration-report.json');

const DEPARTMENT_IDS = {
  'CSE / IT': 1,
  ECE: 3,
  EEE: 4,
  Mechanical: 5,
  Civil: 6,
  Cybersecurity: 8,
};

// The legacy catalogue used "Cyber Security"; IEEE 2026 uses "Cybersecurity".
// Both names must resolve to one department so purchase history is preserved.
const DEPARTMENT_ALIASES = {
  'CSE / IT': ['CSE / IT'],
  ECE: ['ECE'],
  EEE: ['EEE'],
  Mechanical: ['Mechanical'],
  Civil: ['Civil'],
  Cybersecurity: ['Cybersecurity', 'Cyber Security'],
};

const DEPARTMENT_SLUGS = {
  'CSE / IT': 'cse-it',
  ECE: 'ece',
  EEE: 'eee',
  Mechanical: 'mechanical',
  Civil: 'civil',
  Cybersecurity: 'cyber-security',
};

const NEW_COLUMNS = {
  project_code: 'VARCHAR(64) NULL',
  archived_at: 'DATETIME NULL',
  difficulty_level: 'VARCHAR(40) NULL',
  project_type: 'VARCHAR(30) NULL',
  implementation_methodology: 'TEXT NULL',
  ieee_reference: 'TEXT NULL',
  reference_year: 'VARCHAR(20) NULL',
  reference_link: 'VARCHAR(500) NULL',
  reference_status: 'VARCHAR(30) NULL',
  reference_doi: 'VARCHAR(120) NULL',
};

const CONTENT_FIELDS = [
  'title', 'slug', 'category_id', 'department_id', 'domain_id', 'short_description', 'description',
  'technology', 'image_url', 'price', 'duration', 'project_level', 'featured', 'status',
  'abstract', 'problem_statement', 'existing_system', 'proposed_system', 'system_architecture',
  'objectives', 'features', 'modules', 'technologies_detail', 'software_requirements',
  'hardware_requirements', 'advantages', 'applications', 'future_scope', 'demo_video_url',
  'difficulty_level', 'project_type', 'implementation_methodology', 'ieee_reference',
  'reference_year', 'reference_link', 'reference_status', 'reference_doi', 'archived_at',
];

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function ensureSchema(connection) {
  const [columns] = await connection.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'projects'`,
  );
  const existing = new Set(columns.map((row) => row.COLUMN_NAME));
  for (const [name, definition] of Object.entries(NEW_COLUMNS)) {
    if (!existing.has(name)) {
      await connection.query(`ALTER TABLE projects ADD COLUMN ${name} ${definition}`);
      console.log(`Added projects.${name}`);
    }
  }

  await connection.query(
    `CREATE TABLE IF NOT EXISTS project_code_counters (
       prefix VARCHAR(32) NOT NULL PRIMARY KEY,
       next_value INT NOT NULL DEFAULT 1
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  );

  const [indexes] = await connection.query(
    `SELECT INDEX_NAME FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'projects' AND INDEX_NAME = 'uniq_project_code'`,
  );
  if (!indexes.length) {
    await connection.query('ALTER TABLE projects ADD UNIQUE KEY uniq_project_code (project_code)');
    console.log('Added unique index uniq_project_code');
  }
}

async function ensureDepartments(connection) {
  const ids = {};
  for (const [name, preferredId] of Object.entries(DEPARTMENT_IDS)) {
    const aliases = DEPARTMENT_ALIASES[name] || [name];
    const placeholders = aliases.map(() => '?').join(', ');
    const [[preferred]] = await connection.query('SELECT id FROM departments WHERE id = ?', [preferredId]);
    if (!preferred) {
      console.log(`Restoring missing department row ${preferredId} for ${name}`);
      await connection.query(
        'INSERT INTO departments (id, category_id, name, slug, sort_order) VALUES (?, 1, ?, ?, 99)',
        [preferredId, name, DEPARTMENT_SLUGS[name] || slugify(name)],
      );
      console.log(`Restored canonical department ${name} (id ${preferredId})`);
    }
    const [[row]] = await connection.query(
      `SELECT id, name, slug FROM departments
       WHERE category_id = 1 AND name IN (${placeholders})
       ORDER BY (id = ?) DESC, FIELD(name, ${placeholders}), id LIMIT 1`,
      [...aliases, preferredId, ...aliases],
    );

    let departmentId;
    if (row) {
      departmentId = row.id;
      const duplicates = await connection.query(
        `SELECT id FROM departments
         WHERE category_id = 1 AND id <> ? AND name IN (${placeholders})`,
        [departmentId, ...aliases],
      );
      for (const duplicate of duplicates[0]) {
        const [duplicateDomains] = await connection.query(
          'SELECT id, name, slug FROM domains WHERE department_id = ? ORDER BY id',
          [duplicate.id],
        );
        for (const domain of duplicateDomains) {
          const [[matching]] = await connection.query(
            `SELECT id FROM domains
             WHERE department_id = ? AND (name = ? OR slug = ?)
             ORDER BY id LIMIT 1`,
            [departmentId, domain.name, domain.slug],
          );
          if (matching) {
            await connection.query('UPDATE projects SET domain_id = ? WHERE domain_id = ?', [matching.id, domain.id]);
            await connection.query('DELETE FROM domains WHERE id = ?', [domain.id]);
          } else {
            await connection.query('UPDATE domains SET department_id = ? WHERE id = ?', [departmentId, domain.id]);
          }
        }
        await connection.query('UPDATE projects SET department_id = ? WHERE department_id = ?', [departmentId, duplicate.id]);
        await connection.query('DELETE FROM departments WHERE id = ?', [duplicate.id]);
        console.log(`Merged duplicate department ${duplicate.name || duplicate.id} into ${name}`);
      }
      const canonicalSlug = DEPARTMENT_SLUGS[name] || slugify(name);
      if (row.name !== name || row.slug !== canonicalSlug) {
        await connection.query('UPDATE departments SET name = ?, slug = ? WHERE id = ?', [name, canonicalSlug, departmentId]);
        console.log(`Renamed department ${row.name} to ${name}`);
      }
    } else {
      const [result] = await connection.query(
        'INSERT INTO departments (category_id, name, slug, sort_order) VALUES (1, ?, ?, 99)',
        [name, DEPARTMENT_SLUGS[name] || slugify(name)],
      );
      departmentId = result.insertId;
      console.log(`Created missing department ${name} (id ${departmentId})`);
    }

    // Merge domains with the same name inside the canonical department.
    const [duplicateDomains] = await connection.query(
      'SELECT id, name FROM domains WHERE department_id = ? GROUP BY name HAVING COUNT(*) > 1',
      [departmentId],
    );
    for (const domain of duplicateDomains) {
      const [matching] = await connection.query(
        'SELECT id FROM domains WHERE department_id = ? AND name = ? ORDER BY id',
        [departmentId, domain.name],
      );
      const keepId = matching[0]?.id;
      for (const duplicate of matching.slice(1)) {
        await connection.query('UPDATE projects SET domain_id = ? WHERE domain_id = ?', [keepId, duplicate.id]);
        await connection.query('DELETE FROM domains WHERE id = ?', [duplicate.id]);
      }
    }
    ids[name] = departmentId;
  }
  return ids;
}

async function ensureDomain(connection, departmentId, name) {
  const [[row]] = await connection.query(
    'SELECT id FROM domains WHERE department_id = ? AND name = ? ORDER BY id LIMIT 1',
    [departmentId, name],
  );
  if (row) return row.id;

  let slug = slugify(name) || 'domain';
  const [[slugRow]] = await connection.query(
    'SELECT id FROM domains WHERE department_id = ? AND slug = ? ORDER BY id LIMIT 1',
    [departmentId, slug],
  );
  if (slugRow) slug = `${slug}-ieee-2026`;
  const [result] = await connection.query(
    'INSERT INTO domains (department_id, name, slug, sort_order) VALUES (?, ?, ?, 99)',
    [departmentId, name, slug],
  );
  return result.insertId;
}

function valueFor(field, record, departmentId, domainId) {
  if (field === 'category_id') return 1;
  if (field === 'department_id') return departmentId;
  if (field === 'domain_id') return domainId;
  if (field === 'featured') return 0;
  if (field === 'status') return 1;
  if (field === 'archived_at') return null;
  if (field === 'price') return Number(record[field]) || 0;
  if (['reference_year'].includes(field)) return record[field] ? String(record[field]) : null;
  return record[field] === undefined || record[field] === '' ? null : record[field];
}

async function upsertProject(connection, record, departmentId, domainId) {
  const values = CONTENT_FIELDS.map((field) => valueFor(field, record, departmentId, domainId));
  const [[existing]] = await connection.query(
    'SELECT id FROM projects WHERE project_code = ?',
    [record.project_code],
  );

  let projectId;
  if (existing) {
    projectId = existing.id;
    await connection.query(
      `UPDATE projects SET ${CONTENT_FIELDS.map((field) => `${field} = ?`).join(', ')} WHERE id = ?`,
      [...values, projectId],
    );
  } else {
    const [result] = await connection.query(
      `INSERT INTO projects (project_code, ${CONTENT_FIELDS.join(', ')})
       VALUES (?, ${CONTENT_FIELDS.map(() => '?').join(', ')})`,
      [record.project_code, ...values],
    );
    projectId = result.insertId;
  }

  const [[image]] = await connection.query(
    'SELECT id FROM project_images WHERE project_id = ? AND image_url = ? ORDER BY id LIMIT 1',
    [projectId, record.image_url],
  );
  if (!image) {
    await connection.query(
      'INSERT INTO project_images (project_id, image_url, sort_order) VALUES (?, ?, 0)',
      [projectId, record.image_url],
    );
  }
  return projectId;
}

async function refreshCounters(connection, codes) {
  const prefixes = [...new Set(codes.map((code) => code.replace(/_\d+$/, '')))];
  for (const prefix of prefixes) {
    const [rows] = await connection.query(
      'SELECT project_code FROM projects WHERE project_code LIKE ?',
      [`${prefix}_%`],
    );
    let max = 0;
    for (const row of rows) {
      const suffix = Number(String(row.project_code).slice(prefix.length + 1));
      if (Number.isFinite(suffix) && suffix > max) max = suffix;
    }
    await ensureCounter(connection, prefix, max + 1);
  }
}

async function main() {
  if (!fs.existsSync(DATA_FILE)) {
    throw new Error(`Missing ${DATA_FILE}. Run node backend/data/build-ieee-2026.js first.`);
  }
  const records = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  if (records.length !== 70) throw new Error(`Expected 70 projects, found ${records.length}.`);

  const codes = records.map((record) => record.project_code);
  if (new Set(codes).size !== 70) throw new Error('Project codes are not unique.');

  const connection = await pool.getConnection();
  const report = {
    started_at: new Date().toISOString(),
    total_records: records.length,
    columns_added: Object.keys(NEW_COLUMNS),
    archived_legacy: 0,
    inserted: 0,
    updated: 0,
    project_ids: {},
    counters: {},
  };

  try {
    await ensureSchema(connection);
    const departmentIds = await ensureDepartments(connection);

    await connection.beginTransaction();

    const placeholders = codes.map(() => '?').join(', ');
    const [archiveResult] = await connection.query(
      `UPDATE projects SET status = 0, archived_at = COALESCE(archived_at, NOW())
       WHERE project_code IS NULL OR project_code NOT IN (${placeholders})`,
      codes,
    );
    report.archived_legacy = archiveResult.affectedRows;

    for (const record of records) {
      const departmentName = record.department;
      const departmentId = departmentIds[departmentName];
      if (!departmentId) throw new Error(`No department id for ${departmentName}.`);
      const domainId = await ensureDomain(connection, departmentId, record.domain);
      const [[existing]] = await connection.query(
        'SELECT id FROM projects WHERE project_code = ?',
        [record.project_code],
      );
      const projectId = await upsertProject(connection, record, departmentId, domainId);
      report.project_ids[record.project_code] = projectId;
      if (existing) report.updated += 1;
      else report.inserted += 1;
    }

    await refreshCounters(connection, codes);
    const [counters] = await connection.query('SELECT prefix, next_value FROM project_code_counters ORDER BY prefix');
    report.counters = Object.fromEntries(counters.map((row) => [row.prefix, row.next_value]));

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  report.finished_at = new Date().toISOString();
  fs.mkdirSync(path.dirname(REPORT_FILE), { recursive: true });
  fs.writeFileSync(REPORT_FILE, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`Archived ${report.archived_legacy} legacy project(s)`);
  console.log(`Inserted ${report.inserted}; updated ${report.updated}`);
  console.log(`Wrote ${REPORT_FILE}`);
}

async function runMigration() {
  try {
    return await main();
  } finally {
    await pool.end();
  }
}

module.exports = { runMigration };

if (require.main === module) {
  runMigration().catch((error) => {
    console.error('IEEE 2026 migration failed:', error.message);
    process.exitCode = 1;
  });
}
