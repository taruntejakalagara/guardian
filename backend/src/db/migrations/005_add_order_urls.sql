ALTER TABLE recipes ADD COLUMN IF NOT EXISTS order_url TEXT;

UPDATE recipes SET order_url = CONCAT('https://www.ubereats.com/search?q=', REPLACE(name, ' ', '+')) WHERE order_url IS NULL;
