import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';

// ─── BUDGET STRIP ────────────────────────────────────────────────────────────
interface BudgetStripProps {
  spent: number;
  allocated: number;
  remaining?: number;
}

export default function BudgetStrip({ spent, allocated, remaining }: BudgetStripProps) {
  const safeSpent = spent || 0;
  const safeAllocated = allocated || 0;
  const safeRemaining = remaining != null ? remaining : safeAllocated - safeSpent;

  const percent = safeAllocated > 0 ? (safeSpent / safeAllocated) * 100 : 0;
  const isWarning = percent > 75;
  const isDanger = percent >= 95;

  return (
    <View style={styles.strip}>
      <View style={styles.stripContent}>
        {/* Left: Spent */}
        <View>
          <Text style={styles.spentLabel}>Spent</Text>
          <Text style={styles.spentAmount}>${safeSpent.toFixed(2)}</Text>
        </View>

        {/* Center: Progress Bar */}
        <View style={styles.barContainer}>
          <View style={styles.barBg}>
            <View style={[
              styles.barFill,
              { width: `${Math.min(percent, 100)}%` },
              isWarning && styles.barFillWarning,
              isDanger && styles.barFillDanger,
            ]} />
          </View>
          <Text style={[styles.barPercent, isWarning && styles.barPercentWarning]}>
            {percent.toFixed(0)}%
          </Text>
        </View>

        {/* Right: Remaining */}
        <View style={styles.rightAlign}>
          <Text style={styles.remainingLabel}>Left</Text>
          <Text style={[styles.remainingAmount, isDanger && styles.remainingAmountDanger]}>
            ${safeRemaining.toFixed(2)}
          </Text>
        </View>
      </View>
    </View>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  strip: {
    backgroundColor: Colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
  },
  stripContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  spentLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray400,
  },
  spentAmount: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.gray900,
  },
  barContainer: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  barBg: {
    width: '100%',
    height: 6,
    backgroundColor: Colors.gray200,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.full,
  },
  barFillWarning: {
    backgroundColor: Colors.warning,
  },
  barFillDanger: {
    backgroundColor: Colors.error,
  },
  barPercent: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray400,
    fontWeight: Typography.weights.medium,
  },
  barPercentWarning: {
    color: Colors.warning,
  },
  rightAlign: {
    alignItems: 'flex-end',
  },
  remainingLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray400,
  },
  remainingAmount: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.success,
  },
  remainingAmountDanger: {
    color: Colors.error,
  },
});
