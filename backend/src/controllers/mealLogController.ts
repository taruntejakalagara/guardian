import { Request, Response } from 'express';
import pool from '../db/pool';

// ─── QUICK LOG: One-tap meal logging ─────────────────────────────────────────
// Supports: quick shortcuts ("had coffee", "ate out"), photo snap, manual, plan-based
export async function quickLogMeal(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;
  const { meal_type, log_method, dish_name, calories, protein, cost, photo_url, notes, skipped } = req.body;

  if (!meal_type) { res.status(400).json({ error: 'meal_type required (breakfast/lunch/dinner/snack)' }); return; }

  const result = await pool.query(
    `INSERT INTO meal_logs (user_id, meal_type, log_method, dish_name, calories, protein, cost, photo_url, notes, skipped)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
    [userId, meal_type, log_method || 'quick', dish_name, calories, protein, cost, photo_url, notes, skipped || false]
  );

  res.status(201).json({ log: result.rows[0] });
}

// ─── GET TODAY'S LOGS ────────────────────────────────────────────────────────
export async function getTodayLogs(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;

  const result = await pool.query(
    `SELECT * FROM meal_logs
     WHERE user_id = $1 AND logged_at::date = CURRENT_DATE
     ORDER BY logged_at ASC`,
    [userId]
  );

  // Calculate what meals are missing
  const logged = result.rows.map((r: any) => r.meal_type);
  const hour = new Date().getHours();
  const expected: string[] = [];
  if (hour >= 7) expected.push('breakfast');
  if (hour >= 12) expected.push('lunch');
  if (hour >= 18) expected.push('dinner');
  const missing = expected.filter(m => !logged.includes(m));

  const totals = result.rows.reduce((acc: any, r: any) => ({
    calories: acc.calories + (r.calories || 0),
    protein: acc.protein + (parseFloat(r.protein) || 0),
    cost: acc.cost + (parseFloat(r.cost) || 0),
    count: acc.count + (r.skipped ? 0 : 1),
    skipped: acc.skipped + (r.skipped ? 1 : 0),
  }), { calories: 0, protein: 0, cost: 0, count: 0, skipped: 0 });

  res.status(200).json({
    logs: result.rows,
    totals,
    missing_meals: missing,
    meals_logged: totals.count,
    meals_skipped: totals.skipped,
  });
}

// ─── SNAP TO LOG: Photo-based meal recognition ──────────────────────────────
// Frontend sends photo → Gemini vision identifies food → logs it
export async function snapToLog(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;
  const { photo_base64, meal_type } = req.body;

  if (!photo_base64) { res.status(400).json({ error: 'photo_base64 required' }); return; }

  try {
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: 'image/jpeg',
          data: photo_base64,
        },
      },
      `Identify this food. Return ONLY JSON: {"dish":"name","calories":number,"protein":number,"cost_estimate":number}. Be accurate with calories and protein. Estimate cost in USD.`,
    ]);

    const text = result.response.text();
    let parsed: any = null;
    try { parsed = JSON.parse(text); } catch {
      const m = text.match(/\{[\s\S]*\}/);
      if (m) try { parsed = JSON.parse(m[0]); } catch {}
    }

    if (parsed?.dish) {
      const log = await pool.query(
        `INSERT INTO meal_logs (user_id, meal_type, log_method, dish_name, calories, protein, cost)
         VALUES ($1, $2, 'photo', $3, $4, $5, $6) RETURNING *`,
        [userId, meal_type || 'snack', parsed.dish, parsed.calories, parsed.protein, parsed.cost_estimate]
      );
      res.status(201).json({ log: log.rows[0], recognized: parsed });
    } else {
      res.status(200).json({ error: 'Could not identify food', raw: text });
    }
  } catch (err: any) {
    console.error('[SnapToLog Error]:', err.message);
    res.status(500).json({ error: 'Food recognition failed' });
  }
}
