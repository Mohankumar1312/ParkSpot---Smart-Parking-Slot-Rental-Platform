const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const vehicleSchema = new mongoose.Schema({
  type: { type: String, enum: ['2-wheeler', '4-wheeler'], required: true },
  licensePlate: { type: String, trim: true, maxlength: 20 },
}, { _id: false });

const userSchema = new mongoose.Schema({
  name:       { type: String, required: true, trim: true, maxlength: 80 },
  email:      { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:   { type: String, required: true, minlength: 8 },
  role:       { type: String, enum: ['driver', 'owner', 'admin'], default: 'driver' },
  phone:      { type: String, trim: true, maxlength: 20 },
  isVerified: { type: Boolean, default: false },
  vehicles:   { type: [vehicleSchema], default: [], validate: v => v.length <= 5 },

  // #19 — track failed login attempts for future lockout implementation
  loginAttempts: { type: Number, default: 0, select: false },
  lockUntil:     { type: Date, select: false },
}, { timestamps: true });

// #17 — hash with cost factor 12 (OWASP minimum for bcrypt)
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password);
};

// Never return password in JSON responses
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.loginAttempts;
  delete obj.lockUntil;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
