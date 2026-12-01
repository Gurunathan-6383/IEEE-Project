// Converts a project title/domain into a focused, unique image prompt.
// Used by the bulk generator and the admin "Generate matching image" action.

const CONCEPT_RULES = [
  { test: /crop|plant|leaf|agricult|irrigation|farm|harvest|soil|greenhouse/i, scene: 'green agricultural field with crop leaves, plant health analysis, irrigation sensors and farming technology' },
  { test: /brain|tumor|mri|ct scan|radiolog|neuro/i, scene: 'brain MRI scan visualization with highlighted tumor region and clinical image analysis' },
  { test: /traffic|vehicle|road|signal|transport|parking|pedestrian/i, scene: 'smart city road junction with vehicles, intelligent traffic signals and road monitoring cameras' },
  { test: /blockchain|ledger|voting|vote|cryptocurrency|smart contract/i, scene: 'secure digital voting and blockchain ledger visualization with connected verification nodes' },
  { test: /cnc|tool wear|tool condition|bearing|vibration|hydraulic|press|conveyor|gear|milling|lathe|machine predictive|surface roughness|stirrer|fixture|industrial automation|robotic arm|material handling|heat recovery|heat exchanger|refrigeration|peltier|cooling system|mechanical/i, scene: 'mechanical machine and industrial automation visualization with gears, tool condition monitoring and vibration analysis' },
  { test: /crack|structural|concrete|pavement|pothole|building|bridge|earthquake|reinforced|facade|helmet|construction|dust|rainwater|groundwater|smart city|street lighting|waste bin|municipal|civil/i, scene: 'civil infrastructure and construction site visualization with structural monitoring and urban planning' },
  { test: /energy meter|power factor|fault detection|transformer|smart grid|motor|battery|ev |electric|electrical|substation|vfd|solar|renewable|power distribution|charge controller|thermal runaway/i, scene: 'electrical power and energy monitoring visualization with meters, panels and grid components' },
  { test: /fpga|vlsi|cmos|verilog|hdl|fir filter|signal processing|speech signal|ecg signal|audio spectrum|rf |antenna|zigbee|gps|wi-fi|image transmission|surveillance camera|edge device|sensor node|microcontroller|embedded/i, scene: 'electronics and communication hardware visualization with circuit boards, signal waveforms and wireless modules' },
  { test: /phishing|intrusion|malware|sandbox|siem|firewall|encryption|deauthentication|vpn|vulnerability|owasp|password|breach|social engineering|aes|rsa|signature|homomorphic|key management|certificate|forensic|disk image|timeline|memory forensics/i, scene: 'cybersecurity operations visualization with threat indicators, encrypted data and forensic evidence' },
  { test: /ecg|eeg|emg|heart disease|diabetes prediction|stroke risk|sepsis|cancer gene|clinical|radiology|triage|medication|prescription|ultrasound|stethoscope|infusion|microplate|incubator|centrifuge|reagent/i, scene: 'clinical healthcare technology visualization with medical diagnostics and patient monitoring' },
  { test: /face|facial|attendance|biometric|fingerprint|iris/i, scene: 'facial recognition camera scanning a person for attendance with a biometric interface concept' },
  { test: /intrusion|threat|malware|firewall|cyber|network security|forensic|phishing|hacking/i, scene: 'cybersecurity network monitoring with threat detection visualization and glowing alert nodes' },
  { test: /doctor|appointment|hospital|patient|telemedicine|clinic|healthcare|medical record/i, scene: 'doctor appointment and healthcare booking concept with medical professionals and a clean digital interface' },
  { test: /chatbot|chat|conversational|nlp|language model|assistant/i, scene: 'AI chatbot conversation interface with message bubbles and conversational intelligence visualization' },
  { test: /energy|power|electric|meter|solar|renewable|battery|grid/i, scene: 'smart energy monitoring with electricity meters, power grid visualization and renewable energy analytics' },
  { test: /water|quality|river|lake|wastewater|aquatic|environment|pollution|air quality/i, scene: 'environmental monitoring with water or air quality sensors and nature data visualization' },
  { test: /wearable|heart|health monitor|vital|glucose|blood pressure|fitness/i, scene: 'wearable health monitoring device showing vital signs and remote patient telemetry' },
  { test: /retina|diabet|eye|ophthalm|vision loss/i, scene: 'retinal eye scan and diabetic retinopathy screening visualization' },
  { test: /image segmentation|disease detection|x-ray|cancer|patholog|skin|medical image/i, scene: 'medical image analysis with highlighted diseased region and diagnostic visualization' },
  { test: /robot|automation|assembly|cnc|industrial|manufactur|conveyor/i, scene: 'robotic automation in a modern manufacturing unit with machine control and assembly line' },
  { test: /drone|uav|aerial|surveillance|camera/i, scene: 'aerial drone view with computer vision analysis and remote sensing' },
  { test: /library|book|education|student|learning|course|exam|academic/i, scene: 'modern education technology with students, digital library resources and learning analytics' },
  { test: /inventory|warehouse|logistics|supply chain|shipment|store|retail|e-commerce|billing/i, scene: 'warehouse logistics and inventory management with shelves, packages and digital stock tracking' },
  { test: /weather|forecast|climate|seismic|disaster|flood|earthquake|fire/i, scene: 'weather and disaster monitoring visualization with atmospheric data and emergency response planning' },
  { test: /speech|voice|audio|sound|music|acoustic/i, scene: 'voice and audio signal processing with microphone waveform visualization' },
  { test: /text|document|resume|pdf|ocr| handwriting/i, scene: 'document analysis and optical character recognition with clean paper and data extraction concept' },
  { test: /sentiment|social media|review|recommendation|customer|marketing/i, scene: 'social media sentiment and customer analytics dashboard with charts and opinion trends' },
  { test: /house|home|smart home|appliance|security system|door|lighting/i, scene: 'smart home automation with connected appliances, lighting and home security devices' },
  { test: /structural|building|bridge|civil|construction|smart city/i, scene: 'civil infrastructure and smart city construction with structural monitoring and urban planning' },
  { test: /thermal|heat|temperature|boiler|engine|mechanical|vibration/i, scene: 'mechanical thermal analysis with heat map, engine components and engineering simulation' },
  { test: /wireless|sensor|iot|embedded|microcontroller|esp32|arduino|raspberry/i, scene: 'IoT hardware with sensors, microcontroller boards and wireless data telemetry' },
  { test: /database|management system|portal|accounting|finance|salary|payroll/i, scene: 'professional management software interface with database records and structured reports' },
  { test: /sales|market|stock|finance|fraud|loan|credit|banking/i, scene: 'financial analytics dashboard with market data, charts and secure banking visualization' },
  { test: /game|sport|fitness|athlete|performance/i, scene: 'sports performance analysis with athlete motion tracking and data visualization' },
  { test: /recipe|food|restaurant|nutrition|diet/i, scene: 'food and nutrition analysis with fresh ingredients and dietary data visualization' },
];

const SCENE_TYPES = [
  { test: /crop|plant|leaf|agricult|irrigation|farm|harvest|soil|greenhouse/i, type: 'agriculture' },
  { test: /brain|tumor|mri|ct scan|radiolog|neuro/i, type: 'mri' },
  { test: /traffic|vehicle|road|signal|transport|parking|pedestrian/i, type: 'traffic' },
  { test: /blockchain|ledger|voting|vote|cryptocurrency|smart contract/i, type: 'blockchain' },
  { test: /cnc|tool wear|tool condition|bearing|vibration|hydraulic|press|conveyor|gear|milling|lathe|machine predictive|surface roughness|stirrer|fixture|industrial automation|robotic arm|material handling|heat recovery|heat exchanger|refrigeration|peltier|cooling system|mechanical/i, type: 'mechanical' },
  { test: /crack|structural|concrete|pavement|pothole|building|bridge|earthquake|reinforced|facade|helmet|construction|dust|rainwater|groundwater|smart city|street lighting|waste bin|municipal|civil/i, type: 'construction' },
  { test: /energy meter|power factor|fault detection|transformer|smart grid|motor|battery|ev |electric|electrical|substation|vfd|solar|renewable|power distribution|charge controller|thermal runaway/i, type: 'energy' },
  { test: /fpga|vlsi|cmos|verilog|hdl|fir filter|signal processing|speech signal|ecg signal|audio spectrum|rf |antenna|zigbee|gps|wi-fi|image transmission|surveillance camera|edge device|sensor node|microcontroller|embedded/i, type: 'iot' },
  { test: /phishing|intrusion|malware|sandbox|siem|firewall|encryption|deauthentication|vpn|vulnerability|owasp|password|breach|social engineering|aes|rsa|signature|homomorphic|key management|certificate|forensic|disk image|timeline|memory forensics/i, type: 'cybersecurity' },
  { test: /ecg|eeg|emg|heart disease|diabetes prediction|stroke risk|sepsis|cancer gene|clinical|radiology|triage|medication|prescription|ultrasound|stethoscope|infusion|microplate|incubator|centrifuge|reagent/i, type: 'healthcare' },
  { test: /face|facial|attendance|biometric|fingerprint|iris/i, type: 'biometric' },
  { test: /intrusion|threat|malware|firewall|cyber|network security|forensic|phishing|hacking/i, type: 'cybersecurity' },
  { test: /doctor|appointment|hospital|patient|telemedicine|clinic|healthcare|medical record/i, type: 'healthcare' },
  { test: /chatbot|chat|conversational|nlp|language model|assistant/i, type: 'chatbot' },
  { test: /energy|power|electric|meter|solar|renewable|battery|grid/i, type: 'energy' },
  { test: /water|quality|river|lake|wastewater|aquatic|environment|pollution|air quality/i, type: 'environment' },
  { test: /wearable|heart|health monitor|vital|glucose|blood pressure|fitness/i, type: 'wearable' },
  { test: /retina|diabet|eye|ophthalm|vision loss/i, type: 'eye' },
  { test: /image segmentation|disease detection|x-ray|cancer|patholog|skin|medical image/i, type: 'medicalImage' },
  { test: /robot|automation|assembly|cnc|industrial|manufactur|conveyor/i, type: 'robotics' },
  { test: /drone|uav|aerial|surveillance/i, type: 'drone' },
  { test: /library|book|education|student|learning|course|exam|academic/i, type: 'education' },
  { test: /inventory|warehouse|logistics|supply chain|shipment|store|retail|e-commerce|billing/i, type: 'logistics' },
  { test: /weather|forecast|climate|seismic|disaster|flood|earthquake|fire/i, type: 'weather' },
  { test: /speech|voice|audio|sound|music|acoustic/i, type: 'audio' },
  { test: /text|document|resume|pdf|ocr|handwriting/i, type: 'document' },
  { test: /sentiment|social media|review|recommendation|customer|marketing/i, type: 'analytics' },
  { test: /house|home|smart home|appliance|security system|door|lighting/i, type: 'smartHome' },
  { test: /structural|building|bridge|civil|construction|smart city/i, type: 'construction' },
  { test: /thermal|heat|temperature|boiler|engine|mechanical|vibration/i, type: 'thermal' },
  { test: /wireless|sensor|iot|embedded|microcontroller|esp32|arduino|raspberry/i, type: 'iot' },
  { test: /database|management system|portal|accounting|finance|salary|payroll/i, type: 'management' },
  { test: /sales|market|stock|finance|fraud|loan|credit|banking/i, type: 'finance' },
  { test: /game|sport|fitness|athlete|performance/i, type: 'sports' },
  { test: /recipe|food|restaurant|nutrition|diet/i, type: 'food' },
];

const DOMAIN_SCENES = [
  { test: /machine learning|deep learning|artificial intelligence|data science|predict|analytic|statistical|optimization|numerical/i, scene: 'machine learning analytics with charts, model visualization and data patterns' },
  { test: /computer vision|image|vision|recognition|segmentation/i, scene: 'computer vision analysis with image recognition and visual feature highlighting' },
  { test: /cyber|network|security|crypt|forensic|ethical/i, scene: 'cybersecurity operations visualization with secure network and threat indicators' },
  { test: /blockchain/i, scene: 'blockchain network with linked encrypted blocks and verification nodes' },
  { test: /iot|sensor|embedded|wireless|signal|vlsi|power|energy|battery|automation|robotic|mechanical|thermal/i, scene: 'embedded systems and sensor hardware with real-time telemetry' },
  { test: /medical|health|clinical|bio|pharma|hospital/i, scene: 'modern medical technology and clinical decision support visualization' },
  { test: /web|mobile|software|database|cloud|management|commerce|app/i, scene: 'professional software interface with responsive dashboard and structured data' },
];

const STYLES = [
  'realistic technology photography, natural lighting, shallow depth of field',
  'clean 3D technology illustration, soft shadows, premium academic presentation',
  'modern analytics dashboard visualization, elegant charts, dark navy background',
  'scientific medical illustration, precise anatomy-inspired detail, clinical lighting',
  'IoT hardware and sensor photography, detailed circuit boards and components',
  'cybersecurity visualization, glowing network lines, secure digital atmosphere',
  'smart city and infrastructure scene, realistic urban environment, clear composition',
  'research-style technical illustration, isometric diagram feel, crisp geometry',
  'warm realistic workplace photography, focused human interaction with technology',
  'minimal software interface concept, soft gradients, polished product design',
];

function hashString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

function clean(value, fallback) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  return text || fallback;
}

function sceneFor(project) {
  const title = clean(project.title, 'Final year engineering project');
  const direct = CONCEPT_RULES.find((rule) => rule.test.test(title));
  if (direct) return direct.scene;

  const context = [project.domain_name, project.department_name, project.category_name, project.technology]
    .filter(Boolean).join(' ');
  const domain = DOMAIN_SCENES.find((rule) => rule.test.test(context));
  return domain ? domain.scene : 'innovative final year project concept with modern technology and a clear analytical workflow';
}

function buildImagePrompt(project) {
  const title = clean(project.title, 'IEEE final year project');
  const domain = clean(project.domain_name, project.department_name || 'engineering');
  const department = clean(project.department_name, project.category_name || 'academic');
  const technology = clean(project.technology, 'modern digital technology');
  const scene = sceneFor(project);
  const idSeed = Number(project.id) || hashString(title);
  const style = STYLES[idSeed % STYLES.length];
  const secondaryStyle = STYLES[(idSeed + 3) % STYLES.length];

  return [
    `Create one high-quality 4:3 cover image for the IEEE final year project titled "${title}".`,
    `Academic stream: ${department}. Project domain: ${domain}.`,
    `Primary visual concept: ${scene}.`,
    `Technology context: ${technology}.`,
    `Visual style: ${style}, with subtle influence from ${secondaryStyle}.`,
    'Composition: one clear central subject, balanced professional framing, suitable for a project card thumbnail.',
    'Strict requirements: no text, no letters, no numbers, no logos, no watermark, no fake screenshots, no collage, no borders.',
  ].join(' ');
}

function sceneTypeFor(project) {
  const title = clean(project.title, '');
  const direct = SCENE_TYPES.find((rule) => rule.test.test(title));
  if (direct) return direct.type;

  const context = [project.domain_name, project.department_name, project.category_name, project.technology]
    .filter(Boolean).join(' ');
  const domainType = SCENE_TYPES.find((rule) => rule.test.test(context));
  if (domainType) return domainType.type;

  if (/machine learning|deep learning|artificial intelligence|data science|predict|analytic/i.test(context)) return 'analytics';
  if (/cyber|network|security/i.test(context)) return 'cybersecurity';
  if (/medical|health|clinical|bio/i.test(context)) return 'healthcare';
  if (/web|mobile|software|cloud|app/i.test(context)) return 'management';
  return 'abstract';
}

function seedFor(project) {
  if (project.id && /^\d+$/.test(String(project.id))) return Number(project.id);
  return hashString(String(project.title || 'project')) % 1000000;
}

module.exports = { buildImagePrompt, seedFor, sceneFor, sceneTypeFor, hashString };
