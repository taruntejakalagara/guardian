import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Slider from '@react-native-community/slider';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import apiClient from '../services/apiClient';

const CUISINES = [
  { id: 'indian', name: 'Indian', emoji: '🍛' },
  { id: 'chinese', name: 'Chinese', emoji: '🥢' },
  { id: 'italian', name: 'Italian', emoji: '🍝' },
  { id: 'mexican', name: 'Mexican', emoji: '🌮' },
  { id: 'american', name: 'American', emoji: '🍔' },
  { id: 'japanese', name: 'Japanese', emoji: '🍱' },
  { id: 'thai', name: 'Thai', emoji: '🍜' },
  { id: 'mediterranean', name: 'Mediterranean', emoji: '🥙' },
];

const PROTEINS = [
  { id: 'beef', name: 'Beef', emoji: '🥩' },
  { id: 'pork', name: 'Pork', emoji: '🥓' },
  { id: 'chicken', name: 'Chicken', emoji: '🍗' },
  { id: 'lamb', name: 'Lamb', emoji: '🍖' },
  { id: 'seafood', name: 'Seafood', emoji: '🦐' },
  { id: 'vegetarian', name: 'Vegetarian', emoji: '🥗' },
  { id: 'vegan', name: 'Vegan', emoji: '🌱' },
];

const GOALS = [
  { id: 'weight_loss', name: 'Weight Loss', emoji: '🔥', description: 'Lower calories, high protein' },
  { id: 'muscle_gain', name: 'Build Muscle', emoji: '💪', description: 'High protein, healthy carbs' },
  { id: 'energy', name: 'More Energy', emoji: '⚡', description: 'Balanced nutrients' },
  { id: 'heart_health', name: 'Heart Health', emoji: '❤️', description: 'Low sodium, healthy fats' },
  { id: 'budget', name: 'Save Money', emoji: '💰', description: 'Cost-effective meals' },
  { id: 'gut_health', name: 'Gut Health', emoji: '🦠', description: 'Fiber-rich, probiotic' },
];

const COOKING_FREQUENCY = [
  { id: 'daily', label: 'Almost every day', sublabel: '5-7 days/week', emoji: '👨‍🍳' },
  { id: 'often', label: 'A few times a week', sublabel: '3-4 days', emoji: '🍳' },
  { id: 'occasionally', label: 'Occasionally', sublabel: '1-2 days', emoji: '🥘' },
  { id: 'rarely', label: 'Rarely', sublabel: 'I prefer ordering', emoji: '📦' },
];

const COOKING_PREFERENCE = [
  { id: 'love_cooking', label: 'I love cooking!', sublabel: 'Always suggest recipes', emoji: '😍' },
  { id: 'mixed', label: 'I cook when I have time', sublabel: 'Mix of both', emoji: '⚖️' },
  { id: 'prefer_quick', label: 'I prefer quick meals', sublabel: 'Order > Cook', emoji: '⏱️' },
  { id: 'mostly_order', label: 'I mostly order', sublabel: 'Rarely cook', emoji: '🛵' },
];

export default function VisualOnboardingScreen() {
  const navigation = useNavigation();
  
  const [step, setStep] = useState(1);
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>([]);
  const [selectedProteins, setSelectedProteins] = useState<string[]>([]);
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [cookingFrequency, setCookingFrequency] = useState('');
  const [cookingPreference, setCookingPreference] = useState('');
  const [mealYesterday, setMealYesterday] = useState('');
  const [mealDayBefore, setMealDayBefore] = useState('');
  const [cookingTime, setCookingTime] = useState(30);
  const [mealBudget, setMealBudget] = useState(12);
  const [isLoading, setIsLoading] = useState(false);

  const toggleSelection = (item: string, list: string[], setter: (list: string[]) => void) => {
    if (list.includes(item)) {
      setter(list.filter(i => i !== item));
    } else {
      setter([...list, item]);
    }
  };

  const canProceed = () => {
    if (step === 1) return selectedCuisines.length > 0;
    if (step === 2) return selectedProteins.length > 0;
    if (step === 3) return selectedGoals.length > 0;
    if (step === 4) return cookingFrequency !== '';
    if (step === 5) return cookingPreference !== '';
    if (step === 6) return true; // Optional step
    if (step === 7) return true;
    return false;
  };

  const handleNext = () => {
    if (step < 7) {
      setStep(step + 1);
    } else {
      handleComplete();
    }
  };

  const handleSkipOptional = () => {
    if (step === 6) {
      setStep(7);
    }
  };

  const handleComplete = async () => {
    setIsLoading(true);
    try {
      await apiClient.post('/life-guardian/save-preferences', {
        cuisinePreferences: selectedCuisines,
        meatPreferences: selectedProteins,
        fitnessGoals: selectedGoals,
        cookingFrequency,
        cookingPreference,
        recentMeals: {
          yesterday: mealYesterday || null,
          dayBefore: mealDayBefore || null,
        },
        cookingTimePreference: cookingTime,
        mealBudgetPreference: mealBudget,
      });

      // Seed sample data for pilot (fire and forget — don't block onboarding)
      apiClient.post('/life-guardian/seed-pilot-data').catch(() => {});

      navigation.navigate('Main' as never);
    } catch (error) {
      console.error('Onboarding error:', error);
      alert('Failed to save preferences. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingEmoji}>👩‍🍳</Text>
          <ActivityIndicator size="large" color={Colors.biometricMint} />
          <Text style={styles.loadingText}>
            Mom's setting everything up for you...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        {step > 1 && (
          <TouchableOpacity style={styles.backButton} onPress={() => setStep(step - 1)}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
        )}
        <View style={styles.progressContainer}>
          {[1, 2, 3, 4, 5, 6, 7].map((s) => (
            <View
              key={s}
              style={[styles.progressDot, s <= step && styles.progressDotActive]}
            />
          ))}
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {step === 1 && (
          <>
            <Text style={styles.emoji}>🌍</Text>
            <Text style={styles.question}>What cuisines do you enjoy?</Text>
            <Text style={styles.subtitle}>Select all that apply - Mom will remember!</Text>
            <View style={styles.grid}>
              {CUISINES.map((cuisine) => (
                <TouchableOpacity
                  key={cuisine.id}
                  style={[
                    styles.card,
                    selectedCuisines.includes(cuisine.id) && styles.cardSelected,
                  ]}
                  onPress={() => toggleSelection(cuisine.id, selectedCuisines, setSelectedCuisines)}
                  activeOpacity={0.7}
                >
                  {selectedCuisines.includes(cuisine.id) && (
                    <View style={styles.checkBadge}>
                      <Text style={styles.checkIcon}>✓</Text>
                    </View>
                  )}
                  <Text style={styles.cardEmoji}>{cuisine.emoji}</Text>
                  <Text style={styles.cardLabel}>{cuisine.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {selectedCuisines.length > 0 && (
              <Text style={styles.counter}>{selectedCuisines.length} selected</Text>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <Text style={styles.emoji}>🍖</Text>
            <Text style={styles.question}>What proteins do you eat?</Text>
            <Text style={styles.subtitle}>Mom will plan meals accordingly</Text>
            <View style={styles.grid}>
              {PROTEINS.map((protein) => (
                <TouchableOpacity
                  key={protein.id}
                  style={[
                    styles.card,
                    selectedProteins.includes(protein.id) && styles.cardSelected,
                  ]}
                  onPress={() => toggleSelection(protein.id, selectedProteins, setSelectedProteins)}
                  activeOpacity={0.7}
                >
                  {selectedProteins.includes(protein.id) && (
                    <View style={styles.checkBadge}>
                      <Text style={styles.checkIcon}>✓</Text>
                    </View>
                  )}
                  <Text style={styles.cardEmoji}>{protein.emoji}</Text>
                  <Text style={styles.cardLabel}>{protein.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {step === 3 && (
          <>
            <Text style={styles.emoji}>🎯</Text>
            <Text style={styles.question}>What are your health goals?</Text>
            <Text style={styles.subtitle}>Mom will balance ALL your goals</Text>
            <View style={styles.listContainer}>
              {GOALS.map((goal) => (
                <TouchableOpacity
                  key={goal.id}
                  style={[
                    styles.listCard,
                    selectedGoals.includes(goal.id) && styles.listCardSelected,
                  ]}
                  onPress={() => toggleSelection(goal.id, selectedGoals, setSelectedGoals)}
                  activeOpacity={0.7}
                >
                  <View style={styles.listContent}>
                    <Text style={styles.listEmoji}>{goal.emoji}</Text>
                    <View style={styles.listText}>
                      <Text style={styles.listLabel}>{goal.name}</Text>
                      <Text style={styles.listDescription}>{goal.description}</Text>
                    </View>
                  </View>
                  {selectedGoals.includes(goal.id) && (
                    <View style={styles.checkBadge}>
                      <Text style={styles.checkIcon}>✓</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {step === 4 && (
          <>
            <Text style={styles.emoji}>📊</Text>
            <Text style={styles.question}>How often do you cook?</Text>
            <Text style={styles.subtitle}>This helps Mom plan better for you</Text>
            <View style={styles.listContainer}>
              {COOKING_FREQUENCY.map((freq) => (
                <TouchableOpacity
                  key={freq.id}
                  style={[
                    styles.listCard,
                    cookingFrequency === freq.id && styles.listCardSelected,
                  ]}
                  onPress={() => setCookingFrequency(freq.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.listContent}>
                    <Text style={styles.listEmoji}>{freq.emoji}</Text>
                    <View style={styles.listText}>
                      <Text style={styles.listLabel}>{freq.label}</Text>
                      <Text style={styles.listDescription}>{freq.sublabel}</Text>
                    </View>
                  </View>
                  {cookingFrequency === freq.id && (
                    <View style={styles.checkBadge}>
                      <Text style={styles.checkIcon}>✓</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {step === 5 && (
          <>
            <Text style={styles.emoji}>👨‍🍳</Text>
            <Text style={styles.question}>What's your cooking style?</Text>
            <Text style={styles.subtitle}>Mom will suggest accordingly</Text>
            <View style={styles.listContainer}>
              {COOKING_PREFERENCE.map((pref) => (
                <TouchableOpacity
                  key={pref.id}
                  style={[
                    styles.listCard,
                    cookingPreference === pref.id && styles.listCardSelected,
                  ]}
                  onPress={() => setCookingPreference(pref.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.listContent}>
                    <Text style={styles.listEmoji}>{pref.emoji}</Text>
                    <View style={styles.listText}>
                      <Text style={styles.listLabel}>{pref.label}</Text>
                      <Text style={styles.listDescription}>{pref.sublabel}</Text>
                    </View>
                  </View>
                  {cookingPreference === pref.id && (
                    <View style={styles.checkBadge}>
                      <Text style={styles.checkIcon}>✓</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {step === 6 && (
          <>
            <Text style={styles.emoji}>🍽️</Text>
            <Text style={styles.question}>What did you eat recently?</Text>
            <Text style={styles.subtitle}>
              This helps Mom avoid repeats!{'\n'}(Skip if you don't remember - it's okay!)
            </Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>What did you eat yesterday?</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g., Chicken tacos from Chipotle"
                placeholderTextColor="#8B4513"
                value={mealYesterday}
                onChangeText={setMealYesterday}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>What about the day before?</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g., Homemade pasta"
                placeholderTextColor="#8B4513"
                value={mealDayBefore}
                onChangeText={setMealDayBefore}
              />
            </View>

            <TouchableOpacity style={styles.skipButton} onPress={handleSkipOptional} activeOpacity={0.7}>
              <Text style={styles.skipText}>I don't remember - Skip this</Text>
            </TouchableOpacity>
          </>
        )}

        {step === 7 && (
          <>
            <Text style={styles.emoji}>⏱️💰</Text>
            <Text style={styles.question}>Final touches!</Text>
            <Text style={styles.subtitle}>How much time and money works for you?</Text>
            
            <View style={styles.sliderContainer}>
              <Text style={styles.sliderLabel}>Time for cooking</Text>
              <Text style={styles.sliderValue}>{cookingTime} minutes</Text>
              <Slider
                style={styles.slider}
                minimumValue={10}
                maximumValue={60}
                step={5}
                value={cookingTime}
                onValueChange={setCookingTime}
                minimumTrackTintColor={Colors.biometricMint}
                maximumTrackTintColor="rgba(0, 0, 0, 0.1)"
                thumbTintColor={Colors.biometricMint}
              />
              <View style={styles.sliderLabels}>
                <Text style={styles.sliderEndLabel}>Quick (10 min)</Text>
                <Text style={styles.sliderEndLabel}>Relaxed (60 min)</Text>
              </View>
            </View>

            <View style={styles.sliderContainer}>
              <Text style={styles.sliderLabel}>Meal budget</Text>
              <Text style={styles.sliderValue}>${mealBudget} per meal</Text>
              <Slider
                style={styles.slider}
                minimumValue={5}
                maximumValue={25}
                step={1}
                value={mealBudget}
                onValueChange={setMealBudget}
                minimumTrackTintColor={Colors.biometricMint}
                maximumTrackTintColor="rgba(0, 0, 0, 0.1)"
                thumbTintColor={Colors.biometricMint}
              />
              <View style={styles.sliderLabels}>
                <Text style={styles.sliderEndLabel}>Budget ($5)</Text>
                <Text style={styles.sliderEndLabel}>Premium ($25)</Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.nextButton, !canProceed() && styles.nextButtonDisabled]}
          onPress={handleNext}
          disabled={!canProceed()}
          activeOpacity={0.8}
        >
          <Text style={styles.nextButtonText}>
            {step === 7 ? "Let's Go!" : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8F0',
  },
  header: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  backIcon: {
    fontSize: 24,
    color: '#2D1810',
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  progressDotActive: {
    backgroundColor: Colors.biometricMint,
    width: 24,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.base,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  loadingEmoji: {
    fontSize: 80,
    marginBottom: Spacing.lg,
  },
  loadingText: {
    marginTop: Spacing.lg,
    fontSize: Typography.sizes.lg,
    color: '#8B4513',
    textAlign: 'center',
  },
  emoji: {
    fontSize: 64,
    textAlign: 'center',
    marginTop: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  question: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
    color: '#2D1810',
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: Typography.sizes.base,
    color: '#8B4513',
    textAlign: 'center',
    marginBottom: Spacing.xxl,
    lineHeight: 24,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  card: {
    width: '47%',
    aspectRatio: 1.3,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    borderWidth: 2,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.base,
    position: 'relative',
  },
  cardSelected: {
    borderColor: Colors.biometricMint,
    backgroundColor: 'rgba(5, 150, 105, 0.05)',
  },
  cardEmoji: {
    fontSize: 40,
    marginBottom: Spacing.sm,
  },
  cardLabel: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: '#2D1810',
    textAlign: 'center',
  },
  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.biometricMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkIcon: {
    fontSize: 14,
    color: Colors.white,
    fontWeight: Typography.weights.bold,
  },
  counter: {
    fontSize: Typography.sizes.base,
    color: Colors.biometricMint,
    textAlign: 'center',
    marginTop: Spacing.lg,
    fontWeight: Typography.weights.semibold,
  },
  listContainer: {
    gap: Spacing.md,
  },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    borderWidth: 2,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    padding: Spacing.base,
  },
  listCardSelected: {
    borderColor: Colors.biometricMint,
    backgroundColor: 'rgba(5, 150, 105, 0.05)',
  },
  listContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  listEmoji: {
    fontSize: 32,
    marginRight: Spacing.md,
  },
  listText: {
    flex: 1,
  },
  listLabel: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.semibold,
    color: '#2D1810',
    marginBottom: 2,
  },
  listDescription: {
    fontSize: Typography.sizes.xs,
    color: '#8B4513',
  },
  inputContainer: {
    marginBottom: Spacing.lg,
  },
  inputLabel: {
    fontSize: Typography.sizes.sm,
    color: '#8B4513',
    marginBottom: Spacing.sm,
    fontWeight: Typography.weights.medium,
  },
  textInput: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    borderWidth: 2,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    fontSize: Typography.sizes.base,
    color: '#2D1810',
  },
  skipButton: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    marginTop: Spacing.lg,
  },
  skipText: {
    fontSize: Typography.sizes.base,
    color: Colors.biometricMint,
    textDecorationLine: 'underline',
  },
  sliderContainer: {
    marginBottom: Spacing.xl,
  },
  sliderLabel: {
    fontSize: Typography.sizes.sm,
    color: '#8B4513',
    marginBottom: 4,
    fontWeight: Typography.weights.medium,
  },
  sliderValue: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
    color: '#2D1810',
    marginBottom: Spacing.md,
    fontFamily: Typography.monoFamily,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xs,
  },
  sliderEndLabel: {
    fontSize: Typography.sizes.xs,
    color: '#8B4513',
  },
  footer: {
    padding: Spacing.base,
    paddingBottom: Spacing.xl,
  },
  nextButton: {
    backgroundColor: Colors.biometricMint,
    paddingVertical: Spacing.base,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
  },
  nextButtonDisabled: {
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  nextButtonText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
  },
});
