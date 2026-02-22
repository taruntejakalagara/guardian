import { Request, Response } from 'express';
import pool from '../db/pool';
import { AppError } from '../middleware/errorHandler';

// ─── ANTHROPIC CONFIG ────────────────────────────────────────────────────────
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY!;
const MODEL = 'claude-sonnet-4-20250514';

// ─── TYPES ───────────────────────────────────────────────────────────────────
interface AIContext {
  budget: {
    allocated: number;
    spent: number;
    remaining: number;
    dailyAllowance: number;
    daysLeft: number;
    recentTransactions: { name: string; amount: number; tier: string; date: string }[];
  };
  pantry: {
    items: { name: string; category: string; quantity: number; unit: string; expiresIn: number | null }[];
    expiringSoon: string[];
  };
  biometrics: {
    recoveryScore: number | null;
    stressScore: number | null;
    sleepPerformance: number | null;
    dailyStrain: number | null;
    hrv: number | null;
    rhr: number | null;
    activeTriggers: string[];
  };
  recipes: {
    available: { id: string; name: string; cuisine: string; tier: string; cost: number; moodTags: string[] }[];
  };
}

interface AIResponse {
  topPick: {
    recipeId: string;
    recipeName: string;
    reason: string;
    matchScore: number; // 1-10
  };
  budgetInsight: {
    severity: 'ok' | 'warning' | 'critical';
    message: string;
  };
  pantryInsight: {
    message: string;
    urgentItems: string[];
  };
  moodInsight: {
    message: string;
    recommendedNutrients: string[];
  };
  conversationalTip: string; // The "hey user" natural language nudge
}

// ─── GATHER CONTEXT FROM DB ──────────────────────────────────────────────────
async function gatherContext(userId: string): Promise<AIContext> {
  // Budget + recent transactions
  const budgetRow = await pool.query(
    `SELECT food_allocated, food_spent, current_month FROM budgets WHERE user_id = $1`,
    [userId]
  );
  const budget = budgetRow.rows[0] || { food_allocated: 400, food_spent: 0, current_month: new Date().toISOString().slice(0, 7) };

  const txRows = await pool.query(
    `SELECT meal_name, amount, tier, created_at FROM transactions
     WHERE user_id = $1 AND DATE_TRUNC('month', created_at) = DATE_TRUNC('month', NOW())
     ORDER BY created_at DESC LIMIT 10`,
    [userId]
  );

  const now = new Date();
  const [year, month] = budget.current_month.split('-').map(Number);
  const monthEnd = new Date(year, month, 0); // last day of month
  const daysLeft = Math.max(Math.ceil((monthEnd.getTime() - now.getTime()) / 86400000), 1);
  const remaining = budget.food_allocated - budget.food_spent;

  // Pantry
  const pantryRows = await pool.query(
    `SELECT name, category, quantity, unit, expiration_date FROM pantry_items WHERE user_id = $1`,
    [userId]
  );
  const pantryItems = pantryRows.rows.map((r: any) => {
    let expiresIn: number | null = null;
    if (r.expiration_date) {
      expiresIn = Math.ceil((new Date(r.expiration_date).getTime() - now.getTime()) / 86400000);
    }
    return { name: r.name, category: r.category, quantity: r.quantity, unit: r.unit, expiresIn };
  });
  const expiringSoon = pantryItems.filter(i => i.expiresIn !== null && i.expiresIn <= 3 && i.expiresIn >= 0).map(i => i.name);

  // Biometrics — latest reading
  const bioRow = await pool.query(
    `SELECT recovery_score, stress_score, sleep_performance, daily_strain, hrv, rhr
     FROM wearable_metrics WHERE user_id = $1 ORDER BY recorded_at DESC LIMIT 1`,
    [userId]
  );
  const bio = bioRow.rows[0] || {};
  const activeTriggers: string[] = [];
  if (bio.recovery_score < 30) activeTriggers.push('low_recovery');
  if (bio.stress_score > 70) activeTriggers.push('high_stress');
  if (bio.sleep_performance < 60) activeTriggers.push('poor_sleep');
  if (bio.daily_strain > 15) activeTriggers.push('high_strain');
  if (bio.hrv < 40) activeTriggers.push('low_hrv');
  if (bio.rhr > 70) activeTriggers.push('elevated_rhr');

  // Available recipes (top 30 by mood relevance)
  const recipeRows = await pool.query(
    `SELECT recipe_id, name, cuisine, tier, estimated_cost, mood_tags FROM recipes ORDER BY estimated_cost ASC LIMIT 30`,
    []
  );

  return {
    budget: {
      allocated: budget.food_allocated,
      spent: budget.food_spent,
      remaining,
      dailyAllowance: remaining / daysLeft,
      daysLeft,
      recentTransactions: txRows.rows.map((r: any) => ({
        name: r.meal_name,
        amount: parseFloat(r.amount),
        tier: r.tier,
        date: r.created_at,
      })),
    },
    pantry: { items: pantryItems, expiringSoon },
    biometrics: {
      recoveryScore: bio.recovery_score ?? null,
      stressScore: bio.stress_score ?? null,
      sleepPerformance: bio.sleep_performance ?? null,
      dailyStrain: bio.daily_strain ?? null,
      hrv: bio.hrv ?? null,
      rhr: bio.rhr ?? null,
      activeTriggers,
    },
    recipes: {
      available: recipeRows.rows.map((r: any) => ({
        id: r.recipe_id,
        name: r.name,
        cuisine: r.cuisine,
        tier: r.tier,
        cost: parseFloat(r.estimated_cost),
        moodTags: r.mood_tags || [],
      })),
    },
  };
}

// ─── MAIN ENDPOINT: POST /api/ai/suggest ─────────────────────────────────────
export async function getAISuggestion(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  if (!ANTHROPIC_API_KEY) {
    throw new AppError('ANTHROPIC_API_KEY not configured', 500);
  }

  // 1. Gather all context
  const ctx = await gatherContext(userId);

  // 2. Build the prompt
  const prompt = `You are the AI brain of "Health Budget Guardian", a personal health + budget meal planning app.
You have real-time data about this user. Analyze it and return ONLY a valid JSON object — no markdown, no fences, no extra text.

=== USER CONTEXT ===
BUDGET:
- Monthly allocation: $${ctx.budget.allocated.toFixed(2)}
- Spent so far: $${ctx.budget.spent.toFixed(2)}
- Remaining: $${ctx.budget.remaining.toFixed(2)}
- Daily allowance for remaining ${ctx.budget.daysLeft} days: $${ctx.budget.dailyAllowance.toFixed(2)}
- Recent meals: ${JSON.stringify(ctx.budget.recentTransactions.slice(0, 5))}

PANTRY (what they have at home):
${ctx.pantry.items.length > 0 ? JSON.stringify(ctx.pantry.items) : 'Empty pantry'}
${ctx.pantry.expiringSoon.length > 0 ? `⚠️ EXPIRING SOON (within 3 days): ${ctx.pantry.expiringSoon.join(', ')}` : ''}

BIOMETRICS (wearable data):
- Recovery: ${ctx.biometrics.recoveryScore ?? 'N/A'}
- Stress: ${ctx.biometrics.stressScore ?? 'N/A'}
- Sleep: ${ctx.biometrics.sleepPerformance ?? 'N/A'}
- Strain: ${ctx.biometrics.dailyStrain ?? 'N/A'}
- HRV: ${ctx.biometrics.hrv ?? 'N/A'}ms
- RHR: ${ctx.biometrics.rhr ?? 'N/A'}bpm
- Active mood triggers: ${ctx.biometrics.activeTriggers.length > 0 ? ctx.biometrics.activeTriggers.join(', ') : 'none'}

AVAILABLE RECIPES:
${JSON.stringify(ctx.recipes.available)}

=== YOUR TASK ===
Pick the single best meal for RIGHT NOW considering:
1. Budget health (don't blow the budget, respect the daily allowance)
2. Pantry usage (prefer recipes that use expiring items)
3. Biometric/mood state (match mood tags to active triggers)
4. Variety (check recent transactions — don't repeat the last meal)

Return this exact JSON shape:
{
  "topPick": {
    "recipeId": "<id from available recipes>",
    "recipeName": "<name>",
    "reason": "<2-sentence explanation why this is the best pick right now>",
    "matchScore": <integer 1-10>
  },
  "budgetInsight": {
    "severity": "<ok | warning | critical>",
    "message": "<1 sentence about budget health>"
  },
  "pantryInsight": {
    "message": "<1 sentence about pantry, especially expiring items>",
    "urgentItems": ["<item names expiring soon>"]
  },
  "moodInsight": {
    "message": "<1 sentence connecting biometrics to food needs>",
    "recommendedNutrients": ["<nutrient1>", "<nutrient2>"]
  },
  "conversationalTip": "<A friendly, natural 1-2 sentence nudge to the user, like a health coach would say. Be specific, not generic.>"
}`;

  // 3. Call Anthropic API
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('[AI] Anthropic error:', errText);
    throw new AppError('AI service temporarily unavailable. Try again.', 503);
  }

  const aiData = await response.json() as any;
  const rawText = aiData.content?.[0]?.text || '';

  // 4. Parse JSON (strip markdown fences if Claude wraps it)
  let result: AIResponse;
  try {
    const cleaned = rawText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    result = JSON.parse(cleaned);
  } catch {
    console.error('[AI] Failed to parse response:', rawText);
    throw new AppError('AI returned an invalid response. Try again.', 500);
  }

  // 5. Return to frontend
  res.status(200).json(result);
}
