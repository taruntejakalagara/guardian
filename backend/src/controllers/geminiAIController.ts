import { Request, Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import pool from '../db/pool';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function geminiConversation(req: Request, res: Response): Promise<void> {
  console.log('[GEMINI] Conversation request received at', new Date().toISOString());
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

  const user = userResult.rows[0] || { name: 'friend', nationality: null };
  const userName = user.name || 'friend';

  const systemPrompt = isOnboarding
    ? `You are the Health & Budget Guardian, an AI assistant helping ${userName} set up their personalized meal planning system.

Your goal is to collect this information through natural conversation:
1. Nationality/Heritage (to personalize cuisine recommendations)
2. Monthly food budget (to ensure affordability)
3. Current pantry staples (to maximize what they can cook now)

Be warm, encouraging, and conversational. Ask one question at a time. When you learn their nationality and budget, remember them. When they tell you pantry items, remember those too.

After collecting all information, tell them "You're all set! Let's start cooking."`
    : `You are the Health & Budget Guardian, ${userName}'s personal meal planning AI.

Help them with meal recommendations, recipe suggestions, and cooking guidance. Be helpful, friendly, and concise.`;

  const model = genAI.getGenerativeModel({ 
    model: 'gemini-2.0-flash',
    systemInstruction: systemPrompt,
  });

  const lastUserMessage = messages[messages.length - 1];
  
  const chat = model.startChat({
    history: messages.slice(0, -1).map((msg: any) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    })),
  });

  try {
    if (isOnboarding) {
      const nationality = lastUserMessage.content.match(/india|china|italy|mexico|usa|japan|france|thailand/i)?.[0];
      const budget = lastUserMessage.content.match(/\$?(\d+)/)?.[1];
      
      if (nationality && budget) {
        await pool.query(
          'UPDATE users SET nationality = $1 WHERE user_id = $2',
          [nationality.charAt(0).toUpperCase() + nationality.slice(1).toLowerCase(), userId]
        );

        await pool.query(
          `INSERT INTO budgets (user_id, month_year, food_allocated, food_spent)
           VALUES ($1, DATE_TRUNC('month', NOW()), $2, 0)
           ON CONFLICT (user_id, month_year) 
           DO UPDATE SET food_allocated = $2`,
          [userId, parseFloat(budget)]
        );
      }

      const pantryItems = lastUserMessage.content.toLowerCase().match(/rice|beans|eggs|pasta|tomatoes|garlic|chicken|beef|milk|butter/gi);
      if (pantryItems && pantryItems.length > 0) {
        for (const item of pantryItems) {
          await pool.query(
            `INSERT INTO pantry (user_id, ingredient_name, quantity, unit)
             VALUES ($1, $2, 1, 'unit')
             ON CONFLICT (user_id, ingredient_name) 
             DO UPDATE SET quantity = pantry.quantity + 1`,
            [userId, item.charAt(0).toUpperCase() + item.slice(1)]
          );
        }
      }
    }

    const result = await chat.sendMessage(lastUserMessage.content);
    const response = result.response;
    const text = response.text();

    res.status(200).json({
      message: text,
      conversationState: messages,
    });
  } catch (error) {
    console.error('Gemini API error:', error);
    res.status(500).json({ error: 'AI conversation failed' });
  }
}

export async function geminiHeroSuggestion(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const bioResult = await pool.query(
    `SELECT recovery_score, daily_strain FROM biometrics WHERE user_id = $1 ORDER BY recorded_at DESC LIMIT 1`,
    [userId]
  );

  const userResult = await pool.query(
    'SELECT nationality FROM users WHERE user_id = $1',
    [userId]
  );

  const historyResult = await pool.query(
    `SELECT dish_name FROM meal_history WHERE user_id = $1 ORDER BY eaten_at DESC LIMIT 5`,
    [userId]
  );

  const recovery = bioResult.rows[0]?.recovery_score || 70;
  const strain = bioResult.rows[0]?.daily_strain || 10;
  const nationality = userResult.rows[0]?.nationality || 'American';
  const recentMeals = historyResult.rows.map(r => r.dish_name).join(', ') || 'none';

  const prompt = `You are a nutrition AI. Recommend ONE perfect dish for the user right now.

User Info:
- Nationality: ${nationality}
- Recovery Score: ${recovery}% (70+ is good)
- Daily Strain: ${strain} (15+ is high)
- Recent Meals: ${recentMeals}

Rules:
1. If strain is high (>15) or recovery is low (<30), recommend a LIGHT dish
2. Avoid dishes they recently ate
3. Match their cuisine preference

Respond in this EXACT format:
{
  "dish": "Dish Name",
  "cuisine": "Cuisine Type",
  "flavors": ["umami", "salty"],
  "intensity": "light",
  "orderUrl": "https://www.ubereats.com/search?q=dish+name+here"
}

Guardian Tip: Explain in 1-2 sentences WHY this dish is perfect based on their recovery=${recovery}% and strain=${strain}.`;

  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    res.status(200).json({
      heroSuggestion: text,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Gemini API error:', error);
    res.status(500).json({ error: 'AI suggestion failed' });
  }
}

export async function geminiCookingGuide(req: Request, res: Response): Promise<void> {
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
    'SELECT ingredient_name, quantity, unit FROM recipe_ingredients WHERE recipe_id = $1',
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

  const prompt = `Create a voice-friendly cooking guide for: ${recipe.name}

Ingredients: ${ingredients.map(i => `${i.ingredient_name} (${i.quantity} ${i.unit})`).join(', ')}
Missing: ${missingIngredients.map(i => i.ingredient_name).join(', ')}
Intent: ${intent || 'START'}

Create 5 simple steps. Each step = 1 action, time-specific.
If ingredients are missing, suggest substitutions.

Response format:
{
  "currentStep": {"number": 1, "instruction": "...", "duration": "5 min", "voiceHint": "Say Next when ready"},
  "totalSteps": 5,
  "missingSubstitutions": [{"missing": "butter", "use": "olive oil", "reason": "healthier fat"}]
}`;

  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    res.status(200).json({
      recipe: { id: recipe.recipe_id, name: recipe.name },
      guide: text,
    });
  } catch (error) {
    console.error('Gemini API error:', error);
    res.status(500).json({ error: 'Cooking guide failed' });
  }
}

// Add this at the start of geminiConversation function
console.log('[GEMINI] Conversation request received');
