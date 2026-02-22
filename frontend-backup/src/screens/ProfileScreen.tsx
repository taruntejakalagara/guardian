import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Modal,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store/store';
import { syncBiometrics } from '../store/slices/biometricsSlice';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { AIAlertBanner, FloatingAIButton } from '../components/AIFloatingButton';
import AIChatScreen from './AIChatScreen';

// ─── MOOD OPTIONS ────────────────────────────────────────────────────────────
const MOODS = [
  { id: 'happy',   label: '😊 Happy',     color: '#FEF3C7' },
  { id: 'calm',    label: '😌 Calm',      color: '#D1FAE5' },
  { id: 'energetic', label: '⚡ Energetic', color: '#DBEAFE' },
  { id: 'tired',   label: '😴 Tired',     color: '#E0E7FF' },
  { id: 'stressed', label: '😰 Stressed', color: '#FEE2E2' },
  { id: 'sad',     label: '😢 Sad',       color: '#F3E8FF' },
];

// ─── PROFILE SCREEN ──────────────────────────────────────────────────────────
export default function ProfileScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const { heartRate, hrv, sleepScore, moodAnalysis, isLoading } =
    useSelector((state: RootState) => state.biometrics);
  const { isChatOpen } = useSelector((state: RootState) => state.aiChat);

  const [selectedMood, setSelectedMood] = useState<string | null>(null);

  useEffect(() => {
    dispatch(syncBiometrics('manual'));
  }, [dispatch]);

  const handleMoodSelect = (moodId: string) => {
    setSelectedMood(moodId);
    // In a real app, this would dispatch to backend
  };

  return (
    <View style={styles.container}>
      <AIAlertBanner />

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.screenTitle}>👤 Profile & Health</Text>

        {/* Mood selector */}
        <Text style={styles.sectionTitle}>How are you feeling?</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.moodRow}>
          {MOODS.map((mood) => (
            <TouchableOpacity
              key={mood.id}
              style={[
                styles.moodChip,
                { backgroundColor: mood.color },
                selectedMood === mood.id && styles.moodChipSelected,
              ]}
              onPress={() => handleMoodSelect(mood.id)}
            >
              <Text style={[styles.moodChipText, selectedMood === mood.id && styles.moodChipTextSelected]}>
                {mood.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Biometrics grid */}
        <Text style={styles.sectionTitle}>Biometrics</Text>
        {isLoading ? (
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: Spacing.sm }} />
        ) : (
          <View style={styles.bioGrid}>
            <View style={styles.bioCard}>
              <Text style={styles.bioIcon}>❤️</Text>
              <Text style={styles.bioValue}>{heartRate || '—'}</Text>
              <Text style={styles.bioLabel}>Heart Rate</Text>
              <Text style={styles.bioUnit}>bpm</Text>
            </View>
            <View style={styles.bioCard}>
              <Text style={styles.bioIcon}>📊</Text>
              <Text style={styles.bioValue}>{hrv || '—'}</Text>
              <Text style={styles.bioLabel}>HRV</Text>
              <Text style={styles.bioUnit}>ms</Text>
            </View>
            <View style={styles.bioCard}>
              <Text style={styles.bioIcon}>🌙</Text>
              <Text style={styles.bioValue}>{sleepScore || '—'}</Text>
              <Text style={styles.bioLabel}>Sleep</Text>
              <Text style={styles.bioUnit}>score</Text>
            </View>
            <View style={styles.bioCard}>
              <Text style={styles.bioIcon}>🔄</Text>
              <Text style={styles.bioValue}>Manual</Text>
              <Text style={styles.bioLabel}>Source</Text>
              <Text style={styles.bioUnit}>device</Text>
            </View>
          </View>
        )}

        {/* Mood analysis */}
        {moodAnalysis && (
          <View style={styles.analysisCard}>
            <Text style={styles.analysisTitle}>🧠 Mood Analysis</Text>
            <Text style={styles.analysisText}>{moodAnalysis}</Text>
          </View>
        )}

        {/* WHOOP placeholder */}
        <View style={styles.whoopCard}>
          <Text style={styles.whoopTitle}>⌚ WHOOP Integration</Text>
          <Text style={styles.whoopText}>Connect your WHOOP device for real-time biometric sync. Coming soon.</Text>
          <TouchableOpacity style={styles.whoopBtn} disabled>
            <Text style={styles.whoopBtnText}>Connect WHOOP (soon)</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <FloatingAIButton />

      <Modal visible={isChatOpen} animationType="slide" presentationStyle="pageSheet">
        <AIChatScreen />
      </Modal>
    </View>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  screenTitle: { fontSize: Typography.sizes.xl, fontWeight: Typography.weights.bold, color: Colors.textPrimary, paddingHorizontal: Spacing.md, paddingTop: Spacing.md, paddingBottom: Spacing.sm },
  sectionTitle: { fontSize: Typography.sizes.base, fontWeight: Typography.weights.bold, color: Colors.textPrimary, paddingHorizontal: Spacing.md, marginTop: Spacing.md, marginBottom: Spacing.sm },
  // Mood
  moodRow: { paddingHorizontal: Spacing.md, marginBottom: Spacing.sm },
  moodChip: { paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs, borderRadius: BorderRadius.md, marginRight: Spacing.xs, borderWidth: 1, borderColor: 'transparent' },
  moodChipSelected: { borderColor: Colors.primary, borderWidth: 2 },
  moodChipText: { fontSize: Typography.sizes.sm, color: Colors.textPrimary, fontWeight: Typography.weights.medium },
  moodChipTextSelected: { fontWeight: Typography.weights.bold },
  // Bio grid
  bioGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs, paddingHorizontal: Spacing.md },
  bioCard: { width: '48%', backgroundColor: Colors.cardBackground, borderRadius: BorderRadius.md, padding: Spacing.sm, alignItems: 'center' },
  bioIcon: { fontSize: 22, marginBottom: 4 },
  bioValue: { fontSize: Typography.sizes.lg, fontWeight: Typography.weights.bold, color: Colors.textPrimary },
  bioLabel: { fontSize: Typography.sizes.xs, color: Colors.gray500, marginTop: 2 },
  bioUnit: { fontSize: Typography.sizes.xs, color: Colors.gray400 },
  // Analysis
  analysisCard: { marginHorizontal: Spacing.md, marginTop: Spacing.md, backgroundColor: Colors.cardBackground, borderRadius: BorderRadius.md, padding: Spacing.sm },
  analysisTitle: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.bold, color: Colors.textPrimary },
  analysisText: { fontSize: Typography.sizes.sm, color: Colors.gray600, marginTop: 4 },
  // WHOOP
  whoopCard: { marginHorizontal: Spacing.md, marginTop: Spacing.md, backgroundColor: '#F0FDF4', borderRadius: BorderRadius.md, padding: Spacing.sm, borderWidth: 1, borderColor: '#86EFAC' },
  whoopTitle: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.bold, color: '#166534' },
  whoopText: { fontSize: Typography.sizes.xs, color: '#166534', marginTop: 4 },
  whoopBtn: { marginTop: Spacing.xs, backgroundColor: '#D1FAE5', borderRadius: BorderRadius.sm, paddingVertical: Spacing.xs, alignItems: 'center' },
  whoopBtnText: { fontSize: Typography.sizes.xs, color: '#166534', fontWeight: Typography.weights.semibold },
});
