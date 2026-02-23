import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, ActivityIndicator, Dimensions, FlatList,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { RootState, AppDispatch } from '../store/store';
import {
  fetchTodaysWorkout, fetchTemplates, fetchSessionHistory,
  startWorkoutSession, fetchFitnessStats,
} from '../store/slices/workoutSlice';
import { useNavigation } from '@react-navigation/native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function WorkoutScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const navigation = useNavigation<any>();
  const { todaysWorkout, templates, sessionHistory, activeSession, fitnessStats, isLoading } =
    useSelector((state: RootState) => state.workout);

  const [tab, setTab] = useState<'today' | 'templates' | 'history'>('today');

  useEffect(() => {
    dispatch(fetchTodaysWorkout());
    dispatch(fetchTemplates());
    dispatch(fetchSessionHistory());
    dispatch(fetchFitnessStats());
  }, []);

  const handleStartWorkout = async (templateId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await dispatch(startWorkoutSession({ templateId })).unwrap();
      navigation.navigate('WorkoutSession');
    } catch (error) {
      console.error('Failed to start workout:', error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Workouts</Text>
        {fitnessStats && (
          <View style={styles.statsRow}>
            <View style={styles.statBadge}>
              <Text style={styles.statValue}>{fitnessStats.this_week?.workouts || 0}</Text>
              <Text style={styles.statLabel}>This Week</Text>
            </View>
            <View style={styles.statBadge}>
              <Text style={styles.statValue}>{fitnessStats.all_time?.total_workouts || 0}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={styles.statBadge}>
              <Text style={styles.statValue}>{fitnessStats.personal_records_count || 0}</Text>
              <Text style={styles.statLabel}>PRs</Text>
            </View>
          </View>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {(['today', 'templates', 'history'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'today' ? "Today" : t === 'templates' ? 'Templates' : 'History'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.biometricMint} />
        </View>
      )}

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* TODAY TAB */}
        {tab === 'today' && (
          <>
            {activeSession ? (
              <TouchableOpacity
                style={styles.activeSessionCard}
                onPress={() => navigation.navigate('WorkoutSession')}
              >
                <Text style={styles.activeSessionLabel}>🔥 Active Session</Text>
                <Text style={styles.activeSessionText}>Tap to continue your workout</Text>
              </TouchableOpacity>
            ) : todaysWorkout ? (
              <View style={styles.todayCard}>
                <View style={styles.todayHeader}>
                  <Text style={styles.todayIcon}>{todaysWorkout.icon || '💪'}</Text>
                  <View style={styles.todayInfo}>
                    <Text style={styles.todayName}>{todaysWorkout.name}</Text>
                    <Text style={styles.todayType}>{todaysWorkout.workout_type} • {todaysWorkout.estimated_duration_min} min</Text>
                  </View>
                </View>

                {todaysWorkout.exercises?.map((ex: any, idx: number) => (
                  <View key={idx} style={styles.exerciseRow}>
                    <Text style={styles.exerciseNum}>{idx + 1}</Text>
                    <View style={styles.exerciseInfo}>
                      <Text style={styles.exerciseName}>{ex.exercise_name}</Text>
                      <Text style={styles.exerciseMeta}>
                        {ex.default_sets} sets × {ex.default_reps} reps
                        {ex.default_weight_kg > 0 ? ` • ${ex.default_weight_kg}kg` : ''}
                      </Text>
                    </View>
                    <Text style={styles.exerciseMuscle}>{ex.muscle_group}</Text>
                  </View>
                ))}

                <TouchableOpacity
                  style={styles.startButton}
                  onPress={() => handleStartWorkout(todaysWorkout.template_id)}
                >
                  <Text style={styles.startButtonText}>Start Workout 🏋️</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>🧘</Text>
                <Text style={styles.emptyTitle}>Rest Day</Text>
                <Text style={styles.emptyText}>No workout scheduled. Recover and come back stronger!</Text>
                <TouchableOpacity style={styles.browseBtn} onPress={() => setTab('templates')}>
                  <Text style={styles.browseBtnText}>Browse Templates</Text>
                </TouchableOpacity>
              </View>
            )}
          </>
        )}

        {/* TEMPLATES TAB */}
        {tab === 'templates' && (
          <View style={styles.templatesGrid}>
            {templates.map((tmpl: any) => (
              <TouchableOpacity
                key={tmpl.template_id}
                style={[styles.templateCard, { borderLeftColor: tmpl.color || Colors.primary }]}
                onPress={() => handleStartWorkout(tmpl.template_id)}
              >
                <Text style={styles.templateIcon}>{tmpl.icon || '💪'}</Text>
                <Text style={styles.templateName}>{tmpl.name}</Text>
                <Text style={styles.templateMeta}>
                  {tmpl.workout_type} • {tmpl.estimated_duration_min}min • {tmpl.difficulty}
                </Text>
                <Text style={styles.templateExCount}>
                  {tmpl.exercises?.length || 0} exercises
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* HISTORY TAB */}
        {tab === 'history' && (
          <>
            {sessionHistory.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>📝</Text>
                <Text style={styles.emptyTitle}>No workouts yet</Text>
                <Text style={styles.emptyText}>Complete your first workout to see it here</Text>
              </View>
            ) : (
              sessionHistory.map((session: any) => (
                <View key={session.session_id} style={styles.historyCard}>
                  <View style={styles.historyHeader}>
                    <Text style={styles.historyIcon}>{session.icon || '🏋️'}</Text>
                    <View style={styles.historyInfo}>
                      <Text style={styles.historyName}>{session.template_name || 'Workout'}</Text>
                      <Text style={styles.historyDate}>
                        {new Date(session.started_at).toLocaleDateString('en-US', {
                          weekday: 'short', month: 'short', day: 'numeric'
                        })}
                      </Text>
                    </View>
                    {session.rating && (
                      <Text style={styles.historyRating}>{'⭐'.repeat(session.rating)}</Text>
                    )}
                  </View>
                  <View style={styles.historyStats}>
                    <Text style={styles.historyStatItem}>⏱ {session.duration_min}min</Text>
                    <Text style={styles.historyStatItem}>🏋️ {Math.round(session.total_volume_kg)}kg</Text>
                    <Text style={styles.historyStatItem}>🔥 {session.estimated_calories}cal</Text>
                  </View>
                </View>
              ))
            )}
          </>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  headerTitle: { fontSize: 28, fontWeight: '800', color: Colors.gray900 },
  statsRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  statBadge: { flex: 1, backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: 12, alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '800', color: Colors.neonGreen },
  statLabel: { fontSize: 11, color: Colors.gray500, marginTop: 2 },

  tabRow: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 12, gap: 8 },
  tab: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: Colors.gray200 },
  tabActive: { backgroundColor: Colors.deepObsidian },
  tabText: { fontSize: 13, fontWeight: '600', color: Colors.gray600 },
  tabTextActive: { color: Colors.biometricMint },

  content: { flex: 1, paddingHorizontal: 20 },
  loadingContainer: { padding: 40, alignItems: 'center' },

  // Today's workout
  todayCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.xl, padding: 20, marginBottom: 16 },
  todayHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  todayIcon: { fontSize: 36, marginRight: 12 },
  todayInfo: { flex: 1 },
  todayName: { fontSize: 20, fontWeight: '700', color: Colors.gray900 },
  todayType: { fontSize: 13, color: Colors.gray500, marginTop: 2 },

  exerciseRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.gray100 },
  exerciseNum: { width: 24, fontSize: 14, fontWeight: '700', color: Colors.gray400 },
  exerciseInfo: { flex: 1 },
  exerciseName: { fontSize: 14, fontWeight: '600', color: Colors.gray800 },
  exerciseMeta: { fontSize: 12, color: Colors.gray500, marginTop: 2 },
  exerciseMuscle: { fontSize: 11, color: Colors.primary, fontWeight: '600', textTransform: 'capitalize' },

  startButton: {
    backgroundColor: Colors.neonGreen, borderRadius: BorderRadius.lg,
    paddingVertical: 14, alignItems: 'center', marginTop: 16,
  },
  startButtonText: { fontSize: 16, fontWeight: '700', color: Colors.white },

  // Active session
  activeSessionCard: {
    backgroundColor: Colors.alertAmber, borderRadius: BorderRadius.xl,
    padding: 20, alignItems: 'center', marginBottom: 16,
  },
  activeSessionLabel: { fontSize: 18, fontWeight: '700', color: Colors.gray900 },
  activeSessionText: { fontSize: 13, color: Colors.gray700, marginTop: 4 },

  // Empty state
  emptyCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.xl, padding: 32, alignItems: 'center', marginBottom: 16 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.gray900 },
  emptyText: { fontSize: 13, color: Colors.gray500, textAlign: 'center', marginTop: 4 },
  browseBtn: { marginTop: 16, backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 20 },
  browseBtnText: { color: Colors.white, fontWeight: '600', fontSize: 14 },

  // Templates
  templatesGrid: { gap: 12 },
  templateCard: {
    backgroundColor: Colors.white, borderRadius: BorderRadius.lg,
    padding: 16, borderLeftWidth: 4,
  },
  templateIcon: { fontSize: 24, marginBottom: 8 },
  templateName: { fontSize: 16, fontWeight: '700', color: Colors.gray900 },
  templateMeta: { fontSize: 12, color: Colors.gray500, marginTop: 4, textTransform: 'capitalize' },
  templateExCount: { fontSize: 11, color: Colors.primary, fontWeight: '600', marginTop: 4 },

  // History
  historyCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: 16, marginBottom: 10 },
  historyHeader: { flexDirection: 'row', alignItems: 'center' },
  historyIcon: { fontSize: 24, marginRight: 10 },
  historyInfo: { flex: 1 },
  historyName: { fontSize: 15, fontWeight: '600', color: Colors.gray900 },
  historyDate: { fontSize: 12, color: Colors.gray500, marginTop: 2 },
  historyRating: { fontSize: 12 },
  historyStats: { flexDirection: 'row', gap: 16, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.gray100 },
  historyStatItem: { fontSize: 12, color: Colors.gray600 },
});
