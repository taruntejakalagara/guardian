-- ═══════════════════════════════════════════════════════════════════════════════
-- 002_add_inventory_tags.sql
-- Adds the inventory_tags column that the Workplace Guardian trigger reads.
--
-- inventory_tags values:
--   'convenience'   — items assemblable from a gas station / corner store
--   'grocery'       — standard supermarket staples (default for most recipes)
--   'specialty'     — requires a specialty / ethnic grocery
--
-- The Workplace Trigger query filters: 'convenience' = ANY(inventory_tags)
-- ═══════════════════════════════════════════════════════════════════════════════

-- 1. Add column with a safe default so existing rows don't break
ALTER TABLE recipes
  ADD COLUMN IF NOT EXISTS inventory_tags TEXT[] NOT NULL DEFAULT '{grocery}';

-- 2. GIN index — same pattern as mood_tags / dietary_tags
CREATE INDEX IF NOT EXISTS idx_recipes_inventory_tags
  ON recipes USING GIN (inventory_tags);

-- 3. Seed: tag the 6 cheapest basic-tier recipes as 'convenience'.
--    These are the recipes the Workplace Trigger will surface when the user
--    is at the office between 09:00–17:00.
UPDATE recipes
SET inventory_tags = ARRAY['convenience', 'grocery']
WHERE recipe_id IN (
  SELECT recipe_id
  FROM   recipes
  WHERE  tier = 'basic'
  ORDER BY estimated_cost ASC
  LIMIT  6
);
