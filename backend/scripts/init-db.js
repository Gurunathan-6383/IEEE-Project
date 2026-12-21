require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const { contentFor } = require('./project-content');
const { getBlueprints } = require('../lib/project-catalog');
const { imageUrlFor } = require('../lib/local-image-generator');

const DB_NAME = process.env.DB_NAME || 'ieee_projects_madurai_new';

const schema = [
  `CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    icon VARCHAR(50) DEFAULT 'folder',
    sort_order INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
   
  `CREATE TABLE IF NOT EXISTS departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL,
    name VARCHAR(120) NOT NULL,
    slug VARCHAR(140) NOT NULL,
    description TEXT,
    sort_order INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_department (category_id, slug),
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS domains (
    id INT AUTO_INCREMENT PRIMARY KEY,
    department_id INT NOT NULL,
    name VARCHAR(120) NOT NULL,
    slug VARCHAR(140) NOT NULL,
    sort_order INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_domain (department_id, slug),
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS projects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(220) NOT NULL UNIQUE,
    category_id INT,
    department_id INT,
    domain_id INT,
    short_description TEXT,
    description TEXT,
    technology VARCHAR(255),
    image_url VARCHAR(500),
    price DECIMAL(10,2) NOT NULL DEFAULT 0,
    duration VARCHAR(80) DEFAULT '3 - 6 months',
    project_level VARCHAR(40) DEFAULT 'Final Year',
    featured TINYINT(1) DEFAULT 0,
    status TINYINT(1) DEFAULT 1,
    abstract TEXT,
    problem_statement TEXT,
    existing_system TEXT,
    proposed_system TEXT,
    system_architecture TEXT,
    objectives TEXT,
    features TEXT,
    modules TEXT,
    technologies_detail TEXT,
    software_requirements TEXT,
    hardware_requirements TEXT,
    advantages TEXT,
    applications TEXT,
    future_scope TEXT,
    demo_video_url VARCHAR(500),
    project_code VARCHAR(64) NULL,
    archived_at DATETIME NULL,
    difficulty_level VARCHAR(40) NULL,
    project_type VARCHAR(30) NULL,
    implementation_methodology TEXT NULL,
    ieee_reference TEXT NULL,
    reference_year VARCHAR(20) NULL,
    reference_link VARCHAR(500) NULL,
    reference_status VARCHAR(30) NULL,
    reference_doi VARCHAR(120) NULL,
    introduction TEXT NULL,
    disadvantages TEXT NULL,
    module_description TEXT NULL,
    discount_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
    base_paper_url VARCHAR(500) NULL,
    base_paper_file VARCHAR(500) NULL,
    base_paper_title VARCHAR(500) NULL,
    base_paper_authors VARCHAR(500) NULL,
    base_paper_journal VARCHAR(255) NULL,
    base_paper_year VARCHAR(20) NULL,
    base_paper_doi VARCHAR(255) NULL,
    base_paper_summary TEXT NULL,
    base_paper_contribution TEXT NULL,
    base_paper_publisher VARCHAR(255) NULL,
    base_paper_publication VARCHAR(255) NULL,
    base_paper_keywords TEXT NULL,
    base_paper_publication_type VARCHAR(80) NULL,
    base_paper_citation TEXT NULL,
    base_paper_pdf_url VARCHAR(500) NULL,
    base_paper_verified TINYINT(1) NOT NULL DEFAULT 0,
    base_paper_source VARCHAR(80) NULL,
    base_paper_abstract TEXT NULL,
    conclusion TEXT NULL,
    video_url VARCHAR(500) NULL,
    video_file VARCHAR(500) NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_project_code (project_code),
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
    FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS project_code_counters (
    prefix VARCHAR(32) NOT NULL PRIMARY KEY,
    next_value INT NOT NULL DEFAULT 1
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS project_images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    image_url VARCHAR(500) NOT NULL,
    sort_order INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    phone VARCHAR(30),
    college VARCHAR(200),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_no VARCHAR(40) NOT NULL UNIQUE,
    project_id INT,
    student_id INT,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(190) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    college VARCHAR(200),
    message TEXT,
    amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    status VARCHAR(30) DEFAULT 'New',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    project_id INT,
    title VARCHAR(200) NOT NULL,
    price DECIMAL(10,2) NOT NULL DEFAULT 0,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS contact_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(190) NOT NULL,
    phone VARCHAR(30),
    subject VARCHAR(200),
    message TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'New',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS abstract_base_paper_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NULL,
    project_code VARCHAR(64) NULL,
    project_name VARCHAR(200) NOT NULL,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(190) NOT NULL,
    mobile VARCHAR(30) NOT NULL,
    college VARCHAR(200) NOT NULL,
    submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_abp_project (project_id),
    INDEX idx_abp_email (email),
    INDEX idx_abp_submitted (submitted_at),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

const catalog = {
  engineering: {
    name: 'Engineering Projects',
    description: 'Final year projects for B.E. / B.Tech students across all major branches.',
    icon: 'cpu',
    departments: {
      'CSE / IT': ['Artificial Intelligence', 'Machine Learning', 'Deep Learning', 'Data Science', 'Web Development', 'Cyber Security', 'Cloud Computing', 'IoT', 'Blockchain', 'NLP', 'Computer Vision', 'Mobile App Development'],
      'ECE': ['IoT', 'Embedded Systems', 'Signal Processing', 'Computer Vision', 'VLSI', 'Wireless Networks'],
      'EEE': ['IoT', 'Power Systems', 'Renewable Energy', 'Battery Management', 'Automation'],
      'Mechanical': ['Machine Learning', 'Automation', 'Robotics', 'Thermal Analysis', 'Design & Simulation'],
      'Civil': ['Computer Vision', 'Structural Analysis', 'Smart Cities', 'Environmental Monitoring'],
      'Cyber Security': ['Cyber Security', 'Network Security', 'Ethical Hacking', 'Cryptography', 'Digital Forensics'],
    },
  },
  'arts-science': {
    name: 'Arts & Science Projects',
    description: 'Practical, low-cost projects for B.Sc, BCA and other arts & science degrees.',
    icon: 'book',
    departments: {
      'B.Sc Computer Science / IT': ['Data Science', 'Web Development', 'Machine Learning', 'Database Systems', 'Networking', 'Cyber Security', 'Cloud Computing'],
      'BCA': ['Web Development', 'Mobile App Development', 'Database Systems', 'Software Engineering'],
      'Data Science': ['Data Analytics', 'Machine Learning', 'Visualization', 'Big Data', 'Artificial Intelligence', 'NLP', 'Computer Vision'],
      'Commerce': ['Accounting Systems', 'Sales Forecasting', 'E-Commerce', 'Finance Analytics'],
      'Mathematics': ['Statistical Analysis', 'Optimization', 'Numerical Methods'],
      'Physics': ['Data Analysis', 'Instrumentation', 'Simulation'],
      'Chemistry': ['Lab Automation', 'Data Analysis', 'Molecular Simulation'],
      'Biotechnology': ['Bioinformatics', 'Data Analysis', 'Lab Automation'],
    },
  },
  medical: {
    name: 'Medical Projects',
    description: 'Healthcare and biomedical final year projects with real-world impact.',
    icon: 'heart',
    departments: {
      'Biomedical': ['Medical Sensors', 'Signal Processing', 'Machine Learning', 'Medical Devices'],
      'Healthcare': ['AI in Healthcare', 'Patient Management', 'Telemedicine', 'Data Analytics'],
      'Medical Image Processing': ['Image Segmentation', 'Computer Vision', 'Deep Learning', 'Disease Detection'],
      'AI in Healthcare': ['Machine Learning', 'Deep Learning', 'Predictive Analytics', 'Clinical Decision Support'],
      'Health Monitoring': ['IoT', 'Wearable Devices', 'Remote Monitoring', 'Mobile Health'],
      'Medical Technology': ['Medical Devices', 'Lab Automation', 'Healthcare Analytics'],
      'Hospital Management': ['Hospital Management', 'Appointment Systems', 'Electronic Health Records', 'Billing Systems'],
    },
  },
  'application-projects': {
    name: 'Application Projects',
    description: 'Application, software and simulation projects for final year students.',
    icon: 'code',
    departments: {
      'Application Projects': ['Dotnet', 'Java', 'Matlab', 'Python', 'VLSI', 'NS2', 'PHP', 'Android'],
    },
  },
  'hardware-projects': {
    name: 'Hardware Projects',
    description: 'Embedded, IoT and power electronics hardware projects for final year students.',
    icon: 'cpu',
    departments: {
      'Hardware Projects': ['Embedded', { name: 'IoT Based', slug: 'iot' }, 'Raspberry Pi', 'Power Electronics', 'Power System'],
    },
  },
};

const seedProjects = [
  ['AI Powered Crop Disease Detection', 'engineering', 'CSE / IT', 'Machine Learning', 'Detect crop diseases early from leaf images using a convolutional neural network and suggest the right treatment to farmers.', 'Python, TensorFlow, Django', null, 6499, '3 - 6 months', 'Final Year', 1],
  ['Smart Traffic Management System', 'engineering', 'CSE / IT', 'IoT', 'Monitor traffic density in real time and automatically adjust signal timing using sensor data and a live dashboard.', 'IoT, Arduino, Python, React', null, 4999, '3 - 6 months', 'Final Year', 1],
  ['Phishing URL Detection using Machine Learning', 'engineering', 'Cyber Security', 'Cyber Security', 'Identify malicious URLs with a machine learning classifier and provide a browser-safe checking interface.', 'Python, Scikit-learn, Flask', null, 4299, '3 - 6 months', 'Final Year', 0],
  ['Online Library Management System', 'engineering', 'CSE / IT', 'Web Development', 'A complete digital library with book search, issue and return workflows, member accounts and an admin dashboard.', 'React, Node.js, MySQL', null, 3499, '2 - 4 months', 'Final Year', 0],
  ['Distributed Cloud File Storage', 'engineering', 'CSE / IT', 'Cloud Computing', 'Upload, encrypt and manage files across cloud storage with role-based access and secure sharing links.', 'AWS S3, Node.js, React', null, 5299, '4 - 6 months', 'Final Year', 0],
  ['Social Media Sentiment Analysis', 'engineering', 'CSE / IT', 'NLP', 'Analyse public sentiment from social posts using NLP and present interactive charts and word clouds.', 'Python, NLTK, Pandas', null, 3999, '3 - 5 months', 'Final Year', 0],
  ['Blockchain Certificate Verification', 'engineering', 'CSE / IT', 'Blockchain', 'Issue tamper-proof academic certificates on a blockchain and verify them instantly through a public portal.', 'Solidity, Ethereum, React', null, 5999, '4 - 6 months', 'Final Year', 1],
  ['Smart Attendance using Face Recognition', 'engineering', 'CSE / IT', 'Computer Vision', 'Mark student attendance automatically with face recognition and generate monthly reports for faculty.', 'OpenCV, Python, MySQL', null, 4599, '3 - 5 months', 'Final Year', 0],
  ['Network Intrusion Detection System', 'engineering', 'Cyber Security', 'Cyber Security', 'Detect suspicious network traffic in real time using ML models and alert the administrator with detailed logs.', 'Python, Scikit-learn, Flask', null, 4999, '4 - 6 months', 'Final Year', 0],
  ['Brain Tumor Detection using Deep Learning', 'engineering', 'CSE / IT', 'Deep Learning', 'Classify MRI scans into tumor categories with a CNN and display predictions with confidence scores.', 'Python, Keras, TensorFlow', null, 6499, '4 - 6 months', 'Final Year', 1],
  ['Smart Home Automation using IoT', 'engineering', 'ECE', 'IoT', 'Control home appliances remotely with voice and mobile app, with energy usage tracking and automation rules.', 'ESP32, MQTT, React', null, 3999, '3 - 5 months', 'Final Year', 0],
  ['Solar Power Monitoring System', 'engineering', 'EEE', 'IoT', 'Track solar panel output, battery status and energy consumption through a cloud-connected dashboard.', 'Arduino, IoT, Python', null, 4299, '3 - 5 months', 'Final Year', 0],
  ['CNC Tool Condition Monitoring', 'engineering', 'Mechanical', 'Machine Learning', 'Predict tool wear from vibration and acoustic sensor data to reduce machining downtime and cost.', 'Python, Sensors, ML', null, 5499, '4 - 6 months', 'Final Year', 0],
  ['Structural Crack Detection using Computer Vision', 'engineering', 'Civil', 'Computer Vision', 'Detect and measure cracks in concrete structures from images to support faster safety inspections.', 'OpenCV, Python, CNN', null, 4999, '4 - 6 months', 'Final Year', 0],
  ['Student Performance Predictor', 'arts-science', 'B.Sc Computer Science / IT', 'Data Science', 'Predict academic performance from attendance and study habits so advisors can support at-risk students early.', 'Python, Pandas, Scikit-learn', null, 3499, '2 - 4 months', 'Final Year', 1],
  ['Digital Library for Rural Schools', 'arts-science', 'BCA', 'Web Development', 'A lightweight offline-friendly library portal that gives rural schools access to digital books and quizzes.', 'React, Node.js, MySQL', null, 2999, '2 - 4 months', 'Final Year', 0],
  ['Retail Sales Forecasting Dashboard', 'arts-science', 'Commerce', 'Sales Forecasting', 'Forecast monthly sales using historical data and visualise inventory and revenue trends for shop owners.', 'Python, Excel, Power BI', null, 3299, '2 - 4 months', 'Final Year', 0],
  ['Weather Data Analytics Dashboard', 'arts-science', 'Physics', 'Data Analysis', 'Collect and analyse local weather data with interactive time-series charts and simple trend predictions.', 'Python, Flask, Charts.js', null, 3199, '2 - 4 months', 'Final Year', 0],
  ['AI Based Diabetic Retinopathy Detection', 'medical', 'Medical Image Processing', 'Disease Detection', 'Screen retina images for early signs of diabetic retinopathy using a deep learning model and report severity.', 'Python, CNN, TensorFlow', null, 6999, '4 - 6 months', 'Final Year', 1],
  ['Smart Health Monitoring Wearable', 'medical', 'Health Monitoring', 'IoT', 'Continuously monitor heart rate, temperature and SpO2 and send alerts to a caregiver dashboard.', 'ESP32, Sensors, Thingspeak', null, 5499, '3 - 6 months', 'Final Year', 1],
  ['Hospital Appointment & Records System', 'medical', 'Hospital Management', 'Hospital Management', 'Manage appointments, patient records, prescriptions and billing in one secure hospital portal.', 'React, Node.js, MySQL', null, 4999, '3 - 5 months', 'Final Year', 0],
  ['ECG Signal Classification', 'medical', 'Biomedical', 'Machine Learning', 'Classify ECG signals into normal and abnormal categories with feature extraction and an analysis dashboard.', 'Python, SciPy, ML', null, 6299, '4 - 6 months', 'Final Year', 0],
];

const slugify = (value) => value.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: false,
  });

  await connection.query(`CREATE DATABASE IF NOT EXISTS ${DB_NAME} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await connection.query(`USE ${DB_NAME}`);
  for (const statement of schema) await connection.query(statement);

  const [[{ count }]] = await connection.query('SELECT COUNT(*) AS count FROM categories');
  if (count === 0) {
    const categoryIds = {};
    const departmentIds = {};
    const domainIds = {};

    let order = 0;
    for (const [slug, cat] of Object.entries(catalog)) {
      const [result] = await connection.query(
        'INSERT INTO categories (name, slug, description, icon, sort_order) VALUES (?, ?, ?, ?, ?)',
        [cat.name, slug, cat.description, cat.icon, order++],
      );
      categoryIds[slug] = result.insertId;
    }

    for (const [catSlug, cat] of Object.entries(catalog)) {
      let dOrder = 0;
      for (const [name, domains] of Object.entries(cat.departments)) {
        const [result] = await connection.query(
          'INSERT INTO departments (category_id, name, slug, sort_order) VALUES (?, ?, ?, ?)',
          [categoryIds[catSlug], name, slugify(name), dOrder++],
        );
        departmentIds[`${catSlug}:${name}`] = result.insertId;

        let domainOrder = 0;
        for (const domainEntry of domains) {
          const domainName = typeof domainEntry === 'string' ? domainEntry : domainEntry.name;
          const domainSlug = typeof domainEntry === 'string' ? slugify(domainEntry) : domainEntry.slug;
          const [domainResult] = await connection.query(
            'INSERT INTO domains (department_id, name, slug, sort_order) VALUES (?, ?, ?, ?)',
            [result.insertId, domainName, domainSlug, domainOrder++],
          );
          domainIds[`${catSlug}:${name}:${domainName}`] = domainResult.insertId;
        }
      }
    }

    for (const project of seedProjects) {
      const [title, catSlug, deptName, domainName, description, tech, , price, duration, level, featured] = project;
      const departmentKey = `${catSlug}:${deptName}`;
      const domainKey = `${departmentKey}:${domainName}`;
      const [projectResult] = await connection.query(
        `INSERT INTO projects
          (title, slug, category_id, department_id, domain_id, short_description, description, technology, image_url, price, duration, project_level, featured, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          title,
          slugify(title),
          categoryIds[catSlug],
          departmentIds[departmentKey] || null,
          domainIds[domainKey] || null,
          description,
          description,
          tech,
          null,
          price,
          duration,
          level,
          featured,
        ],
      );

      await connection.query(
        'UPDATE projects SET image_url = ? WHERE id = ?',
        [imageUrlFor(projectResult.insertId), projectResult.insertId],
      );

      const group = getBlueprints(deptName, domainName);
      if (!group) throw new Error(`No curated project blueprint found for ${deptName} / ${domainName}.`);
      const content = contentFor({
        title,
        domainName,
        departmentName: deptName,
        technology: tech,
        context: group.context,
        approach: group.approach,
      });
      const contentColumns = Object.keys(content);
      await connection.query(
        `UPDATE projects SET ${contentColumns.map((column) => `${column} = ?`).join(', ')} WHERE id = ?`,
        [...contentColumns.map((column) => content[column]), projectResult.insertId],
      );
    }

    const adminExists = await connection.query('SELECT COUNT(*) AS count FROM admins');
    if (adminExists[0][0].count === 0) {
      await connection.query(
        'INSERT INTO admins (name, email, password_hash) VALUES (?, ?, ?)',
        ['S3 Technologies Admin', 'admin@s3technologies.in', bcrypt.hashSync('Admin@123', 10)],
      );
    }

    await connection.query(
      'INSERT INTO students (name, email, phone, college) VALUES (?, ?, ?, ?)',
      ['Demo Student', 'demo.student@example.com', '98765-43210', 'Madurai Kamaraj University'],
    );
    const [[student]] = await connection.query('SELECT id FROM students WHERE email = ?', ['demo.student@example.com']);
    const [[sampleProject]] = await connection.query('SELECT id, price, title FROM projects ORDER BY id LIMIT 1');
    await connection.query(
      `INSERT INTO orders (order_no, project_id, student_id, name, email, phone, college, message, amount, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ['INV-DEMO-0001', sampleProject.id, student.id, 'Demo Student', 'demo.student@example.com', '98765-43210', 'Madurai Kamaraj University', 'Sample order for admin dashboard.', sampleProject.price, 'New'],
    );
    await connection.query(
      'INSERT INTO order_items (order_id, project_id, title, price) VALUES (?, ?, ?, ?)',
      [1, sampleProject.id, sampleProject.title, sampleProject.price],
    );
    await connection.query(
      'INSERT INTO contact_messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)',
      ['Demo Enquiry', 'demo.enquiry@example.com', '97893-39435', 'Project enquiry', 'I would like to know more about IEEE final year projects.'],
    );
  }

  await connection.end();
  console.log(`Database "${DB_NAME}" is ready with all required tables and seed data.`);

  const catalogueFieldsMigration = path.join(__dirname, 'add-catalogue-fields.js');
  if (fs.existsSync(catalogueFieldsMigration)) {
    console.log('Applying catalogue field migration...');
    await require('./add-catalogue-fields').runMigration();
  }

  const ieeeCatalogue = path.join(__dirname, '..', 'data', 'ieee-2026-projects-full.json');
  if (fs.existsSync(ieeeCatalogue)) {
    console.log('Applying IEEE 2026 catalogue migration...');
    await require('./migrate-ieee-2026').runMigration();
  }
}

main().catch((error) => {
  console.error('Database setup failed:', error.message);
  process.exit(1);
});
