import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { loadSubscription } from '../middleware/subscription';
import {
  startTrial,
  getStatus,
  handleWebhook,
  getUsageHistory,
  simulatePurchase,
} from '../controllers/subscriptionController';

const router = Router();

// Public webhook endpoint (no auth — verified by webhook secret)
router.post('/webhook', (req, res, next) => handleWebhook(req, res).catch(next));

// Authenticated endpoints
router.post('/trial',       requireAuth, (req, res, next) => startTrial(req, res).catch(next));
router.get('/status',       requireAuth, loadSubscription, (req, res, next) => getStatus(req, res).catch(next));
router.get('/usage',        requireAuth, (req, res, next) => getUsageHistory(req, res).catch(next));

// Dev-only simulate purchase
router.post('/simulate',    requireAuth, (req, res, next) => simulatePurchase(req, res).catch(next));

export default router;
