import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import {
  logSymptom, getSymptoms,
  logHydration, getTodayHydration,
  getNutritionGoals, updateNutritionGoals,
  getMealStreak,
} from '../controllers/trackingController';

const router = Router();

router.use(requireAuth);

// Symptoms
router.post('/symptoms',       (req, res, next) => logSymptom(req, res).catch(next));
router.get('/symptoms',        (req, res, next) => getSymptoms(req, res).catch(next));

// Hydration
router.post('/hydration',      (req, res, next) => logHydration(req, res).catch(next));
router.get('/hydration/today', (req, res, next) => getTodayHydration(req, res).catch(next));

// Nutrition goals
router.get('/nutrition-goals',  (req, res, next) => getNutritionGoals(req, res).catch(next));
router.put('/nutrition-goals',  (req, res, next) => updateNutritionGoals(req, res).catch(next));

// Streaks
router.get('/streak',           (req, res, next) => getMealStreak(req, res).catch(next));

export default router;
