import { Request, Response } from 'express';
import pool from '../db/pool';
import { AppError } from '../middleware/errorHandler';

// ─── HELPERS ─────────────────────────────────────────────────────────────────

/** Get or create the budget row for the current month */
async function getOrCreateBudget(userId: string): Promise<any> {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];

  let result = await pool.query(
    'SELECT * FROM budgets WHERE user_id = $1 AND month_year = $2',
    [userId, monthStart]
  );

  if (result.rows.length === 0) {
    result = await pool.query(
      `INSERT INTO budgets (user_id, month_year, total_budget, food_allocated, food_spent)
       VALUES ($1, $2, 0, 0, 0)
       RETURNING *`,
      [userId, monthStart]
    );
  }

  return result.rows[0];
}

/** Calculate days remaining in the current month */
function daysLeftInMonth(): number {
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return lastDay - now.getDate();
}

// ─── GET BUDGET STATUS ───────────────────────────────────────────────────────
// Matches: GET /api/budget/status?userId=...
export async function getBudgetStatus(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const budget = await getOrCreateBudget(userId);

  // Fetch recent transactions for this month
  const txResult = await pool.query(
    `SELECT transaction_id as id, meal_id, meal_name, amount, tier, logged_at as date
     FROM transactions
     WHERE user_id = $1 AND budget_id = $2
     ORDER BY logged_at DESC
     LIMIT 30`,
    [userId, budget.budget_id]
  );

  const foodAllocated = parseFloat(budget.food_allocated);
  const foodSpent = parseFloat(budget.food_spent);
  const remaining = foodAllocated - foodSpent;
  const daysLeft = daysLeftInMonth();
  const dailyAllowance = daysLeft > 0 ? remaining / daysLeft : 0;

  res.status(200).json({
    foodAllocated,
    foodSpent,
    currentMonth: budget.month_year,
    remainingBudget: remaining,
    daysLeftInMonth: daysLeft,
    dailyAllowance: Math.max(0, dailyAllowance),
    transactions: txResult.rows,
  });
}

// ─── LOG TRANSACTION ─────────────────────────────────────────────────────────
// Matches: POST /api/budget/transactions
export async function logTransaction(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { mealId, mealName, amount, tier } = req.body;

  if (!mealName || amount == null || !tier) {
    throw new AppError('mealName, amount, and tier are required', 400);
  }

  if (!['basic', 'standard', 'premium'].includes(tier)) {
    throw new AppError('tier must be basic, standard, or premium', 400);
  }

  const budget = await getOrCreateBudget(userId);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Insert transaction
    const txResult = await client.query(
      `INSERT INTO transactions (user_id, budget_id, meal_id, meal_name, amount, tier)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [userId, budget.budget_id, mealId || null, mealName, amount, tier]
    );

    // Update food_spent on budget
    await client.query(
      `UPDATE budgets SET food_spent = food_spent + $1, updated_at = NOW()
       WHERE budget_id = $2`,
      [amount, budget.budget_id]
    );

    await client.query('COMMIT');

    const tx = txResult.rows[0];
    res.status(201).json({
      id: tx.transaction_id,
      mealId: tx.meal_id,
      mealName: tx.meal_name,
      amount: parseFloat(tx.amount),
      tier: tx.tier,
      date: tx.logged_at,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// ─── REBALANCE (Dynamic Budget Guardian) ─────────────────────────────────────
// Matches: POST /api/budget/rebalance
// Core algorithm: when a premium meal exceeds 1.5× the daily allowance,
// flag the next 3 meal slots as 'basic' and return low-cost high-nutrient recipes.
export async function rebalanceBudget(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { premiumMealCost } = req.body;

  if (premiumMealCost == null) {
    throw new AppError('premiumMealCost is required', 400);
  }

  const budget = await getOrCreateBudget(userId);
  const foodAllocated = parseFloat(budget.food_allocated);
  const foodSpent = parseFloat(budget.food_spent);
  const remaining = foodAllocated - foodSpent;
  const daysLeft = daysLeftInMonth();
  const previousDailyAllowance = daysLeft > 0 ? remaining / daysLeft : 0;

  // After logging this premium meal, how much is left?
  const remainingAfterPremium = remaining - premiumMealCost;
  const newDailyAllowance = daysLeft > 0 ? remainingAfterPremium / daysLeft : 0;

  // ── Deficit detection ──
  // If the premium meal cost > 1.5× daily allowance, trigger rebalance
  const thresholdExceeded = premiumMealCost > previousDailyAllowance * 1.5;
  const deficitAmount = thresholdExceeded
    ? premiumMealCost - previousDailyAllowance
    : 0;

  // ── Fetch 3 basic meals (lowest cost, highest protein) ──
  const basicMeals = await pool.query(
    `SELECT recipe_id, name, estimated_cost, tier,
            nutritional_info->>'protein_g' AS protein_g,
            nutritional_info->>'calories' AS calories,
            prep_time_min
     FROM recipes
     WHERE tier = 'basic'
     ORDER BY estimated_cost ASC, (nutritional_info->>'protein_g')::numeric DESC
     LIMIT 3`,
    []
  );

  // Build rebalance flags
  const flags = basicMeals.rows.map((meal: any, idx: number) => ({
    mealSlot: idx + 1,
    recipeId: meal.recipe_id,
    recipeName: meal.name,
    estimatedCost: parseFloat(meal.estimated_cost),
    proteinG: meal.protein_g ? parseFloat(meal.protein_g) : 0,
    calories: meal.calories ? parseInt(meal.calories, 10) : 0,
  }));

  const estimatedSavings = flags.reduce((sum, f) => sum + (previousDailyAllowance - f.estimatedCost), 0);

  res.status(200).json({
    budgetStatus: {
      currentSpent: foodSpent,
      totalBudget: foodAllocated,
      remainingBudget: remainingAfterPremium,
      daysLeftInMonth: daysLeft,
      previousDailyAllowance: parseFloat(previousDailyAllowance.toFixed(2)),
      newDailyAllowance: parseFloat(Math.max(0, newDailyAllowance).toFixed(2)),
      adjustmentRequired: thresholdExceeded,
      deficitAmount: parseFloat(deficitAmount.toFixed(2)),
    },
    nextMeals: flags,
    savingsNeeded: parseFloat(deficitAmount.toFixed(2)),
    estimatedSavings: parseFloat(estimatedSavings.toFixed(2)),
    adjustmentMessage: thresholdExceeded
      ? `Premium meal exceeded daily allowance by $${deficitAmount.toFixed(2)}. Next 3 meals set to Basic to recover.`
      : 'Budget is on track. No adjustment needed.',
  });
}

// ─── SET MONTHLY TARGET ──────────────────────────────────────────────────────
// Matches: PUT /api/budget/target
export async function setMonthlyTarget(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { target } = req.body;

  if (target == null || target < 0) {
    throw new AppError('target must be a non-negative number', 400);
  }

  const budget = await getOrCreateBudget(userId);

  await pool.query(
    `UPDATE budgets
     SET total_budget = $1, food_allocated = $1, updated_at = NOW()
     WHERE budget_id = $2`,
    [target, budget.budget_id]
  );

  res.status(200).json({ message: 'Monthly target updated', target });
}
