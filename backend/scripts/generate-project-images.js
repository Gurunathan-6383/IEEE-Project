require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const {
  PROJECT_IMAGE_DIR,
  ensureDir,
  generateLocalProjectImage,
  imageUrlFor,
  readExistingImage,
} = require('../lib/local-image-generator');
function databaseConfig() {
  return {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ieee_projects_madurai_new',
    namedPlaceholders: true,
  };
}
function argumentValue(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}
async function main() {
  const force = process.argv.includes('--force');
  const parsedLimit = Number(argumentValue('--limit', '0'));
  const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.floor(parsedLimit) : 0;
  const concurrency = Math.max(1, Math.min(4, Number(process.env.IMAGE_CONCURRENCY || 2)));
  const connection = await mysql.createConnection(databaseConfig());
  ensureDir();         
  let [projects] = await connection.query(`
    SELECT p.id, p.title, p.technology, p.image_url,
           d.name AS domain_name, dept.name AS department_name, c.name AS category_name
    FROM projects p
    LEFT JOIN domains d ON d.id = p.domain_id
    LEFT JOIN departments dept ON dept.id = p.department_id
    LEFT JOIN categories c ON c.id = p.category_id
    ORDER BY p.id ASC
  `);
  if (!projects.length) {
    await connection.end();
    throw new Error('No projects found in the database');
  }
  if (limit) projects = projects.slice(0, limit);
  const usedHashes = new Map();
  for (const entry of fs.readdirSync(PROJECT_IMAGE_DIR)) {
    if (!entry.endsWith('.svg') || entry.includes('.tmp-')) continue;
    const existing = readExistingImage(entry);
    if (!existing) continue;
    if (!usedHashes.has(existing.hash)) usedHashes.set(existing.hash, new Set());
    usedHashes.get(existing.hash).add(entry);
  }
  let generated = 0;
  let reused = 0;
  let preserved = 0;
  let failed = 0;
  let cursor = 0;
  let stopped = false;
  const forgetFile = (hash, fileName) => {
    const owners = usedHashes.get(hash);
    if (!owners) return;
    owners.delete(fileName);
    if (!owners.size) usedHashes.delete(hash);
  };
try {
    await connection.beginTransaction();
    const worker = async () => {
      while (!stopped && cursor < projects.length) {
        const project = projects[cursor];
        cursor += 1;
        if (!String(project.image_url || '').endsWith('.svg')) {
          preserved += 1;
          continue;
        }
        const fileName = `project-${project.id}.svg`;
        const targetUrl = imageUrlFor(project.id);
        const existing = readExistingImage(fileName);
        const owners = existing ? usedHashes.get(existing.hash) : null;
        const canReuse = Boolean(existing) && !force && project.image_url === targetUrl
          && (!owners || (owners.size === 1 && owners.has(fileName)));
        if (canReuse) {
          reused += 1;
          console.log(`[${generated + reused}/${projects.length}] Reused ${fileName}`);
          continue;
        }
        if (existing) forgetFile(existing.hash, fileName);
        try {
          const result = await generateLocalProjectImage(project, {
            fileName,
            seed: Number(project.id),
            usedHashes: new Set(usedHashes.keys()),
          });
          if (usedHashes.has(result.hash)) {
            throw new Error(`Duplicate image hash detected for project ${project.id}`);
          }
          usedHashes.set(result.hash, new Set([fileName]));
          await connection.execute(
            'UPDATE projects SET image_url = ? WHERE id = ?',
            [result.publicUrl, project.id],
          );
          generated += 1;
          console.log(`[${generated + reused}/${projects.length}] Generated ${fileName} for "${project.title}" (${result.bytes} bytes)`);
        } catch (error) {
          failed += 1;
          console.error(`Failed project ${project.id} "${project.title}": ${error.message}`);
          if (!existing) {
            stopped = true;
            throw error;
          }
          if (existing) {
            if (!usedHashes.has(existing.hash)) usedHashes.set(existing.hash, new Set([fileName]));
            else usedHashes.get(existing.hash).add(fileName);
          }
          await connection.execute(
            'UPDATE projects SET image_url = ? WHERE id = ?',
            [targetUrl, project.id],
          );
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, projects.length) }, worker));
    await connection.commit();
    console.log(`Images complete: ${generated} generated, ${reused} reused, ${preserved} premium/uploaded preserved, ${failed} failed, ${projects.length} total`);
  } catch (error) {
    stopped = true;
    await connection.rollback();
    throw error;
  } finally {
    await connection.end();
  }
}
main().catch((error) => {
  console.error('Project image generation failed:', error);
  process.exit(1);
});