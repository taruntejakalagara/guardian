import { Request, Response } from 'express';
import pool from '../db/pool';
import { AppError } from '../middleware/errorHandler';

// ═══════════════════════════════════════════════════════════════════════════
// FITNESS CONTROLLER
// Ported from health/backend/routers/fitness.py (252 lines) → TypeScript
// ═══════════════════════════════════════════════════════════════════════════

// ─── LOG BODY METRICS ────────────────────────────────────────────────────────
export async function logBodyMetrics(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { weight_kg, body_fat_pct, muscle_mass_kg, waist_cm, chest_cm, arm_cm, thigh_cm } = req.body;

  if (!weight_kg && !body_fat_pct && !muscle_mass_kg) {
    throw new AppError('At least one metric is required', 400);
  }

  const result = await pool.query(
    `INSERT INTO body_metrics (user_id, weight_kg, body_fat_pct, muscle_mass_kg, waist_cm, chest_cm, arm_cm, thigh_cm)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [userId, weight_kg, body_fat_pct, muscle_mass_kg, waist_cm, chest_cm, arm_cm, thigh_cm]
  );

  res.status(201).json(result.rows[0]);
}

// ─── GET BODY METRICS HISTORY ────────────────────────────────────────────────
export async function getBodyMetricsHistory(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const period = (req.query.period as string) || '30d';

  let days = 30;
  if (period === '7d') days = 7;
  else if (period === '90d') days = 90;
  else if (period === '365d') days = 365;

  const result = await pool.query(
    `SELECT * FROM body_metrics
     WHERE user_id = $1 AND measured_at >= NOW() - ($2 || ' days')::interval
     ORDER BY measured_at ASC`,
    [userId, days.toString()]
  );

  res.status(200).json({ metrics: result.rows, period, days });
}

// ─── GET PERSONAL RECORDS ────────────────────────────────────────────────────
export async function getPersonalRecords(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  // Get latest PR for each exercise + record type
  const result = await pool.query(
    `SELECT DISTINCT ON (exercise_id, record_type)
       record_id, exercise_id, exercise_name, record_type, value, previous_value, achieved_at
     FROM personal_records
     WHERE user_id = $1
     ORDER BY exercise_id, record_type, value DESC`,
    [userId]
  );

  // Group by exercise
  const grouped: Record<string, any> = {};
  for (const pr of result.rows) {
    if (!grouped[pr.exercise_name]) {
      grouped[pr.exercise_name] = { exercise_id: pr.exercise_id, exercise_name: pr.exercise_name, records: [] };
    }
    grouped[pr.exercise_name].records.push({
      type: pr.record_type,
      value: parseFloat(pr.value),
      previous: pr.previous_value ? parseFloat(pr.previous_value) : null,
      achieved_at: pr.achieved_at,
    });
  }

  res.status(200).json({ personal_records: Object.values(grouped) });
}

// ─── GET FITNESS STATS ───────────────────────────────────────────────────────
export async function getFitnessStats(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  // Total workouts
  const workoutsResult = await pool.query(
    'SELECT COUNT(*) as total, SUM(duration_min) as total_minutes, SUM(total_volume_kg) as total_volume, SUM(estimated_calories) as total_calories FROM workout_sessions WHERE user_id = $1 AND completed_at IS NOT NULL',
    [userId]
  );

  // This week
  const weekResult = await pool.query(
    `SELECT COUNT(*) as count, SUM(duration_min) as minutes, SUM(total_volume_kg) as volume
     FROM workout_sessions
     WHERE user_id = $1 AND completed_at IS NOT NULL
       AND started_at >= DATE_TRUNC('week', CURRENT_DATE)`,
    [userId]
  );

  // Muscle group distribution (last 30 days)
  const muscleResult = await pool.query(
    `SELECT ws.exercises
     FROM workout_sessions ws
     WHERE ws.user_id = $1 AND ws.completed_at IS NOT NULL
       AND ws.started_at >= NOW() - INTERVAL '30 days'`,
    [userId]
  );

  const muscleGroups: Record<string, number> = {};
  for (const row of muscleResult.rows) {
    const exercises = typeof row.exercises === 'string' ? JSON.parse(row.exercises) : row.exercises;
    for (const ex of exercises || []) {
      if (ex.completed && ex.muscle_group) {
        muscleGroups[ex.muscle_group] = (muscleGroups[ex.muscle_group] || 0) + 1;
      }
    }
  }

  // PR count
  const prCount = await pool.query(
    'SELECT COUNT(*) FROM personal_records WHERE user_id = $1',
    [userId]
  );

  // Latest body metrics
  const latestMetrics = await pool.query(
    'SELECT * FROM body_metrics WHERE user_id = $1 ORDER BY measured_at DESC LIMIT 1',
    [userId]
  );

  const totals = workoutsResult.rows[0];
  const week = weekResult.rows[0];

  res.status(200).json({
    all_time: {
      total_workouts: parseInt(totals.total),
      total_minutes: parseInt(totals.total_minutes) || 0,
      total_volume_kg: parseFloat(totals.total_volume) || 0,
      total_calories: parseInt(totals.total_calories) || 0,
    },
    this_week: {
      workouts: parseInt(week.count),
      minutes: parseInt(week.minutes) || 0,
      volume_kg: parseFloat(week.volume) || 0,
    },
    personal_records_count: parseInt(prCount.rows[0].count),
    muscle_distribution: muscleGroups,
    latest_body_metrics: latestMetrics.rows[0] || null,
  });
}

// ─── CREATE FITNESS GOAL ─────────────────────────────────────────────────────
export async function createGoal(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { goal_type, title, target_value, target_unit, current_value, deadline } = req.body;

  if (!goal_type || !title || target_value === undefined || !target_unit) {
    throw new AppError('goal_type, title, target_value, and target_unit are required', 400);
  }

  const result = await pool.query(
    `INSERT INTO fitness_goals (user_id, goal_type, title, target_value, target_unit, current_value, deadline)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [userId, goal_type, title, target_value, target_unit, current_value || 0, deadline]
  );

  res.status(201).json(result.rows[0]);
}

// ─── GET FITNESS GOALS ───────────────────────────────────────────────────────
export async function getGoals(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const status = req.query.status as string || 'active';

  const result = await pool.query(
    'SELECT * FROM fitness_goals WHERE user_id = $1 AND status = $2 ORDER BY created_at DESC',
    [userId, status]
  );

  res.status(200).json({ goals: result.rows });
}

// ─── UPDATE FITNESS GOAL ─────────────────────────────────────────────────────
export async function updateGoal(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { goalId } = req.params;
  const { current_value, status } = req.body;

  const updates: string[] = [];
  const params: any[] = [goalId, userId];
  let idx = 3;

  if (current_value !== undefined) {
    updates.push(`current_value = $${idx++}`);
    params.push(current_value);
  }
  if (status) {
    updates.push(`status = $${idx++}`);
    params.push(status);
  }

  if (updates.length === 0) throw new AppError('No fields to update', 400);

  updates.push('updated_at = NOW()');

  const result = await pool.query(
    `UPDATE fitness_goals SET ${updates.join(', ')} WHERE goal_id = $1 AND user_id = $2 RETURNING *`,
    params
  );

  if (result.rows.length === 0) throw new AppError('Goal not found', 404);
  res.status(200).json(result.rows[0]);
}

// ─── GET WEEKLY SUMMARY ──────────────────────────────────────────────────────
export async function getWeeklySummary(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  // Workouts this week
  const workouts = await pool.query(
    `SELECT session_id, template_id, started_at, duration_min, total_volume_kg,
            estimated_calories, rating, mood_after
     FROM workout_sessions
     WHERE user_id = $1 AND completed_at IS NOT NULL
       AND started_at >= DATE_TRUNC('week', CURRENT_DATE)
     ORDER BY started_at`,
    [userId]
  );

  // Body metrics this week
  const metrics = await pool.query(
    `SELECT * FROM body_metrics
     WHERE user_id = $1 AND measured_at >= DATE_TRUNC('week', CURRENT_DATE)
     ORDER BY measured_at`,
    [userId]
  );

  // PRs this week
  const prs = await pool.query(
    `SELECT * FROM personal_records
     WHERE user_id = $1 AND achieved_at >= DATE_TRUNC('week', CURRENT_DATE)
     ORDER BY achieved_at`,
    [userId]
  );

  // Active goals progress
  const goals = await pool.query(
    'SELECT * FROM fitness_goals WHERE user_id = $1 AND status = $2 ORDER BY created_at',
    [userId, 'active']
  );

  const totalMinutes = workouts.rows.reduce((sum, w) => sum + (w.duration_min || 0), 0);
  const totalVolume = workouts.rows.reduce((sum, w) => sum + parseFloat(w.total_volume_kg || 0), 0);
  const avgRating = workouts.rows.length > 0
    ? workouts.rows.filter(w => w.rating).reduce((sum, w) => sum + w.rating, 0) / workouts.rows.filter(w => w.rating).length
    : 0;

  res.status(200).json({
    week_start: getWeekStart(),
    workouts: {
      count: workouts.rows.length,
      total_minutes: totalMinutes,
      total_volume_kg: totalVolume,
      avg_rating: Math.round(avgRating * 10) / 10,
      sessions: workouts.rows,
    },
    body_metrics: metrics.rows,
    personal_records: prs.rows,
    active_goals: goals.rows,
  });
}

function getWeekStart(): string {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now.setDate(diff));
  return monday.toISOString().split('T')[0];
}
