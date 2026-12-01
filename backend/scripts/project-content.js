const { getBlueprints } = require('../lib/project-catalog');
const CONTEXTS = [
  'Smart Campus', 'Rural Healthcare', 'Urban Traffic', 'Precision Agriculture', 'Retail Store',
  'Small Manufacturing Unit', 'Public Transport', 'Renewable Energy Plant', 'Water Quality Monitoring',
  'Hospital OPD', 'Community Library', 'Warehouse Logistics', 'Smart Home', 'Disaster Management',
  'Food Supply Chain', 'Financial Services', 'Online Learning', 'Environmental Monitoring',
  'Pedestrian Safety', 'Customer Support', 'Inventory Control', 'Telemedicine', 'Sports Performance',
  'Waste Management', 'Power Distribution', 'Social Media Analysis', 'Clinical Decision Support',
  'Building Safety', 'Agricultural Supply Chain', 'Emergency Response',
  ' Municipal Services', 'Campus Transport', 'Local Governance',
];
const APPROACH_GROUPS = [
  {
    test: /security|forensic|crypt|cyber|blockchain|threat|vlsi/i,
    list: ['Anomaly Detection', 'Blockchain Ledger', 'Cryptographic Hashing', 'Threat Intelligence'],
  },
  {
    test: /vision|image|recognition|segmentation|processing|computer vision/i,
    list: ['Computer Vision', 'Convolutional Neural Networks', 'Image Segmentation', 'Feature Extraction'],
  },
  {
    test: /machine learning|deep learning|artificial intelligence|nlp|data science|analytics|forecast|prediction|statistical|optimization|numerical|mathematics/i,
    list: ['Machine Learning', 'Deep Learning', 'Predictive Analytics', 'Data Visualization'],
  },
  {
    test: /iot|sensor|embedded|wearable|monitoring|signal|wireless|power|energy|battery|automation|robotics|cnc|mechanical|physics/i,
    list: ['IoT Sensors', 'Wireless Sensor Networks', 'Edge Computing', 'Real-time Telemetry'],
  },
  {
    test: /web|mobile|database|management|software|e-commerce|accounting|library|hospital|appointment|commerce/i,
    list: ['React and Node.js', 'Role-Based Access Control', 'Cloud Deployment', 'Progressive Web App'],
  },
  {
    test: /bio|medical|health|clinical|chemistry|biotechnology|pharma/i,
    list: ['Clinical Decision Support', 'Medical Data Analytics', 'Laboratory Automation', 'Wearables Integration'],
  },
];

const TECH_BY_APPROACH = {
  'Machine Learning': 'Python, Scikit-learn, Pandas, Flask',
  'Deep Learning': 'Python, TensorFlow, Keras, OpenCV',
  'Predictive Analytics': 'Python, Pandas, Scikit-learn, Power BI',
  'Data Visualization': 'Python, Plotly, React, Flask',
  'Computer Vision': 'OpenCV, Python, Flask',
  'Convolutional Neural Networks': 'Python, TensorFlow, Keras, OpenCV',
  'Image Segmentation': 'Python, U-Net, OpenCV, NumPy',
  'Feature Extraction': 'OpenCV, Scikit-learn, Python',
  'IoT Sensors': 'ESP32, MQTT, Node-RED, React',
  'Wireless Sensor Networks': 'Arduino, LoRa, Thingspeak, Python',
  'Edge Computing': 'Raspberry Pi, Python, MQTT, SQLite',
  'Real-time Telemetry': 'Node.js, WebSocket, InfluxDB, React',
  'React and Node.js': 'React, Node.js, Express, MySQL',
  'Role-Based Access Control': 'React, Node.js, JWT, MySQL',
  'Cloud Deployment': 'React, Node.js, AWS, MySQL',
  'Progressive Web App': 'React, PWA, IndexedDB, Node.js',
  'Anomaly Detection': 'Python, Scikit-learn, Elasticsearch, Flask',
  'Blockchain Ledger': 'Solidity, Ethereum, Web3.js, React',
  'Cryptographic Hashing': 'Python, SHA-256, Flask, SQLite',
  'Threat Intelligence': 'Python, MITRE ATT&CK, Elasticsearch, Flask',
  'Clinical Decision Support': 'Python, Flask, MySQL, Chart.js',
  'Medical Data Analytics': 'Python, Pandas, Power BI, MySQL',
  'Laboratory Automation': 'Python, Arduino, Flask, SQLite',
  'Wearables Integration': 'Python, Bluetooth, Flask, React',
  'Simulation and Modelling': 'Python, SimPy, Matplotlib, Pandas',
  'Sensor Fusion': 'Python, Kalman Filter, Arduino, React',
  'Signal Processing': 'Python, SciPy, NumPy, Matplotlib',
  'Statistical Modelling': 'Python, Statsmodels, Pandas, Seaborn',
  'Process Automation': 'Python, Selenium, Node.js, MySQL',
  'Cloud Integration': 'AWS, Docker, Node.js, React',
  'Data Analytics': 'Python, Pandas, React, MySQL',
};

const HARDWARE_DOMAINS = /iot|sensor|embedded|wearable|monitoring|signal|wireless|power|energy|battery|automation|robotics|cnc|mechanical|vlsi|biomedical|medical device|hardware/i;

function approachesFor(domain) {
  const group = APPROACH_GROUPS.find((item) => item.test.test(domain));
  return group ? group.list : ['Data Analytics', 'Process Automation', 'Machine Learning', 'Cloud Integration'];
}

function systemTypeFor(domain) {
  const value = domain.toLowerCase();
  if (/security|forensic|threat|crypt/.test(value)) return 'Threat Detection System';
  if (/blockchain/.test(value)) return 'Certificate Verification Ledger';
  if (/vision|image|recognition|segmentation/.test(value)) return 'Visual Analysis System';
  if (/prediction|forecast|statistical|optimization|numerical/.test(value)) return 'Prediction Engine';
  if (/analytics|data science|data|mathematics/.test(value)) return 'Analytics Dashboard';
  if (/monitoring|health monitoring|environment/.test(value)) return 'Monitoring Dashboard';
  if (/management|hospital|library|appointment|commerce|accounting/.test(value)) return 'Management Portal';
  if (/development|software|app/.test(value)) return 'Web Application';
  if (/machine learning|artificial intelligence|deep learning|nlp/.test(value)) return 'Intelligent Decision Engine';
  if (/robot|automation|cnc|mechanical/.test(value)) return 'Automation Control System';
  if (/iot|sensor|embedded|wireless|vlsi|signal/.test(value)) return 'Smart Monitoring System';
  if (/health|medical|clinical|bio/.test(value)) return 'Decision Support System';
  return 'Decision Support System';
}

const bullets = (items) => items.map((item) => `• ${item}`).join('\n');

function hardwareFor(domain, departmentName = '', technology = '') {
  const hardwareContext = `${domain} ${departmentName} ${technology}`.toLowerCase();
  const isHardware = HARDWARE_DOMAINS.test(domain)
    || /\b(esp32|esp8266|arduino|stm32|raspberry pi|sensor|sensor node|relay|motor|servo|gsm|gps|lora|zigbee|rtc|oled|lcd|accelerometer|load cell|peltier|solar panel|battery|plc|scada|vfd|oscilloscope|microcontroller|rfid|camera)\b/.test(hardwareContext)
    || /mechanical|electrical|electronics|civil|biomedical|health monitoring|medical technology/i.test(departmentName || '');

  if (!isHardware) {
    return bullets(['Standard desktop or laptop with 8 GB RAM', 'Windows 10 / Linux / macOS', 'No additional project-specific hardware required']);
  }

  if (/mechanical/i.test(departmentName || '')) {
    return bullets([
      'ESP32 / Arduino / PLC controller with motor and sensor interface modules',
      'Vibration, temperature, pressure or proximity sensors as required by the project',
      'Actuators such as servo, hydraulic valve, conveyor motor or cooling fan',
      'Machine or test rig access for controlled experimentation and validation',
      'Standard desktop or laptop for CAD, simulation and dashboard reporting',
    ]);
  }

  if (/civil/i.test(departmentName || '')) {
    return bullets([
      'ESP32 / Arduino data logger with environmental or structural sensors',
      'Strain gauge, accelerometer, load cell, rain or water-quality sensor as applicable',
      'Field survey tools, safety helmet and basic site-protection equipment',
      'Standard desktop or laptop for structural analysis and reporting',
    ]);
  }

  return bullets([
    'ESP32 / Arduino / Raspberry Pi / STM32 development board as appropriate',
    'Domain-appropriate sensors, interface modules and regulated power supply',
    'USB cable, prototyping accessories and basic testing instruments',
    'Standard desktop or laptop for configuration, dashboard and reporting',
  ]);
}

function contentFor({ title, domainName, departmentName, technology, context, approach }) {
  const techList = String(technology || '').split(',').map((item) => item.trim()).filter(Boolean);
  const system = systemTypeFor(domainName);
  const dataInput = /vision|image/.test(domainName.toLowerCase()) ? 'image datasets'
    : /sensor|iot|monitoring/.test(domainName.toLowerCase()) ? 'live sensor readings'
      : 'historical and real-time records';

  return {
    short_description: `${title} applies ${approach.toLowerCase()} to ${context.toLowerCase()} using ${dataInput}, helping ${departmentName} students demonstrate a practical, report-ready IEEE project.`,
    description: `${title} is a final year IEEE project built for the ${departmentName} stream. The system focuses on ${context.toLowerCase()} and uses ${approach.toLowerCase()} to convert ${dataInput} into useful decisions. It includes a clean user interface, role-based access, a reporting module and a well-documented workflow so that the project can be demonstrated and submitted confidently.`,
    abstract: `This project presents ${title}, a practical solution for ${context.toLowerCase()} in the ${domainName} domain. Existing processes depend on manual recording and delayed analysis, which makes decisions slow and error-prone. The proposed system collects ${dataInput}, processes them with ${approach.toLowerCase()} and presents clear results through an easy-to-use dashboard.\n\nThe application is designed for final year engineering and arts & science students as an IEEE-style project. It combines a reliable backend, meaningful analytics and a simple interface with complete documentation. The result is a working prototype that can be extended for real deployments while remaining affordable for academic use.`,
    problem_statement: `In many ${context.toLowerCase()} environments, information is still collected manually and reviewed after a delay. This leads to duplicated entries, missing records and slow response times. Students and small institutions also struggle to find projects that include both a working demo and complete IEEE-format documentation.\n\nThere is a need for an affordable system that automates data capture, applies ${approach.toLowerCase()} for useful insight and generates reports without expensive infrastructure.`,
    existing_system: `The existing approach uses spreadsheets, paper registers or disconnected tools. Data is entered by different people, validation is minimal and reports are prepared manually at the end of the cycle. Errors are discovered late, and there is no single dashboard that shows current status.\n\nSuch systems also lack audit trails, role-based access and consistent backup, which makes them unsuitable for a quality final year demonstration.`,
    proposed_system: `The proposed ${system.toLowerCase()} collects ${dataInput} through a simple input module, validates and preprocesses them, and applies ${approach.toLowerCase()} to generate outcomes. Results are stored in a structured database and displayed through a responsive dashboard with filters, charts and exportable reports.\n\nThe system includes separate views for administrators and end users, an alert or recommendation module where relevant, and a report generator suitable for IEEE project review.`,
    system_architecture: `Architecture workflow:\n\n1. User or sensor input is captured through the front-end interface.\n2. The data validation layer checks format, duplicates and access permissions.\n3. The ${domainName} processing module applies ${approach.toLowerCase()}.\n4. Results are stored in the database with timestamps and audit information.\n5. The dashboard presents charts, tables and alerts to the authorised user.\n6. Reports and project documentation are exported for submission.`,
    objectives: bullets([
      `Design a reliable ${system.toLowerCase()} for ${context.toLowerCase()}`,
      `Apply ${approach.toLowerCase()} to improve accuracy and reduce manual work`,
      'Provide role-based access and a clean responsive interface',
      'Generate error-free reports and visual summaries',
      'Deliver complete IEEE-format documentation and a working demo',
    ]),
    features: bullets([
      'Simple and responsive user interface',
      'Secure login with role-based access control',
      `Automated processing using ${approach.toLowerCase()}`,
      'Real-time status dashboard and visual analytics',
      'Search, filter and export facilities',
      'Audit trail with timestamped records',
    ]),
    modules: bullets([
      'User Registration and Authentication Module',
      'Data Input / Collection Module',
      `${domainName} Processing Module`,
      `${approach} Analysis Module`,
      'Dashboard and Report Generation Module',
      'Admin Management and Backup Module',
    ]),
    technologies_detail: bullets((techList.length ? techList : ['Python', 'MySQL', 'React']).map((tech) => `${tech}: used for building, processing and presenting the ${domainName.toLowerCase()} workflow`)),
    software_requirements: bullets([
      'Operating System: Windows 10/11, Linux or macOS',
      `Runtime and libraries: ${technology || 'Python and Node.js'}`,
      'Database: MySQL / MariaDB via XAMPP or phpMyAdmin',
      'Editor: VS Code or any modern IDE',
      'Browser: Chrome, Edge or Firefox',
    ]),
    hardware_requirements: hardwareFor(domainName, departmentName, technology),
    advantages: bullets([
      'Reduces manual effort and record duplication',
      'Improves decision speed through visual analytics',
      'Affordable and suitable for college project budgets',
      'Easy to demonstrate, document and extend',
      'Scalable for larger real-world deployments',
    ]),
    applications: bullets([
      context,
      `${departmentName} final year project demonstrations`,
      'Small-scale institutional pilot studies',
      'Training and workshops on applied project development',
    ]),
    future_scope: bullets([
      'Add mobile application and push notifications',
      'Integrate advanced models with larger datasets',
      'Enable multi-location and multi-user deployment',
      'Add cloud hosting with automated backup',
    ]),
  };
}

function slugify(value) {
  return String(value).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function makeDomainProjects({ domain, department, category, count, existingTitles }) {
  const group = getBlueprints(department.name, domain.name);
  if (!group) {
    throw new Error(`No curated project blueprint found for ${department.name} / ${domain.name}.`);
  }

  const created = [];
  for (const [title, technology] of group.projects) {
    if (created.length >= count) break;
    if (existingTitles.has(title.toLowerCase())) continue;
    existingTitles.add(title.toLowerCase());

    const content = contentFor({
      title,
      domainName: domain.name,
      departmentName: department.name,
      technology,
      context: group.context,
      approach: group.approach,
    });
    created.push({
      title,
      slug: slugify(title),
      category_id: category.id,
      department_id: department.id,
      domain_id: domain.id,
      technology,
      image_url: null,
      price: category.slug === 'medical' ? 5200 + (created.length * 450) : category.slug === 'arts-science' ? 2800 + (created.length * 250) : 3600 + (created.length * 350),
      duration: '3 - 6 months',
      project_level: 'Final Year',
      featured: 0,
      status: 1,
      ...content,
    });
  }

  if (created.length < count) {
    throw new Error(`Unable to add ${count} curated project(s) for ${department.name} / ${domain.name}; only ${created.length} were available.`);
  }
  return created;
}

module.exports = { contentFor, makeDomainProjects, approachesFor, systemTypeFor, slugify, CONTEXTS };
