import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Modal, ImageBackground,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store/store';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { FloatingAIButton } from '../components/AIFloatingButton';
import AIChatScreen from './AIChatScreen';
import { getCuisineGradient, getCuisineEmoji } from '../constants/cuisineColors';
import api from '../services/apiClient';

// ─── RECIPE DETAIL SCREEN ────────────────────────────────────────────────────
export default function RecipeDetailScreen({ route, navigation }: any) {
  const { isChatOpen } = useSelector((state: RootState) => state.aiChat);
  const selectedRecipe = useSelector((state: RootState) => state.recipes.selectedRecipe);

  const [fullRecipe, setFullRecipe] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [morphResult, setMorphResult] = useState<any>(null);
  const [isMorphing, setIsMorphing] = useState(false);

  const recipeId = selectedRecipe?.id;

  // Fetch full recipe with ingredients
  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!recipeId) return;
      setIsLoading(true);
      try {
        const res = await api.get(`/recipes/${recipeId}`);
        if (!cancelled) setFullRecipe(res.data);
      } catch (e) {
        // Fallback to the list data we already have
        if (!cancelled) setFullRecipe(selectedRecipe);
      }
      if (!cancelled) setIsLoading(false);
    }
    load();
    return () => { cancelled = true; };
  }, [recipeId]);

  const recipe = fullRecipe || selectedRecipe;
  if (!recipe) {
    navigation.goBack();
    return null;
  }

  const ingredients = recipe.ingredients || [];
  const inPantry = ingredients.filter((i: any) => i.inPantry).length;
  const nutrition = recipe.nutritionalInfo || {};
  const gradient = getCuisineGradient(recipe.cuisine);
  const emoji = getCuisineEmoji(recipe.cuisine);

  const handleMorph = async () => {
    setIsMorphing(true);
    try {
      const res = await api.post('/recipes/morph', {
        recipeId: recipe.id,
        userNationality: 'Indian',
        targetCountry: 'American',
      });
      setMorphResult(res.data);
    } catch {
      // silent
    }
    setIsMorphing(false);
  };

  return (
    <View style={styles.container}>
      {/* Image header */}
      <View style={[styles.imageHeader, { backgroundColor: gradient.start }]}>
        <View style={[styles.imageHeaderOverlay, { backgroundColor: gradient.end + '99' }]} />
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.imageContent}>
          <Text style={styles.imageEmoji}>{emoji}</Text>
          <Text style={styles.imageTitle}>{recipe.name}</Text>
          <Text style={styles.imageCuisine}>{recipe.cuisine?.charAt(0).toUpperCase() + recipe.cuisine?.slice(1)} cuisine</Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.statPill}>
            <Text style={styles.statPillIcon}>⏱</Text>
            <Text style={styles.statPillValue}>{recipe.prepTimeMin || 0} min</Text>
            <Text style={styles.statPillLabel}>Prep</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statPillIcon}>🍳</Text>
            <Text style={styles.statPillValue}>{recipe.cookTimeMin || 0} min</Text>
            <Text style={styles.statPillLabel}>Cook</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statPillIcon}>🍽</Text>
            <Text style={styles.statPillValue}>{recipe.servings || 1}</Text>
            <Text style={styles.statPillLabel}>Servings</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statPillIcon}>💰</Text>
            <Text style={styles.statPillValue}>${(recipe.estimatedCost || 0).toFixed(2)}</Text>
            <Text style={styles.statPillLabel}>Cost</Text>
          </View>
        </View>

        {/* Tier badge */}
        <View style={styles.tierRow}>
          <View style={[styles.tierBadge, { backgroundColor: getTierBg(recipe.tier) }]}>
            <Text style={[styles.tierBadgeText, { color: getTierText(recipe.tier) }]}>
              {(recipe.tier || 'basic').toUpperCase()}
            </Text>
          </View>
          {recipe.moodTags?.length > 0 && (
            <View style={styles.tagsRow}>
              {recipe.moodTags.map((tag: string) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>😊 {tag}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Ingredients */}
        {isLoading ? (
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: Spacing.md }} />
        ) : (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>🥣 Ingredients</Text>
              <Text style={styles.sectionCount}>{inPantry}/{ingredients.length} in pantry</Text>
            </View>

            {ingredients.length === 0 ? (
              <Text style={styles.emptyText}>No ingredients listed.</Text>
            ) : (
              ingredients.map((ing: any, i: number) => (
                <View key={i} style={styles.ingredientRow}>
                  <View style={[styles.ingredientDot, { backgroundColor: ing.inPantry ? Colors.success : Colors.gray300 }]} />
                  <View style={styles.ingredientInfo}>
                    <Text style={styles.ingredientName}>{ing.name}</Text>
                    {ing.isOptional && <Text style={styles.ingredientOptional}>optional</Text>}
                  </View>
                  <Text style={styles.ingredientQty}>{ing.quantity} {ing.unit}</Text>
                </View>
              ))
            )}
          </>
        )}

        {/* Nutrition */}
        {(nutrition.calories || nutrition.protein_g) && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: Spacing.md, paddingHorizontal: Spacing.md }]}>📊 Nutrition</Text>
            <View style={styles.nutritionGrid}>
              {nutrition.calories && <NutriCard label="Calories" value={nutrition.calories} unit="kcal" />}
              {nutrition.protein_g && <NutriCard label="Protein" value={nutrition.protein_g} unit="g" />}
              {nutrition.carbs_g && <NutriCard label="Carbs" value={nutrition.carbs_g} unit="g" />}
              {nutrition.fat_g && <NutriCard label="Fat" value={nutrition.fat_g} unit="g" />}
            </View>
          </>
        )}

        {/* Morph button */}
        <TouchableOpacity style={styles.morphBtn} onPress={handleMorph} disabled={isMorphing}>
          <Text style={styles.morphBtnText}>
            {isMorphing ? '🔄 Adapting...' : '🌍 Morph Recipe (AI)'}
          </Text>
        </TouchableOpacity>

        {/* Morph result */}
        {morphResult?.morphed && (
          <View style={styles.morphResult}>
            <Text style={styles.morphResultTitle}>✨ Adapted: {morphResult.morphed.adaptedName}</Text>
            <Text style={styles.morphResultNote}>{morphResult.morphed.notes}</Text>
            {morphResult.morphed.substitutions?.map((s: any, i: number) => (
              <View key={i} style={styles.morphSubRow}>
                <Text style={styles.morphSubOriginal}>🔶 {s.original}</Text>
                <Text style={styles.morphSubArrow}>→</Text>
                <Text style={styles.morphSubNew}>🟢 {s.replacement}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 80 }} />
      </ScrollView>

      <FloatingAIButton />

      <Modal visible={isChatOpen} animationType="slide" presentationStyle="pageSheet">
        <AIChatScreen />
      </Modal>
    </View>
  );
}

// ─── MINI COMPONENTS ─────────────────────────────────────────────────────────
function NutriCard({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <View style={styles.nutriCard}>
      <Text style={styles.nutriValue}>{value}</Text>
      <Text style={styles.nutriUnit}>{unit}</Text>
      <Text style={styles.nutriLabel}>{label}</Text>
    </View>
  );
}

function getTierBg(tier: string) {
  if (tier === 'premium') return '#FEF3C7';
  if (tier === 'standard') return '#DBEAFE';
  return '#F3F4F6';
}
function getTierText(tier: string) {
  if (tier === 'premium') return '#92400E';
  if (tier === 'standard') return '#1E40AF';
  return '#4B5563';
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // Image header
  imageHeader: {
    height: 220,
    position: 'relative',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  imageHeaderOverlay: {
    position: 'absolute',
    inset: 0,
  },
  backBtn: {
    position: 'absolute',
    top: 56,
    left: 16,
    zIndex: 2,
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  backBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  imageContent: {
    alignItems: 'center',
    zIndex: 1,
    paddingBottom: 24,
  },
  imageEmoji: { fontSize: 52, marginBottom: 6 },
  imageTitle: { fontSize: 22, fontWeight: '700', color: '#fff', textAlign: 'center', paddingHorizontal: 16 },
  imageCuisine: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },

  scroll: { flex: 1 },

  // Stats row
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
  },
  statPill: {
    flex: 1,
    backgroundColor: Colors.cardBackground,
    borderRadius: BorderRadius.md,
    padding: Spacing.xs,
    alignItems: 'center',
  },
  statPillIcon: { fontSize: 16 },
  statPillValue: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.bold, color: Colors.textPrimary, marginTop: 2 },
  statPillLabel: { fontSize: Typography.sizes.xs, color: Colors.gray500 },

  // Tier + tags
  tierRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, paddingHorizontal: Spacing.md, marginTop: Spacing.sm, flexWrap: 'wrap' },
  tierBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  tierBadgeText: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  tagsRow: { flexDirection: 'row', gap: Spacing.xs, flexWrap: 'wrap' },
  tag: { backgroundColor: Colors.primaryLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  tagText: { fontSize: 11, color: Colors.primary },

  // Ingredients
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.md, marginTop: Spacing.md, marginBottom: Spacing.sm },
  sectionTitle: { fontSize: Typography.sizes.base, fontWeight: Typography.weights.bold, color: Colors.textPrimary },
  sectionCount: { fontSize: Typography.sizes.xs, color: Colors.gray500 },
  emptyText: { paddingHorizontal: Spacing.md, color: Colors.gray500, fontSize: Typography.sizes.sm },

  ingredientRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  ingredientDot: { width: 10, height: 10, borderRadius: 5, marginRight: Spacing.sm },
  ingredientInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  ingredientName: { fontSize: Typography.sizes.base, color: Colors.textPrimary },
  ingredientOptional: { fontSize: Typography.sizes.xs, color: Colors.gray400, fontStyle: 'italic' },
  ingredientQty: { fontSize: Typography.sizes.sm, color: Colors.gray500 },

  // Nutrition
  nutritionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs, paddingHorizontal: Spacing.md, marginTop: Spacing.xs },
  nutriCard: { width: '23%', backgroundColor: Colors.cardBackground, borderRadius: BorderRadius.md, padding: Spacing.xs, alignItems: 'center' },
  nutriValue: { fontSize: Typography.sizes.base, fontWeight: Typography.weights.bold, color: Colors.textPrimary },
  nutriUnit: { fontSize: Typography.sizes.xs, color: Colors.gray400 },
  nutriLabel: { fontSize: Typography.sizes.xs, color: Colors.gray500, marginTop: 1 },

  // Morph
  morphBtn: { marginHorizontal: Spacing.md, marginTop: Spacing.md, backgroundColor: Colors.primary, borderRadius: BorderRadius.md, paddingVertical: Spacing.sm, alignItems: 'center' },
  morphBtnText: { color: '#fff', fontWeight: Typography.weights.semibold, fontSize: Typography.sizes.base },
  morphResult: { marginHorizontal: Spacing.md, marginTop: Spacing.sm, backgroundColor: '#F0FDF4', borderRadius: BorderRadius.md, padding: Spacing.sm, borderWidth: 1, borderColor: '#86EFAC' },
  morphResultTitle: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.bold, color: '#166534' },
  morphResultNote: { fontSize: Typography.sizes.xs, color: '#166534', marginTop: 2, marginBottom: Spacing.xs },
  morphSubRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, paddingVertical: 2 },
  morphSubOriginal: { fontSize: Typography.sizes.xs, color: '#991B1B' },
  morphSubArrow: { fontSize: Typography.sizes.xs, color: Colors.gray500 },
  morphSubNew: { fontSize: Typography.sizes.xs, color: '#166534' },
});
