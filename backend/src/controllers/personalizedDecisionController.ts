import { Request, Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import pool from '../db/pool';
import CacheService from '../services/cacheService';
import { generateFoodImage } from './aiImageController';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function getPersonalizedDecision(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;

  if (!userId) {
    res.status(400).json({ error: 'User ID required' });
    return;
  }

  try {
    // CHECK CACHE (10 min)
    const cached = await CacheService.getDecision(userId);
    if (cached) {
      console.log('[Cache HIT] Returning cached decision');
      res.status(200).json({ decision: cached });
      return;
    }

    console.log('[Cache MISS] Generating new decision');

    // Get user profile with ALL preferences
    const userResult = await pool.query(
      `SELECT 
        cuisine_preferences, meat_preferences, fitness_goals,
        cooking_frequency, cooking_preference, recent_meals,
        cooking_time_preference, meal_budget_preference
       FROM users WHERE user_id = $1`,
      [userId]
    );

    const user = userResult.rows[0];
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const cuisinePrefs = user.cuisine_preferences || [];
    const meatPrefs = user.meat_preferences || [];
    const fitnessGoals = user.fitness_goals || [];
    const cookingFreq = user.cooking_frequency || 'occasionally';
    const cookingPref = user.cooking_preference || 'mixed';
    const recentMeals = user.recent_meals || {};
    const cookingTime = user.cooking_time_preference || 30;
    const mealBudget = user.meal_budget_preference || 12;

    console.log('[User Preferences]:', {
      cuisines: cuisinePrefs,
      proteins: meatPrefs,
      goals: fitnessGoals,
      cookingTime,
      budget: mealBudget,
    });

    // Get biometrics for personalization
    const biometricsResult = await pool.query(
      `SELECT recovery_score, daily_strain, stress_level 
       FROM biometrics 
       WHERE user_id = $1 
       ORDER BY recorded_at DESC 
       LIMIT 1`,
      [userId]
    );

    const biometrics = biometricsResult.rows[0];
    const recovery = biometrics?.recovery_score || 65;
    const strain = biometrics?.daily_strain || 10;
    const stress = biometrics?.stress_level || 50;

    // STRICT FILTERING PROMPT
    const prompt = `You are a personalized meal recommendation AI. Generate ONE meal suggestion that MUST follow these STRICT rules:

**MANDATORY RULES:**
1. Cuisine MUST be one of: ${cuisinePrefs.join(', ')} (ONLY these, no others!)
2. Protein MUST be one of: ${meatPrefs.join(', ')} (ONLY these, no others!)
3. Cost MUST be under $${mealBudget}
4. Prep time MUST be under ${cookingTime} minutes
5. Match ALL fitness goals: ${fitnessGoals.join(', ')}

**User Context:**
- Cooking frequency: ${cookingFreq}
- Cooking preference: ${cookingPref}
- Recovery score: ${recovery}% (${recovery < 40 ? 'tired - suggest easy meals' : recovery > 70 ? 'energetic - can handle complex cooking' : 'moderate energy'})
- Stress level: ${stress}% (${stress > 60 ? 'stressed - suggest comfort food' : 'relaxed'})

${recentMeals?.yesterday ? `- Yesterday ate: ${recentMeals.yesterday} (DO NOT repeat)` : ''}
${recentMeals?.dayBefore ? `- Day before ate: ${recentMeals.dayBefore} (DO NOT repeat)` : ''}

**Output Format (JSON ONLY, no markdown):**
{"dish":"Exact dish name","cuisine":"One from user's list","calories":400,"protein":35,"prepTime":25,"cost":12,"whyPerfect":"Caring explanation matching their goals and energy","guardianTip":"Helpful tip","shouldOrder":${cookingPref === 'mostly_order' ? 'true' : 'false'}}

Generate now:`;

    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 400,
      }
    });

    try {
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      
      console.log('[Gemini Response]:', text.substring(0, 200));

      // Extract JSON
      let decision = null;
      
      try {
        decision = JSON.parse(text);
      } catch {
        const jsonMatch = text.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/);
        if (jsonMatch) {
          decision = JSON.parse(jsonMatch[1]);
        } else {
          const objectMatch = text.match(/\{[\s\S]*\}/);
          if (objectMatch) {
            decision = JSON.parse(objectMatch[0]);
          }
        }
      }

      if (decision && decision.dish) {
        // Validate the decision matches user preferences
        const isValidCuisine = cuisinePrefs.length === 0 || cuisinePrefs.some(c => 
          decision.cuisine.toLowerCase().includes(c.toLowerCase())
        );
        
        const isValidBudget = decision.cost <= mealBudget;
        const isValidTime = decision.prepTime <= cookingTime;

        if (!isValidCuisine || !isValidBudget || !isValidTime) {
          console.warn('[Invalid Decision]:', {
            cuisine: decision.cuisine,
            isValidCuisine,
            isValidBudget,
            isValidTime,
          });
          // Fall through to fallback
          throw new Error('Decision does not match user preferences');
        }

        // Generate AI image
        try {
          const imageUrl = await generateFoodImage(decision.dish);
          decision.imageUrl = imageUrl;
        } catch (imgError) {
          console.error('[Image generation failed]:', imgError);
          decision.imageUrl = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&h=1200&fit=crop';
        }

        await CacheService.setDecision(userId, decision);
        res.status(200).json({ decision });
      } else {
        throw new Error('Could not parse decision');
      }
    } catch (aiError: any) {
      console.error('[AI Error]:', aiError);
      
      // SMART FALLBACK based on user preferences
      const fallbackCuisine = cuisinePrefs[0] || 'American';
      const fallbackProtein = meatPrefs.includes('chicken') ? 'Chicken' : 
                             meatPrefs.includes('vegetarian') ? 'Veggie' :
                             meatPrefs.includes('seafood') ? 'Salmon' : 'Chicken';
      
      const fallback = {
        dish: `Grilled ${fallbackProtein} Bowl`,
        cuisine: fallbackCuisine,
        calories: 380,
        protein: 38,
        prepTime: Math.min(cookingTime, 25),
        cost: Math.min(mealBudget, 12),
        whyPerfect: `Perfect for your ${fitnessGoals[0] || 'health'} goals! Quick, healthy, and fits your budget.`,
        guardianTip: "Stay hydrated throughout the day!",
        shouldOrder: cookingPref === 'mostly_order',
        imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&h=1200&fit=crop',
      };

      await CacheService.setDecision(userId, fallback);
      res.status(200).json({ decision: fallback });
    }
  } catch (error) {
    console.error('Personalized decision error:', error);
    res.status(500).json({ error: 'Failed to generate decision' });
  }
}
