import { Request, Response } from 'express';
import pool from '../db/pool';
import { AppError } from '../middleware/errorHandler';

// ─── GET PANTRY ──────────────────────────────────────────────────────────────
// Matches: GET /api/pantry?userId=...
export async function getPantry(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  const result = await pool.query(
    `SELECT item_id as id, name, category, quantity, unit, base_price, expiration_date, added_at
     FROM pantry_items
     WHERE user_id = $1
     ORDER BY category ASC, name ASC`,
    [userId]
  );

  const items = result.rows.map((row: any) => ({
    id: row.id,
    name: row.name,
    category: row.category || 'other',
    quantity: parseFloat(row.quantity),
    unit: row.unit,
    basePrice: row.base_price ? parseFloat(row.base_price) : null,
    expirationDate: row.expiration_date,
    addedAt: row.added_at,
  }));

  res.status(200).json(items);
}

// ─── ADD ITEM ────────────────────────────────────────────────────────────────
// Matches: POST /api/pantry
export async function addPantryItem(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { name, category, quantity, unit, basePrice, expirationDate } = req.body;

  if (!name) {
    throw new AppError('name is required', 400);
  }

  const result = await pool.query(
    `INSERT INTO pantry_items (user_id, name, category, quantity, unit, base_price, expiration_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      userId,
      name,
      category || 'other',
      quantity ?? 1,
      unit || 'unit',
      basePrice ?? null,
      expirationDate || null,
    ]
  );

  const item = result.rows[0];

  res.status(201).json({
    id: item.item_id,
    name: item.name,
    category: item.category,
    quantity: parseFloat(item.quantity),
    unit: item.unit,
    basePrice: item.base_price ? parseFloat(item.base_price) : null,
    expirationDate: item.expiration_date,
    addedAt: item.added_at,
  });
}

// ─── UPDATE ITEM ─────────────────────────────────────────────────────────────
// Matches: PUT /api/pantry/:itemId
export async function updatePantryItem(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { itemId } = req.params;
  const { name, category, quantity, unit, basePrice, expirationDate } = req.body;

  // Verify ownership
  const check = await pool.query(
    'SELECT item_id FROM pantry_items WHERE item_id = $1 AND user_id = $2',
    [itemId, userId]
  );

  if (check.rows.length === 0) {
    throw new AppError('Item not found', 404);
  }

  // Build dynamic SET clause
  const setClauses: string[] = [];
  const values: any[] = [];
  let idx = 1;

  if (name != null)           { setClauses.push(`name = $${idx}`);            values.push(name);           idx++; }
  if (category != null)       { setClauses.push(`category = $${idx}`);        values.push(category);       idx++; }
  if (quantity != null)       { setClauses.push(`quantity = $${idx}`);        values.push(quantity);       idx++; }
  if (unit != null)           { setClauses.push(`unit = $${idx}`);            values.push(unit);           idx++; }
  if (basePrice != null)      { setClauses.push(`base_price = $${idx}`);      values.push(basePrice);      idx++; }
  if (expirationDate != null) { setClauses.push(`expiration_date = $${idx}`); values.push(expirationDate); idx++; }

  setClauses.push(`updated_at = NOW()`);

  if (setClauses.length === 1) {
    // Only updated_at — nothing to update
    res.status(200).json({ message: 'No changes' });
    return;
  }

  values.push(itemId);
  const query = `UPDATE pantry_items SET ${setClauses.join(', ')} WHERE item_id = $${idx} RETURNING *`;
  const result = await pool.query(query, values);
  const item = result.rows[0];

  res.status(200).json({
    id: item.item_id,
    name: item.name,
    category: item.category,
    quantity: parseFloat(item.quantity),
    unit: item.unit,
    basePrice: item.base_price ? parseFloat(item.base_price) : null,
    expirationDate: item.expiration_date,
    addedAt: item.added_at,
  });
}

// ─── REMOVE ITEM ─────────────────────────────────────────────────────────────
// Matches: DELETE /api/pantry/:itemId
export async function removePantryItem(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { itemId } = req.params;

  const result = await pool.query(
    'DELETE FROM pantry_items WHERE item_id = $1 AND user_id = $2 RETURNING item_id',
    [itemId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Item not found', 404);
  }

  res.status(204).send();
}
