const jwt = require('jsonwebtoken');

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) return res.status(401).json({ message: 'Admin login required.' });

  try {
    req.admin = jwt.verify(token, process.env.JWT_SECRET || 'change-this-secret');
    next();
  } catch {
    return res.status(401).json({ message: 'Session expired. Please login again.' });
  }
}

module.exports = auth;
