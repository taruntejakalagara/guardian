import { Router } from 'express';
import { quickLogMeal, getTodayLogs, snapToLog } from '../controllers/mealLogController';
import { getWeeklyProgress } from '../controllers/progressController';
import { cookFromPantry } from '../controllers/pantryChefController';
import { generateSmartGroceryList, toggleGroceryItem } from '../controllers/smartGroceryController';

const router = Router();
// Auth handled by testAuth middleware in app.ts — no additional auth needed here

// ─── Meal Logging (Quick-log + Snap-to-log) ─────────────────────────────────
router.post('/meal-log',        (req, res, next) => quickLogMeal(req, res).catch(next));
router.get('/meal-log/today',   (req, res, next) => getTodayLogs(req, res).catch(next));
router.post('/meal-log/snap',   (req, res, next) => snapToLog(req, res).catch(next));

// ─── Weekly Progress Dashboard ───────────────────────────────────────────────
router.get('/progress/weekly',  (req, res, next) => getWeeklyProgress(req, res).catch(next));

// ─── Cook From What I Have ───────────────────────────────────────────────────
router.get('/pantry-chef',      (req, res, next) => cookFromPantry(req, res).catch(next));

// ─── Smart Grocery List ──────────────────────────────────────────────────────
router.get('/grocery/smart',    (req, res, next) => generateSmartGroceryList(req, res).catch(next));
router.post('/grocery/toggle',  (req, res, next) => toggleGroceryItem(req, res).catch(next));

export default router;
