const express  = require('express');
const router   = express.Router();
const { body } = require('express-validator');
const Booking  = require('../models/Booking');
const ParkingSlot = require('../models/ParkingSlot');
const { protect, ownerOnly } = require('../middleware/auth');
const { validate, bookingRules, mongoIdParam } = require('../middleware/validate');
const notify   = require('../services/notify');

// Valid status transitions per actor — #5 RBAC on data mutation
const DRIVER_TRANSITIONS = { pending: ['cancelled'], confirmed: ['cancelled'] };
const OWNER_TRANSITIONS  = { pending: ['confirmed', 'cancelled'], confirmed: ['cancelled', 'completed'] };
const ADMIN_TRANSITIONS  = { pending: ['confirmed','cancelled'], confirmed: ['cancelled','completed'], completed: [], cancelled: [] };

const canTransition = (role, currentStatus, nextStatus) => {
  const map = role === 'admin' ? ADMIN_TRANSITIONS
    : role === 'owner' ? OWNER_TRANSITIONS
    : DRIVER_TRANSITIONS;
  return (map[currentStatus] || []).includes(nextStatus);
};

// POST /api/bookings
router.post('/', protect, bookingRules, validate, async (req, res) => {
  try {
    const { slotId, vehicle, startTime, endTime, pricingType } = req.body;
    const slot = await ParkingSlot.findById(slotId).populate('owner', 'name email');

    if (!slot || !slot.isActive || !slot.isVerified)
      return res.status(404).json({ message: 'Slot not available' });

    // #6 — ensure start < end (also checked in validator but double-safe)
    const start = new Date(startTime);
    const end   = new Date(endTime);
    if (end <= start) return res.status(422).json({ message: 'endTime must be after startTime' });

    // Pricing calculation — server-side only, never trust client total
    const hours = Math.ceil((end - start) / (1000 * 60 * 60));
    let totalAmount = 0;
    if (pricingType === 'hourly') totalAmount = hours * (slot.pricing.hourly || 0);
    else if (pricingType === 'daily')  totalAmount = Math.ceil(hours / 24) * (slot.pricing.daily || 0);
    else if (pricingType === 'monthly') totalAmount = slot.pricing.monthly || 0;

    const status = slot.autoApprove ? 'confirmed' : 'pending';

    const booking = await Booking.create({
      user: req.user._id, slot: slotId, vehicle, startTime, endTime,
      pricingType, totalAmount, status,
    });

    if (status === 'confirmed') {
      notify.bookingConfirmed({
        userEmail: req.user.email, userName: req.user.name,
        slotTitle: slot.title, slotAddress: slot.address,
        startTime, endTime, totalAmount, bookingId: booking._id,
      }).catch(() => {});
    }
    notify.newBookingForOwner({
      ownerEmail: slot.owner.email, ownerName: slot.owner.name,
      userName: req.user.name, slotTitle: slot.title, startTime, endTime,
    }).catch(() => {});

    res.status(201).json(booking);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/bookings/my
router.get('/my', protect, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('slot', 'title address pricing')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/bookings/slot/:slotId — owner only
router.get('/slot/:slotId', protect, ownerOnly, mongoIdParam('slotId'), validate, async (req, res) => {
  try {
    const slot = await ParkingSlot.findById(req.params.slotId);
    if (!slot) return res.status(404).json({ message: 'Slot not found' });

    if (slot.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Forbidden' });

    const bookings = await Booking.find({ slot: req.params.slotId })
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(200);
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// PATCH /api/bookings/:id/status
router.patch('/:id/status',
  protect,
  mongoIdParam('id'),
  body('status').isIn(['pending','confirmed','cancelled','completed']).withMessage('Invalid status'),
  validate,
  async (req, res) => {
    try {
      const booking = await Booking.findById(req.params.id)
        .populate('slot')
        .populate('user', 'name email');
      if (!booking) return res.status(404).json({ message: 'Booking not found' });

      const isSlotOwner = booking.slot.owner.toString() === req.user._id.toString();
      const isBookingUser = booking.user._id.toString() === req.user._id.toString();
      const isAdmin = req.user.role === 'admin';

      if (!isSlotOwner && !isBookingUser && !isAdmin)
        return res.status(403).json({ message: 'Forbidden' });

      // #5 — RBAC: validate the transition is permitted for this actor
      const actorRole = isAdmin ? 'admin' : isSlotOwner ? 'owner' : 'driver';
      if (!canTransition(actorRole, booking.status, req.body.status)) {
        return res.status(422).json({
          message: `Transition from "${booking.status}" to "${req.body.status}" is not allowed for your role`,
        });
      }

      booking.status = req.body.status;
      await booking.save();

      if (req.body.status === 'cancelled') {
        notify.bookingCancelled({
          userEmail: booking.user.email, userName: booking.user.name,
          slotTitle: booking.slot.title, bookingId: booking._id,
        }).catch(() => {});
      }
      if (req.body.status === 'confirmed') {
        notify.bookingConfirmed({
          userEmail: booking.user.email, userName: booking.user.name,
          slotTitle: booking.slot.title, slotAddress: booking.slot.address,
          startTime: booking.startTime, endTime: booking.endTime,
          totalAmount: booking.totalAmount, bookingId: booking._id,
        }).catch(() => {});
      }

      res.json(booking);
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
  }
);

module.exports = router;
