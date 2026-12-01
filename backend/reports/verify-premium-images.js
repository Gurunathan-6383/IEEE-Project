// Verifies that every live project has one unique, correctly mapped premium WebP cover.

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');
const pool = require('../db');

const ROOT = path.join(__dirname, '..', '..');
const IMAGE_DIR = path.join(ROOT, 'frontend', 'public', 'images', 'projects');
const MAP_FILE = path.join(__dirname, 'project-image-map.json');
const FALLBACK_FILE = path.join(ROOT, 'frontend', 'src', 'data', 'fallback.js');
const EXPECTED_WIDTH = 1280;
const EXPECTED_HEIGHT = 720;

const failures = [];
const expect = (condition, message) => {
  if (!condition) failures.push(message);
};

async function main() {
  expect(fs.existsSync(MAP_FILE), 'Project image map is missing');
  const map = fs.existsSync(MAP_FILE) ? JSON.parse(fs.readFileSync(MAP_FILE, 'utf8')) : { projects: {} };
  const entries = Object.values(map.projects || {});

  const [[counts]] = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM projects) AS projects,
      (SELECT COUNT(*) FROM students) AS students,
      (SELECT COUNT(*) FROM orders) AS orders,
      (SELECT COUNT(*) FROM order_items) AS order_items
  `);

  const [projects] = await pool.query(`
    SELECT p.id, p.title, p.image_url, p.price, p.created_at,
           d.name AS department_name, dm.name AS domain_name
    FROM projects p
    JOIN departments d ON d.id = p.department_id AND d.category_id = p.category_id
    JOIN domains dm ON dm.id = p.domain_id AND dm.department_id = p.department_id
    ORDER BY p.id ASC
  `);

  console.log(`Database projects: ${projects.length}`);
  console.log(`Mapped premium images: ${entries.length}`);
  console.log(`Preserved records: students=${counts.students}, orders=${counts.orders}, order_items=${counts.order_items}`);

  expect(counts.projects === 427, `Expected 427 projects, found ${counts.projects}`);
  expect(counts.students === 1, `Expected 1 student record, found ${counts.students}`);
  expect(counts.orders === 1, `Expected 1 order, found ${counts.orders}`);
  expect(counts.order_items === 1, `Expected 1 order item, found ${counts.order_items}`);
  expect(entries.length === projects.length, `Map has ${entries.length} entries but database has ${projects.length} projects`);

  const hashes = new Map();
  const prompts = new Set();
  let checked = 0;

  for (const project of projects) {
    const entry = map.projects[project.id];
    expect(Boolean(entry), `Project ${project.id} has no image map entry`);
    if (!entry) continue;

    expect(entry.url === project.image_url, `Project ${project.id} DB URL does not match map`);
    expect(/^\/images\/projects\/project-\d+-.+\.webp$/.test(project.image_url), `Project ${project.id} has an invalid image URL: ${project.image_url}`);
    expect(!project.image_url.endsWith('.svg'), `Project ${project.id} still points to an SVG`);
    expect(entry.title === project.title, `Project ${project.id} title mismatch in map`);
    expect(entry.prompt.includes(project.title), `Project ${project.id} prompt does not include the exact title`);

    const filePath = path.join(IMAGE_DIR, entry.filename);
    expect(fs.existsSync(filePath), `Project ${project.id} image file is missing: ${entry.filename}`);
    if (!fs.existsSync(filePath)) continue;

    const buffer = fs.readFileSync(filePath);
    const metadata = await sharp(buffer).metadata();
    expect(metadata.format === 'webp', `Project ${project.id} is not WebP`);
    expect(metadata.width === EXPECTED_WIDTH && metadata.height === EXPECTED_HEIGHT, `Project ${project.id} dimensions are ${metadata.width}x${metadata.height}`);
    expect(buffer.length >= 10000 && buffer.length <= 2 * 1024 * 1024, `Project ${project.id} image size is unusual: ${buffer.length} bytes`);

    const hash = crypto.createHash('sha256').update(buffer).digest('hex');
    expect(hash === entry.sha256, `Project ${project.id} hash does not match map`);
    if (hashes.has(hash)) failures.push(`Duplicate image hash shared by projects ${hashes.get(hash)} and ${project.id}`);
    else hashes.set(hash, project.id);
    prompts.add(entry.prompt);
    checked += 1;
  }

  expect(prompts.size === checked, `Prompts are not unique (${prompts.size} unique for ${checked} images)`);
  expect(hashes.size === checked, `Images are not unique (${hashes.size} unique for ${checked} images)`);

  // Live API must expose the same cover URLs as the database.
  try {
    const response = await fetch('http://localhost:4001/api/projects?limit=500');
    const data = await response.json();
    const apiProjects = Array.isArray(data.projects) ? data.projects : [];
    expect(response.ok, `API returned HTTP ${response.status}`);
    expect(apiProjects.length === projects.length, `API returned ${apiProjects.length} projects, database has ${projects.length}`);
    const byId = new Map(apiProjects.map((item) => [Number(item.id), item]));
    for (const project of projects) {
      expect(byId.get(project.id)?.image_url === project.image_url, `API image URL mismatch for project ${project.id}`);
    }
    console.log(`API projects checked: ${apiProjects.length}`);
  } catch (error) {
    failures.push(`Unable to verify API responses: ${error.message}`);
  }

  // Offline fallback data must not reintroduce old SVG covers.
  const fallbackSource = fs.readFileSync(FALLBACK_FILE, 'utf8');
  const fallbackUrls = [...fallbackSource.matchAll(/image_url:\s*'([^']+)'/g)].map((match) => match[1]);
  const fallbackIds = [...fallbackSource.matchAll(/id:\s*(\d+),/g)].map((match) => Number(match[1]));
  expect(fallbackUrls.every((url) => url.endsWith('.webp')), 'Offline fallback still contains non-WebP image URLs');
  for (const id of fallbackIds) {
    expect(map.projects[id]?.url === fallbackUrls[fallbackIds.indexOf(id)], `Offline fallback image mismatch for project ${id}`);
  }

  const missing = projects.filter((project) => !map.projects[project.id] || !fs.existsSync(path.join(IMAGE_DIR, map.projects[project.id].filename)));
  const oldSvg = projects.filter((project) => /\.svg(?:\?|$)/i.test(String(project.image_url || '')));

  console.log('--- SUMMARY ---');
  console.log(`Projects processed: ${projects.length}`);
  console.log(`Unique images generated and installed: ${hashes.size}`);
  console.log(`Projects still using old SVG images: ${oldSvg.length}`);
  console.log(`Projects missing images: ${missing.length}`);
  if (missing.length) console.log(`Missing project IDs: ${missing.map((item) => item.id).join(', ')}`);

  if (failures.length) {
    console.error(`VERIFICATION FAILED (${failures.length} issues):`);
    failures.slice(0, 50).forEach((message) => console.error(`- ${message}`));
    process.exitCode = 1;
  } else {
    console.log('PREMIUM IMAGE VERIFICATION PASSED');
  }
}

main()
  .then(() => pool.end())
  .catch(async (error) => {
    console.error('Verification error:', error);
    try { await pool.end(); } catch (_) { /* ignore */ }
    process.exit(1);
  });
