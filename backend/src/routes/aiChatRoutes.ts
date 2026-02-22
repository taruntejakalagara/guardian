import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { streamChat, getProactiveAlerts } from '../controllers/aiChatController';
import { getAISuggestion, getWelcomeMeal } from '../controllers/aiController';

const router = Router();

router.use(requireAuth);

// ─── One-shot suggestion for HomeScreen AI card ─────────────────────────────
router.post('/suggest', (req, res, next) => getAISuggestion(req, res).catch(next));

// ─── Onboarding welcome meal — Step 4 of the wizard ─────────────────────────
router.post('/welcome', (req, res, next) => getWelcomeMeal(req, res).catch(next));

// ─── Multi-turn streaming chat (floating modal) ─────────────────────────────
router.post('/chat', (req, res, next) => streamChat(req, res).catch(next));

// ─── Proactive alert check (app foreground / screen mount) ──────────────────
router.get('/alerts', (req, res, next) => getProactiveAlerts(req, res).catch(next));

export default router;

import { aiConversation } from '../controllers/aiOrchestrator';
router.post('/conversation', (req, res, next) => aiConversation(req, res).catch(next));
