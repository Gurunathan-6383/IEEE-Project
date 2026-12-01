// Generates deterministic, title-matched WebP covers for any IEEE 2026 project
// that does not already have a generated image. Never overwrites existing art.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..', '..');
const DATA_FILE = path.join(__dirname, '..', 'data', 'ieee-2026-projects-full.json');
const IMAGE_DIR = path.join(ROOT, 'frontend', 'public', 'images', 'projects');

const PALETTES = [
  ['#071833', '#0b4f9c', '#38bdf8'],
  ['#101331', '#4c1d95', '#a78bfa'],
  ['#06232b', '#0f766e', '#5eead4'],
  ['#231005', '#b45309', '#fbbf24'],
  ['#081b2f', '#1e3a8a', '#60a5fa'],
  ['#1a0b24', '#7e22ce', '#f0abfc'],
];

function hash(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function escapeXml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrap(text, maxLength, maxLines) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxLength && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    const shortened = lines.slice(0, maxLines);
    shortened[maxLines - 1] = `${shortened[maxLines - 1].slice(0, maxLength - 1)}…`;
    return shortened;
  }
  return lines;
}

function motifFor(department, accent) {
  const common = `stroke="${accent}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  if (department === 'CSE / IT') {
    return `<rect x="790" y="220" width="310" height="190" rx="16" ${common} />
      <path d="M760 430 H1130 L1170 480 H720 Z" ${common} />
      <path d="M875 315 L945 355 L1015 315 M875 355 L945 395 L1015 355" ${common} />
      <circle cx="875" cy="315" r="12" fill="${accent}" /><circle cx="945" cy="355" r="12" fill="${accent}" /><circle cx="1015" cy="315" r="12" fill="${accent}" />`;
  }
  if (department === 'EEE') {
    return `<path d="M1040 150 L930 365 H1010 L965 565 L1125 325 H1040 Z" fill="${accent}" opacity="0.9" />
      <path d="M755 400 C810 320 850 480 900 400 S990 320 1040 400 S1130 480 1180 390" ${common} />`;
  }
  if (department === 'ECE') {
    return `<rect x="840" y="240" width="250" height="220" rx="18" ${common} />
      <rect x="900" y="300" width="130" height="100" rx="8" fill="${accent}" opacity="0.35" />
      <path d="M840 285 H700 V235 M840 350 H680 M840 415 H720 V485 M1090 285 H1190 V235 M1090 350 H1210 M1090 415 H1170 V485" ${common} />
      <circle cx="700" cy="235" r="10" fill="${accent}" /><circle cx="1210" cy="350" r="10" fill="${accent}" />`;
  }
  if (department === 'Civil') {
    return `<path d="M800 500 V250 L960 190 L1120 250 V500 M760 500 H1160 M860 300 H900 M990 300 H1030 M860 370 H900 M990 370 H1030 M920 500 V410 H1000 V500" ${common} />
      <path d="M760 250 H1180 M960 190 V120 M960 120 H1130" ${common} />`;
  }
  if (department === 'Mechanical') {
    return `<circle cx="965" cy="360" r="145" ${common} />
      <circle cx="965" cy="360" r="55" ${common} />
      <path d="M965 215 V150 M965 505 V570 M820 360 H755 M1110 360 H1175 M862 257 L815 210 M1068 463 L1115 510 M1068 257 L1115 210 M862 463 L815 510" ${common} />`;
  }
  return `<path d="M965 165 L1155 235 V365 C1155 480 1075 550 965 590 C855 550 775 480 775 365 V235 Z" ${common} />
    <rect x="895" y="345" width="140" height="105" rx="14" fill="${accent}" opacity="0.4" />
    <path d="M925 345 V310 C925 275 1005 275 1005 310 V345" ${common} />`;
}

function svgFor(project, index) {
  const digest = hash(project.project_code || project.slug);
  const palette = PALETTES[index % PALETTES.length];
  const [dark, mid, accent] = palette;
  const orbX = 250 + (parseInt(digest.slice(0, 3), 16) % 140);
  const orbY = 100 + (parseInt(digest.slice(3, 6), 16) % 120);
  const lines = wrap(project.title, 30, 3);
  const title = lines.map((line, lineIndex) =>
    `<text x="90" y="${330 + lineIndex * 58}" fill="#ffffff" font-size="46" font-weight="700" font-family="Arial, Helvetica, sans-serif">${escapeXml(line)}</text>`,
  ).join('');
  const technology = wrap(project.technology || project.domain, 52, 2)
    .map((line, lineIndex) => `<text x="90" y="${545 + lineIndex * 30}" fill="#dbeafe" font-size="21" font-family="Arial, Helvetica, sans-serif">${escapeXml(line)}</text>`)
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${dark}" /><stop offset="0.55" stop-color="${mid}" /><stop offset="1" stop-color="${dark}" />
      </linearGradient>
      <radialGradient id="glow" cx="0.75" cy="0.45" r="0.55">
        <stop offset="0" stop-color="${accent}" stop-opacity="0.42" /><stop offset="1" stop-color="${accent}" stop-opacity="0" />
      </radialGradient>
      <pattern id="grid" width="42" height="42" patternUnits="userSpaceOnUse">
        <path d="M42 0 H0 V42" fill="none" stroke="#ffffff" stroke-opacity="0.07" stroke-width="1" />
      </pattern>
    </defs>
    <rect width="1280" height="720" fill="url(#bg)" />
    <rect width="1280" height="720" fill="url(#grid)" />
    <circle cx="${orbX}" cy="${orbY}" r="220" fill="url(#glow)" />
    <circle cx="${orbX}" cy="${orbY}" r="7" fill="${accent}" opacity="0.8" />
    ${motifFor(project.department, accent)}
    <text x="90" y="105" fill="${accent}" font-size="25" font-weight="700" letter-spacing="3" font-family="Arial, Helvetica, sans-serif">${escapeXml(project.project_code)} · IEEE 2026</text>
    <text x="90" y="155" fill="#bfdbfe" font-size="24" font-family="Arial, Helvetica, sans-serif">${escapeXml(project.department)} / ${escapeXml(project.domain)}</text>
    ${title}
    <rect x="88" y="500" width="420" height="4" rx="2" fill="${accent}" opacity="0.8" />
    ${technology}
    <text x="90" y="660" fill="#93c5fd" font-size="17" font-family="Arial, Helvetica, sans-serif">Final year engineering project · ${escapeXml(project.project_type || 'Research')} · ${escapeXml(project.difficulty_level || 'Intermediate')}</text>
  </svg>`;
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
      continue;
    }
    const svg = svgFor(project, index);
    await sharp(Buffer.from(svg)).webp({ quality: 86 }).toFile(output);
    generated += 1;
  }

  console.log(`Local IEEE 2026 covers: generated=${generated}, preserved=${skipped}, total=${projects.length}`);
}

main()
  .catch((error) => { console.error('Local image generation failed:', error); process.exitCode = 1; });
