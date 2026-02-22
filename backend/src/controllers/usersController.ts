// ═══════════════════════════════════════════════════════════════════════════════
// APPEND these two functions to backend/src/controllers/usersController.ts
// Then mount them in the users router:
//   router.put('/profile',  requireAuth, (req,res,next) => updateProfile(req,res).catch(next));
//   router.put('/location', requireAuth, (req,res,next) => updateLocation(req,res).catch(next));
// ═══════════════════════════════════════════════════════════════════════════════

import { Request, Response } from 'express';
import { pool }              from '../db/pool';
import { AppError }          from '../utils/errors';

// ─── PUT /api/users/profile ──────────────────────────────────────────────────
// Called by OnboardingScreen Step 1 after the user picks nationality and types
// a monthly budget.  Both fields land in the existing `users` row — no new
// table needed.  The monthly_budget value is also written into the current-
// month `budgets` row so BudgetScreen has a non-zero allocation immediately.
export async function updateProfile(req: Request, res: Response): Promise<void> {
  const userId          = req.userId!;
  const { nationality, monthly_budget } = req.body;

  if (!nationality && monthly_budget == null) {
    throw new AppError('At least one of nationality or monthly_budget is required', 400);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Update users row
    const setClauses: string[] = [];
    const values: any[]        = [];
    let idx = 1;

    if (nationality) {
      setClauses.push(`nationality = $${idx++}`);
      values.push(nationality);
    }
    if (monthly_budget != null) {
      // Also store in dietary_prefs under a 'monthly_budget' key for quick reads
      setClauses.push(`dietary_prefs = dietary_prefs || $${idx++}::jsonb`);
      values.push(JSON.stringify({ monthly_budget: parseFloat(monthly_budget) }));
    }
    setClauses.push('updated_at = NOW()');
    values.push(userId);

    await client.query(
      `UPDATE users SET ${setClauses.join(', ')} WHERE user_id = $${idx}`,
      values
    );

    // 2. If monthly_budget supplied, upsert this month's budget row
    if (monthly_budget != null) {
      const now       = new Date();
      const monthYear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

      await client.query(
        `INSERT INTO budgets (user_id, month_year, food_allocated, food_spent)
         VALUES ($1, $2::DATE, $3, 0)
         ON CONFLICT (user_id, month_year)
         DO UPDATE SET food_allocated = $3, updated_at = NOW()`,
        [userId, monthYear, parseFloat(monthly_budget)]
      );
    }

    await client.query('COMMIT');

    res.status(200).json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// ─── PUT /api/users/location ─────────────────────────────────────────────────
// Called by OnboardingScreen Step 3 after GPS permission is granted.
// Writes { lat, lng } into the users.location_data JSONB column.
// Idempotent — safe to call again if the user updates their location later.
export async function updateLocation(req: Request, res: Response): Promise<void> {
  const userId       = req.userId!;
  const { location_data } = req.body;

  if (!location_data?.lat || !location_data?.lng) {
    throw new AppError('location_data must contain lat and lng', 400);
  }

  await pool.query(
    `UPDATE users
     SET location_data = $1::jsonb,
         updated_at    = NOW()
     WHERE user_id = $2`,
    [JSON.stringify(location_data), userId]
  );

  res.status(200).json({ ok: true });
}
