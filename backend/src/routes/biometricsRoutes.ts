import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import {
  logManualEntry,
  syncFromDevice,
  getHistory,
} from '../controllers/biometricsController';

const router = Router();

// ─── PROTECTED ROUTES ────────────────────────────────────────────────────────
router.use(requireAuth);

router.post('/manual', (req, res, next) => logManualEntry(req, res).catch(next));
router.post('/sync',   (req, res, next) => syncFromDevice(req, res).catch(next));
router.get('/history', (req, res, next) => getHistory(req, res).catch(next));

export default router;
