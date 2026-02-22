INSERT INTO users (user_id, email, password_hash, name, created_at)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'demo@test.com',
  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'Demo User',
  NOW()
) ON CONFLICT DO NOTHING;

INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, inventory_tags) VALUES
('11111111-1111-1111-1111-111111111111', 'Spiced Lentil Bowl', 'indian', 'basic', 4.50, 15, 25, 2, ARRAY['comfort', 'energy-boost'], ARRAY['vegetarian', 'vegan'], ARRAY['convenience', 'grocery']),
('22222222-2222-2222-2222-222222222222', 'Chicken Stir-Fry', 'chinese', 'basic', 6.00, 10, 15, 2, ARRAY['quick', 'protein-rich'], ARRAY['gluten-free'], ARRAY['convenience', 'grocery']),
('33333333-3333-3333-3333-333333333333', 'Pasta Primavera', 'italian', 'standard', 8.50, 15, 20, 2, ARRAY['comfort'], ARRAY['vegetarian'], ARRAY['grocery']),
('44444444-4444-4444-4444-444444444444', 'Grilled Salmon', 'american', 'premium', 15.00, 10, 20, 2, ARRAY['energy-boost', 'focus'], ARRAY['gluten-free', 'keto'], ARRAY['grocery']),
('55555555-5555-5555-5555-555555555555', 'Veggie Tacos', 'mexican', 'basic', 5.50, 10, 10, 2, ARRAY['quick', 'comfort'], ARRAY['vegetarian'], ARRAY['convenience', 'grocery']),
('66666666-6666-6666-6666-666666666666', 'Greek Salad Bowl', 'mediterranean', 'basic', 6.50, 15, 0, 2, ARRAY['light', 'energy-boost'], ARRAY['vegetarian', 'gluten-free'], ARRAY['convenience', 'grocery']);

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional) VALUES
('11111111-1111-1111-1111-111111111111', 'Red lentils', 1, 'cup', false),
('11111111-1111-1111-1111-111111111111', 'Cumin', 1, 'tsp', false),
('11111111-1111-1111-1111-111111111111', 'Turmeric', 0.5, 'tsp', false),
('11111111-1111-1111-1111-111111111111', 'Coconut milk', 0.5, 'cup', true),
('22222222-2222-2222-2222-222222222222', 'Chicken breast', 200, 'g', false),
('22222222-2222-2222-2222-222222222222', 'Mixed vegetables', 2, 'cups', false),
('22222222-2222-2222-2222-222222222222', 'Soy sauce', 2, 'tbsp', false),
('33333333-3333-3333-3333-333333333333', 'Pasta', 200, 'g', false),
('33333333-3333-3333-3333-333333333333', 'Bell peppers', 2, 'whole', false),
('33333333-3333-3333-3333-333333333333', 'Olive oil', 2, 'tbsp', false);

INSERT INTO budgets (user_id, month_year, food_allocated, food_spent)
VALUES ('00000000-0000-0000-0000-000000000001', DATE_TRUNC('month', NOW()), 400.00, 50.00)
ON CONFLICT DO NOTHING;
