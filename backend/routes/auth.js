const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');
const bcrypt  = require('bcryptjs');
const User    = require('../models/User');
const { validate, registerRules, loginRules } = require('../middleware/validate');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '7d',       // reduced from 30d — principle of least privilege
    algorithm: 'HS256',
  });

// POST /api/auth/register
router.post('/register', registerRules, validate, async (req, res) => {
  try {
    const { name, email, password, role, phone } = req.body;

    // #3 #5 — prevent self-promotion to admin via API
    const safeRole = role === 'admin' ? 'driver' : (role || 'driver');

    const exists = await User.findOne({ email });
    if (exists) {
      // #19 — don't reveal whether the email is taken (enumeration prevention)
      return res.status(400).json({ message: 'Registration failed — please check your details' });
    }

    const user = await User.create({ name, email, password: password, role: safeRole, phone });

    res.status(201).json({
      _id:   user._id,
      name:  user.name,
      email: user.email,
      role:  user.role,
      token: generateToken(user._id),
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', loginRules, validate, async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    // #17 #19 — timing-safe compare even when user not found (prevents user enumeration)
    const dummyHash = '$2a$10$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ01234';
    const isMatch = user
      ? await bcrypt.compare(password, user.password)
      : await bcrypt.compare(password, dummyHash); // runs regardless — same timing

    if (!user || !isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({
      _id:   user._id,
      name:  user.name,
      email: user.email,
      role:  user.role,
      token: generateToken(user._id),
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
