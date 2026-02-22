import { Router } from 'express';
import { checkUserStatus, generateWeeklyPlan, getMissingIngredients } from '../controllers/onboardingController';

const router = Router();

router.get('/status', (req, res, next) => checkUserStatus(req, res).catch(next));
router.post('/weekly-plan', (req, res, next) => generateWeeklyPlan(req, res).catch(next));
router.post('/missing-ingredients', (req, res, next) => getMissingIngredients(req, res).catch(next));

export default router;
