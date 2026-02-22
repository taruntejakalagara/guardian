import { Request, Response } from 'express';
import Anthropic from '@anthropic-ai/sdk';
import pool from '../db/pool';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const tasteDiscoveryTools: Anthropic.Tool[] = [
  {
    name: 'getUserLocation',
    description: 'Get user current GPS location to check if they are at work or elsewhere',
    input_schema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'getTasteProfile',
    description: 'Get user taste preferences (spicy, umami, sweet, sour, salty, bitter)',
    input_schema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'getRecentMealHistory',
    description: 'Get meals eaten in the last N days to maximize variety',
    input_schema: {
      type: 'object',
      properties: {
        days: {
          type: 'number',
          description: 'Number of days to look back',
        },
      },
      required: ['days'],
    },
  },
  {
    name: 'scoreRestaurantDishes',
    description: 'Score potential restaurant dishes based on taste match, variety, and proximity',
    input_schema: {
      type: 'object',
      properties: {
        dishes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              cuisine: { type: 'string' },
              flavors: {
                type: 'array',
                items: { type: 'string' },
              },
              restaurant: { type: 'string' },
              distance_km: { type: 'number' },
            },
          },
        },
      },
      required: ['dishes'],
    },
  },
];

async function executeTasteDiscoveryTool(
  toolName: string,
  toolInput: any,
  userId: string
): Promise<string> {
  switch (toolName) {
    case 'getUserLocation': {
      const locationResult = await pool.query(
        `SELECT location_data FROM users WHERE user_id = $1`,
        [userId]
      );

      if (locationResult.rows.length === 0 || !locationResult.rows[0].location_data) {
        return JSON.stringify({
          hasLocation: false,
          atWork: false,
        });
      }

      const location = locationResult.rows[0].location_data;
      const currentHour = new Date().getHours();
      const isWorkHours = currentHour >= 9 && currentHour <= 17;
      const atWork = isWorkHours && location.type === 'work';

      return JSON.stringify({
        hasLocation: true,
        atWork,
        currentHour,
        locationType: location.type,
      });
    }

    case 'getTasteProfile': {
      const userResult = await pool.query(
        'SELECT taste_preferences FROM users WHERE user_id = $1',
        [userId]
      );

      const tasteProfile = userResult.rows[0]?.taste_preferences || {
        spicy: 5,
        umami: 5,
        sweet: 5,
        sour: 5,
        salty: 5,
        bitter: 3,
      };

      return JSON.stringify({ tasteProfile });
    }

    case 'getRecentMealHistory': {
      const { days } = toolInput;

      const historyResult = await pool.query(
        `SELECT dish_name, cuisine, flavor_profile, eaten_at
         FROM meal_history
         WHERE user_id = $1 
         AND eaten_at > NOW() - INTERVAL '${days} days'
         ORDER BY eaten_at DESC`,
        [userId]
      );

      const recentMeals = historyResult.rows.map(m => ({
        name: m.dish_name,
        cuisine: m.cuisine,
        daysAgo: Math.floor(
          (Date.now() - new Date(m.eaten_at).getTime()) / (1000 * 60 * 60 * 24)
        ),
      }));

      return JSON.stringify({
        recentMeals,
        uniqueCuisines: [...new Set(recentMeals.map(m => m.cuisine))],
      });
    }

    case 'scoreRestaurantDishes': {
      const { dishes } = toolInput;

      const userResult = await pool.query(
        'SELECT taste_preferences FROM users WHERE user_id = $1',
        [userId]
      );

      const tasteProfile = userResult.rows[0]?.taste_preferences || {
        spicy: 5,
        umami: 5,
        sweet: 5,
        sour: 5,
        salty: 5,
        bitter: 3,
      };

      const historyResult = await pool.query(
        `SELECT dish_name, eaten_at FROM meal_history WHERE user_id = $1 ORDER BY eaten_at DESC LIMIT 20`,
        [userId]
      );

      const recentDishes = historyResult.rows.map(r => r.dish_name.toLowerCase());

      const scoredDishes = dishes.map((dish: any) => {
        let score = 0;

        const flavorMatch = dish.flavors.reduce((sum: number, flavor: string) => {
          return sum + (tasteProfile[flavor.toLowerCase()] || 0);
        }, 0) / dish.flavors.length;
        score += flavorMatch * 30;

        const wasRecentlyEaten = recentDishes.includes(dish.name.toLowerCase());
        score += wasRecentlyEaten ? -50 : 20;

        const proximityScore = Math.max(0, 50 - dish.distance_km * 10);
        score += proximityScore;

        return {
          ...dish,
          score: Math.round(score),
          reasoning: {
            flavorMatch: Math.round(flavorMatch * 10) / 10,
            variety: !wasRecentlyEaten,
            proximity: `${dish.distance_km}km`,
          },
        };
      });

      scoredDishes.sort((a: any, b: any) => b.score - a.score);

      return JSON.stringify({
        topDishes: scoredDishes.slice(0, 3),
      });
    }

    default:
      return JSON.stringify({ error: 'Unknown tool' });
  }
}

export async function getSmartTasteRecommendation(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const systemPrompt = `You are a taste discovery AI helping users find their next perfect meal.

Your goal:
1. Check if user is at work to decide between ordering or cooking
2. Get their taste profile and recent meal history
3. Recommend 3 dishes that:
   - Match their flavor preferences
   - Provide variety (avoid recent meals)
   - Are nearby and convenient

Use the scoring tool to rank options. Provide specific "Guardian Tips" explaining WHY each dish matches their taste profile.

Format recommendations with:
- Dish name
- Restaurant
- Why it matches (flavor + variety + convenience)
- Quick order link`;

  const initialMessage = {
    role: 'user' as const,
    content: 'Suggest 3 perfect dishes for me right now based on my taste profile, location, and recent meals.',
  };

  let conversationMessages = [initialMessage];

  let response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2500,
    tools: tasteDiscoveryTools,
    messages: conversationMessages,
    system: systemPrompt,
  });

  while (response.stop_reason === 'tool_use') {
    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use'
    );

    if (!toolUse) break;

    const toolResult = await executeTasteDiscoveryTool(toolUse.name, toolUse.input, userId);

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
      max_tokens: 2500,
      tools: tasteDiscoveryTools,
      messages: conversationMessages,
      system: systemPrompt,
    });
  }

  const textContent = response.content.find(
    (block): block is Anthropic.TextBlock => block.type === 'text'
  );

  res.status(200).json({
    recommendations: textContent?.text || '',
    timestamp: new Date().toISOString(),
  });
}

export async function getVoiceCookingGuide(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { recipeId, intent } = req.body;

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
    'SELECT ingredient_name, quantity, unit FROM recipe_ingredients WHERE recipe_id = $1 ORDER BY ingredient_name',
    [recipeId]
  );

  const pantryResult = await pool.query(
    'SELECT ingredient_name FROM pantry WHERE user_id = $1',
    [userId]
  );

  const pantryItems = pantryResult.rows.map(r => r.ingredient_name.toLowerCase());
  const ingredients = ingredientsResult.rows;

  const missingIngredients = ingredients.filter(
    ing => !pantryItems.includes(ing.ingredient_name.toLowerCase())
  );

  const systemPrompt = `You are a voice cooking assistant. Create a simple, voice-friendly cooking guide.

Recipe: ${recipe.name}
Ingredients: ${ingredients.map(i => `${i.ingredient_name} (${i.quantity} ${i.unit})`).join(', ')}
Missing: ${missingIngredients.map(i => i.ingredient_name).join(', ')}

Intent: ${intent || 'START'}

Voice Intents:
- START: Show first step
- NEXT_STEP: Move to next step
- REPEAT: Repeat current step
- INGREDIENT_CHECK: List what's needed

Create steps that are:
- One action per step
- Voice-command friendly
- Time-specific
- Include substitutions for missing ingredients

Response format:
{
  "currentStep": { "number": 1, "instruction": "...", "duration": "5 min", "voiceHint": "Say 'Next' when ready" },
  "totalSteps": 5,
  "missingSubstitutions": [{"missing": "...", "use": "...", "reason": "..."}]
}`;

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1000,
    messages: [{ role: 'user', content: `Process intent: ${intent || 'START'}` }],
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
    recipe: { id: recipe.recipe_id, name: recipe.name },
    guide,
  });
}
