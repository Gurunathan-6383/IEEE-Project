// Generates the frontend offline fallback from the live database: active
// projects plus the fixed Application/Hardware sections even at zero projects.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const ROOT = path.join(__dirname, '..', '..');
const OUTPUT = path.join(ROOT, 'frontend', 'src', 'data', 'fallback.js');

function slugify(value) {
  return String(value || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });

  try {
    const [projects] = await connection.query(
      `SELECT p.id, p.project_code, p.slug, p.title, p.short_description, p.description,
              p.technology, p.image_url, p.price, p.discount_percent, p.demo_video_url, p.video_url, p.video_file,
              c.name AS category_name, c.slug AS category_slug,
              d.name AS department_name, d.slug AS department_slug,
              dm.name AS domain_name, dm.slug AS domain_slug
       FROM projects p
       JOIN categories c ON c.id = p.category_id
       JOIN departments d ON d.id = p.department_id
       JOIN domains dm ON dm.id = p.domain_id
       WHERE p.status = 1
       ORDER BY p.department_id, CAST(SUBSTRING_INDEX(p.project_code,'_',-1) AS UNSIGNED), p.id`
    );

    const alwaysVisible = ['application-projects', 'hardware-projects'];
    const placeholders = alwaysVisible.map(() => '?').join(', ');

    const [categories] = await connection.query(
      `SELECT c.*, (
         SELECT COUNT(*) FROM projects p
         WHERE p.category_id = c.id AND p.status = 1
       ) AS project_count
       FROM categories c
       HAVING project_count > 0 OR c.slug IN (${placeholders})
       ORDER BY c.sort_order, c.id`,
      alwaysVisible,
    );
    const [departments] = await connection.query(
      `SELECT d.*, (
         SELECT COUNT(*) FROM projects p
         WHERE p.department_id = d.id AND p.status = 1
       ) AS project_count
       FROM departments d
       HAVING project_count > 0
          OR d.category_id IN (SELECT id FROM categories WHERE slug IN (${placeholders}))
       ORDER BY d.sort_order, d.id`,
      alwaysVisible,
    );
    const [domains] = await connection.query(
      `SELECT dm.*, (
         SELECT COUNT(*) FROM projects p
         WHERE p.domain_id = dm.id AND p.status = 1
       ) AS project_count
       FROM domains dm
       HAVING project_count > 0
          OR dm.department_id IN (
            SELECT d.id FROM departments d
            JOIN categories c ON c.id = d.category_id
            WHERE c.slug IN (${placeholders})
          )
       ORDER BY dm.sort_order, dm.id`,
      alwaysVisible,
    );

    const fallbackCatalog = categories.map((category) => ({
      slug: category.slug,
      name: category.name,
      icon: category.icon || 'cpu',
      project_count: Number(category.project_count),
      description: category.description || '',
      departments: departments
        .filter((d) => d.category_id === category.id)
        .map((d) => ({
          slug: d.slug,
          name: d.name,
          project_count: Number(d.project_count),
          domains: domains
            .filter((dm) => dm.department_id === d.id)
            .map((dm) => ({ slug: dm.slug, name: dm.name, project_count: Number(dm.project_count) })),
        })),
    }));

    const fallbackProjects = projects.map((p) => ({
      id: p.id,
      project_code: p.project_code,
      slug: p.slug,
      status: 1,
      title: p.title,
      short_description: p.short_description || '',
      description: p.description || '',
      technology: p.technology || '',
      image_url: p.image_url || '',
      price: Number(p.price || 0),
      discount_percent: Number(p.discount_percent || 0),
      final_price: Math.round((Number(p.price || 0) * (100 - Math.min(100, Math.max(0, Number(p.discount_percent || 0))))) * 100) / 100,
      demo_video_url: p.demo_video_url || '',
      video_url: p.video_url || '',
      video_file: p.video_file || '',
      category_name: p.category_name,
      category_slug: p.category_slug,
      department_name: p.department_name,
      department_slug: p.department_slug,
      domain_name: p.domain_name,
      domain_slug: p.domain_slug || slugify(p.domain_name),
    }));

    const source = `// Generated from live database by backend/scripts/generate-frontend-fallback.js
// Used only as an instant offline fallback while the backend starts.

export const fallbackCatalog = ${JSON.stringify(fallbackCatalog, null, 2)};

export const fallbackProjects = ${JSON.stringify(fallbackProjects, null, 2)};
`;

    fs.writeFileSync(OUTPUT, source);
    console.log(`Wrote ${OUTPUT} with ${fallbackProjects.length} fallback projects`);
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('Fallback generation failed:', error.message);
  process.exit(1);
});
