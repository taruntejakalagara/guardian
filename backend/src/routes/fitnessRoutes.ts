import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { loadSubscription } from '../middleware/subscription';
import {
  logBodyMetrics, getBodyMetricsHistory, getPersonalRecords,
  getFitnessStats, createGoal, getGoals, updateGoal, getWeeklySummary,
} from '../controllers/fitnessController';

const router = Router();

router.use(requireAuth);
router.use(loadSubscription);

router.post('/body-metrics',          (req, res, next) => logBodyMetrics(req, res).catch(next));
router.get('/body-metrics/history',   (req, res, next) => getBodyMetricsHistory(req, res).catch(next));
router.get('/personal-records',       (req, res, next) => getPersonalRecords(req, res).catch(next));
router.get('/stats',                  (req, res, next) => getFitnessStats(req, res).catch(next));
router.post('/goals',                 (req, res, next) => createGoal(req, res).catch(next));
router.get('/goals',                  (req, res, next) => getGoals(req, res).catch(next));
router.put('/goals/:goalId',          (req, res, next) => updateGoal(req, res).catch(next));
router.get('/weekly-summary',         (req, res, next) => getWeeklySummary(req, res).catch(next));

export default router;
