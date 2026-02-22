import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { AISuggestion } from '../services/aiService';

// ─── PROPS ───────────────────────────────────────────────────────────────────
interface AISuggestionCardProps {
  suggestion: AISuggestion | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onMealTap: (recipeId: string, recipeName: string) => void;
}

// ─── SEVERITY COLORS ─────────────────────────────────────────────────────────
const SEVERITY_STYLE: Record<string, { bg: string; text: string; border: string }> = {
  ok:       { bg: Colors.successLight,  text: Colors.success,  border: Colors.success },
  warning:  { bg: Colors.warningLight,  text: Colors.warning,  border: Colors.warning },
  critical: { bg: Colors.errorLight,    text: Colors.error,    border: Colors.error },
};

// ─── MATCH SCORE BAR ─────────────────────────────────────────────────────────
function MatchScoreBar({ score }: { score: number }) {
  const pct = (score / 10) * 100;
  const color = score >= 8 ? Colors.success : score >= 5 ? Colors.warning : Colors.error;
  return (
    <View style={styles.scoreRow}>
      <Text style={styles.scoreLabel}>Match</Text>
      <View style={styles.scoreBg}>
        <View style={[styles.scoreFill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
      <Text style={[styles.scoreNum, { color }]}>{score}/10</Text>
    </View>
  );
}

// ─── INSIGHT PILL ────────────────────────────────────────────────────────────
function InsightPill({ emoji, title, message, severity, extra }: {
  emoji: string;
  title: string;
  message: string;
  severity?: string;
  extra?: string;
}) {
  const style = severity ? SEVERITY_STYLE[severity] || SEVERITY_STYLE.ok : { bg: Colors.primaryLight, text: Colors.primary, border: Colors.primary };
  return (
    <View style={[styles.pill, { backgroundColor: style.bg, borderLeftColor: style.border }]}>
      <View style={styles.pillHeader}>
        <Text style={styles.pillEmoji}>{emoji}</Text>
        <Text style={[styles.pillTitle, { color: style.text }]}>{title}</Text>
      </View>
      <Text style={styles.pillMessage}>{message}</Text>
      {extra && <Text style={styles.pillExtra}>{extra}</Text>}
    </View>
  );
}

// ─── LOADING SKELETON ────────────────────────────────────────────────────────
function LoadingSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.skeletonTip} />
      <View style={styles.skeletonMeal} />
      <View style={styles.skeletonPills}>
        <View style={styles.skeletonPill} />
        <View style={styles.skeletonPill} />
        <View style={styles.skeletonPill} />
      </View>
    </View>
  );
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────
export default function AISuggestionCard({
  suggestion,
  isLoading,
  error,
  onRetry,
  onMealTap,
}: AISuggestionCardProps) {
  // ── Loading ──
  if (isLoading && !suggestion) {
    return <LoadingSkeleton />;
  }

  // ── Error ──
  if (error && !suggestion) {
    return (
      <View style={styles.card}>
        <View style={styles.errorInner}>
          <Text style={styles.errorEmoji}>⚠️</Text>
          <Text style={styles.errorText}>Couldn't load AI suggestion</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={onRetry}>
            <Text style={styles.retryBtnText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ── No data yet ──
  if (!suggestion) return null;

  const { topPick, budgetInsight, pantryInsight, moodInsight, conversationalTip } = suggestion;

  return (
    <View style={styles.card}>
      {/* Conversational tip — the "hey user" nudge */}
      <View style={styles.tipRow}>
        <Text style={styles.tipEmoji}>🤖</Text>
        <Text style={styles.tipText}>{conversationalTip}</Text>
      </View>

      {/* Top Meal Pick */}
      <TouchableOpacity
        style={styles.mealPick}
        onPress={() => onMealTap(topPick.recipeId, topPick.recipeName)}
        activeOpacity={0.88}
      >
        <View style={styles.mealPickHeader}>
          <View style={styles.mealPickBadge}>
            <Text style={styles.mealPickBadgeText}>⭐ AI Pick</Text>
          </View>
          <MatchScoreBar score={topPick.matchScore} />
        </View>
        <Text style={styles.mealPickName}>{topPick.recipeName}</Text>
        <Text style={styles.mealPickReason}>{topPick.reason}</Text>
        <Text style={styles.mealPickCta}>Tap to view recipe →</Text>
      </TouchableOpacity>

      {/* Three insight pills */}
      <InsightPill
        emoji="💰"
        title="Budget"
        message={budgetInsight.message}
        severity={budgetInsight.severity}
      />
      <InsightPill
        emoji="📦"
        title="Pantry"
        message={pantryInsight.message}
        extra={pantryInsight.urgentItems.length > 0 ? `Use soon: ${pantryInsight.urgentItems.join(', ')}` : undefined}
      />
      <InsightPill
        emoji="🧠"
        title="Mood & Health"
        message={moodInsight.message}
        extra={moodInsight.recommendedNutrients.length > 0 ? `Focus on: ${moodInsight.recommendedNutrients.join(', ')}` : undefined}
      />
    </View>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.base,
    marginBottom: Spacing.base,
  },

  // ── Tip row ──
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  tipEmoji: {
    fontSize: 20,
    flexShrink: 0,
  },
  tipText: {
    flex: 1,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.medium,
    color: Colors.primary,
    lineHeight: 18,
  },

  // ── Meal pick ──
  mealPick: {
    backgroundColor: Colors.cardBackground,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 2,
    borderColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  mealPickHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  mealPickBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  mealPickBadgeText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
  },
  mealPickName: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.gray900,
    marginBottom: Spacing.xs,
  },
  mealPickReason: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray600,
    lineHeight: 17,
    marginBottom: Spacing.sm,
  },
  mealPickCta: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.primary,
  },

  // ── Score bar ──
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  scoreLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray400,
  },
  scoreBg: {
    width: 48,
    height: 5,
    backgroundColor: Colors.gray200,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  scoreFill: {
    height: '100%',
    borderRadius: BorderRadius.full,
  },
  scoreNum: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.bold,
  },

  // ── Insight pill ──
  pill: {
    borderLeftWidth: 3,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  pillHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: 3,
  },
  pillEmoji: {
    fontSize: 14,
  },
  pillTitle: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
  },
  pillMessage: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray700,
    lineHeight: 16,
  },
  pillExtra: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray500,
    marginTop: 3,
    fontStyle: 'italic',
  },

  // ── Error ──
  errorInner: {
    alignItems: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.cardBackground,
    borderRadius: BorderRadius.lg,
  },
  errorEmoji: {
    fontSize: 28,
    marginBottom: Spacing.sm,
  },
  errorText: {
    fontSize: Typography.sizes.base,
    color: Colors.gray600,
    marginBottom: Spacing.sm,
  },
  retryBtn: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  retryBtnText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.primary,
  },

  // ── Loading skeleton ──
  skeletonTip: {
    height: 52,
    backgroundColor: Colors.gray100,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
  },
  skeletonMeal: {
    height: 120,
    backgroundColor: Colors.gray100,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
  },
  skeletonPills: {
    gap: Spacing.xs,
  },
  skeletonPill: {
    height: 48,
    backgroundColor: Colors.gray100,
    borderRadius: BorderRadius.md,
  },
});
