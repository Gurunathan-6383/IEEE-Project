// Imports the full Dotnet Projects catalogue into the existing database.
// - Uses exact original titles supplied by the user.
// - Assigns DN_01... sequentially (no reuse, no reset on archive).
// - Detects exact duplicates before importing; keeps similar titles separate.
// - Generates project-specific, admin-editable content (no fabricated IEEE claims).
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
const { formatProjectCode, ensureCounter } = require('../lib/project-code');

const dryRun = process.argv.includes('--dry-run');

const CATEGORY_SLUG = 'application-projects';
const DEPARTMENT_SLUG = 'dotnet-projects';
const DOMAIN_SLUG = 'dotnet';
const DOMAIN_NAME = 'Dotnet';
const PREFIX = 'DN';

const TITLES = [
  'Organisation File Recovery Tracking Using SMTP Protocol',
  'Finger Print Based Fraud Detection Cloud Encryption System',
  'Attacked User Image Capturing in File Transfer',
  'Videoframe Set Splitting on Reaccuracy Attack',
  'Templates Purchasing Request in Customer Order Sales',
  'Melocator Search Appointment Scheduling System',
  'Online Task Scheduling System',
  'E-Project Tendering Using Email Gateway System',
  'Small Holder Business Development Sales System',
  'Disease Keyword Search Pattern in Herbal Products',
  'Software Platform Editor Mail System',
  'Rumors Dataset Filtering Suspended Account',
  'Intercessor Communication Secure Development Work IT Industry',
  'College Certification Management',
  'Income Tax Calculation',
  'Costume Design Online Purchasing System',
  'Crime Investigation Management System',
  'SMS Stack Alert Using Graphical Chart',
  'Finger Print Loan Authentication System',
  'Farmer Web Product Online Purchasing System',
  'Online Interview Forum Editor Using Angular JS',
  'Special Child School Chart Entry Report System',
  'School Bus Android Tracking System',
  'Online Gift Shop Purchasing System',
  'Optical Frame Online Purchasing System',
  'Auditing Management Calculation System',
  'Food Receipt Catalog System',
  'Post Office Project Management System',
  'Car Index Analysis Forum',
  'Browsing Center Management',
  'Online Tourism Booking',
  'Dress Rental Purchasing System',
  'Question Generation System',
  'Labour Analyzer System',
  'Call Center Management',
  'Student Scholarship Scheme System',
  'Online Yellow Bag Purchasing',
  'Florist Online Purchasing',
  'Automobile Management System - VB.Net',
  'Student Information System - VB.Net',
  'Textile Inventory Work - VB.Net',
  'E-Bag Purchasing Customer Request System',
  'Herbal Plants and Their Curing Diseases',
  'Sports Academic Management',
  'Car Door Glass Shopping System',
  'Optical Shop Management System',
  'Electrical Shop Management',
  'Advanced Security Implementation in Vote Processing System',
  'Home Appliances System',
  'Construction Management',
  'Financial Management System',
  'Furniture Shopping System',
  'Gift Shop Maintenance System',
  'Automobile Car Sales Management System',
  'Canteen Automation System',
  'Sudoku Game Using C#.NET',
  'Staff Allocation Hourly Basis System',
  'Practical Lab Test Random Scheduling System',
  'E-Business Purchasing System Using Payment Gateway',
  'High Secure Corporate Web Search Engine',
  'Department Staff Attendance Mailing System',
  'Client Chat Entrance Module System',
  'Integrated Project Management and Controlling System',
  'Staff Maintenance System Using VB.NET',
  'Employee Information Hiding Image Technique Using Cryptography',
  'Advanced Encryption Mail Attachment Communication Alert System',
  'Helmet Management System',
  'Online Peripheral Purchase and Damaged Product Management System',
  'Online Florist Shop',
  'Medical Lab Test',
  'Payroll - Net and Gross Estimation System',
  'Hotel Billing System',
  'School Attendance Management System Through SMS',
  'Department Activities - Search Event, Function and Meeting',
  'Hostel Fees Management',
  'Electronic Goods Stock Delivery System',
  'MB Billing',
  'Customer Alert Transport Maintenance System',
  'Automatic Question Generation System - Windows Application',
  'Mind Puzzle Game',
  'Dam Management System',
  'Information Forwarded Healthcare System',
  'Real-Time Product Monitoring and Tracking System Using Fingerprint Recognition',
  'Classifieds',
  'Employee System Maintenance and Leave Approval System',
  'Online Crackers Shopping',
  'Online Book Zone Search Alert System',
  'Apartments Management',
  'Marriage Hall Management',
  'Multi-Level Marketing System',
  'Three-Level Password Authentication Schemes',
  'Milk Production and Consumption',
  'Online Share Market Budget Analysis System',
  'Character Analysis Report System',
  'CIBIL System',
  'ATM Fingerprint System',
  'Railway Reservation System',
  'Child Care Unit System',
  'Fruit Management System',
  'Transport Maintenance System',
  'Farmer Web Assistant',
  'TV Show Popularity Analysis Using Data Mining',
  'Hostel & Accessories Booking System',
  'Daily Expenses Tracker System',
  'Online Item Purchase and Payment Gateway Using PayPal',
  'Cricket Club Management System',
  'Fruits and Herbs Online Shopping',
  'Herbal Management',
  'Education Charity',
  'Fingerprint Authentication in Cloud File Access',
  'Student Biodata System',
  'Person-to-Person Secure Payment Transaction Gateway',
  'On-Road Vehicle Breakdown Assistance',
  'Interview Selection Process Scheduling System',
  'File Invoke Alert System',
  'Duplicate Card Access Alert System',
  'Employee Performance Rewarded System',
  'Home Maintenance System',
  'Doctor Scheme Laboratory Facilities Report',
  'Fine Arts Gallery Awards Management',
  'Carpenter Work Allocation and Billing System',
  'Blood Bank Automation',
  'Staff Scheduling Hours Allocation System',
  'Costume Designing Catalog Customer Purchasing Alert System',
  'Home Rent Management System',
  'Mortgage Banking Calculation Statement Print in Customers Loan',
  'Marks and Health Records in XL Dataset in Group',
  'Mango Pulp Online Purchasing System',
  'Duplicate File Access at File Hacking Alert System',
  'Tracking Mapping Location Alert System in Student Application',
  'Mango Pulp Management',
  'Visitor Communication Capture Using Webcam System',
  'E-Sales on Turkey Purchase',
  'Customer Query Track',
  'Examination System',
  'Hostel Management System',
  'Women Small Scale Industries',
  'Tracing Highlighted in Document Streams',
  'Secure Chat Room Industry',
  'Spyway Communication in Industry',
  'Course Material System',
  'CIBIL Score Calculation Mailing Alert System',
  'Student Location Tracker',
  'Charity Application in Mailing System',
  'Donor Application System',
  'Digital Eye Ads',
  'Religion Wedding Dress Purchasing System',
  'Automatic System Logged at File Access System',
  'Finger Print Fraud Detection Cloud Encryption System',
  'Credit Card Fraud Detection System',
  'Call Center Executer',
  'SMS-Based Student Intimation',
  'School Kids SMS Alert System',
  'Vehicle Showroom Management',
  'Online Examination',
  'Sport Shop Inventory Management',
  'E-Billing and Invoice System',
  'Online Issue Management',
  'Advanced Professional Services Automation Project',
  'Automobile Management System',
  'Citizen Card System',
  'Civil Registry',
  'Concurrent Hospital Management',
  'Hospital Management System',
  'IFAKTOR Testimonial Bureau',
  'Live Meeting Mailing System',
  'Online Share Trading System',
  'Online Smart Corporate Identity Management',
  'Property Sale Management System',
  'Department Store Management',
  'Event Management System',
  'Office Software',
  'Devana Devi Industry Billing System',
  'Insurance Management System SMS Alert',
  'Jewellery PayPal Transaction System Design',
  'Mail Acknowledgement Process Scheme in Development',
  'Medical Shop Management',
  'Online Order Allocation and Maintenance System',
  'Textile Software Work Allocation',
  'E-Sales on Tiles',
  'Water Purifier System',
  'E-Tender Project Allocation System',
  'Time Table Generation',
  'Stock Alert Inventory System Management',
  'Advertisement Video Editing Project',
  'Online Budget Analysis',
  'Crime Reporting Using Attribute-Based Algorithm',
  'Government Scheme Verification System',
  'Library Management System',
  'File Information Tracking Management System',
  'Air Freight Pursue',
  'Complaint Grievance System',
  'RTO Management System',
  'Department Website',
  'Union Election',
  'Matching Game',
  'Ration Card Management System',
  'Department Project Management System',
  'Robots Face Detection',
  'Opinion Mining for Hotel Rating Through Reviews',
  'RTO Vehicle Tracking System',
  'Automobile Spares Sales and Service Alert System',
  'Newspaper Agencies Customer Billing SMS Alert System',
  'Wastage Food Delivery SMS Alert System',
  'Cable TV Payment Alert System',
  'Academic Project Search',
  'Rubber Tyre Industry',
  'Bus Tracking Customer Service Alert System',
  'College Notification Alert System',
  'Student UCMAS Software Maintenance System',
  'Virtual Classroom',
  'Mobile-Based Attendance Management System',
  'Hostel Vacation and Mess Security Alert System',
  'Door Glass Agency Billing System',
  'Mobile Showroom Store Customer Alert System',
  'Industry-Based Employee Untrusted Mail Checking System',
  'Employee Worksheet Performance SMS Alert System',
  'Agriculture Assist Loan Approval System',
  'Smart Travel Card',
  'Online Silencer Trading Alert System',
  'Software Development Life Cycle',
  'Secure Communication Transaction in IT Industry',
  'Career Guidance Organisation Process System',
  'Online Transaction Using Fingerprint System',
  'Electronic Lab Stock Management',
  'Alumni Management System',
  'Tax Assessment Services',
  'Sub-Registrar Office Management System',
  'Student Attendance and Internal College Management',
  'School Library System',
  'Petrol Order Management System',
  'Leave Approval Management System',
  'Modern Ready-Made Customer Billing System',
  'Employee Maintenance and Leave Approval System',
  'Performance Analysis Issue Capturing System',
  'Spammer Detection in Twitter Dataset',
  'Exam Hall Allocation System',
  'Fine Arts Award Gallery Events System',
  'Online Assignment System',
  'Restaurant Event System',
  'Auditorium Management System',
  'Department E-Billing System',
  'Pharmacy Management System',
  'College Fees Management',
  'Email Hacking System for IT Industry',
  'Online Bookstore',
  'Encryption Image Binding with Secret Key',
  'Facial Expression Detection and Recognition System',
  'E-Blog Chats Communication Alert System',
  'Communication Media Network',
  'Visual Learner Solving Business Survey',
  'Agriculture Prediction Analysis System',
  'Automatic Google Drive Templates Work',
  'Bakery Management System',
  'Charity Loan Approval System',
  'Crime Mapping Analysis Introduction and Detection System',
  'Diagnostic Prediction After COVID',
  'Employee Email Hacking From Untrusted Words System',
  'Employee Mail Filter in IT Sector',
  'Food Calories Diet Info System',
  'Garbage Complaint SMS Tracking System',
  'Multilevel Marketing Analysis in Graphical System',
  'Quantum Image Detection in Visual Cryptographic',
  'Secure Cloud Data Sharing Encrypted System',
  'Top-K Algorithm Based IT Sector Coding Search',
];

function slugify(value) {
  return String(value || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function normalizeTitle(value) {
  return cleanText(value).toLowerCase();
}

function hasAny(text, words) {
  const lower = text.toLowerCase();
  return words.some((w) => lower.includes(w));
}

function pickDomain(title) {
  const t = title.toLowerCase();
  if (hasAny(t, ['fingerprint', 'finger print', 'biometric', 'face detection', 'facial expression'])) return 'Biometric Security';
  if (hasAny(t, ['encryption', 'cryptography', 'secure', 'security', 'fraud detection', 'hacking', 'spammer', 'untrusted', 'password authentication'])) return 'Security & Cryptography';
  if (hasAny(t, ['cloud'])) return 'Cloud Computing';
  if (hasAny(t, ['data mining', 'prediction', 'analysis', 'opinion mining', 'popularity'])) return 'Data Mining & Analytics';
  if (hasAny(t, ['image', 'video', 'videoframe', 'visual', 'quantum image'])) return 'Image & Video Processing';
  if (hasAny(t, ['sms', 'alert', 'mail', 'email', 'chat', 'communication', 'gateway'])) return 'Communication Systems';
  if (hasAny(t, ['online', 'purchasing', 'shopping', 'e-sales', 'e-business', 'booking', 'payment', 'paypal', 'trading'])) return 'Web Application';
  if (hasAny(t, ['management', 'billing', 'inventory', 'tracking', 'system'])) return 'Management System';
  return 'Web Application';
}

function priceFor(title) {
  const t = title.toLowerCase();
  let price = 3000;
  if (hasAny(t, ['fingerprint', 'finger print', 'encryption', 'cryptography', 'secure cloud', 'fraud', 'blockchain'])) price += 1200;
  if (hasAny(t, ['data mining', 'prediction', 'analysis', 'detection', 'recognition'])) price += 1000;
  if (hasAny(t, ['payment gateway', 'paypal', 'transaction', 'real-time', 'tracking'])) price += 800;
  if (hasAny(t, ['management', 'automation', 'scheduling', 'allocation'])) price += 500;
  if (hasAny(t, ['game', 'puzzle', 'calculator', 'billing'])) price = Math.max(3000, price - 200);
  return Math.min(5999, Math.max(3000, Math.round(price / 100) * 100));
}

function buildContent(title, code) {
  const domain = pickDomain(title);
  const lower = title.toLowerCase();
  const subject = title.replace(/\s+/g, ' ').trim();
  const isSecurity = hasAny(lower, ['secure', 'security', 'fraud', 'encryption', 'cryptography', 'hacking', 'authentication', 'fingerprint', 'finger print']);
  const isCommerce = hasAny(lower, ['purchasing', 'shopping', 'sales', 'billing', 'payment', 'booking', 'rental', 'order']);
  const isManagement = hasAny(lower, ['management', 'maintenance', 'allocation', 'scheduling', 'tracking', 'system']);
  const isCommunication = hasAny(lower, ['mail', 'sms', 'alert', 'chat', 'communication', 'gateway']);

  const shortDescription = `${subject} is a Dotnet-based ${domain.toLowerCase()} project that automates the core workflow, improves data handling, and provides a structured user interface for practical academic implementation.`;
  const abstract = `${subject} is designed to provide an efficient computerized solution for the problem addressed in the title. The system reduces manual effort, improves accuracy, and stores records in a structured database. Built using Dotnet technologies, it provides role-based access, validated data entry, and clear reporting. The project demonstrates practical application development with maintainable modules, secure processing, and user-friendly screens suitable for final year submission.`;
  const introduction = `The ${subject} project focuses on building a reliable software application using the Dotnet platform. Traditional manual or semi-computerized processes often cause delays, data inconsistency, and poor tracking. This project introduces a centralized application where users can perform operations efficiently, maintain records securely, and generate useful outputs for decision making.`;
  const problemStatement = `Existing methods related to ${subject.toLowerCase()} are often manual, fragmented, or difficult to monitor. Users face issues such as delayed processing, missing records, poor communication, and limited reporting. There is a need for a Dotnet-based application that manages the complete workflow in a secure and organized manner.`;
  const existingSystem = `In the existing system, most activities are handled manually or through disconnected tools. Data is stored in registers, spreadsheets, or separate files, making retrieval and verification difficult. Tracking status, generating reports, and preventing errors requires significant effort.`;
  const disadvantages = [
    'Manual processing increases time and human errors.',
    'Data retrieval and status tracking are difficult.',
    'Reports and records are not centralized.',
    'Security and accountability are limited in traditional workflows.',
    'Communication and updates can be delayed.',
  ].join('\n');
  const proposedSystem = `The proposed ${subject} application provides a centralized Dotnet solution with structured modules for data entry, processing, verification, and reporting. It stores information in a database, validates user inputs, and provides clear screens for administrators and users. ${isSecurity ? 'Security controls such as authentication, validation, and controlled access are included.' : 'The system improves operational efficiency through organized workflows and searchable records.'}`;
  const objectives = [
    `To develop a Dotnet application for ${subject.toLowerCase()}.`,
    'To reduce manual work and improve process accuracy.',
    'To maintain records securely in a centralized database.',
    'To provide user-friendly screens for daily operations.',
    'To generate useful reports and status updates.',
  ].join('\n');
  const methodology = `The project follows a structured development approach: requirement analysis, database design, UI design, module implementation, integration, testing, and documentation. Dotnet forms handle user interaction, business logic processes requests, and the database stores project records. Each module is tested for validation, workflow correctness, and output accuracy.`;
  const modules = [
    'User Authentication',
    'Data Entry & Management',
    'Processing & Workflow',
    'Reports & Alerts',
    'Admin Control Panel',
  ];
  if (isSecurity) modules.splice(2, 0, 'Security & Verification');
  if (isCommerce) modules.splice(2, 0, 'Order/Transaction Management');
  if (isCommunication) modules.splice(3, 0, 'Notification/Communication');

  const moduleDescription = modules.map((m, i) => {
    const details = {
      'User Authentication': 'Handles secure login, role validation, and access control for authorized users.',
      'Data Entry & Management': 'Captures, updates, and stores project-related records with proper validation.',
      'Security & Verification': 'Applies verification, secure checks, and controlled access for sensitive operations.',
      'Order/Transaction Management': 'Manages purchase, payment, request, or transaction records based on the project workflow.',
      'Processing & Workflow': `Implements the core ${subject.toLowerCase()} workflow and business rules.`,
      'Notification/Communication': 'Sends alerts, messages, or status updates to users and administrators.',
      'Reports & Alerts': 'Generates summaries, status reports, and activity logs for monitoring.',
      'Admin Control Panel': 'Allows administrators to manage users, records, settings, and project data.',
    };
    return `${i + 1}. ${m}: ${details[m] || 'Supports the project workflow.'}`;
  }).join('\n');

  const technologies = ['C#.NET', 'ASP.NET / Windows Forms', 'SQL Server', 'HTML/CSS', 'JavaScript'];
  if (isSecurity) technologies.push('Cryptography / Authentication');
  if (isCommunication) technologies.push('SMTP/SMS Integration');
  const technology = technologies.slice(0, 4).join(', ');

  const softwareRequirements = ['Windows 10/11', 'Visual Studio 2019 or later', '.NET Framework / .NET SDK', 'SQL Server / SQL Server Express', 'IIS / Local development server'].join('\n');
  const hardwareRequirements = ['Intel i3/i5 Processor or equivalent', '8 GB RAM minimum', '20 GB free disk space', '1280x720 display or higher'].join('\n');
  const advantages = [
    'Automates the workflow and reduces manual effort.',
    'Improves accuracy through validated data entry.',
    'Provides centralized records and quick retrieval.',
    'Supports reporting and administrative control.',
    'Can be extended with additional modules.',
  ].join('\n');
  const disadvantagesProject = [
    'Requires initial setup and user training.',
    'Needs a configured database and runtime environment.',
    'Advanced integrations may require additional configuration.',
  ].join('\n');
  const applications = [
    `Academic final year implementation for ${domain.toLowerCase()}.`,
    'Small organizations and institutional process automation.',
    'Training and demonstration of Dotnet application development.',
    'Prototype for real-world workflow digitization.',
  ].join('\n');
  const futureEnhancements = [
    'Add role-based dashboards and advanced analytics.',
    'Integrate mobile or cloud deployment.',
    'Add export options for PDF/Excel reports.',
    'Enhance security with audit logs and MFA.',
  ].join('\n');

  return {
    projectType: 'Application Project',
    difficultyLevel: 'Intermediate',
    domain,
    shortDescription,
    abstract,
    introduction,
    problemStatement,
    existingSystem,
    disadvantages,
    proposedSystem,
    objectives,
    methodology,
    modules: modules.join('\n'),
    moduleDescription,
    technology,
    technologiesDetail: technologies.join(', '),
    softwareRequirements,
    hardwareRequirements,
    advantages,
    disadvantagesProject,
    applications,
    futureEnhancements,
  };
}

async function main() {
  let connection;
  const report = {
    dryRun,
    category: CATEGORY_SLUG,
    department: DEPARTMENT_SLUG,
    domain: DOMAIN_SLUG,
    totalInput: TITLES.length,
    duplicatesInInput: [],
    imported: [],
    existing: [],
    errors: [],
  };
  const seen = new Map();
  TITLES.forEach((title, index) => {
    const key = normalizeTitle(title);
    if (seen.has(key)) report.duplicatesInInput.push({ title, firstIndex: seen.get(key), duplicateIndex: index });
    else seen.set(key, index);
  });

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'ieee_projects_madurai_new',
      ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: true } } : {}),
    });

    const [[category]] = await connection.query('SELECT id, slug, name FROM categories WHERE slug = ?', [CATEGORY_SLUG]);
    if (!category) throw new Error(`Category not found: "${CATEGORY_SLUG}". Run db:sections first.`);
    const [[department]] = await connection.query('SELECT id, slug, name, category_id FROM departments WHERE slug = ? AND category_id = ?', [DEPARTMENT_SLUG, category.id]);
    if (!department) throw new Error(`Department not found: "${DEPARTMENT_SLUG}" under category "${CATEGORY_SLUG}" (id=${category.id}). Run db:sections first.`);
    const [[domain]] = await connection.query('SELECT id, slug, name, department_id FROM domains WHERE slug = ? AND department_id = ?', [DOMAIN_SLUG, department.id]);
    if (!domain) throw new Error(`Domain not found: "${DOMAIN_SLUG}" in department "${DEPARTMENT_SLUG}" (id=${department.id}). Run db:sections first.`);

    const [existingRows] = await connection.query(
      `SELECT id, title, project_code FROM projects WHERE category_id = ? AND department_id = ? AND domain_id = ?`,
      [category.id, department.id, domain.id]
    );
    const existingByTitle = new Map(existingRows.map((r) => [normalizeTitle(r.title), r]));

    // Ensure DN counter is at least beyond any existing DN_xx codes in DB.
    const [dnCodes] = await connection.query("SELECT project_code FROM projects WHERE project_code REGEXP '^DN_[0-9]+$'");
    let maxDn = 0;
    for (const row of dnCodes) {
      const m = String(row.project_code).match(/^DN_(\d+)$/);
      if (m) maxDn = Math.max(maxDn, Number(m[1]));
    }
    const assignedCodes = new Set([
      ...existingRows.map((r) => String(r.project_code)),
      ...dnCodes.map((r) => String(r.project_code)),
    ]);

    // TiDB production may not have AUTO_INCREMENT on projects.id; assign explicit IDs.
    const [[idRow]] = await connection.query('SELECT COALESCE(MAX(id), 0) AS max_id FROM projects');
    let nextProjectId = Number(idRow.max_id) + 1;
    if (!Number.isInteger(nextProjectId) || nextProjectId < 1) {
      throw new Error(`Invalid next project id computed from projects table: ${idRow.max_id}`);
    }
    console.log(`${dryRun ? '[DRY-RUN] ' : ''}Starting project id: ${nextProjectId} (current MAX(id)=${idRow.max_id})`);

    const processItems = async (nextValueStart) => {
      let nextValue = nextValueStart;
      for (let i = 0; i < TITLES.length; i += 1) {
        const title = cleanText(TITLES[i]);
        const key = normalizeTitle(title);
        const existing = existingByTitle.get(key);
        let seq = i + 1;
        let code = formatProjectCode(PREFIX, seq);
        while (assignedCodes.has(code) && (!existing || String(existing.project_code) !== code)) {
          seq += 1;
          code = formatProjectCode(PREFIX, seq);
        }

        // Keep counter ahead of imported sequence.
        if (nextValue <= seq) nextValue = seq + 1;

        if (existing) {
          report.existing.push({ title, projectCode: existing.project_code, id: existing.id, expectedCode: code });
          assignedCodes.add(String(existing.project_code));
          continue;
        }

        if (dryRun) {
          report.imported.push({ id: null, projectCode: code, title });
          assignedCodes.add(code);
          existingByTitle.set(key, { id: null, project_code: code, title });
          continue;
        }

        const content = buildContent(title, code);
        const price = priceFor(title);
        const now = new Date();
        const slug = `${slugify(title)}-${slugify(code)}`.slice(0, 180);

        const newId = nextProjectId;
        await connection.query(
          `INSERT INTO projects (
            id, project_code, title, slug, category_id, department_id, domain_id,
            short_description, description, technology, image_url, price, duration, project_level,
            featured, status, created_at, updated_at,
            abstract, problem_statement, existing_system, proposed_system, system_architecture,
            objectives, features, modules, technologies_detail, software_requirements, hardware_requirements,
            advantages, applications, future_scope, demo_video_url,
            difficulty_level, project_type, implementation_methodology, ieee_reference, reference_year,
            reference_link, reference_status, reference_doi,
            introduction, disadvantages, module_description, discount_percent,
            base_paper_url, base_paper_file, video_url, video_file,
            base_paper_title, base_paper_authors, base_paper_journal, base_paper_year, base_paper_doi,
            base_paper_summary, base_paper_contribution, conclusion,
            base_paper_publisher, base_paper_publication, base_paper_keywords, base_paper_publication_type,
            base_paper_citation, base_paper_pdf_url, base_paper_verified, base_paper_source, base_paper_abstract
          ) VALUES (
            ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?,
            ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?,
            ?, ?, ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?, ?,
            ?, ?, ?, ?,
            ?, ?, ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?, ?,
            ?, ?, ?, ?, ?
          )`,
          [
            newId, code, title, slug, category.id, department.id, domain.id,
            content.shortDescription, content.abstract, content.technology, null, price, '3 - 6 months', 'Final Year',
            0, 1, now, now,
            content.abstract, content.problemStatement, content.existingSystem, content.proposedSystem, 'Three-tier Dotnet application architecture with UI, business logic, and database layers.',
            content.objectives, content.advantages, content.modules, content.technologiesDetail, content.softwareRequirements, content.hardwareRequirements,
            content.advantages, content.applications, content.futureEnhancements, null,
            content.difficultyLevel, content.projectType, content.methodology, null, null,
            null, 'unverified', null,
            content.introduction, content.disadvantages, content.moduleDescription, 0,
            null, null, null, null,
            null, null, null, null, null,
            null, null, null,
            null, null, null, null,
            null, null, 0, null, null,
          ]
        );
        nextProjectId = newId + 1; // increment only after a successful insert
        report.imported.push({ id: newId, projectCode: code, title });
        assignedCodes.add(code);
        existingByTitle.set(key, { id: newId, project_code: code, title });
      }
      return nextValue;
    };

    if (dryRun) {
      const [[counter]] = await connection.query('SELECT next_value FROM project_code_counters WHERE prefix = ?', [PREFIX]);
      await processItems(Math.max(counter?.next_value || 1, maxDn + 1));
      console.log('DRY RUN ONLY: No projects were inserted and project_code_counters were not modified.');
    } else {
      await ensureCounter(connection, PREFIX, Math.max(1, maxDn + 1));
      await connection.beginTransaction();
      try {
        // lock counter row
        await connection.query('INSERT IGNORE INTO project_code_counters (prefix, next_value) VALUES (?, ?)', [PREFIX, Math.max(1, maxDn + 1)]);
        const [[counter]] = await connection.query('SELECT next_value FROM project_code_counters WHERE prefix = ? FOR UPDATE', [PREFIX]);
        const nextValue = await processItems(Math.max(counter?.next_value || 1, maxDn + 1));
        await connection.query('UPDATE project_code_counters SET next_value = ? WHERE prefix = ?', [nextValue, PREFIX]);
        await connection.commit();
      } catch (err) {
        await connection.rollback();
        throw err;
      }
    }

    console.log(JSON.stringify(report, null, 2));
    console.log(`${dryRun ? '[DRY-RUN] ' : ''}SUMMARY imported=${report.imported.length} existing=${report.existing.length} inputDuplicates=${report.duplicatesInInput.length}`);
  } finally {
    if (connection) await connection.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
