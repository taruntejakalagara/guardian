import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { loadSubscription, checkUsage } from '../middleware/subscription';
import { importYoutubeRecipe } from '../controllers/youtubeRecipeController';
import { morphRecipe, getSupportedCuisines } from '../controllers/recipeMorphController';
import { recognizeFood, getRecognitionHistory } from '../controllers/foodRecognitionController';

const router = Router();

router.use(requireAuth);
router.use(loadSubscription);

// YouTube recipe import
router.post('/youtube-import', checkUsage('youtube_imports'), (req, res, next) => importYoutubeRecipe(req, res).catch(next));

// Recipe morphing
router.post('/morph',          checkUsage('recipe_morphs'),   (req, res, next) => morphRecipe(req, res).catch(next));
router.get('/morph/cuisines',                                  (req, res, next) => getSupportedCuisines(req, res).catch(next));

// Food photo recognition
router.post('/recognize',      checkUsage('photo_scans'),     (req, res, next) => recognizeFood(req, res).catch(next));
router.get('/recognize/history',                               (req, res, next) => getRecognitionHistory(req, res).catch(next));

export default router;
