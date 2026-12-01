// Generates one unique, title-matched WebP cover for every IEEE 2026 project.
// Uses the keyless Pollinations FLUX endpoint and the existing public asset path.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..', '..');
const DATA_FILE = path.join(__dirname, '..', 'data', 'ieee-2026-projects-full.json');
const IMAGE_DIR = path.join(ROOT, 'frontend', 'public', 'images', 'projects');
const LOG_FILE = path.join(__dirname, '..', 'reports', 'ieee-2026-images.log');
const REQUEST_DELAY_MS = 47000;
const RETRY_DELAY_MS = 46000;
const MAX_ATTEMPTS = 12;

const STYLE = 'Photorealistic cinematic 3D technology photography, premium engineering research laboratory aesthetic, realistic equipment, natural depth, soft shadows, refined composition, rich detail, professional deep navy, blue, cyan, violet and subtle amber lighting, 16:9 landscape, no text, no watermark, no logos';

const CONCEPTS = [
  [/crop|agricult|leaf|plant|farm/i, 'agricultural fields and crop leaves being analysed by a handheld imaging device'],
  [/traffic|vehicle|transport|pavement|road/i, 'a live city traffic and road infrastructure environment with intelligent monitoring equipment'],
  [/blockchain|certificate|ledger|evidence/i, 'a secure distributed ledger visualised on glass screens with linked tamper-proof records'],
  [/disease|clinical|health|medical|ecg|battery thermal|exoskeleton|rehabilitation/i, 'a realistic clinical or biomedical engineering environment with monitoring displays and technical equipment'],
  [/energy|solar|grid|power|load|transformer|meter|microgrid/i, 'an electrical energy environment with power equipment, panels, batteries and monitoring screens'],
  [/bridge|concrete|building|construction|flood|landslide|wastewater|structural|civil/i, 'a civil engineering site or structural testing laboratory with materials, sensors and measurement equipment'],
  [/robot|automation|manufacturing|cnc|assembly|exoskeleton|propeller|additive/i, 'an industrial engineering workspace with detailed machinery, robotic equipment and mechanical components'],
  [/circuit|fpga|vlsi|antenna|wireless|spectrum|edge ai|embedded|lora|speech|ris|mmwave/i, 'an electronics laboratory with circuit boards, embedded hardware, test instruments and antenna equipment'],
  [/cyber|security|threat|ransomware|forensic|zero.trust|privacy|post.quantum|botnet|identity|api/i, 'a security operations workspace with network monitoring, threat analysis and secure computing equipment'],
  [/document|resume|code|query|database|workflow|recommendation|rag|llm|agent|cloud|data|business/i, 'a modern software research workspace with high-end workstations and abstract analytical visualisations'],
];

function log(message) {
  const line = `${new Date().toISOString()} ${message}`;
  console.log(line);
  fs.appendFileSync(LOG_FILE, `${line}\n`);
}

function conceptFor(project) {
  const haystack = `${project.title} ${project.domain} ${project.department}`;
  const match = CONCEPTS.find(([pattern]) => pattern.test(haystack));
  return match ? match[1] : 'a modern engineering research workspace with technical equipment and analytical displays';
}

function promptFor(project) {
  const composition = [
    'lower three-quarter angle with the focal equipment centered and soft foreground depth',
    'slightly elevated isometric product view with the main equipment centered',
    'wide cinematic environmental shot with the main subject centered',
    'over-the-shoulder view of a person interacting with the system, subject centered',
    'clean studio product composition with a centered hero device and detailed environment',
  ][Number(BigInt(`0x${crypto.createHash('sha256').update(project.slug).digest('hex').slice(0, 8)}`) % 5n)];
  return `${STYLE}. ${composition}. Visualize the exact final-year engineering project "${project.title}" for ${project.department} / ${project.domain}: ${conceptFor(project)}. Project focus: ${project.short_description} Technologies represented visually: ${project.technology}.`;
}

function seedFor(project) {
  return Number(BigInt(`0x${crypto.createHash('sha256').update(project.slug).digest('hex').slice(0, 12)}`) % 2000000000n);
}

async function generate(project) {
  const output = path.join(IMAGE_DIR, `${project.slug}.webp`);
  const prompt = promptFor(project);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?model=flux&width=1280&height=720&seed=${seedFor(project)}&nologo=true`;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(90000) });
      if (!response.ok) {
        const detail = (await response.text()).slice(0, 240).replace(/\s+/g, ' ');
        const retryMatch = detail.match(/Retry after\s+(\d+)\s*s/i);
        const retryMs = retryMatch ? Math.max(RETRY_DELAY_MS, Number(retryMatch[1]) * 1000 + 5000) : RETRY_DELAY_MS;
        const error = new Error(`HTTP ${response.status}: ${detail}`);
        error.retryMs = retryMs;
        throw error;
      }
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length < 10000) throw new Error(`Suspiciously small response (${buffer.length} bytes)`);
      const temp = `${output}.tmp-${process.pid}`;
      await sharp(buffer).resize(1280, 720, { fit: 'cover' }).webp({ quality: 84 }).toFile(temp);
      fs.renameSync(temp, output);
      return { output, bytes: fs.statSync(output).size, attempts: attempt };
    } catch (error) {
      log(`[${project.project_code}] attempt ${attempt} failed: ${error.message}`);
      if (attempt === MAX_ATTEMPTS) throw error;
      await new Promise((resolve) => setTimeout(resolve, error.retryMs || RETRY_DELAY_MS));
    }
  }
  throw new Error('Unreachable');
}

async function main() {
  fs.mkdirSync(IMAGE_DIR, { recursive: true });
  const projects = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  let generated = 0;
  let skipped = 0;

  for (const [index, project] of projects.entries()) {
    const output = path.join(IMAGE_DIR, `${project.slug}.webp`);
    if (fs.existsSync(output) && fs.statSync(output).size > 10000) {
      skipped += 1;
      log(`[${index + 1}/${projects.length}] skipped ${path.basename(output)}`);
      continue;
    }
    const result = await generate(project);
    generated += 1;
    log(`[${index + 1}/${projects.length}] generated ${path.basename(result.output)} (${result.bytes} bytes, ${result.attempts} attempt(s))`);
    await new Promise((resolve) => setTimeout(resolve, REQUEST_DELAY_MS));
  }

  log(`Done. generated=${generated} skipped=${skipped} total=${projects.length}`);
}

main().catch((error) => {
  log(`FAILED: ${error.stack || error.message}`);
  process.exitCode = 1;
});
