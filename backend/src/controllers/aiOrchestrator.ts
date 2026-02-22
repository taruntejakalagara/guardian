import { Request, Response } from 'express';
import Anthropic from '@anthropic-ai/sdk';
import pool from '../db/pool';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const tools: Anthropic.Tool[] = [
  {
    name: 'updateProfile',
    description: 'Update user profile information including nationality and budget',
    input_schema: {
      type: 'object',
      properties: {
        nationality: {
          type: 'string',
          description: 'User nationality or heritage (e.g., India, China, Italy)',
        },
        monthlyBudget: {
          type: 'number',
          description: 'Monthly food budget in USD',
        },
      },
      required: ['nationality', 'monthlyBudget'],
    },
  },
  {
    name: 'addToPantry',
    description: 'Add ingredients to user pantry',
    input_schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              quantity: { type: 'number' },
              unit: { type: 'string' },
            },
            required: ['name'],
          },
          description: 'Array of pantry items to add',
        },
      },
      required: ['items'],
    },
  },
  {
    name: 'setWeeklyGoal',
    description: 'Set weekly meal planning goal',
    input_schema: {
      type: 'object',
      properties: {
        goalType: {
          type: 'string',
          enum: ['budget', 'health', 'convenience'],
          description: 'Primary goal for meal planning',
        },
        mealsPerWeek: {
          type: 'number',
          description: 'Number of home-cooked meals per week',
        },
      },
      required: ['goalType', 'mealsPerWeek'],
    },
  },
  {
    name: 'generateWeeklyPlan',
    description: 'Generate personalized weekly meal plan based on pantry and preferences',
    input_schema: {
      type: 'object',
      properties: {
        days: {
          type: 'number',
          description: 'Number of days to plan for',
        },
      },
      required: ['days'],
    },
  },
];

async function executeTool(
  toolName: string,
  toolInput: any,
  userId: string
): Promise<string> {
  switch (toolName) {
    case 'updateProfile': {
      const { nationality, monthlyBudget } = toolInput;
      
      await pool.query(
        'UPDATE users SET nationality = $1 WHERE user_id = $2',
        [nationality, userId]
      );

      const budgetResult = await pool.query(
        `INSERT INTO budgets (user_id, month_year, food_allocated, food_spent)
         VALUES ($1, DATE_TRUNC('month', NOW()), $2, 0)
         ON CONFLICT (user_id, month_year) 
         DO UPDATE SET food_allocated = $2
         RETURNING *`,
        [userId, monthlyBudget]
      );

      return JSON.stringify({
        success: true,
        message: `Updated profile: ${nationality}, $${monthlyBudget}/month budget set`,
        dailyBudget: (monthlyBudget / 30).toFixed(2),
      });
    }

    case 'addToPantry': {
      const { items } = toolInput;
      
      for (const item of items) {
        await pool.query(
          `INSERT INTO pantry (user_id, ingredient_name, quantity, unit)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (user_id, ingredient_name) 
           DO UPDATE SET quantity = pantry.quantity + $3`,
          [userId, item.name, item.quantity || 1, item.unit || 'unit']
        );
      }

      return JSON.stringify({
        success: true,
        message: `Added ${items.length} items to pantry`,
        items: items.map((i: any) => i.name),
      });
    }

    case 'setWeeklyGoal': {
      const { goalType, mealsPerWeek } = toolInput;
      
      await pool.query(
        `INSERT INTO user_preferences (user_id, goal_type, meals_per_week)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id) 
         DO UPDATE SET goal_type = $2, meals_per_week = $3`,
        [userId, goalType, mealsPerWeek]
      );

      return JSON.stringify({
        success: true,
        message: `Weekly goal set: ${mealsPerWeek} ${goalType} meals per week`,
      });
    }

    case 'generateWeeklyPlan': {
      const { days } = toolInput;

      const pantryResult = await pool.query(
        'SELECT ingredient_name FROM pantry WHERE user_id = $1',
        [userId]
      );
      const pantryItems = pantryResult.rows.map(r => r.ingredient_name.toLowerCase());

      const budgetResult = await pool.query(
        `SELECT food_allocated, food_spent 
         FROM budgets 
         WHERE user_id = $1 
         ORDER BY created_at DESC 
         LIMIT 1`,
        [userId]
      );

      const dailyBudget = budgetResult.rows.length > 0
        ? (budgetResult.rows[0].food_allocated - budgetResult.rows[0].food_spent) / 30
        : 15;

      const recipesResult = await pool.query(
        `SELECT r.*, 
         (SELECT COUNT(*) 
          FROM recipe_ingredients ri 
          WHERE ri.recipe_id = r.recipe_id 
          AND LOWER(ri.ingredient_name) = ANY($1)) as matching_ingredients,
         (SELECT COUNT(*) 
          FROM recipe_ingredients ri 
          WHERE ri.recipe_id = r.recipe_id) as total_ingredients
         FROM recipes r
         WHERE r.estimated_cost <= $2
         ORDER BY matching_ingredients DESC, r.estimated_cost ASC
         LIMIT $3`,
        [pantryItems, dailyBudget * 1.5, days]
      );

      const plan = await Promise.all(
        recipesResult.rows.map(async (recipe) => {
          const ingredientsResult = await pool.query(
            'SELECT ingredient_name, quantity, unit, is_optional FROM recipe_ingredients WHERE recipe_id = $1',
            [recipe.recipe_id]
          );

          const ingredients = ingredientsResult.rows;
          const missingIngredients = ingredients.filter(
            ing => !pantryItems.includes(ing.ingredient_name.toLowerCase()) && !ing.is_optional
          );

          return {
            name: recipe.name,
            cuisine: recipe.cuisine,
            cost: parseFloat(recipe.estimated_cost),
            matchingIngredients: recipe.matching_ingredients,
            totalIngredients: recipe.total_ingredients,
            missingIngredients: missingIngredients.map(i => i.ingredient_name),
            canCookNow: missingIngredients.length === 0,
          };
        })
      );

      const cookNow = plan.filter(p => p.canCookNow);
      const needsShopping = plan.filter(p => !p.canCookNow);

      const allMissingItems = new Set<string>();
      needsShopping.forEach(recipe => {
        recipe.missingIngredients.forEach(item => allMissingItems.add(item));
      });

      return JSON.stringify({
        success: true,
        plan: {
          cookNow: cookNow.map(p => p.name),
          needsShopping: needsShopping.map(p => ({
            recipe: p.name,
            missing: p.missingIngredients,
          })),
          shoppingList: Array.from(allMissingItems),
        },
        stats: {
          readyToCook: cookNow.length,
          needsItems: needsShopping.length,
          totalMissingItems: allMissingItems.size,
        },
      });
    }

    default:
      return JSON.stringify({ error: 'Unknown tool' });
  }
}

export async function aiConversation(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { messages, isOnboarding } = req.body;

  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ error: 'messages array required' });
    return;
  }

  const userResult = await pool.query(
    'SELECT name, nationality FROM users WHERE user_id = $1',
    [userId]
  );

  const user = userResult.rows[0];
  const userName = user.name || 'friend';

  const systemPrompt = isOnboarding
    ? `You are the Health & Budget Guardian, an AI assistant helping ${userName} set up their personalized meal planning system.

Your goal is to collect this information through natural conversation:
1. Nationality/Heritage (to personalize cuisine recommendations)
2. Monthly food budget (to ensure affordability)
3. Current pantry staples (to maximize what they can cook now)

Use the provided tools to save information as you collect it:
- updateProfile() after learning nationality and budget
- addToPantry() after learning what ingredients they have
- setWeeklyGoal() if they mention meal planning goals

Be warm, encouraging, and conversational. Ask one question at a time. Celebrate their progress.`
    : `You are the Health & Budget Guardian, ${userName}'s personal meal planning AI.

You have access to their:
- Pantry inventory
- Budget information  
- Recipe database
- Biometric data (if available)

When asked for meal plans or recipes:
1. Use generateWeeklyPlan() to create personalized recommendations
2. Provide "Guardian Tips" based on their health data
3. Explain why certain recipes are recommended

Be proactive, insightful, and helpful.`;

  let conversationMessages = [
    ...messages,
  ];

  let response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2000,
    tools,
    messages: conversationMessages,
    system: systemPrompt,
  });

  while (response.stop_reason === 'tool_use') {
    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use'
    );

    if (!toolUse) break;

    const toolResult = await executeTool(toolUse.name, toolUse.input, userId);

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
      tools,
      messages: conversationMessages,
      system: systemPrompt,
    });
  }

  const textContent = response.content.find(
    (block): block is Anthropic.TextBlock => block.type === 'text'
  );

  res.status(200).json({
    message: textContent?.text || '',
    conversationState: conversationMessages,
    toolsUsed: response.content.filter(block => block.type === 'tool_use'),
  });
}
