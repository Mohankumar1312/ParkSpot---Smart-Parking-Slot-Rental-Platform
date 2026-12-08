const { validationResult, body, param } = require('express-validator');

// Runs after a validator chain — returns 422 if any rule failed
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array().map(e => ({ field: e.path, message: e.msg })) });
  }
  next();
};

// ── Auth validators ───────────────────────────────────────────
const registerRules = [
  body('name')
    .trim().notEmpty().withMessage('Name is required')
    .isLength({ max: 80 }).withMessage('Name too long')
    .escape(),
  body('email')
    .trim().isEmail().withMessage('Valid email required')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/).withMessage('Password must contain an uppercase letter')
    .matches(/[0-9]/).withMessage('Password must contain a number'),
  body('role')
    .optional()
    .isIn(['driver', 'owner']).withMessage('Role must be driver or owner'),
  body('phone')
    .optional().trim()
    .isMobilePhone().withMessage('Invalid phone number'),
];

const loginRules = [
  body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password required'),
];

// ── Booking validators ────────────────────────────────────────
const bookingRules = [
  body('slotId').trim().notEmpty().isMongoId().withMessage('Invalid slot ID'),
  body('vehicle.type')
    .isIn(['2-wheeler', '4-wheeler']).withMessage('Invalid vehicle type'),
  body('vehicle.licensePlate')
    .trim().notEmpty().withMessage('Licence plate required')
    .isLength({ max: 20 }).withMessage('Licence plate too long')
    .escape(),
  body('startTime').isISO8601().withMessage('startTime must be a valid date'),
  body('endTime')
    .isISO8601().withMessage('endTime must be a valid date')
    .custom((end, { req }) => {
      if (new Date(end) <= new Date(req.body.startTime)) {
        throw new Error('endTime must be after startTime');
      }
      return true;
    }),
  body('pricingType')
    .isIn(['hourly', 'daily', 'monthly']).withMessage('Invalid pricing type'),
];

// ── Slot validators ───────────────────────────────────────────
const slotRules = [
  body('title').trim().notEmpty().isLength({ max: 120 }).escape(),
  body('address').trim().notEmpty().isLength({ max: 300 }).escape(),
  body('totalSlots').isInt({ min: 1, max: 500 }).withMessage('totalSlots must be 1–500'),
  body('location.coordinates')
    .isArray({ min: 2, max: 2 }).withMessage('Coordinates must be [lng, lat]'),
  body('location.coordinates.*')
    .isFloat({ min: -180, max: 180 }).withMessage('Invalid coordinate value'),
  body('pricing.hourly').optional().isFloat({ min: 0 }),
  body('pricing.daily').optional().isFloat({ min: 0 }),
  body('pricing.monthly').optional().isFloat({ min: 0 }),
];

// ── Param validators ──────────────────────────────────────────
const mongoIdParam = (name) =>
  param(name).isMongoId().withMessage(`${name} must be a valid ID`);

module.exports = { validate, registerRules, loginRules, bookingRules, slotRules, mongoIdParam };
