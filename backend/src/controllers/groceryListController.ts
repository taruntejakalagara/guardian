import { Request, Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import pool from '../db/pool';
import { generateFoodImage as generateDishImage } from './aiImageController';
import CacheService from '../services/cacheService';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function generateWeeklyMealPlan(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;

  if (!userId) {
    res.status(400).json({ error: 'User ID required' });
    return;
  }

  try {
    // CHECK CACHE FIRST (instant response!)
    const cached = await CacheService.getMealPlan(userId);
    if (cached) {
      console.log('[Cache HIT] Returning cached meal plan');
      res.status(200).json({ mealPlan: cached, fromCache: true });
      return;
    }

    console.log('[Cache MISS] Generating new meal plan');

    // PARALLEL database queries
    const [userResult, pantryResult, budgetResult] = await Promise.all([
      pool.query(
        `SELECT cuisine_preferences, meat_preferences, fitness_goals FROM users WHERE user_id = $1`,
        [userId]
      ),
      pool.query(
        `SELECT ingredient_name, quantity, unit FROM pantry WHERE user_id = $1`,
        [userId]
      ),
      pool.query(
        `SELECT food_allocated FROM budgets WHERE user_id = $1 ORDER BY month_year DESC LIMIT 1`,
        [userId]
      )
    ]);

    const user = userResult.rows[0];
    const cuisinePrefs = user?.cuisine_preferences || [];
    const meatPrefs = user?.meat_preferences || [];
    const fitnessGoals = user?.fitness_goals || [];

    const pantryItems = pantryResult.rows.map(r => `${r.ingredient_name} (${r.quantity} ${r.unit})`);
    const budget = budgetResult.rows[0]?.food_allocated || 400;
    const weeklyBudget = budget / 4;

    // SHORTER PROMPT = FASTER RESPONSE
    const prompt = `7-day meal plan JSON. Cuisines: ${cuisinePrefs.join(',')}. Proteins: ${meatPrefs.join(',')}. Goals: ${fitnessGoals.join(',')}. Budget: $${weeklyBudget}. Pantry: ${pantryItems.slice(0, 5).join(',')}. 

JSON format:
{"weeklyPlan":[{"day":"Mon","dishName":"Name","cuisine":"X","cost":12,"prepTime":25,"calories":400,"protein":30,"ingredients":[{"name":"X","amount":"1lb","inPantry":false}]}],"totalCost":80,"pantryUsage":"50%"}`;

    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.0-flash',
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2000, // Limit output = faster
      }
    });

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const mealPlan = jsonMatch ? JSON.parse(jsonMatch[0]) : null;

    // PARALLEL image generation with caching
    if (mealPlan?.weeklyPlan) {
      const imagePromises = mealPlan.weeklyPlan.map(async (meal: any) => {
        // Check cache first
        const cachedUrl = await CacheService.getImageUrl(meal.dishName);
        if (cachedUrl) return cachedUrl;

        // Generate new
        const url = await generateDishImage(meal.dishName);
        await CacheService.setImageUrl(meal.dishName, url);
        return url;
      });
      
      const images = await Promise.all(imagePromises);
      
      mealPlan.weeklyPlan.forEach((meal: any, index: number) => {
        meal.imageUrl = images[index];
      });
    }

    // CACHE FOR 1 HOUR
    await CacheService.setMealPlan(userId, mealPlan);

    res.status(200).json({ mealPlan, fromCache: false });
  } catch (error) {
    console.error('Meal plan generation error:', error);
    res.status(500).json({ error: 'Failed to generate meal plan' });
  }
}

export async function generateGroceryList(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;
  const { selectedMeals, storeName } = req.body;

  if (!userId || !selectedMeals) {
    res.status(400).json({ error: 'User ID and selected meals required' });
    return;
  }

  const pantryResult = await pool.query(
    `SELECT ingredient_name FROM pantry WHERE user_id = $1`,
    [userId]
  );

  const pantryItems = pantryResult.rows.map(r => r.ingredient_name.toLowerCase());

  const allIngredients: any[] = [];
  selectedMeals.forEach((meal: any) => {
    meal.ingredients?.forEach((ing: any) => {
      if (!ing.inPantry) {
        allIngredients.push(ing);
      }
    });
  });

  // SHORTER PROMPT
  const prompt = `Grocery list for ${storeName}. Items: ${allIngredients.map(i => i.name).join(',')}. Skip: ${pantryItems.join(',')}. 

JSON: {"groceryList":[{"section":"Produce","aisle":"1","items":[{"name":"X","amount":"1lb","estimatedCost":3}]}],"totalEstimatedCost":50,"itemCount":10,"storeTip":"X"}`;

  const model = genAI.getGenerativeModel({ 
    model: 'gemini-2.0-flash',
    generationConfig: {
      temperature: 0.5,
      maxOutputTokens: 1500,
    }
  });

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const groceryList = jsonMatch ? JSON.parse(jsonMatch[0]) : null;

    res.status(200).json({ groceryList });
  } catch (error) {
    console.error('Grocery list generation error:', error);
    res.status(500).json({ error: 'Failed to generate grocery list' });
  }
}

export async function markIngredientPurchased(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;
  const { ingredientName, amount, unit } = req.body;

  if (!userId || !ingredientName) {
    res.status(400).json({ error: 'User ID and ingredient name required' });
    return;
  }

  try {
    await pool.query(
      `INSERT INTO pantry (user_id, ingredient_name, quantity, unit)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, ingredient_name)
       DO UPDATE SET quantity = pantry.quantity + $3`,
      [userId, ingredientName, amount || 1, unit || 'unit']
    );

    // Clear cache since pantry changed
    await CacheService.clearUserCache(userId);

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Mark purchased error:', error);
    res.status(500).json({ error: 'Failed to mark as purchased' });
  }
}
