-- ═══════════════════════════════════════════════════════════════════════════
-- 002_seed_recipes.sql — Seed 20 core recipes across 5 cuisines
-- Covers: basic / standard / premium tiers
-- Mood tags: stress-relief, recovery, energy-boost, comfort, light, post-workout
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── HELPER: We use a DO block so we can reference generated UUIDs ──────────

DO $$
DECLARE
  -- Nigerian
  r_jollof        UUID := gen_random_uuid();
  r_egusi         UUID := gen_random_uuid();
  r_pounded_yam   UUID := gen_random_uuid();
  r_chin_chin     UUID := gen_random_uuid();

  -- Indian
  r_dal           UUID := gen_random_uuid();
  r_chicken_curry UUID := gen_random_uuid();
  r_biryani       UUID := gen_random_uuid();
  r_masala_oats   UUID := gen_random_uuid();

  -- Mexican
  r_bean_tacos    UUID := gen_random_uuid();
  r_chicken_tacos UUID := gen_random_uuid();
  r_enchiladas    UUID := gen_random_uuid();
  r_guacamole     UUID := gen_random_uuid();

  -- American
  r_egg_bowl      UUID := gen_random_uuid();
  r_grilled_chkn  UUID := gen_random_uuid();
  r_mac_cheese    UUID := gen_random_uuid();
  r_oatmeal       UUID := gen_random_uuid();

  -- Italian
  r_pasta_prim    UUID := gen_random_uuid();
  r_lentil_soup   UUID := gen_random_uuid();
  r_grilled_salm  UUID := gen_random_uuid();
  r_risotto       UUID := gen_random_uuid();
BEGIN

-- ─────────────────────────────────────────────────────────────────────────────
-- NIGERIAN RECIPES
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Lentil & Egg Bowl (BASIC – stress-relief, recovery)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_egg_bowl, 'Lentil & Egg Bowl', 'American', 'basic', 3.50, 5, 15, 1,
  ARRAY['stress-relief','recovery'],
  ARRAY['vegetarian'],
  '{"calories":380,"protein_g":22,"carbs_g":42,"fat_g":12}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_egg_bowl, 'Lentils',        1,   'cup',  FALSE),
  (r_egg_bowl, 'Eggs',           2,   'unit', FALSE),
  (r_egg_bowl, 'Spinach',        1,   'cup',  FALSE),
  (r_egg_bowl, 'Olive Oil',      1,   'tbsp', FALSE),
  (r_egg_bowl, 'Salt',           0.5, 'tsp',  FALSE),
  (r_egg_bowl, 'Garlic',         2,   'clove',TRUE);

-- 2. Jollof Rice (STANDARD – comfort, energy-boost)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_jollof, 'Jollof Rice', 'Nigerian', 'standard', 7.20, 15, 35, 2,
  ARRAY['comfort','energy-boost'],
  ARRAY[]::text[],
  '{"calories":520,"protein_g":12,"carbs_g":88,"fat_g":14}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_jollof, 'Rice',            2,   'cup',  FALSE),
  (r_jollof, 'Tomatoes',        3,   'unit', FALSE),
  (r_jollof, 'Onion',           1,   'unit', FALSE),
  (r_jollof, 'Bell Pepper',     1,   'unit', FALSE),
  (r_jollof, 'Chicken Broth',   2,   'cup',  FALSE),
  (r_jollof, 'Vegetable Oil',   2,   'tbsp', FALSE),
  (r_jollof, 'Scotch Bonnet',   1,   'unit', TRUE),
  (r_jollof, 'Salt',            1,   'tsp',  FALSE);

-- 3. Egusi Soup (STANDARD – recovery, comfort)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_egusi, 'Egusi Soup', 'Nigerian', 'standard', 8.50, 10, 40, 2,
  ARRAY['recovery','comfort'],
  ARRAY[]::text[],
  '{"calories":440,"protein_g":28,"carbs_g":18,"fat_g":30}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_egusi,  'Egusi Seeds',     1,   'cup',  FALSE),
  (r_egusi,  'Spinach',         2,   'cup',  FALSE),
  (r_egusi,  'Palm Oil',        2,   'tbsp', FALSE),
  (r_egusi,  'Onion',           0.5, 'unit', FALSE),
  (r_egusi,  'Chicken',         0.5, 'kg',   TRUE),
  (r_egusi,  'Crayfish',        2,   'tbsp', TRUE),
  (r_egusi,  'Salt',            1,   'tsp',  FALSE);

-- 4. Pounded Yam & Vegetable Stew (PREMIUM – comfort, recovery)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_pounded_yam, 'Pounded Yam & Vegetable Stew', 'Nigerian', 'premium', 12.80, 20, 45, 2,
  ARRAY['comfort','recovery'],
  ARRAY[]::text[],
  '{"calories":580,"protein_g":24,"carbs_g":72,"fat_g":22}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_pounded_yam, 'Yam',              1,   'kg',   FALSE),
  (r_pounded_yam, 'Beef',             0.5, 'kg',   FALSE),
  (r_pounded_yam, 'Carrots',          2,   'unit', FALSE),
  (r_pounded_yam, 'Bell Pepper',      2,   'unit', FALSE),
  (r_pounded_yam, 'Onion',            1,   'unit', FALSE),
  (r_pounded_yam, 'Palm Oil',         3,   'tbsp', FALSE),
  (r_pounded_yam, 'Stock Cube',       2,   'unit', FALSE),
  (r_pounded_yam, 'Salt',             1,   'tsp',  FALSE);

-- 5. Chin Chin (BASIC – light, energy-boost)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_chin_chin, 'Chin Chin Snack', 'Nigerian', 'basic', 2.80, 15, 20, 4,
  ARRAY['light','energy-boost'],
  ARRAY['vegetarian'],
  '{"calories":220,"protein_g":4,"carbs_g":34,"fat_g":8}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_chin_chin, 'Flour',        2,   'cup',  FALSE),
  (r_chin_chin, 'Eggs',         1,   'unit', FALSE),
  (r_chin_chin, 'Sugar',        0.5, 'cup',  FALSE),
  (r_chin_chin, 'Milk',         0.5, 'cup',  FALSE),
  (r_chin_chin, 'Butter',       2,   'tbsp', FALSE),
  (r_chin_chin, 'Nutmeg',       0.25,'tsp',  TRUE);

-- ─────────────────────────────────────────────────────────────────────────────
-- INDIAN RECIPES
-- ─────────────────────────────────────────────────────────────────────────────

-- 6. Masala Oats (BASIC – stress-relief, light)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_masala_oats, 'Masala Oats', 'Indian', 'basic', 2.20, 2, 10, 1,
  ARRAY['stress-relief','light'],
  ARRAY['vegetarian'],
  '{"calories":260,"protein_g":8,"carbs_g":40,"fat_g":7}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_masala_oats, 'Oats',           1,   'cup',  FALSE),
  (r_masala_oats, 'Milk',           1,   'cup',  FALSE),
  (r_masala_oats, 'Cumin',          0.5, 'tsp',  FALSE),
  (r_masala_oats, 'Turmeric',       0.25,'tsp',  FALSE),
  (r_masala_oats, 'Ghee',           1,   'tbsp', FALSE),
  (r_masala_oats, 'Green Chili',    1,   'unit', TRUE);

-- 7. Dal (Lentil Curry) (BASIC – recovery, stress-relief)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_dal, 'Dal (Lentil Curry)', 'Indian', 'basic', 3.10, 5, 30, 2,
  ARRAY['recovery','stress-relief'],
  ARRAY['vegetarian','vegan'],
  '{"calories":290,"protein_g":18,"carbs_g":44,"fat_g":6}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_dal, 'Red Lentils',     1.5, 'cup',  FALSE),
  (r_dal, 'Onion',           0.5, 'unit', FALSE),
  (r_dal, 'Tomatoes',        1,   'unit', FALSE),
  (r_dal, 'Garlic',          3,   'clove',FALSE),
  (r_dal, 'Turmeric',        0.5, 'tsp',  FALSE),
  (r_dal, 'Cumin',           1,   'tsp',  FALSE),
  (r_dal, 'Vegetable Oil',   1,   'tbsp', FALSE),
  (r_dal, 'Salt',            0.5, 'tsp',  FALSE);

-- 8. Chicken Curry (STANDARD – comfort, recovery)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_chicken_curry, 'Chicken Curry', 'Indian', 'standard', 9.40, 15, 35, 2,
  ARRAY['comfort','recovery'],
  ARRAY[]::text[],
  '{"calories":460,"protein_g":34,"carbs_g":22,"fat_g":26}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_chicken_curry, 'Chicken',       0.5, 'kg',   FALSE),
  (r_chicken_curry, 'Onion',         1,   'unit', FALSE),
  (r_chicken_curry, 'Tomatoes',      2,   'unit', FALSE),
  (r_chicken_curry, 'Garlic',        4,   'clove',FALSE),
  (r_chicken_curry, 'Ginger',        1,   'tbsp', FALSE),
  (r_chicken_curry, 'Coconut Milk',  0.5, 'cup',  FALSE),
  (r_chicken_curry, 'Curry Powder',  2,   'tbsp', FALSE),
  (r_chicken_curry, 'Vegetable Oil', 2,   'tbsp', FALSE),
  (r_chicken_curry, 'Salt',          1,   'tsp',  FALSE);

-- 9. Chicken Biryani (PREMIUM – comfort, energy-boost)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_biryani, 'Chicken Biryani', 'Indian', 'premium', 13.50, 25, 50, 2,
  ARRAY['comfort','energy-boost'],
  ARRAY[]::text[],
  '{"calories":620,"protein_g":36,"carbs_g":78,"fat_g":20}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_biryani, 'Basmati Rice',   2,   'cup',  FALSE),
  (r_biryani, 'Chicken',        0.5, 'kg',   FALSE),
  (r_biryani, 'Onion',          1,   'unit', FALSE),
  (r_biryani, 'Tomatoes',       2,   'unit', FALSE),
  (r_biryani, 'Saffron',        1,   'pinch',TRUE),
  (r_biryani, 'Yogurt',         0.5, 'cup',  FALSE),
  (r_biryani, 'Ghee',           3,   'tbsp', FALSE),
  (r_biryani, 'Biryani Spice',  2,   'tbsp', FALSE),
  (r_biryani, 'Salt',           1,   'tsp',  FALSE);

-- ─────────────────────────────────────────────────────────────────────────────
-- MEXICAN RECIPES
-- ─────────────────────────────────────────────────────────────────────────────

-- 10. Bean Tacos (BASIC – light, stress-relief)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_bean_tacos, 'Bean Tacos', 'Mexican', 'basic', 3.80, 10, 10, 2,
  ARRAY['light','stress-relief'],
  ARRAY['vegetarian'],
  '{"calories":320,"protein_g":12,"carbs_g":48,"fat_g":8}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_bean_tacos, 'Black Beans',    1,   'cup',  FALSE),
  (r_bean_tacos, 'Corn Tortillas', 4,   'unit', FALSE),
  (r_bean_tacos, 'Lettuce',        1,   'cup',  FALSE),
  (r_bean_tacos, 'Tomatoes',       1,   'unit', FALSE),
  (r_bean_tacos, 'Cheese',         0.5, 'cup',  TRUE),
  (r_bean_tacos, 'Cumin',          1,   'tsp',  FALSE),
  (r_bean_tacos, 'Salt',           0.5, 'tsp',  FALSE);

-- 11. Chicken Tacos (STANDARD – energy-boost, post-workout)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_chicken_tacos, 'Grilled Chicken Tacos', 'Mexican', 'standard', 8.90, 15, 20, 2,
  ARRAY['energy-boost','post-workout'],
  ARRAY[]::text[],
  '{"calories":480,"protein_g":38,"carbs_g":36,"fat_g":16}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_chicken_tacos, 'Chicken',        0.4, 'kg',   FALSE),
  (r_chicken_tacos, 'Corn Tortillas', 4,   'unit', FALSE),
  (r_chicken_tacos, 'Lime',           2,   'unit', FALSE),
  (r_chicken_tacos, 'Cilantro',       0.5, 'cup',  FALSE),
  (r_chicken_tacos, 'Onion',          0.5, 'unit', FALSE),
  (r_chicken_tacos, 'Chili Powder',   1,   'tbsp', FALSE),
  (r_chicken_tacos, 'Olive Oil',      1,   'tbsp', FALSE),
  (r_chicken_tacos, 'Salt',           0.5, 'tsp',  FALSE);

-- 12. Chicken Enchiladas (PREMIUM – comfort, recovery)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_enchiladas, 'Chicken Enchiladas', 'Mexican', 'premium', 14.20, 30, 30, 2,
  ARRAY['comfort','recovery'],
  ARRAY[]::text[],
  '{"calories":580,"protein_g":32,"carbs_g":52,"fat_g":28}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_enchiladas, 'Chicken',         0.4, 'kg',   FALSE),
  (r_enchiladas, 'Flour Tortillas', 6,   'unit', FALSE),
  (r_enchiladas, 'Cheese',          1,   'cup',  FALSE),
  (r_enchiladas, 'Enchilada Sauce', 1,   'cup',  FALSE),
  (r_enchiladas, 'Onion',           0.5, 'unit', FALSE),
  (r_enchiladas, 'Bell Pepper',     1,   'unit', FALSE),
  (r_enchiladas, 'Sour Cream',      0.5, 'cup',  TRUE),
  (r_enchiladas, 'Salt',            0.5, 'tsp',  FALSE);

-- 13. Guacamole (BASIC – light, stress-relief)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_guacamole, 'Fresh Guacamole', 'Mexican', 'basic', 4.20, 10, 0, 2,
  ARRAY['light','stress-relief'],
  ARRAY['vegetarian','vegan'],
  '{"calories":240,"protein_g":3,"carbs_g":14,"fat_g":20}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_guacamole, 'Avocado',     3,   'unit', FALSE),
  (r_guacamole, 'Lime',        1,   'unit', FALSE),
  (r_guacamole, 'Onion',       0.25,'unit', FALSE),
  (r_guacamole, 'Tomatoes',    1,   'unit', FALSE),
  (r_guacamole, 'Cilantro',    0.25,'cup',  FALSE),
  (r_guacamole, 'Garlic',      1,   'clove',TRUE),
  (r_guacamole, 'Salt',        0.5, 'tsp',  FALSE);

-- ─────────────────────────────────────────────────────────────────────────────
-- AMERICAN RECIPES
-- ─────────────────────────────────────────────────────────────────────────────

-- 14. Oatmeal with Fruits (BASIC – stress-relief, light)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_oatmeal, 'Oatmeal with Fruits', 'American', 'basic', 2.60, 2, 8, 1,
  ARRAY['stress-relief','light'],
  ARRAY['vegetarian'],
  '{"calories":280,"protein_g":7,"carbs_g":48,"fat_g":6}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_oatmeal, 'Oats',         1,   'cup',  FALSE),
  (r_oatmeal, 'Milk',         1,   'cup',  FALSE),
  (r_oatmeal, 'Banana',       1,   'unit', FALSE),
  (r_oatmeal, 'Honey',        1,   'tbsp', TRUE),
  (r_oatmeal, 'Blueberries',  0.5, 'cup',  TRUE);

-- 15. Grilled Chicken Salad (STANDARD – post-workout, recovery)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_grilled_chkn, 'Grilled Chicken Salad', 'American', 'standard', 7.80, 10, 15, 1,
  ARRAY['post-workout','recovery'],
  ARRAY[]::text[],
  '{"calories":380,"protein_g":42,"carbs_g":12,"fat_g":18}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_grilled_chkn, 'Chicken',      0.3, 'kg',   FALSE),
  (r_grilled_chkn, 'Lettuce',      2,   'cup',  FALSE),
  (r_grilled_chkn, 'Tomatoes',     1,   'unit', FALSE),
  (r_grilled_chkn, 'Cucumber',     0.5, 'unit', FALSE),
  (r_grilled_chkn, 'Olive Oil',    2,   'tbsp', FALSE),
  (r_grilled_chkn, 'Lemon',        1,   'unit', FALSE),
  (r_grilled_chkn, 'Salt',         0.5, 'tsp',  FALSE);

-- 16. Mac & Cheese (PREMIUM – comfort, energy-boost)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_mac_cheese, 'Creamy Mac & Cheese', 'American', 'premium', 11.50, 10, 25, 2,
  ARRAY['comfort','energy-boost'],
  ARRAY['vegetarian'],
  '{"calories":540,"protein_g":18,"carbs_g":62,"fat_g":24}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_mac_cheese, 'Elbow Pasta',  2,   'cup',  FALSE),
  (r_mac_cheese, 'Cheese',       1.5, 'cup',  FALSE),
  (r_mac_cheese, 'Milk',         1,   'cup',  FALSE),
  (r_mac_cheese, 'Butter',       2,   'tbsp', FALSE),
  (r_mac_cheese, 'Flour',        2,   'tbsp', FALSE),
  (r_mac_cheese, 'Mustard',      1,   'tsp',  TRUE),
  (r_mac_cheese, 'Salt',         0.5, 'tsp',  FALSE);

-- ─────────────────────────────────────────────────────────────────────────────
-- ITALIAN RECIPES
-- ─────────────────────────────────────────────────────────────────────────────

-- 17. Pasta Primavera (STANDARD – light, energy-boost)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_pasta_prim, 'Pasta Primavera', 'Italian', 'standard', 6.90, 10, 20, 2,
  ARRAY['light','energy-boost'],
  ARRAY['vegetarian'],
  '{"calories":420,"protein_g":14,"carbs_g":64,"fat_g":12}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_pasta_prim, 'Penne Pasta',   2,   'cup',  FALSE),
  (r_pasta_prim, 'Bell Pepper',   1,   'unit', FALSE),
  (r_pasta_prim, 'Zucchini',      1,   'unit', FALSE),
  (r_pasta_prim, 'Tomatoes',      2,   'unit', FALSE),
  (r_pasta_prim, 'Garlic',        3,   'clove',FALSE),
  (r_pasta_prim, 'Olive Oil',     2,   'tbsp', FALSE),
  (r_pasta_prim, 'Parmesan',      0.5, 'cup',  TRUE),
  (r_pasta_prim, 'Salt',          0.5, 'tsp',  FALSE);

-- 18. Lentil Soup (BASIC – recovery, stress-relief)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_lentil_soup, 'Italian Lentil Soup', 'Italian', 'basic', 3.20, 10, 40, 2,
  ARRAY['recovery','stress-relief'],
  ARRAY['vegetarian','vegan'],
  '{"calories":310,"protein_g":20,"carbs_g":46,"fat_g":6}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_lentil_soup, 'Lentils',      1.5, 'cup',  FALSE),
  (r_lentil_soup, 'Carrots',      2,   'unit', FALSE),
  (r_lentil_soup, 'Onion',        1,   'unit', FALSE),
  (r_lentil_soup, 'Garlic',       3,   'clove',FALSE),
  (r_lentil_soup, 'Tomatoes',     2,   'unit', FALSE),
  (r_lentil_soup, 'Olive Oil',    2,   'tbsp', FALSE),
  (r_lentil_soup, 'Cumin',        1,   'tsp',  FALSE),
  (r_lentil_soup, 'Salt',         0.5, 'tsp',  FALSE);

-- 19. Grilled Salmon (PREMIUM – post-workout, recovery)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_grilled_salm, 'Grilled Salmon with Risotto', 'Italian', 'premium', 16.40, 15, 30, 1,
  ARRAY['post-workout','recovery'],
  ARRAY[]::text[],
  '{"calories":620,"protein_g":48,"carbs_g":42,"fat_g":28}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_grilled_salm, 'Salmon Fillet', 0.4, 'kg',   FALSE),
  (r_grilled_salm, 'Arborio Rice',  1,   'cup',  FALSE),
  (r_grilled_salm, 'Onion',         0.5, 'unit', FALSE),
  (r_grilled_salm, 'Parmesan',      0.5, 'cup',  FALSE),
  (r_grilled_salm, 'Butter',        2,   'tbsp', FALSE),
  (r_grilled_salm, 'Olive Oil',     2,   'tbsp', FALSE),
  (r_grilled_salm, 'Lemon',         1,   'unit', FALSE),
  (r_grilled_salm, 'Salt',          0.5, 'tsp',  FALSE);

-- 20. Mushroom Risotto (STANDARD – comfort, stress-relief)
INSERT INTO recipes (recipe_id, name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings, mood_tags, dietary_tags, nutritional_info)
VALUES (r_risotto, 'Mushroom Risotto', 'Italian', 'standard', 8.10, 10, 35, 2,
  ARRAY['comfort','stress-relief'],
  ARRAY['vegetarian'],
  '{"calories":440,"protein_g":10,"carbs_g":68,"fat_g":14}');

INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
VALUES
  (r_risotto, 'Arborio Rice',   1.5, 'cup',  FALSE),
  (r_risotto, 'Mushrooms',      0.3, 'kg',   FALSE),
  (r_risotto, 'Onion',          0.5, 'unit', FALSE),
  (r_risotto, 'Vegetable Broth',4,   'cup',  FALSE),
  (r_risotto, 'Parmesan',       0.5, 'cup',  FALSE),
  (r_risotto, 'Butter',         2,   'tbsp', FALSE),
  (r_risotto, 'Olive Oil',      1,   'tbsp', FALSE),
  (r_risotto, 'Salt',           0.5, 'tsp',  FALSE);

END $$;
