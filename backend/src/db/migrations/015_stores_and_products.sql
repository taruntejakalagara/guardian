-- ═══════════════════════════════════════════════════════════════════════════
-- 015_stores_and_products.sql — Store directory + product catalog for
-- barcode scanning and price comparison
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS stores (
  store_id     VARCHAR(50) PRIMARY KEY,
  name         VARCHAR(100) NOT NULL,
  logo_url     TEXT,
  brands       TEXT[] DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS store_products (
  product_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id     VARCHAR(50) NOT NULL REFERENCES stores(store_id),
  name         VARCHAR(255) NOT NULL,
  brand        VARCHAR(100),
  category     VARCHAR(50),
  price        NUMERIC(8,2) NOT NULL,
  unit         VARCHAR(50),
  barcode      VARCHAR(50),
  aisle        VARCHAR(100),
  shelf        VARCHAR(100),
  nutrition_score VARCHAR(2),
  ingredients_quality VARCHAR(20),
  carbon_footprint NUMERIC(4,1),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_store ON store_products (store_id);
CREATE INDEX IF NOT EXISTS idx_products_barcode ON store_products (barcode);
CREATE INDEX IF NOT EXISTS idx_products_category ON store_products (category);
CREATE INDEX IF NOT EXISTS idx_products_name ON store_products USING gin (to_tsvector('english', name));

-- ─── SEED STORES ─────────────────────────────────────────────────────────────
INSERT INTO stores (store_id, name, logo_url, brands) VALUES
  ('store_costco', 'Costco', 'https://upload.wikimedia.org/wikipedia/commons/5/59/Costco_Wholesale_logo_2010-10-26.svg', '{Kirkland Signature}'),
  ('store_traderjoes', 'Trader Joe''s', 'https://upload.wikimedia.org/wikipedia/en/e/e4/Trader_Joe%27s_logo.svg', '{Trader Joe''s}'),
  ('store_wholefoods', 'Whole Foods', 'https://upload.wikimedia.org/wikipedia/commons/a/a2/Whole_Foods_Market_logo.svg', '{365 Everyday Value}'),
  ('store_walmart', 'Walmart', 'https://upload.wikimedia.org/wikipedia/commons/c/ca/Walmart_logo.svg', '{Great Value}'),
  ('store_target', 'Target', 'https://upload.wikimedia.org/wikipedia/commons/9/9a/Target_logo.svg', '{Good & Gather,Market Pantry}'),
  ('store_aldi', 'Aldi', 'https://upload.wikimedia.org/wikipedia/commons/4/4f/Aldi_Nord_2021_logo.svg', '{Simply Nature,Specially Selected}')
ON CONFLICT (store_id) DO NOTHING;

-- ─── SEED PRODUCTS (24 items across 6 stores) ───────────────────────────────
INSERT INTO store_products (store_id, name, brand, category, price, unit, barcode, aisle, shelf, nutrition_score, ingredients_quality, carbon_footprint) VALUES
  -- Costco
  ('store_costco', 'Kirkland Signature Organic Chicken Breast', 'Kirkland Signature', 'protein', 18.99, '3 lbs', '096619211234', 'Refrigerated Section - Back Wall', 'Middle Shelf', 'B', 'Excellent', 6.5),
  ('store_costco', 'Kirkland Signature Organic Eggs', 'Kirkland Signature', 'protein', 8.99, '24 count', '096619212345', 'Refrigerated Section A', 'Top Shelf', 'A', 'Excellent', 2.1),
  ('store_costco', 'Kirkland Signature Quinoa', 'Kirkland Signature', 'grain', 12.99, '4.5 lbs', '096619213456', 'Aisle 12 - Grains & Rice', 'Middle Shelf', 'A', 'Excellent', 1.2),
  ('store_costco', 'Kirkland Signature Mixed Nuts', 'Kirkland Signature', 'snack', 16.99, '2.5 lbs', '096619214567', 'Aisle 8 - Snacks', 'Bottom Shelf', 'B', 'Good', 0.8),
  -- Trader Joe's
  ('store_traderjoes', 'Trader Joe''s Organic Avocados', 'Trader Joe''s', 'produce', 4.99, '4 pack', '051933217890', 'Produce - Front Right', 'Display Bin', 'A', 'Excellent', 0.9),
  ('store_traderjoes', 'Trader Joe''s Brown Rice', 'Trader Joe''s', 'grain', 3.49, '2 lbs', '051933218901', 'Aisle 5 - Grains', 'Top Shelf', 'A', 'Excellent', 0.5),
  ('store_traderjoes', 'Trader Joe''s Almond Butter', 'Trader Joe''s', 'spread', 6.99, '16 oz', '051933219012', 'Aisle 3 - Nut Butters', 'Middle Shelf', 'B', 'Good', 0.7),
  ('store_traderjoes', 'Trader Joe''s Frozen Broccoli', 'Trader Joe''s', 'vegetable', 1.99, '16 oz', '051933220123', 'Frozen - Aisle 7', 'Freezer Door 3', 'A', 'Excellent', 0.3),
  -- Whole Foods
  ('store_wholefoods', '365 Organic Chicken Thighs', '365 Everyday Value', 'protein', 7.99, 'lb', '099482449876', 'Meat Counter - Left Side', 'Display Case', 'B', 'Excellent', 5.2),
  ('store_wholefoods', '365 Organic Spinach', '365 Everyday Value', 'vegetable', 3.99, '10 oz', '099482450987', 'Produce - Center', 'Refrigerated Shelf 2', 'A', 'Excellent', 0.2),
  ('store_wholefoods', '365 Almond Milk', '365 Everyday Value', 'dairy', 2.99, '64 oz', '099482451098', 'Aisle 4 - Dairy Alt', 'Middle Shelf', 'B', 'Good', 0.4),
  -- Walmart
  ('store_walmart', 'Great Value Chicken Breast', 'Great Value', 'protein', 5.98, 'lb', '078742062365', 'Aisle 93 - Meat & Seafood', 'Refrigerated Case', 'C', 'Fair', 6.8),
  ('store_walmart', 'Great Value Whole Wheat Bread', 'Great Value', 'grain', 2.48, '20 oz', '078742063476', 'Aisle 18 - Bakery', 'Top Shelf', 'B', 'Good', 0.9),
  ('store_walmart', 'Great Value Greek Yogurt', 'Great Value', 'dairy', 4.98, '32 oz', '078742064587', 'Aisle 95 - Dairy', 'Middle Shelf Left', 'B', 'Good', 1.1),
  -- Target
  ('store_target', 'Good & Gather Organic Salmon', 'Good & Gather', 'protein', 12.99, 'lb', '085239812345', 'Fresh Foods - Seafood', 'Ice Display', 'A', 'Excellent', 5.5),
  ('store_target', 'Good & Gather Rolled Oats', 'Good & Gather', 'grain', 3.79, '42 oz', '085239823456', 'Aisle C8 - Cereal & Oats', 'Middle Shelf', 'A', 'Excellent', 0.4),
  ('store_target', 'Good & Gather Mixed Berries', 'Good & Gather', 'fruit', 4.99, '12 oz', '085239834567', 'Frozen - Aisle F12', 'Freezer Door 4', 'A', 'Excellent', 0.6),
  -- Aldi
  ('store_aldi', 'Simply Nature Organic Chicken', 'Simply Nature', 'protein', 6.49, 'lb', '041498234567', 'Refrigerated Section - Center', 'Display Case Bottom', 'B', 'Good', 6.2),
  ('store_aldi', 'Specially Selected Quinoa', 'Specially Selected', 'grain', 4.99, '16 oz', '041498245678', 'Aisle 3 - Grains & Pasta', 'Top Shelf Right', 'A', 'Excellent', 0.6),
  ('store_aldi', 'Simply Nature Almond Milk', 'Simply Nature', 'dairy', 2.39, '64 oz', '041498256789', 'Aisle 2 - Dairy', 'Bottom Shelf', 'B', 'Good', 0.4),
  -- Extra budget items
  ('store_walmart', 'Great Value Frozen Mixed Vegetables', 'Great Value', 'vegetable', 1.98, '16 oz', '078742075698', 'Frozen - Aisle 82', 'Freezer Door 5', 'A', 'Good', 0.3),
  ('store_aldi', 'Friendly Farms Greek Yogurt', 'Friendly Farms', 'dairy', 3.49, '32 oz', '041498267890', 'Refrigerated - Aisle 1', 'Middle Shelf', 'B', 'Good', 1.0),
  ('store_costco', 'Kirkland Signature Olive Oil', 'Kirkland Signature', 'oil', 15.99, '2L', '096619225678', 'Aisle 6 - Oils & Vinegar', 'Bottom Shelf', 'A', 'Excellent', 0.5),
  ('store_traderjoes', 'Trader Joe''s Cauliflower Gnocchi', 'Trader Joe''s', 'frozen', 2.99, '12 oz', '051933231234', 'Frozen - Aisle 9', 'Freezer Section B', 'A', 'Good', 0.4)
ON CONFLICT DO NOTHING;
