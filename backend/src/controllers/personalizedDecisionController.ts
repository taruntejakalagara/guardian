import { Request, Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import pool from '../db/pool';
import CacheService from '../services/cacheService';
import { generateDishImage } from './imageGenerationController';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function getPersonalizedDecision(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;

  // Check cache first
  const cached = await CacheService.getDecision(userId);
  if (cached) {
    console.log('[Cache HIT] Returning cached decision');
    res.status(200).json(cached);
    return;
  }

  console.log('[Cache MISS] Generating new day plan');

  // Get user preferences
  const userResult = await pool.query(
    `SELECT cuisine_preferences, meat_preferences, fitness_goals,
            cooking_frequency, cooking_preference, recent_meals,
            cooking_time_preference, meal_budget_preference
     FROM users WHERE user_id = $1`, [userId]
  );

  const user = userResult.rows[0];
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }

  const cuisinePrefs: string[] = user.cuisine_preferences || ['american'];
  const meatPrefs: string[] = user.meat_preferences || ['chicken'];
  const fitnessGoals: string[] = user.fitness_goals || ['energy'];
  const cookingFreq = user.cooking_frequency || 'occasionally';
  const cookingPref = user.cooking_preference || 'balanced';
  const cookingTime = user.cooking_time_preference || 30;
  const mealBudget = user.meal_budget_preference || 12;

  console.log('[User Preferences]:', { cuisines: cuisinePrefs, proteins: meatPrefs, goals: fitnessGoals, cookingTime, budget: mealBudget });

  // Get biometrics
  const bioResult = await pool.query(
    `SELECT recovery_score, daily_strain, stress_level FROM biometrics WHERE user_id = $1 ORDER BY recorded_at DESC LIMIT 1`, [userId]
  );
  const bio = bioResult.rows[0];
  const recovery = bio?.recovery_score || 65;
  const stress = bio?.stress_level || 50;

  const recentMeals = user.recent_meals || {};

  // ─── PROMPT: Full day plan (breakfast, lunch, dinner) ───
  const prompt = `You are a personalized meal planning AI. Generate a FULL DAY meal plan with breakfast, lunch, and dinner.

**STRICT RULES:**
1. ALL cuisines MUST be from: ${cuisinePrefs.join(', ')}
2. Proteins MUST be from: ${meatPrefs.join(', ')}
3. Each meal cost MUST be under $${mealBudget}
4. Each meal prep MUST be under ${cookingTime} minutes
5. Match fitness goals: ${fitnessGoals.join(', ')}
6. Each meal must be DIFFERENT in style and ingredients
7. Breakfast should be lighter, lunch moderate, dinner hearty

**Context:**
- Cooking frequency: ${cookingFreq}
- Cooking preference: ${cookingPref}
- Energy: ${recovery}% recovery, ${stress}% stress

${recentMeals?.yesterday ? `Yesterday: ${recentMeals.yesterday} (don't repeat)` : ''}

**Return ONLY a JSON array with exactly 3 objects, no markdown:**
[{"meal":"breakfast","dish":"Name","cuisine":"from list","calories":300,"protein":20,"prepTime":10,"cost":8,"whyPerfect":"Short reason"},{"meal":"lunch","dish":"Name","cuisine":"from list","calories":450,"protein":35,"prepTime":20,"cost":11,"whyPerfect":"Short reason"},{"meal":"dinner","dish":"Name","cuisine":"from list","calories":500,"protein":40,"prepTime":25,"cost":12,"whyPerfect":"Short reason"}]`;

  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
  });

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    console.log('[Gemini Response]:', text.substring(0, 300));

    // Parse JSON array
    let meals: any[] = [];
    try {
      meals = JSON.parse(text);
    } catch {
      const arrMatch = text.match(/\[[\s\S]*\]/);
      if (arrMatch) {
        try { meals = JSON.parse(arrMatch[0]); } catch {}
      }
      if (meals.length === 0) {
        const codeMatch = text.match(/```(?:json)?\s*(\[[\s\S]*?\])\s*```/);
        if (codeMatch) {
          try { meals = JSON.parse(codeMatch[1]); } catch {}
        }
      }
    }

    if (!Array.isArray(meals) || meals.length === 0) throw new Error('Could not parse meals');

    // Assign images
    for (let i = 0; i < meals.length; i++) {
      meals[i].imageUrl = await generateDishImage(meals[i].dish);
      meals[i].id = String(i + 1);
    }

    console.log(`[Day Plan] ${meals.length} meals:`, meals.map((m: any) => `${m.meal}: ${m.dish}`));

    const response = { decision: meals[0], dishes: meals };
    await CacheService.setDecision(userId, response);
    res.status(200).json(response);

  } catch (aiError: any) {
    console.error('[AI Error]:', aiError.message || aiError);

    // Smart fallback
    const cuisine = cuisinePrefs[0] || 'american';
    const protein = meatPrefs.includes('chicken') ? 'Chicken' :
                    meatPrefs.includes('vegetarian') ? 'Veggie' :
                    meatPrefs.includes('seafood') ? 'Salmon' : 'Chicken';

    const fallback = [
      { id: '1', meal: 'breakfast', dish: `${cuisine.charAt(0).toUpperCase() + cuisine.slice(1)} ${protein} Omelette`, cuisine, calories: 320, protein: 25, prepTime: 10, cost: 8, whyPerfect: 'Quick protein-packed start to your day.', imageUrl: '' },
      { id: '2', meal: 'lunch', dish: `Grilled ${protein} Salad`, cuisine, calories: 420, protein: 35, prepTime: 15, cost: 10, whyPerfect: 'Light and energizing for your afternoon.', imageUrl: '' },
      { id: '3', meal: 'dinner', dish: `${protein} Power Bowl`, cuisine, calories: 520, protein: 42, prepTime: 20, cost: 12, whyPerfect: 'Hearty finish packed with nutrients.', imageUrl: '' },
    ];

    for (const m of fallback) {
      m.imageUrl = await generateDishImage(m.dish);
    }

    const response = { decision: fallback[0], dishes: fallback };
    res.status(200).json(response);
  }
}
