import { Request, Response } from 'express';
import pool from '../db/pool';
import { AppError } from '../middleware/errorHandler';

// ─── LOG MANUAL ENTRY ────────────────────────────────────────────────────────
// Matches: POST /api/biometrics/manual
export async function logManualEntry(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const {
    recoveryScore,
    sleepPerformance,
    dailyStrain,
    heartRateVariability,
    restingHeartRate,
    stressScore,
    activeCalories,
    steps,
  } = req.body;

  const result = await pool.query(
    `INSERT INTO wearable_metrics (
       user_id, source,
       recovery_score, sleep_performance, daily_strain,
       hrv, resting_hr, stress_score, active_calories, steps
     )
     VALUES ($1, 'manual', $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      userId,
      recoveryScore ?? null,
      sleepPerformance ?? null,
      dailyStrain ?? null,
      heartRateVariability ?? null,
      restingHeartRate ?? null,
      stressScore ?? null,
      activeCalories ?? null,
      steps ?? null,
    ]
  );

  const row = result.rows[0];
  res.status(201).json(formatMetric(row));
}

// ─── SYNC FROM DEVICE ────────────────────────────────────────────────────────
// Matches: POST /api/biometrics/sync
// The mobile app sends already-normalized data from HealthKit/WHOOP.
export async function syncFromDevice(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const {
    source,
    recoveryScore,
    sleepPerformance,
    dailyStrain,
    heartRateVariability,
    restingHeartRate,
    stressScore,
    activeCalories,
    steps,
    recordedAt,
  } = req.body;

  if (!source || !['healthkit', 'whoop'].includes(source)) {
    throw new AppError('source must be healthkit or whoop', 400);
  }

  const result = await pool.query(
    `INSERT INTO wearable_metrics (
       user_id, source,
       recovery_score, sleep_performance, daily_strain,
       hrv, resting_hr, stress_score, active_calories, steps, recorded_at
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [
      userId,
      source,
      recoveryScore ?? null,
      sleepPerformance ?? null,
      dailyStrain ?? null,
      heartRateVariability ?? null,
      restingHeartRate ?? null,
      stressScore ?? null,
      activeCalories ?? null,
      steps ?? null,
      recordedAt || new Date().toISOString(),
    ]
  );

  const row = result.rows[0];
  res.status(201).json(formatMetric(row));
}

// ─── GET HISTORY ─────────────────────────────────────────────────────────────
// Matches: GET /api/biometrics/history?userId=&days=
export async function getHistory(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const days = parseInt(req.query.days as string, 10) || 7;

  const sinceDate = new Date();
  sinceDate.setDate(sinceDate.getDate() - days);

  const result = await pool.query(
    `SELECT * FROM wearable_metrics
     WHERE user_id = $1 AND recorded_at >= $2
     ORDER BY recorded_at DESC`,
    [userId, sinceDate.toISOString()]
  );

  res.status(200).json(result.rows.map(formatMetric));
}

// ─── FORMAT HELPER ───────────────────────────────────────────────────────────
function formatMetric(row: any): any {
  return {
    recoveryScore: row.recovery_score,
    sleepPerformance: row.sleep_performance,
    dailyStrain: row.daily_strain,
    heartRateVariability: row.hrv,
    restingHeartRate: row.resting_hr,
    stressScore: row.stress_score,
    activeCalories: row.active_calories,
    steps: row.steps,
    timestamp: row.recorded_at,
    source: row.source,
  };
}
