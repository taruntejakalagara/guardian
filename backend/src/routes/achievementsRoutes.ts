import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getAchievements, checkAchievements, getChallenges, getUserStats } from '../controllers/achievementsController';

const router = Router();

router.use(requireAuth);

router.get('/',           (req, res, next) => getAchievements(req, res).catch(next));
router.post('/check',     (req, res, next) => checkAchievements(req, res).catch(next));
router.get('/challenges', (req, res, next) => getChallenges(req, res).catch(next));
router.get('/stats',      (req, res, next) => getUserStats(req, res).catch(next));

export default router;
