import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';

import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';

// ── Guardian UI primitives ───────────────────────────────────────────────────
import Card    from './ui/Card';
import Badge   from './ui/Badge';
import { Subheading } from './ui/Typography';

// ── Existing MealCard — imported, never rewritten ────────────────────────────
import MealCard from './MealCard';

// ── Hook types (re-exported from the hook file) ─────────────────────────────
import { GuardianSuggestion } from '../hooks/useWelcomeIntervention';

// ═══════════════════════════════════════════════════════════════════════════════
// GUARDIAN SUGGESTION CARD
//
// Rendered on HomeScreen (and potentially any screen) whenever the workplace
// trigger is active.  The card is self-contained: it receives the already-
// fetched `suggestion` object and renders or returns null.
// ═══════════════════════════════════════════════════════════════════════════════

interface GuardianSuggestionCardProps {
  suggestion: GuardianSuggestion | null;
  onMealTap:  (recipe: any) => void;     // HomeScreen passes its handleMealTap here
}

export default function GuardianSuggestionCard({ suggestion, onMealTap }: GuardianSuggestionCardProps) {
  // ── Guard: only render when the workplace trigger actually fired ──
  if (!suggestion?.triggered || suggestion.recipes.length === 0) {
    return null;
  }

  return (
    <Card style={styles.heroCard}>
      {/* ── Gradient header strip ── */}
      <View style={styles.headerStrip}>
        {/* Badge row: trigger type + store label */}
        <View style={styles.badgeRow}>
          <Badge variant="info">Workplace Trigger</Badge>
          <Text style={styles.storeName}>📍 {suggestion.storeName}</Text>
        </View>

        {/* The textual hook — the spec-mandated copy */}
        <Text style={styles.textualHook}>{suggestion.textualHook}</Text>
      </View>

      {/* ── Meal grid: 3 convenience recipes side by side ── */}
      <Subheading style={styles.mealSectionLabel}>Grab these 3 items</Subheading>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.mealScroll}
      >
        {suggestion.recipes.map((recipe) => (
          <View key={recipe.id} style={styles.mealSlot}>
            {/*
              MealCard receives a Recipe object.  We map the InterventionRecipe
              fields onto the exact shape MealCard expects — no extra props,
              no modifications to the component itself.
            */}
            <MealCard
              recipe={{
                id:                   recipe.id,
                name:                 recipe.name,
                cuisine:              recipe.cuisine,
                tier:                 recipe.tier,
                costPerServing:       recipe.costPerServing,
                assemblyTimeMinutes:  recipe.assemblyTimeMinutes,
                ingredients:          recipe.ingredients,
              }}
              onTap={() => onMealTap({
                id:                   recipe.id,
                name:                 recipe.name,
                cuisine:              recipe.cuisine,
                tier:                 recipe.tier,
                costPerServing:       recipe.costPerServing,
                assemblyTimeMinutes:  recipe.assemblyTimeMinutes,
                ingredients:          recipe.ingredients,
              })}
            />
          </View>
        ))}
      </ScrollView>

      {/* ── Footer: total cost summary ── */}
      <View style={styles.footer}>
        <Text style={styles.footerLabel}>Est. total for 3 items</Text>
        <Text style={styles.footerTotal}>
          ${suggestion.recipes.reduce((sum, r) => sum + r.costPerServing, 0).toFixed(2)}
        </Text>
      </View>
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  // ── Outer card ───────────────────────────────────────────────────────────────
  heroCard: {
    marginHorizontal: Spacing.base,               // 16 — flush with HomeScreen grid
    marginBottom: Spacing.lg,                     // 20
    padding: 0,                                   // override Card's default p-4; we control internal padding
    overflow: 'hidden',                           // clips the gradient strip to Card's rounded corners
  },

  // ── Indigo gradient header ───────────────────────────────────────────────────
  // Simulated with a solid primary block.  On devices that support it the
  // LinearGradient from expo-linear-gradient can replace backgroundColor.
  headerStrip: {
    backgroundColor: Colors.primary,              // #6366F1
    paddingHorizontal: Spacing.base,              // 16
    paddingTop: Spacing.md,                       // 12
    paddingBottom: Spacing.sm + 4,                // 12 — slightly more breathing room before the white section
  },

  // Badge + store name on the same line
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,                              // 8
    marginBottom: Spacing.sm,                     // 8
  },
  storeName: {
    fontSize: Typography.sizes.xs,                // 10
    color: Colors.white,
    opacity: 0.85,
    fontWeight: Typography.weights.medium,
  },

  // The spec-mandated textual hook
  textualHook: {
    fontSize: Typography.sizes.base,              // 14
    fontWeight: Typography.weights.semibold,      // '600'
    color: Colors.white,
    lineHeight: Typography.sizes.base * 1.5,      // 21 — comfortable reading
  },

  // ── White body ───────────────────────────────────────────────────────────────
  mealSectionLabel: {
    fontSize: Typography.sizes.xs,                // 10 — override Subheading's 16
    color: Colors.gray400,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.sm,                       // 8
    marginBottom: Spacing.xs,                     // 4
  },

  // Horizontal scroll container for the 3 MealCards
  mealScroll: {
    paddingHorizontal: Spacing.base,
  },

  // Each MealCard slot — fixed width so cards don't stretch or shrink
  mealSlot: {
    width: 160,                                   // slightly wider than half-screen so cards feel substantial
    marginRight: Spacing.sm,                      // 8 gap between cards
  },

  // ── Footer total ─────────────────────────────────────────────────────────────
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,                  // 8
    marginTop: Spacing.xs,                        // 4
    borderTopWidth: 1,
    borderTopColor: Colors.gray100,
  },
  footerLabel: {
    fontSize: Typography.sizes.xs,                // 10
    color: Colors.gray400,
    fontWeight: Typography.weights.medium,
  },
  footerTotal: {
    fontSize: Typography.sizes.base,              // 14
    fontWeight: Typography.weights.bold,
    color: Colors.gray900,
    fontFamily: 'Courier New',                    // aligns with MonospaceData elsewhere
  },
});
