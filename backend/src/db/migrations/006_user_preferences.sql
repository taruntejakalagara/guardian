ALTER TABLE users ADD COLUMN IF NOT EXISTS cuisine_preferences JSONB DEFAULT '[]';
ALTER TABLE users ADD COLUMN IF NOT EXISTS meat_preferences JSONB DEFAULT '[]';
ALTER TABLE users ADD COLUMN IF NOT EXISTS fitness_goals JSONB DEFAULT '[]';
ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_complete BOOLEAN DEFAULT false;

-- Remove old columns if they exist
ALTER TABLE users DROP COLUMN IF EXISTS meat_preference;
ALTER TABLE users DROP COLUMN IF EXISTS fitness_goal;
