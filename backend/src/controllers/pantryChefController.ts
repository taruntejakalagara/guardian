import { Request, Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import pool from '../db/pool';
import { generateDishImage } from './imageGenerationController';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// ─── COOK FROM WHAT I HAVE ──────────────────────────────────────────────────
// Fetches pantry → prioritizes expiring items → AI generates recipes
export async function cookFromPantry(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;

  // Get pantry items sorted by expiration (soonest first)
  const pantryRes = await pool.query(
    `SELECT name, quantity, unit, category, expiration_date
     FROM pantry_items
     WHERE user_id = $1 AND quantity > 0
     ORDER BY 
       CASE WHEN expiration_date IS NOT NULL THEN 0 ELSE 1 END,
       expiration_date ASC
     LIMIT 20`,
    [userId]
  );

  if (pantryRes.rows.length === 0) {
    res.status(200).json({ recipes: [], message: 'Your pantry is empty! Add some items first.' });
    return;
  }

  // Get user preferences
  const userRes = await pool.query(
    `SELECT cuisine_preferences, meat_preferences, cooking_time_preference, meal_budget_preference
     FROM users WHERE user_id = $1`, [userId]
  );
  const user = userRes.rows[0] || {};

  const pantryItems = pantryRes.rows;
  const expiring = pantryItems.filter((i: any) => {
    if (!i.expiration_date) return false;
    const days = Math.ceil((new Date(i.expiration_date).getTime() - Date.now()) / 86400000);
    return days <= 3;
  });

  const ingredientList = pantryItems.map((i: any) => 
    `${i.name} (${i.quantity} ${i.unit || 'pcs'}${i.expiration_date ? `, expires: ${new Date(i.expiration_date).toLocaleDateString()}` : ''})`
  ).join(', ');

  const expiringList = expiring.length > 0
    ? `\n\nURGENT - Use these FIRST (expiring soon): ${expiring.map((i: any) => i.name).join(', ')}`
    : '';

  const cuisines = user.cuisine_preferences?.length > 0 ? user.cuisine_preferences.join(', ') : 'any';
  const cookTime = user.cooking_time_preference || 30;

  const prompt = `You are a smart pantry chef. Create 3 recipes using ONLY these pantry ingredients:

Available: ${ingredientList}${expiringList}

Rules:
1. Prioritize ingredients expiring soon
2. Cuisine style: ${cuisines}
3. Max prep time: ${cookTime} minutes each
4. Each recipe should be different
5. Only use ingredients from the list above

Return ONLY a JSON array:
[{"dish":"Name","cuisine":"type","calories":350,"protein":25,"prepTime":20,"ingredients_used":["item1","item2"],"expiring_used":["item1"],"whyThisMeal":"Why this uses expiring items wisely"}]`;

  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash',
      generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
    });

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    let recipes: any[] = [];
    try { recipes = JSON.parse(text); } catch {
      const m = text.match(/\[[\s\S]*\]/);
      if (m) try { recipes = JSON.parse(m[0]); } catch {}
      if (!recipes.length) {
        const code = text.match(/```(?:json)?\s*(\[[\s\S]*?\])\s*```/);
        if (code) try { recipes = JSON.parse(code[1]); } catch {}
      }
    }

    // Add images
    for (let i = 0; i < recipes.length; i++) {
      recipes[i].imageUrl = await generateDishImage(recipes[i].dish);
      recipes[i].id = String(i + 1);
    }

    console.log(`[PantryChef] ${recipes.length} recipes from ${pantryItems.length} items (${expiring.length} expiring)`);

    res.status(200).json({
      recipes,
      pantry_summary: {
        total_items: pantryItems.length,
        expiring_soon: expiring.length,
        expiring_items: expiring.map((i: any) => ({
          name: i.name,
          days_left: Math.ceil((new Date(i.expiration_date).getTime() - Date.now()) / 86400000),
        })),
      },
    });
  } catch (err: any) {
    console.error('[PantryChef Error]:', err.message);
    res.status(500).json({ error: 'Failed to generate recipes from pantry' });
  }
}
