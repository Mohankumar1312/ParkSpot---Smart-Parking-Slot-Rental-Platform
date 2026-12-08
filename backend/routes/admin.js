const express  = require('express');
const router   = express.Router();
const { body } = require('express-validator');
const User     = require('../models/User');
const ParkingSlot = require('../models/ParkingSlot');
const Booking  = require('../models/Booking');
const { protect, adminOnly } = require('../middleware/auth');
const { validate, mongoIdParam } = require('../middleware/validate');

// #3 — every admin route locked behind protect + adminOnly
router.use(protect, adminOnly);

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const [totalUsers, totalOwners, totalSlots, totalBookings, confirmedBookings] =
      await Promise.all([
        User.countDocuments({ role: 'driver' }),
        User.countDocuments({ role: 'owner' }),
        ParkingSlot.countDocuments({ isActive: true }),
        Booking.countDocuments(),
        Booking.find({ status: { $in: ['confirmed', 'completed'] } }).select('totalAmount'),
      ]);

    const totalRevenue = confirmedBookings.reduce((s, b) => s + (b.totalAmount || 0), 0);
    const [confirmedCount, completedCount, pendingCount, cancelledCount] = await Promise.all([
      Booking.countDocuments({ status: 'confirmed' }),
      Booking.countDocuments({ status: 'completed' }),
      Booking.countDocuments({ status: 'pending' }),
      Booking.countDocuments({ status: 'cancelled' }),
    ]);

    res.json({
      totalUsers, totalOwners, totalSlots, totalBookings, totalRevenue,
      bookingsByStatus: { confirmed: confirmedCount, completed: completedCount, pending: pendingCount, cancelled: cancelledCount },
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/admin/users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 }).limit(500);
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', mongoIdParam('id'), validate, async (req, res) => {
  try {
    // #3 — prevent admin self-deletion
    if (req.params.id === req.user._id.toString())
      return res.status(400).json({ message: 'Admins cannot delete their own account' });

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') return res.status(403).json({ message: 'Cannot delete another admin' });

    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User removed' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/admin/slots
router.get('/slots', async (req, res) => {
  try {
    const slots = await ParkingSlot.find()
      .populate('owner', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(500);
    res.json(slots);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// PATCH /api/admin/slots/:id/verify
router.patch('/slots/:id/verify',
  mongoIdParam('id'),
  body('isVerified').isBoolean().withMessage('isVerified must be boolean'),
  validate,
  async (req, res) => {
    try {
      const slot = await ParkingSlot.findByIdAndUpdate(
        req.params.id,
        { isVerified: req.body.isVerified },
        { new: true }
      );
      if (!slot) return res.status(404).json({ message: 'Slot not found' });
      res.json(slot);
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
  }
);

// DELETE /api/admin/slots/:id
router.delete('/slots/:id', mongoIdParam('id'), validate, async (req, res) => {
  try {
    const slot = await ParkingSlot.findByIdAndUpdate(
      req.params.id, { isActive: false }, { new: true }
    );
    if (!slot) return res.status(404).json({ message: 'Slot not found' });
    res.json({ message: 'Slot deactivated' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/admin/bookings
router.get('/bookings', async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('user', 'name email')
      .populate('slot', 'title address')
      .sort({ createdAt: -1 })
      .limit(500);
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// PATCH /api/admin/bookings/:id/status
router.patch('/bookings/:id/status',
  mongoIdParam('id'),
  body('status').isIn(['pending','confirmed','cancelled','completed']).withMessage('Invalid status'),
  validate,
  async (req, res) => {
    try {
      const booking = await Booking.findByIdAndUpdate(
        req.params.id, { status: req.body.status }, { new: true }
      );
      if (!booking) return res.status(404).json({ message: 'Booking not found' });
      res.json(booking);
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
  }
);

// GET /api/admin/reports/revenue
router.get('/reports/revenue', async (req, res) => {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const data = await Booking.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo }, status: { $in: ['confirmed','completed'] } } },
      { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, revenue: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/admin/reports/utilization
router.get('/reports/utilization', async (req, res) => {
  try {
    const data = await Booking.aggregate([
      { $group: { _id: '$slot', bookings: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      { $sort: { bookings: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'parkingslots', localField: '_id', foreignField: '_id', as: 'slot' } },
      { $unwind: '$slot' },
      { $project: { bookings: 1, revenue: 1, 'slot.title': 1, 'slot.address': 1 } },
    ]);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
