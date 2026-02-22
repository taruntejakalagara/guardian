import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { biometricsService } from '../../services/biometricsService';

// ─── TYPES ───────────────────────────────────────────────────────────────────
export type BiometricSource = 'healthkit' | 'whoop' | 'manual';

export interface NormalizedBiometrics {
  recoveryScore: number;          // 0–100
  sleepPerformance: number;       // 0–100
  dailyStrain: number;            // 0–21
  heartRateVariability: number;   // ms (raw)
  restingHeartRate: number;       // bpm (raw)
  stressScore: number;            // 0–100
  activeCalories: number;         // kcal
  steps: number;
  timestamp: string;
  source: BiometricSource;
}

export type MoodTrigger =
  | 'low_recovery'
  | 'high_stress'
  | 'poor_sleep'
  | 'high_strain'
  | 'low_hrv'
  | 'elevated_rhr';

export interface MoodAnalysis {
  activeTriggers: MoodTrigger[];
  primaryTrigger: MoodTrigger | null;
  recommendedTags: string[];       // Recipe mood tags to query
  recommendedNutrients: string[];  // e.g. "Magnesium", "Omega-3"
  urgency: 'low' | 'medium' | 'high';
}

export interface BiometricsState {
  // Latest reading
  current: NormalizedBiometrics | null;

  // History (last 7 days)
  history: NormalizedBiometrics[];

  // Mood analysis from current reading
  moodAnalysis: MoodAnalysis | null;

  // Sync config
  source: BiometricSource;
  lastSyncedAt: string | null;
  syncEnabled: boolean;

  // Async
  isLoading: boolean;
  isSyncing: boolean;
  error: string | null;
}

// ─── MOOD TRIGGER ENGINE ─────────────────────────────────────────────────────
// 6 triggers mapped to recipe tags and recommended nutrients

const TRIGGER_CONFIG: Record<MoodTrigger, {
  condition: (data: NormalizedBiometrics) => boolean;
  tags: string[];
  nutrients: string[];
  urgencyBoost: number; // 0–2, added to base urgency score
}> = {
  low_recovery: {
    condition: (d) => d.recoveryScore < 30,
    tags: ['recovery-smoothie', 'anti-inflammatory', 'magnesium-rich'],
    nutrients: ['Magnesium', 'Vitamin C', 'Omega-3', 'Antioxidants'],
    urgencyBoost: 2,
  },
  high_stress: {
    condition: (d) => d.stressScore > 70,
    tags: ['magnesium-rich', 'adaptogenic', 'comfort-food', 'stress-relief'],
    nutrients: ['Magnesium', 'B-vitamins', 'L-theanine', 'Ashwagandha'],
    urgencyBoost: 2,
  },
  poor_sleep: {
    condition: (d) => d.sleepPerformance < 60,
    tags: ['sleep-inducing', 'magnesium-rich', 'complex-carbs'],
    nutrients: ['Magnesium', 'Tryptophan', 'Melatonin precursors'],
    urgencyBoost: 1,
  },
  high_strain: {
    condition: (d) => d.dailyStrain > 15,
    tags: ['high-protein', 'energizing', 'anti-inflammatory', 'recovery'],
    nutrients: ['Protein', 'Complex carbs', 'Electrolytes', 'BCAAs'],
    urgencyBoost: 1,
  },
  low_hrv: {
    condition: (d) => d.heartRateVariability < 40,
    tags: ['omega3-rich', 'magnesium-rich', 'anti-inflammatory'],
    nutrients: ['Omega-3 fatty acids', 'Magnesium', 'Potassium'],
    urgencyBoost: 1,
  },
  elevated_rhr: {
    condition: (d) => d.restingHeartRate > 70,
    tags: ['anti-inflammatory', 'adaptogenic', 'calming'],
    nutrients: ['Magnesium', 'Potassium', 'CoQ10'],
    urgencyBoost: 1,
  },
};

export function analyzeMood(data: NormalizedBiometrics): MoodAnalysis {
  const activeTriggers: MoodTrigger[] = [];
  const allTags = new Set<string>();
  const allNutrients = new Set<string>();
  let urgencyScore = 0;

  // Evaluate all 6 triggers
  for (const [trigger, config] of Object.entries(TRIGGER_CONFIG) as [MoodTrigger, typeof TRIGGER_CONFIG[MoodTrigger]][]) {
    if (config.condition(data)) {
      activeTriggers.push(trigger);
      config.tags.forEach((tag) => allTags.add(tag));
      config.nutrients.forEach((n) => allNutrients.add(n));
      urgencyScore += config.urgencyBoost;
    }
  }

  // Primary trigger = first one that fired (highest priority order)
  const primaryTrigger = activeTriggers.length > 0 ? activeTriggers[0] : null;

  // Map urgency score to level
  const urgency: 'low' | 'medium' | 'high' =
    urgencyScore >= 4 ? 'high' :
    urgencyScore >= 2 ? 'medium' : 'low';

  return {
    activeTriggers,
    primaryTrigger,
    recommendedTags: Array.from(allTags),
    recommendedNutrients: Array.from(allNutrients),
    urgency,
  };
}

// ─── ASYNC THUNKS ────────────────────────────────────────────────────────────
export const syncBiometrics = createAsyncThunk(
  'biometrics/sync',
  async (source: BiometricSource, { rejectWithValue }) => {
    try {
      const data = await biometricsService.syncFromSource(source);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Sync failed');
    }
  }
);

export const fetchBiometricHistory = createAsyncThunk(
  'biometrics/fetchHistory',
  async (_: void, { rejectWithValue }) => {
    try {
      return await biometricsService.getHistory(7); // last 7 days
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch history');
    }
  }
);

export const logManualBiometrics = createAsyncThunk(
  'biometrics/logManual',
  async(
    { data }: { data: Partial<NormalizedBiometrics> },
    { rejectWithValue }
  ) => {
    try {
      return await biometricsService.logManual(data);
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to log manual data');
    }
  }
);

// ─── SLICE ───────────────────────────────────────────────────────────────────
const initialState: BiometricsState = {
  current: null,
  history: [],
  moodAnalysis: null,
  source: 'healthkit',
  lastSyncedAt: null,
  syncEnabled: true,
  isLoading: false,
  isSyncing: false,
  error: null,
};

const biometricsSlice = createSlice({
  name: 'biometrics',
  initialState,
  reducers: {
    setSource: (state, action: PayloadAction<BiometricSource>) => {
      state.source = action.payload;
    },
    toggleSync: (state) => {
      state.syncEnabled = !state.syncEnabled;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // ── SYNC ──
    builder
      .addCase(syncBiometrics.pending, (state) => {
        state.isSyncing = true;
      })
      .addCase(syncBiometrics.fulfilled, (state, action) => {
        state.isSyncing = false;
        state.current = action.payload;
        state.lastSyncedAt = new Date().toISOString();

        // Run mood analysis on new data
        state.moodAnalysis = analyzeMood(action.payload);

        // Prepend to history
        state.history.unshift(action.payload);
        // Keep only last 7 days
        if (state.history.length > 168) { // 7 days * 24 hours
          state.history = state.history.slice(0, 168);
        }
      })
      .addCase(syncBiometrics.rejected, (state, action) => {
        state.isSyncing = false;
        state.error = action.payload as string;
      });

    // ── FETCH HISTORY ──
    builder
      .addCase(fetchBiometricHistory.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchBiometricHistory.fulfilled, (state, action) => {
        state.isLoading = false;
        state.history = action.payload;
        // Set current to most recent if available
        if (action.payload.length > 0) {
          state.current = action.payload[0];
          state.moodAnalysis = analyzeMood(action.payload[0]);
        }
      })
      .addCase(fetchBiometricHistory.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // ── MANUAL LOG ──
    builder
      .addCase(logManualBiometrics.fulfilled, (state, action) => {
        state.current = action.payload;
        state.moodAnalysis = analyzeMood(action.payload);
        state.history.unshift(action.payload);
        state.lastSyncedAt = new Date().toISOString();
      })
      .addCase(logManualBiometrics.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const { setSource, toggleSync, clearError } = biometricsSlice.actions;
export default biometricsSlice.reducer;
