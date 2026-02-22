import { Router } from 'express';
import { getPersonalizedRecipes } from '../controllers/recipesController';

const router = Router();

router.get('/personalized', (req, res, next) => getPersonalizedRecipes(req, res).catch(next));

export default router;
