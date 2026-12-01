// Queries Crossref for IEEE-published papers related to each IEEE 2026 project.
// This script never guesses metadata: every accepted reference comes from Crossref.
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'ieee-2026-projects.json');
const OUT_FILE = path.join(__dirname, '..', 'data', 'ieee-2026-references.json');
const USER_AGENT = 'IEEE-Projects-Madurai-Reference-Verifier/1.0 (mailto:admin@s3technologies.in)';
const ACCEPT_SCORE = 0.34;
// Manually curated after reviewing Crossref candidates: the closest match was
// not defensible for these exact concepts, so no reference is claimed.
const FORCE_UNAVAILABLE = new Set([
  'IEEE_CSE_12', 'IEEE_CIVIL_06', 'IEEE_CIVIL_10', 'IEEE_MECH_04', 'IEEE_CYBER_07',
]);

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'for', 'and', 'of', 'using', 'with', 'based', 'system', 'systems',
  'to', 'in', 'on', 'by', 'from', 'via', 'approach', 'method', 'design', 'implementation',
]);

function tokens(value) {
  return (String(value || '').toLowerCase().match(/[a-z0-9]+/g) || [])
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function similarity(left, right) {
  const a = new Set(tokens(left));
  const b = new Set(tokens(right));
  if (!a.size || !b.size) return 0;
  let matches = 0;
  for (const word of a) if (b.has(word)) matches += 1;
  return matches / Math.min(a.size, b.size);
}

function cleanTitle(value) {
  return String(value || '').replace(/&amp;/g, '&').trim();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function queryCrossref(title) {
  const query = encodeURIComponent(title);
  const url = `https://api.crossref.org/works?query.bibliographic=${query}&filter=prefix:10.1109&rows=6&select=DOI,title,published,container-title,publisher,URL`;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (response.ok) {
      const payload = await response.json();
      return (payload.message?.items || []).map((item) => ({
        title: cleanTitle(item.title?.[0] || ''),
        year: item.published?.['date-parts']?.[0]?.[0] || null,
        venue: cleanTitle(item['container-title']?.[0] || 'IEEE'),
        doi: item.DOI,
        url: item.URL,
      }));
    }

    if (response.status !== 429) throw new Error(`Crossref returned HTTP ${response.status}`);
    const retryAfter = Number(response.headers.get('retry-after'));
    const delay = Number.isFinite(retryAfter) && retryAfter > 0
      ? retryAfter * 1000
      : 1500 * (attempt + 1);
    await sleep(delay);
  }

  throw new Error('Crossref rate limit persisted after 5 attempts');
}

async function main() {
  const projects = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  const output = {};

  for (const project of projects) {
    let candidates = [];
    try {
      candidates = await queryCrossref(project.title);
    } catch (error) {
      console.error(`${project.code}: ${error.message}`);
    }

    const scored = candidates
      .map((item) => ({ ...item, score: Number(similarity(project.title, item.title).toFixed(2)) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    const best = scored[0];
    const accepted = Boolean(
      best && best.score >= ACCEPT_SCORE && best.doi && best.year <= 2026
      && !FORCE_UNAVAILABLE.has(project.code),
    );
    output[project.code] = {
      project_title: project.title,
      status: accepted ? 'verified' : 'unavailable',
      source: 'Crossref IEEE DOI prefix 10.1109',
      checked_at: new Date().toISOString(),
      selected: accepted ? best : null,
      ...(FORCE_UNAVAILABLE.has(project.code)
        ? { curated_reason: 'Closest Crossref match was not a defensible match for this exact project concept.' }
        : {}),
      candidates: scored,
    };
    console.log(`${project.code}: ${accepted ? `verified ${best.doi} (${best.score})` : 'unavailable'}`);
    await sleep(1200);
  }

  fs.writeFileSync(OUT_FILE, `${JSON.stringify(output, null, 2)}\n`);
  const verified = Object.values(output).filter((entry) => entry.status === 'verified').length;
  console.log(`Wrote ${OUT_FILE}`);
  console.log(`Verified ${verified}/${projects.length}; unavailable ${projects.length - verified}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
