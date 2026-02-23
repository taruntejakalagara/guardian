import Redis from 'ioredis';
import pool from '../db/pool';

// ═══════════════════════════════════════════════════════════════════════════
// NOTIFICATION SERVICE
// Uses Redis-backed job scheduling (lightweight, no BullMQ dep needed)
// Scans every 30 minutes for trigger conditions, creates notifications
// ═══════════════════════════════════════════════════════════════════════════

const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  retryStrategy: (times) => Math.min(times * 50, 2000),
});

redis.on('error', (err) => console.error('[NotificationService Redis]:', err));

// ─── TRIGGER TYPES ───────────────────────────────────────────────────────────
export type NotificationTrigger =
  | 'missed_meal'
  | 'budget_alert'
  | 'pantry_expiring'
  | 'workout_reminder'
  | 'low_recovery'
  | 'streak_risk'
  | 'achievement_close'
  | 'hydration_reminder';

interface NotificationPayload {
  userId: string;
  title: string;
  body: string;
  type: NotificationTrigger;
  data?: Record<string, any>;
}

// ─── COOLDOWN CHECK (prevent spam) ───────────────────────────────────────────
const COOLDOWNS: Record<NotificationTrigger, number> = {
  missed_meal: 3 * 60 * 60,       // 3 hours
  budget_alert: 24 * 60 * 60,     // 24 hours
  pantry_expiring: 24 * 60 * 60,  // 24 hours
  workout_reminder: 12 * 60 * 60, // 12 hours
  low_recovery: 12 * 60 * 60,     // 12 hours
  streak_risk: 6 * 60 * 60,       // 6 hours
  achievement_close: 24 * 60 * 60, // 24 hours
  hydration_reminder: 3 * 60 * 60, // 3 hours
};

async function canSendNotification(userId: string, type: NotificationTrigger): Promise<boolean> {
  const key = `notif_cooldown:${userId}:${type}`;
  const exists = await redis.get(key);
  return !exists;
}

async function setCooldown(userId: string, type: NotificationTrigger): Promise<void> {
  const key = `notif_cooldown:${userId}:${type}`;
  await redis.setex(key, COOLDOWNS[type], '1');
}

// ─── CHECK QUIET HOURS ───────────────────────────────────────────────────────
async function isInQuietHours(userId: string): Promise<boolean> {
  const prefs = await pool.query(
    'SELECT quiet_hours_start, quiet_hours_end FROM notification_preferences WHERE user_id = $1',
    [userId]
  );

  if (prefs.rows.length === 0) return false;

  const { quiet_hours_start, quiet_hours_end } = prefs.rows[0];
  if (!quiet_hours_start || !quiet_hours_end) return false;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const [startH, startM] = quiet_hours_start.split(':').map(Number);
  const [endH, endM] = quiet_hours_end.split(':').map(Number);
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  if (startMinutes <= endMinutes) {
    return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
  } else {
    // Crosses midnight (e.g., 22:00 → 07:00)
    return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
  }
}

// ─── CHECK PREFERENCE ENABLED ────────────────────────────────────────────────
const PREF_MAP: Record<NotificationTrigger, string> = {
  missed_meal: 'meal_reminders',
  budget_alert: 'budget_alerts',
  pantry_expiring: 'pantry_expiry',
  workout_reminder: 'workout_reminders',
  low_recovery: 'health_nudges',
  streak_risk: 'streak_alerts',
  achievement_close: 'achievement_alerts',
  hydration_reminder: 'hydration_reminders',
};

async function isNotificationEnabled(userId: string, type: NotificationTrigger): Promise<boolean> {
  const column = PREF_MAP[type];
  const result = await pool.query(
    `SELECT ${column} as enabled FROM notification_preferences WHERE user_id = $1`,
    [userId]
  );
  return result.rows.length === 0 || result.rows[0].enabled !== false;
}

// ─── CREATE NOTIFICATION ─────────────────────────────────────────────────────
async function createNotification(payload: NotificationPayload): Promise<boolean> {
  const { userId, title, body, type, data } = payload;

  // Check preference
  if (!(await isNotificationEnabled(userId, type))) return false;

  // Check quiet hours
  if (await isInQuietHours(userId)) return false;

  // Check cooldown
  if (!(await canSendNotification(userId, type))) return false;

  // Store in DB
  await pool.query(
    `INSERT INTO notifications (user_id, title, body, notification_type, data)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, title, body, type, JSON.stringify(data || {})]
  );

  // Set cooldown
  await setCooldown(userId, type);

  // TODO: Send push notification via expo-server-sdk
  // const pushToken = await getPushToken(userId);
  // if (pushToken) { await sendPushNotification(pushToken, title, body); }

  console.log(`[Notification] ${type} → ${userId}: ${title}`);
  return true;
}

// ═══════════════════════════════════════════════════════════════════════════
// 8 TRIGGER SCANNERS
// Each function scans all active users for a specific condition
// ═══════════════════════════════════════════════════════════════════════════

// 1. MISSED MEAL — No meal logged by 1pm
async function scanMissedMeals(): Promise<number> {
  const hour = new Date().getHours();
  
  // Determine which meal to check based on time
  let mealType = '';
  let message = '';
  if (hour >= 10 && hour <= 11) {
    mealType = 'breakfast';
    message = "Good morning! You haven't had breakfast yet. Even a quick banana or yogurt helps your brain focus 💛";
  } else if (hour >= 14 && hour <= 15) {
    mealType = 'lunch';
    message = "Hey, lunch time passed! Your body needs fuel. Want me to suggest something quick?";
  } else if (hour >= 20 && hour <= 21) {
    mealType = 'dinner';
    message = "Don't skip dinner! Even something simple is better than nothing. Let me help you find something 🍽️";
  } else {
    return 0; // Not a meal check window
  }

  // Check meal_logs first, fall back to transactions
  const users = await pool.query(
    `SELECT u.user_id, u.name FROM users u
     JOIN subscriptions s ON u.user_id = s.user_id
     WHERE s.status IN ('trialing', 'active')
     AND u.user_id NOT IN (
       SELECT DISTINCT user_id FROM meal_logs
       WHERE logged_at::date = CURRENT_DATE
       AND meal_type = $1 AND NOT skipped
     )
     AND u.user_id NOT IN (
       SELECT DISTINCT user_id FROM transactions
       WHERE logged_at::date = CURRENT_DATE
     )`,
    [mealType]
  );

  let count = 0;
  for (const user of users.rows) {
    const sent = await createNotification({
      userId: user.user_id,
      title: `Haven't had ${mealType} yet?`,
      body: `${user.name ? user.name + ', ' : ''}${message}`,
      type: 'missed_meal',
      data: { meal_type: mealType },
    });
    if (sent) count++;
  }
  return count;
}

// 2. BUDGET ALERT — Spending exceeds 80% of monthly budget
async function scanBudgetAlerts(): Promise<number> {
  const users = await pool.query(
    `SELECT u.user_id, u.name, b.monthly_budget, b.total_spent
     FROM users u
     JOIN subscriptions s ON u.user_id = s.user_id
     JOIN (
       SELECT user_id, monthly_budget,
         (SELECT COALESCE(SUM(amount), 0) FROM transactions
          WHERE user_id = t.user_id AND logged_at >= DATE_TRUNC('month', CURRENT_DATE)
         ) as total_spent
       FROM (SELECT DISTINCT user_id, 400 as monthly_budget FROM users) t
     ) b ON u.user_id = b.user_id
     WHERE s.status IN ('trialing', 'active')
     AND b.total_spent > b.monthly_budget * 0.8`
  );

  let count = 0;
  for (const user of users.rows) {
    const pct = Math.round((user.total_spent / user.monthly_budget) * 100);
    const sent = await createNotification({
      userId: user.user_id,
      title: `Budget Alert: ${pct}% spent 💰`,
      body: `You've used ${pct}% of your monthly food budget. Let's find some wallet-friendly meals!`,
      type: 'budget_alert',
      data: { pct, spent: user.total_spent, budget: user.monthly_budget },
    });
    if (sent) count++;
  }
  return count;
}

// 3. PANTRY EXPIRING — Items expiring within 24 hours
async function scanPantryExpiring(): Promise<number> {
  const items = await pool.query(
    `SELECT pi.user_id, u.name, COUNT(*) as expiring_count
     FROM pantry_items pi
     JOIN users u ON pi.user_id = u.user_id
     JOIN subscriptions s ON u.user_id = s.user_id
     WHERE s.status IN ('trialing', 'active')
     AND pi.expiration_date BETWEEN NOW() AND NOW() + INTERVAL '24 hours'
     GROUP BY pi.user_id, u.name`
  );

  let count = 0;
  for (const row of items.rows) {
    const sent = await createNotification({
      userId: row.user_id,
      title: `${row.expiring_count} item(s) expiring soon! 🥫`,
      body: `Use them before they go to waste. I can suggest recipes using these ingredients.`,
      type: 'pantry_expiring',
      data: { expiring_count: row.expiring_count },
    });
    if (sent) count++;
  }
  return count;
}

// 4. WORKOUT REMINDER — Scheduled workout in 1 hour
async function scanWorkoutReminders(): Promise<number> {
  // Check users with active training plans for today
  const dayOfWeek = new Date().getDay();
  const adjustedDay = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

  const plans = await pool.query(
    `SELECT tp.user_id, u.name, tp.schedule
     FROM training_plans tp
     JOIN users u ON tp.user_id = u.user_id
     JOIN subscriptions s ON u.user_id = s.user_id
     WHERE tp.is_active = TRUE AND s.status IN ('trialing', 'active')`
  );

  let count = 0;
  for (const plan of plans.rows) {
    const schedule = typeof plan.schedule === 'string' ? JSON.parse(plan.schedule) : plan.schedule;
    const todayEntry = (schedule || []).find((d: any) => d.day_of_week === adjustedDay);

    if (todayEntry && !todayEntry.is_rest_day) {
      // Check if they already worked out today
      const done = await pool.query(
        `SELECT 1 FROM workout_sessions
         WHERE user_id = $1 AND completed_at IS NOT NULL AND started_at::date = CURRENT_DATE`,
        [plan.user_id]
      );

      if (done.rows.length === 0) {
        const sent = await createNotification({
          userId: plan.user_id,
          title: "Workout day! 💪",
          body: `${plan.name || 'Hey'}, you have a workout scheduled today. Let's crush it!`,
          type: 'workout_reminder',
        });
        if (sent) count++;
      }
    }
  }
  return count;
}

// 5. LOW RECOVERY — Morning recovery score is low
async function scanLowRecovery(): Promise<number> {
  const hour = new Date().getHours();
  if (hour < 7 || hour > 10) return 0; // Only morning scan

  const users = await pool.query(
    `SELECT b.user_id, u.name, b.recovery_score
     FROM biometrics b
     JOIN users u ON b.user_id = u.user_id
     JOIN subscriptions s ON u.user_id = s.user_id
     WHERE s.status IN ('trialing', 'active')
     AND b.recorded_at::date = CURRENT_DATE
     AND b.recovery_score < 30
     AND b.recovery_score IS NOT NULL`
  );

  let count = 0;
  for (const user of users.rows) {
    const sent = await createNotification({
      userId: user.user_id,
      title: "Low recovery today 😴",
      body: `Recovery score: ${user.recovery_score}%. Consider lighter activity and extra nutrition today.`,
      type: 'low_recovery',
      data: { recovery_score: user.recovery_score },
    });
    if (sent) count++;
  }
  return count;
}

// 6. STREAK RISK — Evening check if no meal logged (streak could break)
async function scanStreakRisk(): Promise<number> {
  const hour = new Date().getHours();
  if (hour < 18 || hour > 22) return 0; // Only 6pm-10pm

  const users = await pool.query(
    `SELECT us.user_id, u.name, us.current_streak
     FROM user_stats us
     JOIN users u ON us.user_id = u.user_id
     JOIN subscriptions s ON u.user_id = s.user_id
     WHERE s.status IN ('trialing', 'active')
     AND us.current_streak >= 3
     AND us.user_id NOT IN (
       SELECT DISTINCT user_id FROM transactions
       WHERE logged_at::date = CURRENT_DATE
     )`
  );

  let count = 0;
  for (const user of users.rows) {
    const sent = await createNotification({
      userId: user.user_id,
      title: `${user.current_streak}-day streak at risk! 🔥`,
      body: `Don't break your streak! Log a meal before midnight to keep it going.`,
      type: 'streak_risk',
      data: { current_streak: user.current_streak },
    });
    if (sent) count++;
  }
  return count;
}

// 7. ACHIEVEMENT CLOSE — Near unlocking an achievement
async function scanAchievementClose(): Promise<number> {
  // Simplified: check if any user is at 80%+ of any locked achievement
  const users = await pool.query(
    `SELECT DISTINCT us.user_id, u.name
     FROM user_stats us
     JOIN users u ON us.user_id = u.user_id
     JOIN subscriptions s ON u.user_id = s.user_id
     WHERE s.status IN ('trialing', 'active')`
  );

  let count = 0;
  for (const user of users.rows) {
    // Quick check: meals logged close to a threshold
    const stats = await pool.query(
      'SELECT total_meals_logged, total_workouts FROM user_stats WHERE user_id = $1',
      [user.user_id]
    );
    if (stats.rows.length === 0) continue;

    const { total_meals_logged, total_workouts } = stats.rows[0];
    const thresholds = [
      { val: total_meals_logged, targets: [50, 100], label: 'meals' },
      { val: total_workouts, targets: [10, 50], label: 'workouts' },
    ];

    for (const t of thresholds) {
      for (const target of t.targets) {
        if (t.val >= target * 0.8 && t.val < target) {
          const remaining = target - t.val;
          const sent = await createNotification({
            userId: user.user_id,
            title: `Almost there! 🏆`,
            body: `Only ${remaining} more ${t.label} to unlock a new achievement!`,
            type: 'achievement_close',
            data: { label: t.label, remaining, target },
          });
          if (sent) count++;
          break; // Only one notification per type
        }
      }
    }
  }
  return count;
}

// 8. HYDRATION REMINDER — Every 3 hours if under goal
async function scanHydrationReminders(): Promise<number> {
  const hour = new Date().getHours();
  if (hour < 8 || hour > 21) return 0; // Only 8am-9pm

  const users = await pool.query(
    `SELECT u.user_id, u.name,
       COALESCE((SELECT SUM(amount_ml) FROM hydration_logs WHERE user_id = u.user_id AND logged_at::date = CURRENT_DATE), 0) as total_ml,
       COALESCE((SELECT water_ml FROM nutrition_goals WHERE user_id = u.user_id), 2000) as goal_ml
     FROM users u
     JOIN subscriptions s ON u.user_id = s.user_id
     WHERE s.status IN ('trialing', 'active')`
  );

  let count = 0;
  for (const user of users.rows) {
    const pct = Math.round((user.total_ml / user.goal_ml) * 100);
    if (pct < 60) {
      const remaining = user.goal_ml - user.total_ml;
      const sent = await createNotification({
        userId: user.user_id,
        title: "Stay hydrated! 💧",
        body: `You're at ${pct}% of your water goal. ${remaining}ml to go!`,
        type: 'hydration_reminder',
        data: { total_ml: user.total_ml, goal_ml: user.goal_ml, pct },
      });
      if (sent) count++;
    }
  }
  return count;
}

// ═══════════════════════════════════════════════════════════════════════════
// SCAN ORCHESTRATOR — runs all 8 triggers
// ═══════════════════════════════════════════════════════════════════════════
export async function runNotificationScan(): Promise<void> {
  const startTime = Date.now();
  console.log('[NotificationScan] Starting scan...');

  try {
    const results = await Promise.allSettled([
      scanMissedMeals(),
      scanBudgetAlerts(),
      scanPantryExpiring(),
      scanWorkoutReminders(),
      scanLowRecovery(),
      scanStreakRisk(),
      scanAchievementClose(),
      scanHydrationReminders(),
    ]);

    const labels = [
      'missed_meal', 'budget_alert', 'pantry_expiring', 'workout_reminder',
      'low_recovery', 'streak_risk', 'achievement_close', 'hydration_reminder',
    ];

    let totalSent = 0;
    results.forEach((r, i) => {
      if (r.status === 'fulfilled') {
        totalSent += r.value;
        if (r.value > 0) console.log(`  [${labels[i]}] sent ${r.value}`);
      } else {
        console.error(`  [${labels[i]}] FAILED:`, r.reason);
      }
    });

    const elapsed = Date.now() - startTime;
    console.log(`[NotificationScan] Done in ${elapsed}ms — ${totalSent} notifications sent`);
  } catch (error) {
    console.error('[NotificationScan] Fatal error:', error);
  }
}

// ─── CRON SCHEDULER (simple setInterval, no external dep) ────────────────────
let scanInterval: NodeJS.Timeout | null = null;

export function startNotificationCron(intervalMinutes: number = 30): void {
  if (scanInterval) {
    console.log('[NotificationCron] Already running');
    return;
  }

  console.log(`[NotificationCron] Starting — scanning every ${intervalMinutes} minutes`);

  // Run immediately on start
  runNotificationScan();

  // Then repeat
  scanInterval = setInterval(() => {
    runNotificationScan();
  }, intervalMinutes * 60 * 1000);
}

export function stopNotificationCron(): void {
  if (scanInterval) {
    clearInterval(scanInterval);
    scanInterval = null;
    console.log('[NotificationCron] Stopped');
  }
}

// ─── DAILY USAGE RESET (run at midnight) ─────────────────────────────────────
export async function resetDailyUsage(): Promise<void> {
  // No-op: subscription_usage uses usage_date column so no reset needed.
  // Old rows remain for history. Just log for monitoring.
  console.log('[DailyReset] Daily usage tracking uses date-partitioned rows — no reset needed');
}

let dailyResetInterval: NodeJS.Timeout | null = null;

export function startDailyResetCron(): void {
  // Calculate time until next midnight
  const now = new Date();
  const nextMidnight = new Date(now);
  nextMidnight.setHours(24, 0, 0, 0);
  const msUntilMidnight = nextMidnight.getTime() - now.getTime();

  setTimeout(() => {
    resetDailyUsage();
    // Then every 24 hours
    dailyResetInterval = setInterval(resetDailyUsage, 24 * 60 * 60 * 1000);
  }, msUntilMidnight);

  console.log(`[DailyReset] Scheduled — next run in ${Math.round(msUntilMidnight / 60000)} minutes`);
}
