import { Request, Response } from 'express';
import pool from '../db/pool';
import { AppError } from '../middleware/errorHandler';

// ═══════════════════════════════════════════════════════════════════════════
// WORKOUT CONTROLLER
// Ported from health repo's routers/workouts.py (420 lines) → TypeScript
// Handles: exercises, templates, training plans, sessions, set tracking
// ═══════════════════════════════════════════════════════════════════════════

// ─── GET EXERCISES (filterable library) ──────────────────────────────────────
export async function getExercises(req: Request, res: Response): Promise<void> {
  const { muscle_group, equipment, difficulty, category, search } = req.query;

  let query = 'SELECT * FROM exercises WHERE 1=1';
  const params: any[] = [];
  let paramIdx = 1;

  if (muscle_group) {
    query += ` AND muscle_group = $${paramIdx++}`;
    params.push(muscle_group);
  }
  if (equipment) {
    query += ` AND equipment = $${paramIdx++}`;
    params.push(equipment);
  }
  if (difficulty) {
    query += ` AND difficulty = $${paramIdx++}`;
    params.push(difficulty);
  }
  if (category) {
    query += ` AND category = $${paramIdx++}`;
    params.push(category);
  }
  if (search) {
    query += ` AND (LOWER(name) LIKE $${paramIdx++} OR $${paramIdx++} = ANY(tags))`;
    const searchLower = `%${(search as string).toLowerCase()}%`;
    params.push(searchLower, (search as string).toLowerCase());
  }

  query += ' ORDER BY muscle_group, name';

  const result = await pool.query(query, params);
  res.status(200).json({ exercises: result.rows, count: result.rows.length });
}

// ─── GET SINGLE EXERCISE ─────────────────────────────────────────────────────
export async function getExercise(req: Request, res: Response): Promise<void> {
  const { exerciseId } = req.params;
  const result = await pool.query('SELECT * FROM exercises WHERE exercise_id = $1', [exerciseId]);

  if (result.rows.length === 0) throw new AppError('Exercise not found', 404);
  res.status(200).json(result.rows[0]);
}

// ─── GET WORKOUT TEMPLATES ───────────────────────────────────────────────────
export async function getTemplates(req: Request, res: Response): Promise<void> {
  const templates = await pool.query(
    'SELECT * FROM workout_templates ORDER BY sort_order, name'
  );

  // Attach exercises for each template
  const enriched = await Promise.all(
    templates.rows.map(async (tmpl) => {
      const exercises = await pool.query(
        `SELECT te.*, e.name as exercise_name, e.muscle_group, e.equipment, e.calories_per_min
         FROM template_exercises te
         JOIN exercises e ON te.exercise_id = e.exercise_id
         WHERE te.template_id = $1
         ORDER BY te.sort_order`,
        [tmpl.template_id]
      );
      return { ...tmpl, exercises: exercises.rows };
    })
  );

  res.status(200).json({ templates: enriched });
}

// ─── GET SINGLE TEMPLATE ─────────────────────────────────────────────────────
export async function getTemplate(req: Request, res: Response): Promise<void> {
  const { templateId } = req.params;

  const tmpl = await pool.query('SELECT * FROM workout_templates WHERE template_id = $1', [templateId]);
  if (tmpl.rows.length === 0) throw new AppError('Template not found', 404);

  const exercises = await pool.query(
    `SELECT te.*, e.name as exercise_name, e.muscle_group, e.equipment,
            e.instructions, e.common_mistakes, e.calories_per_min
     FROM template_exercises te
     JOIN exercises e ON te.exercise_id = e.exercise_id
     WHERE te.template_id = $1
     ORDER BY te.sort_order`,
    [templateId]
  );

  res.status(200).json({ ...tmpl.rows[0], exercises: exercises.rows });
}

// ─── CREATE TRAINING PLAN ────────────────────────────────────────────────────
export async function createPlan(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { name, plan_type, days_per_week, schedule } = req.body;

  if (!name || !plan_type || !days_per_week || !schedule) {
    throw new AppError('name, plan_type, days_per_week, and schedule are required', 400);
  }

  // Deactivate other plans
  await pool.query(
    'UPDATE training_plans SET is_active = FALSE, updated_at = NOW() WHERE user_id = $1',
    [userId]
  );

  const result = await pool.query(
    `INSERT INTO training_plans (user_id, name, plan_type, days_per_week, schedule)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [userId, name, plan_type, days_per_week, JSON.stringify(schedule)]
  );

  res.status(201).json(result.rows[0]);
}

// ─── GET ACTIVE PLAN ─────────────────────────────────────────────────────────
export async function getActivePlan(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const result = await pool.query(
    'SELECT * FROM training_plans WHERE user_id = $1 AND is_active = TRUE LIMIT 1',
    [userId]
  );

  if (result.rows.length === 0) {
    res.status(200).json({ plan: null });
    return;
  }

  const plan = result.rows[0];

  // Enrich schedule with template details
  const schedule = (typeof plan.schedule === 'string' ? JSON.parse(plan.schedule) : plan.schedule) || [];
  const enrichedSchedule = await Promise.all(
    schedule.map(async (day: any) => {
      if (day.template_id && !day.is_rest_day) {
        const tmpl = await pool.query(
          'SELECT name, workout_type, estimated_duration_min, icon, color FROM workout_templates WHERE template_id = $1',
          [day.template_id]
        );
        return { ...day, template: tmpl.rows[0] || null };
      }
      return day;
    })
  );

  res.status(200).json({ plan: { ...plan, schedule: enrichedSchedule } });
}

// ─── GET TODAY'S WORKOUT ─────────────────────────────────────────────────────
export async function getTodaysWorkout(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const dayOfWeek = new Date().getDay(); // 0=Sun, 1=Mon...
  // Convert to 0=Mon format
  const adjustedDay = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

  const planResult = await pool.query(
    'SELECT * FROM training_plans WHERE user_id = $1 AND is_active = TRUE LIMIT 1',
    [userId]
  );

  if (planResult.rows.length === 0) {
    res.status(200).json({ today: null, message: 'No active training plan' });
    return;
  }

  const plan = planResult.rows[0];
  const schedule = (typeof plan.schedule === 'string' ? JSON.parse(plan.schedule) : plan.schedule) || [];

  const todaySchedule = schedule.find((d: any) => d.day_of_week === adjustedDay);

  if (!todaySchedule || todaySchedule.is_rest_day) {
    res.status(200).json({ today: null, is_rest_day: true, message: 'Rest day! 🧘' });
    return;
  }

  // Get template with exercises
  const tmpl = await pool.query('SELECT * FROM workout_templates WHERE template_id = $1', [todaySchedule.template_id]);
  if (tmpl.rows.length === 0) {
    res.status(200).json({ today: null, message: 'Template not found' });
    return;
  }

  const exercises = await pool.query(
    `SELECT te.*, e.name as exercise_name, e.muscle_group, e.equipment,
            e.instructions, e.calories_per_min
     FROM template_exercises te
     JOIN exercises e ON te.exercise_id = e.exercise_id
     WHERE te.template_id = $1
     ORDER BY te.sort_order`,
    [todaySchedule.template_id]
  );

  // Check if there's an active session today
  const activeSession = await pool.query(
    `SELECT * FROM workout_sessions
     WHERE user_id = $1 AND completed_at IS NULL
       AND started_at::date = CURRENT_DATE
     ORDER BY started_at DESC LIMIT 1`,
    [userId]
  );

  res.status(200).json({
    today: {
      ...tmpl.rows[0],
      exercises: exercises.rows,
      plan_name: plan.name,
    },
    active_session: activeSession.rows[0] || null,
    day_of_week: adjustedDay,
  });
}

// ─── START WORKOUT SESSION ───────────────────────────────────────────────────
export async function startSession(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { template_id, mood_before } = req.body;

  if (!template_id) throw new AppError('template_id is required', 400);

  // Get template exercises to initialize session
  const exercises = await pool.query(
    `SELECT te.exercise_id, e.name as exercise_name, e.muscle_group, te.sort_order,
            te.default_sets, te.default_reps, te.default_weight_kg, te.rest_seconds
     FROM template_exercises te
     JOIN exercises e ON te.exercise_id = e.exercise_id
     WHERE te.template_id = $1
     ORDER BY te.sort_order`,
    [template_id]
  );

  const sessionExercises = exercises.rows.map((ex) => ({
    exercise_id: ex.exercise_id,
    exercise_name: ex.exercise_name,
    muscle_group: ex.muscle_group,
    sort_order: ex.sort_order,
    completed: false,
    sets: Array.from({ length: ex.default_sets }, (_, i) => ({
      set_number: i + 1,
      set_type: 'working',
      weight_kg: ex.default_weight_kg,
      reps: parseInt(ex.default_reps) || 0,
      rpe: null,
      is_pr: false,
      completed: false,
    })),
  }));

  // Get active plan ID if exists
  const planResult = await pool.query(
    'SELECT plan_id FROM training_plans WHERE user_id = $1 AND is_active = TRUE LIMIT 1',
    [userId]
  );

  const result = await pool.query(
    `INSERT INTO workout_sessions (user_id, template_id, plan_id, mood_before, exercises)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [userId, template_id, planResult.rows[0]?.plan_id || null, mood_before, JSON.stringify(sessionExercises)]
  );

  res.status(201).json(result.rows[0]);
}

// ─── UPDATE EXERCISE SETS ────────────────────────────────────────────────────
export async function updateSets(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { sessionId, exerciseIdx } = req.params;
  const { sets } = req.body;

  if (!sets || !Array.isArray(sets)) throw new AppError('sets array is required', 400);

  const session = await pool.query(
    'SELECT * FROM workout_sessions WHERE session_id = $1 AND user_id = $2 AND completed_at IS NULL',
    [sessionId, userId]
  );

  if (session.rows.length === 0) throw new AppError('Active session not found', 404);

  const exercises = typeof session.rows[0].exercises === 'string'
    ? JSON.parse(session.rows[0].exercises)
    : session.rows[0].exercises;

  const idx = parseInt(exerciseIdx);
  if (idx < 0 || idx >= exercises.length) throw new AppError('Invalid exercise index', 400);

  exercises[idx].sets = sets;

  await pool.query(
    'UPDATE workout_sessions SET exercises = $1 WHERE session_id = $2',
    [JSON.stringify(exercises), sessionId]
  );

  res.status(200).json({ message: 'Sets updated', exercises: exercises[idx] });
}

// ─── COMPLETE EXERCISE ───────────────────────────────────────────────────────
export async function completeExercise(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { sessionId, exerciseIdx } = req.params;

  const session = await pool.query(
    'SELECT * FROM workout_sessions WHERE session_id = $1 AND user_id = $2 AND completed_at IS NULL',
    [sessionId, userId]
  );

  if (session.rows.length === 0) throw new AppError('Active session not found', 404);

  const exercises = typeof session.rows[0].exercises === 'string'
    ? JSON.parse(session.rows[0].exercises)
    : session.rows[0].exercises;

  const idx = parseInt(exerciseIdx);
  if (idx < 0 || idx >= exercises.length) throw new AppError('Invalid exercise index', 400);

  exercises[idx].completed = true;

  await pool.query(
    'UPDATE workout_sessions SET exercises = $1 WHERE session_id = $2',
    [JSON.stringify(exercises), sessionId]
  );

  res.status(200).json({ message: 'Exercise completed' });
}

// ─── COMPLETE SESSION ────────────────────────────────────────────────────────
export async function completeSession(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { sessionId } = req.params;
  const { mood_after, rating, notes } = req.body;

  const session = await pool.query(
    'SELECT * FROM workout_sessions WHERE session_id = $1 AND user_id = $2 AND completed_at IS NULL',
    [sessionId, userId]
  );

  if (session.rows.length === 0) throw new AppError('Active session not found', 404);

  const sessionData = session.rows[0];
  const exercises = typeof sessionData.exercises === 'string'
    ? JSON.parse(sessionData.exercises)
    : sessionData.exercises;

  // Calculate totals
  let totalVolume = 0;
  let totalCalories = 0;
  const durationMin = Math.round(
    (Date.now() - new Date(sessionData.started_at).getTime()) / 60000
  );

  for (const ex of exercises) {
    for (const set of ex.sets || []) {
      if (set.completed) {
        totalVolume += (set.weight_kg || 0) * (set.reps || 0);
      }
    }
    // Rough calorie estimate
    const completedSets = (ex.sets || []).filter((s: any) => s.completed).length;
    totalCalories += completedSets * 2 * durationMin / exercises.length;
  }

  const result = await pool.query(
    `UPDATE workout_sessions
     SET completed_at = NOW(), duration_min = $1, total_volume_kg = $2,
         estimated_calories = $3, mood_after = $4, rating = $5, notes = $6
     WHERE session_id = $7
     RETURNING *`,
    [durationMin, totalVolume, Math.round(totalCalories), mood_after, rating, notes, sessionId]
  );

  // Check for personal records
  const prs = await checkPersonalRecords(userId, exercises, sessionId);

  // Update user stats
  await pool.query(
    `INSERT INTO user_stats (user_id, total_workouts)
     VALUES ($1, 1)
     ON CONFLICT (user_id)
     DO UPDATE SET total_workouts = user_stats.total_workouts + 1, updated_at = NOW()`,
    [userId]
  );

  res.status(200).json({
    session: result.rows[0],
    personal_records: prs,
    summary: {
      duration_min: durationMin,
      total_volume_kg: totalVolume,
      estimated_calories: Math.round(totalCalories),
      exercises_completed: exercises.filter((e: any) => e.completed).length,
      total_exercises: exercises.length,
    },
  });
}

// ─── CHECK PERSONAL RECORDS ──────────────────────────────────────────────────
async function checkPersonalRecords(userId: string, exercises: any[], sessionId: string): Promise<any[]> {
  const newPRs: any[] = [];

  for (const ex of exercises) {
    if (!ex.completed || !ex.sets) continue;

    // Max weight PR
    const maxWeight = Math.max(...ex.sets.filter((s: any) => s.completed).map((s: any) => s.weight_kg || 0));
    if (maxWeight > 0) {
      const existing = await pool.query(
        `SELECT value FROM personal_records
         WHERE user_id = $1 AND exercise_id = $2 AND record_type = 'max_weight'
         ORDER BY value DESC LIMIT 1`,
        [userId, ex.exercise_id]
      );

      const prevValue = existing.rows[0]?.value || 0;
      if (maxWeight > prevValue) {
        await pool.query(
          `INSERT INTO personal_records (user_id, exercise_id, exercise_name, record_type, value, previous_value, session_id)
           VALUES ($1, $2, $3, 'max_weight', $4, $5, $6)`,
          [userId, ex.exercise_id, ex.exercise_name, maxWeight, prevValue, sessionId]
        );
        newPRs.push({ exercise: ex.exercise_name, type: 'max_weight', value: maxWeight, previous: prevValue });
      }
    }

    // Max reps in single set
    const maxReps = Math.max(...ex.sets.filter((s: any) => s.completed).map((s: any) => s.reps || 0));
    if (maxReps > 0) {
      const existing = await pool.query(
        `SELECT value FROM personal_records
         WHERE user_id = $1 AND exercise_id = $2 AND record_type = 'max_reps'
         ORDER BY value DESC LIMIT 1`,
        [userId, ex.exercise_id]
      );

      const prevValue = existing.rows[0]?.value || 0;
      if (maxReps > prevValue) {
        await pool.query(
          `INSERT INTO personal_records (user_id, exercise_id, exercise_name, record_type, value, previous_value, session_id)
           VALUES ($1, $2, $3, 'max_reps', $4, $5, $6)`,
          [userId, ex.exercise_id, ex.exercise_name, maxReps, prevValue, sessionId]
        );
        newPRs.push({ exercise: ex.exercise_name, type: 'max_reps', value: maxReps, previous: prevValue });
      }
    }
  }

  return newPRs;
}

// ─── GET SESSION HISTORY ─────────────────────────────────────────────────────
export async function getSessionHistory(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
  const offset = parseInt(req.query.offset as string) || 0;

  const result = await pool.query(
    `SELECT ws.*, wt.name as template_name, wt.workout_type, wt.icon, wt.color
     FROM workout_sessions ws
     LEFT JOIN workout_templates wt ON ws.template_id = wt.template_id
     WHERE ws.user_id = $1 AND ws.completed_at IS NOT NULL
     ORDER BY ws.started_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );

  const countResult = await pool.query(
    'SELECT COUNT(*) FROM workout_sessions WHERE user_id = $1 AND completed_at IS NOT NULL',
    [userId]
  );

  res.status(200).json({
    sessions: result.rows,
    total: parseInt(countResult.rows[0].count),
    limit,
    offset,
  });
}
