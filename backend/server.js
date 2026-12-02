require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const path = require('path');
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');
const app = express();
const allowedOrigins = [
  'http://localhost:5175',
  'http://127.0.0.1:5175',
];

app.use(cors({
  origin: (origin, callback) => {
    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      /\.vercel\.app$/.test(new URL(origin).hostname)
    ) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
// Protect base-paper files from direct public access; serve via gated endpoint.
// Allow admin preview when a valid admin JWT is provided (header or ?token=).
app.use('/uploads/papers', (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : String(req.query.token || '');
  if (token) {
    try {
      jwt.verify(token, process.env.JWT_SECRET || 'change-this-secret');
      return next();
    } catch (_) { /* fall through to 403 */ }
  }
  return res.status(403).json({ message: 'Direct access to base paper files is not allowed. Please request access through the project page.' });
});
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);

app.use((error, req, res, next) => {
  console.error(error.message);
  res.status(error.status || 500).json({ message: error.message || 'Server error.' });
});

const port = Number(process.env.PORT || 4001);
app.listen(port, () => console.log(`Backend running at http://localhost:${port}`));