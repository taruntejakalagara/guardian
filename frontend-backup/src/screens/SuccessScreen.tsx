import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useSelector } from 'react-redux';
import { RootState } from '../store/store';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';

// ── Guardian UI primitives ───────────────────────────────────────────────────
import Card         from '../components/ui/Card';
import Badge        from '../components/ui/Badge';
import { Heading, Subheading, MonospaceData } from '../components/ui/Typography';

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════

const FAST_FOOD_BASELINE = 14.20;   // Average fast-food meal cost (spec)

// ═══════════════════════════════════════════════════════════════════════════════
// SUCCESS SCREEN
//
// Appears immediately after a meal is logged.  Shows:
//   1. Hero celebration — checkmark + empathetic micro-copy
//   2. Money saved — MonospaceData showing the delta vs fast food
//   3. Savings Streak — conditional 'Budget Guardian' badge when last 3 are 'basic'
//   4. Energy Forecast — mock chart (stable homecooked vs spike-crash fast food)
//   5. Return button — navigates back to HomeScreen
//
// Route params expected:
//   - mealName:    string
//   - amount:      number
//   - tier:        'basic' | 'standard' | 'premium'
// ═══════════════════════════════════════════════════════════════════════════════

interface SuccessScreenProps {
  navigation: any;
  route: {
    params: {
      mealName: string;
      amount: number;
      tier: 'basic' | 'standard' | 'premium';
    };
  };
}

export default function SuccessScreen({ navigation, route }: SuccessScreenProps) {
  const { mealName, amount, tier } = route.params;

  // Read the full transaction list from Redux to compute the savings streak
  const { transactions } = useSelector((s: RootState) => s.budget);

  // ── 1. DATA MATH: Money Saved ───────────────────────────────────────────────
  const moneySaved = Math.max(0, FAST_FOOD_BASELINE - amount);

  // ── 2. SAVINGS STREAK: Check if last 3 transactions are all 'basic' ─────────
  // The streak triggers the 'Budget Guardian' badge.
  const last3 = transactions.slice(-3);
  const isStreakActive = last3.length === 3 && last3.every(t => t.tier === 'basic');

  // ── 3. MICRO-COPY: Contextual empathy ───────────────────────────────────────
  // Interpolates the current hour and the money saved into a supportive sentence.
  const currentHour = new Date().getHours();
  const nextMeetingHour = currentHour < 14 ? '2 PM' : 'this evening';

  const microCopy = moneySaved > 0
    ? `Smart move. You're fueled for your ${nextMeetingHour} meeting and $${moneySaved.toFixed(2)} ahead of schedule today.`
    : `Great choice. You stayed on budget and fueled up smart for ${nextMeetingHour}.`;

  // ── 4. ENERGY FORECAST: Mock chart coordinates ──────────────────────────────
  // Two lines: homecooked (stable) vs fast-food (spike & crash).
  // X-axis: 0–4 hours post-meal.  Y-axis: 0–100 "energy".
  const homecookedLine = [
    { x: 0,   y: 50 },
    { x: 0.5, y: 65 },
    { x: 1,   y: 70 },
    { x: 2,   y: 68 },
    { x: 3,   y: 65 },
    { x: 4,   y: 60 },
  ];
  const fastFoodLine = [
    { x: 0,   y: 50 },
    { x: 0.5, y: 85 },   // spike
    { x: 1,   y: 90 },
    { x: 2,   y: 55 },   // crash
    { x: 3,   y: 40 },
    { x: 4,   y: 35 },
  ];

  const handleReturnToDashboard = () => {
    navigation.navigate('Home' as never);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── HERO CELEBRATION ────────────────────────────────────────────── */}
        <View style={styles.heroSection}>
          {/* Checkmark icon — large, centered */}
          <View style={styles.checkmarkCircle}>
            <Text style={styles.checkmarkIcon}>✓</Text>
          </View>

          {/* Heading + micro-copy */}
          <Heading style={styles.heroHeading}>Meal Logged!</Heading>
          <Text style={styles.microCopy}>{microCopy}</Text>
        </View>

        {/* ── MONEY SAVED CARD ───────────────────────────────────────────── */}
        <Card style={styles.savingsCard}>
          <Subheading style={styles.cardLabel}>Money Saved vs Fast Food</Subheading>

          <View style={styles.savingsRow}>
            {/* Left: Fast food baseline */}
            <View style={styles.savingsCol}>
              <Text style={styles.savingsLabel}>Fast Food</Text>
              <MonospaceData style={styles.savingsNumber}>
                ${FAST_FOOD_BASELINE.toFixed(2)}
              </MonospaceData>
            </View>

            {/* Center: minus sign */}
            <Text style={styles.savingsMinus}>−</Text>

            {/* Right: Your meal */}
            <View style={styles.savingsCol}>
              <Text style={styles.savingsLabel}>Your Meal</Text>
              <MonospaceData style={styles.savingsNumber}>
                ${amount.toFixed(2)}
              </MonospaceData>
            </View>

            {/* Equals: saved amount */}
            <Text style={styles.savingsEquals}>=</Text>

            <View style={styles.savingsCol}>
              <Text style={styles.savingsLabel}>Saved</Text>
              <MonospaceData style={[styles.savingsNumber, styles.savingsHighlight]}>
                ${moneySaved.toFixed(2)}
              </MonospaceData>
            </View>
          </View>
        </Card>

        {/* ── SAVINGS STREAK CARD ────────────────────────────────────────── */}
        <Card style={styles.streakCard}>
          <View style={styles.streakHeader}>
            <Subheading style={styles.cardLabel}>Savings Streak</Subheading>
            {isStreakActive && (
              <Badge variant="success">Budget Guardian 🛡️</Badge>
            )}
          </View>

          {isStreakActive ? (
            <Text style={styles.streakBody}>
              You've logged 3 basic meals in a row. That's textbook budget discipline — keep it up and you'll bank an extra ${(moneySaved * 3).toFixed(2)} this week.
            </Text>
          ) : (
            <Text style={styles.streakBody}>
              Log 3 basic meals in a row to unlock the <Text style={styles.streakBodyBold}>Budget Guardian</Text> badge and maximize your savings.
            </Text>
          )}

          {/* Streak dots — visual indicator */}
          <View style={styles.streakDots}>
            {Array.from({ length: 3 }, (_, i) => {
              const txn = last3[i];
              const isBasic = txn?.tier === 'basic';
              return (
                <View
                  key={i}
                  style={[
                    styles.streakDot,
                    isBasic && styles.streakDotActive,
                  ]}
                />
              );
            })}
          </View>
        </Card>

        {/* ── ENERGY FORECAST CHART ──────────────────────────────────────── */}
        <Card style={styles.chartCard}>
          <Subheading style={styles.cardLabel}>Energy Forecast</Subheading>
          <Text style={styles.chartSubtitle}>
            Blood Glucose / Energy over the next 4 hours
          </Text>

          {/* SVG-style coordinate chart rendered with React Native Views */}
          <View style={styles.chartContainer}>
            {/* Y-axis labels */}
            <View style={styles.yAxis}>
              <Text style={styles.axisLabel}>100</Text>
              <Text style={styles.axisLabel}>50</Text>
              <Text style={styles.axisLabel}>0</Text>
            </View>

            {/* Chart area */}
            <View style={styles.chartArea}>
              {/* Fast-food line (spike & crash) */}
              <View style={styles.chartLineLayer}>
                {fastFoodLine.map((point, i) => {
                  if (i === 0) return null;
                  const prev = fastFoodLine[i - 1];
                  return (
                    <View
                      key={`ff-${i}`}
                      style={[
                        styles.chartSegment,
                        styles.chartSegmentFastFood,
                        {
                          left: `${(prev.x / 4) * 100}%`,
                          bottom: `${prev.y}%`,
                          width: `${((point.x - prev.x) / 4) * 100}%`,
                          height: Math.abs(point.y - prev.y) + 2,
                          transform: [
                            { rotate: point.y > prev.y ? '-45deg' : '45deg' },
                          ],
                        },
                      ]}
                    />
                  );
                })}
              </View>

              {/* Homecooked line (stable) */}
              <View style={styles.chartLineLayer}>
                {homecookedLine.map((point, i) => {
                  if (i === 0) return null;
                  const prev = homecookedLine[i - 1];
                  return (
                    <View
                      key={`hc-${i}`}
                      style={[
                        styles.chartSegment,
                        styles.chartSegmentHomecooked,
                        {
                          left: `${(prev.x / 4) * 100}%`,
                          bottom: `${prev.y}%`,
                          width: `${((point.x - prev.x) / 4) * 100}%`,
                          height: Math.abs(point.y - prev.y) + 2,
                        },
                      ]}
                    />
                  );
                })}
              </View>
            </View>
          </View>

          {/* X-axis labels */}
          <View style={styles.xAxis}>
            <Text style={styles.axisLabel}>0h</Text>
            <Text style={styles.axisLabel}>1h</Text>
            <Text style={styles.axisLabel}>2h</Text>
            <Text style={styles.axisLabel}>3h</Text>
            <Text style={styles.axisLabel}>4h</Text>
          </View>

          {/* Legend */}
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.legendDotHomecooked]} />
              <Text style={styles.legendLabel}>Homecooked (Stable)</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.legendDotFastFood]} />
              <Text style={styles.legendLabel}>Fast Food (Spike & Crash)</Text>
            </View>
          </View>
        </Card>

        {/* ── MEAL DETAILS ───────────────────────────────────────────────── */}
        <Card style={styles.detailsCard}>
          <Subheading style={styles.cardLabel}>What You Logged</Subheading>
          <View style={styles.detailsRow}>
            <Text style={styles.detailsLabel}>Meal</Text>
            <Text style={styles.detailsValue}>{mealName}</Text>
          </View>
          <View style={styles.detailsRow}>
            <Text style={styles.detailsLabel}>Cost</Text>
            <MonospaceData style={styles.detailsValue}>
              ${amount.toFixed(2)}
            </MonospaceData>
          </View>
          <View style={styles.detailsRow}>
            <Text style={styles.detailsLabel}>Tier</Text>
            <Badge variant="tier" tier={tier}>
              {tier.charAt(0).toUpperCase() + tier.slice(1)}
            </Badge>
          </View>
        </Card>
      </ScrollView>

      {/* ── RETURN TO DASHBOARD BUTTON ─────────────────────────────────── */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.returnButton}
          onPress={handleReturnToDashboard}
          activeOpacity={0.88}
        >
          <Text style={styles.returnButtonText}>Return to Dashboard</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  // ── Shell ────────────────────────────────────────────────────────────────────
  container: {
    flex: 1,
    backgroundColor: Colors.background,           // gray50 #F9FAFB
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.base,              // 16
    paddingTop: Spacing.lg + 40,                  // safe area + breathing room
    paddingBottom: Spacing.xl + 80,               // space for footer button
  },

  // ── Hero celebration ─────────────────────────────────────────────────────────
  heroSection: {
    alignItems: 'center',
    marginBottom: Spacing.lg,                     // 20
  },
  checkmarkCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.successLight,         // #ECFDF5
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,                     // 12
  },
  checkmarkIcon: {
    fontSize: 40,
    color: Colors.success,                        // #10B981
    fontWeight: Typography.weights.bold,
  },
  heroHeading: {
    marginBottom: Spacing.xs,                     // 4
  },
  microCopy: {
    fontSize: Typography.sizes.base,              // 14
    color: Colors.gray500,
    textAlign: 'center',
    lineHeight: Typography.sizes.base * 1.6,      // 22.4
    maxWidth: 320,
  },

  // ── Savings card ─────────────────────────────────────────────────────────────
  savingsCard: {
    marginBottom: Spacing.md,                     // 12
  },
  cardLabel: {
    fontSize: Typography.sizes.sm,                // 12 — override Subheading default
    color: Colors.gray400,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,                     // 8
  },
  savingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  savingsCol: {
    alignItems: 'center',
  },
  savingsLabel: {
    fontSize: Typography.sizes.xs,                // 10
    color: Colors.gray400,
    marginBottom: 2,
  },
  savingsNumber: {
    fontSize: Typography.sizes.base,              // 14 — override MonospaceData default
  },
  savingsMinus: {
    fontSize: Typography.sizes.lg,                // 18
    color: Colors.gray300,
    marginHorizontal: Spacing.xs,                 // 4
    fontWeight: Typography.weights.bold,
  },
  savingsEquals: {
    fontSize: Typography.sizes.lg,
    color: Colors.gray300,
    marginHorizontal: Spacing.xs,
    fontWeight: Typography.weights.bold,
  },
  savingsHighlight: {
    color: Colors.success,                        // green for savings
  },

  // ── Streak card ──────────────────────────────────────────────────────────────
  streakCard: {
    marginBottom: Spacing.md,
  },
  streakHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  streakBody: {
    fontSize: Typography.sizes.sm,                // 12
    color: Colors.gray600,
    lineHeight: Typography.sizes.sm * 1.5,
    marginBottom: Spacing.sm,
  },
  streakBodyBold: {
    fontWeight: Typography.weights.semibold,
    color: Colors.gray900,
  },
  streakDots: {
    flexDirection: 'row',
    gap: Spacing.xs,                              // 4
    justifyContent: 'center',
  },
  streakDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.gray200,
  },
  streakDotActive: {
    backgroundColor: Colors.success,
  },

  // ── Chart card ───────────────────────────────────────────────────────────────
  chartCard: {
    marginBottom: Spacing.md,
  },
  chartSubtitle: {
    fontSize: Typography.sizes.xs,                // 10
    color: Colors.gray400,
    marginBottom: Spacing.md,
  },
  chartContainer: {
    flexDirection: 'row',
    height: 120,
    marginBottom: Spacing.sm,
  },
  yAxis: {
    width: 30,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingRight: Spacing.xs,
  },
  chartArea: {
    flex: 1,
    backgroundColor: Colors.gray50,
    borderRadius: BorderRadius.md,
    position: 'relative',
    overflow: 'hidden',
  },
  chartLineLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  chartSegment: {
    position: 'absolute',
    height: 3,
  },
  chartSegmentHomecooked: {
    backgroundColor: Colors.success,
  },
  chartSegmentFastFood: {
    backgroundColor: Colors.error,
  },
  xAxis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingLeft: 30,
    marginBottom: Spacing.sm,
  },
  axisLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray400,
  },
  legend: {
    flexDirection: 'row',
    gap: Spacing.md,
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendDotHomecooked: {
    backgroundColor: Colors.success,
  },
  legendDotFastFood: {
    backgroundColor: Colors.error,
  },
  legendLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
  },

  // ── Details card ─────────────────────────────────────────────────────────────
  detailsCard: {
    marginBottom: Spacing.md,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  detailsLabel: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray400,
  },
  detailsValue: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray900,
    fontWeight: Typography.weights.semibold,
  },

  // ── Footer button ────────────────────────────────────────────────────────────
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.cardBackground,
    borderTopWidth: 1,
    borderTopColor: Colors.gray100,
  },
  returnButton: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  returnButtonText: {
    color: Colors.white,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.semibold,
  },
});
