CREATE TABLE IF NOT EXISTS biometrics (
  biometric_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  recovery_score INT,
  daily_strain NUMERIC,
  stress_level INT,
  sleep_performance INT,
  hrv INT,
  resting_heart_rate INT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, recorded_at)
);

CREATE INDEX IF NOT EXISTS idx_biometrics_user_id ON biometrics(user_id);
CREATE INDEX IF NOT EXISTS idx_biometrics_recorded_at ON biometrics(recorded_at DESC);
