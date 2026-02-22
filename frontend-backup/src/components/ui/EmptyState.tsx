import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/colors';

// ─── TYPES ───────────────────────────────────────────────────────────────────
export type EmptyStateType = 'pantry' | 'biometrics' | 'recipes';

interface EmptyStateProps {
  // Shortcut mode — pass a type and everything auto-resolves
  type?: EmptyStateType;

  // Manual overrides — any of these win over the preset
  icon?: string;
  title?: string;
  message?: string;

  // Optional CTA — button only renders when onAction is provided
  actionLabel?: string;
  onAction?: () => void;
}

// ─── PRESETS ─────────────────────────────────────────────────────────────────
// Bespoke copy for each known empty state.  Emojis instead of an icon library
// so we have zero extra dependencies and consistent sizing on both platforms.
const PRESETS: Record<EmptyStateType, {
  icon: string;
  title: string;
  message: string;
  actionLabel: string;
}> = {
  pantry: {
    icon: '🧺',
    title: 'Your pantry is empty',
    message:
      'Add your first ingredients and the Guardian will start matching them ' +
      'to recipes you can cook right now.',
    actionLabel: 'Add an ingredient',
  },
  biometrics: {
    icon: '💓',
    title: 'No health data yet',
    message:
      'Connect a wearable or log a manual entry so the Guardian can tailor ' +
      'meal suggestions to how you\'re feeling today.',
    actionLabel: 'Log a reading',
  },
  recipes: {
    icon: '🍽️',
    title: 'No meals match your filters',
    message:
      'Try removing a cuisine or mood filter, or reset to see the full recipe library.',
    actionLabel: 'Clear filters',
  },
};

// ─── EMPTY STATE ─────────────────────────────────────────────────────────────
export default function EmptyState({
  type,
  icon,
  title,
  message,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const preset = type ? PRESETS[type] : undefined;

  // Manual props win. If neither is provided, fall back to a safe generic.
  const resolvedIcon    = icon    ?? preset?.icon    ?? '📭';
  const resolvedTitle   = title   ?? preset?.title   ?? 'Nothing here yet';
  const resolvedMessage = message ?? preset?.message ?? 'Check back soon.';
  const resolvedCTA     = actionLabel ?? preset?.actionLabel;

  return (
    <View style={styles.container}>
      {/* Icon */}
      <Text style={styles.icon}>{resolvedIcon}</Text>

      {/* Headline */}
      <Text style={styles.title}>{resolvedTitle}</Text>

      {/* Body */}
      <Text style={styles.message}>{resolvedMessage}</Text>

      {/* CTA — only when the caller wires up an action */}
      {onAction && resolvedCTA && (
        <TouchableOpacity style={styles.ctaButton} onPress={onAction} activeOpacity={0.85}>
          <Text style={styles.ctaLabel}>{resolvedCTA}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,                 // 24
    paddingVertical: Spacing.xxl,                  // 32
  },

  icon: {
    fontSize: 56,
    marginBottom: Spacing.base,                    // 16
    lineHeight: 64,                                // prevents Android emoji clipping
  },

  title: {
    fontSize: Typography.sizes.xl,                 // 20
    fontWeight: Typography.weights.bold,           // '700'
    color: Colors.gray900,
    textAlign: 'center',
    marginBottom: Spacing.sm,                      // 8
    letterSpacing: -0.2,
  },

  message: {
    fontSize: Typography.sizes.base,               // 14
    fontWeight: Typography.weights.regular,        // '400'
    color: Colors.gray500,
    textAlign: 'center',
    lineHeight: Typography.sizes.base * 1.6,       // 22.4
    maxWidth: 280,                                 // keeps lines comfortable on wide screens
    marginBottom: Spacing.lg,                      // 20
  },

  ctaButton: {
    backgroundColor: Colors.primary,               // #6366F1 — the one solid indigo accent
    paddingHorizontal: Spacing.xl,                 // 24
    paddingVertical: Spacing.md,                   // 12
    borderRadius: BorderRadius.full,               // pill
    marginTop: Spacing.xs,
  },

  ctaLabel: {
    fontSize: Typography.sizes.base,               // 14
    fontWeight: Typography.weights.semibold,       // '600'
    color: Colors.white,
    letterSpacing: 0.2,
  },
});
