-- ═══════════════════════════════════════════════════════════════════════════
-- 001_initial.sql — Core schema for Health & Budget Guardian
-- Run once on a fresh database.
-- ═══════════════════════════════════════════════════════════════════════════

-- NOTE: PostGIS extension has been intentionally removed.  No table in this
-- schema uses spatial types (geography / geometry) or PostGIS functions.
-- If spatial features are added later, re-enable with:
--   CREATE EXTENSION IF NOT EXISTS postgis;
-- and switch the base image back to postgis/postgis in docker-compose.yml.

-- ─── USERS ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  user_id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  email           VARCHAR(255) NOT NULL UNIQUE,
  password_hash   TEXT         NOT NULL,
  name            VARCHAR(100) NOT NULL,
  nationality     VARCHAR(50),
  dietary_prefs   JSONB        DEFAULT '{}',
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users (email);

-- ─── REFRESH TOKENS ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS refresh_tokens (
  token_id        UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  token           TEXT         NOT NULL UNIQUE,
  expires_at      TIMESTAMPTZ  NOT NULL,
  revoked         BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refresh_tokens_user   ON refresh_tokens (user_id);
CREATE INDEX idx_refresh_tokens_token  ON refresh_tokens (token);

-- ─── BUDGETS ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS budgets (
  budget_id       UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  month_year      DATE         NOT NULL,
  food_allocated  NUMERIC(10,2) NOT NULL DEFAULT 400,
  food_spent      NUMERIC(10,2) NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, month_year)
);

CREATE INDEX idx_budgets_user_month ON budgets (user_id, month_year);

-- ─── TRANSACTIONS ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
  transaction_id  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  budget_id       UUID        NOT NULL REFERENCES budgets(budget_id),
  meal_id         UUID,
  meal_name       VARCHAR(255) NOT NULL,
  amount          NUMERIC(10,2) NOT NULL,
  tier            VARCHAR(10)  NOT NULL CHECK (tier IN ('basic','standard','premium')),
  logged_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_transactions_user_month ON transactions (user_id, logged_at);
CREATE INDEX idx_transactions_budget     ON transactions (budget_id);

-- ─── PANTRY ITEMS ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pantry_items (
  item_id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  name            VARCHAR(255) NOT NULL,
  category        VARCHAR(100) DEFAULT 'general',
  quantity        NUMERIC(10,2) NOT NULL DEFAULT 1,
  unit            VARCHAR(50)  DEFAULT 'unit',
  base_price      NUMERIC(10,2),
  expiration_date DATE,
  added_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

CREATE INDEX idx_pantry_user          ON pantry_items (user_id);
CREATE INDEX idx_pantry_user_category ON pantry_items (user_id, category);

-- ─── RECIPES ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS recipes (
  recipe_id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name              VARCHAR(255) NOT NULL,
  cuisine           VARCHAR(100) NOT NULL,
  tier              VARCHAR(10)  NOT NULL DEFAULT 'standard' CHECK (tier IN ('basic','standard','premium')),
  estimated_cost    NUMERIC(10,2) NOT NULL DEFAULT 0,
  prep_time_min     INTEGER      DEFAULT 15,
  cook_time_min     INTEGER      DEFAULT 20,
  servings          INTEGER      DEFAULT 2,
  mood_tags         TEXT[]       DEFAULT '{}',
  dietary_tags      TEXT[]       DEFAULT '{}',
  nutritional_info  JSONB        DEFAULT '{}',
  image_url         TEXT,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_recipes_cuisine       ON recipes (cuisine);
CREATE INDEX idx_recipes_tier          ON recipes (tier);
CREATE INDEX idx_recipes_mood_tags     ON recipes USING GIN (mood_tags);
CREATE INDEX idx_recipes_dietary_tags  ON recipes USING GIN (dietary_tags);

-- ─── RECIPE INGREDIENTS ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS recipe_ingredients (
  id              SERIAL      PRIMARY KEY,
  recipe_id       UUID        NOT NULL REFERENCES recipes(recipe_id) ON DELETE CASCADE,
  ingredient_name VARCHAR(255) NOT NULL,
  quantity        NUMERIC(10,2) NOT NULL DEFAULT 1,
  unit            VARCHAR(50)  DEFAULT 'unit',
  is_optional     BOOLEAN      DEFAULT FALSE
);

CREATE INDEX idx_recipe_ingredients_recipe ON recipe_ingredients (recipe_id);

-- ─── WEARABLE METRICS ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS wearable_metrics (
  metric_id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID        NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  source            VARCHAR(20)  NOT NULL CHECK (source IN ('healthkit','whoop','manual')),
  recovery_score    INTEGER,
  sleep_performance INTEGER,
  daily_strain      INTEGER,
  hrv               INTEGER,
  resting_hr        INTEGER,
  stress_score      INTEGER,
  active_calories   INTEGER,
  steps             INTEGER,
  recorded_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_wearable_user_time ON wearable_metrics (user_id, recorded_at DESC);
