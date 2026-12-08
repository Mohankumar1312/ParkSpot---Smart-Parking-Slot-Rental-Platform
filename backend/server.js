const express  = require('express');
const cors     = require('cors');
const helmet   = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const xss      = require('xss-clean');
const dotenv   = require('dotenv');
const connectDB = require('./config/db');

dotenv.config();

// ── Startup guards ────────────────────────────────────────────
const REQUIRED_ENV = ['MONGO_URI', 'JWT_SECRET'];
REQUIRED_ENV.forEach((key) => {
  if (!process.env[key]) {
    console.error(`FATAL: missing required env var "${key}". Exiting.`);
    process.exit(1);
  }
});

if (process.env.JWT_SECRET.length < 32) {
  console.error('FATAL: JWT_SECRET must be at least 32 characters. Exiting.');
  process.exit(1);
}

connectDB();

const app = express();
const IS_PROD = process.env.NODE_ENV === 'production';

// ── Security headers (Helmet) ─────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: IS_PROD ? {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc:  ["'self'"],
      styleSrc:   ["'self'", 'https:'],
      imgSrc:     ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'https:'],
      fontSrc:    ["'self'", 'https://fonts.gstatic.com'],
      objectSrc:  ["'none'"],
      upgradeInsecureRequests: [],
    },
  } : false, // Disable CSP in development to avoid blocking localhost requests
  hsts: IS_PROD ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
}));

// ── CORS — explicit whitelist, no wildcard ────────────────────
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000,http://localhost:3001')
  .split(',')
  .map((o) => o.trim());

app.use(cors({
  origin: (origin, cb) => {
    // In development allow all localhost origins and no-origin requests
    if (!IS_PROD) return cb(null, true);
    if (!origin) return cb(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    cb(new Error(`CORS: origin "${origin}" not allowed`));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// ── Body parsing — cap payload size to 10 kb ─────────────────
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ── NoSQL injection sanitisation ─────────────────────────────
// #6 — strips $ and . operators from req.body / req.params / req.query
app.use(mongoSanitize({ replaceWith: '_' }));

// ── XSS sanitisation ─────────────────────────────────────────
// #7 — escapes HTML tags in req.body / req.params / req.query
app.use(xss());

// ── Global rate limit ─────────────────────────────────────────
// #8 — 100 requests per 15 min per IP across all routes
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests, please try again later.' },
});
app.use(globalLimiter);

// ── Auth-specific rate limit ──────────────────────────────────
// #8 — tighter limit on login/register to block brute-force
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many auth attempts, please try again in 15 minutes.' },
});

// ── Routes ────────────────────────────────────────────────────
app.use('/api/auth',     authLimiter, require('./routes/auth'));
app.use('/api/users',    require('./routes/users'));
app.use('/api/slots',    require('./routes/slots'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/admin',    require('./routes/admin'));
app.use('/api/disputes', require('./routes/disputes'));

// ── Health check (no sensitive info) ─────────────────────────
app.get('/', (_req, res) => res.json({ status: 'ok' }));

// ── 404 handler ───────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ message: 'Route not found' }));

// ── Global error handler ──────────────────────────────────────
// #12 — never leak stack traces or internal details in production
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (!IS_PROD) {
    // Dev: full error details to console + response
    console.error(err);
    return res.status(status).json({ message: err.message, stack: err.stack });
  }
  // Production: safe generic message only
  console.error(`[${new Date().toISOString()}] ${status} — ${err.message}`);
  res.status(status).json({ message: status < 500 ? err.message : 'An unexpected error occurred.' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  if (!IS_PROD) console.log(`[dev] Server running on port ${PORT}`);
});
