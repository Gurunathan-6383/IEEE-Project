// Generates one premium, title-matched WebP cover image for every project.
// Uses the Pollinations keyless FLUX image endpoint and updates only projects.image_url.
// Progress is resumable via project-image-map.json.

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');
const pool = require('../db');

const ROOT = path.join(__dirname, '..', '..');
const IMAGE_DIR = path.join(ROOT, 'frontend', 'public', 'images', 'projects');
const MAP_FILE = path.join(__dirname, 'project-image-map.json');
const LOG_FILE = path.join(__dirname, 'premium-images-progress.log');
const FALLBACK_FILE = path.join(ROOT, 'frontend', 'src', 'data', 'fallback.js');

const WIDTH = 1280;
const HEIGHT = 720;
const MODEL = 'flux';
const REQUEST_DELAY_MS = 47000;
const MAX_ATTEMPTS = 8;
const MAX_PASSES = 6;
const PASS_COOLDOWN_MS = 120000;

const STYLE = 'Photorealistic cinematic 3D technology photography, premium research-lab aesthetic, realistic hardware, natural depth and shadows, refined composition, rich detail, professional blue, dark navy, cyan, purple and subtle orange lighting';

const COMPOSITIONS = [
  'wide cinematic environmental shot with the main subject centered',
  'lower three-quarter angle with the focal equipment centered and soft foreground depth',
  'over-the-shoulder view of a person interacting with the system, subject centered',
  'slightly elevated isometric product view with the main equipment centered',
  'macro close-up with shallow depth of field and a clear central focal point',
  'balanced symmetrical composition with the hero object centered',
  'dramatic side-lit perspective with the main subject centered',
  'top-down technical bench view with the central equipment clearly visible',
  'cinematic corridor perspective leading the eye to a centered focal subject',
  'clean studio product composition with a centered hero device and detailed environment',
];

const CONCEPTS = [
  [/crop|agricultur|leaf|plant|farm|irrigation/i, 'agricultural fields and crop leaves being analysed by a handheld imaging device'],
  [/traffic|vehicle|signal|transport|parking/i, 'a live city traffic or transport environment with intelligent monitoring equipment'],
  [/blockchain|certificate|ledger|crypto/i, 'a secure distributed ledger visualized on glass screens with linked records'],
  [/brain tumor|mri|scan|retinopathy|x-ray|medical image|disease detection/i, 'a clinical imaging workstation with realistic medical scans and careful AI analysis overlays'],
  [/student performance|attendance|grade|academic|advisor|teaching assistant|tutor|virtual teaching/i, 'a university learning or analytics environment with academic dashboards and a digital teaching presence'],
  [/campus resource|resource allocation|timetable|scheduling|campus/i, 'a smart campus operations environment with an illuminated campus model and resource allocation displays'],
  [/billing|invoice|payment|gst|receipt| pharmacy |hospital bill/i, 'a modern billing counter with a computer dashboard for receipts, payments and records'],
  [/inventory|supply chain|warehouse|stock/i, 'a modern warehouse or storeroom with barcode scanners and inventory analytics screens'],
  [/biometric|face recognition|fingerprint|attendance marker/i, 'a realistic biometric identity terminal with sensors and verification screens'],
  [/weather|air quality|pollution|environment|climate/i, 'an environmental monitoring station with atmospheric sensors and data screens'],
  [/solar|renewable|power grid|smart grid|energy|battery|electric vehicle|\bev\b|charging/i, 'an electrical energy environment with power equipment, panels or battery systems and monitoring screens'],
  [/robot|automation|drone|manufacturing|cnc|hydraulic|pneumatic|thermal|machin|mechanical/i, 'an industrial engineering workspace with detailed machinery, fabrication equipment and mechanical components'],
  [/circuit|pcb|microcontroller|embedded|sensor|antenna|signal|wireless|vlsi|communication/i, 'an electronics laboratory with circuit boards, microcontrollers, test instruments and antenna hardware'],
  [/building|bridge|construction|structural|concrete|civil|survey/i, 'a civil engineering site or structural testing laboratory with construction materials and measurement equipment'],
  [/network|cyber|security|threat|forensic|firewall|intrusion|malware/i, 'a security operations workspace with network monitoring, threat analysis and secure computing equipment'],
  [/hospital|patient|diagnos|health monitoring|healthcare|clinical|medical|pharma|opd/i, 'a clean clinical or hospital environment with realistic medical equipment and monitoring displays'],
  [/commerce|sales|market|business|billing system|inventory system/i, 'a modern business operations desk with sales or commerce analytics on large monitors'],
  [/mathematics|physics|chemistry|biotechnology|laboratory analysis/i, 'a university science laboratory with precise instruments and research equipment'],
  [/image processing|computer vision|object detection|classification/i, 'a computer vision workstation with camera input and realistic visual analysis on monitors'],
  [/cloud|server|devops|database|web development|mobile app|software|dashboard|management system/i, 'a professional software engineering workspace with multiple monitors showing abstract application interfaces'],
];

const DEPARTMENT_SCENES = [
  [/Cyber Security/i, 'a modern security operations centre with monitors, network diagrams and secure workstations'],
  [/ECE/i, 'an electronics design laboratory with PCBs, oscilloscopes, microcontrollers and communication hardware'],
  [/EEE/i, 'an electrical power laboratory with switchgear, motors, energy meters and renewable energy equipment'],
  [/Mechanical/i, 'an industrial mechanical workshop with CAD screens, metal parts, tooling and manufacturing equipment'],
  [/Civil/i, 'a civil engineering construction and structural testing environment'],
  [/Hospital Management|Healthcare|Health Monitoring|Medical|Biomedical/i, 'a modern hospital, clinical research or healthcare operations environment'],
  [/B\.Sc Computer Science|BCA|Data Science|Mathematics|Physics|Chemistry|Biotechnology|Commerce/i, 'a university arts and science research laboratory with modern computers and scientific equipment'],
  [/CSE \/ IT/i, 'a premium software research laboratory with high-end workstations and large displays'],
];

const DOMAIN_SCENES = [
  [/artificial intelligence|machine learning|deep learning|data science/i, 'AI model visualizations and abstract analytical charts on monitors'],
  [/computer vision|image processing|disease detection/i, 'camera feeds, scan imagery and visual recognition overlays'],
  [/internet of things|\biot\b|embedded|sensor/i, 'connected sensors, gateways and embedded hardware on a workbench'],
  [/cyber|security|network/i, 'network traffic maps and security monitoring panels'],
  [/cloud|web development|mobile app/i, 'cloud infrastructure diagrams and application dashboards'],
  [/blockchain/i, 'secure linked blocks and verification visuals'],
  [/power|energy|renewable|battery/i, 'power system instruments, energy flow visuals and electrical equipment'],
  [/construction|structural|survey/i, 'construction plans, concrete samples and surveying instruments'],
];

function slugify(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72)
    .replace(/-+$/g, '');
}

function oneLine(value, max = 260) {
  const cleaned = String(value || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (cleaned.length <= max) return cleaned;
  return `${cleaned.slice(0, max).replace(/\s+\S*$/, '')}...`;
}

function firstMatch(list, text) {
  const hit = list.find(([pattern]) => pattern.test(text));
  return hit ? hit[1] : '';
}

function visualConcept(project) {
  const subject = [project.title, project.short_description, project.domain_name, project.abstract].join(' ');
  const matched = [
    firstMatch(CONCEPTS, subject),
    firstMatch(DOMAIN_SCENES, `${project.domain_name} ${project.title}`),
    firstMatch(DEPARTMENT_SCENES, project.department_name || project.category_name || ''),
  ].filter(Boolean);
  return matched.length ? matched.join(', with ') : 'a detailed modern technology project prototype with realistic equipment';
}

function compositionFor(id) {
  return COMPOSITIONS[Number(id) % COMPOSITIONS.length];
}

function promptFor(project) {
  const concept = visualConcept(project);
  const composition = compositionFor(project.id);
  const title = oneLine(project.title, 160);
  const description = oneLine(project.short_description || project.description || project.abstract, 240);
  const context = [project.department_name, project.domain_name].filter(Boolean).join(' / ');
  return `${STYLE}. 16:9 landscape. ${composition}. Visualize the exact final-year project "${title}" for ${context}: ${concept}. Project focus: ${description}. The central technology, equipment or interface must be clearly visible and centered for a website card crop. Screens may show abstract non-readable interface graphics, charts and status indicators, with no legible words. No text, no letters, no numbers, no logos, no watermark, no flat vector art, no cartoon, no simple abstract shapes, no infographic poster, no generic gradient background.`;
}

function filenameFor(project) {
  return `project-${project.id}-${slugify(project.title) || 'project'}.webp`;
}

function log(message) {
  const line = `${new Date().toISOString()} ${message}`;
  console.log(line);
  fs.appendFileSync(LOG_FILE, `${line}\n`);
}

function loadMap() {
  if (!fs.existsSync(MAP_FILE)) {
    return { provider: 'Pollinations AI', model: MODEL, format: 'webp', width: WIDTH, height: HEIGHT, projects: {} };
  }
  return JSON.parse(fs.readFileSync(MAP_FILE, 'utf8'));
}

function saveMap(map) {
  map.generated = Object.keys(map.projects).length;
  map.updated_at = new Date().toISOString();
  const temp = `${MAP_FILE}.tmp`;
  fs.writeFileSync(temp, `${JSON.stringify(map, null, 2)}\n`);
  fs.renameSync(temp, MAP_FILE);
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function withDatabaseRetry(label, operation) {
  for (let attempt = 1; attempt <= 24; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (attempt === 24) throw error;
      log(`${label} database unavailable (${oneLine(error.message, 120)}). Waiting 15s before retry ${attempt + 1}.`);
      await wait(15000);
    }
  }
  return null;
}

let lastRequestStartedAt = 0;

async function waitForRateLimit() {
  if (!lastRequestStartedAt) return;
  const elapsed = Date.now() - lastRequestStartedAt;
  if (elapsed < REQUEST_DELAY_MS) await wait(REQUEST_DELAY_MS - elapsed);
}

function retryDelayFrom(status, message) {
  const match = String(message).match(/retry after\s+(\d+)\s*s/i);
  const suggested = match ? (Number(match[1]) + 3) * 1000 : REQUEST_DELAY_MS;
  // FREE_LIMIT/rate-limit responses must honour the 45s per-IP window. Other
  // transient errors can retry sooner; waitForRateLimit still enforces the
  // spacing between request start times.
  const limited = status === 402 || status === 429 || /free_limit|rate limit/i.test(message);
  return limited ? Math.max(REQUEST_DELAY_MS, suggested) : Math.max(12000, suggested);
}

async function generateBuffer(prompt, seed, label) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const query = new URLSearchParams({
      model: MODEL,
      width: String(WIDTH),
      height: String(HEIGHT),
      seed: String(seed),
      nologo: 'true',
    });
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${query.toString()}`;
    try {
      await waitForRateLimit();
      lastRequestStartedAt = Date.now();
      const response = await fetch(url, { signal: AbortSignal.timeout(240000) });
      if (!response.ok) {
        const body = await response.text();
        const error = new Error(`HTTP ${response.status}: ${oneLine(body, 240)}`);
        error.status = response.status;
        throw error;
      }
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length < 8000) throw new Error(`Suspiciously small response (${buffer.length} bytes)`);
      const metadata = await sharp(buffer).metadata();
      if (!metadata.width || !metadata.height) throw new Error('Generated file has no image dimensions');
      return buffer;
    } catch (error) {
      lastError = error;
      const delay = retryDelayFrom(error.status, error.message);
      if (attempt < MAX_ATTEMPTS) {
        log(`${label} attempt ${attempt} failed (${oneLine(error.message, 160)}). Waiting ${Math.round(delay / 1000)}s.`);
        await wait(delay);
      }
    }
  }
  throw lastError;
}

async function writeWebp(buffer, outputPath) {
  const temp = `${outputPath}.tmp-${process.pid}`;
  await sharp(buffer)
    .rotate()
    .resize(WIDTH, HEIGHT, { fit: 'cover', position: 'attention' })
    .webp({ quality: 84, effort: 5 })
    .toFile(temp);
  fs.renameSync(temp, outputPath);
  return fs.readFileSync(outputPath);
}

function syncFallback(map) {
  let source = fs.readFileSync(FALLBACK_FILE, 'utf8');
  let changed = 0;
  for (const [id, entry] of Object.entries(map.projects)) {
    const pattern = new RegExp(`(id:\\s*${id},[^\\n]*?image_url:\\s*')[^']+(')`);
    if (pattern.test(source)) {
      source = source.replace(pattern, `$1${entry.url}$2`);
      changed += 1;
    }
  }
  if (changed) fs.writeFileSync(FALLBACK_FILE, source);
  return changed;
}

async function applyMapToDatabase(map) {
  const entries = Object.values(map.projects).sort((a, b) => a.id - b.id);
  let synced = 0;
  for (const entry of entries) {
    await withDatabaseRetry(`Database sync for project ${entry.id}`, () =>
      pool.execute('UPDATE projects SET image_url = ? WHERE id = ?', [entry.url, entry.id]));
    synced += 1;
    if (synced % 50 === 0 || synced === entries.length) log(`Database sync ${synced}/${entries.length}.`);
  }
  map.db_synced_at = new Date().toISOString();
  saveMap(map);
  return synced;
}

async function generateOne(project, index, total, map, seenHashes) {
  const id = Number(project.id);
  const fileName = filenameFor(project);
  const outputPath = path.join(IMAGE_DIR, fileName);
  const publicUrl = `/images/projects/${fileName}`;
  const previous = map.projects[id];

  if (previous && previous.url === publicUrl && fs.existsSync(outputPath)) return 'skipped';

  const label = `[${index + 1}/${total}] project ${id}`;
  const prompt = promptFor(project);

  try {
    let uniqueBuffer = null;
    let uniqueHash = null;
    let seed = id;
    for (let variant = 0; variant < 3; variant += 1) {
      const buffer = await generateBuffer(prompt, seed, `${label} (variant ${variant + 1})`);
      const candidate = await writeWebp(buffer, outputPath);
      const hash = crypto.createHash('sha256').update(candidate).digest('hex');
      if (!seenHashes.has(hash)) {
        seenHashes.add(hash);
        uniqueBuffer = candidate;
        uniqueHash = hash;
        break;
      }
      seed = id + (variant + 1) * 10007;
      log(`${label} duplicate image hash detected; regenerating with seed ${seed}.`);
    }

    if (!uniqueBuffer) throw new Error(`Unable to produce a unique image for project ${id}`);

    map.projects[id] = {
      id,
      title: project.title,
      department: project.department_name,
      domain: project.domain_name,
      filename: fileName,
      url: publicUrl,
      prompt,
      seed,
      bytes: uniqueBuffer.length,
      sha256: uniqueHash,
      generated_at: new Date().toISOString(),
    };
    saveMap(map);
    log(`${label} generated ${fileName} (${uniqueBuffer.length} bytes) for "${oneLine(project.title, 80)}".`);
    return 'generated';
  } catch (error) {
    log(`${label} failed after ${MAX_ATTEMPTS} attempts (${oneLine(error.message, 160)}). It will be retried in a later pass.`);
    return 'failed';
  }
}

async function main() {
  fs.mkdirSync(IMAGE_DIR, { recursive: true });
  const map = loadMap();

  const [projects] = await withDatabaseRetry('Initial project fetch', () => pool.query(`
    SELECT p.id, p.title, p.slug, p.short_description, p.description, p.abstract,
           p.technology, p.image_url,
           c.name AS category_name, d.name AS department_name, dm.name AS domain_name
    FROM projects p
    JOIN categories c ON c.id = p.category_id
    JOIN departments d ON d.id = p.department_id AND d.category_id = p.category_id
    JOIN domains dm ON dm.id = p.domain_id AND dm.department_id = p.department_id
    ORDER BY p.id ASC
  `));

  if (!projects.length) throw new Error('No projects found in the database');
  log(`Starting premium image generation for ${projects.length} projects.`);

  const seenHashes = new Set(
    Object.values(map.projects).map((entry) => entry.sha256).filter(Boolean),
  );

  let pending = projects.map((project, index) => ({ project, index })).filter(({ project }) => {
    const id = Number(project.id);
    const fileName = filenameFor(project);
    const previous = map.projects[id];
    return !(previous && previous.url === `/images/projects/${fileName}` && fs.existsSync(path.join(IMAGE_DIR, fileName)));
  });
  const skipped = projects.length - pending.length;
  let generatedNow = 0;

  for (let pass = 1; pass <= MAX_PASSES && pending.length; pass += 1) {
    log(`Generation pass ${pass}/${MAX_PASSES} for ${pending.length} project(s).`);
    const failed = [];
    for (const item of pending) {
      const result = await generateOne(item.project, item.index, projects.length, map, seenHashes);
      if (result === 'generated') generatedNow += 1;
      else if (result === 'failed') failed.push(item);
    }
    pending = failed;
    if (!pending.length) break;
    if (pass < MAX_PASSES) {
      log(`${pending.length} project(s) still pending. Cooling down ${Math.round(PASS_COOLDOWN_MS / 1000)}s before pass ${pass + 1}.`);
      await wait(PASS_COOLDOWN_MS);
    }
  }

  const synced = await applyMapToDatabase(map);
  const fallbackChanges = syncFallback(map);
  log(`Finished. Generated ${generatedNow}, skipped ${skipped}, mapped ${Object.keys(map.projects).length}, database URLs synced ${synced}, fallback references updated ${fallbackChanges}.`);

  if (pending.length) {
    log(`Incomplete run. Still missing images for project IDs: ${pending.map((item) => item.project.id).join(', ')}`);
    process.exitCode = 1;
  }
}

main()
  .then(() => pool.end())
  .catch(async (error) => {
    console.error('Premium image generation failed:', error);
    try { await pool.end(); } catch (_) { /* ignore */ }
    process.exit(1);
  });
