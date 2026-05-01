const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authenticateToken = (req, res, next) => {
  console.log('[AUTH] Request to:', req.method, req.path);
  console.log('[AUTH] Headers:', req.headers);
  console.log('[AUTH] Body:', req.body);

  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    console.log('[AUTH] No token provided');
    return res.status(401).json({ error: 'Токен не предоставлен' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      console.log('[AUTH] Invalid token:', err.message);
      return res.status(403).json({ error: 'Недействительный токен' });
    }
    console.log('[AUTH] Token valid, user:', user);
    req.user = user;
    next();
  });
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Не авторизован' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Недостаточно прав' });
    }

    next();
  };
};

module.exports = { authenticateToken, authorizeRoles };
