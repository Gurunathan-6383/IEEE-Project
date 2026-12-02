
require('dotenv').config({
  path: require('path').join(__dirname, '..', '.env'),
});

const mysql = require('mysql2/promise');

const CATALOG = {
  'application-projects': {
    name: 'Application Projects',
    departments: {
      'Dotnet Projects': ['Dotnet'],
      'Java Projects': ['Java'],
      'Matlab Projects': ['Matlab'],
      'Python Projects': ['Python'],
      'VLSI Projects': ['VLSI'],
      'NS2 Projects': ['NS2'],
      'PHP Projects': ['PHP'],
      'Android Projects': ['Android'],
    },
  },
  'hardware-projects': {
    name: 'Hardware Projects',
    departments: {
      'Embedded Projects': ['Embedded'],
      'IoT Based Projects': ['IoT Based'],
      'Raspberry Pi Projects': ['Raspberry Pi'],
      'Power Electronics Projects': ['Power Electronics'],
      'Power System Projects': ['Power System'],
    },
  },
};

function slugify(value) {
  return value.toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
    ...(process.env.DB_SSL === 'true'
      ? { ssl: { rejectUnauthorized: false } }
      : {}),
  });

  try {
    await connection.beginTransaction();

    for (const [categorySlug, category] of Object.entries(CATALOG)) {
      let categoryId;

      const [[existingCategory]] = await connection.query(
        'SELECT id FROM categories WHERE slug = ? LIMIT 1',
        [categorySlug],
      );

      if (existingCategory) {
        categoryId = existingCategory.id;
      } else {
        const [result] = await connection.query(
          'INSERT INTO categories (name, slug, sort_order) VALUES (?, ?, ?)',
          [category.name, categorySlug, 10],
        );
        categoryId = result.insertId;
      }

      for (const [departmentName, domainNames] of Object.entries(category.departments)) {
        const departmentSlug = slugify(departmentName);
        let departmentId;

        const [[existingDepartment]] = await connection.query(
          'SELECT id FROM departments WHERE category_id = ? AND slug = ? LIMIT 1',
          [categoryId, departmentSlug],
        );

        if (existingDepartment) {
          departmentId = existingDepartment.id;
        } else {
          const [result] = await connection.query(
            `INSERT INTO departments
              (category_id, name, slug, sort_order)
             VALUES (?, ?, ?, ?)`,
            [categoryId, departmentName, departmentSlug, 10],
          );
          departmentId = result.insertId;
        }

        for (const domainName of domainNames) {
          const domainSlug = slugify(domainName);

          const [[existingDomain]] = await connection.query(
            'SELECT id FROM domains WHERE department_id = ? AND slug = ? LIMIT 1',
            [departmentId, domainSlug],
          );

          if (!existingDomain) {
            await connection.query(
              `INSERT INTO domains
                (department_id, name, slug, sort_order)
               VALUES (?, ?, ?, ?)`,
              [departmentId, domainName, domainSlug, 10],
            );
          }
        }
      }
    }

    await connection.commit();
    console.log('Application and Hardware sections prepared successfully.');
    console.log('Existing categories, departments and domains preserved.');
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('Section setup failed:', error.message);
  process.exit(1);
});
