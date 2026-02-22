import { Router } from 'express';
import { geminiConversation, geminiHeroSuggestion, geminiCookingGuide } from '../controllers/geminiAIController';

const router = Router();

router.post('/conversation', (req, res, next) => geminiConversation(req, res).catch(next));
router.get('/hero-suggestion', (req, res, next) => geminiHeroSuggestion(req, res).catch(next));
router.post('/cooking-guide', (req, res, next) => geminiCookingGuide(req, res).catch(next));

export default router;
