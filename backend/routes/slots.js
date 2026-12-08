const express  = require('express');
const router   = express.Router();
const ParkingSlot = require('../models/ParkingSlot');
const { protect, ownerOnly } = require('../middleware/auth');
const { validate, slotRules, mongoIdParam } = require('../middleware/validate');
const { body } = require('express-validator');

// GET /api/slots  — public search
router.get('/', async (req, res) => {
  try {
    const { lat, lng, vehicleType } = req.query;
    // #6 — sanitise and clamp numeric params
    const maxDistance = Math.min(Math.abs(parseInt(req.query.maxDistance) || 5000), 50000);
    let query = { isActive: true, isVerified: true };

    if (lat && lng) {
      const parsedLat = parseFloat(lat);
      const parsedLng = parseFloat(lng);
      if (isNaN(parsedLat) || isNaN(parsedLng) ||
          parsedLat < -90 || parsedLat > 90 ||
          parsedLng < -180 || parsedLng > 180) {
        return res.status(422).json({ message: 'Invalid coordinates' });
      }
      query.location = {
        $near: {
          $geometry: { type: 'Point', coordinates: [parsedLng, parsedLat] },
          $maxDistance: maxDistance,
        },
      };
    }

    // #6 — whitelist vehicleType against schema enum
    const VALID_VEHICLE_TYPES = ['2-wheeler', '4-wheeler'];
    if (vehicleType) {
      if (!VALID_VEHICLE_TYPES.includes(vehicleType)) {
        return res.status(422).json({ message: 'Invalid vehicleType' });
      }
      query.vehicleTypes = vehicleType;
    }

    const slots = await ParkingSlot.find(query)
      .populate('owner', 'name phone')   // #9 — do NOT expose owner email publicly
      .limit(50);                         // hard pagination cap
    res.json(slots);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/slots/owner/my-listings — must come before /:id
router.get('/owner/my-listings', protect, ownerOnly, async (req, res) => {
  try {
    const slots = await ParkingSlot.find({ owner: req.user._id });
    res.json(slots);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/slots/:id — public
router.get('/:id', mongoIdParam('id'), validate, async (req, res) => {
  try {
    const slot = await ParkingSlot.findById(req.params.id)
      .populate('owner', 'name phone'); // #9 — no email on public endpoint
    if (!slot) return res.status(404).json({ message: 'Slot not found' });
    res.json(slot);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/slots — owner creates listing
router.post('/', protect, ownerOnly, slotRules, validate, async (req, res) => {
  try {
    // #9 — destructure only the fields we accept; ignore owner/isVerified/isActive from body
    const { title, description, address, location, totalSlots, vehicleTypes,
            pricing, availabilitySchedule, blockedDates, autoApprove } = req.body;

    const slot = await ParkingSlot.create({
      title, description, address, location, totalSlots, vehicleTypes,
      pricing, availabilitySchedule, blockedDates, autoApprove,
      owner: req.user._id,
      isVerified: false, // admin must verify — cannot be set by owner
      isActive: true,
    });
    res.status(201).json(slot);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Middleware: run full slotRules only if this is NOT a simple isActive toggle
const conditionalSlotRules = (req, res, next) => {
  const keys = Object.keys(req.body);
  if (keys.length === 1 && keys[0] === 'isActive') {
    return body('isActive').isBoolean().run(req).then(() => next());
  }
  return Promise.all(slotRules.map((rule) => rule.run(req))).then(() => next());
};

// PUT /api/slots/:id — owner updates listing
router.put('/:id', protect, ownerOnly, mongoIdParam('id'), conditionalSlotRules, validate, async (req, res) => {
  try {
    const slot = await ParkingSlot.findById(req.params.id);
    if (!slot) return res.status(404).json({ message: 'Slot not found' });

    if (slot.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Forbidden' });

    // #9 — whitelist updatable fields and only update those present in req.body
    const allowedFields = [
      'title', 'description', 'address', 'location', 'totalSlots',
      'vehicleTypes', 'pricing', 'availabilitySchedule', 'blockedDates',
      'autoApprove', 'isActive'
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        slot[field] = req.body[field];
      }
    });

    await slot.save();
    res.json(slot);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/slots/:id — soft-delete
router.delete('/:id', protect, ownerOnly, mongoIdParam('id'), validate, async (req, res) => {
  try {
    const slot = await ParkingSlot.findById(req.params.id);
    if (!slot) return res.status(404).json({ message: 'Slot not found' });

    if (slot.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Forbidden' });

    slot.isActive = false;
    await slot.save();
    res.json({ message: 'Listing deactivated' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
