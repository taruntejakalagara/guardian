-- ═══════════════════════════════════════════════════════════════════════════
-- 013_workouts.sql — Workout & fitness tracking system
-- Ported from health repo's workout_models.py → PostgreSQL
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── EXERCISES (library of 200+ seeded exercises) ───────────────────────────
CREATE TABLE IF NOT EXISTS exercises (
  exercise_id       UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  name              VARCHAR(255) NOT NULL UNIQUE,
  muscle_group      VARCHAR(50)  NOT NULL,
  secondary_muscles TEXT[]       DEFAULT '{}',
  equipment         VARCHAR(50)  NOT NULL DEFAULT 'bodyweight',
  difficulty        VARCHAR(20)  NOT NULL DEFAULT 'beginner' CHECK (difficulty IN ('beginner','intermediate','advanced')),
  category          VARCHAR(20)  NOT NULL DEFAULT 'compound' CHECK (category IN ('compound','isolation','cardio','stretch','plyometric')),
  instructions      TEXT         NOT NULL DEFAULT '',
  common_mistakes   TEXT         DEFAULT '',
  video_url         TEXT,
  calories_per_min  NUMERIC(5,2) DEFAULT 5.0,
  tags              TEXT[]       DEFAULT '{}',
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exercises_muscle ON exercises (muscle_group);
CREATE INDEX IF NOT EXISTS idx_exercises_equipment ON exercises (equipment);
CREATE INDEX IF NOT EXISTS idx_exercises_difficulty ON exercises (difficulty);

-- ─── WORKOUT TEMPLATES ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS workout_templates (
  template_id       UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  name              VARCHAR(255) NOT NULL,
  description       TEXT         DEFAULT '',
  workout_type      VARCHAR(30)  NOT NULL DEFAULT 'full_body',
  difficulty        VARCHAR(20)  NOT NULL DEFAULT 'beginner',
  estimated_duration_min INT     DEFAULT 45,
  target_muscles    TEXT[]       DEFAULT '{}',
  icon              VARCHAR(10)  DEFAULT '💪',
  color             VARCHAR(7)   DEFAULT '#6366F1',
  sort_order        INT          DEFAULT 0,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ─── TEMPLATE EXERCISES (join table with ordering) ──────────────────────────
CREATE TABLE IF NOT EXISTS template_exercises (
  id                SERIAL       PRIMARY KEY,
  template_id       UUID         NOT NULL REFERENCES workout_templates(template_id) ON DELETE CASCADE,
  exercise_id       UUID         NOT NULL REFERENCES exercises(exercise_id) ON DELETE CASCADE,
  sort_order        INT          NOT NULL DEFAULT 0,
  default_sets      INT          NOT NULL DEFAULT 3,
  default_reps      VARCHAR(20)  DEFAULT '10',
  default_weight_kg NUMERIC(6,2) DEFAULT 0,
  rest_seconds      INT          DEFAULT 90,
  notes             TEXT,
  is_superset       BOOLEAN      DEFAULT FALSE,
  superset_group    INT
);

CREATE INDEX IF NOT EXISTS idx_template_exercises_tmpl ON template_exercises (template_id);

-- ─── TRAINING PLANS ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS training_plans (
  plan_id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  name              VARCHAR(255) NOT NULL,
  plan_type         VARCHAR(30)  NOT NULL DEFAULT 'full_body',
  days_per_week     INT          NOT NULL DEFAULT 3,
  schedule          JSONB        NOT NULL DEFAULT '[]',
  is_active         BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_training_plans_user ON training_plans (user_id);
CREATE INDEX IF NOT EXISTS idx_training_plans_active ON training_plans (user_id, is_active) WHERE is_active = TRUE;

-- ─── WORKOUT SESSIONS ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS workout_sessions (
  session_id        UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  template_id       UUID         REFERENCES workout_templates(template_id),
  plan_id           UUID         REFERENCES training_plans(plan_id),
  started_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  completed_at      TIMESTAMPTZ,
  duration_min      INT,
  total_volume_kg   NUMERIC(10,2) DEFAULT 0,
  estimated_calories INT         DEFAULT 0,
  mood_before       VARCHAR(20),
  mood_after        VARCHAR(20),
  rating            INT          CHECK (rating >= 1 AND rating <= 5),
  notes             TEXT,
  exercises         JSONB        NOT NULL DEFAULT '[]',
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON workout_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user_date ON workout_sessions (user_id, started_at DESC);

-- ─── PERSONAL RECORDS ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS personal_records (
  record_id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  exercise_id       UUID         NOT NULL REFERENCES exercises(exercise_id) ON DELETE CASCADE,
  exercise_name     VARCHAR(255) NOT NULL,
  record_type       VARCHAR(30)  NOT NULL CHECK (record_type IN ('max_weight','max_reps','max_volume','longest_duration')),
  value             NUMERIC(10,2) NOT NULL,
  previous_value    NUMERIC(10,2),
  session_id        UUID         REFERENCES workout_sessions(session_id),
  achieved_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pr_user ON personal_records (user_id);
CREATE INDEX IF NOT EXISTS idx_pr_exercise ON personal_records (user_id, exercise_id);

-- ─── BODY METRICS ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS body_metrics (
  metric_id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  weight_kg         NUMERIC(6,2),
  body_fat_pct      NUMERIC(5,2),
  muscle_mass_kg    NUMERIC(6,2),
  waist_cm          NUMERIC(5,1),
  chest_cm          NUMERIC(5,1),
  arm_cm            NUMERIC(5,1),
  thigh_cm          NUMERIC(5,1),
  measured_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_body_metrics_user ON body_metrics (user_id, measured_at DESC);

-- ─── FITNESS GOALS ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fitness_goals (
  goal_id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  goal_type         VARCHAR(30)  NOT NULL DEFAULT 'general',
  title             VARCHAR(255) NOT NULL,
  target_value      NUMERIC(10,2) NOT NULL,
  target_unit       VARCHAR(30)  NOT NULL,
  current_value     NUMERIC(10,2) NOT NULL DEFAULT 0,
  deadline          TIMESTAMPTZ,
  status            VARCHAR(20)  NOT NULL DEFAULT 'active' CHECK (status IN ('active','achieved','abandoned')),
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fitness_goals_user ON fitness_goals (user_id);
