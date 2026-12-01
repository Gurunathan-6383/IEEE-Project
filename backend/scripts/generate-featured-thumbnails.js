require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const OUT_DIR = path.join(__dirname, '..', '..', 'frontend', 'public', 'images', 'projects');

// The six projects currently shown by Home.jsx fallback when no DB featured flag is set.
const FEATURED_IDS = [502, 503, 504, 505, 506, 507];

const STYLES = {
  502: { key: 'blockchain', slug: 'featured-blockchain-voting', accent: '#7C6CFF', glow: '#28D7FF', label: 'BLOCKCHAIN · SECURE VOTING' },
  503: { key: 'fraud', slug: 'featured-upi-fraud', accent: '#5D8BFF', glow: '#00D0A7', label: 'ML · FINTECH SECURITY' },
  504: { key: 'placement', slug: 'featured-placement-prediction', accent: '#8B5CF6', glow: '#22D3EE', label: 'ML MODELS · PREDICTIVE ANALYTICS' },
  505: { key: 'vision', slug: 'featured-skin-classification', accent: '#A855F7', glow: '#14B8A6', label: 'COMPUTER VISION · ROBOTICS' },
  506: { key: 'room', slug: 'featured-room-layout', accent: '#4F46E5', glow: '#22D3EE', label: 'AI · INTERIOR DESIGN · BUDGET' },
  507: { key: 'supply', slug: 'featured-supply-chain', accent: '#6D28D9', glow: '#06B6D4', label: 'FULLSTACK · ML · INVENTORY' },
};

function esc(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapText(text, maxChars) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}

function illustration(key, accent, glow) {
  if (key === 'blockchain') {
    return `
      <g opacity="0.95">
        <path d="M690 175 L790 120 L895 175 L790 230 Z M690 175 L690 285 L790 340 L790 230 Z M790 340 L895 285 L895 175 L790 230 Z" fill="none" stroke="${glow}" stroke-width="3" opacity="0.7"/>
        <circle cx="690" cy="175" r="10" fill="${accent}"/><circle cx="790" cy="120" r="10" fill="${glow}"/><circle cx="895" cy="175" r="10" fill="${accent}"/><circle cx="790" cy="340" r="10" fill="${glow}"/><circle cx="895" cy="285" r="10" fill="${accent}"/>
        <rect x="735" y="250" width="110" height="85" rx="12" fill="#111034" stroke="${glow}" stroke-width="3"/>
        <path d="M752 250 L814 214 L876 250" fill="none" stroke="${accent}" stroke-width="5"/>
        <path d="M775 292 L792 309 L825 275" fill="none" stroke="#4ADE80" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      </g>`;
  }
  if (key === 'fraud') {
    return `
      <g opacity="0.95">
        <rect x="735" y="120" width="145" height="230" rx="24" fill="#111034" stroke="${glow}" stroke-width="3"/>
        <rect x="752" y="148" width="111" height="135" rx="10" fill="#1E1B4B"/>
        <path d="M807 170 L835 182 V205 C835 224 823 238 807 245 C791 238 779 224 779 205 V182 Z" fill="${accent}" opacity="0.9"/>
        <path d="M798 205 L805 212 L820 195" fill="none" stroke="#ECFEFF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M735 392 C780 350 820 370 860 330 C890 300 910 315 940 280" fill="none" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="860" cy="330" r="7" fill="#F87171"/><circle cx="940" cy="280" r="7" fill="#4ADE80"/>
      </g>`;
  }
  if (key === 'placement') {
    return `
      <g opacity="0.95">
        <rect x="690" y="125" width="235" height="90" rx="14" fill="#111034" stroke="${glow}" stroke-width="2"/>
        <circle cx="725" cy="170" r="22" fill="${accent}"/>
        <rect x="760" y="150" width="130" height="10" rx="5" fill="${glow}" opacity="0.8"/>
        <rect x="760" y="175" width="90" height="8" rx="4" fill="#94A3B8"/>
        <rect x="700" y="255" width="38" height="100" rx="8" fill="${accent}"/>
        <rect x="755" y="220" width="38" height="135" rx="8" fill="${glow}"/>
        <rect x="810" y="270" width="38" height="85" rx="8" fill="#F59E0B"/>
        <rect x="865" y="185" width="38" height="170" rx="8" fill="#4ADE80"/>
        <path d="M700 240 L774 205 L829 255 L884 170" fill="none" stroke="#E0E7FF" stroke-width="4" stroke-linecap="round"/>
      </g>`;
  }
  if (key === 'vision') {
    return `
      <g opacity="0.95">
        <rect x="700" y="125" width="210" height="170" rx="18" fill="#111034" stroke="${glow}" stroke-width="3"/>
        <path d="M720 260 C735 190 760 165 805 165 C850 165 875 190 890 260" fill="none" stroke="${accent}" stroke-width="4"/>
        <circle cx="805" cy="205" r="48" fill="none" stroke="${glow}" stroke-width="3" stroke-dasharray="8 8"/>
        <circle cx="788" cy="200" r="5" fill="#E0E7FF"/><circle cx="823" cy="200" r="5" fill="#E0E7FF"/>
        <path d="M795 225 C805 233 817 230 825 220" fill="none" stroke="#E0E7FF" stroke-width="4" stroke-linecap="round"/>
        <path d="M735 360 L735 320 L800 320 L800 285 M800 285 L865 285 L865 320" fill="none" stroke="${glow}" stroke-width="8" stroke-linecap="round"/>
        <rect x="780" y="350" width="40" height="55" rx="8" fill="${accent}"/>
        <circle cx="800" cy="410" r="8" fill="#4ADE80"/>
      </g>`;
  }
  if (key === 'room') {
    return `
      <g opacity="0.95">
        <path d="M680 180 H900 V340 H680 Z" fill="#111034" stroke="${glow}" stroke-width="3"/>
        <path d="M680 180 H900 V340 H680 Z M760 180 V340 M680 250 H900 M820 250 V340" fill="none" stroke="${accent}" stroke-width="3" opacity="0.8"/>
        <rect x="700" y="195" width="45" height="40" rx="6" fill="${accent}" opacity="0.8"/>
        <rect x="780" y="265" width="25" height="60" rx="6" fill="${glow}" opacity="0.7"/>
        <rect x="840" y="270" width="45" height="55" rx="6" fill="#F59E0B" opacity="0.75"/>
        <rect x="710" y="365" width="210" height="16" rx="8" fill="#1E1B4B"/>
        <rect x="710" y="365" width="140" height="16" rx="8" fill="${glow}"/>
      </g>`;
  }
  if (key === 'supply') {
    return `
      <g opacity="0.95">
        <path d="M680 315 C735 230 790 370 845 265 C880 200 905 250 935 210" fill="none" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="680" cy="315" r="9" fill="${accent}"/><circle cx="845" cy="265" r="9" fill="${glow}"/><circle cx="935" cy="210" r="9" fill="#4ADE80"/>
        <rect x="720" y="345" width="150" height="60" rx="10" fill="#111034" stroke="${accent}" stroke-width="2"/>
        <rect x="735" y="358" width="55" height="22" rx="4" fill="${accent}"/>
        <rect x="800" y="358" width="50" height="22" rx="4" fill="${glow}" opacity="0.8"/>
        <circle cx="750" cy="407" r="9" fill="#E0E7FF"/><circle cx="845" cy="407" r="9" fill="#E0E7FF"/>
        <path d="M690 180 L730 150 L770 180 L810 140 L850 180 L900 145" fill="none" stroke="#A78BFA" stroke-width="4" stroke-linecap="round"/>
      </g>`;
  }
  return '';
}

function buildSvg(project, style) {
  const title = String(project.title || 'IEEE Project').trim();
  const code = String(project.project_code || `PROJECT_${project.id}`).trim();
  const tech = String(project.technology || 'IEEE Final Year Project').trim();
  const fontSize = title.length > 110 ? 34 : title.length > 75 ? 40 : 48;
  const maxChars = title.length > 110 ? 40 : title.length > 75 ? 34 : 30;
  const lines = wrapText(title, maxChars);
  const startY = lines.length >= 4 ? 250 : lines.length === 3 ? 285 : 320;
  const titleSvg = lines.map((line, i) => `<tspan x="64" y="${startY + i * (fontSize + 12)}">${esc(line)}</tspan>`).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 560" width="1000" height="560" role="img" aria-label="${esc(title)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0B0A2A"/>
      <stop offset="52%" stop-color="#1E1B4B"/>
      <stop offset="100%" stop-color="#111B4A"/>
    </linearGradient>
    <radialGradient id="glow" cx="80%" cy="22%" r="65%">
      <stop offset="0%" stop-color="${style.glow}" stop-opacity="0.42"/>
      <stop offset="100%" stop-color="${style.glow}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${style.accent}"/>
      <stop offset="100%" stop-color="${style.glow}"/>
    </linearGradient>
    <pattern id="grid" width="44" height="44" patternUnits="userSpaceOnUse">
      <path d="M44 0 H0 V44" fill="none" stroke="#A78BFA" stroke-opacity="0.10" stroke-width="1"/>
    </pattern>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000" flood-opacity="0.45"/>
    </filter>
  </defs>
  <rect width="1000" height="560" fill="url(#bg)"/>
  <rect width="1000" height="560" fill="url(#glow)"/>
  <rect width="1000" height="560" fill="url(#grid)"/>
  <circle cx="930" cy="60" r="150" fill="${style.accent}" opacity="0.10"/>
  <circle cx="120" cy="520" r="180" fill="${style.glow}" opacity="0.08"/>
  <g filter="url(#shadow)">
    ${illustration(style.key, style.accent, style.glow)}
  </g>
  <rect x="48" y="44" width="312" height="42" rx="21" fill="#0B0A2A" stroke="${style.accent}" stroke-opacity="0.7"/>
  <text x="70" y="72" fill="#E0E7FF" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="700" letter-spacing="1.4">IEEE PROJECTS MADURAI · 2026</text>
  <text x="64" y="142" fill="url(#shine)" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="800" letter-spacing="2">${esc(style.label)}</text>
  <text x="64" y="185" fill="#C7D2FE" font-family="Arial, Helvetica, sans-serif" font-size="20">${esc(code)}</text>
  <text font-family="Arial, Helvetica, sans-serif" font-size="${fontSize}" font-weight="800" fill="#FFFFFF">${titleSvg}</text>
  <rect x="48" y="484" width="904" height="48" rx="18" fill="#0B0A2A" fill-opacity="0.72" stroke="${style.glow}" stroke-opacity="0.35"/>
  <text x="70" y="515" fill="#E0E7FF" font-family="Arial, Helvetica, sans-serif" font-size="19">${esc(tech)}</text>
  <text x="920" y="515" text-anchor="end" fill="${style.glow}" font-family="Arial, Helvetica, sans-serif" font-size="17" font-weight="700">FINAL YEAR PROJECT</text>
</svg>
`;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
  });
  try {
    for (const id of FEATURED_IDS) {
      const style = STYLES[id];
      const [[project]] = await conn.query('SELECT id, project_code, title, technology FROM projects WHERE id = ?', [id]);
      if (!project) {
        console.log('skip missing', id);
        continue;
      }
      const filePath = path.join(OUT_DIR, `${style.slug}.svg`);
      fs.writeFileSync(filePath, buildSvg(project, style), 'utf8');
      const url = `/images/projects/${style.slug}.svg`;
      await conn.query('UPDATE projects SET image_url = ? WHERE id = ?', [url, id]);
      console.log(`${id} ${project.project_code || 'PROJECT'} -> ${url}`);
    }
  } finally {
    await conn.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
