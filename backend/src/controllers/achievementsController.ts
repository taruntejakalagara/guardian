import { Request, Response } from 'express';
import pool from '../db/pool';

// ═══════════════════════════════════════════════════════════════════════════
// ACHIEVEMENTS CONTROLLER
// Ported from health/backend/server.py gamification section → TypeScript
// ═══════════════════════════════════════════════════════════════════════════

// ─── GET ALL ACHIEVEMENTS (with user unlock status) ──────────────────────────
export async function getAchievements(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const result = await pool.query(
    `SELECT a.*,
       ua.unlocked_at,
       CASE WHEN ua.user_id IS NOT NULL THEN TRUE ELSE FALSE END as unlocked
     FROM achievements a
     LEFT JOIN user_achievements ua ON a.achievement_id = ua.achievement_id AND ua.user_id = $1
     ORDER BY a.tier, a.points`,
    [userId]
  );

  const unlocked = result.rows.filter(a => a.unlocked).length;
  const total = result.rows.length;

  res.status(200).json({
    achievements: result.rows,
    summary: { unlocked, total, completion_pct: total > 0 ? Math.round((unlocked / total) * 100) : 0 },
  });
}

// ─── CHECK AND UNLOCK ACHIEVEMENTS ───────────────────────────────────────────
export async function checkAchievements(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const newlyUnlocked: any[] = [];

  // Get user stats
  const statsResult = await pool.query(
    `SELECT * FROM user_stats WHERE user_id = $1`,
    [userId]
  );

  let stats = statsResult.rows[0];
  if (!stats) {
    await pool.query('INSERT INTO user_stats (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [userId]);
    stats = { total_meals_logged: 0, total_workouts: 0, current_streak: 0, longest_streak: 0 };
  }

  // Gather fresh counts from source tables
  const mealsCount = await pool.query(
    `SELECT COUNT(*) FROM transactions WHERE user_id = $1`,
    [userId]
  );

  const workoutsCount = await pool.query(
    `SELECT COUNT(*) FROM workout_sessions WHERE user_id = $1 AND completed_at IS NOT NULL`,
    [userId]
  );

  const prCount = await pool.query(
    'SELECT COUNT(*) FROM personal_records WHERE user_id = $1',
    [userId]
  );

  const pantryCount = await pool.query(
    'SELECT COUNT(*) FROM pantry_items WHERE user_id = $1',
    [userId]
  );

  const morphCount = await pool.query(
    `SELECT COALESCE(SUM(recipe_morphs), 0) as total FROM subscription_usage WHERE user_id = $1`,
    [userId]
  );

  const youtubeCount = await pool.query(
    `SELECT COALESCE(SUM(youtube_imports), 0) as total FROM subscription_usage WHERE user_id = $1`,
    [userId]
  );

  const photoCount = await pool.query(
    `SELECT COALESCE(SUM(photo_scans), 0) as total FROM subscription_usage WHERE user_id = $1`,
    [userId]
  );

  // Build a map of requirement_type → current value
  const progressMap: Record<string, number> = {
    meals_logged: parseInt(mealsCount.rows[0].count),
    streak_days: stats.current_streak || 0,
    budget_months: 0, // TODO: calculate from budget data
    pantry_items: parseInt(pantryCount.rows[0].count),
    cuisine_variety: 0, // TODO: calculate from meal data
    recipes_morphed: parseInt(morphCount.rows[0].total),
    workouts_completed: parseInt(workoutsCount.rows[0].count),
    personal_records: parseInt(prCount.rows[0].count),
    hydration_streak: 0, // TODO: calculate
    youtube_imports: parseInt(youtubeCount.rows[0].total),
    photo_recognitions: parseInt(photoCount.rows[0].total),
  };

  // Get all locked achievements
  const lockedResult = await pool.query(
    `SELECT a.*
     FROM achievements a
     WHERE a.achievement_id NOT IN (
       SELECT achievement_id FROM user_achievements WHERE user_id = $1
     )`,
    [userId]
  );

  for (const achievement of lockedResult.rows) {
    const currentValue = progressMap[achievement.requirement_type] || 0;

    if (currentValue >= achievement.requirement_value) {
      // Unlock it!
      await pool.query(
        `INSERT INTO user_achievements (user_id, achievement_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [userId, achievement.achievement_id]
      );

      // Award points
      await pool.query(
        `UPDATE user_stats
         SET total_points = total_points + $2, achievements_unlocked = achievements_unlocked + 1, updated_at = NOW()
         WHERE user_id = $1`,
        [userId, achievement.points]
      );

      newlyUnlocked.push({
        name: achievement.name,
        description: achievement.description,
        icon: achievement.icon,
        points: achievement.points,
        tier: achievement.tier,
      });
    }
  }

  res.status(200).json({
    newly_unlocked: newlyUnlocked,
    count: newlyUnlocked.length,
  });
}

// ─── GET CHALLENGES ──────────────────────────────────────────────────────────
export async function getChallenges(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const result = await pool.query(
    `SELECT c.*,
       uc.current_progress,
       uc.completed,
       uc.completed_at
     FROM challenges c
     LEFT JOIN user_challenges uc ON c.challenge_id = uc.challenge_id AND uc.user_id = $1
     WHERE c.is_active = TRUE AND c.end_date >= NOW()
     ORDER BY c.end_date ASC`,
    [userId]
  );

  res.status(200).json({ challenges: result.rows });
}

// ─── GET USER STATS ──────────────────────────────────────────────────────────
export async function getUserStats(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const result = await pool.query(
    'SELECT * FROM user_stats WHERE user_id = $1',
    [userId]
  );

  if (result.rows.length === 0) {
    res.status(200).json({
      total_points: 0,
      achievements_unlocked: 0,
      challenges_completed: 0,
      total_meals_logged: 0,
      total_workouts: 0,
      current_streak: 0,
      longest_streak: 0,
    });
    return;
  }

  res.status(200).json(result.rows[0]);
}
