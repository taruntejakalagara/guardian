import { Request, Response } from 'express';
import pool from '../db/pool';
import CacheService from '../services/cacheService';
import { TIER_LIMITS, PLAN_PRICES, TRIAL_DURATION_DAYS } from '../config/tiers';

// ═══════════════════════════════════════════════════════════════════════════
// SUBSCRIPTION CONTROLLER
// Handles: webhooks from RevenueCat, subscription status, usage queries,
// trial creation, and plan management
// ═══════════════════════════════════════════════════════════════════════════

// ─── START FREE TRIAL (called after onboarding) ─────────────────────────────
export async function startTrial(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  // Check if user already has a subscription
  const existing = await pool.query(
    'SELECT subscription_id FROM subscriptions WHERE user_id = $1',
    [userId]
  );

  if (existing.rows.length > 0) {
    res.status(409).json({ error: 'User already has a subscription record' });
    return;
  }

  const trialEnd = new Date();
  trialEnd.setDate(trialEnd.getDate() + TRIAL_DURATION_DAYS);

  const result = await pool.query(
    `INSERT INTO subscriptions (user_id, plan_tier, status, trial_end, current_period_start, current_period_end)
     VALUES ($1, 'trial', 'trialing', $2, NOW(), $2)
     RETURNING *`,
    [userId, trialEnd]
  );

  // Initialize user stats
  await pool.query(
    `INSERT INTO user_stats (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
    [userId]
  );

  // Initialize notification preferences
  await pool.query(
    `INSERT INTO notification_preferences (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
    [userId]
  );

  // Clear subscription cache
  await CacheService.del(`sub:${userId}`);

  res.status(201).json({
    subscription: result.rows[0],
    trial_days: TRIAL_DURATION_DAYS,
    trial_end: trialEnd.toISOString(),
  });
}

// ─── GET SUBSCRIPTION STATUS ─────────────────────────────────────────────────
export async function getStatus(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const result = await pool.query(
    `SELECT s.*, 
       CASE 
         WHEN s.status = 'trialing' AND s.trial_end > NOW() 
           THEN EXTRACT(EPOCH FROM (s.trial_end - NOW())) / 86400
         ELSE 0
       END as trial_days_remaining
     FROM subscriptions s
     WHERE s.user_id = $1
     ORDER BY s.created_at DESC
     LIMIT 1`,
    [userId]
  );

  if (result.rows.length === 0) {
    res.status(200).json({
      has_subscription: false,
      tier: null,
      status: 'none',
    });
    return;
  }

  const sub = result.rows[0];
  const limits = TIER_LIMITS[sub.plan_tier] || TIER_LIMITS.basic;

  // Get today's usage
  const usageResult = await pool.query(
    `SELECT ai_messages, recipe_morphs, youtube_imports, photo_scans, ai_image_gens
     FROM subscription_usage
     WHERE user_id = $1 AND usage_date = CURRENT_DATE`,
    [userId]
  );

  const usage = usageResult.rows[0] || {
    ai_messages: 0, recipe_morphs: 0, youtube_imports: 0,
    photo_scans: 0, ai_image_gens: 0,
  };

  res.status(200).json({
    has_subscription: true,
    tier: sub.plan_tier,
    status: sub.status,
    platform: sub.platform,
    current_period_start: sub.current_period_start,
    current_period_end: sub.current_period_end,
    trial_end: sub.trial_end,
    trial_days_remaining: Math.max(0, Math.ceil(sub.trial_days_remaining || 0)),
    cancel_at: sub.cancel_at,
    limits,
    usage,
    plans: PLAN_PRICES,
  });
}

// ─── REVENUECAT WEBHOOK ──────────────────────────────────────────────────────
export async function handleWebhook(req: Request, res: Response): Promise<void> {
  const webhookSecret = process.env.REVENUECAT_WEBHOOK_SECRET;

  // Verify webhook authenticity
  const authHeader = req.headers.authorization;
  if (webhookSecret && authHeader !== `Bearer ${webhookSecret}`) {
    res.status(401).json({ error: 'Invalid webhook signature' });
    return;
  }

  const event = req.body;
  const eventType = event.event?.type;
  const appUserId = event.event?.app_user_id;

  if (!eventType || !appUserId) {
    res.status(400).json({ error: 'Invalid webhook payload' });
    return;
  }

  console.log(`[Webhook] ${eventType} for user ${appUserId}`);

  // Log the event
  await pool.query(
    `INSERT INTO subscription_events (user_id, revenuecat_id, event_type, payload)
     VALUES ($1, $2, $3, $4)`,
    [appUserId, event.event?.id, eventType, JSON.stringify(event)]
  );

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    switch (eventType) {
      case 'INITIAL_PURCHASE':
      case 'RENEWAL': {
        const productId = event.event?.product_id || '';
        const tier = productId.includes('pro') ? 'pro' : 'basic';
        const platform = event.event?.store || 'unknown';
        const expiresAt = event.event?.expiration_at_ms
          ? new Date(event.event.expiration_at_ms)
          : null;

        await client.query(
          `INSERT INTO subscriptions (user_id, revenuecat_id, plan_tier, status, platform, current_period_start, current_period_end)
           VALUES ($1, $2, $3, 'active', $4, NOW(), $5)
           ON CONFLICT (user_id)
           DO UPDATE SET
             revenuecat_id = EXCLUDED.revenuecat_id,
             plan_tier = $3,
             status = 'active',
             platform = $4,
             current_period_end = $5,
             cancel_at = NULL,
             updated_at = NOW()`,
          [appUserId, event.event?.id, tier, platform, expiresAt]
        );
        break;
      }

      case 'CANCELLATION': {
        const cancelAt = event.event?.expiration_at_ms
          ? new Date(event.event.expiration_at_ms)
          : new Date();

        await client.query(
          `UPDATE subscriptions
           SET cancel_at = $2, updated_at = NOW()
           WHERE user_id = $1`,
          [appUserId, cancelAt]
        );
        break;
      }

      case 'BILLING_ISSUE': {
        await client.query(
          `UPDATE subscriptions
           SET status = 'past_due', updated_at = NOW()
           WHERE user_id = $1`,
          [appUserId]
        );
        break;
      }

      case 'EXPIRATION': {
        await client.query(
          `UPDATE subscriptions
           SET status = 'expired', updated_at = NOW()
           WHERE user_id = $1`,
          [appUserId]
        );
        break;
      }

      case 'PRODUCT_CHANGE': {
        const newProductId = event.event?.new_product_id || '';
        const newTier = newProductId.includes('pro') ? 'pro' : 'basic';

        await client.query(
          `UPDATE subscriptions
           SET plan_tier = $2, updated_at = NOW()
           WHERE user_id = $1`,
          [appUserId, newTier]
        );
        break;
      }

      default:
        console.log(`[Webhook] Unhandled event type: ${eventType}`);
    }

    await client.query('COMMIT');

    // Clear subscription cache so next request gets fresh data
    await CacheService.del(`sub:${appUserId}`);

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('[Webhook] Error processing:', error);
    // Still return 200 to prevent RevenueCat retries for processing errors
  } finally {
    client.release();
  }

  // RevenueCat expects 200 OK
  res.status(200).json({ received: true });
}

// ─── GET USAGE HISTORY ──────────────────────────────────────────────────────
export async function getUsageHistory(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const days = Math.min(parseInt(req.query.days as string) || 7, 30);

  const result = await pool.query(
    `SELECT usage_date, ai_messages, recipe_morphs, youtube_imports, photo_scans, ai_image_gens
     FROM subscription_usage
     WHERE user_id = $1 AND usage_date >= CURRENT_DATE - $2::int
     ORDER BY usage_date DESC`,
    [userId, days]
  );

  res.status(200).json({ usage: result.rows, days });
}

// ─── SIMULATE PURCHASE (dev only) ────────────────────────────────────────────
export async function simulatePurchase(req: Request, res: Response): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    res.status(404).json({ error: 'Not found' });
    return;
  }

  const userId = req.userId!;
  const { tier } = req.body;

  if (!['basic', 'pro'].includes(tier)) {
    res.status(400).json({ error: 'tier must be "basic" or "pro"' });
    return;
  }

  const periodEnd = new Date();
  periodEnd.setDate(periodEnd.getDate() + 30);

  await pool.query(
    `INSERT INTO subscriptions (user_id, plan_tier, status, platform, current_period_start, current_period_end)
     VALUES ($1, $2, 'active', 'web', NOW(), $3)
     ON CONFLICT (user_id)
     DO UPDATE SET plan_tier = $2, status = 'active', current_period_end = $3, cancel_at = NULL, updated_at = NOW()`,
    [userId, tier, periodEnd]
  );

  await CacheService.del(`sub:${userId}`);

  res.status(200).json({
    message: `Simulated ${tier} purchase`,
    tier,
    expires: periodEnd.toISOString(),
  });
}
