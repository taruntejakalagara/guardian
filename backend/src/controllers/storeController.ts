import { Request, Response } from 'express';
import pool from '../db/pool';
import { AppError } from '../middleware/errorHandler';

// ═══════════════════════════════════════════════════════════════════════════
// STORE CONTROLLER
// Store discovery, product search, barcode scanning, price comparison
// ═══════════════════════════════════════════════════════════════════════════

// ─── GET ALL STORES ──────────────────────────────────────────────────────────
export async function getStores(req: Request, res: Response): Promise<void> {
  const result = await pool.query(
    `SELECT s.store_id, s.name, s.logo_url, s.brands,
       (SELECT COUNT(*) FROM store_products sp WHERE sp.store_id = s.store_id) as product_count
     FROM stores s ORDER BY s.name`
  );

  res.status(200).json({ stores: result.rows });
}

// ─── GET STORE PRODUCTS ──────────────────────────────────────────────────────
export async function getStoreProducts(req: Request, res: Response): Promise<void> {
  const { storeId } = req.params;
  const category = req.query.category as string;
  const search = req.query.search as string;
  const sortBy = req.query.sort as string || 'name';
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);

  let query = `SELECT * FROM store_products WHERE store_id = $1`;
  const params: any[] = [storeId];

  if (category) {
    params.push(category);
    query += ` AND category = $${params.length}`;
  }

  if (search) {
    params.push(`%${search}%`);
    query += ` AND (name ILIKE $${params.length} OR brand ILIKE $${params.length})`;
  }

  // Sort
  const sortMap: Record<string, string> = {
    name: 'name ASC',
    price_asc: 'price ASC',
    price_desc: 'price DESC',
    nutrition: "nutrition_score ASC",
    carbon: 'carbon_footprint ASC',
  };
  query += ` ORDER BY ${sortMap[sortBy] || 'name ASC'}`;
  query += ` LIMIT $${params.length + 1}`;
  params.push(limit);

  const result = await pool.query(query, params);
  res.status(200).json({ products: result.rows });
}

// ─── BARCODE LOOKUP ──────────────────────────────────────────────────────────
export async function lookupBarcode(req: Request, res: Response): Promise<void> {
  const { barcode } = req.params;

  if (!barcode || barcode.length < 8) {
    throw new AppError('Valid barcode required (8+ digits)', 400);
  }

  const result = await pool.query(
    `SELECT sp.*, s.name as store_name, s.logo_url as store_logo
     FROM store_products sp
     JOIN stores s ON sp.store_id = s.store_id
     WHERE sp.barcode = $1`,
    [barcode]
  );

  if (result.rows.length === 0) {
    // Not found — try Open Food Facts API fallback
    res.status(404).json({
      found: false,
      barcode,
      message: 'Product not in our database. Try scanning a different item or add it manually.',
      suggestion: 'add_to_pantry_manual',
    });
    return;
  }

  const product = result.rows[0];

  // Also find price comparisons across stores for similar products
  const comparisons = await pool.query(
    `SELECT sp.name, sp.price, sp.unit, sp.store_id, s.name as store_name,
       sp.nutrition_score, sp.carbon_footprint
     FROM store_products sp
     JOIN stores s ON sp.store_id = s.store_id
     WHERE sp.category = $1
     AND sp.store_id != $2
     AND sp.name ILIKE $3
     ORDER BY sp.price ASC
     LIMIT 5`,
    [product.category, product.store_id, `%${product.category === 'protein' ? product.brand : product.name.split(' ').slice(-1)[0]}%`]
  );

  res.status(200).json({
    found: true,
    product,
    price_comparisons: comparisons.rows,
    guardian_tip: generateGuardianTip(product),
  });
}

// ─── PRICE COMPARISON ────────────────────────────────────────────────────────
export async function compareProducts(req: Request, res: Response): Promise<void> {
  const { category } = req.query;

  if (!category) {
    throw new AppError('category query param is required', 400);
  }

  const result = await pool.query(
    `SELECT sp.*, s.name as store_name, s.logo_url as store_logo
     FROM store_products sp
     JOIN stores s ON sp.store_id = s.store_id
     WHERE sp.category = $1
     ORDER BY sp.price ASC`,
    [category]
  );

  // Group by store for easy comparison
  const byStore: Record<string, any[]> = {};
  for (const row of result.rows) {
    if (!byStore[row.store_name]) byStore[row.store_name] = [];
    byStore[row.store_name].push(row);
  }

  const cheapest = result.rows[0];
  const mostExpensive = result.rows[result.rows.length - 1];

  res.status(200).json({
    category,
    total_products: result.rows.length,
    cheapest: cheapest ? { name: cheapest.name, price: cheapest.price, store: cheapest.store_name } : null,
    most_expensive: mostExpensive ? { name: mostExpensive.name, price: mostExpensive.price, store: mostExpensive.store_name } : null,
    by_store: byStore,
    all_products: result.rows,
  });
}

// ─── SEARCH PRODUCTS ACROSS ALL STORES ───────────────────────────────────────
export async function searchProducts(req: Request, res: Response): Promise<void> {
  const search = req.query.q as string;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);

  if (!search || search.length < 2) {
    throw new AppError('Search query (q) must be at least 2 characters', 400);
  }

  const result = await pool.query(
    `SELECT sp.*, s.name as store_name, s.logo_url as store_logo
     FROM store_products sp
     JOIN stores s ON sp.store_id = s.store_id
     WHERE sp.name ILIKE $1 OR sp.brand ILIKE $1 OR sp.category ILIKE $1
     ORDER BY sp.price ASC
     LIMIT $2`,
    [`%${search}%`, limit]
  );

  res.status(200).json({ query: search, results: result.rows });
}

// ─── GET PRODUCT CATEGORIES ──────────────────────────────────────────────────
export async function getCategories(req: Request, res: Response): Promise<void> {
  const result = await pool.query(
    `SELECT category, COUNT(*) as count, MIN(price) as min_price, MAX(price) as max_price
     FROM store_products
     GROUP BY category
     ORDER BY category`
  );

  res.status(200).json({ categories: result.rows });
}

// ─── ADD TO PANTRY FROM SCAN ─────────────────────────────────────────────────
export async function addToPantryFromScan(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { product_id, quantity, expiration_date } = req.body;

  if (!product_id) throw new AppError('product_id is required', 400);

  // Get product details
  const product = await pool.query(
    'SELECT * FROM store_products WHERE product_id = $1',
    [product_id]
  );

  if (product.rows.length === 0) throw new AppError('Product not found', 404);

  const p = product.rows[0];

  // Add to pantry
  const result = await pool.query(
    `INSERT INTO pantry_items (user_id, name, category, quantity, unit, expiration_date, source)
     VALUES ($1, $2, $3, $4, $5, $6, 'barcode_scan')
     RETURNING *`,
    [userId, p.name, p.category, quantity || 1, p.unit, expiration_date]
  );

  // Log the purchase in budget
  await pool.query(
    `INSERT INTO transactions (user_id, amount, category, description, store)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, p.price * (quantity || 1), 'groceries', `${p.name} (${p.brand})`, p.store_id]
  );

  res.status(201).json({
    pantry_item: result.rows[0],
    budget_logged: true,
    price: p.price * (quantity || 1),
  });
}

// ─── HELPER: GENERATE GUARDIAN TIP ───────────────────────────────────────────
function generateGuardianTip(product: any): string {
  const tips: string[] = [];

  if (product.nutrition_score === 'A') {
    tips.push(`Great nutritional choice! ${product.name} gets an A rating.`);
  } else if (product.nutrition_score === 'C' || product.nutrition_score === 'D') {
    tips.push(`Consider a healthier alternative — this gets a ${product.nutrition_score} nutrition rating.`);
  }

  if (product.carbon_footprint > 5) {
    tips.push(`High carbon footprint (${product.carbon_footprint}kg CO₂). Plant-based alternatives are more eco-friendly.`);
  } else if (product.carbon_footprint < 1) {
    tips.push(`Low environmental impact — nice! Only ${product.carbon_footprint}kg CO₂.`);
  }

  if (product.ingredients_quality === 'Excellent') {
    tips.push('Ingredient quality is excellent — minimal processing.');
  }

  return tips.length > 0 ? tips.join(' ') : `${product.name} — a solid pick for your pantry.`;
}
