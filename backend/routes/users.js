const express = require('express');
const router  = express.Router();
const { body } = require('express-validator');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

// GET /api/users/me
router.get('/me', protect, (req, res) => {
  // req.user already excludes password (selected with -password in protect middleware)
  res.json(req.user);
});

// PUT /api/users/me — #9 strict field whitelist, no password change here
router.put('/me',
  protect,
  [
    body('name').optional().trim().isLength({ max: 80 }).escape(),
    body('phone').optional().trim().isMobilePhone().withMessage('Invalid phone'),
    body('vehicles').optional().isArray({ max: 5 }).withMessage('Max 5 vehicles'),
    body('vehicles.*.type').optional().isIn(['2-wheeler', '4-wheeler']),
    body('vehicles.*.licensePlate').optional().trim().isLength({ max: 20 }).escape(),
  ],
  validate,
  async (req, res) => {
    try {
      const { name, phone, vehicles } = req.body;
      const user = await User.findById(req.user._id);
      if (!user) return res.status(404).json({ message: 'User not found' });

      // Only update whitelisted fields — cannot change email/role/password via this endpoint
      if (name !== undefined)     user.name = name;
      if (phone !== undefined)    user.phone = phone;
      if (vehicles !== undefined) user.vehicles = vehicles;

      await user.save();
      const { password: _, ...safe } = user.toObject();
      res.json(safe);
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
  }
);

// GET /api/users — admin only
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 }).limit(500);
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
