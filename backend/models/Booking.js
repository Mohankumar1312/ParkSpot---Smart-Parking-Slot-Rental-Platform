const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  slot: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingSlot', required: true },
  vehicle: {
    type: { type: String, enum: ['2-wheeler', '4-wheeler'], required: true },
    licensePlate: String,
  },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  pricingType: { type: String, enum: ['hourly', 'daily', 'monthly'], required: true },
  totalAmount: { type: Number, required: true },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'completed'],
    default: 'pending',
  },
  notes: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);
