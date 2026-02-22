import { Router } from 'express';
import { getHeroSuggestion } from '../controllers/enhancedTasteController';

const router = Router();

router.get('/hero-suggestion', (req, res, next) => getHeroSuggestion(req, res).catch(next));

export default router;
