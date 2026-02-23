import { Request, Response } from 'express';
import pool from '../db/pool';
import { AppError } from '../middleware/errorHandler';

// ═══════════════════════════════════════════════════════════════════════════
// NOTIFICATION CONTROLLER
// User-facing endpoints: list, mark read, preferences
// ═══════════════════════════════════════════════════════════════════════════

// ─── GET NOTIFICATIONS ───────────────────────────────────────────────────────
export async function getNotifications(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
  const unreadOnly = req.query.unread === 'true';

  let query = `SELECT * FROM notifications WHERE user_id = $1`;
  const params: any[] = [userId];

  if (unreadOnly) {
    query += ` AND is_read = FALSE`;
  }

  query += ` ORDER BY sent_at DESC LIMIT $${params.length + 1}`;
  params.push(limit);

  const result = await pool.query(query, params);

  // Unread count
  const unreadResult = await pool.query(
    'SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND is_read = FALSE',
    [userId]
  );

  res.status(200).json({
    notifications: result.rows,
    unread_count: parseInt(unreadResult.rows[0].count),
  });
}

// ─── MARK NOTIFICATION READ ──────────────────────────────────────────────────
export async function markRead(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { notificationId } = req.params;

  if (notificationId === 'all') {
    await pool.query(
      'UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE',
      [userId]
    );
    res.status(200).json({ message: 'All notifications marked as read' });
    return;
  }

  const result = await pool.query(
    'UPDATE notifications SET is_read = TRUE WHERE notification_id = $1 AND user_id = $2 RETURNING *',
    [notificationId, userId]
  );

  if (result.rows.length === 0) throw new AppError('Notification not found', 404);
  res.status(200).json(result.rows[0]);
}

// ─── GET NOTIFICATION PREFERENCES ────────────────────────────────────────────
export async function getPreferences(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const result = await pool.query(
    'SELECT * FROM notification_preferences WHERE user_id = $1',
    [userId]
  );

  if (result.rows.length === 0) {
    // Return defaults
    res.status(200).json({
      meal_reminders: true,
      budget_alerts: true,
      pantry_expiry: true,
      workout_reminders: true,
      health_nudges: true,
      streak_alerts: true,
      achievement_alerts: true,
      hydration_reminders: true,
      quiet_hours_start: '22:00',
      quiet_hours_end: '07:00',
    });
    return;
  }

  res.status(200).json(result.rows[0]);
}

// ─── UPDATE NOTIFICATION PREFERENCES ─────────────────────────────────────────
export async function updatePreferences(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const {
    meal_reminders, budget_alerts, pantry_expiry, workout_reminders,
    health_nudges, streak_alerts, achievement_alerts, hydration_reminders,
    quiet_hours_start, quiet_hours_end, push_token,
  } = req.body;

  const result = await pool.query(
    `INSERT INTO notification_preferences (
       user_id, meal_reminders, budget_alerts, pantry_expiry, workout_reminders,
       health_nudges, streak_alerts, achievement_alerts, hydration_reminders,
       quiet_hours_start, quiet_hours_end, push_token
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     ON CONFLICT (user_id) DO UPDATE SET
       meal_reminders = COALESCE($2, notification_preferences.meal_reminders),
       budget_alerts = COALESCE($3, notification_preferences.budget_alerts),
       pantry_expiry = COALESCE($4, notification_preferences.pantry_expiry),
       workout_reminders = COALESCE($5, notification_preferences.workout_reminders),
       health_nudges = COALESCE($6, notification_preferences.health_nudges),
       streak_alerts = COALESCE($7, notification_preferences.streak_alerts),
       achievement_alerts = COALESCE($8, notification_preferences.achievement_alerts),
       hydration_reminders = COALESCE($9, notification_preferences.hydration_reminders),
       quiet_hours_start = COALESCE($10, notification_preferences.quiet_hours_start),
       quiet_hours_end = COALESCE($11, notification_preferences.quiet_hours_end),
       push_token = COALESCE($12, notification_preferences.push_token),
       updated_at = NOW()
     RETURNING *`,
    [userId, meal_reminders, budget_alerts, pantry_expiry, workout_reminders,
     health_nudges, streak_alerts, achievement_alerts, hydration_reminders,
     quiet_hours_start, quiet_hours_end, push_token]
  );

  res.status(200).json(result.rows[0]);
}

// ─── REGISTER PUSH TOKEN ────────────────────────────────────────────────────
export async function registerPushToken(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { push_token } = req.body;

  if (!push_token) throw new AppError('push_token is required', 400);

  await pool.query(
    `INSERT INTO notification_preferences (user_id, push_token)
     VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE SET push_token = $2, updated_at = NOW()`,
    [userId, push_token]
  );

  res.status(200).json({ message: 'Push token registered' });
}
