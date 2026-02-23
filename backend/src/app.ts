import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import config from './config/env';
import { errorHandler, notFound } from './middleware/errorHandler';
import { testAuth } from './middleware/testAuth';
import { dbHealthCheck } from './db/pool';

// ─── ROUTE MODULES ───────────────────────────────────────────────────────────
// Auth & Users
import authRoutes           from './routes/authRoutes';

// Subscription & Billing
import subscriptionRoutes   from './routes/subscriptionRoutes';

// Core Features
import budgetRoutes         from './routes/budgetRoutes';
import pantryRoutes         from './routes/pantryRoutes';
import recipesRoutes        from './routes/recipesRoutes';
import biometricsRoutes     from './routes/biometricsRoutes';

// AI
import aiChatRoutes         from './routes/aiChatRoutes';
import geminiRoutes         from './routes/geminiRoutes';
import lifeGuardianRoutes   from './routes/lifeGuardianRoutes';
import aiImageRoutes        from './routes/aiImageRoutes';

// Extended Features (ported from hh + health repos)
import recipeExtendedRoutes from './routes/recipeExtendedRoutes';
import groceryListRoutes    from './routes/groceryListRoutes';
import workoutRoutes        from './routes/workoutRoutes';
import fitnessRoutes        from './routes/fitnessRoutes';
import achievementsRoutes   from './routes/achievementsRoutes';
import trackingRoutes       from './routes/trackingRoutes';
import notificationRoutes   from './routes/notificationRoutes';
import storeRoutes          from './routes/storeRoutes';
import wearableRoutes       from './routes/wearableRoutes';
import newFeaturesRoutes    from './routes/newFeaturesRoutes';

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

// Body parsing (increased limit for base64 food images)
app.use(express.json({ limit: '10mb' }));

// Trust proxy — required for express-rate-limit v8 on Express 5.
app.set('trust proxy', 1);

// ─── RATE LIMITERS ───────────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
});

app.use(globalLimiter);

// ─── HEALTH CHECK ────────────────────────────────────────────────────────────
app.get('/health', async (_req, res) => {
  const dbOk = await dbHealthCheck();
  res.status(dbOk ? 200 : 503).json({
    status: dbOk ? 'ok' : 'degraded',
    db: dbOk,
    timestamp: new Date().toISOString(),
  });
});

// ─── MOUNT ROUTES ────────────────────────────────────────────────────────────
// Auth (public)
app.use('/api/auth',            authRoutes);

// Subscription (webhook is public, rest requires auth)
app.use('/api/subscriptions',   testAuth, subscriptionRoutes);

// Core features
app.use('/api/budget',          testAuth, budgetRoutes);
app.use('/api/pantry',          testAuth, pantryRoutes);
app.use('/api/recipes',         testAuth, recipesRoutes);
app.use('/api/biometrics',      testAuth, biometricsRoutes);

// AI features
app.use('/api/ai',              testAuth, aiChatRoutes);
app.use('/api/gemini',          testAuth, geminiRoutes);
app.use('/api/life-guardian',   testAuth, lifeGuardianRoutes);
app.use('/api/ai',              testAuth, aiImageRoutes);

// Extended features (ported from hh + health)
app.use('/api/recipes',         testAuth, recipeExtendedRoutes);
app.use('/api/grocery',         testAuth, groceryListRoutes);
app.use('/api/workouts',        testAuth, workoutRoutes);
app.use('/api/fitness',         testAuth, fitnessRoutes);
app.use('/api/achievements',    testAuth, achievementsRoutes);
app.use('/api/tracking',        testAuth, trackingRoutes);
app.use('/api/notifications',   testAuth, notificationRoutes);
app.use('/api/stores',          testAuth, storeRoutes);
app.use('/api/wearables',       testAuth, wearableRoutes);
app.use('/api',                 testAuth, newFeaturesRoutes);

// ─── CATCH-ALL & ERROR HANDLING ──────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

export default app;
