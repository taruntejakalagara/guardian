import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getAISuggestion } from './aiController';

const router = Router();

// ─── AI SUGGESTION ───────────────────────────────────────────────────────────
// POST /api/ai/suggest  — gathers full user context, calls Claude, returns structured suggestion
router.post('/suggest', requireAuth, async (req, res, next) => {
  try {
    await getAISuggestion(req, res);
  } catch (err) {
    next(err);
  }
});

export default router;
