import { Request, Response, NextFunction } from 'express';
import pool from '../db/pool';
import CacheService from '../services/cacheService';
import { TIER_LIMITS, TierLimits } from '../config/tiers';

// ─── EXTEND REQUEST ──────────────────────────────────────────────────────────
declare global {
  namespace Express {
    interface Request {
      subscription?: {
        tier: string;
        status: string;
        limits: TierLimits;
      };
    }
  }
}

// ─── GET USER SUBSCRIPTION (with Redis cache) ───────────────────────────────
async function getUserSubscription(userId: string): Promise<{ tier: string; status: string } | null> {
  // Check Redis cache first (5 min TTL)
  const cacheKey = `sub:${userId}`;
  try {
    const cached = await CacheService.get(cacheKey);
    if (cached) return JSON.parse(cached);
  } catch { /* cache miss, continue */ }

  const result = await pool.query(
    `SELECT plan_tier, status, trial_end, current_period_end
     FROM subscriptions
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 1`,
    [userId]
  );

  if (result.rows.length === 0) {
    return null;
  }

  const sub = result.rows[0];
  let tier = sub.plan_tier;
  let status = sub.status;

  // Check if trial has expired
  if (status === 'trialing' && sub.trial_end && new Date(sub.trial_end) < new Date()) {
    await pool.query(
      `UPDATE subscriptions SET status = 'expired', updated_at = NOW()
       WHERE user_id = $1 AND status = 'trialing'`,
      [userId]
    );
    status = 'expired';
  }

  // Check if subscription period has ended
  if (status === 'active' && sub.current_period_end && new Date(sub.current_period_end) < new Date()) {
    await pool.query(
      `UPDATE subscriptions SET status = 'expired', updated_at = NOW()
       WHERE user_id = $1 AND status = 'active'`,
      [userId]
    );
    status = 'expired';
  }

  const data = { tier, status };

  // Cache for 5 minutes
  try {
    await CacheService.setWithTTL(cacheKey, JSON.stringify(data), 300);
  } catch { /* non-critical */ }

  return data;
}

// ─── REQUIRE SUBSCRIPTION (any active plan) ─────────────────────────────────
export function requireSubscription(req: Request, res: Response, next: NextFunction): void {
  loadSubscription(req, res, () => {
    if (!req.subscription || !['trialing', 'active', 'past_due'].includes(req.subscription.status)) {
      res.status(403).json({
        error: 'Active subscription required',
        code: 'SUBSCRIPTION_REQUIRED',
        upgrade_url: '/paywall',
      });
      return;
    }
    next();
  });
}

// ─── LOAD SUBSCRIPTION (non-blocking, attaches to req) ──────────────────────
export async function loadSubscription(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const userId = req.userId;
  if (!userId) {
    next();
    return;
  }

  try {
    const sub = await getUserSubscription(userId);

    if (sub && ['trialing', 'active', 'past_due'].includes(sub.status)) {
      req.subscription = {
        tier: sub.tier,
        status: sub.status,
        limits: TIER_LIMITS[sub.tier] || TIER_LIMITS.basic,
      };
    } else {
      // No active subscription — set expired state
      req.subscription = {
        tier: 'expired',
        status: sub?.status || 'none',
        limits: TIER_LIMITS.basic, // fallback to basic limits for grace
      };
    }
  } catch (error) {
    console.error('[Subscription] Error loading subscription:', error);
    // Fail open — allow request but with basic limits
    req.subscription = {
      tier: 'basic',
      status: 'error',
      limits: TIER_LIMITS.basic,
    };
  }

  next();
}

// ─── CHECK FEATURE USAGE ────────────────────────────────────────────────────
type UsageFeature = 'ai_messages' | 'recipe_morphs' | 'youtube_imports' | 'photo_scans' | 'ai_image_gens';

export function checkUsage(feature: UsageFeature) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const userId = req.userId;
    if (!userId || !req.subscription) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const limit = req.subscription.limits[feature];
    if (limit >= 999) {
      // Unlimited (pro or trial)
      next();
      return;
    }

    try {
      // Get or create today's usage record
      const result = await pool.query(
        `INSERT INTO subscription_usage (user_id, usage_date)
         VALUES ($1, CURRENT_DATE)
         ON CONFLICT (user_id, usage_date) DO NOTHING
         RETURNING *`,
        [userId]
      );

      const usageResult = await pool.query(
        `SELECT ${feature} as current_count
         FROM subscription_usage
         WHERE user_id = $1 AND usage_date = CURRENT_DATE`,
        [userId]
      );

      const currentCount = usageResult.rows[0]?.current_count || 0;

      if (currentCount >= limit) {
        res.status(429).json({
          error: `Daily limit reached for ${feature.replace(/_/g, ' ')}`,
          code: 'USAGE_LIMIT_REACHED',
          feature,
          current: currentCount,
          limit,
          tier: req.subscription.tier,
          upgrade_url: '/paywall',
        });
        return;
      }

      next();
    } catch (error) {
      console.error(`[Usage] Error checking ${feature}:`, error);
      // Fail open
      next();
    }
  };
}

// ─── INCREMENT USAGE (call after successful feature use) ────────────────────
export async function incrementUsage(userId: string, feature: UsageFeature): Promise<void> {
  try {
    await pool.query(
      `INSERT INTO subscription_usage (user_id, usage_date, ${feature})
       VALUES ($1, CURRENT_DATE, 1)
       ON CONFLICT (user_id, usage_date)
       DO UPDATE SET ${feature} = subscription_usage.${feature} + 1, updated_at = NOW()`,
      [userId]
    );
  } catch (error) {
    console.error(`[Usage] Error incrementing ${feature}:`, error);
  }
}

// ─── REQUIRE PRO TIER ───────────────────────────────────────────────────────
export function requirePro(req: Request, res: Response, next: NextFunction): void {
  if (!req.subscription || !['pro', 'trial'].includes(req.subscription.tier)) {
    res.status(403).json({
      error: 'Pro subscription required for this feature',
      code: 'PRO_REQUIRED',
      current_tier: req.subscription?.tier || 'none',
      upgrade_url: '/paywall',
    });
    return;
  }
  next();
}
