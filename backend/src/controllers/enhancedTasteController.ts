import { Request, Response } from 'express';
import Anthropic from '@anthropic-ai/sdk';
import pool from '../db/pool';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const enhancedTasteTools: Anthropic.Tool[] = [
  {
    name: 'getBiometricStrain',
    description: 'Get current user biometric strain level to recommend appropriate meal intensity',
    input_schema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'getTastePreferences',
    description: 'Get user taste preferences for flavor matching',
    input_schema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'getRecentMeals',
    description: 'Get recently eaten meals to maximize variety',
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
    name: 'scoreDishesByTaste',
    description: 'Score dishes based on taste match, variety, and biometric state',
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
              intensity: {
                type: 'string',
                enum: ['light', 'moderate', 'heavy'],
              },
              orderUrl: { type: 'string' },
            },
          },
        },
      },
      required: ['dishes'],
    },
  },
];

async function executeEnhancedTasteTool(
  toolName: string,
  toolInput: any,
  userId: string
): Promise<string> {
  switch (toolName) {
    case 'getBiometricStrain': {
      const bioResult = await pool.query(
        `SELECT recovery_score, stress_level, daily_strain, sleep_performance
         FROM biometrics 
         WHERE user_id = $1 
         ORDER BY recorded_at DESC 
         LIMIT 1`,
        [userId]
      );

      if (bioResult.rows.length === 0) {
        return JSON.stringify({
          hasData: false,
          strainLevel: 'moderate',
          recommendation: 'balanced',
        });
      }

      const bio = bioResult.rows[0];
      let strainLevel = 'moderate';
      let recommendation = 'balanced';

      if (bio.daily_strain > 15 || bio.recovery_score < 30) {
        strainLevel = 'high';
        recommendation = 'light-clean';
      } else if (bio.daily_strain < 10 && bio.recovery_score > 70) {
        strainLevel = 'low';
        recommendation = 'any';
      }

      return JSON.stringify({
        hasData: true,
        recovery: bio.recovery_score,
        stress: bio.stress_level,
        strain: bio.daily_strain,
        sleep: bio.sleep_performance,
        strainLevel,
        recommendation,
      });
    }

    case 'getTastePreferences': {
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

    case 'getRecentMeals': {
      const { days } = toolInput;

      const historyResult = await pool.query(
        `SELECT dish_name, cuisine, eaten_at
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

    case 'scoreDishesByTaste': {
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

      const bioResult = await pool.query(
        `SELECT daily_strain, recovery_score FROM biometrics WHERE user_id = $1 ORDER BY recorded_at DESC LIMIT 1`,
        [userId]
      );

      const strain = bioResult.rows[0]?.daily_strain || 10;
      const recovery = bioResult.rows[0]?.recovery_score || 70;

      const historyResult = await pool.query(
        `SELECT dish_name FROM meal_history WHERE user_id = $1 ORDER BY eaten_at DESC LIMIT 20`,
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
        score += wasRecentlyEaten ? -50 : 25;

        if (strain > 15 && dish.intensity === 'light') {
          score += 20;
        } else if (strain > 15 && dish.intensity === 'heavy') {
          score -= 15;
        }

        if (recovery < 30 && dish.intensity === 'light') {
          score += 15;
        }

        return {
          ...dish,
          score: Math.round(score),
          reasoning: {
            flavorMatch: Math.round(flavorMatch * 10) / 10,
            variety: !wasRecentlyEaten,
            biometricFit: strain > 15 && dish.intensity === 'light' ? 'optimal' : 'good',
          },
        };
      });

      scoredDishes.sort((a: any, b: any) => b.score - a.score);

      return JSON.stringify({
        topDish: scoredDishes[0],
        alternativeDishes: scoredDishes.slice(1, 3),
      });
    }

    default:
      return JSON.stringify({ error: 'Unknown tool' });
  }
}

export async function getHeroSuggestion(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const systemPrompt = `You are a taste discovery AI creating ONE perfect "Hero Suggestion" for the user.

Your goal:
1. Check their biometric strain to understand current state
2. Get their taste preferences
3. Review recent meals for variety
4. Recommend ONE perfect dish that:
   - Matches their flavor preferences
   - Provides variety (avoid recent meals)
   - Fits their current biometric state (light meals if high strain)
   - Has an order URL

Provide a Guardian Tip explaining WHY this is the perfect choice right now based on their biometrics and taste profile.

Format as:
{
  "dish": "Dish Name",
  "cuisine": "...",
  "flavors": ["umami", "salty"],
  "intensity": "light",
  "orderUrl": "https://..."
}

Then the Guardian Tip text.`;

  const mockDishes = [
    {
      name: 'Poke Bowl',
      cuisine: 'Hawaiian',
      flavors: ['umami', 'salty', 'sweet'],
      intensity: 'light',
      orderUrl: 'https://www.ubereats.com/search?q=poke+bowl',
    },
    {
      name: 'Chicken Tikka Masala',
      cuisine: 'Indian',
      flavors: ['spicy', 'umami'],
      intensity: 'moderate',
      orderUrl: 'https://www.ubereats.com/search?q=chicken+tikka+masala',
    },
    {
      name: 'Mediterranean Bowl',
      cuisine: 'Mediterranean',
      flavors: ['salty', 'sour'],
      intensity: 'light',
      orderUrl: 'https://www.ubereats.com/search?q=mediterranean+bowl',
    },
    {
      name: 'Beef Bulgogi',
      cuisine: 'Korean',
      flavors: ['umami', 'sweet'],
      intensity: 'moderate',
      orderUrl: 'https://www.ubereats.com/search?q=beef+bulgogi',
    },
  ];

  const initialMessage = {
    role: 'user' as const,
    content: `Analyze these dishes and recommend THE ONE perfect dish for me right now: ${JSON.stringify(mockDishes)}`,
  };

  let conversationMessages = [initialMessage];

  let response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2000,
    tools: enhancedTasteTools,
    messages: conversationMessages,
    system: systemPrompt,
  });

  while (response.stop_reason === 'tool_use') {
    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use'
    );

    if (!toolUse) break;

    const toolResult = await executeEnhancedTasteTool(toolUse.name, toolUse.input, userId);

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
      tools: enhancedTasteTools,
      messages: conversationMessages,
      system: systemPrompt,
    });
  }

  const textContent = response.content.find(
    (block): block is Anthropic.TextBlock => block.type === 'text'
  );

  res.status(200).json({
    heroSuggestion: textContent?.text || '',
    timestamp: new Date().toISOString(),
  });
}
