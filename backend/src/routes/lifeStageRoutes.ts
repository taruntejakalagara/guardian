import { Router } from 'express';
import { getSmartOrderSuggestion, getInteractiveCookingGuide } from '../controllers/lifeStageNutritionController';

const router = Router();

router.get('/smart-order', (req, res, next) => getSmartOrderSuggestion(req, res).catch(next));
router.post('/cooking-guide', (req, res, next) => getInteractiveCookingGuide(req, res).catch(next));

export default router;
