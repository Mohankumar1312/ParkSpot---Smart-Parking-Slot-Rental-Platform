const express  = require('express');
const router   = express.Router();
const { body } = require('express-validator');
const Dispute  = require('../models/Dispute');
const Booking  = require('../models/Booking');
const { protect, adminOnly } = require('../middleware/auth');
const { validate, mongoIdParam } = require('../middleware/validate');

// POST /api/disputes — driver or owner raises a dispute on a booking
router.post('/',
  protect,
  [
    body('bookingId').isMongoId().withMessage('Invalid booking ID'),
    body('reason').trim().notEmpty().isLength({ max: 100 }).escape(),
    body('description').trim().notEmpty().isLength({ max: 1000 }).escape(),
  ],
  validate,
  async (req, res) => {
    try {
      const { bookingId, reason, description } = req.body;
      const booking = await Booking.findById(bookingId).populate('slot');
      if (!booking) return res.status(404).json({ message: 'Booking not found' });

      const isUser  = booking.user.toString() === req.user._id.toString();
      const isOwner = booking.slot?.owner?.toString() === req.user._id.toString();
      if (!isUser && !isOwner)
        return res.status(403).json({ message: 'You are not part of this booking' });

      const againstId = isUser ? booking.slot?.owner : booking.user;

      const existing = await Dispute.findOne({ booking: bookingId, raisedBy: req.user._id });
      if (existing) return res.status(400).json({ message: 'You already raised a dispute for this booking' });

      const dispute = await Dispute.create({
        booking: bookingId,
        raisedBy: req.user._id,
        against: againstId,
        reason, description,
      });
      res.status(201).json(dispute);
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
  }
);

// GET /api/disputes/my — user's own disputes
router.get('/my', protect, async (req, res) => {
  try {
    const disputes = await Dispute.find({ raisedBy: req.user._id })
      .populate('booking', 'startTime endTime totalAmount status')
      .populate('against', 'name email')
      .sort({ createdAt: -1 });
    res.json(disputes);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/disputes — admin: all disputes
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const disputes = await Dispute.find()
      .populate('raisedBy', 'name email role')
      .populate('against',  'name email role')
      .populate({ path: 'booking', populate: { path: 'slot', select: 'title address' } })
      .sort({ createdAt: -1 });
    res.json(disputes);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// PATCH /api/disputes/:id — admin resolves or dismisses
router.patch('/:id',
  protect, adminOnly,
  mongoIdParam('id'),
  [
    body('status').isIn(['under_review', 'resolved', 'dismissed']).withMessage('Invalid status'),
    body('resolution').optional().trim().isLength({ max: 1000 }).escape(),
  ],
  validate,
  async (req, res) => {
    try {
      const dispute = await Dispute.findById(req.params.id);
      if (!dispute) return res.status(404).json({ message: 'Dispute not found' });

      dispute.status     = req.body.status;
      dispute.resolution = req.body.resolution || dispute.resolution;
      dispute.resolvedBy = req.user._id;
      await dispute.save();
      res.json(dispute);
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
  }
);

module.exports = router;
