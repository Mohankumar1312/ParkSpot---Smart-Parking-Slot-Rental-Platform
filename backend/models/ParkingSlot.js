const mongoose = require('mongoose');

const parkingSlotSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String },
  address: { type: String, required: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }, // [lng, lat]
  },
  photos: [String],
  totalSlots: { type: Number, required: true, default: 1 },
  vehicleTypes: [{ type: String, enum: ['2-wheeler', '4-wheeler'] }],
  pricing: {
    hourly: { type: Number },
    daily: { type: Number },
    monthly: { type: Number },
  },
  availabilitySchedule: {
    openTime: { type: String, default: '00:00' },
    closeTime: { type: String, default: '23:59' },
    daysOpen: [{ type: String, enum: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] }],
  },
  blockedDates: [Date],
  autoApprove: { type: Boolean, default: true },
  isActive: { type: Boolean, default: true },
  isVerified: { type: Boolean, default: false },
}, { timestamps: true });

parkingSlotSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('ParkingSlot', parkingSlotSchema);
