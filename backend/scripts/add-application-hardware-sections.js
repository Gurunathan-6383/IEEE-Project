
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

    const [[categoryMax]] = await connection.query(
      'SELECT COALESCE(MAX(id), 0) AS max_id FROM categories'
    );
    const [[departmentMax]] = await connection.query(
      'SELECT COALESCE(MAX(id), 0) AS max_id FROM departments'
    );
    const [[domainMax]] = await connection.query(
      'SELECT COALESCE(MAX(id), 0) AS max_id FROM domains'
    );

    let nextCategoryId = Number(categoryMax.max_id) + 1;
    let nextDepartmentId = Number(departmentMax.max_id) + 1;
    let nextDomainId = Number(domainMax.max_id) + 1;

    for (const [categorySlug, category] of Object.entries(CATALOG)) {
      let categoryId;

      const [[existingCategory]] = await connection.query(
        'SELECT id FROM categories WHERE slug = ? LIMIT 1',
        [categorySlug],
      );

      if (existingCategory) {
        categoryId = existingCategory.id;
      } else {
        categoryId = nextCategoryId++;

        await connection.query(
          'INSERT INTO categories (id, name, slug, sort_order) VALUES (?, ?, ?, ?)',
          [categoryId, category.name, categorySlug, 10],
        );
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
          departmentId = nextDepartmentId++;

          await connection.query(
            `INSERT INTO departments
              (id, category_id, name, slug, sort_order)
             VALUES (?, ?, ?, ?, ?)`,
            [departmentId, categoryId, departmentName, departmentSlug, 10],
          );
        }

        for (const domainName of domainNames) {
          const domainSlug = slugify(domainName);

          const [[existingDomain]] = await connection.query(
            'SELECT id FROM domains WHERE department_id = ? AND slug = ? LIMIT 1',
            [departmentId, domainSlug],
          );

          if (!existingDomain) {
            const domainId = nextDomainId++;

            await connection.query(
              `INSERT INTO domains
                (id, department_id, name, slug, sort_order)
               VALUES (?, ?, ?, ?, ?)`,
              [domainId, departmentId, domainName, domainSlug, 10],
            );
          }
        }
      }
    }

    await connection.commit();

    console.log('Application and Hardware sections prepared successfully.');
    console.log('Existing categories, departments and domains preserved.');
    console.log('Next category ID:', nextCategoryId);
    console.log('Next department ID:', nextDepartmentId);
    console.log('Next domain ID:', nextDomainId);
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
