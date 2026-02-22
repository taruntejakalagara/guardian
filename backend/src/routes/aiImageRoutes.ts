import { Router } from 'express';
import { generateFoodImageAPI } from '../controllers/aiImageController';

const router = Router();

router.post('/generate-food-image', (req, res, next) => generateFoodImageAPI(req, res).catch(next));

export default router;
