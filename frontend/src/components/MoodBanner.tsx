import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { MoodAnalysis } from '../store/slices/biometricsSlice';

// ─── MOOD LABEL MAP ──────────────────────────────────────────────────────────
const MOOD_INFO: Record<string, { emoji: string; label: string; gradient: string }> = {
  low_recovery:  { emoji: '😴', label: 'Recovery Mode',   gradient: '#8B5CF6' },
  high_stress:   { emoji: '🧘', label: 'Stress Relief',   gradient: '#EF4444' },
  poor_sleep:    { emoji: '🌙', label: 'Sleep Support',   gradient: '#1E40AF' },
  high_strain:   { emoji: '💪', label: 'Refuel & Recover', gradient: '#EA580C' },
  low_hrv:       { emoji: '💓', label: 'Heart Health',    gradient: '#0891B2' },
  elevated_rhr:  { emoji: '❤️', label: 'Calm & Balance',  gradient: '#DB2777' },
};

// ─── MOOD BANNER ─────────────────────────────────────────────────────────────
interface MoodBannerProps {
  analysis: MoodAnalysis;
}

export default function MoodBanner({ analysis }: MoodBannerProps) {
  if (!analysis.primaryTrigger) return null;

  const info = MOOD_INFO[analysis.primaryTrigger] || {
    emoji: '🍽️',
    label: 'Personalized Meal',
    gradient: Colors.primary,
  };

  return (
    <TouchableOpacity
      style={[styles.banner, { backgroundColor: info.gradient }]}
      activeOpacity={0.85}
      onPress={() => {}} // TODO: navigate to filtered recipe list
    >
      <View style={styles.bannerLeft}>
        <Text style={styles.bannerEmoji}>{info.emoji}</Text>
        <View>
          <Text style={styles.bannerTitle}>{info.label}</Text>
          <Text style={styles.bannerSubtext}>
            {analysis.recommendedNutrients.slice(0, 3).join(' • ')}
          </Text>
        </View>
      </View>
      <Text style={styles.bannerCta}>See meals →</Text>
    </TouchableOpacity>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: Spacing.base,
    marginBottom: Spacing.sm,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  bannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  bannerEmoji: {
    fontSize: 24,
  },
  bannerTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
  },
  bannerSubtext: {
    fontSize: Typography.sizes.xs,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 1,
  },
  bannerCta: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: 'rgba(255,255,255,0.9)',
  },
});
