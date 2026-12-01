const express = require('express');
const pool = require('../db');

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

router.get('/health', (req, res) => res.json({ ok: true, service: 'ieee-projects-madurai-backend' }));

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
       FROM categories c HAVING project_count > 0 ORDER BY c.sort_order, c.id`,
    );
    const [departments] = await pool.query(
      `SELECT d.*, (
         SELECT COUNT(*) FROM projects p
         JOIN departments pd ON pd.id = p.department_id
         JOIN domains dm ON dm.id = p.domain_id
         WHERE pd.id = d.id AND p.status = 1
           AND pd.category_id = p.category_id AND dm.department_id = pd.id
       ) AS project_count
       FROM departments d HAVING project_count > 0 ORDER BY d.sort_order, d.id`,
    );
    const [domains] = await pool.query(
      `SELECT dm.*, (
         SELECT COUNT(*) FROM projects p
         JOIN departments d ON d.id = p.department_id
         WHERE p.domain_id = dm.id AND p.status = 1
           AND d.id = dm.department_id AND d.category_id = p.category_id
       ) AS project_count
       FROM domains dm HAVING project_count > 0 ORDER BY dm.sort_order, dm.id`,
    );

    const catalog = categories.map((category) => ({
      ...category,
      departments: departments
        .filter((department) => department.category_id === category.id)
        .map((department) => ({
          ...department,
          domains: domains.filter((domain) => domain.department_id === department.id),
        })),
    }));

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
      projects,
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
    return res.json({ project });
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
    res.json({ project: { ...project, images }, related });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load project.', error: error.message });
  }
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
