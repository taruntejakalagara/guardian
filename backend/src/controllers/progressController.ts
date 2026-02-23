import { Request, Response } from 'express';
import pool from '../db/pool';

// ─── WEEKLY PROGRESS DASHBOARD ───────────────────────────────────────────────
export async function getWeeklyProgress(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;

  // Get start of current week (Monday)
  const now = new Date();
  const dayOfWeek = now.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() + mondayOffset);
  weekStart.setHours(0, 0, 0, 0);

  const daysSoFar = Math.min(Math.floor((now.getTime() - weekStart.getTime()) / (86400000)) + 1, 7);

  // Run all queries in parallel
  const [mealsRes, budgetRes, hydrationRes, streakRes, todayRes] = await Promise.all([
    // Meals this week from meal_logs
    pool.query(
      `SELECT 
        COUNT(*) FILTER (WHERE NOT skipped) as meals_logged,
        COUNT(*) FILTER (WHERE skipped) as meals_skipped,
        COALESCE(SUM(calories) FILTER (WHERE NOT skipped), 0) as total_calories,
        COALESCE(SUM(protein) FILTER (WHERE NOT skipped), 0) as total_protein,
        COALESCE(SUM(cost) FILTER (WHERE NOT skipped), 0) as total_spent,
        COUNT(DISTINCT logged_at::date) as days_logged
       FROM meal_logs
       WHERE user_id = $1 AND logged_at >= $2`,
      [userId, weekStart.toISOString()]
    ),

    // Budget status
    pool.query(
      `SELECT monthly_limit, 
        COALESCE((SELECT SUM(amount) FROM transactions WHERE user_id = $1 
          AND logged_at >= DATE_TRUNC('month', NOW())), 0) as month_spent
       FROM budgets WHERE user_id = $1
       ORDER BY created_at DESC LIMIT 1`,
      [userId]
    ),

    // Hydration this week
    pool.query(
      `SELECT COALESCE(AVG(daily_total), 0) as avg_ml
       FROM (
         SELECT SUM(amount_ml) as daily_total
         FROM hydration_logs
         WHERE user_id = $1 AND logged_at >= $2
         GROUP BY logged_at::date
       ) sub`,
      [userId, weekStart.toISOString()]
    ),

    // Current streak (consecutive days with at least 1 meal logged)
    pool.query(
      `WITH daily AS (
        SELECT DISTINCT logged_at::date as d
        FROM meal_logs
        WHERE user_id = $1 AND NOT skipped
        ORDER BY d DESC
       ),
       streak AS (
        SELECT d, d - (ROW_NUMBER() OVER (ORDER BY d DESC))::int AS grp
        FROM daily
       )
       SELECT COUNT(*) as streak
       FROM streak
       WHERE grp = (SELECT grp FROM streak LIMIT 1)`,
      [userId]
    ),

    // Today's quick view
    pool.query(
      `SELECT meal_type, dish_name, calories, skipped
       FROM meal_logs
       WHERE user_id = $1 AND logged_at::date = CURRENT_DATE
       ORDER BY logged_at`,
      [userId]
    ),
  ]);

  const meals = mealsRes.rows[0] || {};
  const budget = budgetRes.rows[0] || {};
  const hydration = hydrationRes.rows[0] || {};
  const streak = streakRes.rows[0] || {};
  const todayMeals = todayRes.rows;

  // Calculate daily averages
  const daysWithData = parseInt(meals.days_logged) || 1;
  const avgCaloriesPerDay = Math.round(parseInt(meals.total_calories || '0') / daysWithData);
  const avgProteinPerDay = Math.round(parseFloat(meals.total_protein || '0') / daysWithData);

  // Budget math
  const monthlyLimit = parseFloat(budget.monthly_limit || '400');
  const monthSpent = parseFloat(budget.month_spent || '0');
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayOfMonth = now.getDate();
  const dailyBudget = monthlyLimit / daysInMonth;
  const projectedSpend = (monthSpent / dayOfMonth) * daysInMonth;

  res.status(200).json({
    week: {
      start: weekStart.toISOString().split('T')[0],
      days_so_far: daysSoFar,
      meals_logged: parseInt(meals.meals_logged || '0'),
      meals_skipped: parseInt(meals.meals_skipped || '0'),
      meals_expected: daysSoFar * 3,
      total_calories: parseInt(meals.total_calories || '0'),
      total_protein: Math.round(parseFloat(meals.total_protein || '0')),
      total_spent: Math.round(parseFloat(meals.total_spent || '0') * 100) / 100,
      avg_calories_per_day: avgCaloriesPerDay,
      avg_protein_per_day: avgProteinPerDay,
    },
    budget: {
      monthly_limit: monthlyLimit,
      month_spent: monthSpent,
      remaining: Math.round((monthlyLimit - monthSpent) * 100) / 100,
      daily_budget: Math.round(dailyBudget * 100) / 100,
      projected_spend: Math.round(projectedSpend * 100) / 100,
      on_track: projectedSpend <= monthlyLimit,
    },
    hydration: {
      avg_ml: Math.round(parseFloat(hydration.avg_ml || '0')),
      goal_ml: 2000,
    },
    streak: {
      current: parseInt(streak.streak || '0'),
    },
    today: {
      meals: todayMeals,
      logged: todayMeals.filter((m: any) => !m.skipped).length,
      skipped: todayMeals.filter((m: any) => m.skipped).length,
    },
  });
}
