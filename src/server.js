require('dotenv').config();

const express = require('express');
const helmet  = require('helmet');
const cors    = require('cors');
const morgan  = require('morgan');
const rateLimit = require('express-rate-limit');

const logger       = require('./config/logger');
const errorHandler = require('./middleware/errorHandler');

// ── Validate required environment variables at startup ───────
const REQUIRED_VARS = [
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'JWT_SECRET',
  'AWS_REGION',
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY',
  'AWS_S3_BUCKET',
];
const missing = REQUIRED_VARS.filter((v) => !process.env[v] || process.env[v].startsWith('your-'));
if (missing.length) {
  logger.warn(`⚠  Missing / placeholder env vars: ${missing.join(', ')}`);
  logger.warn('   Copy .env.example → .env and fill in real values.');
}

// ── Routes ───────────────────────────────────────────────────
const authRoutes       = require('./routes/auth.routes');
const userRoutes       = require('./routes/user.routes');
const courseRoutes     = require('./routes/course.routes');
const analyticsRoutes  = require('./routes/analytics.routes');
const enrollmentRoutes = require('./routes/enrollment.routes');
const topicRoutes      = require('./routes/topic.routes');
const batchRoutes      = require('./routes/batch.routes');

const app = express();

// ── Security headers ─────────────────────────────────────────
app.use(helmet());

// ── CORS ─────────────────────────────────────────────────────
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// Always include localhost for development
const devOrigins = ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:4173'];
const allOrigins = [...new Set([...allowedOrigins, ...devOrigins])];

app.use(
  cors({
    origin: (origin, cb) => {
      // Allow Postman/curl (no origin) + all listed origins
      if (!origin || allOrigins.includes(origin)) return cb(null, true);
      logger.warn(`CORS blocked: ${origin}`);
      cb(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// Handle preflight for all routes
app.options('*', cors());

// ── Body parsing ─────────────────────────────────────────────
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// ── HTTP logging ─────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev', { stream: { write: (msg) => logger.http(msg.trim()) } }));
}

// ── Rate limiting ────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many login attempts.' },
});

app.use(globalLimiter);
app.use('/api/auth/login', authLimiter);

// ── Health check ─────────────────────────────────────────────
app.get('/health', (_req, res) =>
  res.json({
    status:    'ok',
    uptime:    process.uptime(),
    timestamp: new Date().toISOString(),
    env:       process.env.NODE_ENV,
  })
);

// ── API Routes ───────────────────────────────────────────────
app.use('/api/auth',        authRoutes);
app.use('/api/users',       userRoutes);
app.use('/api/courses',     courseRoutes);
app.use('/api/analytics',   analyticsRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/topics',      topicRoutes);
app.use('/api/batches',     batchRoutes);

// ── 404 ──────────────────────────────────────────────────────
app.use((req, res) =>
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found` })
);

// ── Global error handler ─────────────────────────────────────
app.use(errorHandler);

// ── Start ────────────────────────────────────────────────────
const PORT = Number(process.env.PORT) || 5000;
app.listen(PORT, () => {
  logger.info(`🚀 LMS Backend  →  http://localhost:${PORT}  [${process.env.NODE_ENV || 'development'}]`);
  logger.info(`   Allowed origins: ${allowedOrigins.join(', ')}`);
  logger.info(`   Health check:    http://localhost:${PORT}/health`);
});

module.exports = app;
