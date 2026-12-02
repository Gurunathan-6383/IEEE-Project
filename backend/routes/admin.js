const express = require('express');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const pool = require('../db');
const auth = require('../middleware/auth');
const { generateLocalProjectImage, imageUrlFor, readExistingImage, PROJECT_IMAGE_DIR } = require('../lib/local-image-generator');
const { hashString } = require('../lib/image-concepts');
const { isRemovedDepartmentName, isRemovedDomainName } = require('../lib/cleanup-map');
const {
  allocateProjectCode,
  fetchDepartment,
  fetchDomain,
  prefixForDepartment,
} = require('../lib/project-code');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'uploads', 'images');
const papersDir = path.join(__dirname, '..', 'uploads', 'papers');
const videosDir = path.join(__dirname, '..', 'uploads', 'videos');
const logDir = path.join(__dirname, '..', 'logs');
fs.mkdirSync(uploadDir, { recursive: true });
fs.mkdirSync(papersDir, { recursive: true });
fs.mkdirSync(videosDir, { recursive: true });
fs.mkdirSync(logDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'base_paper_file') return cb(null, papersDir);
    if (file.fieldname === 'video_file') return cb(null, videosDir);
    return cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '';
    const prefix = file.fieldname === 'base_paper_file' ? 'paper' : file.fieldname === 'video_file' ? 'video' : 'project';
    cb(null, `${prefix}-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

function fileFilter(req, file, cb) {
  if (file.fieldname === 'image' || file.fieldname === 'images') {
    if (/^image\//.test(file.mimetype)) return cb(null, true);
    return cb(new Error('Only image files are allowed.'));
  }
  if (file.fieldname === 'base_paper_file') {
    if (file.mimetype === 'application/pdf' || /\.pdf$/i.test(file.originalname)) return cb(null, true);
    return cb(new Error('Base paper must be a PDF file.'));
  }
  if (file.fieldname === 'video_file') {
    if (/^video\//.test(file.mimetype) || /\.(mp4|webm|ogg|m4v|mov)$/i.test(file.originalname)) return cb(null, true);
    return cb(new Error('Project video must be a valid video file.'));
  }
  return cb(new Error(`Unsupported upload field: ${file.fieldname}`));
}

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter,
});

const projectUpload = upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'base_paper_file', maxCount: 1 },
  { name: 'video_file', maxCount: 1 },
]);

const publicUploadPath = (file) => {
  if (!file) return null;
  if (file.fieldname === 'base_paper_file') return `/uploads/papers/${file.filename}`;
  if (file.fieldname === 'video_file') return `/uploads/videos/${file.filename}`;
  return `/uploads/images/${file.filename}`;
};

const publicImagePath = (file) => `/uploads/images/${file.filename}`;

function forbiddenDepartmentNameError(name) {
  const value = String(name || '').trim();
  return isRemovedDepartmentName(value)
    ? `"${value}" is a retired department label. Use CSE / IT, ECE, EEE, Mechanical, Civil, Cyber Security or B.Sc Computer Science / IT.`
    : null;
}

function forbiddenDomainNameError(name) {
  const value = String(name || '').trim();
  return isRemovedDomainName(value)
    ? `"${value}" is a retired domain. Choose a current domain for the selected department.`
    : null;
}

function validateBasePaperYear(body) {
  const year = String(body.base_paper_year || body.reference_year || '').trim();
  if (year && year !== '2026') {
    return 'Base paper publication year must be 2026. Papers from 2025 or older years are not allowed.';
  }
  return null;
}

async function validateProjectAssociations(connection, body) {
  const { category_id: categoryId, department_id: departmentId, domain_id: domainId } = body || {};
  if (!categoryId || !departmentId || !domainId) {
    return 'Select a valid stream, department and domain for the project.';
  }
  const [[department]] = await connection.query(
    'SELECT id, name, category_id FROM departments WHERE id = ?',
    [departmentId],
  );
  if (!department) return 'The selected department does not exist.';
  const nameError = forbiddenDepartmentNameError(department.name);
  if (nameError) return nameError;
  if (String(department.category_id) !== String(categoryId)) {
    return 'The selected department does not belong to the selected stream.';
  }
  const [[domain]] = await connection.query('SELECT id, name, department_id FROM domains WHERE id = ?', [domainId]);
  if (!domain) return 'The selected domain does not exist.';
  const domainNameError = forbiddenDomainNameError(domain.name);
  if (domainNameError) return domainNameError;
  if (String(domain.department_id) !== String(departmentId)) {
    return 'The selected domain does not belong to the selected department.';
  }
  return null;
}

async function validateSimpleCrud(connection, table, body) {
  if (table === 'departments') {
    const nameError = forbiddenDepartmentNameError(body.name);
    if (nameError) return nameError;
    const [[category]] = await connection.query('SELECT id FROM categories WHERE id = ?', [body.category_id || null]);
    if (!category) return 'Select a valid stream for the department.';
  }
  if (table === 'domains') {
    const domainNameError = forbiddenDomainNameError(body.name);
    if (domainNameError) return domainNameError;
    const [[department]] = await connection.query('SELECT id FROM departments WHERE id = ?', [body.department_id || null]);
    if (!department) return 'Select a valid department for the domain.';
  }
  return null;
}

async function collectUsedHashes(excludeFileName) {
  const hashes = new Set();
  for (const entry of fs.readdirSync(PROJECT_IMAGE_DIR)) {
    if (!entry.endsWith('.svg') || entry.includes('.tmp-') || entry === excludeFileName) continue;
    const existing = readExistingImage(entry);
    if (existing) hashes.add(existing.hash);
  }
  return hashes;
}

async function projectContext(payload, id) {
  const context = {
    id,
    title: payload.title || 'Untitled project',
    technology: payload.technology || '',
  };
  if (id) {
    const [[row]] = await pool.query(
      `SELECT p.title, p.technology, p.image_url, c.name AS category_name, d.name AS department_name, dm.name AS domain_name
       FROM projects p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN departments d ON d.id = p.department_id
       LEFT JOIN domains dm ON dm.id = p.domain_id
       WHERE p.id = ?`,
      [id],
    );
    return row ? { ...context, ...row } : context;
  }
  const [[names]] = await pool.query(
    `SELECT
       (SELECT name FROM categories WHERE id = ?) AS category_name,
       (SELECT name FROM departments WHERE id = ?) AS department_name,
       (SELECT name FROM domains WHERE id = ?) AS domain_name`,
    [payload.category_id || null, payload.department_id || null, payload.domain_id || null],
  );
  return { ...context, ...(names || {}) };
}

async function generateAndStoreImage(project, fileName, seed) {
  const usedHashes = await collectUsedHashes(fileName === 'preview' ? null : fileName);
  return generateLocalProjectImage(project, {
    fileName,
    seed: Number(seed) || hashString(project.title || 'project'),
    usedHashes,
  });
}

function logAuthError(error) {
  const line = `${new Date().toISOString()} admin login failed: ${error.code || 'ERROR'} ${error.message}`;
  console.error(line);
  try {
    fs.appendFileSync(path.join(logDir, 'auth-errors.log'), `${line}\n`);
  } catch (logError) {
    console.error(`Unable to write auth error log: ${logError.message}`);
  }
}

router.post('/login', async (req, res) => {
  try {
    const body = req.body || {};
    const email = String(body.email || '').trim();
    const password = body.password === undefined || body.password === null ? '' : String(body.password);
    const [[admin]] = await pool.query('SELECT id, name, email, password_hash FROM admins WHERE email = ?', [email]);
    if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    const token = jwt.sign(
      { id: admin.id, name: admin.name, email: admin.email },
      process.env.JWT_SECRET || 'change-this-secret',
      { expiresIn: '8h' },
    );
    res.json({ token, admin: { id: admin.id, name: admin.name, email: admin.email } });
  } catch (error) {
    logAuthError(error);
    return res.status(500).json({ message: 'Unable to login right now. Please try again.' });
  }
});

router.use(auth);

router.get('/me', (req, res) => res.json({ admin: req.admin }));

router.post('/projects/generate-image', async (req, res) => {
  try {
    const body = req.body || {};
    const hasId = body.id !== undefined && body.id !== null && body.id !== '';

    if (hasId) {
      const project = await projectContext(body, body.id);

      // Keep premium WebP covers and admin-uploaded images intact. The legacy
      // local image button is only a fallback for projects still using SVG art.
      if (!body.force && !String(project.image_url || '').endsWith('.svg')) {
        return res.json({
          message: 'Existing premium or uploaded image preserved.',
          imageUrl: project.image_url,
          preserved: true,
        });
      }

      const fileName = `project-${body.id}.svg`;
      const result = await generateAndStoreImage(project, fileName, body.id);
      await pool.query('UPDATE projects SET image_url = ? WHERE id = ?', [result.publicUrl, body.id]);
      return res.json({
        message: 'Matching project image generated.',
        imageUrl: result.publicUrl,
        prompt: result.prompt,
      });
    }

    if (!body.title) {
      return res.status(400).json({ message: 'Project title is required to generate an image.' });
    }

    const fileName = `project-preview-${Date.now()}-${Math.round(Math.random() * 1e6)}.svg`;
    const project = await projectContext(body, null);
    const result = await generateAndStoreImage(project, fileName, Date.now());
    return res.json({
      message: 'Matching project image generated. Save the project to keep it.',
      imageUrl: result.publicUrl,
      prompt: result.prompt,
    });
  } catch (error) {
    res.status(500).json({ message: 'Unable to generate project image.', error: error.message });
  }
});

router.get('/dashboard', async (req, res) => {
  try {
    const count = async (table) => {
      const [[row]] = await pool.query(`SELECT COUNT(*) AS count FROM ${table}`);
      return row.count;
    };
    const [recentOrders] = await pool.query(
      `SELECT o.id, o.order_no, o.name, o.amount, o.status, o.created_at, p.title AS project_title
       FROM orders o LEFT JOIN projects p ON p.id = o.project_id ORDER BY o.id DESC LIMIT 6`,
    );
    const [recentMessages] = await pool.query('SELECT id, name, subject, status, created_at FROM contact_messages ORDER BY id DESC LIMIT 6');
    const [featured] = await pool.query('SELECT id, project_code, title, price, image_url FROM projects WHERE status = 1 ORDER BY id DESC LIMIT 6');
    const [[activeProjects]] = await pool.query('SELECT COUNT(*) AS count FROM projects WHERE status = 1');
    const [[archivedProjects]] = await pool.query('SELECT COUNT(*) AS count FROM projects WHERE status = 0 OR archived_at IS NOT NULL');

    res.json({
      stats: {
        projects: activeProjects.count,
        total_projects: await count('projects'),
        active_projects: activeProjects.count,
        archived_projects: archivedProjects.count,
        categories: await count('categories'),
        departments: await count('departments'),
        domains: await count('domains'),
        students: await count('students'),
        orders: await count('orders'),
        messages: await count('contact_messages'),
        abstract_requests: await count('abstract_base_paper_requests'),
      },
      recentOrders,
      recentMessages,
      featured,
    });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load dashboard.', error: error.message });
  }
});

function toBool(value) {
  return value === true || value === 1 || value === '1' || value === 'true' || value === 'on';
}

const DETAIL_FIELDS = [
  'abstract', 'introduction', 'problem_statement', 'existing_system', 'proposed_system', 'system_architecture',
  'objectives', 'features', 'modules', 'module_description', 'technologies_detail', 'software_requirements',
  'hardware_requirements', 'advantages', 'disadvantages', 'applications', 'future_scope', 'conclusion',
  'demo_video_url', 'video_url', 'video_file',
  'base_paper_url', 'base_paper_file',
  'base_paper_title', 'base_paper_authors', 'base_paper_journal', 'base_paper_year', 'base_paper_doi',
  'base_paper_summary', 'base_paper_contribution',
  'base_paper_publisher', 'base_paper_publication', 'base_paper_keywords', 'base_paper_publication_type',
  'base_paper_citation', 'base_paper_pdf_url', 'base_paper_verified', 'base_paper_source', 'base_paper_abstract',
  'implementation_methodology', 'difficulty_level', 'project_type', 'ieee_reference',
  'reference_year', 'reference_link', 'reference_status', 'reference_doi',
  'discount_percent',
];

function normalizeDiscount(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num * 100) / 100));
}

function normalizeUrl(value) {
  const text = String(value || '').trim();
  return text || null;
}

function projectValues(body, imageUrl, files = {}, current = {}) {
  const discountPercent = normalizeDiscount(body.discount_percent);
  const videoUrl = normalizeUrl(body.video_url || body.demo_video_url);
  const basePaperUrl = normalizeUrl(body.base_paper_url || body.reference_link);

  const removeBasePaper = toBool(body.remove_base_paper_file);
  const removeVideo = toBool(body.remove_video_file);
  const uploadedBasePaper = files.base_paper_file?.[0] ? publicUploadPath(files.base_paper_file[0]) : null;
  const uploadedVideo = files.video_file?.[0] ? publicUploadPath(files.video_file[0]) : null;
  const basePaperFile = removeBasePaper ? null : (uploadedBasePaper || normalizeUrl(body.base_paper_file) || current.base_paper_file || null);
  const videoFile = removeVideo ? null : (uploadedVideo || normalizeUrl(body.video_file) || current.video_file || null);

  return [
    body.title,
    body.slug || String(body.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    body.category_id || null,
    body.department_id || null,
    body.domain_id || null,
    body.short_description || body.description || body.introduction || '',
    body.description || body.introduction || '',
    body.technology || '',
    imageUrl || body.image_url || '/images/projects/project-pending.svg',
    Number(body.price) || 0,
    body.duration || '3 - 6 months',
    body.project_level || 'Final Year',
    toBool(body.featured) ? 1 : 0,
    body.status === undefined ? 1 : (toBool(body.status) ? 1 : 0),
    normalizeUrl(body.abstract),
    normalizeUrl(body.introduction),
    normalizeUrl(body.problem_statement),
    normalizeUrl(body.existing_system),
    normalizeUrl(body.proposed_system),
    normalizeUrl(body.system_architecture),
    normalizeUrl(body.objectives),
    normalizeUrl(body.features),
    normalizeUrl(body.modules),
    normalizeUrl(body.module_description),
    normalizeUrl(body.technologies_detail),
    normalizeUrl(body.software_requirements),
    normalizeUrl(body.hardware_requirements),
    normalizeUrl(body.advantages),
    normalizeUrl(body.disadvantages),
    normalizeUrl(body.applications),
    normalizeUrl(body.future_scope),
    normalizeUrl(body.conclusion),
    videoUrl,
    videoUrl,
    videoFile,
    basePaperUrl,
    basePaperFile,
    normalizeUrl(body.base_paper_title),
    normalizeUrl(body.base_paper_authors),
    normalizeUrl(body.base_paper_journal),
    normalizeUrl(body.base_paper_year || body.reference_year),
    normalizeUrl(body.base_paper_doi || body.reference_doi),
    normalizeUrl(body.base_paper_summary),
    normalizeUrl(body.base_paper_contribution),
    normalizeUrl(body.base_paper_publisher),
    normalizeUrl(body.base_paper_publication || body.base_paper_journal),
    normalizeUrl(body.base_paper_keywords),
    normalizeUrl(body.base_paper_publication_type),
    normalizeUrl(body.base_paper_citation),
    normalizeUrl(body.base_paper_pdf_url),
    toBool(body.base_paper_verified) ? 1 : 0,
    normalizeUrl(body.base_paper_source),
    normalizeUrl(body.base_paper_abstract),
    normalizeUrl(body.implementation_methodology),
    normalizeUrl(body.difficulty_level),
    normalizeUrl(body.project_type),
    normalizeUrl(body.ieee_reference),
    normalizeUrl(body.reference_year || body.base_paper_year),
    normalizeUrl(body.reference_link || body.base_paper_url),
    normalizeUrl(body.reference_status),
    normalizeUrl(body.reference_doi || body.base_paper_doi),
    discountPercent,
  ];
}

const PROJECT_COLUMNS = [
  'title', 'slug', 'category_id', 'department_id', 'domain_id', 'short_description', 'description',
  'technology', 'image_url', 'price', 'duration', 'project_level', 'featured', 'status',
  ...DETAIL_FIELDS,
].join(', ');

router.get('/projects', async (req, res) => {
  try {
    const { q, status, department_id: departmentId, project_code: projectCode } = req.query;
    const where = [];
    const params = [];
    if (q && String(q).trim()) {
      const search = `%${String(q).trim()}%`;
      where.push('(p.project_code LIKE ? OR p.title LIKE ? OR p.short_description LIKE ? OR p.technology LIKE ?)');
      params.push(search, search, search, search);
    }
    if (projectCode && String(projectCode).trim()) {
      where.push('p.project_code LIKE ?');
      params.push(`%${String(projectCode).trim()}%`);
    }
    if (departmentId) {
      where.push('p.department_id = ?');
      params.push(departmentId);
    }
    if (status === 'active') where.push('p.status = 1');
    else if (status === 'archived') where.push('(p.status = 0 OR p.archived_at IS NOT NULL)');

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM projects p ${whereSql}`, params);
    const pageSize = Math.min(Math.max(1, Number(req.query.limit) || 1000), 2000);
    const offset = Math.max(0, Number(req.query.offset) || 0);
    const orderBy = {
      newest: 'p.id DESC',
      oldest: 'p.id ASC',
      code: 'p.project_code ASC, p.id ASC',
      title: 'p.title ASC',
    }[req.query.sort] || 'p.id DESC';

    const [projects] = await pool.query(
      `SELECT p.*, c.name AS category_name, d.name AS department_name, dm.name AS domain_name
       FROM projects p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN departments d ON d.id = p.department_id
       LEFT JOIN domains dm ON dm.id = p.domain_id
       ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ${pageSize} OFFSET ${offset}`,
      params,
    );
    res.json({ projects, total, pageSize, offset });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load projects.', error: error.message });
  }
});

router.get('/projects/next-code', async (req, res) => {
  try {
    const department = await fetchDepartment(pool, req.query.department_id);
    if (!department) return res.status(400).json({ message: 'Select a valid department.' });
    const domain = await fetchDomain(pool, req.query.domain_id);
    const prefix = prefixForDepartment(department, domain);
    const [[counter]] = await pool.query(
      'SELECT next_value FROM project_code_counters WHERE prefix = ?',
      [prefix],
    );
    const next = counter?.next_value || 1;
    return res.json({
      projectCode: `${prefix}_${String(next).padStart(2, '0')}`,
      prefix,
      department,
      domain,
    });
  } catch (error) {
    res.status(500).json({ message: 'Unable to generate project code.', error: error.message });
  }
});

router.get('/projects/:id', async (req, res) => {
  try {
    const [[project]] = await pool.query('SELECT * FROM projects WHERE id = ?', [req.params.id]);
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    const [images] = await pool.query('SELECT id, image_url FROM project_images WHERE project_id = ? ORDER BY sort_order, id', [req.params.id]);
    res.json({ project: { ...project, images } });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load project.', error: error.message });
  }
});

function normalizeProjectCode(value) {
  const code = String(value || '').trim().toUpperCase();
  if (!code) return null;
  if (!/^(IEEE|AS|DN|JA|JV|ML|MT|PY|VL|NS|PH|AN|EM|IOT|RS|RPI|PE|PS)_[A-Z0-9]+_\d{2,}$/.test(code) && !/^(DN|JA|JV|ML|MT|PY|VL|NS|PH|AN|EM|IOT|RS|RPI|PE|PS)_\d{2,}$/.test(code)) {
    throw new Error('Project code must use a format like IEEE_CSE_01, AS_CS_01, or DN_01.');
  }
  return code;
}

async function maybeAdvanceCounter(connection, code) {
  const match = String(code || '').match(/^((?:IEEE|AS)_[A-Z0-9]+)_(\d+)$/);
  if (!match) return;
  const prefix = match[1];
  const nextValue = Number(match[2]) + 1;
  await connection.query(
    `INSERT INTO project_code_counters (prefix, next_value) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE next_value = GREATEST(next_value, VALUES(next_value))`,
    [prefix, nextValue],
  );
}

router.post('/projects', projectUpload, async (req, res) => {
  const connection = await pool.getConnection();
  let transactionStarted = false;
  try {
    if (!req.body.title) return res.status(400).json({ message: 'Project title is required.' });
    await connection.beginTransaction();
    transactionStarted = true;
    const associationError = await validateProjectAssociations(connection, req.body);
    if (associationError) {
      await connection.rollback();
      return res.status(400).json({ message: associationError });
    }
    const yearError = validateBasePaperYear(req.body);
    if (yearError) {
      await connection.rollback();
      return res.status(400).json({ message: yearError });
    }

    const files = req.files || {};
    const uploadedImage = files.image?.[0] ? publicUploadPath(files.image[0]) : null;
    const suppliedUrl = req.body.image_url ? String(req.body.image_url).trim() : '';
    const department = await fetchDepartment(connection, req.body.department_id);
    const domain = await fetchDomain(connection, req.body.domain_id);
    const requestedCode = normalizeProjectCode(req.body.project_code);
    let projectCode = requestedCode;
    if (projectCode) {
      const [[existing]] = await connection.query('SELECT id FROM projects WHERE project_code = ?', [projectCode]);
      if (existing) {
        await connection.rollback();
        return res.status(400).json({ message: `Project code ${projectCode} already exists.` });
      }
      await maybeAdvanceCounter(connection, projectCode);
    } else {
      projectCode = await allocateProjectCode(connection, department, domain);
    }

    const [result] = await connection.query(
      `INSERT INTO projects (project_code, ${PROJECT_COLUMNS}) VALUES (?, ${PROJECT_COLUMNS.split(', ').map(() => '?').join(', ')})`,
      [projectCode, ...projectValues(req.body, uploadedImage || suppliedUrl || null, files)],
    );

    const projectId = result.insertId;
    const finalUrl = uploadedImage || suppliedUrl || imageUrlFor(projectId);
    await connection.query('UPDATE projects SET image_url = ? WHERE id = ?', [finalUrl, projectId]);

    if (uploadedImage) {
      await connection.query('INSERT INTO project_images (project_id, image_url) VALUES (?, ?)', [projectId, uploadedImage]);
    }
    await connection.commit();

    let imageWarning = null;
    if (!uploadedImage && !suppliedUrl) {
      try {
        const project = await projectContext(req.body, projectId);
        await generateAndStoreImage(project, `project-${projectId}.svg`, projectId);
      } catch (imageError) {
        imageWarning = `Project created, but automatic image generation failed: ${imageError.message}`;
        console.error(imageWarning);
      }
    }

    res.status(201).json({
      message: 'Project created.',
      id: projectId,
      projectCode,
      imageUrl: finalUrl,
      ...(imageWarning ? { warning: imageWarning } : {}),
    });
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'A project with this title, slug, or project code already exists.' });
    }
    res.status(500).json({ message: 'Unable to create project.', error: error.message });
  } finally {
    connection.release();
  }
});

router.put('/projects/:id', projectUpload, async (req, res) => {
  const connection = await pool.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const associationError = await validateProjectAssociations(connection, req.body);
    if (associationError) {
      await connection.rollback();
      return res.status(400).json({ message: associationError });
    }
    const yearError = validateBasePaperYear(req.body);
    if (yearError) {
      await connection.rollback();
      return res.status(400).json({ message: yearError });
    }
    const [[current]] = await connection.query(
      'SELECT id, project_code, image_url, base_paper_file, video_file FROM projects WHERE id = ?',
      [req.params.id],
    );
    if (!current) {
      await connection.rollback();
      return res.status(404).json({ message: 'Project not found.' });
    }

    const files = req.files || {};
    const uploadedImage = files.image?.[0] ? publicUploadPath(files.image[0]) : null;
    const imageUrl = uploadedImage
      || (req.body.image_url ? String(req.body.image_url).trim() : '')
      || current.image_url
      || imageUrlFor(req.params.id);

    const values = projectValues(req.body, imageUrl, files, current);
    await connection.query(
      `UPDATE projects SET ${PROJECT_COLUMNS.split(', ').map((column) => `${column} = ?`).join(', ')} WHERE id = ?`,
      [...values, req.params.id],
    );

    const requestedCode = normalizeProjectCode(req.body.project_code);
    if (requestedCode && requestedCode !== current.project_code) {
      const [[existing]] = await connection.query('SELECT id FROM projects WHERE project_code = ? AND id <> ?', [requestedCode, req.params.id]);
      if (existing) {
        await connection.rollback();
        return res.status(400).json({ message: `Project code ${requestedCode} already exists.` });
      }
      await connection.query('UPDATE projects SET project_code = ? WHERE id = ?', [requestedCode, req.params.id]);
      await maybeAdvanceCounter(connection, requestedCode);
    }

    if (toBool(req.body.status)) {
      await connection.query('UPDATE projects SET archived_at = NULL WHERE id = ?', [req.params.id]);
    } else {
      await connection.query(
        'UPDATE projects SET archived_at = COALESCE(archived_at, NOW()) WHERE id = ?',
        [req.params.id],
      );
    }

    if (uploadedImage) {
      await connection.query('INSERT INTO project_images (project_id, image_url) VALUES (?, ?)', [req.params.id, uploadedImage]);
    }

    await connection.commit();
    res.json({ message: 'Project updated.' });
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'A project with this title, slug, or project code already exists.' });
    }
    res.status(500).json({ message: 'Unable to update project.', error: error.message });
  } finally {
    connection.release();
  }
});

router.post('/projects/:id/archive', async (req, res) => {
  try {
    await pool.query(
      'UPDATE projects SET status = 0, archived_at = COALESCE(archived_at, NOW()) WHERE id = ?',
      [req.params.id],
    );
    res.json({ message: 'Project archived. Its code, images and purchase history are preserved.' });
  } catch (error) {
    res.status(500).json({ message: 'Unable to archive project.', error: error.message });
  }
});

router.post('/projects/:id/restore', async (req, res) => {
  try {
    await pool.query('UPDATE projects SET status = 1, archived_at = NULL WHERE id = ?', [req.params.id]);
    res.json({ message: 'Project restored to the active catalogue.' });
  } catch (error) {
    res.status(500).json({ message: 'Unable to restore project.', error: error.message });
  }
});

router.delete('/projects/:id', async (req, res) => {
  try {
    const [[history]] = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM orders WHERE project_id = ?)
         + (SELECT COUNT(*) FROM order_items WHERE project_id = ?)
         + (SELECT COUNT(*) FROM project_images WHERE project_id = ?) AS related_count`,
      [req.params.id, req.params.id, req.params.id],
    );
    if (history.related_count > 0) {
      return res.status(409).json({
        message: 'This project has purchase, image or order history. Archive it instead of deleting it.',
      });
    }
    await pool.query('DELETE FROM projects WHERE id = ?', [req.params.id]);
    res.json({ message: 'Project deleted.' });
  } catch (error) {
    res.status(500).json({ message: 'Unable to delete project.', error: error.message });
  }
});

router.post('/projects/:id/images', upload.array('images', 8), async (req, res) => {
  try {
    if (!req.files || !req.files.length) return res.status(400).json({ message: 'Please select at least one image.' });
    for (const file of req.files) {
      await pool.query('INSERT INTO project_images (project_id, image_url) VALUES (?, ?)', [req.params.id, publicImagePath(file)]);
    }
    res.status(201).json({ message: `${req.files.length} image(s) uploaded.` });
  } catch (error) {
    res.status(500).json({ message: 'Unable to upload images.', error: error.message });
  }
});

router.delete('/images/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM project_images WHERE id = ?', [req.params.id]);
    res.json({ message: 'Image removed.' });
  } catch (error) {
    res.status(500).json({ message: 'Unable to remove image.', error: error.message });
  }
});

const simpleCrud = (table, columns, label) => {
  router.get(`/${table}`, async (req, res) => {
    try {
      const join = table === 'departments'
        ? 'SELECT d.*, c.name AS category_name FROM departments d LEFT JOIN categories c ON c.id = d.category_id ORDER BY d.id DESC'
        : table === 'domains'
          ? 'SELECT dm.*, d.name AS department_name, c.name AS category_name FROM domains dm LEFT JOIN departments d ON d.id = dm.department_id LEFT JOIN categories c ON c.id = d.category_id ORDER BY dm.id DESC'
          : `SELECT * FROM ${table} ORDER BY id DESC`;
      const [rows] = await pool.query(join);
      res.json({ [table]: rows });
    } catch (error) {
      res.status(500).json({ message: `Unable to load ${label}.`, error: error.message });
    }
  });

  router.post(`/${table}`, async (req, res) => {
    try {
      const validationError = await validateSimpleCrud(pool, table, req.body);
      if (validationError) return res.status(400).json({ message: validationError });
      const values = columns.map((column) => req.body[column] ?? null);
      const [result] = await pool.query(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`, values);
      res.status(201).json({ message: `${label} created.`, id: result.insertId });
    } catch (error) {
      res.status(500).json({ message: `Unable to create ${label}.`, error: error.message });
    }
  });

  router.put(`/${table}/:id`, async (req, res) => {
    try {
      const validationError = await validateSimpleCrud(pool, table, req.body);
      if (validationError) return res.status(400).json({ message: validationError });
      const values = columns.map((column) => req.body[column] ?? null);
      await pool.query(`UPDATE ${table} SET ${columns.map((column) => `${column} = ?`).join(', ')} WHERE id = ?`, [...values, req.params.id]);
      res.json({ message: `${label} updated.` });
    } catch (error) {
      res.status(500).json({ message: `Unable to update ${label}.`, error: error.message });
    }
  });

  router.delete(`/${table}/:id`, async (req, res) => {
    try {
      await pool.query(`DELETE FROM ${table} WHERE id = ?`, [req.params.id]);
      res.json({ message: `${label} deleted.` });
    } catch (error) {
      res.status(500).json({ message: `Unable to delete ${label}.`, error: error.message });
    }
  });
};

simpleCrud('categories', ['name', 'slug', 'description', 'icon', 'sort_order'], 'Category');
simpleCrud('departments', ['category_id', 'name', 'slug', 'description', 'sort_order'], 'Department');
simpleCrud('domains', ['department_id', 'name', 'slug', 'sort_order'], 'Domain');

router.get('/abstract-base-paper-requests', async (req, res) => {
  try {
    const { q, category, request_type, from, to } = req.query;
    const where = [];
    const params = [];
    if (q && String(q).trim()) {
      const term = `%${String(q).trim()}%`;
      where.push('(r.name LIKE ? OR r.email LIKE ? OR r.mobile LIKE ? OR r.college LIKE ? OR r.project_code LIKE ? OR r.project_title LIKE ? OR r.project_name LIKE ?)');
      params.push(term, term, term, term, term, term, term);
    }
    if (category && String(category).trim()) {
      where.push('(r.category_slug = ? OR r.category_name = ?)');
      params.push(String(category).trim(), String(category).trim());
    }
    if (request_type && String(request_type).trim()) {
      where.push('r.request_type = ?');
      params.push(String(request_type).trim());
    }
    if (from) { where.push('DATE(r.submitted_at) >= ?'); params.push(String(from)); }
    if (to) { where.push('DATE(r.submitted_at) <= ?'); params.push(String(to)); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [requests] = await pool.query(
      `SELECT r.*,
              COALESCE(r.project_title, r.project_name) AS project_title,
              p.project_code AS current_project_code,
              p.title AS current_project_title,
              p.status AS project_status,
              c.name AS current_category_name,
              c.slug AS current_category_slug,
              dm.name AS current_domain_name
       FROM abstract_base_paper_requests r
       LEFT JOIN projects p ON p.id = r.project_id
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN domains dm ON dm.id = p.domain_id
       ${whereSql}
       ORDER BY r.submitted_at DESC, r.id DESC`,
      params,
    );
    res.json({ 'abstract-base-paper-requests': requests });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load Abstract & Base Paper requests.', error: error.message });
  }
});

router.get('/students', async (req, res) => {
  try {
    const [students] = await pool.query(
      `SELECT s.*, COUNT(o.id) AS orders_count, COALESCE(SUM(o.amount), 0) AS total_spent
       FROM students s LEFT JOIN orders o ON o.student_id = s.id GROUP BY s.id ORDER BY s.id DESC`,
    );
    res.json({ students });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load students.', error: error.message });
  }
});

router.delete('/students/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM students WHERE id = ?', [req.params.id]);
    res.json({ message: 'Student deleted.' });
  } catch (error) {
    res.status(500).json({ message: 'Unable to delete student.', error: error.message });
  }
});

router.get('/orders', async (req, res) => {
  try {
    const [orders] = await pool.query(
      `SELECT o.*, p.project_code AS project_code, p.title AS project_title, p.image_url AS project_image
       FROM orders o LEFT JOIN projects p ON p.id = o.project_id ORDER BY o.id DESC`,
    );
    res.json({ orders });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load orders.', error: error.message });
  }
});

router.patch('/orders/:id', async (req, res) => {
  try {
    const allowed = ['New', 'Contacted', 'Confirmed', 'Completed', 'Cancelled'];
    const status = allowed.includes(req.body.status) ? req.body.status : 'New';
    await pool.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'Order status updated.' });
  } catch (error) {
    res.status(500).json({ message: 'Unable to update order.', error: error.message });
  }
});

router.get('/messages', async (req, res) => {
  try {
    const [messages] = await pool.query('SELECT * FROM contact_messages ORDER BY id DESC');
    res.json({ messages });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load messages.', error: error.message });
  }
});

router.patch('/messages/:id', async (req, res) => {
  try {
    await pool.query('UPDATE contact_messages SET status = ? WHERE id = ?', [req.body.status || 'Read', req.params.id]);
    res.json({ message: 'Message status updated.' });
  } catch (error) {
    res.status(500).json({ message: 'Unable to update message.', error: error.message });
  }
});

function bpClean(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
function bpNorm(s) { return bpClean(s).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
const BP_STOP = new Set(['the','and','for','with','using','based','system','project','from','that','this','via','into','through','over','between','smart','approach','method','analysis','design','implementation','detection','monitoring','management','prediction','classification','recognition','identification','control','application','applications','review','study','framework','model','network','networks','data','ieee','research','paper','proposed']);
function bpTokens(s) { return new Set(bpNorm(s).split(' ').filter((t) => t.length > 2 && !BP_STOP.has(t))); }
function bpJaccard(a, b) { const A = bpTokens(a), B = bpTokens(b); if (!A.size || !B.size) return 0; let inter = 0; for (const t of A) if (B.has(t)) inter += 1; return inter / (A.size + B.size - inter); }
function bpAbstract(inv) { if (!inv || typeof inv !== 'object') return ''; const entries = []; for (const [word, positions] of Object.entries(inv)) { if (!Array.isArray(positions)) continue; for (const p of positions) entries[p] = word; } return entries.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim().slice(0, 4000); }
function bpCitation(work, authors, year, venue, doi) { const t = bpClean(work.display_name || work.title); const a = authors || 'Unknown authors'; const v = venue ? ` ${venue}.` : ''; const y = year ? ` (${year}).` : ''; const d = doi ? ` https://doi.org/${doi.replace(/^https?:\/\/doi\.org\//i, '')}` : ''; return `${a}${y} ${t}.${v}${d}`.replace(/\s+/g, ' ').trim(); }

router.get('/base-paper-search', async (req, res) => {
  try {
    const q = bpClean(req.query.q);
    const projectId = Number(req.query.projectId || 0);
    if (!q || q.length < 3) return res.status(400).json({ message: 'Search query is required.' });
    let project = null;
    if (projectId) {
      const [[p]] = await pool.query('SELECT p.title,p.technology,d.name AS domain_name,dept.name AS department_name FROM projects p LEFT JOIN domains d ON d.id=p.domain_id LEFT JOIN departments dept ON dept.id=p.department_id WHERE p.id=?', [projectId]);
      project = p || null;
    }
    const url = `https://api.openalex.org/works?search=${encodeURIComponent(q)}&per-page=8&sort=relevance_score:desc&mailto=ieee-projects-madurai@example.com`;
    const response = await fetch(url, { headers: { 'User-Agent': 'IEEEProjectsMadurai/1.0 (admin base paper search)' } });
    if (!response.ok) return res.status(502).json({ message: `OpenAlex search failed (${response.status}).` });
    const data = await response.json();
    const results = (Array.isArray(data.results) ? data.results : []).map((work) => {
      const doi = bpClean((work.doi || '').replace(/^https?:\/\/doi\.org\//i, ''));
      const sourceUrl = doi ? `https://doi.org/${doi}` : bpClean(work.primary_location?.landing_page_url || '');
      const authors = (work.authorships || []).map((a) => bpClean(a.author?.display_name)).filter(Boolean).slice(0, 8).join(', ');
      const venue = bpClean(work.primary_location?.source?.display_name || '');
      const publisher = bpClean(work.primary_location?.source?.host_organization_name || '');
      const year = work.publication_year ? String(work.publication_year) : '';
      const abstract = bpAbstract(work.abstract_inverted_index);
      const keywords = (work.concepts || []).filter((c) => c.score >= 0.3).slice(0, 8).map((c) => bpClean(c.display_name)).filter(Boolean).join(', ');
      const type = bpClean(work.type_crossref || work.type || '');
      const pdfUrl = [work.best_oa_location, work.primary_location, ...(work.locations || [])].map((l) => bpClean(l?.pdf_url)).find((u) => /^https?:\/\//i.test(u)) || '';
      const title = bpClean(work.display_name || work.title).slice(0, 500);
      const citation = bpCitation(work, authors, year, venue, doi);
      let relevance = null;
      if (project) {
        const sim = bpJaccard(project.title, title);
        const domainTokens = bpTokens(`${project.domain_name || ''} ${project.technology || ''}`);
        const workTokens = bpTokens(`${title} ${keywords}`);
        let overlap = 0; for (const t of domainTokens) if (workTokens.has(t)) overlap += 1;
        relevance = Math.round((sim * 60 + Math.min(20, overlap * 4)) * 10) / 10;
      }
      return { title, authors, year, venue, publisher, doi, url: sourceUrl, pdfUrl, abstract, keywords, type, citation, source: 'openalex', relevance };
    }).filter((r) => r.title && r.url);
    res.json({ results });
  } catch (error) {
    res.status(500).json({ message: 'Unable to search base papers.', error: error.message });
  }
});

module.exports = router;
