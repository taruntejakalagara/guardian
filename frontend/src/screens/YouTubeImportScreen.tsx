import React, { useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TextInput,
  TouchableOpacity, ScrollView, ActivityIndicator, Image,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { Colors, BorderRadius } from '../constants/colors';
import { recipeExtendedService } from '../services/workoutService';

export default function YouTubeImportScreen() {
  const navigation = useNavigation<any>();
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const isValidUrl = url.includes('youtube.com') || url.includes('youtu.be');

  const handleImport = async () => {
    if (!isValidUrl) return;
    setLoading(true);
    setError('');
    setResult(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const data = await recipeExtendedService.importYoutubeRecipe(url);
      setResult(data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      setError(e.message || 'Failed to import recipe');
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

        <Text style={styles.title}>📺 YouTube Import</Text>
        <Text style={styles.subtitle}>Paste a cooking video URL and we'll extract the recipe</Text>

        {/* URL Input */}
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={url}
            onChangeText={setUrl}
            placeholder="https://youtube.com/watch?v=..."
            placeholderTextColor={Colors.gray400}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
          <TouchableOpacity
            style={[styles.importBtn, (!isValidUrl || loading) && styles.importBtnDisabled]}
            onPress={handleImport}
            disabled={!isValidUrl || loading}
          >
            {loading ? (
              <ActivityIndicator color={Colors.white} size="small" />
            ) : (
              <Text style={styles.importBtnText}>Import</Text>
            )}
          </TouchableOpacity>
        </View>

        {loading && (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={Colors.neonGreen} />
            <Text style={styles.loadingText}>Extracting recipe from video...</Text>
            <Text style={styles.loadingSubtext}>This may take 10-20 seconds</Text>
          </View>
        )}

        {error && (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>⚠️ {error}</Text>
          </View>
        )}

        {/* Result */}
        {result && (
          <View style={styles.resultCard}>
            {result.source?.thumbnail_url && (
              <Image source={{ uri: result.source.thumbnail_url }} style={styles.thumbnail} />
            )}

            <Text style={styles.recipeName}>{result.recipe.name}</Text>
            {result.source?.channel && (
              <Text style={styles.channel}>from {result.source.channel}</Text>
            )}

            <View style={styles.metaRow}>
              <Text style={styles.metaItem}>⏱ {result.recipe.prep_time_min + result.recipe.cook_time_min}min</Text>
              <Text style={styles.metaItem}>🍽 {result.recipe.servings} servings</Text>
              <Text style={styles.metaItem}>💰 ${result.recipe.estimated_cost}</Text>
              <Text style={styles.metaItem}>🌍 {result.recipe.cuisine}</Text>
            </View>

            <Text style={styles.sectionLabel}>Ingredients</Text>
            {result.recipe.ingredients?.map((ing: any, idx: number) => (
              <Text key={idx} style={styles.ingredient}>
                • {ing.quantity} {ing.unit} {ing.ingredient_name}
              </Text>
            ))}

            {result.recipe.instructions?.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>Instructions</Text>
                {(Array.isArray(result.recipe.instructions) ? result.recipe.instructions : []).map((step: string, idx: number) => (
                  <Text key={idx} style={styles.instruction}>{idx + 1}. {step}</Text>
                ))}
              </>
            )}

            <View style={styles.successBanner}>
              <Text style={styles.successText}>✅ Recipe saved to your collection!</Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },
  backBtn: { fontSize: 15, fontWeight: '600', color: Colors.primary, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '800', color: Colors.gray900 },
  subtitle: { fontSize: 14, color: Colors.gray500, marginTop: 4, marginBottom: 20 },

  inputRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  input: {
    flex: 1, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.gray200,
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: Colors.gray900,
  },
  importBtn: { backgroundColor: Colors.neonGreen, borderRadius: 12, paddingHorizontal: 20, justifyContent: 'center' },
  importBtnDisabled: { opacity: 0.5 },
  importBtnText: { color: Colors.white, fontWeight: '700', fontSize: 15 },

  loadingCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.xl, padding: 32, alignItems: 'center', marginBottom: 16 },
  loadingText: { fontSize: 15, fontWeight: '600', color: Colors.gray700, marginTop: 16 },
  loadingSubtext: { fontSize: 12, color: Colors.gray500, marginTop: 4 },

  errorCard: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 12, padding: 16, marginBottom: 16 },
  errorText: { color: '#DC2626', fontSize: 14 },

  resultCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.xl, overflow: 'hidden', marginBottom: 16 },
  thumbnail: { width: '100%', height: 200 },
  recipeName: { fontSize: 20, fontWeight: '800', color: Colors.gray900, paddingHorizontal: 16, paddingTop: 16 },
  channel: { fontSize: 13, color: Colors.primary, fontWeight: '600', paddingHorizontal: 16, marginTop: 4 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  metaItem: { fontSize: 13, color: Colors.gray600, fontWeight: '500' },
  sectionLabel: { fontSize: 15, fontWeight: '700', color: Colors.gray900, paddingHorizontal: 16, marginTop: 12, marginBottom: 8 },
  ingredient: { fontSize: 13, color: Colors.gray700, paddingHorizontal: 16, paddingVertical: 2 },
  instruction: { fontSize: 13, color: Colors.gray700, paddingHorizontal: 16, paddingVertical: 4, lineHeight: 20 },

  successBanner: { backgroundColor: '#ECFDF5', padding: 16, marginTop: 16, alignItems: 'center' },
  successText: { fontSize: 14, fontWeight: '600', color: '#059669' },
});
