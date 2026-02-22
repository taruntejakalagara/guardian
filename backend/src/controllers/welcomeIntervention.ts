// ═══════════════════════════════════════════════════════════════════════════════
// backend/src/controllers/welcomeIntervention.ts
//
// POST /api/ai/intervention
//
// Pipeline:
//   1. CONTEXT CHECK   — read current_time (server clock) + current_gps (users row)
//   2. WORKPLACE TRIGGER — if 09:00 ≤ hour < 17:00 AND gps exists → force
//                           inventory_tags = 'convenience', limit 3
//   3. RESPONSE ENVELOPE — wrap recipes + store name + textual hook
// ═══════════════════════════════════════════════════════════════════════════════

import { Request, Response } from 'express';
import { pool }              from '../db/pool';

// ─── TYPES ───────────────────────────────────────────────────────────────────
interface InterventionRecipe {
  id:                   string;
  name:                 string;
  cuisine:              string;
  tier:                 'basic' | 'standard' | 'premium';
  costPerServing:       number;
  assemblyTimeMinutes:  number;
  ingredients:          { name: string; isOptional: boolean; inPantry: boolean }[];
}

interface GuardianSuggestion {
  triggered:     boolean;
  triggerReason: 'workplace' | 'none';
  storeName:     string;
  textualHook:   string;
  recipes:       InterventionRecipe[];
  context: {
    currentTime:  string;       // ISO
    currentHour:  number;       // 0-23 server-local
    gpsAvailable: boolean;
    lat:          number | null;
    lng:          number | null;
  };
}

// ─── STORE NAME RESOLVER ─────────────────────────────────────────────────────
// In production this would call a places API (Google, Foursquare) with the
// user's GPS to find the nearest gas station / convenience store.  For now we
// use a deterministic lookup keyed on rough lat/lng quadrant so the feature
// works end-to-end without an external API key.
//
// The resolver returns a plausible store name that the textual hook interpolates.
function resolveNearbyStore(lat: number | null, lng: number | null): string {
  if (lat == null || lng == null) return 'a nearby store';

  // Pittsburgh quadrants (the dev/demo locale)
  if (lat >= 40.4 && lat <= 40.5 && lng >= -80.1 && lng <= -79.9) return '7-Eleven on Forbes Ave';
  if (lat >= 40.4 && lat <= 40.5 && lng >= -80.0 && lng <= -79.8) return 'Wawa on Liberty Ave';

  // Generic fallbacks by hemisphere
  if (lat >= 0)  return 'a nearby convenience store';
  return 'a local corner shop';
}

// ─── WORKPLACE HOUR CHECK ────────────────────────────────────────────────────
// Derives the user's local hour from their stored GPS longitude rather than
// trusting the server clock.  Cloud containers typically run in UTC; using
// getHours() there would fire the trigger at the wrong time for every user
// outside London.
//
// Heuristic: each 15° of longitude ≈ 1 hour of UTC offset.
// Accuracy is ±30 min at the edges of half-hour zones (India, Nepal) —
// perfectly acceptable for a 8-hour window like 09:00–17:00.
//
// Production upgrade path: replace with an IANA zone lookup using the
// `tzdata` or `tz-lookup` package keyed on (lat, lng).
function isWorkplaceHour(now: Date, lng: number | null): boolean {
  if (lng == null) {
    // No GPS on file — fall back to server local time as a safe default.
    return now.getHours() >= 9 && now.getHours() < 17;
  }
  const utcHour     = now.getUTCHours() + now.getUTCMinutes() / 60;
  const userOffset  = lng / 15;                                     // hours east of UTC
  const userHour    = ((utcHour + userOffset) % 24 + 24) % 24;     // keep in [0, 24)
  return userHour >= 9 && userHour < 17;
}

// ─── MAIN HANDLER ────────────────────────────────────────────────────────────
export async function getWelcomeIntervention(
  req: Request,
  res: Response
): Promise<void> {
  const userId = req.userId!;
  const now     = new Date();

  // ── 1. CONTEXT CHECK ─────────────────────────────────────────────────────
  const userRow = await pool.query(
    'SELECT location_data FROM users WHERE user_id = $1',
    [userId]
  );
  const locationData = userRow.rows[0]?.location_data || {};
  const lat          = locationData.lat  ?? null;
  const lng          = locationData.lng  ?? null;
  const gpsAvailable = lat != null && lng != null;

  // ── 2. WORKPLACE TRIGGER ─────────────────────────────────────────────────
  // Both conditions must hold: it's work-hours AND we have GPS on file.
  // Without GPS we can't claim the user is "at work" so we skip the trigger.
  const workplaceTriggerActive = isWorkplaceHour(now, lng) && gpsAvailable;

  let recipes: InterventionRecipe[] = [];

  if (workplaceTriggerActive) {
    // Force: only convenience-tagged recipes, sorted by cost, limit 3.
    // This is the hard constraint the spec asks recipesService to enforce
    // during workplace hours.
    const result = await pool.query(
      `SELECT r.recipe_id, r.name, r.cuisine, r.tier, r.estimated_cost, r.prep_time_min,
              COALESCE(
                (SELECT json_agg(json_build_object(
                  'name',       ri.ingredient_name,
                  'isOptional', ri.is_optional,
                  'inPantry',   FALSE
                ))
                 FROM recipe_ingredients ri
                 WHERE ri.recipe_id = r.recipe_id),
                '[]'::json
              ) AS ingredients
       FROM recipes r
       WHERE 'convenience' = ANY(r.inventory_tags)
       ORDER BY r.estimated_cost ASC
       LIMIT 3`,
      []
    );

    recipes = result.rows.map((row: any) => ({
      id:                   row.recipe_id,
      name:                 row.name,
      cuisine:              row.cuisine,
      tier:                 row.tier,
      costPerServing:       parseFloat(row.estimated_cost),
      assemblyTimeMinutes:  row.prep_time_min,
      ingredients:          row.ingredients || [],
    }));
  } else {
    // Outside workplace hours or no GPS — return empty; the frontend
    // will not render the intervention card at all.
    recipes = [];
  }

  // ── 3. BUILD RESPONSE ENVELOPE ───────────────────────────────────────────
  const storeName  = resolveNearbyStore(lat, lng);
  const triggered  = workplaceTriggerActive && recipes.length > 0;

  // The textual hook — interpolates the resolved store name.
  // Spec: "I see you're at work. To protect your budget and recovery,
  //         grab these 3 items from [Store Name] nearby."
  const textualHook = triggered
    ? `I see you're at work. To protect your budget and recovery, grab these 3 items from ${storeName} nearby.`
    : '';

  // Derive user-local hour for the context envelope (same math as isWorkplaceHour)
  const userLocalHour = lng != null
    ? Math.floor(((now.getUTCHours() + now.getUTCMinutes() / 60 + lng / 15) % 24 + 24) % 24)
    : now.getHours();

  const suggestion: GuardianSuggestion = {
    triggered,
    triggerReason: triggered ? 'workplace' : 'none',
    storeName,
    textualHook,
    recipes,
    context: {
      currentTime:  now.toISOString(),
      currentHour:  userLocalHour,
      gpsAvailable,
      lat,
      lng,
    },
  };

  res.status(200).json(suggestion);
}
