import React from 'react';
import { Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/colors';

// ─── TYPES ───────────────────────────────────────────────────────────────────
export type BadgeVariant = 'success' | 'warning' | 'error' | 'info';
export type MealTier    = 'basic' | 'standard' | 'premium';

interface BadgeProps {
  variant: BadgeVariant | 'tier';
  children: React.ReactNode;
  tier?: MealTier;           // required only when variant === 'tier'
  style?: ViewStyle;
}

// ─── COLOR MAPS ──────────────────────────────────────────────────────────────
// Status variants use tinted backgrounds so they stay legible on white Cards.
const STATUS_COLORS: Record<BadgeVariant, { bg: string; text: string }> = {
  success: { bg: Colors.successLight,  text: Colors.success  },   // #ECFDF5 / #10B981
  warning: { bg: Colors.warningLight,  text: Colors.warning  },   // #FFFBEB / #F59E0B
  error:   { bg: Colors.errorLight,    text: Colors.error    },   // #FEF2F2 / #EF4444
  info:    { bg: Colors.infoLight,     text: Colors.info     },   // #EFF6FF / #3B82F6
};

// Tier badges sit on top of cuisine-gradient image areas so they use solid
// saturated fills + white text to punch through.
const TIER_COLORS: Record<MealTier, { bg: string; text: string }> = {
  basic:    { bg: Colors.tierBasic,    text: Colors.white },   // #10B981
  standard: { bg: Colors.tierStandard, text: Colors.white },   // #3B82F6
  premium:  { bg: Colors.tierPremium,  text: Colors.white },   // #F59E0B
};

// ─── BADGE ───────────────────────────────────────────────────────────────────
export default function Badge({ variant, children, tier, style }: BadgeProps) {
  let bg: string;
  let text: string;

  if (variant === 'tier') {
    const resolved = TIER_COLORS[tier ?? 'standard'];
    bg   = resolved.bg;
    text = resolved.text;
  } else {
    const resolved = STATUS_COLORS[variant];
    bg   = resolved.bg;
    text = resolved.text;
  }

  return (
    <Text
      style={[
        styles.base,
        { backgroundColor: bg, color: text },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  base: {
    fontSize: Typography.sizes.xs,                 // 10
    fontWeight: Typography.weights.bold,           // '700'
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    paddingHorizontal: Spacing.sm,                 // 8
    paddingVertical: 3,
    borderRadius: BorderRadius.full,               // pill
    alignSelf: 'flex-start',                       // shrink-wrap to content width
  },
});
