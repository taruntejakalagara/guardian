import { Request, Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import pool from '../db/pool';
import CacheService from '../services/cacheService';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function getInstantDecision(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;
  // ... existing code
}

export async function getVoiceCookingInstructions(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;
  // ... existing code  
}

export async function getIngredientSubstitute(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;
  // ... existing code
}

export async function saveUserPreferences(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;
  
  console.log('[SAVE PREFS] userId from req:', userId);
  console.log('[SAVE PREFS] req.body:', req.body);

  if (!userId) {
    console.error('[SAVE PREFS] ERROR: userId is null or undefined');
    res.status(400).json({ error: 'User ID is required' });
    return;
  }

  const { 
    cuisinePreferences, 
    meatPreferences, 
    fitnessGoals,
    cookingFrequency,
    cookingPreference,
    recentMeals,
    cookingTimePreference,
    mealBudgetPreference,
  } = req.body;

  try {
    console.log('[SAVE PREFS] Updating users table for userId:', userId);
    
    await pool.query(
      `UPDATE users 
       SET cuisine_preferences = $1, 
           meat_preferences = $2, 
           fitness_goals = $3,
           cooking_frequency = $4,
           cooking_preference = $5,
           recent_meals = $6,
           cooking_time_preference = $7,
           meal_budget_preference = $8,
           onboarding_complete = true
       WHERE user_id = $9`,
      [
        JSON.stringify(cuisinePreferences), 
        JSON.stringify(meatPreferences), 
        JSON.stringify(fitnessGoals),
        cookingFrequency,
        cookingPreference,
        JSON.stringify(recentMeals),
        cookingTimePreference,
        mealBudgetPreference,
        userId
      ]
    );

    const budgetMap: any = {
      weight_loss: 350,
      muscle_gain: 450,
      energy: 400,
      heart_health: 400,
      budget: 300,
      gut_health: 380,
    };

    const primaryGoal = (fitnessGoals && fitnessGoals[0]) || 'energy';
    const initialBudget = budgetMap[primaryGoal] || 400;

    console.log('[SAVE PREFS] Inserting budget with userId:', userId, 'budget:', initialBudget);

    await pool.query(
      `INSERT INTO budgets (user_id, month_year, food_allocated, food_spent)
       VALUES ($1, DATE_TRUNC('month', NOW()), $2, 0)
       ON CONFLICT (user_id, month_year) 
       DO UPDATE SET food_allocated = $2`,
      [userId, initialBudget]
    );

    console.log('[SAVE PREFS] Success!');
    
    // Clear cache when preferences change
    await CacheService.clearUserCache(userId);
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Save preferences error:', error);
    res.status(500).json({ error: 'Failed to save preferences' });
  }
}

export async function seedPilotData(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;

  if (!userId) {
    res.status(400).json({ error: 'User ID required' });
    return;
  }

  try {
    // Call the seeding function
    await pool.query('SELECT seed_pilot_sample_data($1)', [userId]);

    res.status(200).json({ success: true, message: 'Sample data added!' });
  } catch (error) {
    console.error('Seed pilot data error:', error);
    res.status(500).json({ error: 'Failed to seed data' });
  }
}
