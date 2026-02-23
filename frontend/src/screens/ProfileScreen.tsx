import React, { useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, Dimensions, Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { Colors, BorderRadius } from '../constants/colors';
import { RootState, AppDispatch } from '../store/store';
import { fetchSubscriptionStatus } from '../store/slices/subscriptionSlice';
import { fetchUserStats, fetchFitnessStats, fetchAchievements } from '../store/slices/workoutSlice';
import { logout } from '../store/slices/authSlice';
import { clearTokens } from '../services/apiClient';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const TIER_CONFIG: Record<string, { label: string; color: string; icon: string }> = {
  trial: { label: 'Free Trial', color: '#F59E0B', icon: '⏳' },
  basic: { label: 'Basic', color: '#6366F1', icon: '🥗' },
  pro: { label: 'Pro', color: '#10B981', icon: '👑' },
  expired: { label: 'Expired', color: '#EF4444', icon: '⚠️' },
};

const QUICK_ACTIONS = [
  { key: 'youtube', icon: '📺', label: 'YouTube Import', screen: 'YouTubeImport' },
  { key: 'camera', icon: '📸', label: 'Food Camera', screen: 'FoodCamera' },
  { key: 'barcode', icon: '📱', label: 'Scan Barcode', screen: 'BarcodeScanner' },
  { key: 'store', icon: '🏪', label: 'Store Guide', screen: 'Store' },
  { key: 'budget', icon: '💰', label: 'Budget', screen: 'Budget' },
  { key: 'pantry', icon: '🥫', label: 'Pantry', screen: 'Pantry' },
  { key: 'achievements', icon: '🏆', label: 'Achievements', screen: 'Achievements' },
  { key: 'wearable', icon: '⌚', label: 'Wearables', screen: 'WearableDashboard' },
  { key: 'chat', icon: '💬', label: 'AI Chat', screen: 'AIChat' },
];

export default function ProfileScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const navigation = useNavigation<any>();
  const { user } = useSelector((state: RootState) => state.auth);
  const { tier, status, trialDaysRemaining, usage, limits } = useSelector((state: RootState) => state.subscription);
  const { userStats, fitnessStats, achievementsSummary } = useSelector((state: RootState) => state.workout);

  useEffect(() => {
    dispatch(fetchSubscriptionStatus());
    dispatch(fetchUserStats());
    dispatch(fetchFitnessStats());
    dispatch(fetchAchievements());
  }, []);

  const tierInfo = TIER_CONFIG[tier || 'expired'] || TIER_CONFIG.expired;

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await clearTokens();
          dispatch(logout());
          navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* User Header */}
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(user?.name || 'U')[0].toUpperCase()}</Text>
          </View>
          <Text style={styles.userName}>{user?.name || 'User'}</Text>
          <Text style={styles.userEmail}>{user?.email || ''}</Text>
        </View>

        {/* Subscription Card */}
        <TouchableOpacity
          style={[styles.subCard, { borderColor: tierInfo.color }]}
          onPress={() => navigation.navigate('Paywall')}
          activeOpacity={0.8}
        >
          <View style={styles.subHeader}>
            <Text style={styles.subIcon}>{tierInfo.icon}</Text>
            <View style={styles.subInfo}>
              <Text style={[styles.subTier, { color: tierInfo.color }]}>{tierInfo.label}</Text>
              {status === 'trialing' && trialDaysRemaining > 0 && (
                <Text style={styles.subDetail}>{Math.ceil(trialDaysRemaining)} days remaining</Text>
              )}
              {status === 'active' && <Text style={styles.subDetail}>Active subscription</Text>}
              {status === 'expired' && <Text style={[styles.subDetail, { color: '#EF4444' }]}>Subscription expired</Text>}
            </View>
            <Text style={styles.subArrow}>→</Text>
          </View>

          {/* Usage Summary */}
          {usage && limits && tier !== 'expired' && (
            <View style={styles.usageRow}>
              <UsageMini label="AI" current={usage.ai_messages || 0} limit={limits.ai_messages} />
              <UsageMini label="Morphs" current={usage.recipe_morphs || 0} limit={limits.recipe_morphs} />
              <UsageMini label="Photos" current={usage.photo_scans || 0} limit={limits.photo_scans} />
            </View>
          )}
        </TouchableOpacity>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <StatCard icon="🍽" value={userStats?.total_meals_logged || 0} label="Meals" />
          <StatCard icon="💪" value={fitnessStats?.all_time?.total_workouts || 0} label="Workouts" />
          <StatCard icon="🔥" value={userStats?.current_streak || 0} label="Streak" />
          <StatCard icon="⭐" value={userStats?.total_points || 0} label="Points" />
        </View>

        {/* Achievements Progress */}
        {achievementsSummary && (
          <TouchableOpacity
            style={styles.achievementsCard}
            onPress={() => navigation.navigate('Achievements')}
          >
            <View style={styles.achHeader}>
              <Text style={styles.achTitle}>🏆 Achievements</Text>
              <Text style={styles.achCount}>
                {achievementsSummary.unlocked}/{achievementsSummary.total}
              </Text>
            </View>
            <View style={styles.achBar}>
              <View style={[styles.achFill, { width: `${achievementsSummary.completion_pct}%` }]} />
            </View>
            <Text style={styles.achPct}>{achievementsSummary.completion_pct}% complete</Text>
          </TouchableOpacity>
        )}

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          {QUICK_ACTIONS.map((action) => (
            <TouchableOpacity
              key={action.key}
              style={styles.actionCard}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                navigation.navigate(action.screen);
              }}
            >
              <Text style={styles.actionIcon}>{action.icon}</Text>
              <Text style={styles.actionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Settings / Actions */}
        <View style={styles.settingsSection}>
          <TouchableOpacity style={styles.settingsRow} onPress={() => navigation.navigate('Paywall')}>
            <Text style={styles.settingsIcon}>💳</Text>
            <Text style={styles.settingsLabel}>Manage Subscription</Text>
            <Text style={styles.settingsArrow}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingsRow} onPress={() => navigation.navigate('NotificationPreferences')}>
            <Text style={styles.settingsIcon}>🔔</Text>
            <Text style={styles.settingsLabel}>Notification Preferences</Text>
            <Text style={styles.settingsArrow}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingsRow}>
            <Text style={styles.settingsIcon}>🔒</Text>
            <Text style={styles.settingsLabel}>Privacy Policy</Text>
            <Text style={styles.settingsArrow}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingsRow}>
            <Text style={styles.settingsIcon}>📄</Text>
            <Text style={styles.settingsLabel}>Terms of Service</Text>
            <Text style={styles.settingsArrow}>›</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingsRow}>
            <Text style={styles.settingsIcon}>🔄</Text>
            <Text style={styles.settingsLabel}>Restore Purchases</Text>
            <Text style={styles.settingsArrow}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <Text style={styles.version}>Health & Budget Guardian v1.0.0</Text>
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────
function StatCard({ icon, value, label }: { icon: string; value: number; label: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function UsageMini({ label, current, limit }: { label: string; current: number; limit: number }) {
  const pct = limit >= 999 ? 0 : Math.min((current / limit) * 100, 100);
  const isUnlimited = limit >= 999;
  return (
    <View style={styles.usageItem}>
      <Text style={styles.usageLabel}>{label}</Text>
      <Text style={styles.usageValue}>
        {isUnlimited ? '∞' : `${current}/${limit}`}
      </Text>
      {!isUnlimited && (
        <View style={styles.usageBar}>
          <View style={[styles.usageFill, { width: `${pct}%`, backgroundColor: pct > 80 ? '#EF4444' : Colors.neonGreen }]} />
        </View>
      )}
    </View>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  scroll: { paddingHorizontal: 20, paddingTop: 20 },

  // Header
  header: { alignItems: 'center', marginBottom: 24 },
  avatar: {
    width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.primary,
    justifyContent: 'center', alignItems: 'center', marginBottom: 12,
  },
  avatarText: { fontSize: 28, fontWeight: '800', color: Colors.white },
  userName: { fontSize: 22, fontWeight: '700', color: Colors.gray900 },
  userEmail: { fontSize: 13, color: Colors.gray500, marginTop: 2 },

  // Subscription
  subCard: {
    backgroundColor: Colors.white, borderRadius: BorderRadius.xl,
    padding: 16, borderWidth: 2, marginBottom: 16,
  },
  subHeader: { flexDirection: 'row', alignItems: 'center' },
  subIcon: { fontSize: 32, marginRight: 12 },
  subInfo: { flex: 1 },
  subTier: { fontSize: 18, fontWeight: '800' },
  subDetail: { fontSize: 12, color: Colors.gray500, marginTop: 2 },
  subArrow: { fontSize: 20, color: Colors.gray400 },

  usageRow: { flexDirection: 'row', gap: 12, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.gray100 },
  usageItem: { flex: 1 },
  usageLabel: { fontSize: 10, fontWeight: '600', color: Colors.gray500 },
  usageValue: { fontSize: 13, fontWeight: '700', color: Colors.gray700, marginTop: 2 },
  usageBar: { height: 3, backgroundColor: Colors.gray200, borderRadius: 2, marginTop: 4 },
  usageFill: { height: 3, borderRadius: 2 },

  // Stats
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: 12, alignItems: 'center' },
  statIcon: { fontSize: 20 },
  statValue: { fontSize: 20, fontWeight: '800', color: Colors.gray900, marginTop: 4 },
  statLabel: { fontSize: 10, color: Colors.gray500, marginTop: 2 },

  // Achievements
  achievementsCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: 16, marginBottom: 16 },
  achHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  achTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray900 },
  achCount: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  achBar: { height: 6, backgroundColor: Colors.gray200, borderRadius: 3 },
  achFill: { height: 6, backgroundColor: Colors.neonGreen, borderRadius: 3 },
  achPct: { fontSize: 11, color: Colors.gray500, marginTop: 4 },

  // Quick Actions
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.gray900, marginBottom: 12 },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  actionCard: {
    width: (SCREEN_WIDTH - 60) / 4, backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg, padding: 12, alignItems: 'center',
  },
  actionIcon: { fontSize: 24, marginBottom: 6 },
  actionLabel: { fontSize: 11, fontWeight: '600', color: Colors.gray700, textAlign: 'center' },

  // Settings
  settingsSection: { backgroundColor: Colors.white, borderRadius: BorderRadius.xl, overflow: 'hidden', marginBottom: 16 },
  settingsRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16,
    borderBottomWidth: 1, borderBottomColor: Colors.gray100,
  },
  settingsIcon: { fontSize: 18, marginRight: 12, width: 24 },
  settingsLabel: { flex: 1, fontSize: 14, fontWeight: '500', color: Colors.gray700 },
  settingsArrow: { fontSize: 20, color: Colors.gray400 },

  // Logout
  logoutBtn: {
    backgroundColor: Colors.white, borderRadius: BorderRadius.lg,
    paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: '#FCA5A5',
  },
  logoutText: { fontSize: 15, fontWeight: '600', color: '#EF4444' },

  version: { textAlign: 'center', fontSize: 11, color: Colors.gray400, marginTop: 16 },
});
