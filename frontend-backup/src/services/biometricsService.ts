import api from './apiClient';
import { NormalizedBiometrics, BiometricSource } from '../store/slices/biometricsSlice';

// ─── HEALTHKIT SYNC (iOS only) ───────────────────────────────────────────────
// In production, this uses react-native-health to pull data from Apple HealthKit.
// For now, this is a typed stub that will be wired up in Phase 2.
async function syncFromHealthKit(): Promise<NormalizedBiometrics> {
  // TODO Phase 2: Implement HealthKit permission request + data fetch
  // For MVP, return mock data so the UI can be built and tested:
  return {
    recoveryScore: Math.floor(Math.random() * 100),
    sleepPerformance: Math.floor(Math.random() * 100),
    dailyStrain: Math.floor(Math.random() * 21),
    heartRateVariability: Math.floor(30 + Math.random() * 60),
    restingHeartRate: Math.floor(55 + Math.random() * 25),
    stressScore: Math.floor(Math.random() * 100),
    activeCalories: Math.floor(200 + Math.random() * 600),
    steps: Math.floor(2000 + Math.random() * 10000),
    timestamp: new Date().toISOString(),
    source: 'healthkit',
  };
}

// ─── WHOOP SYNC (Phase 4) ────────────────────────────────────────────────────
async function syncFromWhoop(): Promise<NormalizedBiometrics> {
  throw new Error('WHOOP integration not yet available. Enable in Phase 4.');
}

// ─── BIOMETRICS SERVICE ──────────────────────────────────────────────────────
export const biometricsService = {
  // Sync from device (HealthKit or WHOOP)
  async syncFromSource(source: BiometricSource): Promise<NormalizedBiometrics> {
    switch (source) {
      case 'healthkit':
        return syncFromHealthKit();
      case 'whoop':
        return syncFromWhoop();
      case 'manual':
        throw new Error('Use logManual() for manual entries');
      default:
        throw new Error(`Unknown source: ${source}`);
    }
  },

  // Fetch historical biometric data from the backend
  async getHistory(days: number): Promise<NormalizedBiometrics[]> {
    const response = await api.get<NormalizedBiometrics[]>('/biometrics/history', {
      params: { days },
    });
    return response.data;
  },

  // Log manual biometric entry (for users without a wearable)
  async logManual(data: Partial<NormalizedBiometrics>): Promise<NormalizedBiometrics> {
    const entry: NormalizedBiometrics = {
      recoveryScore: data.recoveryScore ?? 50,
      sleepPerformance: data.sleepPerformance ?? 70,
      dailyStrain: data.dailyStrain ?? 8,
      heartRateVariability: data.heartRateVariability ?? 50,
      restingHeartRate: data.restingHeartRate ?? 62,
      stressScore: data.stressScore ?? 30,
      activeCalories: data.activeCalories ?? 300,
      steps: data.steps ?? 5000,
      timestamp: new Date().toISOString(),
      source: 'manual',
    };

    const response = await api.post<NormalizedBiometrics>('/biometrics/manual', entry);
    return response.data;
  },
};
