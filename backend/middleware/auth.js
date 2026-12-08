const jwt  = require('jsonwebtoken');
const User = require('../models/User');

// #4 #5 — JWT verification + role-based guards
const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorised — no token' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],  // pin algorithm — prevents "alg: none" attack
    });

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      // Token was valid but user has since been deleted
      return res.status(401).json({ message: 'Not authorised — user no longer exists' });
    }

    req.user = user;
    next();
  } catch (err) {
    // Distinguish expired tokens from invalid ones for better UX logging
    const msg = err.name === 'TokenExpiredError'
      ? 'Not authorised — token expired'
      : 'Not authorised — invalid token';
    return res.status(401).json({ message: msg });
  }
};

// #3 #5 — owner route guard
const ownerOnly = (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'Not authorised' });
  if (req.user.role === 'owner' || req.user.role === 'admin') return next();
  res.status(403).json({ message: 'Forbidden — owner access required' });
};

// #3 #5 — admin route guard
const adminOnly = (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'Not authorised' });
  if (req.user.role === 'admin') return next();
  res.status(403).json({ message: 'Forbidden — admin access required' });
};

module.exports = { protect, ownerOnly, adminOnly };
