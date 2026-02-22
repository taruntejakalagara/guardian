import { Router } from 'express';
import { getSmartTasteRecommendation, getVoiceCookingGuide } from '../controllers/tasteDiscoveryController';

const router = Router();

router.get('/taste-recommendation', (req, res, next) => getSmartTasteRecommendation(req, res).catch(next));
router.post('/voice-cooking', (req, res, next) => getVoiceCookingGuide(req, res).catch(next));

export default router;
