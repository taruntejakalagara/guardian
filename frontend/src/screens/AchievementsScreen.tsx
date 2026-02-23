import React, { useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, Dimensions,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { Colors, BorderRadius } from '../constants/colors';
import { RootState, AppDispatch } from '../store/store';
import { fetchAchievements, fetchUserStats, checkAchievements } from '../store/slices/workoutSlice';

const TIER_COLORS: Record<string, string> = {
  bronze: '#CD7F32',
  silver: '#C0C0C0',
  gold: '#FFD700',
  platinum: '#E5E4E2',
};

export default function AchievementsScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const navigation = useNavigation<any>();
  const { achievements, achievementsSummary, userStats } = useSelector((state: RootState) => state.workout);

  useEffect(() => {
    dispatch(fetchAchievements());
    dispatch(fetchUserStats());
  }, []);

  const handleCheckAchievements = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const result = await dispatch(checkAchievements()).unwrap();
    if (result.count > 0) {
      dispatch(fetchAchievements());
      dispatch(fetchUserStats());
    }
  };

  const unlockedList = achievements.filter((a: any) => a.unlocked);
  const lockedList = achievements.filter((a: any) => !a.unlocked);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backBtn}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Achievements</Text>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>⭐</Text>
            <Text style={styles.statValue}>{userStats?.total_points || 0}</Text>
            <Text style={styles.statLabel}>Points</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>🏆</Text>
            <Text style={styles.statValue}>
              {achievementsSummary?.unlocked || 0}/{achievementsSummary?.total || 0}
            </Text>
            <Text style={styles.statLabel}>Badges</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>🔥</Text>
            <Text style={styles.statValue}>{userStats?.current_streak || 0}</Text>
            <Text style={styles.statLabel}>Streak</Text>
          </View>
        </View>

        {/* Progress Bar */}
        {achievementsSummary && (
          <View style={styles.progressSection}>
            <View style={styles.progressRow}>
              <Text style={styles.progressLabel}>Completion</Text>
              <Text style={styles.progressPct}>{achievementsSummary.completion_pct}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${achievementsSummary.completion_pct}%` }]} />
            </View>
          </View>
        )}

        {/* Check for new achievements */}
        <TouchableOpacity style={styles.checkBtn} onPress={handleCheckAchievements}>
          <Text style={styles.checkBtnText}>🔍 Check for New Achievements</Text>
        </TouchableOpacity>

        {/* Unlocked */}
        {unlockedList.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Unlocked 🎉</Text>
            <View style={styles.badgeGrid}>
              {unlockedList.map((a: any) => (
                <View key={a.achievement_id} style={[styles.badgeCard, { borderColor: TIER_COLORS[a.tier] || Colors.gray300 }]}>
                  <Text style={styles.badgeIcon}>{a.icon}</Text>
                  <Text style={styles.badgeName}>{a.name}</Text>
                  <Text style={styles.badgeDesc}>{a.description}</Text>
                  <View style={[styles.tierBadge, { backgroundColor: TIER_COLORS[a.tier] || Colors.gray300 }]}>
                    <Text style={styles.tierText}>{a.tier} • {a.points}pts</Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        {/* Locked */}
        {lockedList.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Locked 🔒</Text>
            <View style={styles.badgeGrid}>
              {lockedList.map((a: any) => (
                <View key={a.achievement_id} style={[styles.badgeCard, styles.badgeCardLocked]}>
                  <Text style={[styles.badgeIcon, { opacity: 0.3 }]}>
                    {a.icon}
                  </Text>
                  <Text style={[styles.badgeName, { color: Colors.gray400 }]}>{a.name}</Text>
                  <Text style={styles.badgeDesc}>{a.description}</Text>
                  <View style={[styles.tierBadge, { backgroundColor: Colors.gray300 }]}>
                    <Text style={styles.tierText}>{a.tier} • {a.points}pts</Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  scroll: { paddingHorizontal: 20, paddingTop: 16 },

  header: { marginBottom: 20 },
  backBtn: { fontSize: 15, fontWeight: '600', color: Colors.primary, marginBottom: 8 },
  title: { fontSize: 28, fontWeight: '800', color: Colors.gray900 },

  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: 16, alignItems: 'center' },
  statEmoji: { fontSize: 24, marginBottom: 4 },
  statValue: { fontSize: 22, fontWeight: '800', color: Colors.gray900 },
  statLabel: { fontSize: 11, color: Colors.gray500, marginTop: 2 },

  progressSection: { backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: 16, marginBottom: 16 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressLabel: { fontSize: 14, fontWeight: '600', color: Colors.gray700 },
  progressPct: { fontSize: 14, fontWeight: '800', color: Colors.neonGreen },
  progressTrack: { height: 8, backgroundColor: Colors.gray200, borderRadius: 4 },
  progressFill: { height: 8, backgroundColor: Colors.neonGreen, borderRadius: 4 },

  checkBtn: {
    backgroundColor: Colors.primary, borderRadius: BorderRadius.lg,
    paddingVertical: 14, alignItems: 'center', marginBottom: 24,
  },
  checkBtnText: { color: Colors.white, fontSize: 15, fontWeight: '700' },

  sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.gray900, marginBottom: 12 },

  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  badgeCard: {
    width: '47%', backgroundColor: Colors.white, borderRadius: BorderRadius.lg,
    padding: 16, alignItems: 'center', borderWidth: 2,
  },
  badgeCardLocked: { borderColor: Colors.gray200, opacity: 0.7 },
  badgeIcon: { fontSize: 36, marginBottom: 8 },
  badgeName: { fontSize: 14, fontWeight: '700', color: Colors.gray900, textAlign: 'center' },
  badgeDesc: { fontSize: 11, color: Colors.gray500, textAlign: 'center', marginTop: 4 },
  tierBadge: { marginTop: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  tierText: { fontSize: 10, fontWeight: '700', color: Colors.white, textTransform: 'capitalize' },
});
