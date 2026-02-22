import { Router } from 'express';
import { 
  generateWeeklyMealPlan, 
  generateGroceryList,
  markIngredientPurchased 
} from '../controllers/groceryListController';

const router = Router();

router.get('/weekly-meal-plan', (req, res, next) => generateWeeklyMealPlan(req, res).catch(next));
router.post('/grocery-list', (req, res, next) => generateGroceryList(req, res).catch(next));
router.post('/mark-purchased', (req, res, next) => markIngredientPurchased(req, res).catch(next));

export default router;
