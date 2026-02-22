import { Request, Response } from 'express';
import Anthropic from '@anthropic-ai/sdk';
import pool from '../db/pool';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const nutritionTools: Anthropic.Tool[] = [
  {
    name: 'getUserBiometrics',
    description: 'Get current user biometric data including recovery score, stress level, and sleep quality',
    input_schema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'getRecentMeals',
    description: 'Get the last N meals the user has eaten to avoid repetition',
    input_schema: {
      type: 'object',
      properties: {
        count: {
          type: 'number',
          description: 'Number of recent meals to retrieve',
        },
      },
      required: ['count'],
    },
  },
  {
    name: 'findNearbyRestaurants',
    description: 'Find healthy restaurants near user location',
    input_schema: {
      type: 'object',
      properties: {
        cuisine: {
          type: 'string',
          description: 'Preferred cuisine type',
        },
      },
    },
  },
];

async function executeNutritionTool(
  toolName: string,
  toolInput: any,
  userId: string
): Promise<string> {
  switch (toolName) {
    case 'getUserBiometrics': {
      const bioResult = await pool.query(
        `SELECT recovery_score, stress_level, sleep_performance, hrv, resting_hr
         FROM biometrics 
         WHERE user_id = $1 
         ORDER BY recorded_at DESC 
         LIMIT 1`,
        [userId]
      );

      if (bioResult.rows.length === 0) {
        return JSON.stringify({
          hasData: false,
          recommendation: 'balanced',
        });
      }

      const bio = bioResult.rows[0];
      let recommendation = 'balanced';

      if (bio.recovery_score < 30) {
        recommendation = 'anti-inflammatory';
      } else if (bio.stress_level > 70) {
        recommendation = 'stress-relief';
      } else if (bio.sleep_performance < 60) {
        recommendation = 'sleep-support';
      }

      return JSON.stringify({
        hasData: true,
        recovery: bio.recovery_score,
        stress: bio.stress_level,
        sleep: bio.sleep_performance,
        recommendation,
      });
    }

    case 'getRecentMeals': {
      const { count } = toolInput;
      
      const mealsResult = await pool.query(
        `SELECT meal_name, tier, amount, logged_at
         FROM transactions
         WHERE user_id = $1
         ORDER BY logged_at DESC
         LIMIT $2`,
        [userId, count]
      );

      return JSON.stringify({
        recentMeals: mealsResult.rows.map(m => m.meal_name),
        count: mealsResult.rows.length,
      });
    }

    case 'findNearbyRestaurants': {
      return JSON.stringify({
        restaurants: [
          { name: 'Sweetgreen', cuisine: 'Salads', healthScore: 95 },
          { name: 'Chipotle', cuisine: 'Mexican', healthScore: 80 },
          { name: 'Cava', cuisine: 'Mediterranean', healthScore: 90 },
        ],
      });
    }

    default:
      return JSON.stringify({ error: 'Unknown tool' });
  }
}

export async function getSmartOrderSuggestion(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const systemPrompt = `You are a nutrition-focused AI helping users order healthy food that matches their current life-stage needs.

Your goal:
1. Check their biometric data to understand their current state
2. Review their recent meals to avoid repetition
3. Suggest 3 new healthy dishes that:
   - Match their recovery/stress/sleep needs
   - Are different from recent meals
   - Can be ordered quickly

Provide specific "Guardian Tips" explaining WHY each dish is recommended based on their biometrics.`;

  const initialMessage = {
    role: 'user' as const,
    content: 'Suggest 3 healthy dishes I should order right now based on my current health state and recent meals.',
  };

  let conversationMessages = [initialMessage];

  let response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2000,
    tools: nutritionTools,
    messages: conversationMessages,
    system: systemPrompt,
  });

  while (response.stop_reason === 'tool_use') {
    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use'
    );

    if (!toolUse) break;

    const toolResult = await executeNutritionTool(toolUse.name, toolUse.input, userId);

    conversationMessages = [
      ...conversationMessages,
      {
        role: 'assistant' as const,
        content: response.content,
      },
      {
        role: 'user' as const,
        content: [
          {
            type: 'tool_result' as const,
            tool_use_id: toolUse.id,
            content: toolResult,
          },
        ],
      },
    ];

    response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      tools: nutritionTools,
      messages: conversationMessages,
      system: systemPrompt,
    });
  }

  const textContent = response.content.find(
    (block): block is Anthropic.TextBlock => block.type === 'text'
  );

  res.status(200).json({
    suggestions: textContent?.text || '',
    timestamp: new Date().toISOString(),
  });
}

export async function getInteractiveCookingGuide(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { recipeId } = req.body;

  if (!recipeId) {
    res.status(400).json({ error: 'recipeId required' });
    return;
  }

  const recipeResult = await pool.query(
    'SELECT * FROM recipes WHERE recipe_id = $1',
    [recipeId]
  );

  if (recipeResult.rows.length === 0) {
    res.status(404).json({ error: 'Recipe not found' });
    return;
  }

  const recipe = recipeResult.rows[0];

  const ingredientsResult = await pool.query(
    'SELECT ingredient_name, quantity, unit, is_optional FROM recipe_ingredients WHERE recipe_id = $1',
    [recipeId]
  );

  const pantryResult = await pool.query(
    'SELECT ingredient_name FROM pantry WHERE user_id = $1',
    [userId]
  );

  const pantryItems = pantryResult.rows.map(r => r.ingredient_name.toLowerCase());
  const ingredients = ingredientsResult.rows;

  const missingIngredients = ingredients.filter(
    ing => !pantryItems.includes(ing.ingredient_name.toLowerCase()) && !ing.is_optional
  );

  const systemPrompt = `You are a professional chef creating a simplified 3-step cooking guide.

Recipe: ${recipe.name}
Available ingredients: ${pantryItems.join(', ')}
Missing ingredients: ${missingIngredients.map(i => i.ingredient_name).join(', ')}

Your task:
1. Create a simple 3-step visual prep guide
2. If ingredients are missing, suggest substitutions (e.g., Greek yogurt instead of sour cream)
3. Make each step actionable and time-bound
4. Add a "Guardian Tip" for why this meal is nutritionally beneficial

Format as JSON:
{
  "steps": [
    { "number": 1, "title": "...", "instruction": "...", "time": "5 min" },
    { "number": 2, "title": "...", "instruction": "...", "time": "10 min" },
    { "number": 3, "title": "...", "instruction": "...", "time": "5 min" }
  ],
  "substitutions": [
    { "missing": "...", "substitute": "...", "reason": "..." }
  ],
  "guardianTip": "..."
}`;

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1500,
    messages: [
      {
        role: 'user',
        content: 'Create the cooking guide',
      },
    ],
    system: systemPrompt,
  });

  const textContent = response.content.find(
    (block): block is Anthropic.TextBlock => block.type === 'text'
  );

  let guide;
  try {
    const jsonMatch = textContent?.text.match(/\{[\s\S]*\}/);
    guide = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
  } catch (e) {
    guide = { error: 'Failed to parse guide' };
  }

  res.status(200).json({
    recipe: {
      id: recipe.recipe_id,
      name: recipe.name,
      cuisine: recipe.cuisine,
      totalTime: recipe.prep_time_min + recipe.cook_time_min,
    },
    guide,
    missingIngredients: missingIngredients.map(i => ({
      name: i.ingredient_name,
      quantity: i.quantity,
      unit: i.unit,
    })),
  });
}
