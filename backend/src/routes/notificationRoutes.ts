import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import {
  getNotifications, markRead,
  getPreferences, updatePreferences, registerPushToken,
} from '../controllers/notificationController';

const router = Router();

router.use(requireAuth);

router.get('/',                            (req, res, next) => getNotifications(req, res).catch(next));
router.put('/:notificationId/read',        (req, res, next) => markRead(req, res).catch(next));
router.get('/preferences',                 (req, res, next) => getPreferences(req, res).catch(next));
router.put('/preferences',                 (req, res, next) => updatePreferences(req, res).catch(next));
router.post('/push-token',                 (req, res, next) => registerPushToken(req, res).catch(next));

export default router;
