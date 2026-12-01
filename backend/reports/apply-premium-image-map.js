// Applies an already-generated project-image-map.json to the database and fallback data.
// Safe to run repeatedly; useful if generation finished before MySQL was available.

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const fs = require('fs');
const path = require('path');
const pool = require('../db');

const ROOT = path.join(__dirname, '..', '..');
const MAP_FILE = path.join(__dirname, 'project-image-map.json');
const FALLBACK_FILE = path.join(ROOT, 'frontend', 'src', 'data', 'fallback.js');

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function withRetry(label, operation) {
  for (let attempt = 1; attempt <= 24; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (attempt === 24) throw error;
      console.log(`${label}: database unavailable (${error.message}). Waiting 15s; retry ${attempt + 1}.`);
      await wait(15000);
    }
  }
  return null;
}

async function main() {
  const map = JSON.parse(fs.readFileSync(MAP_FILE, 'utf8'));
  const entries = Object.values(map.projects).sort((a, b) => a.id - b.id);
  let synced = 0;

  for (const entry of entries) {
    await withRetry(`Project ${entry.id}`, () =>
      pool.execute('UPDATE projects SET image_url = ? WHERE id = ?', [entry.url, entry.id]));
    synced += 1;
  }

  let source = fs.readFileSync(FALLBACK_FILE, 'utf8');
  let fallbackChanges = 0;
  for (const entry of entries) {
    const pattern = new RegExp(`(id:\\s*${entry.id},[^\\n]*?image_url:\\s*')[^']+(')`);
    if (pattern.test(source)) {
      source = source.replace(pattern, `$1${entry.url}$2`);
      fallbackChanges += 1;
    }
  }
  if (fallbackChanges) fs.writeFileSync(FALLBACK_FILE, source);

  map.db_synced_at = new Date().toISOString();
  fs.writeFileSync(MAP_FILE, `${JSON.stringify(map, null, 2)}\n`);
  console.log(`Applied ${synced} image URLs to the database and ${fallbackChanges} fallback references.`);
}

main()
  .then(() => pool.end())
  .catch(async (error) => {
    console.error('Apply failed:', error);
    try { await pool.end(); } catch (_) { /* ignore */ }
    process.exit(1);
  });
