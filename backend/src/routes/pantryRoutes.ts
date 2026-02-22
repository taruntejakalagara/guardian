import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import {
  getPantry,
  addPantryItem,
  updatePantryItem,
  removePantryItem,
} from '../controllers/pantryController';

const router = Router();

// ─── PROTECTED ROUTES ────────────────────────────────────────────────────────
router.use(requireAuth);

router.get('/',          (req, res, next) => getPantry(req, res).catch(next));
router.post('/',         (req, res, next) => addPantryItem(req, res).catch(next));
router.put('/:itemId',   (req, res, next) => updatePantryItem(req, res).catch(next));
router.delete('/:itemId',(req, res, next) => removePantryItem(req, res).catch(next));

export default router;
