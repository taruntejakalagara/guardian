import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import {
  getBudgetStatus,
  logTransaction,
  rebalanceBudget,
  setMonthlyTarget,
} from '../controllers/budgetController';

const router = Router();

// ─── PROTECTED ROUTES ────────────────────────────────────────────────────────
router.use(requireAuth);

router.get('/status',       (req, res, next) => getBudgetStatus(req, res).catch(next));
router.post('/transactions',(req, res, next) => logTransaction(req, res).catch(next));
router.post('/rebalance',   (req, res, next) => rebalanceBudget(req, res).catch(next));
router.put('/target',       (req, res, next) => setMonthlyTarget(req, res).catch(next));

export default router;
