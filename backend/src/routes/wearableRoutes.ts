import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { requirePro } from '../middleware/subscription';
import {
  getWhoopAuthUrl, whoopCallback, syncWhoopData,
  getWearableStatus, disconnectWearable,
} from '../controllers/whoopController';

const router = Router();

router.use(requireAuth);

// Connection status (available to all tiers)
router.get('/status',                     (req, res, next) => getWearableStatus(req, res).catch(next));

// WHOOP OAuth (Pro only)
router.get('/whoop/auth-url',  requirePro, (req, res, next) => getWhoopAuthUrl(req, res).catch(next));
router.post('/whoop/callback', requirePro, (req, res, next) => whoopCallback(req, res).catch(next));
router.post('/whoop/sync',    requirePro, (req, res, next) => syncWhoopData(req, res).catch(next));

// Disconnect
router.delete('/:provider',               (req, res, next) => disconnectWearable(req, res).catch(next));

export default router;
