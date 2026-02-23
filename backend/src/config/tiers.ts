// ═══════════════════════════════════════════════════════════════════════════
// Subscription tier configuration — single source of truth
// ═══════════════════════════════════════════════════════════════════════════

export interface TierLimits {
  ai_messages: number;       // per day
  recipe_morphs: number;     // per month (reset monthly)
  youtube_imports: number;   // per month
  photo_scans: number;       // per month
  barcode_scans: number;     // per month
  ai_image_gens: number;     // per day
  pantry_items: number;      // total
  voice_cooking: boolean;
  wearable_sync: boolean;
  custom_workout_plans: boolean;
  progressive_overload: boolean;
  ai_rebalancing: boolean;
  advanced_achievements: boolean;
  hydration_reminders: boolean;
}

export const TIER_LIMITS: Record<string, TierLimits> = {
  trial: {
    ai_messages: 999,
    recipe_morphs: 999,
    youtube_imports: 999,
    photo_scans: 999,
    barcode_scans: 999,
    ai_image_gens: 999,
    pantry_items: 999,
    voice_cooking: true,
    wearable_sync: true,
    custom_workout_plans: true,
    progressive_overload: true,
    ai_rebalancing: true,
    advanced_achievements: true,
    hydration_reminders: true,
  },
  basic: {
    ai_messages: 50,
    recipe_morphs: 5,
    youtube_imports: 3,
    photo_scans: 10,
    barcode_scans: 20,
    ai_image_gens: 10,
    pantry_items: 50,
    voice_cooking: false,
    wearable_sync: false,
    custom_workout_plans: false,
    progressive_overload: false,
    ai_rebalancing: false,
    advanced_achievements: false,
    hydration_reminders: false,
  },
  pro: {
    ai_messages: 999,
    recipe_morphs: 999,
    youtube_imports: 999,
    photo_scans: 999,
    barcode_scans: 999,
    ai_image_gens: 999,
    pantry_items: 999,
    voice_cooking: true,
    wearable_sync: true,
    custom_workout_plans: true,
    progressive_overload: true,
    ai_rebalancing: true,
    advanced_achievements: true,
    hydration_reminders: true,
  },
};

export const PLAN_PRICES = {
  basic_monthly: { price: 12.99, currency: 'USD', interval: 'month' },
  pro_monthly:   { price: 19.99, currency: 'USD', interval: 'month' },
  pro_annual:    { price: 149.99, currency: 'USD', interval: 'year' },
};

export const TRIAL_DURATION_DAYS = 7;
