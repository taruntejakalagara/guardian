import { Request, Response } from 'express';
import pool from '../db/pool';
import { AppError } from '../middleware/errorHandler';

// ═══════════════════════════════════════════════════════════════════════════
// TRACKING CONTROLLER
// Symptoms, hydration, nutrition goals, meal streaks
// ═══════════════════════════════════════════════════════════════════════════

// ─── LOG SYMPTOM ─────────────────────────────────────────────────────────────
export async function logSymptom(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { meal_id, symptom_type, severity, notes } = req.body;

  if (!symptom_type || !severity) {
    throw new AppError('symptom_type and severity (1-5) are required', 400);
  }

  const result = await pool.query(
    `INSERT INTO symptoms (user_id, meal_id, symptom_type, severity, notes)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [userId, meal_id, symptom_type, severity, notes]
  );

  res.status(201).json(result.rows[0]);
}

// ─── GET SYMPTOMS ────────────────────────────────────────────────────────────
export async function getSymptoms(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const days = Math.min(parseInt(req.query.days as string) || 30, 90);

  const result = await pool.query(
    `SELECT * FROM symptoms
     WHERE user_id = $1 AND logged_at >= NOW() - ($2 || ' days')::interval
     ORDER BY logged_at DESC`,
    [userId, days.toString()]
  );

  res.status(200).json({ symptoms: result.rows });
}

// ─── LOG HYDRATION ───────────────────────────────────────────────────────────
export async function logHydration(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { amount_ml } = req.body;

  if (!amount_ml || amount_ml <= 0) {
    throw new AppError('amount_ml is required and must be positive', 400);
  }

  const result = await pool.query(
    `INSERT INTO hydration_logs (user_id, amount_ml) VALUES ($1, $2) RETURNING *`,
    [userId, amount_ml]
  );

  res.status(201).json(result.rows[0]);
}

// ─── GET TODAY'S HYDRATION ───────────────────────────────────────────────────
export async function getTodayHydration(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const result = await pool.query(
    `SELECT COALESCE(SUM(amount_ml), 0) as total_ml, COUNT(*) as entries
     FROM hydration_logs
     WHERE user_id = $1 AND logged_at::date = CURRENT_DATE`,
    [userId]
  );

  // Get goal
  const goalResult = await pool.query(
    `SELECT water_ml FROM nutrition_goals WHERE user_id = $1`,
    [userId]
  );

  const goal = goalResult.rows[0]?.water_ml || 2000;
  const total = parseInt(result.rows[0].total_ml);

  res.status(200).json({
    total_ml: total,
    goal_ml: goal,
    pct: Math.min(Math.round((total / goal) * 100), 100),
    entries: parseInt(result.rows[0].entries),
  });
}

// ─── GET / SET NUTRITION GOALS ───────────────────────────────────────────────
export async function getNutritionGoals(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const result = await pool.query(
    `SELECT * FROM nutrition_goals WHERE user_id = $1`,
    [userId]
  );

  if (result.rows.length === 0) {
    // Return defaults
    res.status(200).json({
      daily_calories: 2000, protein_g: 50, carbs_g: 250,
      fat_g: 70, water_ml: 2000, fiber_g: 25,
    });
    return;
  }

  res.status(200).json(result.rows[0]);
}

export async function updateNutritionGoals(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { daily_calories, protein_g, carbs_g, fat_g, water_ml, fiber_g } = req.body;

  const result = await pool.query(
    `INSERT INTO nutrition_goals (user_id, daily_calories, protein_g, carbs_g, fat_g, water_ml, fiber_g)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (user_id)
     DO UPDATE SET
       daily_calories = COALESCE($2, nutrition_goals.daily_calories),
       protein_g = COALESCE($3, nutrition_goals.protein_g),
       carbs_g = COALESCE($4, nutrition_goals.carbs_g),
       fat_g = COALESCE($5, nutrition_goals.fat_g),
       water_ml = COALESCE($6, nutrition_goals.water_ml),
       fiber_g = COALESCE($7, nutrition_goals.fiber_g),
       updated_at = NOW()
     RETURNING *`,
    [userId, daily_calories, protein_g, carbs_g, fat_g, water_ml, fiber_g]
  );

  res.status(200).json(result.rows[0]);
}

// ─── MEAL STREAK ─────────────────────────────────────────────────────────────
export async function getMealStreak(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const result = await pool.query(
    `SELECT * FROM user_stats WHERE user_id = $1`,
    [userId]
  );

  if (result.rows.length === 0) {
    res.status(200).json({ current_streak: 0, longest_streak: 0, last_meal_date: null });
    return;
  }

  const stats = result.rows[0];
  res.status(200).json({
    current_streak: stats.current_streak,
    longest_streak: stats.longest_streak,
    last_meal_date: stats.last_meal_date,
  });
}

// ─── UPDATE STREAK (call after meal logged) ──────────────────────────────────
export async function updateStreak(userId: string): Promise<void> {
  const stats = await pool.query(
    `SELECT current_streak, longest_streak, last_meal_date FROM user_stats WHERE user_id = $1`,
    [userId]
  );

  const today = new Date().toISOString().split('T')[0];

  if (stats.rows.length === 0) {
    await pool.query(
      `INSERT INTO user_stats (user_id, current_streak, longest_streak, last_meal_date, total_meals_logged)
       VALUES ($1, 1, 1, $2, 1)
       ON CONFLICT (user_id) DO UPDATE SET
         current_streak = 1, longest_streak = GREATEST(user_stats.longest_streak, 1),
         last_meal_date = $2, total_meals_logged = user_stats.total_meals_logged + 1, updated_at = NOW()`,
      [userId, today]
    );
    return;
  }

  const { current_streak, longest_streak, last_meal_date } = stats.rows[0];
  const lastDate = last_meal_date?.toISOString?.()?.split('T')[0] || '';

  if (lastDate === today) {
    // Already logged today, just increment meal count
    await pool.query(
      `UPDATE user_stats SET total_meals_logged = total_meals_logged + 1, updated_at = NOW() WHERE user_id = $1`,
      [userId]
    );
  } else {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const newStreak = lastDate === yesterdayStr ? current_streak + 1 : 1;
    const newLongest = Math.max(longest_streak, newStreak);

    await pool.query(
      `UPDATE user_stats SET
         current_streak = $2, longest_streak = $3, last_meal_date = $4,
         total_meals_logged = total_meals_logged + 1, updated_at = NOW()
       WHERE user_id = $1`,
      [userId, newStreak, newLongest, today]
    );
  }
}
