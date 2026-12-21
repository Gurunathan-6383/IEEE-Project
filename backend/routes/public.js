const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const pool = require('../db');
const { buildGatedContent, stripGatedProjectFields, isLikelyPdfUrl } = require('../lib/gated-content');

const router = express.Router();

// Public pages only expose projects whose department belongs to the selected stream
// and whose domain belongs to the selected department.
const VALID_ASSOCIATION = 'd.category_id = p.category_id AND dm.department_id = p.department_id';

const PROJECT_SELECT = `
  SELECT p.*,
         c.name AS category_name, c.slug AS category_slug,
         d.name AS department_name, d.slug AS department_slug,
         dm.name AS domain_name, dm.slug AS domain_slug,
         ROUND(p.price * (100 - LEAST(GREATEST(COALESCE(p.discount_percent, 0), 0), 100)) / 100, 2) AS final_price
  FROM projects p
  JOIN categories c ON c.id = p.category_id
  JOIN departments d ON d.id = p.department_id AND d.category_id = p.category_id
  JOIN domains dm ON dm.id = p.domain_id AND dm.department_id = p.department_id
`;

function projectFilters(req) {
  const { q, category, department, domain, featured, minPrice, maxPrice } = req.query;
  const where = ['p.status = 1', VALID_ASSOCIATION];
  const params = [];

  if (q && String(q).trim()) {
    const search = `%${String(q).trim()}%`;
    where.push('(p.project_code LIKE ? OR p.title LIKE ? OR p.short_description LIKE ? OR p.technology LIKE ? OR c.name LIKE ? OR d.name LIKE ? OR dm.name LIKE ?)');
    params.push(search, search, search, search, search, search, search);
  }
  if (category) { where.push('c.slug = ?'); params.push(category); }
  if (department) { where.push('d.slug = ?'); params.push(department); }
  if (domain) { where.push('dm.slug = ?'); params.push(domain); }
  if (String(featured) === '1') where.push('p.featured = 1');
  if (minPrice !== undefined && minPrice !== '' && Number.isFinite(Number(minPrice))) {
    where.push('p.price >= ?');
    params.push(Number(minPrice));
  }
  if (maxPrice !== undefined && maxPrice !== '' && Number.isFinite(Number(maxPrice))) {
    where.push('p.price <= ?');
    params.push(Number(maxPrice));
  }
  return { where, params };
}

function orderByFor(sort) {
  return {
    newest: 'p.id DESC',
    oldest: 'p.id ASC',
    'price-asc': 'p.price ASC',
    'price-desc': 'p.price DESC',
    title: 'p.title ASC',
    code: 'p.project_code ASC, p.id ASC',
  }[sort] || 'p.id ASC';
}

function requiredText(value, maxLength) {
  return String(value == null ? '' : value).trim().slice(0, maxLength);
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 190;
}

function validMobile(mobile) {
  const s = String(mobile || '').trim();
  if (!/^\+?\d+$/.test(s)) return false;
  let digits = s.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  return /^[6-9]\d{9}$/.test(digits);
}

router.get('/health', (req, res) => res.json({ ok: true, service: 'ieee-projects-madurai-backend' }));

// These sections are part of the public menu even before their first project is
// added, so the catalogue must expose their structure with a zero count.
const ALWAYS_VISIBLE_CATEGORY_SLUGS = ['application-projects', 'hardware-projects'];
const alwaysVisiblePlaceholders = ALWAYS_VISIBLE_CATEGORY_SLUGS.map(() => '?').join(', ');

router.get('/catalog', async (req, res) => {
  try {
    const [categories] = await pool.query(
      `SELECT c.*, (
         SELECT COUNT(*) FROM projects p
         JOIN departments d ON d.id = p.department_id
         JOIN domains dm ON dm.id = p.domain_id
         WHERE p.category_id = c.id AND p.status = 1
           AND d.category_id = c.id AND dm.department_id = d.id
       ) AS project_count
       FROM categories c
       HAVING project_count > 0 OR c.slug IN (${alwaysVisiblePlaceholders})
       ORDER BY c.sort_order, c.id`,
      ALWAYS_VISIBLE_CATEGORY_SLUGS,
    );
    const [departments] = await pool.query(
      `SELECT d.*, (
         SELECT COUNT(*) FROM projects p
         JOIN departments pd ON pd.id = p.department_id
         JOIN domains dm ON dm.id = p.domain_id
         WHERE pd.id = d.id AND p.status = 1
           AND pd.category_id = p.category_id AND dm.department_id = pd.id
       ) AS project_count
       FROM departments d
       HAVING project_count > 0
          OR d.category_id IN (SELECT id FROM categories WHERE slug IN (${alwaysVisiblePlaceholders}))
       ORDER BY d.sort_order, d.id`,
      ALWAYS_VISIBLE_CATEGORY_SLUGS,
    );
    const [domains] = await pool.query(
      `SELECT dm.*, (
         SELECT COUNT(*) FROM projects p
         JOIN departments d ON d.id = p.department_id
         WHERE p.domain_id = dm.id AND p.status = 1
           AND d.id = dm.department_id AND d.category_id = p.category_id
       ) AS project_count
       FROM domains dm
       HAVING project_count > 0
          OR dm.department_id IN (
            SELECT d.id FROM departments d
            JOIN categories c ON c.id = d.category_id
            WHERE c.slug IN (${alwaysVisiblePlaceholders})
          )
       ORDER BY dm.sort_order, dm.id`,
      ALWAYS_VISIBLE_CATEGORY_SLUGS,
    );

    const uniqueBySlug = (items) => {
      const map = new Map();
      const order = [];
      for (const item of items || []) {
        const key = String(item?.slug || '').trim().toLowerCase();
        if (!key) continue;
        if (!map.has(key)) {
          map.set(key, item);
          order.push(key);
        } else {
          const prev = map.get(key);
          const prevCount = Number(prev?.project_count || 0);
          const nextCount = Number(item?.project_count || 0);
          if (nextCount > prevCount) map.set(key, { ...prev, ...item, project_count: nextCount });
        }
      }
      return order.map((key) => map.get(key));
    };

    const catalog = uniqueBySlug(categories).map((category) => {
      const categoryDepartments = uniqueBySlug(
        departments.filter((department) => department.category_id === category.id),
      );
      const seenDomains = new Map();
      return {
        ...category,
        departments: categoryDepartments.map((department) => {
          const deptDomains = uniqueBySlug(domains.filter((domain) => domain.department_id === department.id));
          const uniqueDomains = [];
          for (const domain of deptDomains) {
            const key = String(domain?.slug || '').trim().toLowerCase();
            if (!key) continue;
            if (!seenDomains.has(key)) {
              seenDomains.set(key, domain);
              uniqueDomains.push(domain);
            } else {
              const prev = seenDomains.get(key);
              prev.project_count = Number(prev.project_count || 0) + Number(domain.project_count || 0);
            }
          }
          return { ...department, domains: uniqueDomains };
        }),
      };
    });

    res.json({ categories: catalog });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load catalog.', error: error.message });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const [[projects]] = await pool.query('SELECT COUNT(*) AS count FROM projects WHERE status = 1');
    const [[categories]] = await pool.query(
      'SELECT COUNT(DISTINCT c.id) AS count FROM categories c JOIN projects p ON p.category_id = c.id AND p.status = 1',
    );
    const [[departments]] = await pool.query(
      'SELECT COUNT(DISTINCT d.id) AS count FROM departments d JOIN projects p ON p.department_id = d.id AND p.status = 1',
    );
    const [[domains]] = await pool.query(
      'SELECT COUNT(DISTINCT dm.id) AS count FROM domains dm JOIN projects p ON p.domain_id = dm.id AND p.status = 1',
    );
    res.json({ projects: projects.count, categories: categories.count, departments: departments.count, domains: domains.count });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load stats.', error: error.message });
  }
});

router.get('/projects', async (req, res) => {
  try {
    const { where, params } = projectFilters(req);
    const whereSql = where.join(' AND ');
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM projects p
       JOIN categories c ON c.id = p.category_id
       JOIN departments d ON d.id = p.department_id AND d.category_id = p.category_id
       JOIN domains dm ON dm.id = p.domain_id AND dm.department_id = p.department_id
       WHERE ${whereSql}`,
      params,
    );

    const page = Math.max(1, Number(req.query.page) || 1);
    const requested = Number(req.query.pageSize || req.query.limit) || 12;
    const pageSize = Math.min(Math.max(1, requested), 200);
    const offset = (page - 1) * pageSize;
    const orderBy = orderByFor(req.query.sort || 'oldest');

    const [projects] = await pool.query(
      `${PROJECT_SELECT} WHERE ${whereSql} ORDER BY ${orderBy} LIMIT ${pageSize} OFFSET ${offset}`,
      params,
    );
    res.json({
      projects: projects.map(stripGatedProjectFields),
      total,
      page,
      pageSize,
      hasMore: offset + projects.length < total,
    });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load projects.', error: error.message });
  }
});

router.get('/projects/code/:projectCode', async (req, res) => {
  try {
    const [[project]] = await pool.query(
      `${PROJECT_SELECT} WHERE p.project_code = ? AND p.status = 1 AND ${VALID_ASSOCIATION}`,
      [String(req.params.projectCode).toUpperCase()],
    );
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    return res.json({ project: stripGatedProjectFields(project) });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load project.', error: error.message });
  }
});

router.get('/projects/:id', async (req, res) => {
  try {
    const [[project]] = await pool.query(
      `${PROJECT_SELECT} WHERE p.id = ? AND p.status = 1 AND ${VALID_ASSOCIATION}`,
      [req.params.id],
    );
    if (!project) return res.status(404).json({ message: 'Project not found.' });

    const [images] = await pool.query('SELECT id, image_url FROM project_images WHERE project_id = ? ORDER BY sort_order, id', [req.params.id]);
    const [related] = await pool.query(
      `${PROJECT_SELECT} WHERE p.status = 1 AND ${VALID_ASSOCIATION} AND p.id <> ? AND (p.department_id = ? OR p.category_id = ?) ORDER BY p.id DESC LIMIT 4`,
      [project.id, project.department_id || 0, project.category_id || 0],
    );
    res.json({
      project: stripGatedProjectFields({ ...project, images }),
      related: related.map(stripGatedProjectFields),
    });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load project.', error: error.message });
  }
});

function normalizeRequestType(value) {
  const raw = String(value || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (['abstract', 'base_paper', 'both'].includes(raw)) return raw;
  return 'both';
}

function makeAccessToken() {
  return crypto.randomBytes(24).toString('hex');
}

function buildTargetedAccess(project, requestType, requestId, token) {
  const full = buildGatedContent(project) || {};
  const base = {
    projectId: project.id,
    projectCode: full.projectCode || '',
    projectTitle: full.projectTitle || '',
    requestType,
    requestId,
  };
  if (requestType === 'abstract') {
    return { ...base, abstract: full.abstract || '' };
  }
  const gateBasePaper = (bp) => {
    const fileEndpoint = `/api/abstract-base-paper-access/file/${requestId}?token=${encodeURIComponent(token)}`;
    const hasFile = Boolean(bp.sourceUrl || bp.pdfUrl);
    return {
      ...bp,
      sourceUrl: hasFile ? fileEndpoint : '',
      pdfUrl: hasFile ? fileEndpoint : '',
      protectedFileUrl: hasFile ? fileEndpoint : '',
    };
  };
  if (requestType === 'base_paper') {
    return { ...base, basePaper: gateBasePaper(full.basePaper || {}) };
  }
  return { ...full, ...base, basePaper: gateBasePaper(full.basePaper || {}) };
}

router.post('/abstract-base-paper-access', async (req, res) => {
  try {
    const body = req.body || {};
    const projectId = Number(body.projectId ?? body.project_id);
    const name = requiredText(body.name, 150);
    const email = requiredText(body.email, 190);
    const mobile = requiredText(body.mobile ?? body.mobileNumber, 30);
    const college = requiredText(body.college, 200);
    const requestType = normalizeRequestType(body.requestType ?? body.request_type ?? body.fileType ?? body.file_type);

    if (!Number.isInteger(projectId) || projectId <= 0) {
      return res.status(400).json({ message: 'Select a valid project.' });
    }
    if (!name) return res.status(400).json({ message: 'Name is required.' });
    if (!email) return res.status(400).json({ message: 'Email is required.' });
    if (!validEmail(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (!mobile) return res.status(400).json({ message: 'Mobile number is required.' });
    if (!validMobile(mobile)) return res.status(400).json({ message: 'Enter a valid mobile number.' });
    if (!college) return res.status(400).json({ message: 'College name is required.' });

    const [[project]] = await pool.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug, dm.name AS domain_name, dm.slug AS domain_slug
       FROM projects p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN domains dm ON dm.id = p.domain_id
       WHERE p.id = ? AND p.status = 1`,
      [projectId],
    );
    if (!project) return res.status(404).json({ message: 'Project not found.' });

    const [saved] = await pool.query(
      `INSERT INTO abstract_base_paper_requests
        (project_id, project_code, project_name, project_title, category_name, category_slug, domain_name, domain_slug, request_type, name, email, mobile, college, access_token, access_token_expires_at, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        project.id,
        project.project_code || null,
        String(project.title).slice(0, 200),
        String(project.title).slice(0, 255),
        project.category_name || null,
        project.category_slug || null,
        project.domain_name || null,
        project.domain_slug || null,
        requestType,
        name, email, mobile, college,
        null,
        null,
      ],
    );

    return res.status(201).json({
      message: 'Your request has been submitted successfully. Our team will contact you soon.',
      requestId: saved.insertId,
      submittedAt: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to save your details right now.', error: error.message });
  }
});

router.get('/abstract-base-paper-access/file/:requestId', async (req, res) => {
  return res.status(403).json({ message: 'Abstract and Base Paper files are not available for direct download. Our team will contact you soon.' });
});

router.post('/contact', async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body || {};
    if (!name || !email || !message) {
      return res.status(400).json({ message: 'Name, email and message are required.' });
    }
    await pool.query(
      'INSERT INTO contact_messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)',
      [String(name).slice(0, 150), String(email).slice(0, 190), phone || null, subject || 'Website enquiry', String(message)],
    );
    res.status(201).json({ message: 'Thank you! Your enquiry has been sent. We will contact you soon.' });
  } catch (error) {
    res.status(500).json({ message: 'Unable to send your enquiry.', error: error.message });
  }
});

router.post('/orders', async (req, res) => {
  try {
    const { projectId, name, email, phone, college, message } = req.body || {};
    if (!projectId || !name || !email || !phone) {
      return res.status(400).json({ message: 'Project, name, email and phone are required.' });
    }

    const [[project]] = await pool.query(
      `SELECT id, project_code, title, price, discount_percent,
              ROUND(price * (100 - LEAST(GREATEST(COALESCE(discount_percent, 0), 0), 100)) / 100, 2) AS final_price
       FROM projects WHERE id = ? AND status = 1`,
      [projectId],
    );
    if (!project) return res.status(404).json({ message: 'Project not found.' });
    const chargedAmount = Number(project.final_price ?? project.price ?? 0);

    await pool.query(
      'INSERT INTO students (name, email, phone, college) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), phone = VALUES(phone), college = VALUES(college)',
      [String(name), String(email), String(phone), college || null],
    );
    const [[student]] = await pool.query('SELECT id FROM students WHERE email = ?', [String(email)]);

    const orderNo = `S3-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const [orderResult] = await pool.query(
      `INSERT INTO orders (order_no, project_id, student_id, name, email, phone, college, message, amount, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'New')`,
      [orderNo, project.id, student.id, String(name), String(email), String(phone), college || null, message || null, chargedAmount],
    );

    await pool.query(
      'INSERT INTO order_items (order_id, project_id, title, price) VALUES (?, ?, ?, ?)',
      [orderResult.insertId, project.id, project.title, chargedAmount],
    );

    res.status(201).json({
      message: 'Order placed successfully. Our team will call you shortly.',
      order: { orderNo, projectCode: project.project_code, projectTitle: project.title, amount: chargedAmount, originalAmount: Number(project.price || 0), discountPercent: Number(project.discount_percent || 0) },
    });
  } catch (error) {
    res.status(500).json({ message: 'Unable to place your order.', error: error.message });
  }
});

module.exports = router;
