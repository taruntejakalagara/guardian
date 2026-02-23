import { Request, Response } from 'express';
import pool from '../db/pool';
import { AppError } from '../middleware/errorHandler';
import config from '../config/env';

// ═══════════════════════════════════════════════════════════════════════════
// WHOOP CONTROLLER
// OAuth 2.0 integration for WHOOP wearable data
// Endpoints: auth URL generation, callback, data sync
// ═══════════════════════════════════════════════════════════════════════════

const WHOOP_AUTH_URL = 'https://api.prod.whoop.com/oauth/oauth2/auth';
const WHOOP_TOKEN_URL = 'https://api.prod.whoop.com/oauth/oauth2/token';
const WHOOP_API_BASE = 'https://api.prod.whoop.com/developer/v1';
const REDIRECT_URI = `${process.env.API_URL || 'http://localhost:3000'}/api/biometrics/whoop/callback`;

// ─── GET AUTH URL ────────────────────────────────────────────────────────────
export async function getWhoopAuthUrl(req: Request, res: Response): Promise<void> {
  const clientId = process.env.WHOOP_CLIENT_ID;

  if (!clientId) {
    throw new AppError('WHOOP integration not configured. Set WHOOP_CLIENT_ID env var.', 503);
  }

  const scopes = 'read:recovery read:sleep read:workout read:body_measurement read:profile';
  const state = req.userId; // Use userId as state for callback matching

  const authUrl = `${WHOOP_AUTH_URL}?` +
    `response_type=code&` +
    `client_id=${clientId}&` +
    `redirect_uri=${encodeURIComponent(REDIRECT_URI)}&` +
    `scope=${encodeURIComponent(scopes)}&` +
    `state=${state}`;

  res.status(200).json({ auth_url: authUrl });
}

// ─── OAUTH CALLBACK ──────────────────────────────────────────────────────────
export async function whoopCallback(req: Request, res: Response): Promise<void> {
  const { code } = req.body;
  const userId = req.userId!;

  if (!code) throw new AppError('Authorization code is required', 400);

  const clientId = process.env.WHOOP_CLIENT_ID;
  const clientSecret = process.env.WHOOP_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new AppError('WHOOP integration not configured', 503);
  }

  try {
    // Exchange code for tokens
    const tokenResponse = await fetch(WHOOP_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: REDIRECT_URI,
      }),
    });

    if (!tokenResponse.ok) {
      const error = await tokenResponse.text();
      throw new AppError(`WHOOP token exchange failed: ${error}`, 502);
    }

    const tokens = await tokenResponse.json();

    // Store tokens securely
    await pool.query(
      `INSERT INTO wearable_connections (user_id, provider, access_token, refresh_token, expires_at)
       VALUES ($1, 'whoop', $2, $3, NOW() + ($4 || ' seconds')::interval)
       ON CONFLICT (user_id, provider)
       DO UPDATE SET
         access_token = $2, refresh_token = $3,
         expires_at = NOW() + ($4 || ' seconds')::interval,
         updated_at = NOW()`,
      [userId, tokens.access_token, tokens.refresh_token, tokens.expires_in?.toString() || '86400']
    );

    res.status(200).json({ connected: true, provider: 'whoop' });
  } catch (error: any) {
    if (error instanceof AppError) throw error;
    throw new AppError(`WHOOP connection failed: ${error.message}`, 502);
  }
}

// ─── SYNC WHOOP DATA ─────────────────────────────────────────────────────────
export async function syncWhoopData(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  // Get stored tokens
  const conn = await pool.query(
    'SELECT access_token, refresh_token, expires_at FROM wearable_connections WHERE user_id = $1 AND provider = $2',
    [userId, 'whoop']
  );

  if (conn.rows.length === 0) {
    throw new AppError('WHOOP not connected. Please authorize first.', 403);
  }

  let { access_token, refresh_token, expires_at } = conn.rows[0];

  // Check if token expired, refresh if needed
  if (new Date(expires_at) < new Date()) {
    access_token = await refreshWhoopToken(userId, refresh_token);
  }

  try {
    // Fetch recovery data
    const recoveryRes = await fetch(`${WHOOP_API_BASE}/recovery?limit=1`, {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    // Fetch sleep data
    const sleepRes = await fetch(`${WHOOP_API_BASE}/activity/sleep?limit=1`, {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    // Fetch workout data
    const workoutRes = await fetch(`${WHOOP_API_BASE}/activity/workout?limit=1`, {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    const recovery = recoveryRes.ok ? (await recoveryRes.json()).records?.[0] : null;
    const sleep = sleepRes.ok ? (await sleepRes.json()).records?.[0] : null;
    const workout = workoutRes.ok ? (await workoutRes.json()).records?.[0] : null;

    // Map WHOOP data to our schema
    const biometricData = {
      recovery_score: recovery?.score?.recovery_score ?? null,
      sleep_performance: sleep?.score?.sleep_performance_percentage ?? null,
      daily_strain: recovery?.score?.strain_score ? Math.round(recovery.score.strain_score * 10) : null,
      hrv: recovery?.score?.hrv_rmssd_milli ? Math.round(recovery.score.hrv_rmssd_milli) : null,
      resting_hr: recovery?.score?.resting_heart_rate ?? null,
      stress_score: null,
      active_calories: workout?.score?.kilojoule ? Math.round(workout.score.kilojoule / 4.184) : null,
      steps: null, // WHOOP doesn't track steps
    };

    // Store in wearable_metrics
    const result = await pool.query(
      `INSERT INTO wearable_metrics (
         user_id, source, recovery_score, sleep_performance, daily_strain,
         hrv, resting_hr, stress_score, active_calories, steps
       ) VALUES ($1, 'whoop', $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        userId,
        biometricData.recovery_score,
        biometricData.sleep_performance,
        biometricData.daily_strain,
        biometricData.hrv,
        biometricData.resting_hr,
        biometricData.stress_score,
        biometricData.active_calories,
        biometricData.steps,
      ]
    );

    res.status(200).json({
      synced: true,
      source: 'whoop',
      data: result.rows[0],
      raw: { recovery, sleep, workout },
    });
  } catch (error: any) {
    throw new AppError(`WHOOP sync failed: ${error.message}`, 502);
  }
}

// ─── GET CONNECTION STATUS ───────────────────────────────────────────────────
export async function getWearableStatus(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const connections = await pool.query(
    'SELECT provider, expires_at, updated_at FROM wearable_connections WHERE user_id = $1',
    [userId]
  );

  const status: Record<string, any> = {
    healthkit: { connected: false },
    whoop: { connected: false },
  };

  for (const conn of connections.rows) {
    status[conn.provider] = {
      connected: true,
      last_synced: conn.updated_at,
      token_expires: conn.expires_at,
    };
  }

  // Get latest metrics
  const latest = await pool.query(
    `SELECT source, recovery_score, sleep_performance, daily_strain,
       hrv, resting_hr, active_calories, steps, recorded_at
     FROM wearable_metrics WHERE user_id = $1
     ORDER BY recorded_at DESC LIMIT 1`,
    [userId]
  );

  res.status(200).json({
    connections: status,
    latest_metrics: latest.rows[0] || null,
  });
}

// ─── DISCONNECT WEARABLE ─────────────────────────────────────────────────────
export async function disconnectWearable(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { provider } = req.params;

  if (!['healthkit', 'whoop'].includes(provider)) {
    throw new AppError('Provider must be healthkit or whoop', 400);
  }

  await pool.query(
    'DELETE FROM wearable_connections WHERE user_id = $1 AND provider = $2',
    [userId, provider]
  );

  res.status(200).json({ disconnected: true, provider });
}

// ─── HELPER: REFRESH WHOOP TOKEN ─────────────────────────────────────────────
async function refreshWhoopToken(userId: string, refreshToken: string): Promise<string> {
  const clientId = process.env.WHOOP_CLIENT_ID!;
  const clientSecret = process.env.WHOOP_CLIENT_SECRET!;

  const response = await fetch(WHOOP_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!response.ok) throw new AppError('WHOOP token refresh failed', 502);

  const tokens = await response.json();

  await pool.query(
    `UPDATE wearable_connections
     SET access_token = $2, refresh_token = $3,
         expires_at = NOW() + ($4 || ' seconds')::interval, updated_at = NOW()
     WHERE user_id = $1 AND provider = 'whoop'`,
    [userId, tokens.access_token, tokens.refresh_token, tokens.expires_in?.toString() || '86400']
  );

  return tokens.access_token;
}
