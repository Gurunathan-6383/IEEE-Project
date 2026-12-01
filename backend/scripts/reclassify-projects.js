require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
const { contentFor } = require('./project-content');
const {
  CATALOG,
  NULL_DOMAIN_OVERRIDES,
  catalogKey,
  getBlueprints,
  slugify,
  validateCatalog,
} = require('../lib/project-catalog');
const { imageUrlFor } = require('../lib/local-image-generator');

const dryRun = process.argv.includes('--dry-run');

const CONTENT_COLUMNS = [
  'short_description', 'description', 'abstract', 'problem_statement', 'existing_system',
  'proposed_system', 'system_architecture', 'objectives', 'features', 'modules',
  'technologies_detail', 'software_requirements', 'hardware_requirements', 'advantages',
  'applications', 'future_scope',
];

async function connect() {
  return mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });
}

async function buildPlan(connection) {
  const [projects] = await connection.query(`
    SELECT p.id, p.title, p.category_id, p.department_id, p.domain_id,
           d.name AS department_name, d.category_id AS department_category_id,
           dm.name AS domain_name
    FROM projects p
    LEFT JOIN departments d ON d.id = p.department_id
    LEFT JOIN domains dm ON dm.id = p.domain_id
    ORDER BY p.id
  `);
  const [domains] = await connection.query('SELECT id, department_id, name FROM domains');

  const effective = projects.map((project) => {
    const override = NULL_DOMAIN_OVERRIDES[project.id];
    if (override && override.department !== project.department_name) {
      throw new Error(`Project ${project.id} override department "${override.department}" does not match stored department "${project.department_name}".`);
    }
    const departmentName = override ? override.department : project.department_name;
    const domainName = override ? override.domain : project.domain_name;
    if (!departmentName || !domainName) {
      throw new Error(`Project ${project.id} has an unresolved department or domain.`);
    }
    const domainRow = domains.find((domain) => domain.name === domainName && domain.department_id === project.department_id);
    if (!domainRow) {
      throw new Error(`Project ${project.id}: domain "${domainName}" does not belong to department "${departmentName}".`);
    }
    return { ...project, departmentName, domainName, domain_id: domainRow.id };
  });

  const groups = new Map();
  for (const project of effective) {
    const key = catalogKey(project.departmentName, project.domainName);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(project);
  }

  const plan = [];
  for (const [key, groupProjects] of [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const [departmentName, domainName] = key.split('|');
    const group = getBlueprints(departmentName, domainName);
    if (!group) throw new Error(`No curated catalogue group for ${key}.`);
    if (groupProjects.length !== group.projects.length) {
      throw new Error(
        `${key} has ${groupProjects.length} project(s) but the catalogue defines ${group.projects.length}. ` +
        'Add a curated blueprint before reclassifying; do not delete or reassign records to force a count.',
      );
    }

    groupProjects.sort((a, b) => a.id - b.id);
    groupProjects.forEach((project, index) => {
      const [title, technology] = group.projects[index];
      const content = contentFor({
        title,
        domainName,
        departmentName,
        technology,
        context: group.context,
        approach: group.approach,
      });
      plan.push({
        id: project.id,
        oldTitle: project.title,
        title,
        slug: slugify(title),
        category_id: project.department_category_id,
        department_id: project.department_id,
        departmentName,
        domainName,
        domain_id: project.domain_id,
        technology,
        image_url: imageUrlFor(project.id),
        ...content,
      });
    });
  }
  return { plan, effective };
}

async function verify(connection) {
  const checks = {};
  const one = async (sql) => (await connection.query(sql))[0][0];
  checks.projects = (await one('SELECT COUNT(*) AS value FROM projects')).value;
  checks.withoutDepartment = (await one('SELECT COUNT(*) AS value FROM projects WHERE department_id IS NULL')).value;
  checks.withoutDomain = (await one('SELECT COUNT(*) AS value FROM projects WHERE domain_id IS NULL')).value;
  checks.wrongDomainDepartment = (await one(`
    SELECT COUNT(*) AS value FROM projects p
    JOIN domains dm ON dm.id = p.domain_id
    WHERE dm.department_id <> p.department_id
  `)).value;
  checks.wrongCategoryDepartment = (await one(`
    SELECT COUNT(*) AS value FROM projects p
    JOIN departments d ON d.id = p.department_id
    WHERE d.category_id <> p.category_id
  `)).value;
  checks.domainsBelowFour = (await one(`
    SELECT COUNT(*) AS value FROM (
      SELECT dm.id FROM domains dm
      LEFT JOIN projects p ON p.domain_id = dm.id
      GROUP BY dm.id HAVING COUNT(p.id) < 4
    ) low
  `)).value;
  checks.forbiddenEngineeringDepartments = (await one(`
    SELECT COUNT(*) AS value FROM departments
    WHERE name IN ('IT', 'AI & Data Science', 'Other Departments')
  `)).value;
  checks.uniqueTitles = (await one('SELECT COUNT(DISTINCT title) AS value FROM projects')).value;
  checks.uniqueSlugs = (await one('SELECT COUNT(DISTINCT slug) AS value FROM projects')).value;

  const [titleRows] = await connection.query('SELECT title FROM projects');
  const catalogueTitles = new Set(
    Object.values(CATALOG).flatMap((group) => group.projects.map(([title]) => title.toLowerCase())),
  );
  checks.titlesOutsideCatalogue = titleRows.filter((row) => !catalogueTitles.has(row.title.toLowerCase())).length;

  const invalid = Object.entries(checks).filter(([key, value]) => {
    if (key === 'projects') return value !== 427;
    if (key === 'uniqueTitles' || key === 'uniqueSlugs') return value !== 427;
    return value !== 0;
  });
  return { checks, invalid };
}

async function main() {
  const expectedTitles = validateCatalog();
  const connection = await connect();
  try {
    const { plan, effective } = await buildPlan(connection);
    const changed = plan.filter((item) => item.oldTitle !== item.title);
    const byDepartment = {};
    for (const project of effective) byDepartment[project.departmentName] = (byDepartment[project.departmentName] || 0) + 1;

    console.log(`Catalogue validated: ${Object.keys(CATALOG).length} department/domain groups, ${expectedTitles} curated projects.`);
    console.log(`Plan covers ${plan.length} existing project ID(s); ${changed.length} project(s) need correction.`);
    console.log('Projects by department:', JSON.stringify(byDepartment));

    if (dryRun) {
      console.log('Dry run only. No database changes were made.');
      console.log('Sample corrections:');
      for (const item of changed.slice(0, 12)) {
        console.log(`  #${item.id} ${item.departmentName} / ${item.domainName}: "${item.oldTitle}" -> "${item.title}"`);
      }
      await connection.end();
      return;
    }

    await connection.query('START TRANSACTION');
    try {
      await connection.query("UPDATE projects SET slug = CONCAT('__reclassify_tmp_', id)");
      const columns = [
        'title', 'slug', 'category_id', 'department_id', 'domain_id', 'technology', 'image_url',
        ...CONTENT_COLUMNS,
      ];
      const sql = `UPDATE projects SET ${columns.map((column) => `${column} = ?`).join(', ')} WHERE id = ?`;
      for (const item of plan) {
        const values = columns.map((column) => item[column]);
        await connection.query(sql, [...values, item.id]);
      }
      await connection.query('COMMIT');
    } catch (error) {
      await connection.query('ROLLBACK');
      throw error;
    }

    const { checks, invalid } = await verify(connection);
    console.log('Verification:', JSON.stringify(checks));
    if (invalid.length) {
      throw new Error(`Verification failed: ${invalid.map(([key, value]) => `${key}=${value}`).join(', ')}`);
    }
    console.log(`Reclassification complete. Corrected ${changed.length} project record(s) without deleting or renumbering any project.`);
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('Reclassification failed:', error.message);
  process.exit(1);
});
