// Generates deterministic, title-matched SVG project artwork locally.
// Every project gets a distinct composition, palette and concept scene.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { sceneTypeFor, hashString } = require('./image-concepts');

const PROJECT_IMAGE_DIR = path.join(__dirname, '..', '..', 'frontend', 'public', 'images', 'projects');
const PUBLIC_IMAGE_PREFIX = '/images/projects';
const EXTENSION = '.svg';

const PALETTES = [
  { bg1: '#071427', bg2: '#123c69', accent: '#38bdf8', accent2: '#a78bfa', glow: '#22d3ee', surface: '#e0f2fe' },
  { bg1: '#101827', bg2: '#312e81', accent: '#f472b6', accent2: '#facc15', glow: '#fb7185', surface: '#fce7f3' },
  { bg1: '#052e2b', bg2: '#065f46', accent: '#4ade80', accent2: '#fbbf24', glow: '#34d399', surface: '#d1fae5' },
  { bg1: '#1f2937', bg2: '#7f1d1d', accent: '#fb923c', accent2: '#facc15', glow: '#f97316', surface: '#ffedd5' },
  { bg1: '#0f172a', bg2: '#4c1d95', accent: '#c084fc', accent2: '#67e8f9', glow: '#a78bfa', surface: '#ede9fe' },
  { bg1: '#082f49', bg2: '#155e75', accent: '#67e8f9', accent2: '#f0abfc', glow: '#22d3ee', surface: '#cffafe' },
  { bg1: '#1c1917', bg2: '#78350f', accent: '#fbbf24', accent2: '#86efac', glow: '#f59e0b', surface: '#fef3c7' },
  { bg1: '#111827', bg2: '#1e3a8a', accent: '#93c5fd', accent2: '#f9a8d4', glow: '#60a5fa', surface: '#dbeafe' },
  { bg1: '#0b1120', bg2: '#134e4a', accent: '#2dd4bf', accent2: '#fde047', glow: '#5eead4', surface: '#ccfbf1' },
  { bg1: '#18181b', bg2: '#701a75', accent: '#e879f9', accent2: '#7dd3fc', glow: '#d946ef', surface: '#fae8ff' },
];

function ensureDir() {
  fs.mkdirSync(PROJECT_IMAGE_DIR, { recursive: true });
}

function rngFor(seed) {
  let state = (Number(seed) || 1) >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function jitter(rng, min, max) {
  return min + rng() * (max - min);
}

function pick(rng, values) {
  return values[Math.floor(rng() * values.length) % values.length];
}

function rect(x, y, w, h, fill, rx = 0, opacity = 1, stroke = 'none') {
  return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}"/>`;
}

function circle(cx, cy, r, fill, opacity = 1, stroke = 'none', strokeWidth = 0) {
  return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`;
}

function ellipse(cx, cy, rx, ry, fill, opacity = 1, transform = '') {
  return `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${fill}" fill-opacity="${opacity}" ${transform ? `transform="${transform}"` : ''}/>`;
}

function line(x1, y1, x2, y2, stroke, width = 2, opacity = 1, dash = '') {
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${stroke}" stroke-width="${width}" stroke-opacity="${opacity}" ${dash ? `stroke-dasharray="${dash}"` : ''} stroke-linecap="round"/>`;
}

function svgPath(d, stroke = 'none', fill = 'none', width = 2, opacity = 1) {
  return `<path d="${d}" stroke="${stroke}" stroke-width="${width}" stroke-opacity="${opacity}" fill="${fill}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function polygon(points, fill, opacity = 1, stroke = 'none') {
  return `<polygon points="${points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}"/>`;
}

function card(x, y, w, h, pal, rng, opacity = 0.9) {
  return `${rect(x, y, w, h, '#ffffff', 18, opacity)}${rect(x + 12, y + 12, w - 24, h - 24, pal.surface, 12, 0.18)}`;
}

function node(x, y, r, pal, rng) {
  return `${circle(x, y, r * 2.1, pal.glow, 0.1)}${circle(x, y, r, pal.accent, 0.95)}${circle(x, y, r * 0.42, '#ffffff', 0.9)}`;
}

function dashboardBars(x, y, w, h, pal, rng) {
  const count = 4 + Math.floor(rng() * 3);
  const gap = w / (count + 1);
  return Array.from({ length: count }, (_, i) => {
    const barHeight = h * (0.25 + rng() * 0.7);
    return rect(x + gap * (i + 1) - gap * 0.28, y + h - barHeight, gap * 0.56, barHeight, i % 2 ? pal.accent2 : pal.accent, 6, 0.92);
  }).join('');
}

function signalWaves(x, y, pal, rng, count = 3) {
  return Array.from({ length: count }, (_, i) => svgPath(`M ${x - (16 + i * 14)} ${y + 16 + i * 9} Q ${x} ${y - 18 - i * 14}, ${x + 16 + i * 14} ${y + 16 + i * 9}`, pal.accent, 'none', 3, 0.65 - i * 0.13)).join('');
}

function sceneAgriculture(pal, rng) {
  const leaves = Array.from({ length: 7 }, (_, i) => {
    const x = 125 + i * 78 + jitter(rng, -12, 12);
    const y = 388 + jitter(rng, -22, 22);
    const rot = jitter(rng, -24, 24);
    const spots = Array.from({ length: 2 + Math.floor(rng() * 3) }, () => circle(x + jitter(rng, -12, 12), y + jitter(rng, -20, 20), jitter(rng, 3, 7), '#7f1d1d', 0.65)).join('');
    return `${ellipse(x, y, 30, 52, '#4ade80', 0.9, `rotate(${rot} ${x} ${y})`)}${svgPath(`M ${x} ${y + 48} L ${x} ${y - 50}`, '#166534', 'none', 2, 0.8)}${spots}`;
  }).join('');
  const sensors = Array.from({ length: 3 }, (_, i) => {
    const x = 190 + i * 190;
    return `${line(x, 330, x, 445, pal.accent2, 4)}${node(x, 322, 10, pal, rng)}${signalWaves(x, 306, pal, rng, 2)}`;
  }).join('');
  return `${circle(660, 130, 58, pal.accent2, 0.85)}${circle(660, 130, 86, pal.accent2, 0.12)}
    ${svgPath('M 60 430 Q 230 390 400 430 T 760 430 L 760 560 L 60 560 Z', '#065f46', '#065f46', 0, 0.7)}
    ${Array.from({ length: 5 }, (_, i) => svgPath(`M 70 ${452 + i * 24} Q 250 ${420 + i * 26}, 420 ${452 + i * 24} T 760 ${452 + i * 24}`, '#34d399', 'none', 3, 0.45)).join('')}
    ${leaves}${sensors}
    ${Array.from({ length: 5 }, (_, i) => ellipse(300 + i * 42, 250 + jitter(rng, -30, 30), 8, 12, pal.glow, 0.7)).join('')}`;
}

function sceneMri(pal, rng) {
  const scanY = 210 + Math.floor(rng() * 180);
  return `${rect(140, 90, 520, 420, '#020617', 28, 0.85)}
    ${Array.from({ length: 12 }, (_, i) => line(160, 120 + i * 34, 640, 120 + i * 34, '#ffffff', 1, 0.05)).join('')}
    ${svgPath('M 270 300 C 248 214 326 148 402 170 C 470 148 550 218 530 302 C 556 370 488 436 408 420 C 326 438 252 372 270 300 Z', pal.surface, pal.surface, 0, 0.72)}
    ${svgPath('M 400 174 C 372 220 390 270 400 300 C 410 338 394 382 408 420', pal.bg2, 'none', 4, 0.55)}
    ${svgPath('M 292 278 Q 340 236 380 266 M 420 254 Q 470 226 512 276 M 296 352 Q 344 390 386 356 M 420 362 Q 472 394 512 344', pal.bg2, 'none', 3, 0.42)}
    ${circle(458, 292, 34, pal.accent2, 0.95)}${circle(458, 292, 52, pal.accent2, 0.18)}${circle(458, 292, 72, pal.accent2, 0.08)}
    ${line(150, scanY, 650, scanY, pal.accent, 3, 0.85)}
    ${svgPath('M 458 246 L 458 220 M 458 364 L 458 338 M 412 292 L 386 292 M 504 292 L 530 292', pal.accent, 'none', 2, 0.8)}
    ${rect(186, 120, 70, 8, pal.accent, 4, 0.9)}${rect(186, 138, 44, 6, pal.accent2, 3, 0.8)}`;
}

function sceneTraffic(pal, rng) {
  const cars = Array.from({ length: 3 }, (_, i) => {
    const x = 210 + i * 150 + jitter(rng, -20, 20);
    const y = 290 + i * 78;
    const scale = 0.7 + i * 0.2;
    return `<g transform="translate(${x} ${y}) scale(${scale})">${rect(-42, -22, 84, 40, i === 1 ? pal.accent2 : pal.accent, 12, 0.95)}${rect(-28, -14, 56, 18, pal.surface, 6, 0.6)}${circle(-26, 20, 9, '#0f172a')}${circle(26, 20, 9, '#0f172a')}</g>`;
  }).join('');
  return `${rect(0, 180, 800, 420, '#0f172a', 0, 0.35)}
    ${polygon([[320, 190], [480, 190], [760, 600], [40, 600]], '#1f2937', 0.9)}
    ${Array.from({ length: 5 }, (_, i) => polygon([[398 - i * 8, 210 + i * 70], [402 + i * 8, 210 + i * 70], [404 + i * 34, 244 + i * 82], [396 - i * 34, 244 + i * 82]], '#f8fafc', 0.55)).join('')}
    ${cars}
    ${Array.from({ length: 2 }, (_, i) => {
      const x = 120 + i * 560;
      return `${line(x, 180, x, 420, pal.accent, 6)}${rect(x - 18, 190, 36, 94, '#020617', 10)}${circle(x, 214, 10, '#ef4444')}${circle(x, 240, 10, '#fbbf24')}${circle(x, 266, 10, '#22c55e')}`;
    }).join('')}
    ${rect(600, 120, 80, 50, pal.surface, 10, 0.85)}${circle(640, 145, 14, pal.accent, 0.9)}${line(640, 170, 640, 196, pal.accent, 4)}${signalWaves(640, 128, pal, rng, 2)}`;
}

function sceneBlockchain(pal, rng) {
  const blocks = Array.from({ length: 5 }, (_, i) => {
    const x = 92 + i * 132;
    const y = 250 + jitter(rng, -36, 36);
    return `${i ? line(x - 46, y + 28, x, y + 28, pal.accent, 5, 0.7) : ''}${rect(x, y, 92, 60, pal.surface, 12, 0.88)}${rect(x + 12, y + 14, 36, 8, pal.accent, 4)}${rect(x + 56, y + 14, 24, 8, pal.accent2, 4)}${rect(x + 12, y + 32, 68, 6, pal.bg2, 3, 0.35)}${rect(x + 12, y + 44, 46, 6, pal.bg2, 3, 0.25)}`;
  }).join('');
  return `${blocks}
    ${svgPath('M 400 118 L 492 152 L 480 260 Q 466 336 400 366 Q 334 336 320 260 L 308 152 Z', pal.accent, pal.accent, 0, 0.24)}
    ${svgPath('M 360 244 L 388 274 L 446 216', pal.surface, 'none', 16, 0.95)}
    ${rect(300, 430, 200, 80, pal.surface, 14, 0.9)}${rect(320, 450, 160, 10, pal.accent, 5, 0.8)}${rect(320, 476, 110, 8, pal.bg2, 4, 0.32)}
    ${circle(665, 150, 38, pal.accent2, 0.8)}${circle(665, 150, 58, pal.accent2, 0.12)}`;
}

function sceneBiometric(pal, rng) {
  const scanY = 200 + Math.floor(rng() * 160);
  return `${rect(250, 110, 300, 380, pal.surface, 150, 0.16)}
    ${ellipse(400, 280, 92, 126, pal.surface, 0.82)}
    ${svgPath('M 350 250 Q 370 236 388 250 M 412 250 Q 432 236 450 250 M 372 312 Q 400 334 428 312 M 354 338 Q 400 374 446 338', pal.bg2, 'none', 5, 0.55)}
    ${circle(366, 274, 7, pal.bg2)}${circle(434, 274, 7, pal.bg2)}
    ${Array.from({ length: 6 }, (_, i) => svgPath(`M 330 ${190 + i * 30} Q 400 ${176 + i * 30}, 470 ${190 + i * 30}`, pal.accent, 'none', 2, 0.42)).join('')}
    ${line(282, scanY, 518, scanY, pal.accent2, 5, 0.95)}
    ${rect(108, 260, 104, 138, '#020617', 16, 0.85)}${circle(160, 306, 30, pal.accent, 0.9)}${circle(160, 306, 14, pal.surface, 0.9)}${rect(132, 358, 56, 8, pal.accent2, 4, 0.8)}
    ${rect(592, 250, 112, 150, pal.surface, 14, 0.9)}${rect(612, 274, 72, 10, pal.accent, 5)}${rect(612, 300, 52, 8, pal.bg2, 4, 0.35)}${rect(612, 318, 66, 8, pal.bg2, 4, 0.28)}${rect(612, 336, 42, 8, pal.bg2, 4, 0.22)}`;
}

function sceneCybersecurity(pal, rng) {
  const points = Array.from({ length: 8 }, (_, i) => {
    const angle = (i / 8) * Math.PI * 2 + jitter(rng, -0.2, 0.2);
    return [400 + Math.cos(angle) * jitter(rng, 150, 210), 300 + Math.sin(angle) * jitter(rng, 110, 170)];
  });
  const links = points.map((p, i) => {
    const next = points[(i + 1) % points.length];
    return line(p[0], p[1], next[0], next[1], pal.accent, 3, 0.55);
  }).join('');
  return `${links}${points.map((p, i) => node(p[0], p[1], i % 3 === 0 ? 14 : 9, pal, rng)).join('')}
    ${svgPath('M 400 170 L 492 206 L 482 310 Q 472 386 400 418 Q 328 386 318 310 L 308 206 Z', pal.accent2, pal.accent2, 0, 0.3)}
    ${rect(366, 270, 68, 56, pal.surface, 10, 0.95)}${svgPath('M 382 270 L 382 254 Q 400 236 418 254 L 418 270', pal.surface, 'none', 8, 0.95)}${circle(400, 296, 6, pal.bg2)}
    ${polygon([[650, 110], [688, 178], [612, 178]], pal.accent, 0.85)}${line(650, 136, 650, 154, '#ffffff', 5)}${circle(650, 166, 3, '#ffffff')}
    ${rect(110, 430, 160, 66, pal.surface, 12, 0.86)}${dashboardBars(128, 446, 124, 34, pal, rng)}`;
}

function sceneHealthcare(pal, rng) {
  return `${rect(96, 118, 250, 344, pal.surface, 24, 0.9)}
    ${circle(220, 210, 46, pal.accent, 0.9)}${svgPath('M 146 400 Q 150 292 220 292 Q 290 292 294 400', pal.accent2, pal.accent2, 0, 0.75)}
    ${rect(160, 292, 120, 26, pal.surface, 8, 0.9)}${svgPath('M 200 304 L 240 304 M 220 284 L 220 324', pal.accent, 'none', 7)}
    ${rect(398, 150, 306, 220, pal.surface, 20, 0.86)}${circle(551, 260, 58, pal.accent, 0.82)}${circle(551, 260, 34, pal.surface, 0.92)}${svgPath('M 526 260 L 544 278 L 578 242', pal.accent2, 'none', 10)}
    ${rect(424, 178, 90, 12, pal.bg2, 6, 0.25)}${rect(424, 202, 60, 8, pal.bg2, 4, 0.2)}
    ${rect(402, 400, 300, 78, pal.surface, 18, 0.9)}
    ${Array.from({ length: 5 }, (_, i) => rect(424 + i * 52, 424, 34, 30, i % 2 ? pal.accent2 : pal.accent, 6, 0.8)).join('')}
    ${circle(670, 142, 30, pal.accent2, 0.85)}${svgPath('M 670 126 L 670 158 M 654 142 L 686 142', '#ffffff', 'none', 6)}`;
}

function sceneChatbot(pal, rng) {
  const bubbles = Array.from({ length: 5 }, (_, i) => {
    const left = i % 2 === 0;
    const y = 170 + i * 62;
    const x = left ? 110 : 390;
    const w = 220 + rng() * 90;
    return `${rect(x, y, w, 46, left ? pal.surface : pal.accent, 20, left ? 0.9 : 0.88)}${circle(x + 30, y + 23, 5, left ? pal.accent : '#ffffff', 0.9)}${circle(x + 48, y + 23, 5, left ? pal.accent : '#ffffff', 0.72)}${circle(x + 66, y + 23, 5, left ? pal.accent : '#ffffff', 0.55)}`;
  }).join('');
  return `${bubbles}
    ${rect(300, 400, 200, 120, pal.surface, 28, 0.92)}${rect(334, 426, 132, 62, pal.bg2, 18, 0.85)}
    ${circle(370, 457, 9, pal.accent)}${circle(430, 457, 9, pal.accent2)}
    ${line(400, 400, 400, 372, pal.accent, 4)}${circle(400, 364, 10, pal.accent2)}
    ${signalWaves(400, 350, pal, rng, 2)}`;
}

function sceneEnergy(pal, rng) {
  const panels = Array.from({ length: 3 }, (_, i) => {
    const x = 90 + i * 120;
    return `${polygon([[x, 250], [x + 96, 250], [x + 122, 330], [x + 24, 330]], pal.accent, 0.82)}${line(x + 32, 250, x + 56, 330, '#ffffff', 2, 0.4)}${line(x + 64, 250, x + 88, 330, '#ffffff', 2, 0.4)}${line(x + 14, 300, x + 108, 300, '#ffffff', 2, 0.4)}`;
  }).join('');
  return `${circle(650, 130, 52, pal.accent2, 0.85)}${Array.from({ length: 8 }, (_, i) => line(650 + Math.cos(i * Math.PI / 4) * 66, 130 + Math.sin(i * Math.PI / 4) * 66, 650 + Math.cos(i * Math.PI / 4) * 88, 130 + Math.sin(i * Math.PI / 4) * 88, pal.accent2, 4, 0.7)).join('')}
    ${panels}
    ${rect(440, 250, 220, 220, pal.surface, 22, 0.92)}${rect(468, 280, 164, 90, pal.bg2, 14, 0.85)}${dashboardBars(484, 300, 132, 56, pal, rng)}
    ${svgPath('M 552 386 L 522 430 L 548 430 L 528 478 L 582 414 L 554 414 L 578 386 Z', pal.accent2, pal.accent2, 0, 0.95)}
    ${rect(92, 400, 290, 70, pal.surface, 14, 0.86)}${dashboardBars(110, 418, 254, 34, pal, rng)}`;
}

function sceneEnvironment(pal, rng) {
  return `${circle(640, 128, 54, pal.accent2, 0.8)}
    ${polygon([[60, 340], [220, 190], [350, 340]], '#0f766e', 0.65)}${polygon([[250, 340], [430, 160], [610, 340]], '#115e59', 0.75)}
    ${svgPath('M 60 400 Q 220 360 400 400 T 760 400 L 760 560 L 60 560 Z', pal.accent, pal.accent, 0, 0.38)}
    ${svgPath('M 400 216 C 350 286 320 324 320 372 C 320 428 356 466 400 466 C 444 466 480 428 480 372 C 480 324 450 286 400 216 Z', pal.surface, pal.surface, 0, 0.88)}
    ${circle(400, 374, 42, pal.accent, 0.7)}${svgPath('M 356 364 Q 400 338 444 364', '#ffffff', 'none', 4, 0.8)}
    ${Array.from({ length: 3 }, (_, i) => {
      const x = 180 + i * 210;
      return `${line(x, 392, x, 470, pal.accent2, 5)}${node(x, 386, 12, pal, rng)}${signalWaves(x, 372, pal, rng, 2)}`;
    }).join('')}`;
}

function sceneWearable(pal, rng) {
  return `${rect(348, 70, 104, 120, pal.accent2, 28, 0.75)}${rect(348, 410, 104, 120, pal.accent2, 28, 0.75)}
    ${rect(270, 170, 260, 260, pal.surface, 54, 0.94)}${rect(292, 192, 216, 216, pal.bg2, 40, 0.92)}
    ${svgPath('M 316 300 L 352 300 L 370 266 L 392 340 L 414 292 L 436 300 L 490 300', pal.accent, 'none', 7)}
    ${svgPath('M 400 246 C 376 218 340 234 340 266 C 340 298 400 336 400 336 C 400 336 460 298 460 266 C 460 234 424 218 400 246 Z', pal.accent2, pal.accent2, 0, 0.92)}
    ${circle(330, 224, 8, pal.accent)}${circle(474, 224, 8, pal.accent2)}
    ${rect(110, 250, 120, 100, pal.surface, 16, 0.86)}${dashboardBars(126, 272, 88, 58, pal, rng)}`;
}

function sceneEye(pal, rng) {
  return `${ellipse(400, 300, 230, 130, pal.surface, 0.9)}
    ${circle(400, 300, 108, pal.accent, 0.8)}${circle(400, 300, 62, pal.bg1, 0.9)}${circle(400, 300, 26, '#020617', 0.95)}
    ${Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return svgPath(`M ${400 + Math.cos(a) * 108} ${300 + Math.sin(a) * 108} Q ${400 + Math.cos(a + 0.5) * 160} ${300 + Math.sin(a + 0.5) * 110}, ${400 + Math.cos(a + 1) * 210} ${300 + Math.sin(a + 1) * 70}`, pal.accent2, 'none', 3, 0.55);
    }).join('')}
    ${circle(458, 264, 30, pal.accent2, 0.95)}${circle(458, 264, 48, pal.accent2, 0.16)}
    ${line(400, 160, 400, 440, pal.accent2, 2, 0.4)}${line(250, 300, 550, 300, pal.accent2, 2, 0.4)}
    ${rect(108, 430, 180, 70, pal.surface, 14, 0.85)}${dashboardBars(126, 448, 144, 36, pal, rng)}`;
}

function sceneMedicalImage(pal, rng) {
  const lesionX = 430 + jitter(rng, -30, 30);
  return `${rect(130, 80, 540, 440, '#020617', 20, 0.88)}
    ${rect(190, 130, 420, 340, pal.surface, 14, 0.12)}
    ${ellipse(360, 290, 76, 132, pal.surface, 0.55)}${ellipse(470, 290, 76, 132, pal.surface, 0.55)}
    ${rect(400, 210, 16, 170, pal.surface, 8, 0.3)}
    ${svgPath('M 400 200 L 400 390 M 330 250 Q 360 330 330 390 M 470 250 Q 440 330 470 390', pal.accent, 'none', 3, 0.45)}
    ${circle(lesionX, 278, 34, pal.accent2, 0.9)}${circle(lesionX, 278, 58, pal.accent2, 0.16)}
    ${line(160, 300, 640, 300, pal.accent, 2, 0.35)}${line(400, 100, 400, 500, pal.accent, 2, 0.35)}
    ${rect(160, 104, 96, 8, pal.accent, 4)}${rect(160, 122, 60, 6, pal.accent2, 3)}`;
}

function sceneMechanical(pal, rng) {
  const gear = (cx, cy, r, teeth, fill) => {
    const teethSvg = Array.from({ length: teeth }, (_, i) => {
      const a = (i / teeth) * Math.PI * 2;
      return rect(cx + Math.cos(a) * (r + 6) - 7, cy + Math.sin(a) * (r + 6) - 7, 14, 14, fill, 3, 0.92);
    }).join('');
    return `${teethSvg}${circle(cx, cy, r, fill, 0.92)}${circle(cx, cy, r * 0.42, pal.bg2, 0.92)}${circle(cx, cy, r * 0.16, pal.surface, 0.95)}`;
  };
  const wave = Array.from({ length: 9 }, (_, i) => [90 + i * 78, 478 - Math.sin(i * 1.35 + rng()) * 34]).join(' ');
  return `${rect(60, 390, 680, 90, '#0f172a', 14, 0.78)}
    ${Array.from({ length: 7 }, (_, i) => rect(88 + i * 92, 410, 64, 46, pal.surface, 6, 0.56)).join('')}
    ${gear(288, 250, 92, 12, pal.accent)}
    ${gear(470, 296, 62, 10, pal.accent2)}
    ${line(288, 250, 470, 296, pal.surface, 10, 0.55)}
    ${rect(560, 150, 140, 110, pal.surface, 16, 0.9)}${circle(630, 205, 30, pal.accent, 0.9)}${circle(630, 205, 12, pal.bg2, 0.9)}
    ${line(630, 260, 630, 330, pal.accent2, 6)}${node(630, 334, 11, pal, rng)}
    ${svgPath(`M ${wave}`, pal.surface, 'none', 5, 0.9)}
    ${rect(96, 120, 160, 84, pal.surface, 14, 0.88)}${dashboardBars(114, 144, 124, 44, pal, rng)}
    ${signalWaves(630, 138, pal, rng, 2)}`;
}

function sceneRobotics(pal, rng) {
  return `${rect(60, 430, 680, 70, '#0f172a', 12, 0.75)}
    ${Array.from({ length: 7 }, (_, i) => rect(90 + i * 90, 450, 62, 30, pal.surface, 6, 0.7)).join('')}
    ${line(210, 380, 210, 250, pal.accent, 18)}${circle(210, 250, 30, pal.accent2)}
    ${line(210, 250, 340, 300, pal.accent, 16)}${circle(340, 300, 26, pal.accent2)}
    ${line(340, 300, 470, 220, pal.accent, 14)}${circle(470, 220, 22, pal.accent2)}
    ${svgPath('M 470 220 L 514 196 M 470 220 L 516 238', pal.surface, 'none', 8)}
    ${rect(520, 180, 92, 78, pal.surface, 14, 0.9)}${circle(566, 219, 18, pal.accent, 0.9)}
    ${Array.from({ length: 3 }, (_, i) => circle(150 + i * 40, 500, 10, pal.accent2, 0.9)).join('')}
    ${rect(90, 120, 180, 90, pal.surface, 16, 0.86)}${dashboardBars(110, 144, 140, 48, pal, rng)}`;
}

function sceneDrone(pal, rng) {
  const rotors = [[250, 210], [550, 210], [250, 390], [550, 390]];
  return `${rotors.map(([x, y]) => `${line(x, y, 400, 300, pal.accent, 10, 0.85)}${ellipse(x, y, 62, 16, pal.accent2, 0.85)}${circle(x, y, 12, pal.surface)}`).join('')}
    ${rect(320, 250, 160, 100, pal.surface, 24, 0.95)}${circle(400, 300, 28, pal.accent, 0.9)}${circle(400, 300, 12, pal.bg1)}
    ${svgPath('M 386 350 L 386 382 L 414 382 L 414 350', pal.accent2)}${rect(372, 376, 56, 24, pal.bg1, 8, 0.9)}
    ${line(400, 400, 400, 520, pal.accent, 3, 0.4)}${ellipse(400, 520, 120, 34, pal.accent, 0.18)}
    ${Array.from({ length: 6 }, (_, i) => line(120 + i * 110, 450, 200 + i * 90, 410, pal.accent2, 2, 0.25)).join('')}`;
}

function sceneEducation(pal, rng) {
  return `${svgPath('M 400 130 L 620 220 L 400 310 L 180 220 Z', pal.accent, pal.accent, 0, 0.9)}
    ${svgPath('M 400 310 L 400 410 M 280 258 L 280 344 Q 340 376 400 400 M 520 258 L 520 344 Q 460 376 400 400', pal.accent2, 'none', 8)}
    ${line(628, 230, 628, 320, pal.accent2, 6)}${circle(628, 332, 12, pal.accent2)}
    ${Array.from({ length: 4 }, (_, i) => rect(150 + i * 70, 430 + i * 6, 56, 70, i % 2 ? pal.accent2 : pal.accent, 8, 0.85)).join('')}
    ${rect(480, 400, 210, 110, pal.surface, 16, 0.88)}${dashboardBars(500, 424, 170, 62, pal, rng)}
    ${circle(660, 140, 34, pal.accent2, 0.8)}${signalWaves(660, 128, pal, rng, 2)}`;
}

function sceneLogistics(pal, rng) {
  const boxes = Array.from({ length: 9 }, (_, i) => {
    const x = 110 + (i % 3) * 190;
    const y = 160 + Math.floor(i / 3) * 120;
    return `${rect(x, y, 120, 86, i % 2 ? pal.accent : pal.accent2, 8, 0.85)}${line(x + 60, y, x + 60, y + 86, '#ffffff', 2, 0.35)}${rect(x + 16, y + 24, 40, 6, '#ffffff', 3, 0.6)}`;
  }).join('');
  return `${rect(80, 120, 640, 400, pal.surface, 20, 0.12)}${boxes}
    ${Array.from({ length: 3 }, (_, i) => line(80, 240 + i * 120, 720, 240 + i * 120, '#ffffff', 3, 0.25)).join('')}
    ${rect(520, 440, 170, 70, pal.surface, 12, 0.9)}${Array.from({ length: 8 }, (_, i) => rect(536 + i * 18, 458, 6, 34, pal.bg2, 0, 0.6)).join('')}
    ${svgPath('M 120 500 Q 300 420 460 500', pal.accent2, 'none', 4, 0.7)}${circle(460, 500, 9, pal.accent2)}`;
}

function sceneWeather(pal, rng) {
  return `${circle(620, 140, 56, pal.accent2, 0.9)}${Array.from({ length: 10 }, (_, i) => line(620 + Math.cos(i * Math.PI / 5) * 68, 140 + Math.sin(i * Math.PI / 5) * 68, 620 + Math.cos(i * Math.PI / 5) * 92, 140 + Math.sin(i * Math.PI / 5) * 92, pal.accent2, 4, 0.75)).join('')}
    ${ellipse(300, 210, 120, 62, pal.surface, 0.9)}${ellipse(230, 190, 70, 58, pal.surface, 0.9)}${ellipse(340, 178, 84, 66, pal.surface, 0.9)}
    ${Array.from({ length: 7 }, (_, i) => svgPath(`M ${210 + i * 34} 262 L ${196 + i * 34} 332`, pal.accent, 'none', 6)).join('')}
    ${rect(110, 390, 160, 90, pal.surface, 14, 0.85)}${dashboardBars(128, 414, 124, 44, pal, rng)}
    ${line(600, 260, 600, 470, pal.accent, 6)}${Array.from({ length: 3 }, (_, i) => line(600, 300 + i * 50, 690, 280 + i * 50, pal.accent2, 4, 0.8)).join('')}${node(600, 254, 12, pal, rng)}`;
}

function sceneAudio(pal, rng) {
  const bars = Array.from({ length: 22 }, (_, i) => {
    const h = 30 + Math.abs(Math.sin(i * 0.7 + rng())) * 170;
    return rect(70 + i * 30, 300 - h / 2, 16, h, i % 3 ? pal.accent : pal.accent2, 8, 0.9);
  }).join('');
  return `${circle(400, 180, 58, pal.surface, 0.9)}${rect(374, 210, 52, 120, pal.surface, 24, 0.9)}${ellipse(400, 330, 62, 18, pal.surface, 0.9)}
    ${bars}
    ${Array.from({ length: 3 }, (_, i) => svgPath(`M ${260 - i * 40} ${140 + i * 26} Q 400 ${60 - i * 30}, ${540 + i * 40} ${140 + i * 26}`, pal.accent2, 'none', 3, 0.5)).join('')}
    ${rect(300, 420, 200, 70, pal.surface, 14, 0.85)}${svgPath('M 330 455 Q 400 420 470 455', pal.accent, 'none', 6)}`;
}

function sceneDocument(pal, rng) {
  return `${rect(230, 110, 300, 380, pal.surface, 18, 0.94)}${rect(260, 140, 240, 320, pal.bg2, 12, 0.1)}
    ${Array.from({ length: 7 }, (_, i) => rect(286, 172 + i * 38, 120 + rng() * 90, 10, pal.bg2, 5, 0.42)).join('')}
    ${circle(510, 360, 74, 'none', 1, pal.accent, 10)}${line(566, 416, 640, 490, pal.accent, 14)}
    ${rect(96, 220, 120, 160, pal.accent2, 14, 0.75)}${rect(112, 244, 88, 10, '#ffffff', 5, 0.7)}${rect(112, 270, 64, 8, '#ffffff', 4, 0.5)}
    ${circle(150, 350, 28, pal.accent, 0.9)}`;
}

function sceneAnalytics(pal, rng) {
  const linePoints = Array.from({ length: 7 }, (_, i) => [140 + i * 85, 400 - rng() * 190]);
  return `${card(90, 110, 240, 160, pal, rng)}${dashboardBars(116, 150, 188, 90, pal, rng)}
    ${card(360, 110, 350, 160, pal, rng)}${svgPath(linePoints.map((p, i) => `${i ? 'L' : 'M'} ${p[0]} ${p[1]}`).join(' '), pal.accent, 'none', 7)}
    ${linePoints.map((p) => circle(p[0], p[1], 7, pal.accent2)).join('')}
    ${card(90, 300, 300, 190, pal, rng)}${circle(240, 395, 64, 'none', 1, pal.accent, 24)}${svgPath('M 240 331 A 64 64 0 0 1 296 420', pal.accent2, 'none', 24)}
    ${card(420, 300, 290, 190, pal, rng)}${Array.from({ length: 5 }, (_, i) => rect(448 + i * 48, 420 - rng() * 80, 30, 80 + rng() * 80, i % 2 ? pal.accent2 : pal.accent, 6, 0.85)).join('')}`;
}

function sceneSmartHome(pal, rng) {
  return `${polygon([[400, 140], [680, 340], [120, 340]], pal.accent, pal.accent, 0, 0.85)}
    ${rect(170, 340, 460, 180, pal.surface, 16, 0.9)}${rect(360, 400, 80, 120, pal.bg2, 10, 0.65)}
    ${rect(210, 380, 90, 72, pal.accent2, 10, 0.8)}${rect(500, 380, 90, 72, pal.accent, 10, 0.8)}
    ${signalWaves(400, 250, pal, rng, 3)}
    ${circle(640, 130, 34, pal.accent2, 0.8)}${svgPath('M 640 108 Q 620 132 640 154 Q 660 132 640 108', pal.surface, 'none', 5)}
    ${rect(90, 430, 100, 80, pal.surface, 12, 0.86)}${dashboardBars(104, 452, 72, 40, pal, rng)}`;
}

function sceneConstruction(pal, rng) {
  return `${rect(150, 250, 190, 240, pal.surface, 8, 0.85)}${rect(370, 170, 190, 320, pal.surface, 8, 0.85)}${rect(590, 300, 120, 190, pal.surface, 8, 0.85)}
    ${Array.from({ length: 4 }, (_, i) => Array.from({ length: 3 }, (_, j) => circle(190 + j * 50, 290 + i * 50, 10, pal.accent, 0.85)).join('')).join('')}
    ${Array.from({ length: 5 }, (_, i) => Array.from({ length: 3 }, (_, j) => circle(410 + j * 50, 210 + i * 55, 10, pal.accent2, 0.85)).join('')).join('')}
    ${line(120, 180, 700, 180, pal.accent, 10)}${line(420, 60, 420, 180, pal.accent, 8)}${line(420, 60, 660, 60, pal.accent, 8)}
    ${svgPath('M 470 240 L 500 280 L 476 316 L 512 352', '#ef4444', 'none', 6, 0.9)}
    ${circle(640, 470, 56, pal.accent2, 0.85)}${svgPath('M 594 470 Q 640 410 686 470', pal.surface, 'none', 10)}`;
}

function sceneThermal(pal, rng) {
  const rings = Array.from({ length: 5 }, (_, i) => circle(400, 300, 70 + i * 42, i % 2 ? pal.accent2 : pal.accent, 0.16 - i * 0.02)).join('');
  return `${rings}${circle(400, 300, 92, pal.surface, 0.88)}${circle(400, 300, 62, pal.bg2, 0.9)}
    ${Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return rect(392 + Math.cos(a) * 74, 292 + Math.sin(a) * 74, 16, 16, pal.accent, 4, 0.9);
    }).join('')}
    ${circle(400, 300, 30, pal.accent2, 0.95)}${circle(400, 300, 12, pal.surface)}
    ${rect(100, 430, 190, 70, pal.surface, 14, 0.85)}${dashboardBars(118, 450, 154, 36, pal, rng)}
    ${rect(510, 430, 190, 70, pal.surface, 14, 0.85)}${svgPath('M 530 466 Q 604 420 678 466', pal.accent2, 'none', 6)}`;
}

function sceneIot(pal, rng) {
  const traces = Array.from({ length: 8 }, (_, i) => `${line(160, 170 + i * 38, 300 + rng() * 80, 170 + i * 38, pal.accent, 3, 0.5)}${circle(310 + rng() * 80, 170 + i * 38, 5, pal.accent2)}`).join('');
  return `${rect(100, 110, 600, 380, pal.surface, 24, 0.12)}${traces}
    ${rect(320, 220, 180, 160, pal.bg2, 18, 0.92)}${rect(350, 250, 120, 70, pal.accent, 10, 0.8)}
    ${Array.from({ length: 4 }, (_, i) => rect(344 + i * 34, 344, 20, 20, pal.accent2, 4, 0.9)).join('')}
    ${Array.from({ length: 4 }, (_, i) => line(320, 250 + i * 34, 280, 250 + i * 34, pal.accent, 5)).join('')}
    ${Array.from({ length: 4 }, (_, i) => line(500, 250 + i * 34, 540, 250 + i * 34, pal.accent, 5)).join('')}
    ${signalWaves(410, 200, pal, rng, 3)}
    ${rect(600, 180, 100, 90, pal.surface, 12, 0.85)}${circle(650, 225, 22, pal.accent2, 0.9)}`;
}

function sceneManagement(pal, rng) {
  const cylinders = Array.from({ length: 3 }, (_, i) => {
    const x = 120 + i * 86;
    return `${ellipse(x, 220, 36, 12, pal.accent, 0.9)}${rect(x - 36, 220, 72, 110, pal.accent, 0, 0.85)}${ellipse(x, 330, 36, 12, pal.accent, 0.9)}${ellipse(x, 220, 36, 9, pal.surface, 0.7)}`;
  }).join('');
  return `${cylinders}
    ${card(390, 130, 300, 180, pal, rng)}${Array.from({ length: 4 }, (_, i) => rect(414, 160 + i * 34, 252, 8, i % 2 ? pal.accent : pal.accent2, 4, 0.55)).join('')}
    ${card(120, 380, 560, 130, pal, rng)}${Array.from({ length: 5 }, (_, i) => rect(150 + i * 100, 414, 72, 66, i % 2 ? pal.accent2 : pal.accent, 8, 0.75)).join('')}`;
}

function sceneFinance(pal, rng) {
  const pts = Array.from({ length: 8 }, (_, i) => [110 + i * 82, 380 - rng() * 200]);
  return `${svgPath('M 150 310 L 400 170 L 650 310 Z', pal.surface, pal.surface, 0, 0.24)}
    ${Array.from({ length: 5 }, (_, i) => rect(180 + i * 90, 220, 46, 90, pal.accent, 6, 0.8)).join('')}
    ${pts.map((p) => circle(p[0], p[1], 7, pal.accent2)).join('')}
    ${svgPath(pts.map((p, i) => `${i ? 'L' : 'M'} ${p[0]} ${p[1]}`).join(' '), pal.accent2, 'none', 6)}
    ${Array.from({ length: 3 }, (_, i) => `${ellipse(220 + i * 160, 470, 50, 16, pal.accent, 0.9)}${rect(170 + i * 160, 430, 100, 40, pal.accent, 0, 0.85)}${ellipse(220 + i * 160, 430, 50, 16, pal.accent, 0.9)}`).join('')}`;
}

function sceneSports(pal, rng) {
  return `${circle(400, 210, 42, pal.accent2, 0.95)}
    ${svgPath('M 380 252 L 356 330 L 390 356 M 420 252 L 452 318 L 490 328 M 380 272 L 440 292', pal.surface, 'none', 14)}
    ${svgPath('M 356 330 L 310 400 M 390 356 L 400 430 M 490 328 L 540 390', pal.accent, 'none', 12)}
    ${Array.from({ length: 5 }, (_, i) => line(120 + i * 20, 180 + i * 26, 260 + i * 20, 180 + i * 26, pal.accent, 5, 0.45)).join('')}
    ${circle(620, 400, 72, pal.surface, 0.9)}${circle(620, 400, 56, pal.bg2, 0.8)}${line(620, 400, 620, 362, pal.accent2, 5)}${circle(620, 400, 6, pal.accent2)}
    ${rect(90, 440, 220, 70, pal.surface, 14, 0.85)}${dashboardBars(112, 460, 176, 34, pal, rng)}`;
}

function sceneFood(pal, rng) {
  return `${circle(400, 310, 190, pal.surface, 0.92)}${circle(400, 310, 150, pal.surface, 0.25)}
    ${Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return ellipse(400 + Math.cos(a) * 96, 310 + Math.sin(a) * 96, 42, 28, i % 2 ? pal.accent : pal.accent2, 0.85, `rotate(${i * 45} ${400 + Math.cos(a) * 96} ${310 + Math.sin(a) * 96})`);
    }).join('')}
    ${circle(400, 310, 52, pal.accent2, 0.9)}
    ${rect(110, 120, 180, 90, pal.surface, 14, 0.85)}${dashboardBars(130, 146, 140, 44, pal, rng)}
    ${rect(520, 120, 180, 90, pal.surface, 14, 0.85)}${circle(610, 165, 32, pal.accent, 0.85)}`;
}

function sceneAbstract(pal, rng) {
  const nodes = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2 + rng();
    return [400 + Math.cos(a) * jitter(rng, 130, 220), 300 + Math.sin(a) * jitter(rng, 100, 180)];
  });
  return `${nodes.map((p, i) => {
    const next = nodes[(i + 2) % nodes.length];
    return line(p[0], p[1], next[0], next[1], pal.accent, 3, 0.5);
  }).join('')}${nodes.map((p, i) => node(p[0], p[1], i % 3 === 0 ? 16 : 10, pal, rng)).join('')}
    ${circle(400, 300, 92, pal.accent2, 0.16)}${circle(400, 300, 54, pal.surface, 0.85)}${circle(400, 300, 24, pal.accent, 0.95)}
    ${rect(110, 430, 180, 70, pal.surface, 14, 0.8)}${dashboardBars(128, 448, 144, 36, pal, rng)}`;
}

const RENDERERS = {
  agriculture: sceneAgriculture,
  mri: sceneMri,
  traffic: sceneTraffic,
  blockchain: sceneBlockchain,
  biometric: sceneBiometric,
  cybersecurity: sceneCybersecurity,
  healthcare: sceneHealthcare,
  chatbot: sceneChatbot,
  energy: sceneEnergy,
  environment: sceneEnvironment,
  wearable: sceneWearable,
  eye: sceneEye,
  medicalImage: sceneMedicalImage,
  mechanical: sceneMechanical,
  robotics: sceneRobotics,
  drone: sceneDrone,
  education: sceneEducation,
  logistics: sceneLogistics,
  weather: sceneWeather,
  audio: sceneAudio,
  document: sceneDocument,
  analytics: sceneAnalytics,
  smartHome: sceneSmartHome,
  construction: sceneConstruction,
  thermal: sceneThermal,
  iot: sceneIot,
  management: sceneManagement,
  finance: sceneFinance,
  sports: sceneSports,
  food: sceneFood,
  abstract: sceneAbstract,
};

function buildSvg(project, seed) {
  const rng = rngFor(seed);
  const pal = PALETTES[seed % PALETTES.length];
  const type = sceneTypeFor(project);
  const renderer = RENDERERS[type] || sceneAbstract;
  const accentShift = Math.floor(jitter(rng, 0, 40));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" role="img">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${pal.bg1}"/>
      <stop offset="100%" stop-color="${pal.bg2}"/>
    </linearGradient>
    <radialGradient id="halo" cx="50%" cy="45%" r="60%">
      <stop offset="0%" stop-color="${pal.glow}" stop-opacity="0.42"/>
      <stop offset="100%" stop-color="${pal.glow}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#ffffff" stroke-opacity="0.055" stroke-width="1"/>
    </pattern>
    <filter id="soft"><feGaussianBlur stdDeviation="18"/></filter>
  </defs>
  <rect width="800" height="600" fill="url(#bg)"/>
  <rect width="800" height="600" fill="url(#grid)"/>
  <circle cx="${jitter(rng, 120, 680).toFixed(1)}" cy="${jitter(rng, 100, 500).toFixed(1)}" r="${jitter(rng, 180, 300).toFixed(1)}" fill="url(#halo)"/>
  ${renderer(pal, rng)}
  <rect x="18" y="18" width="764" height="564" rx="26" fill="none" stroke="#ffffff" stroke-opacity="0.12" stroke-width="2"/>
  <circle cx="${700 - accentShift}" cy="${520 - accentShift / 2}" r="5" fill="${pal.accent}" fill-opacity="0.8"/>
</svg>`;
}

function sha256(content) {
  return crypto.createHash('sha256').update(content).digest('hex');
}

function imageUrlFor(id) {
  return `${PUBLIC_IMAGE_PREFIX}/project-${id}${EXTENSION}`;
}

function generateLocalProjectImage(project, options = {}) {
  ensureDir();
  const fileName = options.fileName || `project-${project.id || Date.now()}${EXTENSION}`;
  const target = path.join(PROJECT_IMAGE_DIR, fileName);
  const baseSeed = options.seed ?? (project.id && /^\d+$/.test(String(project.id)) ? Number(project.id) : hashString(String(project.title || 'project')) % 1000000);
  const usedHashes = options.usedHashes || new Set();

  let seed = baseSeed;
  let svg = buildSvg(project, seed);
  let hash = sha256(svg);
  let attempts = 0;
  while (usedHashes.has(hash) && attempts < 8) {
    attempts += 1;
    seed = baseSeed + attempts * 7919;
    svg = buildSvg(project, seed);
    hash = sha256(svg);
  }
  if (usedHashes.has(hash)) {
    throw new Error(`Unable to create a unique image for "${project.title || 'project'}"`);
  }

  const temporary = `${target}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(temporary, svg, 'utf8');
  fs.renameSync(temporary, target);

  return {
    fileName,
    filePath: target,
    publicUrl: `${PUBLIC_IMAGE_PREFIX}/${fileName}`,
    hash,
    bytes: Buffer.byteLength(svg),
    prompt: `Local title-matched ${sceneTypeFor(project)} illustration: ${project.title || 'project'}`,
    seed,
    type: sceneTypeFor(project),
  };
}

function readExistingImage(fileName) {
  const target = path.join(PROJECT_IMAGE_DIR, fileName);
  if (!fs.existsSync(target)) return null;
  const content = fs.readFileSync(target, 'utf8');
  if (!content.includes('<svg') || !content.includes('</svg>')) return null;
  return { filePath: target, hash: sha256(content), bytes: Buffer.byteLength(content) };
}

module.exports = {
  PROJECT_IMAGE_DIR,
  PUBLIC_IMAGE_PREFIX,
  EXTENSION,
  ensureDir,
  generateLocalProjectImage,
  imageUrlFor,
  readExistingImage,
  sha256,
  buildSvg,
  sceneTypeFor,
};
