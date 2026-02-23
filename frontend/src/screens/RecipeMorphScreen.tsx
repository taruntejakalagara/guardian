import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, ActivityIndicator, Dimensions,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Colors, BorderRadius } from '../constants/colors';
import { recipeExtendedService } from '../services/workoutService';

const CUISINE_EMOJIS: Record<string, string> = {
  Indian: '🇮🇳', Italian: '🇮🇹', Mexican: '🇲🇽', Chinese: '🇨🇳', Japanese: '🇯🇵',
  Thai: '🇹🇭', Korean: '🇰🇷', American: '🇺🇸', Mediterranean: '🫒', 'Middle Eastern': '🧆',
  French: '🇫🇷', Ethiopian: '🇪🇹', Vietnamese: '🇻🇳', Brazilian: '🇧🇷', Greek: '🇬🇷',
  Turkish: '🇹🇷', Spanish: '🇪🇸', Moroccan: '🇲🇦',
};

export default function RecipeMorphScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const recipeId = route.params?.recipeId;
  const recipeName = route.params?.recipeName || 'Recipe';

  const [cuisines, setCuisines] = useState<string[]>([]);
  const [selectedCuisine, setSelectedCuisine] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    recipeExtendedService.getSupportedCuisines().then(data => setCuisines(data.cuisines)).catch(console.error);
  }, []);

  const handleMorph = async () => {
    if (!selectedCuisine || !recipeId) return;
    setLoading(true);
    setError('');
    setResult(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const data = await recipeExtendedService.morphRecipe(recipeId, selectedCuisine);
      setResult(data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      setError(e.message || 'Morphing failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>🔄 Recipe Morph</Text>
        <Text style={styles.subtitle}>Transform "{recipeName}" into another cuisine</Text>

        {/* Cuisine Grid */}
        <Text style={styles.sectionLabel}>Choose target cuisine:</Text>
        <View style={styles.cuisineGrid}>
          {cuisines.map(cuisine => (
            <TouchableOpacity
              key={cuisine}
              style={[styles.cuisineChip, selectedCuisine === cuisine && styles.cuisineChipSelected]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSelectedCuisine(cuisine);
              }}
            >
              <Text style={styles.cuisineEmoji}>{CUISINE_EMOJIS[cuisine] || '🍽️'}</Text>
              <Text style={[styles.cuisineText, selectedCuisine === cuisine && styles.cuisineTextSelected]}>
                {cuisine}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Morph Button */}
        <TouchableOpacity
          style={[styles.morphBtn, (!selectedCuisine || loading) && styles.morphBtnDisabled]}
          onPress={handleMorph}
          disabled={!selectedCuisine || loading}
        >
          {loading ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            <Text style={styles.morphBtnText}>
              Morph to {selectedCuisine || '...'} 🔄
            </Text>
          )}
        </TouchableOpacity>

        {error && (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>⚠️ {error}</Text>
          </View>
        )}

        {/* Result: Before / After */}
        {result && (
          <>
            {/* Changes explanation */}
            <View style={styles.changesCard}>
              <Text style={styles.changesTitle}>What Changed</Text>
              <Text style={styles.changesText}>{result.changes_explanation}</Text>
            </View>

            {/* Morphed recipe */}
            <View style={styles.recipeCard}>
              <View style={styles.recipeHeader}>
                <Text style={styles.newBadge}>NEW</Text>
                <Text style={styles.newCuisine}>{result.morphed.cuisine}</Text>
              </View>
              <Text style={styles.recipeName}>{result.morphed.name}</Text>

              <View style={styles.metaRow}>
                <Text style={styles.metaItem}>⏱ {(result.morphed.prep_time_min || 0) + (result.morphed.cook_time_min || 0)}min</Text>
                <Text style={styles.metaItem}>💰 ${result.morphed.estimated_cost}</Text>
                <Text style={styles.metaItem}>🍽 {result.morphed.servings} servings</Text>
              </View>

              <Text style={styles.ingredientTitle}>Ingredients</Text>
              {result.morphed.ingredients?.map((ing: any, idx: number) => (
                <Text key={idx} style={styles.ingredientItem}>
                  • {ing.quantity} {ing.unit} {ing.ingredient_name}
                </Text>
              ))}

              <View style={styles.successBanner}>
                <Text style={styles.successText}>✅ Morphed recipe saved!</Text>
              </View>
            </View>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  scroll: { paddingHorizontal: 20, paddingTop: 16 },
  backBtn: { fontSize: 15, fontWeight: '600', color: Colors.primary, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '800', color: Colors.gray900 },
  subtitle: { fontSize: 14, color: Colors.gray500, marginTop: 4, marginBottom: 20 },

  sectionLabel: { fontSize: 15, fontWeight: '700', color: Colors.gray700, marginBottom: 12 },

  cuisineGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  cuisineChip: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white,
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 2, borderColor: Colors.gray200,
  },
  cuisineChipSelected: { borderColor: Colors.neonGreen, backgroundColor: '#ECFDF5' },
  cuisineEmoji: { fontSize: 16, marginRight: 6 },
  cuisineText: { fontSize: 13, fontWeight: '600', color: Colors.gray700 },
  cuisineTextSelected: { color: '#059669' },

  morphBtn: {
    backgroundColor: Colors.primary, borderRadius: BorderRadius.lg,
    paddingVertical: 16, alignItems: 'center', marginBottom: 20,
  },
  morphBtnDisabled: { opacity: 0.5 },
  morphBtnText: { color: Colors.white, fontSize: 16, fontWeight: '700' },

  errorCard: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 12, padding: 16, marginBottom: 16 },
  errorText: { color: '#DC2626', fontSize: 14 },

  changesCard: { backgroundColor: '#FFF7ED', borderRadius: BorderRadius.lg, padding: 16, marginBottom: 16, borderLeftWidth: 4, borderLeftColor: Colors.alertAmber },
  changesTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray900, marginBottom: 6 },
  changesText: { fontSize: 13, color: Colors.gray700, lineHeight: 20 },

  recipeCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.xl, overflow: 'hidden' },
  recipeHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 16 },
  newBadge: { backgroundColor: Colors.neonGreen, color: Colors.white, fontSize: 10, fontWeight: '800', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  newCuisine: { fontSize: 13, fontWeight: '600', color: Colors.primary },
  recipeName: { fontSize: 20, fontWeight: '800', color: Colors.gray900, paddingHorizontal: 16, marginTop: 8 },
  metaRow: { flexDirection: 'row', gap: 16, paddingHorizontal: 16, paddingVertical: 12 },
  metaItem: { fontSize: 13, color: Colors.gray600 },
  ingredientTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray900, paddingHorizontal: 16, marginBottom: 8 },
  ingredientItem: { fontSize: 13, color: Colors.gray700, paddingHorizontal: 16, paddingVertical: 2 },
  successBanner: { backgroundColor: '#ECFDF5', padding: 16, marginTop: 16, alignItems: 'center' },
  successText: { fontSize: 14, fontWeight: '600', color: '#059669' },
});
