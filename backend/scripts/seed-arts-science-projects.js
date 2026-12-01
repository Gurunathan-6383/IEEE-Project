require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const REPORT = path.join(__dirname, '..', 'reports', 'seed-arts-science-projects-report.json');
const CAT_ID = 2;

const DOMAINS = [
  { deptId: 10, code: 'CS', name: 'Computer Science', titles: [
    'Smart Campus Navigation System Using Web and Mobile Technologies',
    'AI-Based Student Attendance Management Using Face Recognition',
    'Online Code Plagiarism Detection System for Programming Assignments',
    'Cloud-Based File Storage and Secure Sharing Platform',
    'Intelligent Chatbot for College Admission and Student Support',
    'Real-Time Collaborative Code Editor with Version Control',
    'Cybersecurity Awareness Training Platform with Phishing Simulation',
    'Personalized E-Learning Recommendation System Using Machine Learning',
    'Blockchain-Based Academic Certificate Verification System',
    'IoT-Enabled Smart Library Management and Book Tracking System',
  ]},
  { deptId: 31, code: 'IT', name: 'Information Technology', titles: [
    'IT Asset Management System with QR Code Tracking',
    'Network Intrusion Detection Dashboard Using Machine Learning',
    'Cloud Helpdesk Ticketing System with SLA Monitoring',
    'Secure Employee Onboarding and Access Management Portal',
    'IT Infrastructure Monitoring System with Alert Notifications',
    'Data Backup and Disaster Recovery Management Platform',
    'Web-Based Vulnerability Assessment Reporting Tool',
    'Automated Software License Compliance Management System',
    'Service Request Automation Using Workflow Management',
    'Remote Device Management System for Educational Institutions',
  ]},
  { deptId: 11, code: 'BCA', name: 'Computer Applications (BCA / MCA)', titles: [
    'Online Job Portal with Resume Parsing and Skill Matching',
    'Expense Tracker and Personal Finance Management Application',
    'Inventory and Billing Management System for Small Businesses',
    'Online Examination System with Automated Evaluation',
    'Hospital Appointment Booking and Patient Record System',
    'Event Management System with Online Registration and Payments',
    'Food Ordering and Delivery Management Web Application',
    'Student Project Management and Progress Tracking Portal',
    'Online Voting System for College Elections',
    'Customer Relationship Management System for Service Businesses',
  ]},
  { deptId: 32, code: 'AI', name: 'Artificial Intelligence', titles: [
    'AI-Powered Resume Screening and Candidate Ranking System',
    'Intelligent Fake News Detection Using Natural Language Processing',
    'AI-Based Crop Disease Detection from Leaf Images',
    'Voice-Enabled Virtual Assistant for Student Services',
    'Predictive Student Performance Analysis Using Machine Learning',
    'AI Chatbot for Mental Health Support and Resource Guidance',
    'Image Caption Generation Using Deep Learning',
    'AI-Based Traffic Sign Recognition for Driver Assistance',
    'Sentiment Analysis System for Product Reviews',
    'AI-Powered Document Summarization and Keyword Extraction Tool',
  ]},
  { deptId: 13, code: 'DS', name: 'Data Science', titles: [
    'Sales Forecasting Dashboard Using Time Series Analysis',
    'Customer Churn Prediction System for Subscription Services',
    'Social Media Trend Analysis and Visualization Platform',
    'Crime Data Analysis and Hotspot Prediction System',
    'Healthcare Data Analytics for Disease Risk Prediction',
    'Movie Recommendation System Using Collaborative Filtering',
    'Air Quality Analysis and Prediction Dashboard',
    'Financial Fraud Detection Using Anomaly Detection Techniques',
    'Student Dropout Prediction Using Educational Data Mining',
    'E-Commerce Product Demand Forecasting System',
  ]},
  { deptId: 15, code: 'CF', name: 'Commerce & Finance', titles: [
    'Personal Budget Planning and Expense Analytics System',
    'GST Billing and Invoice Management Software for Small Businesses',
    'Stock Market Trend Analysis and Portfolio Tracking Application',
    'Digital Payment Expense Monitoring and Fraud Alert System',
    'Small Business Accounting and Profit Analysis Platform',
    'Loan Eligibility Prediction and Financial Advisory System',
    'E-Commerce Sales and Revenue Analytics Dashboard',
    'Cryptocurrency Price Tracking and Risk Analysis Tool',
    'Supplier Payment and Accounts Payable Management System',
    'Financial Literacy Learning Platform with Interactive Simulations',
  ]},
  { deptId: 33, code: 'BA', name: 'Business Administration / Management', titles: [
    'Employee Performance Evaluation and HR Analytics System',
    'Customer Feedback Analysis and Business Improvement Dashboard',
    'Project Task Management and Team Collaboration Platform',
    'Supply Chain Inventory Optimization System',
    'Digital Marketing Campaign Performance Analytics Tool',
    'Business Process Workflow Automation System',
    'CRM-Based Lead Management and Sales Tracking Platform',
    'Employee Leave and Attendance Management System',
    'Startup Business Plan Evaluation and Risk Assessment Tool',
    'Customer Segmentation System for Targeted Marketing',
  ]},
  { deptId: 16, code: 'MATH', name: 'Mathematics', titles: [
    'Mathematical Modeling and Simulation of Population Growth',
    'Numerical Methods Visualization Tool for Engineering Problems',
    'Graph Theory Based Route Optimization System',
    'Statistical Probability Simulator for Educational Learning',
    'Linear Algebra Learning Platform with Interactive Visualizations',
    'Cryptography Algorithms Demonstration and Analysis Tool',
    'Optimization Model for Transportation Cost Minimization',
    'Mathematical Quiz and Adaptive Learning Assessment System',
    'Differential Equation Solver with Step-by-Step Visualization',
    'Operations Research Model for Resource Allocation',
  ]},
  { deptId: 34, code: 'STAT', name: 'Statistics', titles: [
    'Survey Data Analysis and Visualization Dashboard',
    'Statistical Quality Control Monitoring System',
    'Predictive Analytics System Using Regression Models',
    'Public Health Data Statistical Analysis Platform',
    'Sports Performance Analysis Using Statistical Methods',
    'Customer Satisfaction Survey Analysis Tool',
    'Time Series Forecasting for Business Demand Planning',
    'Statistical Sampling and Hypothesis Testing Learning Tool',
    'Election Data Analysis and Prediction Dashboard',
    'Agricultural Yield Analysis Using Statistical Modeling',
  ]},
  { deptId: 17, code: 'PHY', name: 'Physics', titles: [
    'Virtual Physics Laboratory Simulation Platform',
    'Solar Energy Output Prediction Using Environmental Data',
    'Optics Experiment Simulation and Visualization Tool',
    'IoT-Based Weather Monitoring and Physics Data Logger',
    'Projectile Motion Simulation and Learning Application',
    'Electric Circuit Analysis and Simulation Tool',
    'Smart Energy Consumption Monitoring Using Physics Sensors',
    'Acoustic Noise Level Monitoring and Analysis System',
    'Quantum Concepts Learning Visualization Platform',
    'Physics Formula Calculator and Experiment Assistant',
  ]},
  { deptId: 18, code: 'CHEM', name: 'Chemistry', titles: [
    'Chemical Inventory and Laboratory Safety Management System',
    'Virtual Chemistry Lab Experiment Simulation Platform',
    'Water Quality Analysis and Chemical Parameter Monitoring System',
    'Molecular Structure Visualization and Learning Tool',
    'Chemical Reaction Rate Prediction Using Data Analysis',
    'Pharmaceutical Compound Data Management System',
    'Smart Lab Equipment Tracking and Maintenance System',
    'Environmental Pollution Chemical Analysis Dashboard',
    'Periodic Table Learning and Compound Explorer Application',
    'Chemical Waste Management and Compliance Tracking System',
  ]},
  { deptId: 35, code: 'ECO', name: 'Economics', titles: [
    'Inflation Trend Analysis and Visualization Dashboard',
    'GDP and Economic Indicator Forecasting System',
    'Household Expense Impact Analysis Tool',
    'Agricultural Market Price Prediction System',
    'Unemployment Data Analysis and Policy Insight Platform',
    'Microfinance Loan Impact Assessment System',
    'Stock and Commodity Market Correlation Analysis Tool',
    'Public Budget Allocation Analysis Dashboard',
    'E-Commerce Pricing and Demand Elasticity Analysis System',
    'Economic Survey Data Collection and Analysis Platform',
  ]},
  { deptId: 36, code: 'ENG', name: 'English / Language Studies', titles: [
    'AI-Based Grammar Correction and Writing Assistant',
    'English Vocabulary Learning Platform with Adaptive Quizzes',
    'Speech-to-Text Language Practice and Pronunciation Tool',
    'Automated Essay Scoring and Feedback System',
    'Digital Language Lab Management System',
    'Plagiarism Detection Tool for Academic Writing',
    'Reading Comprehension Assessment Platform',
    'Multilingual Translation and Language Learning Assistant',
    'Literature Analysis and Text Visualization Tool',
    'Online English Communication Skill Assessment System',
  ]},
];

function clean(v){ return String(v==null?'':v).trim(); }
function slugify(v){ return clean(v).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); }
function moneyBase(i){ const vals=[4999,5499,5999,6499,6999,7499,7999]; return vals[i % vals.length]; }

function makeContent(title, domainName) {
  const t = clean(title);
  const d = clean(domainName);
  const lower = t.toLowerCase();
  return {
    short_description: `${t} is an ${d} final-year project with practical implementation, documentation, and academic relevance.`,
    description: `${t} is designed for ${d} students as a practical final-year project. The system addresses real-world requirements related to ${lower} and provides a structured, user-friendly solution with measurable outcomes.`,
    abstract: `${t} is a ${d} based academic project developed to solve practical challenges associated with ${lower}. The project analyzes the problem, identifies limitations in existing approaches, and proposes an efficient solution using modern tools and technologies. The system is designed with a modular architecture, clear workflow, and user-friendly interface. The expected outcome is a reliable and scalable application that improves efficiency, accuracy, and decision-making while serving as a strong final-year project demonstration.`,
    introduction: `${t} focuses on applying ${d} concepts to a real-world problem. The project provides students with practical exposure to system design, implementation, testing, and documentation.`,
    problem_statement: `Traditional methods related to ${lower} may involve manual work, limited visibility, inconsistent data handling, or delayed decision-making. There is a need for a digital solution that improves efficiency, accuracy, and usability.`,
    existing_system: `Existing systems related to ${lower} often rely on manual records, disconnected tools, or basic software that lacks automation, analytics, and centralized management.`,
    disadvantages: `• Manual processing increases effort and errors\n• Limited reporting and monitoring capabilities\n• Poor scalability as data or users grow\n• Lack of automation and real-time insights\n• Difficult to maintain and extend`,
    proposed_system: `The proposed ${t} provides a centralized and automated solution for ${d} users. It manages data efficiently, supports key workflows, and generates useful outputs through an intuitive interface.`,
    objectives: `• To study the requirements related to ${lower}\n• To design a user-friendly and modular system\n• To implement core features using suitable technologies\n• To test the system for reliability and usability\n• To provide a practical final-year project solution`,
    implementation_methodology: `The project follows requirement analysis, system design, database/UI design, module implementation, integration, testing, and documentation. Each module is validated with sample data and use cases.`,
    system_architecture: `The system uses a modular architecture with presentation layer, application/business logic layer, and database/storage layer. Inputs are validated, processed by core modules, and presented as reports or dashboards.`,
    modules: `• User Authentication and Role Management\n• Data Entry and Management Module\n• Core Processing / Analysis Module\n• Reports and Dashboard Module\n• Admin Configuration and Backup Module`,
    module_description: `User Authentication and Role Management: Handles secure login and role-based access.\nData Entry and Management Module: Captures and manages project-related records.\nCore Processing / Analysis Module: Performs the main logic for ${lower}.\nReports and Dashboard Module: Displays results, summaries, and insights.\nAdmin Configuration and Backup Module: Supports settings, maintenance, and data management.`,
    technologies_detail: `• Frontend: HTML, CSS, JavaScript / React\n• Backend: Python Flask / Node.js\n• Database: MySQL / SQLite\n• Tools: VS Code, Git, Browser`,
    software_requirements: `• Windows 10/11 or Ubuntu\n• Python 3.10+ / Node.js 18+\n• MySQL 8.0 / SQLite\n• VS Code and modern browser`,
    hardware_requirements: `• Intel i3/i5 processor or equivalent\n• 8 GB RAM minimum\n• 20 GB free disk space\n• 1366x768 display or higher`,
    advantages: `• Reduces manual effort and improves efficiency\n• Provides organized data management\n• Easy to use and demonstrate\n• Modular and extendable design\n• Suitable for academic and real-world adaptation`,
    applications: `• Academic final-year project submission\n• Department/institutional workflow support\n• Small organization or lab management\n• Training and demonstration purposes\n• Foundation for advanced research or product development`,
    future_scope: `• Add mobile app support\n• Integrate advanced analytics/AI features\n• Add role-based cloud deployment\n• Improve security and audit logging\n• Integrate external APIs and real-time notifications`,
    conclusion: `The ${t} project provides a practical and efficient ${d} solution for the identified problem. By using a structured design and suitable technologies, the system improves usability, reliability, and management efficiency. It can be further extended with advanced features and real-world deployment.`,
  };
}

async function nextCode(conn, deptId, prefix) {
  const [rows] = await conn.query(
    `SELECT project_code FROM projects WHERE department_id=? AND project_code LIKE ? ORDER BY CAST(SUBSTRING_INDEX(project_code,'_',-1) AS UNSIGNED) DESC LIMIT 1`,
    [deptId, `AS_${prefix}_%`]
  );
  let next = 1;
  if (rows.length) {
    const m = String(rows[0].project_code).match(/(\d+)$/);
    if (m) next = Number(m[1]) + 1;
  }
  return { next, prefix: `AS_${prefix}_` };
}

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });
  const report = { startedAt: new Date().toISOString(), created: [], skipped: [] };
  try {
    await conn.beginTransaction();
    for (const group of DOMAINS) {
      const [deptRows] = await conn.query('SELECT id,name FROM departments WHERE id=? AND category_id=?', [group.deptId, CAT_ID]);
      if (!deptRows.length) { report.skipped.push({ deptId: group.deptId, reason: 'department not found' }); continue; }
      const [domainRows] = await conn.query('SELECT id,name FROM domains WHERE department_id=? ORDER BY id LIMIT 1', [group.deptId]);
      const domainId = domainRows.length ? domainRows[0].id : null;
      let { next } = await nextCode(conn, group.deptId, group.code);
      for (let i = 0; i < group.titles.length; i++) {
        const title = group.titles[i];
        const [exists] = await conn.query('SELECT id FROM projects WHERE category_id=? AND department_id=? AND LOWER(title)=LOWER(?) LIMIT 1', [CAT_ID, group.deptId, title]);
        if (exists.length) { report.skipped.push({ title, deptId: group.deptId, reason: 'title exists' }); continue; }
        const code = `AS_${group.code}_${String(next).padStart(2, '0')}`;
        next += 1;
        const c = makeContent(title, group.name);
        const slug = slugify(`${title}-${code}`);
        const price = moneyBase(i);
        const row = {
          project_code: code, title, slug, category_id: CAT_ID, department_id: group.deptId, domain_id: domainId,
          short_description: c.short_description, description: c.description, technology: 'Python, React, MySQL', image_url: '/images/projects/project-pending.svg',
          price, duration: '3 - 6 months', project_level: 'Final Year', featured: 0, status: 1,
          abstract: c.abstract, introduction: c.introduction, problem_statement: c.problem_statement, existing_system: c.existing_system, proposed_system: c.proposed_system, system_architecture: c.system_architecture,
          objectives: c.objectives, features: `• Core functionality for ${title}\n• User-friendly interface\n• Reports and analytics`, modules: c.modules, module_description: c.module_description,
          technologies_detail: c.technologies_detail, software_requirements: c.software_requirements, hardware_requirements: c.hardware_requirements, advantages: c.advantages, disadvantages: c.disadvantages, applications: c.applications, future_scope: c.future_scope, conclusion: c.conclusion,
          demo_video_url: null, video_url: null, video_file: null, base_paper_url: null, base_paper_file: null,
          base_paper_title: null, base_paper_authors: null, base_paper_journal: null, base_paper_year: null, base_paper_doi: null, base_paper_summary: null, base_paper_contribution: null,
          base_paper_publisher: null, base_paper_publication: null, base_paper_keywords: null, base_paper_publication_type: null, base_paper_citation: null, base_paper_pdf_url: null, base_paper_verified: 0, base_paper_source: null, base_paper_abstract: null,
          implementation_methodology: c.implementation_methodology, difficulty_level: 'Intermediate', project_type: 'Software', ieee_reference: null, reference_year: null, reference_link: null, reference_status: 'unverified', reference_doi: null, discount_percent: 0
        };
        const cols = Object.keys(row);
        await conn.query(`INSERT INTO projects (${cols.join(',')}) VALUES (${cols.map(()=>'?').join(',')})`, cols.map(k=>row[k]));
        report.created.push({ code, title, deptId: group.deptId, domain: group.name });
      }
    }
    await conn.commit();
    report.finishedAt = new Date().toISOString();
    fs.mkdirSync(path.dirname(REPORT), { recursive: true });
    fs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
    console.log('Created', report.created.length, 'Skipped', report.skipped.length);
    console.log('Report', REPORT);
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    await conn.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
