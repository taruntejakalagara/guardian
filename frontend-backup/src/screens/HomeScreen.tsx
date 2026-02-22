import React, { useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, FlatList,
  ActivityIndicator, Modal,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { RootState, AppDispatch } from '../store/store';
import { fetchRecipes, selectRecipe, setCuisine } from '../store/slices/recipesSlice';
import { fetchBudgetStatus } from '../store/slices/budgetSlice';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { CUISINES } from '../constants/cuisines';

// ── New UI primitives ────────────────────────────────────────────────────────
import Badge      from '../components/ui/Badge';
import { Subheading, MonospaceData } from '../components/ui/Typography';
import EmptyState from '../components/ui/EmptyState';

// ── Existing components (unchanged) ─────────────────────────────────────────
import MealCard            from '../components/MealCard';
import NationalitySelector from '../components/NationalitySelector';
import MoodBanner          from '../components/MoodBanner';
import AISuggestionCard    from '../components/AISuggestionCard';
import GuardianSuggestionCard from '../components/GuardianSuggestionCard';
import { useWelcomeIntervention } from '../hooks/useWelcomeIntervention';
import { AIAlertBanner, FloatingAIButton } from '../components/AIFloatingButton';
import AIChatScreen        from './AIChatScreen';

// ─────────────────────────────────────────────────────────────────────────────
// UNIFIED HEADER
// ─────────────────────────────────────────────────────────────────────────────
// A single horizontal bar that surfaces two live KPIs:
//
//   LEFT  — Recovery %  (biometrics.current.recoveryScore, or "—" if no data)
//   RIGHT — Daily Budget remaining (budget.dailyAllowance)
//
// Separated by a subtle vertical divider.  Both numeric values use
// MonospaceData so digits align across re-renders as values tick.
// Each metric pairs its number with a Badge that communicates health at a
// glance without the user having to do mental arithmetic.
// ─────────────────────────────────────────────────────────────────────────────
function UnifiedHeader() {
  const { current: bioCurrent } = useSelector((s: RootState) => s.biometrics);
  const { dailyAllowance, foodAllocated, foodSpent } =
    useSelector((s: RootState) => s.budget);

  // ── Recovery colour + badge variant ──
  const recoveryScore = bioCurrent?.recoveryScore ?? null;
  const recoveryColor =
    recoveryScore === null ? Colors.gray400 :
    recoveryScore >= 70    ? Colors.success :
    recoveryScore >= 40    ? Colors.warning :
                             Colors.error;
  const recoveryBadgeVariant =
    recoveryScore === null ? null :
    recoveryScore >= 70    ? 'success' as const :
    recoveryScore >= 40    ? 'warning' as const :
                             'error'   as const;
  const recoveryBadgeLabel =
    recoveryScore === null ? null :
    recoveryScore >= 70    ? 'Good' :
    recoveryScore >= 40    ? 'Fair' : 'Low';

  // ── Budget badge variant ──
  const budgetPercent = foodAllocated > 0 ? (foodSpent / foodAllocated) * 100 : 0;
  const budgetVariant: 'success' | 'warning' | 'error' =
    budgetPercent >= 95 ? 'error' :
    budgetPercent >= 75 ? 'warning' : 'success';
  const budgetBadgeLabel =
    budgetVariant === 'success' ? 'On track' :
    budgetVariant === 'warning' ? 'Watch it' : 'Over';

  return (
    <View style={styles.unifiedHeader}>
      {/* LEFT — Recovery */}
      <View style={styles.metricBlock}>
        <Text style={styles.metricLabel}>Recovery</Text>
        <View style={styles.metricRow}>
          <MonospaceData style={[styles.metricNumber, { color: recoveryColor }]}>
            {recoveryScore !== null ? `${recoveryScore}%` : '—'}
          </MonospaceData>
          {recoveryBadgeVariant && recoveryBadgeLabel && (
            <Badge variant={recoveryBadgeVariant}>{recoveryBadgeLabel}</Badge>
          )}
        </View>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* RIGHT — Daily Budget */}
      <View style={[styles.metricBlock, styles.metricBlockRight]}>
        <Text style={styles.metricLabel}>Daily Budget</Text>
        <View style={styles.metricRow}>
          <MonospaceData style={styles.metricNumber}>
            ${(dailyAllowance || 0).toFixed(2)}
          </MonospaceData>
          <Badge variant={budgetVariant}>{budgetBadgeLabel}</Badge>
        </View>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// HOME SCREEN
// ─────────────────────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const dispatch   = useDispatch<AppDispatch>();
  const navigation = useNavigation();

  const { filteredRecipes, isLoading, filters }
    = useSelector((s: RootState) => s.recipes);
  const { current: bioCurrent }
    = useSelector((s: RootState) => s.biometrics);
  const { items: pantryItems }
    = useSelector((s: RootState) => s.pantry);
  const { moodAnalysis }
    = useSelector((s: RootState) => s.biometrics);
  const { suggestion, isLoading: aiLoading, error: aiError }
    = useSelector((s: RootState) => s.ai);
  const { isChatOpen }
    = useSelector((s: RootState) => s.aiChat);

  const { suggestion: interventionSuggestion } = useWelcomeIntervention();

  // Fetch on mount
  useEffect(() => {
    dispatch(fetchRecipes(filters));
    dispatch(fetchBudgetStatus());
  }, [dispatch]);

  // Re-fetch when cuisine filter changes
  useEffect(() => {
    dispatch(fetchRecipes(filters));
  }, [dispatch, filters]);

  // ── ONBOARDING GATE ──────────────────────────────────────────────────────
  // "New user" = no pantry items AND no biometric reading.
  // Show the onboarding EmptyState instead of a blank meal grid.
  // The gate lifts automatically the instant either data source populates —
  // no manual "skip" needed.
  const isNewUser = pantryItems.length === 0 && bioCurrent === null;

  if (isNewUser && !isLoading) {
    return (
      <View style={styles.container}>
        <UnifiedHeader />
        <EmptyState
          type="pantry"
          onAction={() => navigation.navigate('Pantry' as never)}
        />
        <FloatingAIButton />
        <Modal visible={isChatOpen} animationType="slide" presentationStyle="pageSheet">
          <AIChatScreen />
        </Modal>
      </View>
    );
  }

  // ── HANDLERS ─────────────────────────────────────────────────────────────
  const handleCuisineSelect = (cuisineId: string) => {
    dispatch(setCuisine(cuisineId === 'all' ? null : cuisineId));
  };

  const handleMealTap = (recipe: any) => {
    dispatch(selectRecipe(recipe));
  };

  const handleAIMealTap = (recipeId: string, recipeName: string) => {
    const match = filteredRecipes.find((r: any) => r.id === recipeId);
    dispatch(selectRecipe(match ?? { id: recipeId, name: recipeName } as any));
  };

  // ── LOADING ──────────────────────────────────────────────────────────────
  if (isLoading && filteredRecipes.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading meals…</Text>
      </View>
    );
  }

  // ── MAIN RENDER ──────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      {/* Unified header — Recovery % + Budget side by side */}
      <UnifiedHeader />

      {/* AI proactive alert banner */}
      <AIAlertBanner />

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Workplace intervention hero — renders only during 09:00–17:00 with GPS */}
        <GuardianSuggestionCard
          suggestion={interventionSuggestion}
          onMealTap={handleMealTap}
        />

        {/* AI top-pick suggestion */}
        <AISuggestionCard
          suggestion={suggestion}
          isLoading={aiLoading}
          error={aiError}
          onRetry={() => {}}
          onMealTap={handleAIMealTap}
        />

        {/* Mood banner — only when biometric triggers are active */}
        {moodAnalysis?.activeTriggers?.length ? (
          <MoodBanner analysis={moodAnalysis} />
        ) : null}

        {/* Cuisine filter chips */}
        <NationalitySelector
          cuisines={CUISINES}
          selectedCuisine={filters.cuisine ?? 'all'}
          onSelect={handleCuisineSelect}
        />

        {/* Section label — uses Subheading primitive */}
        <Subheading style={styles.sectionLabel}>All Meals</Subheading>

        {/* 2-column meal grid */}
        <FlatList
          data={filteredRecipes}
          keyExtractor={(item: any) => item.id}
          numColumns={2}
          renderItem={({ item }) => (
            <MealCard recipe={item} onTap={() => handleMealTap(item)} />
          )}
          contentContainerStyle={styles.gridContainer}
          columnWrapperStyle={styles.gridRow}
          scrollEnabled={false}
          ListEmptyComponent={
            // Uses EmptyState primitive — replaces the old inline View/Text/emoji block
            <EmptyState
              type="recipes"
              onAction={() => dispatch(setCuisine(null))}
            />
          }
        />
      </ScrollView>

      {/* Floating AI chat button */}
      <FloatingAIButton />

      {/* AI Chat modal */}
      <Modal visible={isChatOpen} animationType="slide" presentationStyle="pageSheet">
        <AIChatScreen />
      </Modal>
    </View>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,            // #F9FAFB
    paddingTop: 56,                                // status-bar clearance
  },

  // ── Unified Header ───────────────────────────────────────────────────────
  unifiedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,        // white
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,             // #F3F4F6
    paddingHorizontal: Spacing.base,               // 16
    paddingVertical: Spacing.sm,                   // 8
  },
  metricBlock: {
    flex: 1,
    gap: 2,
  },
  metricBlockRight: {
    alignItems: 'flex-end',                        // right-align the right metric
  },
  metricLabel: {
    fontSize: Typography.sizes.xs,                 // 10
    fontWeight: Typography.weights.semibold,       // '600'
    color: Colors.gray400,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,                               // 4
  },
  metricNumber: {
    // MonospaceData defaults to 18px bold — that's the right size here.
    // No override needed; just slot it in.
  },
  divider: {
    width: 1,
    height: 32,
    backgroundColor: Colors.gray200,               // #E5E7EB
    marginHorizontal: Spacing.md,                  // 12
  },

  // ── Loading ──────────────────────────────────────────────────────────────
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: Typography.sizes.md,
    color: Colors.gray500,
  },

  // ── Scroll ───────────────────────────────────────────────────────────────
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Spacing.xl,                     // 24
  },

  // ── Section label ────────────────────────────────────────────────────────
  // Overrides Subheading's default 16px/gray600 to match the existing
  // uppercase tracker-style label that was already in HomeScreen.
  sectionLabel: {
    fontSize: Typography.sizes.sm,                 // 12
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: Colors.gray400,
    paddingHorizontal: Spacing.base,
    marginBottom: Spacing.sm,
    marginTop: Spacing.xs,
  },

  // ── Grid ─────────────────────────────────────────────────────────────────
  gridContainer: {
    paddingHorizontal: Spacing.base,
  },
  gridRow: {
    justifyContent: 'space-between',
    marginBottom: Spacing.md,                      // 12
  },
});
