require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
const { contentFor, makeDomainProjects, approachesFor, slugify } = require('./project-content');
const { imageUrlFor } = require('../lib/local-image-generator');
const {
  REMOVED_DOMAIN_NAMES,
  DOMAIN_REASSIGNMENTS,
  COMBINED_DEPARTMENT_NAME,
  AI_DESTINATION_DEPARTMENT,
} = require('../lib/cleanup-map');
const { TEXT_COLUMNS, cleanRow, staleFieldCount } = require('../lib/content-cleanup');

const DETAIL_COLUMNS = {
  abstract: 'TEXT',
  problem_statement: 'TEXT',
  existing_system: 'TEXT',
  proposed_system: 'TEXT',
  system_architecture: 'TEXT',
  objectives: 'TEXT',
  features: 'TEXT',
  modules: 'TEXT',
  technologies_detail: 'TEXT',
  software_requirements: 'TEXT',
  hardware_requirements: 'TEXT',
  advantages: 'TEXT',
  applications: 'TEXT',
  future_scope: 'TEXT',
  demo_video_url: 'VARCHAR(500)',
};

const INSERT_COLUMNS = [
  'title', 'slug', 'category_id', 'department_id', 'domain_id', 'short_description', 'description',
  'technology', 'image_url', 'price', 'duration', 'project_level', 'featured', 'status',
  ...Object.keys(DETAIL_COLUMNS),
];

async function ensureColumns(connection) {
  const [rows] = await connection.query(
    'SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?',
    ['projects'],
  );
  const existing = new Set(rows.map((row) => row.COLUMN_NAME));
  for (const [name, type] of Object.entries(DETAIL_COLUMNS)) {
    if (!existing.has(name)) {
      await connection.query(`ALTER TABLE projects ADD COLUMN ${name} ${type} NULL`);
      console.log(`Added column: ${name}`);
    }
  }
}

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });

  await ensureColumns(connection);
  await connection.query('START TRANSACTION');

  try {
    const [[engineering]] = await connection.query("SELECT id FROM categories WHERE slug = 'engineering'");
    const [[arts]] = await connection.query("SELECT id FROM categories WHERE slug = 'arts-science'");
    const [departments] = await connection.query('SELECT * FROM departments');
    const findDept = (name, categoryId) => departments.find((d) => d.name === name && d.category_id === categoryId);
    const findDomainFor = async (departmentId, name) => {
      const [[domain]] = await connection.query('SELECT id FROM domains WHERE department_id = ? AND name = ?', [departmentId, name]);
      return domain || null;
    };

    const cse = findDept('CSE', engineering.id);
    const it = findDept('IT', engineering.id);
    const aids = findDept('AI & Data Science', engineering.id);
    const otherEng = findDept('Other Departments', engineering.id);
    const artsOther = findDept('Other Departments', arts.id);

    // Move projects out of obsolete domains before any department is renamed or merged.
    let reassigned = 0;
    for (const [departmentName, titleMap] of Object.entries(DOMAIN_REASSIGNMENTS)) {
      const aliases = departmentName === 'CSE / IT' ? ['CSE / IT', 'CSE'] : [departmentName];
      for (const [title, targetDomainName] of Object.entries(titleMap)) {
        const [matches] = await connection.query(
          `SELECT p.id, p.domain_id, d.id AS department_id FROM projects p
           JOIN departments d ON d.id = p.department_id
           WHERE d.name IN (${aliases.map(() => '?').join(', ')}) AND p.title = ?`,
          [...aliases, title],
        );
        if (matches.length !== 1) continue;
        const targetDomain = await findDomainFor(matches[0].department_id, targetDomainName);
        if (!targetDomain || targetDomain.id === matches[0].domain_id) continue;
        await connection.query('UPDATE projects SET domain_id = ? WHERE id = ?', [targetDomain.id, matches[0].id]);
        reassigned += 1;
      }
    }
    for (const domainName of REMOVED_DOMAIN_NAMES) {
      const [obsoleteDomains] = await connection.query('SELECT id FROM domains WHERE name = ?', [domainName]);
      for (const domain of obsoleteDomains) {
        const [[used]] = await connection.query('SELECT COUNT(*) AS count FROM projects WHERE domain_id = ?', [domain.id]);
        if (!used.count) await connection.query('DELETE FROM domains WHERE id = ?', [domain.id]);
      }
    }

    if (cse) {
      await connection.query('UPDATE departments SET name = ?, slug = ? WHERE id = ?', ['CSE / IT', 'cse-it', cse.id]);
      cse.name = 'CSE / IT';
      cse.slug = 'cse-it';
    }
    const cseFinal = findDept('CSE / IT', engineering.id) || cse;

    const bscCs = findDept('B.Sc Computer Science', arts.id);
    let combined = findDept(COMBINED_DEPARTMENT_NAME, arts.id);
    if (!combined && bscCs) {
      await connection.query(
        'UPDATE departments SET name = ?, slug = ? WHERE id = ?',
        [COMBINED_DEPARTMENT_NAME, slugify(COMBINED_DEPARTMENT_NAME), bscCs.id],
      );
      combined = { ...bscCs, name: COMBINED_DEPARTMENT_NAME, slug: slugify(COMBINED_DEPARTMENT_NAME) };
    }
    const bscIt = findDept('B.Sc IT', arts.id);
    const aiArts = findDept('Artificial Intelligence', arts.id);
    const dataScience = findDept(AI_DESTINATION_DEPARTMENT, arts.id);

    const mergeDepartment = async (source, target) => {
      if (!source || !target) return;
      const [sourceDomains] = await connection.query('SELECT * FROM domains WHERE department_id = ?', [source.id]);
      for (const domain of sourceDomains) {
        const [[existing]] = await connection.query(
          'SELECT id FROM domains WHERE department_id = ? AND slug = ?',
          [target.id, domain.slug],
        );
        if (existing) {
          await connection.query('UPDATE projects SET domain_id = ? WHERE domain_id = ?', [existing.id, domain.id]);
          await connection.query('DELETE FROM domains WHERE id = ?', [domain.id]);
        } else {
          await connection.query('UPDATE domains SET department_id = ? WHERE id = ?', [target.id, domain.id]);
        }
      }
      await connection.query(
        'UPDATE projects SET department_id = ?, category_id = ? WHERE department_id = ?',
        [target.id, target.category_id, source.id],
      );
      await connection.query('DELETE FROM departments WHERE id = ?', [source.id]);
      console.log(`Merged "${source.name}" into "${target.name}".`);
    };

    await mergeDepartment(it, cseFinal);
    await mergeDepartment(aids, cseFinal);
    await mergeDepartment(otherEng, cseFinal);
    await mergeDepartment(artsOther, combined || bscCs);
    await mergeDepartment(bscIt, combined || bscCs);
    await mergeDepartment(aiArts, dataScience);
    console.log(`Reassigned ${reassigned} project(s) out of obsolete domains.`);

    // Fill detailed content for projects created before the detail fields existed.
    const [existingProjects] = await connection.query(
      `SELECT p.*, d.name AS department_name, dm.name AS domain_name, c.name AS category_name
       FROM projects p
       LEFT JOIN departments d ON d.id = p.department_id
       LEFT JOIN domains dm ON dm.id = p.domain_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.abstract IS NULL OR p.abstract = ''`,
    );
    for (const project of existingProjects) {
      const domainName = project.domain_name || 'General';
      const approach = approachesFor(domainName)[0];
      const content = contentFor({
        title: project.title,
        domainName,
        departmentName: project.department_name || 'Final Year',
        technology: project.technology,
        context: 'Academic Environment',
        approach,
      });
      const columns = Object.keys(content);
      await connection.query(
        `UPDATE projects SET ${columns.map((column) => `${column} = ?`).join(', ')} WHERE id = ?`,
        [...columns.map((column) => content[column]), project.id],
      );
    }
    console.log(`Filled detailed content for ${existingProjects.length} existing project(s).`);

    // Replace retired department/domain labels in existing copy without changing project facts.
    const [labelRows] = await connection.query(
      `SELECT p.id, d.name AS department_name, dm.name AS domain_name,
              ${TEXT_COLUMNS.map((column) => `p.${column}`).join(', ')}
       FROM projects p
       JOIN departments d ON d.id = p.department_id
       JOIN domains dm ON dm.id = p.domain_id`,
    );
    const labelPlans = labelRows
      .map((row) => ({ id: row.id, ...cleanRow(row) }))
      .filter((plan) => Object.keys(plan.updates).length);
    for (const plan of labelPlans) {
      const columns = Object.keys(plan.updates);
      await connection.query(
        `UPDATE projects SET ${columns.map((column) => `${column} = ?`).join(', ')} WHERE id = ?`,
        [...columns.map((column) => plan.updates[column]), plan.id],
      );
    }
    const remainingStaleFields = staleFieldCount(
      await connection.query(
        `SELECT p.id, d.name AS department_name, dm.name AS domain_name,
                ${TEXT_COLUMNS.map((column) => `p.${column}`).join(', ')}
         FROM projects p
         JOIN departments d ON d.id = p.department_id
         JOIN domains dm ON dm.id = p.domain_id`,
      ).then((result) => result[0]),
    );
    if (remainingStaleFields) throw new Error(`${remainingStaleFields} stale text field(s) remain after label cleanup.`);
    console.log(`Cleaned retired labels in ${labelPlans.length} existing project(s).`);

    // Bring every domain up to at least 4 projects without deleting or changing existing ones.
    const [domains] = await connection.query(
      `SELECT dm.*, d.name AS department_name, d.id AS department_table_id, c.id AS category_table_id, c.slug AS category_slug
       FROM domains dm
       JOIN departments d ON d.id = dm.department_id
       JOIN categories c ON c.id = d.category_id
       ORDER BY c.id, d.id, dm.sort_order, dm.id`,
    );
    const [titleRows] = await connection.query('SELECT title FROM projects');
    const existingTitles = new Set(titleRows.map((row) => row.title.toLowerCase()));
    let added = 0;

    for (let index = 0; index < domains.length; index += 1) {
      const domain = domains[index];
      const [[countRow]] = await connection.query('SELECT COUNT(*) AS count FROM projects WHERE domain_id = ?', [domain.id]);
      const missing = 4 - countRow.count;
      if (missing <= 0) continue;

      const department = { id: domain.department_table_id, name: domain.department_name };
      const category = { id: domain.category_table_id, slug: domain.category_slug };
      const projects = makeDomainProjects({
        domain,
        department,
        category,
        count: missing,
        existingTitles,
        domainIndex: index,
      });

      for (const project of projects) {
        const values = INSERT_COLUMNS.map((column) => (column === 'demo_video_url' ? null : project[column] ?? null));
        const [result] = await connection.query(
          `INSERT INTO projects (${INSERT_COLUMNS.join(', ')}) VALUES (${INSERT_COLUMNS.map(() => '?').join(', ')})`,
          values,
        );
        await connection.query(
          'UPDATE projects SET image_url = ? WHERE id = ?',
          [imageUrlFor(result.insertId), result.insertId],
        );
        added += 1;
      }
    }

    await connection.query('COMMIT');
    const [[totals]] = await connection.query('SELECT COUNT(*) AS projects FROM projects');
    const [[domainsWithLessThanFour]] = await connection.query(
      `SELECT COUNT(*) AS count FROM (
         SELECT dm.id FROM domains dm
         LEFT JOIN projects p ON p.domain_id = dm.id
         GROUP BY dm.id HAVING COUNT(p.id) < 4
       ) AS low`,
    );
    console.log(`Upgrade complete. Added ${added} project(s). Total projects: ${totals.projects}.`);
    console.log(`Domains with fewer than 4 projects: ${domainsWithLessThanFour.count}.`);
  } catch (error) {
    await connection.query('ROLLBACK');
    throw error;
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('Upgrade failed:', error);
  process.exit(1);
});
