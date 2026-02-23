// ═══════════════════════════════════════════════════════════════════════════
// HealthKit Service — React Native bridge for Apple Health data
// Uses expo-health (or react-native-health) to read biometric data
// and sync to backend via /api/biometrics/sync
// ═══════════════════════════════════════════════════════════════════════════

import { Platform } from 'react-native';
import api from './apiClient';

// ─── TYPES ───────────────────────────────────────────────────────────────────
export interface HealthKitData {
  steps: number;
  activeCalories: number;
  restingHeartRate: number | null;
  heartRateVariability: number | null;
  sleepHours: number | null;
  sleepPerformance: number | null;
  recordedAt: string;
}

export interface WhoopData {
  recoveryScore: number;
  sleepPerformance: number;
  dailyStrain: number;
  heartRateVariability: number;
  restingHeartRate: number;
  activeCalories: number;
  steps: number;
  recordedAt: string;
}

// ─── HEALTHKIT AVAILABILITY ──────────────────────────────────────────────────
export function isHealthKitAvailable(): boolean {
  return Platform.OS === 'ios';
}

// ─── REQUEST HEALTHKIT PERMISSIONS ───────────────────────────────────────────
// In production, this uses react-native-health or expo-health
// For now, we provide the interface and mock the native calls
export async function requestHealthKitPermissions(): Promise<boolean> {
  if (!isHealthKitAvailable()) return false;

  try {
    // In production:
    // const AppleHealthKit = require('react-native-health').default;
    // const permissions = {
    //   permissions: {
    //     read: [
    //       AppleHealthKit.Constants.Permissions.Steps,
    //       AppleHealthKit.Constants.Permissions.ActiveEnergyBurned,
    //       AppleHealthKit.Constants.Permissions.HeartRate,
    //       AppleHealthKit.Constants.Permissions.HeartRateVariability,
    //       AppleHealthKit.Constants.Permissions.RestingHeartRate,
    //       AppleHealthKit.Constants.Permissions.SleepAnalysis,
    //     ],
    //   },
    // };
    // return new Promise((resolve) => {
    //   AppleHealthKit.initHealthKit(permissions, (err) => resolve(!err));
    // });

    // Mock: always succeeds in dev
    console.log('[HealthKit] Permissions requested (mock)');
    return true;
  } catch (error) {
    console.error('[HealthKit] Permission request failed:', error);
    return false;
  }
}

// ─── READ TODAY'S HEALTHKIT DATA ─────────────────────────────────────────────
export async function readTodayHealthData(): Promise<HealthKitData | null> {
  if (!isHealthKitAvailable()) return null;

  try {
    // In production, read from HealthKit native API
    // For dev/testing, return mock data
    const now = new Date();

    // Mock realistic data
    const data: HealthKitData = {
      steps: Math.floor(3000 + Math.random() * 8000),
      activeCalories: Math.floor(150 + Math.random() * 400),
      restingHeartRate: Math.floor(55 + Math.random() * 20),
      heartRateVariability: Math.floor(30 + Math.random() * 50),
      sleepHours: parseFloat((5.5 + Math.random() * 3).toFixed(1)),
      sleepPerformance: Math.floor(50 + Math.random() * 45),
      recordedAt: now.toISOString(),
    };

    return data;
  } catch (error) {
    console.error('[HealthKit] Read failed:', error);
    return null;
  }
}

// ─── SYNC HEALTHKIT DATA TO BACKEND ──────────────────────────────────────────
export async function syncHealthKitToBackend(): Promise<boolean> {
  const data = await readTodayHealthData();
  if (!data) return false;

  try {
    await api.post('/biometrics/sync', {
      source: 'healthkit',
      steps: data.steps,
      activeCalories: data.activeCalories,
      restingHeartRate: data.restingHeartRate,
      heartRateVariability: data.heartRateVariability,
      sleepPerformance: data.sleepPerformance,
      recordedAt: data.recordedAt,
    });

    console.log('[HealthKit] Synced to backend');
    return true;
  } catch (error) {
    console.error('[HealthKit] Sync failed:', error);
    return false;
  }
}

// ─── WHOOP OAUTH FLOW ────────────────────────────────────────────────────────
// WHOOP uses OAuth 2.0 — the flow is:
// 1. Open WHOOP auth URL in browser
// 2. User authorizes → redirect with code
// 3. Exchange code for tokens on backend
// 4. Backend fetches WHOOP data via API

export async function initiateWhoopAuth(): Promise<string> {
  try {
    const res = await api.get('/biometrics/whoop/auth-url');
    return res.data.auth_url;
  } catch (error) {
    console.error('[WHOOP] Failed to get auth URL:', error);
    throw error;
  }
}

export async function exchangeWhoopCode(code: string): Promise<boolean> {
  try {
    await api.post('/biometrics/whoop/callback', { code });
    return true;
  } catch (error) {
    console.error('[WHOOP] Code exchange failed:', error);
    return false;
  }
}

export async function syncWhoopData(): Promise<boolean> {
  try {
    await api.post('/biometrics/whoop/sync');
    return true;
  } catch (error) {
    console.error('[WHOOP] Sync failed:', error);
    return false;
  }
}

// ─── GET BIOMETRIC HISTORY FROM BACKEND ──────────────────────────────────────
export async function getBiometricHistory(days: number = 7): Promise<any[]> {
  try {
    const res = await api.get(`/biometrics/history?days=${days}`);
    return res.data;
  } catch (error) {
    console.error('[Biometrics] History fetch failed:', error);
    return [];
  }
}

// ─── GET LATEST BIOMETRICS ───────────────────────────────────────────────────
export async function getLatestBiometrics(): Promise<any | null> {
  try {
    const history = await getBiometricHistory(1);
    return history.length > 0 ? history[0] : null;
  } catch (error) {
    return null;
  }
}

// ─── AUTO-SYNC SETUP ─────────────────────────────────────────────────────────
// Call this on app launch to set up periodic HealthKit syncing
let syncInterval: ReturnType<typeof setInterval> | null = null;

export function startAutoSync(intervalMinutes: number = 30): void {
  if (syncInterval) return;

  // Sync immediately
  syncHealthKitToBackend();

  // Then periodically
  syncInterval = setInterval(() => {
    syncHealthKitToBackend();
  }, intervalMinutes * 60 * 1000);

  console.log(`[HealthKit] Auto-sync started (every ${intervalMinutes}min)`);
}

export function stopAutoSync(): void {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
    console.log('[HealthKit] Auto-sync stopped');
  }
}
