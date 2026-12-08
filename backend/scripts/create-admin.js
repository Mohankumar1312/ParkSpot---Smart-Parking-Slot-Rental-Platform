/**
 * ParkSpot — Create Admin Account
 * ─────────────────────────────────
 * Run this ONCE to create the first admin user.
 * Admin accounts cannot be created through the UI by design.
 *
 * Usage:
 *   cd backend
 *   node scripts/create-admin.js
 */

const mongoose = require('mongoose');
const dotenv   = require('dotenv');
dotenv.config();

const User = require('../models/User');

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB...\n');

    const existing = await User.findOne({ email: 'admin@parkspot.com' });
    if (existing) {
      console.log('⚠️  Admin already exists — skipping creation.');
      console.log('   Email: admin@parkspot.com');
      process.exit(0);
    }

    await User.create({
      name:     'Platform Admin',
      email:    'admin@parkspot.com',
      password: 'Admin@1234',
      role:     'admin',
      phone:    '9000000001',
    });

    console.log('✅ Admin account created successfully!\n');
    console.log('═══════════════════════════════════════');
    console.log('  Email:    admin@parkspot.com');
    console.log('  Password: Admin@1234');
    console.log('  Role:     admin');
    console.log('═══════════════════════════════════════');
    console.log('  ⚠️  Change the password after login!');
    console.log('═══════════════════════════════════════\n');

    process.exit(0);
  } catch (err) {
    console.error('Failed:', err.message);
    process.exit(1);
  }
};

createAdmin();
