// ═══════════════════════════════════════════════════════════════════════════════
// APPEND THIS FUNCTION to the bottom of backend/src/controllers/aiController.ts
// (above the closing of the file — it exports alongside getAISuggestion)
// ═══════════════════════════════════════════════════════════════════════════════

import { Request, Response } from 'express';
import { pool }              from '../db/pool';
import { AppError }          from '../utils/errors';

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL             = 'claude-sonnet-4-5-20250929';

// ─── MEAL TIMING WINDOWS ─────────────────────────────────────────────────────
// Maps the current UTC hour into a human-readable window so the prompt stays
// grounded in real time-of-day context.
function getMealWindow(utcHour: number): string {
  if (utcHour >= 5  && utcHour < 10)  return 'breakfast';
  if (utcHour >= 10 && utcHour < 14)  return 'lunch';
  if (utcHour >= 14 && utcHour < 18)  return 'afternoon snack';
  if (utcHour >= 18 && utcHour < 22)  return 'dinner';
  return 'late-night snack';
}

// ─── CUISINE AFFINITY MAP ────────────────────────────────────────────────────
// Nationality → preferred cuisines (ordered by priority).
// Used to bias the SQL query; the AI still has final say.
const CUISINE_AFFINITY: Record<string, string[]> = {
  indian:        ['indian', 'mediterranean', 'thai'],
  nigerian:      ['african', 'nigerian', 'mediterranean'],
  mexican:       ['mexican', 'american', 'mediterranean'],
  italian:       ['italian', 'mediterranean', 'american'],
  japanese:      ['japanese', 'korean', 'thai'],
  thai:          ['thai', 'japanese', 'indian'],
  mediterranean: ['mediterranean', 'italian', 'indian'],
  american:      ['american', 'mexican', 'italian'],
  korean:        ['korean', 'japanese', 'chinese'],
  chinese:       ['chinese', 'korean', 'japanese'],
};

// ─── MAIN HANDLER: POST /api/ai/welcome ──────────────────────────────────────
export async function getWelcomeMeal(req: Request, res: Response): Promise<void> {
  const userId     = req.userId!;
  const nationality = (req.body.nationality as string || '').toLowerCase();

  if (!ANTHROPIC_API_KEY) {
    // Graceful: return the fallback meal rather than crashing onboarding
    res.status(200).json({ welcomeMeal: FALLBACK_MEAL });
    return;
  }

  // 1. Pull user row for location (may be null on first onboarding call)
  const userRow = await pool.query(
    'SELECT location_data FROM users WHERE user_id = $1',
    [userId]
  );
  const locationData = userRow.rows[0]?.location_data || {};

  // 2. Determine meal timing window
  const mealWindow = getMealWindow(new Date().getUTCHours());

  // 3. Query candidate recipes — bias toward the user's cuisine affinity
  const affinities = CUISINE_AFFINITY[nationality] || ['mediterranean', 'american'];
  // Build a CASE expression so preferred cuisines sort first
  const caseFragments = affinities.map((c, i) =>
    `WHEN cuisine = '${c.replace(/'/g, "''")}'  THEN ${i}`
  );
  const orderCase = `CASE ${caseFragments.join(' ')} ELSE ${affinities.length} END`;

  const recipesResult = await pool.query(
    `SELECT recipe_id, name, cuisine, tier, estimated_cost, prep_time_min,
            nutritional_info, mood_tags
     FROM recipes
     ORDER BY ${orderCase} ASC, estimated_cost ASC
     LIMIT 12`,
    []
  );

  const candidates = recipesResult.rows.map((r: any) => ({
    id:   r.recipe_id,
    name: r.name,
    cuisine: r.cuisine,
    tier: r.tier,
    cost: parseFloat(r.estimated_cost),
    prepTime: r.prep_time_min,
    moodTags: r.mood_tags || [],
  }));

  // 4. Build a focused prompt — much smaller than the full /suggest prompt
  const prompt = `You are the onboarding assistant for Health Budget Guardian.
A brand-new user just signed up. Their profile:
- Nationality: ${nationality || 'not specified'}
- Location: ${locationData.lat ? `${locationData.lat}, ${locationData.lng}` : 'unknown'}
- Current meal window: ${mealWindow}

From the candidates below, pick the SINGLE best welcome meal. Prioritise:
1. Cuisine match to their nationality
2. Appropriate for the ${mealWindow} window
3. Budget-friendly (basic or standard tier preferred for a first impression)
4. Something that feels warm and welcoming

CANDIDATES:
${JSON.stringify(candidates, null, 2)}

Return ONLY valid JSON — no markdown, no fences, no extra text:
{
  "welcomeMeal": {
    "id": "<recipe_id from candidates>",
    "name": "<name>",
    "cuisine": "<cuisine>",
    "tier": "<tier>",
    "costPerServing": <number>,
    "assemblyTimeMinutes": <prep_time_min>,
    "reason": "<2 sentences: why this meal is the perfect first experience for this user>"
  }
}`;

  // 5. Call Anthropic
  let welcomeMeal: any;
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type':      'application/json',
        'x-api-key':         ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model:      MODEL,
        max_tokens: 512,
        messages:   [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      // Network or API error — fall through to fallback
      throw new Error('Anthropic returned ' + response.status);
    }

    const aiData  = await response.json() as any;
    const rawText = aiData.content?.[0]?.text || '';
    const cleaned = rawText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const parsed  = JSON.parse(cleaned);
    welcomeMeal   = parsed.welcomeMeal;
  } catch {
    // Any parse / network failure → use the deterministic fallback
    welcomeMeal = FALLBACK_MEAL;
  }

  // 6. Enrich with ingredient list from recipe_ingredients (best-effort)
  try {
    const ingredientsResult = await pool.query(
      `SELECT ingredient_name, quantity, unit, is_optional
       FROM recipe_ingredients
       WHERE recipe_id = $1`,
      [welcomeMeal.id]
    );
    welcomeMeal.ingredients = ingredientsResult.rows.map((row: any) => ({
      name:       row.ingredient_name,
      isOptional: row.is_optional,
      inPantry:   false,                          // brand-new user — pantry is empty
    }));
  } catch {
    // Ingredient enrichment is non-critical; skip silently
  }

  res.status(200).json({ welcomeMeal });
}

// ─── FALLBACK ────────────────────────────────────────────────────────────────
// Returned when Anthropic is unreachable or returns unparseable output.
// Matches the WelcomeMeal shape the frontend expects.
const FALLBACK_MEAL = {
  id:                   'fallback-welcome',
  name:                 'Spiced Lentil Bowl',
  cuisine:              'indian',
  tier:                 'basic',
  costPerServing:       4.50,
  assemblyTimeMinutes:  20,
  ingredients: [
    { name: 'Red lentils',   isOptional: false, inPantry: false },
    { name: 'Cumin',         isOptional: false, inPantry: false },
    { name: 'Coconut milk',  isOptional: true,  inPantry: false },
    { name: 'Basmati rice',  isOptional: false, inPantry: false },
  ],
  reason: 'A warm, protein-rich starter that works any time of day and keeps your budget comfortable on day one.',
};
