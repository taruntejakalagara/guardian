import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { loadSubscription, requirePro } from '../middleware/subscription';
import {
  getExercises, getExercise, getTemplates, getTemplate,
  createPlan, getActivePlan, getTodaysWorkout,
  startSession, updateSets, completeExercise, completeSession,
  getSessionHistory,
} from '../controllers/workoutController';

const router = Router();

// All routes require auth
router.use(requireAuth);
router.use(loadSubscription);

// Exercise library (all tiers)
router.get('/exercises',              (req, res, next) => getExercises(req, res).catch(next));
router.get('/exercises/:exerciseId',  (req, res, next) => getExercise(req, res).catch(next));

// Templates (all tiers)
router.get('/templates',              (req, res, next) => getTemplates(req, res).catch(next));
router.get('/templates/:templateId',  (req, res, next) => getTemplate(req, res).catch(next));

// Training plans (Pro only for custom plans)
router.post('/plans',                 requirePro, (req, res, next) => createPlan(req, res).catch(next));
router.get('/plans/active',           (req, res, next) => getActivePlan(req, res).catch(next));

// Today's workout
router.get('/today',                  (req, res, next) => getTodaysWorkout(req, res).catch(next));

// Sessions
router.post('/sessions/start',        (req, res, next) => startSession(req, res).catch(next));
router.put('/sessions/:sessionId/exercises/:exerciseIdx/sets',     (req, res, next) => updateSets(req, res).catch(next));
router.put('/sessions/:sessionId/exercises/:exerciseIdx/complete', (req, res, next) => completeExercise(req, res).catch(next));
router.put('/sessions/:sessionId/complete',                        (req, res, next) => completeSession(req, res).catch(next));
router.get('/sessions/history',        (req, res, next) => getSessionHistory(req, res).catch(next));

export default router;
