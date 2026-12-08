const mongoose = require('mongoose');

/**
 * #16 — Database security checklist (enforced outside this file):
 *  ✓ MONGO_URI uses a least-privilege DB user (readWrite on parkspot DB only)
 *  ✓ Atlas: IP allowlist set to your server IP, never 0.0.0.0/0
 *  ✓ Atlas: network peering or private endpoint preferred for production
 *  ✓ Connection string in .env only — never committed to git
 */
const connectDB = async () => {
  try {
    mongoose.set('strictQuery', true);  // #6 — reject unknown query fields

    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,   // fail fast if DB unreachable at startup
      socketTimeoutMS: 45000,
    });

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[dev] MongoDB connected: ${conn.connection.host}`);
    }
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }
};

// Log slow queries in dev to surface N+1 and unindexed queries early
if (process.env.NODE_ENV !== 'production') {
  mongoose.set('debug', (coll, op, ...args) => {
    // only log — never expose in HTTP responses
    console.log(`[mongoose] ${coll}.${op}`, JSON.stringify(args).slice(0, 200));
  });
}

module.exports = connectDB;
