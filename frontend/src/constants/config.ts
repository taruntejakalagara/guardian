import Constants from 'expo-constants';

// ─── ENVIRONMENT ─────────────────────────────────────────────────────────────
// In production, replace with your deployed backend URL.
// For local dev, this points to your Docker Compose backend.
const DEV_API_URL = 'http://192.168.12.205:3000/api';
const PROD_API_URL = 'https://api.healthbudgetguardian.com/api';

export const API_BASE_URL = __DEV__ ? DEV_API_URL : PROD_API_URL;

// ─── TIMEOUTS ────────────────────────────────────────────────────────────────
export const API_TIMEOUT_MS = 30000;        // 30 seconds
export const SYNC_INTERVAL_MS = 300000;     // 5 minutes

// ─── APP INFO ────────────────────────────────────────────────────────────────
export const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';
export const APP_NAME = 'Health & Budget Guardian';

// ─── FEATURE FLAGS ───────────────────────────────────────────────────────────
export const FEATURES = {
  healthkit: true,
  whoop: false,               // Phase 4 — wearable integration
  youtubeHarvester: true,     // ✅ Ported from hh
  localSourceMode: false,     // Phase 4
  recipeMorpher: true,        // ✅ Ported from hh
  pushNotifications: true,
  foodCamera: true,           // ✅ Ported from hh
  workouts: true,             // ✅ Ported from health
  achievements: true,         // ✅ Ported from health
  subscriptions: true,        // ✅ NEW — RevenueCat
};

// ─── BUDGET CONSTANTS ────────────────────────────────────────────────────────
export const BUDGET = {
  DEFAULT_MONTHLY_TARGET: 400,
  REBALANCE_THRESHOLD_MULTIPLIER: 1.5,   // Premium > 1.5x daily allowance triggers rebalance
  REBALANCE_MEAL_COUNT: 3,               // Flag next 3 meals as Basic
  BASIC_MEAL_TARGET_RATIO: 0.6,          // Target cost = 60% of new daily allowance
  MIN_BASIC_MEAL_COST: 3.00,             // Floor: never suggest meals under $3
};

// ─── NOTIFICATION CONSTANTS ──────────────────────────────────────────────────
export const NOTIFICATIONS = {
  COOLDOWN_CRITICAL_MS: 15 * 60 * 1000,    // 15 min
  COOLDOWN_HIGH_MS: 30 * 60 * 1000,        // 30 min
  COOLDOWN_MEDIUM_MS: 60 * 60 * 1000,      // 60 min
  COOLDOWN_LOW_MS: 120 * 60 * 1000,        // 2 hours
  MAX_HOURS_SINCE_MEAL: 5,                  // Alert if no meal logged in 5 hours
  CRITICAL_HOURS_SINCE_MEAL: 7,             // Critical if no meal in 7 hours
};

// ─── BIOMETRIC THRESHOLDS ────────────────────────────────────────────────────
export const BIOMETRIC_THRESHOLDS = {
  recoveryLow: 30,            // Recovery score < 30 triggers mood
  stressHigh: 70,             // Stress score > 70 triggers mood
  sleepLow: 60,               // Sleep performance < 60 triggers mood
  strainHigh: 15,             // Daily strain > 15 triggers mood
  hrvLow: 40,                 // HRV < 40ms triggers mood
  rhrHigh: 70,                // Resting HR > 70 bpm triggers mood
};
