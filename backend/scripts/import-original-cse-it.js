// Safe import for original CSE / IT project titles provided by the user.
// - Archives current AI-generated active CSE/IT projects (no deletion)
// - Reuses existing DB records when normalized title matches
// - Creates missing projects
// - Assigns IEEE_CSE_01..N sequentially to the final active CSE/IT catalogue
// - Preserves purchase/order/image history by never deleting rows
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const REPORT = path.join(__dirname, '..', 'reports', 'import-original-cse-it-report.json');

const ORIGINAL_TITLES = [
  'A Decentralized Voting system using Blockchain',
  'UPI Fraud Detection Using Machine Learning',
  'Alzheimer’s & Depression Prediction Using EEG Signals',
  'BloodEye: Blood Group Detection with Eye Images',
  'DeepFlix: AI Powered OTT Content Recommendation System',
  'FingerDiab: Fingerprint-Based Diabetes Prediction System',
  'LegalAI: AI Based Legal Assistant with RAG & LangChain',
  'Student Certificate Validation using Blockchain',
  'Intelligent Traffic Management System with Ambulance Detection and Vehicle Count',
  'Realtime Intrusion Detection system using Machine Learning',
  'AI-powered Medical Assistant Chatbot with Disease Prediction and Overdose Detection',
  'Third Eye: AI based Forensic Sketch drawing and Recognition system',
  'DeepFake Face Detection using Machine Learning',
  'Realtime Flight Accident Prediction using Machine Learning',
  'Online Voting Using Face Recognition and Blockchain',
  'Blockchain based UPI Payment System',
  'PregnancyAI: Predictive System for Fetal Health and Pregnancy Risks Using ML with Chatbot Support',
  'AI-based Learning Assistant Using Machine Learning',
  'Disaster Management with Sentiment and Earthquake/Tsunami Prediction System',
  'Prediction of the Electronic Gadget Addiction of Students Using Machine Learning',
  'Blockchain based Blood Bank Management System',
  'Realtime UPI Fraud Detection Using Machine Learning',
  'FutureCrop: AI-Powered Price Prediction for Agri and Vegetable Markets',
  'Smart Career Advisor: A Machine Learning based Recommendation System',
  'Flood and Landslide Prediction using Machine Learning',
  'Blood Group Detection using Image Processing and Fingerprint',
  'Alzheimer’s Disease Detection using Machine Learning',
  'Question Paper Leakage Prevention Using Blockchain',
  'Food Recognition and Calorie Estimation using Machine Learning',
  'AgriBot – An Intelligent Chatbot For Farmers With Crop And Disease Prediction',
  'Student Engagement Prediction in online Classes using Image Processing',
  'Cyberbullying Prediction Using Machine Learning',
  'Secure Cyber Fraud App Detection Using Machine Learning',
  'Diabetic Retinopathy Prediction Using Machine Learning',
  'Oral Cancer Detection using Deep Learning',
  'Secure Banking Transactions Using Blockchain Technology',
  'AI-based Multi Disease Detection using Machine Learning',
  'Audio DeepFake Detection Using Machine Learning',
  'AI Car with Real-time detection of Damaged Road and Lane Detection',
  'Blood Cancer Detection using Deep Learning',
  'A Blockchain-Based Credible and Secure Education Data Management',
  'Innovative Flood and Landslide Prediction using Machine Learning',
  'Heart Attack Risk Prediction using Retinal Eye Images',
  'Realtime Face Speech Emotion Recognition in Worker Stress Analysis',
  'Mental Health Detection Machine Learning',
  'Vitamin Deficiency Detection using Image Processing',
  'Intelligent Traffic System for Urban Conditions using Real-time Vehicle Tracking',
  'Medicine Overdose Prediction Using Machine Learning',
  'Election Results Prediction Using Machine Learning and Twitter',
  'Patient Electronic Health Records using Blockchain Security Framework',
  'Respiratory Disease Classification Using Lung Sounds with CNN-LSTM',
  'Breast Cancer Detection using Deep Learning Ultrasound Images',
  'Secure Organ Donation using Blockchain Technology',
  'Student Teacher Performance Prediction Using Machine Learning',
  'Predicting Poverty Level from Satellite Imagery',
  'Subjective Answer Evaluation using Machine Learning',
  'PHISHSIM: Phishing Website Detection With a Feature-Free Tool',
  'Train Delay Prediction using ML',
  'Secure Supply Chain Management using Blockchain',
  'Human Authentication using Walking Style',
  'Food Recognition and Calorie Measurement using Artificial Intelligence',
  'Parkinson’s Disease Detection Using Spiral Images (Hand Drawings)',
  'WildTrackAI – Applies Computer Vision to Animal Footprint Classification',
  'Secure Land Registry System using Blockchain',
  'Medicinal Plant Classification using Machine Learning',
  'Drug Recommendation System based on Sentiment Analysis of Drug Reviews using ML',
  'Stress Detection In IT Professionals by Image Processing and Artificial Intelligence',
  'Employee Attrition Prediction Using RNN',
  'Diabetic Retinopathy Detection Using Machine Learning',
  'Employee Layoff Prediction using Recurrent Neural Network',
  'Fake Job Post Detection using Machine Learning',
  'Car Price Prediction using Machine Learning',
  'Potato Disease Detection using Machine Learning',
  'Vehicle Speed Detection Using Deep Learning Approach',
  'Credit card Fraud Detection using Machine learning',
  'Stress Detection In IT Professional by Image Processing and Machine Learning',
  'Chronic Kidney Disease prediction using Machine Learning',
  'Traffic Sign Detection Under Challenging Weather Conditions',
  'Brain Tumor Classifications using Deep learning',
  'COVID-19 Detection from Chest X-Ray Images',
  'Crime Type and Occurrence Prediction Using Machine Learning Algorithm',
  'Cyberbullying Detection on Social Networks Using Machine Learning',
  'Road Accident Prediction Using Data Mining Techniques',
  'Election Prediction Based on Social Media Data',
  'Disaster Information Detection from Twitter',
  'Fake News Detection Using Word Embeddings',
  'Fake Review Detection Using Multidimensional Representations',
  'Face Anti-Spoofing Using Multimodal Data',
  'Fake Profile Detection for Matrimonial Sites',
  'Heart Disease Prediction System using CNN',
  'Personalized Recommendation Using Machine Learning',
  'Lung Nodule Segmentation Using Multi-Crop CNN',
  'Chest X-Ray Tuberculosis Detection Using Deep Learning',
  'Cyclone Prediction and Rainfall Prediction using Machine Learning',
  'Intrusion Detection System Using Machine Learning',
  'Fraud App Detection Using Machine Learning',
  'Lung Cancer Detection using Machine Learning',
  'EHRChain: Blockchain-Based Electronic Health Records',
  'House Price Prediction using Machine Learning',
  'Blockchain-Based Supply Chain Management for Indian Agriculture',
  'Drowsiness Detection Based on Eye State Analysis',
  'Face Anti-Spoofing Using Deep Reinforcement Learning',
  'Agricultural Crop Recommendation Based on Productivity and Season'
];

function normalizeTitle(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[\u2019\u2018`']/g, "'")
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200);
}

function inferDomain(title) {
  const t = title.toLowerCase();
  if (t.includes('blockchain')) return 'Blockchain';
  if (t.includes('deepfake') || t.includes('face anti-spoofing')) return 'Deep Learning';
  if (t.includes('chatbot') || t.includes('nlp') || t.includes('sentiment') || t.includes('twitter') || t.includes('review') || t.includes('word embeddings') || t.includes('legalai')) return 'NLP';
  if (t.includes('image') || t.includes('retinal') || t.includes('x-ray') || t.includes('ultrasound') || t.includes('footprint') || t.includes('sketch') || t.includes('sign detection') || t.includes('lane detection') || t.includes('object') || t.includes('drowsiness') || t.includes('emotion recognition')) return 'Computer Vision';
  if (t.includes('iot') || t.includes('sensor')) return 'IoT';
  if (t.includes('cloud')) return 'Cloud Computing';
  if (t.includes('security') || t.includes('intrusion') || t.includes('phish') || t.includes('fraud app') || t.includes('cyber')) return 'Cyber Security';
  if (t.includes('cnn') || t.includes('lstm') || t.includes('deep learning') || t.includes('rnn')) return 'Deep Learning';
  return 'Machine Learning';
}

function inferTechnology(title, domain) {
  const t = title.toLowerCase();
  if (domain === 'Blockchain') return 'Solidity, Ethereum, Smart Contracts, Web3.js, React, Node.js';
  if (domain === 'NLP') return 'Python, NLP, Transformers, Flask, React';
  if (domain === 'Computer Vision') return 'Python, OpenCV, CNN, TensorFlow, Flask';
  if (domain === 'Deep Learning') return 'Python, TensorFlow, Keras, CNN/LSTM, Flask';
  if (domain === 'Cyber Security') return 'Python, Machine Learning, Flask, Security Analytics';
  if (t.includes('iot')) return 'IoT Sensors, Python, Arduino/ESP32, Cloud Dashboard';
  return 'Python, Machine Learning, Flask, React, MySQL';
}

function makeDescription(title, domain) {
  return `${title} is a CSE / IT final-year project in the ${domain} domain. It is designed with practical implementation, clear modules, documentation, and demonstration support for academic submission.`;
}

async function ensureDomain(connection, departmentId, domainName) {
  const slug = slugify(domainName);
  const [[existing]] = await connection.query(
    'SELECT id FROM domains WHERE department_id = ? AND (slug = ? OR name = ?)',
    [departmentId, slug, domainName],
  );
  if (existing) return existing.id;
  const [res] = await connection.query(
    'INSERT INTO domains (department_id, name, slug, sort_order) VALUES (?, ?, ?, 999)',
    [departmentId, domainName, slug],
  );
  return res.insertId;
}

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });

  const report = { migratedAt: new Date().toISOString(), archivedAiGenerated: [], reused: [], created: [], finalCodes: [] };
  try {
    await connection.beginTransaction();

    const [[dept]] = await connection.query("SELECT id, category_id FROM departments WHERE id = 1");
    if (!dept) throw new Error('CSE / IT department (id=1) not found');

    const [allCse] = await connection.query('SELECT * FROM projects WHERE department_id = 1 ORDER BY id ASC');
    const byNorm = new Map();
    for (const row of allCse) byNorm.set(normalizeTitle(row.title), row);

    // Archive currently active AI-generated IEEE CSE 2026 projects to free the catalogue for original titles.
    const [activeAi] = await connection.query(
      "SELECT id, project_code, title FROM projects WHERE department_id = 1 AND status = 1 AND project_code LIKE 'IEEE_CSE_%' ORDER BY id ASC"
    );
    for (const row of activeAi) {
      await connection.query(
        'UPDATE projects SET status = 0, archived_at = COALESCE(archived_at, NOW()), project_code = NULL WHERE id = ?',
        [row.id]
      );
      report.archivedAiGenerated.push({ id: row.id, oldCode: row.project_code, title: row.title });
    }

    // Build deduped original title list in given order.
    const seen = new Set();
    const titles = [];
    for (const title of ORIGINAL_TITLES) {
      const n = normalizeTitle(title);
      if (!n || seen.has(n)) continue;
      seen.add(n);
      titles.push(title);
    }

    // Reuse or create rows for original titles.
    const finalRows = [];
    for (const title of titles) {
      const norm = normalizeTitle(title);
      const existing = byNorm.get(norm);
      const domainName = inferDomain(title);
      const domainId = await ensureDomain(connection, dept.id, domainName);
      const technology = inferTechnology(title, domainName);
      const shortDescription = makeDescription(title, domainName);

      if (existing) {
        await connection.query(
          `UPDATE projects SET title=?, slug=?, category_id=?, department_id=?, domain_id=?, short_description=?, description=COALESCE(NULLIF(description,''), ?),
           technology=COALESCE(NULLIF(technology,''), ?), status=1, archived_at=NULL, project_code=NULL
           WHERE id=?`,
          [title, slugify(title), dept.category_id, dept.id, domainId, shortDescription, shortDescription, technology, existing.id]
        );
        finalRows.push({ id: existing.id, title });
        report.reused.push({ id: existing.id, title });
      } else {
        const [res] = await connection.query(
          `INSERT INTO projects (title, slug, category_id, department_id, domain_id, short_description, description, technology, image_url, price, duration, project_level, featured, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, '/images/projects/project-pending.svg', 4999, '3 - 6 months', 'Final Year', 0, 1)`,
          [title, slugify(title), dept.category_id, dept.id, domainId, shortDescription, shortDescription, technology]
        );
        finalRows.push({ id: res.insertId, title });
        report.created.push({ id: res.insertId, title });
      }
    }

    // Assign IEEE_CSE codes in order. Clear any remaining active CSE/IT codes first to avoid collisions.
    await connection.query(
      "UPDATE projects SET project_code = NULL WHERE department_id = 1 AND status = 1 AND (project_code IS NULL OR project_code LIKE 'IEEE_CSE_%')"
    );

    for (let i = 0; i < finalRows.length; i++) {
      const code = `IEEE_CSE_${String(i + 1).padStart(2, '0')}`;
      await connection.query('UPDATE projects SET project_code = ? WHERE id = ?', [code, finalRows[i].id]);
      report.finalCodes.push({ code, id: finalRows[i].id, title: finalRows[i].title });
    }

    await connection.query(
      `INSERT INTO project_code_counters (prefix, next_value) VALUES ('IEEE_CSE', ?)
       ON DUPLICATE KEY UPDATE next_value = GREATEST(next_value, VALUES(next_value))`,
      [finalRows.length + 1]
    );

    await connection.commit();
    fs.mkdirSync(path.dirname(REPORT), { recursive: true });
    fs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
    console.log(`Imported ${finalRows.length} original CSE/IT projects.`);
    console.log(`Archived AI-generated: ${report.archivedAiGenerated.length}, reused: ${report.reused.length}, created: ${report.created.length}`);
    console.log(`Report: ${REPORT}`);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('Import failed:', error.message);
  process.exit(1);
});
