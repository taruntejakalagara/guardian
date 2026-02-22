import { Request, Response } from 'express';
import pool from '../db/pool';

export async function checkUserStatus(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const userResult = await pool.query(
    'SELECT name, nationality, created_at FROM users WHERE user_id = $1',
    [userId]
  );

  if (userResult.rows.length === 0) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const user = userResult.rows[0];

  const pantryResult = await pool.query(
    'SELECT COUNT(*) as count FROM pantry WHERE user_id = $1',
    [userId]
  );

  const pantryCount = parseInt(pantryResult.rows[0].count);

  const budgetResult = await pool.query(
    'SELECT food_allocated FROM budgets WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
    [userId]
  );

  const hasBudget = budgetResult.rows.length > 0 && budgetResult.rows[0].food_allocated > 0;
  const hasNationality = user.nationality !== null;
  const hasPantryItems = pantryCount > 0;

  const needsOnboarding = !hasNationality || !hasBudget || !hasPantryItems;

  res.status(200).json({
    needsOnboarding,
    user: {
      name: user.name,
      nationality: user.nationality,
      hasNationality,
      hasBudget,
      hasPantryItems,
      pantryCount,
    },
  });
}

export async function generateWeeklyPlan(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { nationality, budgetLimit } = req.body;

  const pantryResult = await pool.query(
    'SELECT ingredient_name FROM pantry WHERE user_id = $1',
    [userId]
  );

  const pantryItems = pantryResult.rows.map(r => r.ingredient_name.toLowerCase());

  const dailyBudget = budgetLimit / 30;
  const mealBudget = dailyBudget / 2;

  let cuisineFilter = '';
  if (nationality) {
    const cuisineMap: Record<string, string> = {
      'India': 'indian',
      'China': 'chinese',
      'Italy': 'italian',
      'Mexico': 'mexican',
      'USA': 'american',
    };
    cuisineFilter = cuisineMap[nationality] || '';
  }

  const query = cuisineFilter
    ? 'SELECT * FROM recipes WHERE cuisine = $1 AND estimated_cost <= $2 ORDER BY estimated_cost ASC LIMIT 7'
    : 'SELECT * FROM recipes WHERE estimated_cost <= $1 ORDER BY estimated_cost ASC LIMIT 7';

  const params = cuisineFilter ? [cuisineFilter, mealBudget] : [mealBudget];
  const recipesResult = await pool.query(query, params);

  const weeklyPlan = await Promise.all(
    recipesResult.rows.map(async (recipe) => {
      const ingredientsResult = await pool.query(
        'SELECT ingredient_name, quantity, unit, is_optional FROM recipe_ingredients WHERE recipe_id = $1',
        [recipe.recipe_id]
      );

      const ingredients = ingredientsResult.rows;
      const missingIngredients = ingredients.filter(
        ing => !pantryItems.includes(ing.ingredient_name.toLowerCase())
      );

      return {
        recipeId: recipe.recipe_id,
        name: recipe.name,
        cuisine: recipe.cuisine,
        tier: recipe.tier,
        cost: parseFloat(recipe.estimated_cost),
        prepTime: recipe.prep_time_min,
        cookTime: recipe.cook_time_min,
        ingredients: ingredients.map(i => ({
          name: i.ingredient_name,
          quantity: parseFloat(i.quantity),
          unit: i.unit,
          isOptional: i.is_optional,
          inPantry: pantryItems.includes(i.ingredient_name.toLowerCase()),
        })),
        missingCount: missingIngredients.length,
      };
    })
  );

  res.status(200).json({
    weeklyPlan,
    budgetPerMeal: mealBudget,
    totalBudget: budgetLimit,
  });
}

export async function getMissingIngredients(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { recipeIds } = req.body;

  if (!recipeIds || !Array.isArray(recipeIds)) {
    res.status(400).json({ error: 'recipeIds array is required' });
    return;
  }

  const pantryResult = await pool.query(
    'SELECT ingredient_name FROM pantry WHERE user_id = $1',
    [userId]
  );

  const pantryItems = pantryResult.rows.map(r => r.ingredient_name.toLowerCase());

  const ingredientsResult = await pool.query(
    `SELECT DISTINCT ri.ingredient_name, ri.quantity, ri.unit
     FROM recipe_ingredients ri
     WHERE ri.recipe_id = ANY($1)
     ORDER BY ri.ingredient_name`,
    [recipeIds]
  );

  const allIngredients = ingredientsResult.rows;
  const missingIngredients = allIngredients.filter(
    ing => !pantryItems.includes(ing.ingredient_name.toLowerCase())
  );

  const groupedByCategory: Record<string, any[]> = {
    'Produce': [],
    'Proteins': [],
    'Pantry Staples': [],
    'Spices & Seasonings': [],
  };

  missingIngredients.forEach(ing => {
    const name = ing.ingredient_name.toLowerCase();
    let category = 'Pantry Staples';

    if (['chicken', 'beef', 'pork', 'fish', 'tofu', 'eggs'].some(p => name.includes(p))) {
      category = 'Proteins';
    } else if (['onion', 'tomato', 'pepper', 'lettuce', 'carrot'].some(p => name.includes(p))) {
      category = 'Produce';
    } else if (['cumin', 'turmeric', 'paprika', 'salt', 'pepper'].some(p => name.includes(p))) {
      category = 'Spices & Seasonings';
    }

    groupedByCategory[category].push({
      name: ing.ingredient_name,
      quantity: parseFloat(ing.quantity),
      unit: ing.unit,
    });
  });

  res.status(200).json({
    missingIngredients: groupedByCategory,
    totalCount: missingIngredients.length,
  });
}
