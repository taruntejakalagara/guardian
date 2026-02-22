-- This seeds sample data for pilot users to show instant value

-- Function to check if user needs sample data
CREATE OR REPLACE FUNCTION seed_pilot_sample_data(target_user_id UUID)
RETURNS void AS $$
DECLARE
  user_budget_id UUID;
BEGIN
  -- Only seed if user has no pantry items (new user)
  IF NOT EXISTS (SELECT 1 FROM pantry WHERE user_id = target_user_id) THEN
    
    -- Get the user's budget_id
    SELECT budget_id INTO user_budget_id 
    FROM budgets 
    WHERE user_id = target_user_id 
    ORDER BY month_year DESC 
    LIMIT 1;
    
    -- 1. Add common pantry staples
    INSERT INTO pantry (user_id, ingredient_name, quantity, unit) VALUES
      (target_user_id, 'Rice', 2, 'cups'),
      (target_user_id, 'Eggs', 6, 'pieces'),
      (target_user_id, 'Olive Oil', 1, 'bottle'),
      (target_user_id, 'Onions', 3, 'pieces'),
      (target_user_id, 'Garlic', 1, 'bulb'),
      (target_user_id, 'Salt', 1, 'container'),
      (target_user_id, 'Black Pepper', 1, 'container'),
      (target_user_id, 'Tomatoes', 4, 'pieces');
    
    -- 2. Add current biometric data
    INSERT INTO biometrics (
      user_id, recovery_score, daily_strain, stress_level, 
      sleep_performance, hrv, resting_heart_rate, recorded_at
    ) VALUES
      (target_user_id, 65, 12, 55, 72, 58, 65, NOW()),
      (target_user_id, 72, 10, 45, 78, 62, 63, NOW() - INTERVAL '1 day'),
      (target_user_id, 58, 15, 68, 65, 52, 68, NOW() - INTERVAL '2 days')
    ON CONFLICT (user_id, recorded_at) DO NOTHING;
    
    -- 3. Add sample meal history (last 2 days) - only if budget exists
    IF user_budget_id IS NOT NULL THEN
      INSERT INTO transactions (user_id, budget_id, meal_name, amount, tier, logged_at) VALUES
        (target_user_id, user_budget_id, 'Chicken Tacos', 12.00, 'standard', NOW() - INTERVAL '1 day'),
        (target_user_id, user_budget_id, 'Spaghetti Carbonara', 8.50, 'basic', NOW() - INTERVAL '2 days');
    END IF;
    
    -- 4. Update budget with spent amount
    UPDATE budgets 
    SET food_spent = 20.50 
    WHERE user_id = target_user_id 
    AND month_year = DATE_TRUNC('month', NOW());
    
  END IF;
END;
$$ LANGUAGE plpgsql;
