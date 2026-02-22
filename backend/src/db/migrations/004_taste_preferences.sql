ALTER TABLE users ADD COLUMN IF NOT EXISTS taste_preferences JSONB DEFAULT '{"spicy": 5, "umami": 5, "sweet": 5, "sour": 5, "salty": 5, "bitter": 3}'::jsonb;

CREATE TABLE IF NOT EXISTS meal_history (
  history_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  dish_name VARCHAR(255) NOT NULL,
  cuisine VARCHAR(100),
  flavor_profile JSONB,
  eaten_at TIMESTAMP DEFAULT NOW(),
  location_lat DECIMAL(10, 8),
  location_lng DECIMAL(11, 8),
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_meal_history_user ON meal_history(user_id);
CREATE INDEX idx_meal_history_eaten_at ON meal_history(eaten_at DESC);
