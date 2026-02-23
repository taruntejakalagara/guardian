import { Request, Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import pool from '../db/pool';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// ─── GENERATE SMART GROCERY LIST ────────────────────────────────────────────
// Takes today's meal plan → gets ingredients → subtracts pantry → groups by aisle
export async function generateSmartGroceryList(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;

  // Get today's meal plan from cache or decision
  const CacheService = require('../services/cacheService').default;
  const cached = await CacheService.getDecision(userId);
  const dishes = cached?.dishes || [];

  if (dishes.length === 0) {
    res.status(200).json({ items: [], message: 'No meal plan found. Generate a plan first!' });
    return;
  }

  // Get pantry items
  const pantryRes = await pool.query(
    `SELECT LOWER(name) as name, quantity, unit FROM pantry_items
     WHERE user_id = $1 AND quantity > 0`, [userId]
  );
  const pantryNames = new Set(pantryRes.rows.map((r: any) => r.name));

  // Get user budget
  const budgetRes = await pool.query(
    `SELECT monthly_limit FROM budgets WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`, [userId]
  );
  const mealBudget = dishes.reduce((sum: number, d: any) => sum + (d.cost || 12), 0);

  // Ask Gemini for ingredient lists
  const dishNames = dishes.map((d: any) => `${d.dish} (${d.cuisine})`).join(', ');
  const pantryList = pantryRes.rows.map((r: any) => r.name).join(', ');

  const prompt = `Generate a grocery list for these meals: ${dishNames}

I already have these in my pantry (DO NOT include): ${pantryList || 'nothing'}

Return ONLY a JSON array of items I need to BUY, grouped by aisle:
[{"name":"item","amount":"quantity","aisle":"produce|dairy|meat|bakery|pantry|frozen|beverages|other","estimated_price":2.50}]

Keep prices realistic (US grocery store). Only list items NOT in my pantry.`;

  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash',
      generationConfig: { temperature: 0.3, maxOutputTokens: 1024 },
    });

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    let items: any[] = [];
    try { items = JSON.parse(text); } catch {
      const m = text.match(/\[[\s\S]*\]/);
      if (m) try { items = JSON.parse(m[0]); } catch {}
      if (!items.length) {
        const code = text.match(/```(?:json)?\s*(\[[\s\S]*?\])\s*```/);
        if (code) try { items = JSON.parse(code[1]); } catch {}
      }
    }

    // Double-check: remove any items that match pantry
    items = items.filter((item: any) => !pantryNames.has(item.name?.toLowerCase()));

    // Add IDs and checked status
    items = items.map((item: any, i: number) => ({
      ...item,
      id: String(i + 1),
      checked: false,
    }));

    // Group by aisle
    const grouped: Record<string, any[]> = {};
    for (const item of items) {
      const aisle = item.aisle || 'other';
      if (!grouped[aisle]) grouped[aisle] = [];
      grouped[aisle].push(item);
    }

    const totalEstimate = items.reduce((sum: number, i: any) => sum + (i.estimated_price || 0), 0);

    // Save to DB
    await pool.query(
      `INSERT INTO smart_grocery_lists (user_id, items, estimated_cost)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, plan_date) DO UPDATE SET items = $2, estimated_cost = $3`,
      [userId, JSON.stringify(items), totalEstimate]
    ).catch(() => {}); // Ignore if table doesn't exist yet

    console.log(`[GroceryList] ${items.length} items, ~$${totalEstimate.toFixed(2)} for ${dishes.length} meals`);

    res.status(200).json({
      items,
      grouped,
      summary: {
        total_items: items.length,
        estimated_cost: Math.round(totalEstimate * 100) / 100,
        meals_covered: dishes.length,
        pantry_items_saved: pantryRes.rows.length,
      },
    });
  } catch (err: any) {
    console.error('[GroceryList Error]:', err.message);
    res.status(500).json({ error: 'Failed to generate grocery list' });
  }
}

// ─── CHECK/UNCHECK GROCERY ITEM ──────────────────────────────────────────────
export async function toggleGroceryItem(req: Request, res: Response): Promise<void> {
  const { item_id, checked } = req.body;
  // This would update the checked_items in the DB
  // For now, frontend handles state locally
  res.status(200).json({ item_id, checked });
}
