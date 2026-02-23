-- ═══════════════════════════════════════════════════════════════════════════
-- NEW FEATURES MIGRATION
-- ═══════════════════════════════════════════════════════════════════════════

-- Quick meal logs (for quick-log shortcuts + snap-to-log)
CREATE TABLE IF NOT EXISTS meal_logs (
  log_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  meal_type    VARCHAR(20) NOT NULL CHECK (meal_type IN ('breakfast','lunch','dinner','snack')),
  log_method   VARCHAR(20) NOT NULL DEFAULT 'quick' CHECK (log_method IN ('quick','photo','manual','plan')),
  dish_name    VARCHAR(255),
  calories     INTEGER,
  protein      NUMERIC(6,1),
  cost         NUMERIC(8,2),
  photo_url    TEXT,
  notes        TEXT,
  skipped      BOOLEAN DEFAULT FALSE,
  logged_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_meal_logs_user_date ON meal_logs(user_id, logged_at DESC);

-- Smart grocery lists
CREATE TABLE IF NOT EXISTS smart_grocery_lists (
  list_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  plan_date     DATE NOT NULL DEFAULT CURRENT_DATE,
  items         JSONB NOT NULL DEFAULT '[]',
  estimated_cost NUMERIC(8,2),
  checked_items  JSONB DEFAULT '[]',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_grocery_user ON smart_grocery_lists(user_id, plan_date DESC);

-- Weekly stats cache (for progress dashboard)
CREATE TABLE IF NOT EXISTS weekly_stats (
  stat_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  week_start   DATE NOT NULL,
  meals_logged INTEGER DEFAULT 0,
  meals_skipped INTEGER DEFAULT 0,
  total_calories INTEGER DEFAULT 0,
  total_protein NUMERIC(8,1) DEFAULT 0,
  total_spent  NUMERIC(10,2) DEFAULT 0,
  budget_remaining NUMERIC(10,2) DEFAULT 0,
  streak_days  INTEGER DEFAULT 0,
  hydration_avg NUMERIC(8,1) DEFAULT 0,
  updated_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, week_start)
);
