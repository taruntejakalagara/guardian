-- ═══════════════════════════════════════════════════════════════════════════
-- 014_tracking_and_gamification.sql — Achievements, symptoms, hydration,
-- notifications, recipe extensions, shopping lists, meal plans
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── ACHIEVEMENTS ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS achievements (
  achievement_id    UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  name              VARCHAR(255) NOT NULL UNIQUE,
  description       TEXT         NOT NULL,
  icon              VARCHAR(10)  NOT NULL DEFAULT '🏆',
  category          VARCHAR(30)  DEFAULT 'general',
  requirement_type  VARCHAR(50)  NOT NULL,
  requirement_value INT          NOT NULL DEFAULT 1,
  points            INT          NOT NULL DEFAULT 10,
  tier              VARCHAR(20)  DEFAULT 'bronze' CHECK (tier IN ('bronze','silver','gold','platinum')),
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ─── USER ACHIEVEMENTS ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_achievements (
  id                SERIAL       PRIMARY KEY,
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  achievement_id    UUID         NOT NULL REFERENCES achievements(achievement_id) ON DELETE CASCADE,
  unlocked_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, achievement_id)
);

CREATE INDEX IF NOT EXISTS idx_user_achievements_user ON user_achievements (user_id);

-- ─── CHALLENGES ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS challenges (
  challenge_id      UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  name              VARCHAR(255) NOT NULL,
  description       TEXT         NOT NULL,
  challenge_type    VARCHAR(20)  NOT NULL DEFAULT 'weekly' CHECK (challenge_type IN ('daily','weekly','monthly')),
  goal_type         VARCHAR(50)  NOT NULL,
  goal_target       INT          NOT NULL DEFAULT 1,
  start_date        TIMESTAMPTZ  NOT NULL,
  end_date          TIMESTAMPTZ  NOT NULL,
  is_active         BOOLEAN      DEFAULT TRUE,
  points_reward     INT          DEFAULT 50,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ─── USER CHALLENGE PROGRESS ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_challenges (
  id                SERIAL       PRIMARY KEY,
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  challenge_id      UUID         NOT NULL REFERENCES challenges(challenge_id) ON DELETE CASCADE,
  current_progress  INT          NOT NULL DEFAULT 0,
  completed         BOOLEAN      DEFAULT FALSE,
  completed_at      TIMESTAMPTZ,
  UNIQUE (user_id, challenge_id)
);

-- ─── USER STATS (aggregated) ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_stats (
  user_id           UUID         PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
  total_points      INT          NOT NULL DEFAULT 0,
  achievements_unlocked INT      NOT NULL DEFAULT 0,
  challenges_completed  INT      NOT NULL DEFAULT 0,
  total_meals_logged    INT      NOT NULL DEFAULT 0,
  total_workouts        INT      NOT NULL DEFAULT 0,
  current_streak        INT      NOT NULL DEFAULT 0,
  longest_streak        INT      NOT NULL DEFAULT 0,
  last_meal_date        DATE,
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ─── SYMPTOMS ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS symptoms (
  symptom_id        UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  meal_id           UUID,
  symptom_type      VARCHAR(50)  NOT NULL,
  severity          INT          NOT NULL CHECK (severity >= 1 AND severity <= 5),
  notes             TEXT,
  logged_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_symptoms_user ON symptoms (user_id, logged_at DESC);

-- ─── HYDRATION ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS hydration_logs (
  log_id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  amount_ml         INT          NOT NULL,
  logged_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hydration_user_date ON hydration_logs (user_id, logged_at DESC);

-- ─── NUTRITION GOALS ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS nutrition_goals (
  user_id           UUID         PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
  daily_calories    INT          DEFAULT 2000,
  protein_g         INT          DEFAULT 50,
  carbs_g           INT          DEFAULT 250,
  fat_g             INT          DEFAULT 70,
  water_ml          INT          DEFAULT 2000,
  fiber_g           INT          DEFAULT 25,
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ─── MEAL PLANS ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS meal_plans (
  plan_id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  week_start        DATE         NOT NULL,
  meals             JSONB        NOT NULL DEFAULT '{}',
  total_cost        NUMERIC(10,2) DEFAULT 0,
  shopping_list_id  UUID,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, week_start)
);

CREATE INDEX IF NOT EXISTS idx_meal_plans_user ON meal_plans (user_id, week_start DESC);

-- ─── SHOPPING LISTS ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS shopping_lists (
  list_id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  name              VARCHAR(255) DEFAULT 'Shopping List',
  store_id          TEXT,
  items             JSONB        NOT NULL DEFAULT '[]',
  total_cost        NUMERIC(10,2) DEFAULT 0,
  is_completed      BOOLEAN      DEFAULT FALSE,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shopping_lists_user ON shopping_lists (user_id);

-- ─── NOTIFICATIONS ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  notification_id   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  title             VARCHAR(255) NOT NULL,
  body              TEXT         NOT NULL,
  notification_type VARCHAR(50)  NOT NULL,
  data              JSONB        DEFAULT '{}',
  is_read           BOOLEAN      DEFAULT FALSE,
  sent_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id, sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications (user_id, is_read) WHERE is_read = FALSE;

-- ─── NOTIFICATION PREFERENCES ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id           UUID         PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
  meal_reminders    BOOLEAN      DEFAULT TRUE,
  budget_alerts     BOOLEAN      DEFAULT TRUE,
  pantry_expiry     BOOLEAN      DEFAULT TRUE,
  workout_reminders BOOLEAN      DEFAULT TRUE,
  health_nudges     BOOLEAN      DEFAULT TRUE,
  streak_alerts     BOOLEAN      DEFAULT TRUE,
  achievement_alerts BOOLEAN     DEFAULT TRUE,
  hydration_reminders BOOLEAN    DEFAULT TRUE,
  quiet_hours_start TIME         DEFAULT '22:00',
  quiet_hours_end   TIME         DEFAULT '07:00',
  push_token        TEXT,
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ─── RECIPE EXTENSIONS (for YouTube import, morphing, saved) ────────────────
CREATE TABLE IF NOT EXISTS user_saved_recipes (
  id                SERIAL       PRIMARY KEY,
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  recipe_id         UUID         NOT NULL REFERENCES recipes(recipe_id) ON DELETE CASCADE,
  saved_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, recipe_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_recipes_user ON user_saved_recipes (user_id);

-- Add source tracking columns to recipes table
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS source_type VARCHAR(20) DEFAULT 'seeded';
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS source_url TEXT;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS video_id TEXT;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS channel_name VARCHAR(255);
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS morphed_from UUID REFERENCES recipes(recipe_id);
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS creator_id UUID REFERENCES users(user_id);
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS instructions TEXT[] DEFAULT '{}';

-- ─── FOOD RECOGNITION CACHE ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS food_recognitions (
  recognition_id    UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  image_hash        TEXT,
  recognized_food   VARCHAR(255),
  confidence        NUMERIC(3,2),
  nutrition_data    JSONB        DEFAULT '{}',
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_food_recog_user ON food_recognitions (user_id);

-- ─── SEED ACHIEVEMENTS ──────────────────────────────────────────────────────
INSERT INTO achievements (name, description, icon, category, requirement_type, requirement_value, points, tier) VALUES
  ('First Bite',        'Log your first meal',                    '🍽️', 'meals',    'meals_logged',      1,   10, 'bronze'),
  ('Week Warrior',      'Log meals for 7 consecutive days',       '🔥', 'streaks',  'streak_days',       7,   50, 'silver'),
  ('Meal Master',       'Log 50 total meals',                     '👨‍🍳', 'meals',    'meals_logged',      50, 100, 'gold'),
  ('Century Cook',      'Log 100 total meals',                    '💯', 'meals',    'meals_logged',     100, 200, 'platinum'),
  ('Budget Boss',       'Stay under budget for a full month',     '💰', 'budget',   'budget_months',      1,  75, 'silver'),
  ('Pantry Pro',        'Add 20 items to your pantry',            '🥫', 'pantry',   'pantry_items',      20,  30, 'bronze'),
  ('Recipe Explorer',   'Try recipes from 5 different cuisines',  '🌍', 'recipes',  'cuisine_variety',    5,  60, 'silver'),
  ('Morphing Master',   'Morph 10 recipes across cuisines',       '🔄', 'recipes',  'recipes_morphed',   10,  80, 'gold'),
  ('Gym Rat',           'Complete 10 workouts',                   '💪', 'fitness',  'workouts_completed', 10,  50, 'silver'),
  ('Iron Will',         'Complete 50 workouts',                   '🏋️', 'fitness',  'workouts_completed', 50, 150, 'gold'),
  ('PR Crusher',        'Set 5 personal records',                 '📈', 'fitness',  'personal_records',   5,  60, 'silver'),
  ('Hydration Hero',    'Hit water goal for 7 days straight',     '💧', 'health',   'hydration_streak',   7,  40, 'bronze'),
  ('YouTube Chef',      'Import 5 recipes from YouTube',          '📺', 'recipes',  'youtube_imports',    5,  40, 'bronze'),
  ('Photo Logger',      'Recognize 10 meals with camera',         '📸', 'meals',    'photo_recognitions', 10,  40, 'silver'),
  ('Month Streak',      'Log meals for 30 consecutive days',      '🏆', 'streaks',  'streak_days',       30, 300, 'platinum')
ON CONFLICT (name) DO NOTHING;
