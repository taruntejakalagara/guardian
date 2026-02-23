-- ═══════════════════════════════════════════════════════════════════════════
-- 012_subscriptions.sql — Subscription billing & usage tracking
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── SUBSCRIPTIONS ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS subscriptions (
  subscription_id   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  revenuecat_id     TEXT         UNIQUE,
  plan_tier         VARCHAR(20)  NOT NULL DEFAULT 'trial' CHECK (plan_tier IN ('trial','basic','pro')),
  status            VARCHAR(20)  NOT NULL DEFAULT 'trialing' CHECK (status IN ('trialing','active','past_due','canceled','expired')),
  platform          VARCHAR(10)  CHECK (platform IN ('ios','android','web','stripe')),
  current_period_start TIMESTAMPTZ,
  current_period_end   TIMESTAMPTZ,
  trial_end         TIMESTAMPTZ,
  cancel_at         TIMESTAMPTZ,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions (user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions (status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_revenuecat ON subscriptions (revenuecat_id);

-- ─── SUBSCRIPTION USAGE (daily counters per feature) ────────────────────────
CREATE TABLE IF NOT EXISTS subscription_usage (
  usage_id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  usage_date        DATE         NOT NULL DEFAULT CURRENT_DATE,
  ai_messages       INT          NOT NULL DEFAULT 0,
  recipe_morphs     INT          NOT NULL DEFAULT 0,
  youtube_imports   INT          NOT NULL DEFAULT 0,
  photo_scans       INT          NOT NULL DEFAULT 0,
  ai_image_gens     INT          NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, usage_date)
);

CREATE INDEX IF NOT EXISTS idx_usage_user_date ON subscription_usage (user_id, usage_date);

-- ─── SUBSCRIPTION EVENTS (webhook audit log) ────────────────────────────────
CREATE TABLE IF NOT EXISTS subscription_events (
  event_id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID         REFERENCES users(user_id) ON DELETE SET NULL,
  revenuecat_id     TEXT,
  event_type        VARCHAR(50)  NOT NULL,
  payload           JSONB        DEFAULT '{}',
  processed_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sub_events_user ON subscription_events (user_id);
CREATE INDEX IF NOT EXISTS idx_sub_events_type ON subscription_events (event_type);
