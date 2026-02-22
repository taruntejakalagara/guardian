import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { register, login, refreshToken } from '../controllers/authController';

const router = Router();

// ─── AUTH LIMITER ────────────────────────────────────────────────────────────
// Defined here (not in app.ts) because Express 5 doesn't guarantee execution
// order when limiters are passed as mount-level middleware.  Attaching it as
// the first handler on each route ensures it increments BEFORE the controller
// runs, so a 429 fires before the 401 can.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,   // 15 minutes
  max: 10,                     // 10 attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again in 15 minutes.' },
});

// ─── PUBLIC ROUTES ───────────────────────────────────────────────────────────
router.post('/register', authLimiter, (req, res, next) => register(req, res).catch(next));
router.post('/login',    authLimiter, (req, res, next) => login(req, res).catch(next));
router.post('/refresh',  authLimiter, (req, res, next) => refreshToken(req, res).catch(next));

export default router;
