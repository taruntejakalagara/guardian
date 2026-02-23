import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, ActivityIndicator, Alert, Linking, Platform,
  Dimensions,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { Colors, BorderRadius } from '../constants/colors';
import api from '../services/apiClient';
import {
  isHealthKitAvailable, requestHealthKitPermissions,
  syncHealthKitToBackend, getBiometricHistory,
  initiateWhoopAuth, syncWhoopData,
} from '../services/healthKitService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function WearableDashboardScreen() {
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [status, setStatus] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [period, setPeriod] = useState<7 | 14 | 30>(7);

  useEffect(() => {
    loadData();
  }, [period]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statusRes, historyData] = await Promise.all([
        api.get('/wearables/status'),
        getBiometricHistory(period),
      ]);
      setStatus(statusRes.data);
      setHistory(historyData);
    } catch (e) {
      console.error('Failed to load wearable data:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleConnectHealthKit = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const granted = await requestHealthKitPermissions();
    if (granted) {
      setSyncing(true);
      const success = await syncHealthKitToBackend();
      setSyncing(false);
      if (success) {
        Alert.alert('Connected!', 'Apple Health data synced successfully.');
        loadData();
      } else {
        Alert.alert('Sync Failed', 'Could not read HealthKit data. Please try again.');
      }
    } else {
      Alert.alert('Permission Denied', 'Please grant Health access in Settings.');
    }
  };

  const handleConnectWhoop = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const authUrl = await initiateWhoopAuth();
      await Linking.openURL(authUrl);
    } catch (e: any) {
      Alert.alert('WHOOP', e.message || 'Could not start WHOOP connection');
    }
  };

  const handleSyncWhoop = async () => {
    setSyncing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await syncWhoopData();
      loadData();
    } catch (e: any) {
      Alert.alert('Sync Failed', e.message);
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncHealthKit = async () => {
    setSyncing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await syncHealthKitToBackend();
    setSyncing(false);
    loadData();
  };

  const handleDisconnect = async (provider: string) => {
    Alert.alert(`Disconnect ${provider}?`, 'You can reconnect anytime.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Disconnect',
        style: 'destructive',
        onPress: async () => {
          await api.delete(`/wearables/${provider}`);
          loadData();
        },
      },
    ]);
  };

  const latest = status?.latest_metrics;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>⌚ Wearable Dashboard</Text>

        {loading ? (
          <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            {/* Connection Cards */}
            <View style={styles.connectionRow}>
              {/* Apple Health */}
              <View style={styles.connCard}>
                <Text style={styles.connIcon}>🍎</Text>
                <Text style={styles.connName}>Apple Health</Text>
                {status?.connections?.healthkit?.connected ? (
                  <>
                    <Text style={styles.connStatus}>Connected</Text>
                    <TouchableOpacity style={styles.syncBtn} onPress={handleSyncHealthKit} disabled={syncing}>
                      <Text style={styles.syncBtnText}>{syncing ? 'Syncing...' : 'Sync Now'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDisconnect('healthkit')}>
                      <Text style={styles.disconnectText}>Disconnect</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <Text style={styles.connStatusOff}>
                      {isHealthKitAvailable() ? 'Not Connected' : 'iOS Only'}
                    </Text>
                    {isHealthKitAvailable() && (
                      <TouchableOpacity style={styles.connectBtn} onPress={handleConnectHealthKit}>
                        <Text style={styles.connectBtnText}>Connect</Text>
                      </TouchableOpacity>
                    )}
                  </>
                )}
              </View>

              {/* WHOOP */}
              <View style={styles.connCard}>
                <Text style={styles.connIcon}>⚡</Text>
                <Text style={styles.connName}>WHOOP</Text>
                {status?.connections?.whoop?.connected ? (
                  <>
                    <Text style={styles.connStatus}>Connected</Text>
                    <TouchableOpacity style={styles.syncBtn} onPress={handleSyncWhoop} disabled={syncing}>
                      <Text style={styles.syncBtnText}>{syncing ? 'Syncing...' : 'Sync Now'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDisconnect('whoop')}>
                      <Text style={styles.disconnectText}>Disconnect</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <Text style={styles.connStatusOff}>Not Connected</Text>
                    <TouchableOpacity style={styles.connectBtn} onPress={handleConnectWhoop}>
                      <Text style={styles.connectBtnText}>Connect</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>

            {/* Latest Metrics */}
            {latest && (
              <>
                <Text style={styles.sectionTitle}>Today's Metrics</Text>
                <View style={styles.metricsGrid}>
                  <MetricCard icon="💚" label="Recovery" value={latest.recoveryScore} unit="%" color={getRecoveryColor(latest.recoveryScore)} />
                  <MetricCard icon="😴" label="Sleep" value={latest.sleepPerformance} unit="%" color="#8B5CF6" />
                  <MetricCard icon="🔥" label="Strain" value={latest.dailyStrain} unit="" color="#F59E0B" />
                  <MetricCard icon="💓" label="HRV" value={latest.heartRateVariability} unit="ms" color="#EC4899" />
                  <MetricCard icon="❤️" label="Resting HR" value={latest.restingHeartRate} unit="bpm" color="#EF4444" />
                  <MetricCard icon="👟" label="Steps" value={latest.steps?.toLocaleString()} unit="" color="#10B981" />
                  <MetricCard icon="🔥" label="Calories" value={latest.activeCalories} unit="kcal" color="#F97316" />
                  <MetricCard icon="📡" label="Source" value={latest.source} unit="" color={Colors.gray500} />
                </View>
              </>
            )}

            {/* Period Selector */}
            <View style={styles.periodRow}>
              {([7, 14, 30] as const).map((p) => (
                <TouchableOpacity
                  key={p}
                  style={[styles.periodBtn, period === p && styles.periodBtnActive]}
                  onPress={() => setPeriod(p)}
                >
                  <Text style={[styles.periodText, period === p && styles.periodTextActive]}>
                    {p}d
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Trend: Mini sparkline bars for recovery */}
            {history.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Recovery Trend</Text>
                <View style={styles.trendCard}>
                  <View style={styles.barChart}>
                    {history.slice(0, period).reverse().map((item, idx) => {
                      const score = item.recoveryScore || 0;
                      const height = Math.max(4, (score / 100) * 80);
                      return (
                        <View key={idx} style={styles.barWrapper}>
                          <View style={[styles.bar, { height, backgroundColor: getRecoveryColor(score) }]} />
                          <Text style={styles.barLabel}>{score}</Text>
                        </View>
                      );
                    })}
                  </View>
                  <View style={styles.trendLegend}>
                    <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#10B981' }]} /><Text style={styles.legendText}>Good (67+)</Text></View>
                    <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} /><Text style={styles.legendText}>Fair (34-66)</Text></View>
                    <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} /><Text style={styles.legendText}>Low (&lt;34)</Text></View>
                  </View>
                </View>

                {/* HRV Trend */}
                <Text style={styles.sectionTitle}>HRV Trend</Text>
                <View style={styles.trendCard}>
                  <View style={styles.barChart}>
                    {history.slice(0, period).reverse().map((item, idx) => {
                      const hrv = item.heartRateVariability || 0;
                      const height = Math.max(4, (hrv / 120) * 80);
                      return (
                        <View key={idx} style={styles.barWrapper}>
                          <View style={[styles.bar, { height, backgroundColor: hrv > 50 ? '#8B5CF6' : '#EC4899' }]} />
                          <Text style={styles.barLabel}>{hrv}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </>
            )}

            {history.length === 0 && !latest && (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>📊</Text>
                <Text style={styles.emptyTitle}>No Data Yet</Text>
                <Text style={styles.emptyText}>Connect a wearable or log manual biometrics to see your trends.</Text>
              </View>
            )}

            {/* Manual Entry Button */}
            <TouchableOpacity
              style={styles.manualBtn}
              onPress={() => {
                Alert.alert('Manual Entry', 'Coming soon — log recovery, sleep, and heart rate manually.');
              }}
            >
              <Text style={styles.manualBtnText}>✏️ Log Manual Entry</Text>
            </TouchableOpacity>
          </>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────
function MetricCard({ icon, label, value, unit, color }: any) {
  return (
    <View style={styles.metricCard}>
      <Text style={styles.metricIcon}>{icon}</Text>
      <Text style={[styles.metricValue, { color }]}>{value ?? '—'}</Text>
      <Text style={styles.metricUnit}>{unit}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function getRecoveryColor(score: number | null): string {
  if (!score) return Colors.gray400;
  if (score >= 67) return '#10B981';
  if (score >= 34) return '#F59E0B';
  return '#EF4444';
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  scroll: { paddingHorizontal: 20, paddingTop: 16 },
  backBtn: { fontSize: 15, fontWeight: '600', color: Colors.primary, marginBottom: 16 },
  title: { fontSize: 26, fontWeight: '800', color: Colors.gray900, marginBottom: 20 },

  // Connections
  connectionRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  connCard: { flex: 1, backgroundColor: Colors.white, borderRadius: BorderRadius.xl, padding: 16, alignItems: 'center' },
  connIcon: { fontSize: 32, marginBottom: 8 },
  connName: { fontSize: 15, fontWeight: '700', color: Colors.gray900 },
  connStatus: { fontSize: 12, color: '#10B981', fontWeight: '600', marginTop: 4 },
  connStatusOff: { fontSize: 12, color: Colors.gray400, marginTop: 4 },
  connectBtn: { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8, marginTop: 10 },
  connectBtnText: { color: Colors.white, fontWeight: '600', fontSize: 13 },
  syncBtn: { backgroundColor: Colors.neonGreen, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8, marginTop: 10 },
  syncBtnText: { color: Colors.white, fontWeight: '600', fontSize: 13 },
  disconnectText: { color: '#EF4444', fontSize: 11, marginTop: 8 },

  // Metrics
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.gray900, marginBottom: 12 },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  metricCard: { width: (SCREEN_WIDTH - 56) / 4, backgroundColor: Colors.white, borderRadius: 12, padding: 10, alignItems: 'center' },
  metricIcon: { fontSize: 18 },
  metricValue: { fontSize: 16, fontWeight: '800', marginTop: 4 },
  metricUnit: { fontSize: 9, color: Colors.gray500 },
  metricLabel: { fontSize: 9, color: Colors.gray500, marginTop: 2 },

  // Period
  periodRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  periodBtn: { paddingVertical: 6, paddingHorizontal: 16, borderRadius: 16, backgroundColor: Colors.gray200 },
  periodBtnActive: { backgroundColor: Colors.deepObsidian },
  periodText: { fontSize: 13, fontWeight: '600', color: Colors.gray600 },
  periodTextActive: { color: Colors.biometricMint },

  // Trend bars
  trendCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.xl, padding: 16, marginBottom: 16 },
  barChart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 100, gap: 2 },
  barWrapper: { alignItems: 'center', flex: 1 },
  bar: { width: '80%', borderRadius: 3, minHeight: 4 },
  barLabel: { fontSize: 8, color: Colors.gray400, marginTop: 3 },
  trendLegend: { flexDirection: 'row', gap: 12, marginTop: 12, justifyContent: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 10, color: Colors.gray500 },

  // Empty
  emptyCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.xl, padding: 32, alignItems: 'center', marginBottom: 16 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.gray900 },
  emptyText: { fontSize: 13, color: Colors.gray500, textAlign: 'center', marginTop: 4 },

  // Manual
  manualBtn: { backgroundColor: Colors.white, borderRadius: BorderRadius.lg, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: Colors.gray200 },
  manualBtnText: { fontSize: 15, fontWeight: '600', color: Colors.gray700 },
});
