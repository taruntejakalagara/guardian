import { Router } from 'express';
import { 
  getInstantDecision, 
  getVoiceCookingInstructions, 
  getIngredientSubstitute,
  saveUserPreferences,
  seedPilotData
} from '../controllers/lifeGuardianController';
import { getPersonalizedDecision } from '../controllers/personalizedDecisionController';

const router = Router();

router.get('/instant-decision', (req, res, next) => getInstantDecision(req, res).catch(next));
router.post('/voice-cooking', (req, res, next) => getVoiceCookingInstructions(req, res).catch(next));
router.post('/substitute', (req, res, next) => getIngredientSubstitute(req, res).catch(next));
router.post('/save-preferences', (req, res, next) => saveUserPreferences(req, res).catch(next));
router.post('/seed-pilot-data', (req, res, next) => seedPilotData(req, res).catch(next));
router.get('/personalized-decision', (req, res, next) => getPersonalizedDecision(req, res).catch(next));

export default router;
