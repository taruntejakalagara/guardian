import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import config from './config/env';
import { errorHandler, notFound } from './middleware/errorHandler';
import { testAuth } from './middleware/testAuth';
import { dbHealthCheck } from './db/pool';

// ─── ROUTE MODULES ───────────────────────────────────────────────────────────
import authRoutes       from './routes/authRoutes';
import budgetRoutes     from './routes/budgetRoutes';
import pantryRoutes     from './routes/pantryRoutes';
import recipesRoutes    from './routes/recipesRoutes';
import biometricsRoutes from './routes/biometricsRoutes';
import aiChatRoutes     from './routes/aiChatRoutes';
import geminiRoutes     from './routes/geminiRoutes';
import lifeGuardianRoutes from './routes/lifeGuardianRoutes';
import groceryListRoutes from './routes/groceryListRoutes';
import aiImageRoutes from './routes/aiImageRoutes';
import recipesRoutes from './routes/recipesRoutes';

// ─── CREATE APP ──────────────────────────────────────────────────────────────
const app = express();

// Security
app.use(helmet());

// CORS
app.use(cors({
  origin: config.corsOrigin,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Body parsing
app.use(express.json());

// Trust proxy — required for express-rate-limit v8 on Express 5.
// Without this, req.ip is undefined and the limiter cannot group requests
// by client, so the counter never increments.
app.set('trust proxy', 1);

// ─── RATE LIMITERS ───────────────────────────────────────────────────────────
// Tier 1 — global default.  Generous enough that no legitimate user ever hits
// it, but still protects against runaway clients.
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,   // 15 minutes
  max: 200,                    // 200 requests per window
  standardHeaders: true,       // send Retry-After in 429 response
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
});



// Apply global limiter to everything first
app.use(globalLimiter);

// ─── HEALTH CHECK (exempt from rate limiting — sits above the route mounts) ─
app.get('/health', async (_req, res) => {
  const dbOk = await dbHealthCheck();
  res.status(dbOk ? 200 : 503).json({
    status: dbOk ? 'ok' : 'degraded',
    db: dbOk,
    timestamp: new Date().toISOString(),
  });
});

// ─── MOUNT ROUTES (with per-domain limiters) ────────────────────────────────
app.use('/api/auth',       authRoutes);       // strict: brute-force guard
app.use('/api/budget',                   budgetRoutes);     // global limiter only
app.use('/api/pantry',                   pantryRoutes);     // global limiter only
app.use('/api/recipes',                  recipesRoutes);    // global limiter only
app.use('/api/biometrics',               biometricsRoutes); // global limiter only
app.use('/api/ai',         aiChatRoutes);     // strict: token-drain guard
app.use('/api/gemini',                 geminiRoutes);     // Gemini AI routes
app.use('/api/life-guardian', testAuth, lifeGuardianRoutes);    // Life Guardian decision engine
app.use('/api/grocery', testAuth, groceryListRoutes);      // Grocery list generator
app.use('/api/ai', aiImageRoutes);                  // AI image generation
app.use('/api/recipes', testAuth, recipesRoutes);         // Personalized recipes

// ─── CATCH-ALL & ERROR HANDLING ──────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

export default app;
