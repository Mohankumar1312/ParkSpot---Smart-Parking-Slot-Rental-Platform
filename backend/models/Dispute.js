const mongoose = require('mongoose');

const disputeSchema = new mongoose.Schema({
  booking:     { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  raisedBy:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  against:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reason:      { type: String, required: true, maxlength: 100 },
  description: { type: String, required: true, maxlength: 1000 },
  status:      { type: String, enum: ['open', 'under_review', 'resolved', 'dismissed'], default: 'open' },
  resolution:  { type: String, maxlength: 1000 },
  resolvedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('Dispute', disputeSchema);
