import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import QuickStartPantryGrid from '../components/QuickStartPantryGrid';
import GlassCard from '../components/ui/GlassCard';
import { onboardingService } from '../services/onboardingService';
import { pantryService } from '../services/pantryService';

const NATIONALITIES = ['India', 'China', 'Italy', 'Mexico', 'USA', 'Japan', 'Thailand', 'France'];

export default function OnboardingWizardScreen() {
  const navigation = useNavigation();
  const [step, setStep] = useState(1);
  const [nationality, setNationality] = useState('');
  const [budgetLimit, setBudgetLimit] = useState('400');
  const [selectedPantryItems, setSelectedPantryItems] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleNationalitySelect = (nat: string) => {
    setNationality(nat);
  };

  const handleNext = async () => {
    if (step === 1 && nationality && budgetLimit) {
      setStep(2);
    } else if (step === 2 && selectedPantryItems.length > 0) {
      setIsLoading(true);
      try {
        await Promise.all(
          selectedPantryItems.map(item =>
            pantryService.addItem(item, 1, 'unit')
          )
        );
        setStep(3);
      } catch (error) {
        console.error('Error saving pantry items:', error);
      } finally {
        setIsLoading(false);
      }
    } else if (step === 3) {
      navigation.navigate('Main' as never);
    }
  };

  const canProceed = () => {
    if (step === 1) return nationality && budgetLimit && parseFloat(budgetLimit) > 0;
    if (step === 2) return selectedPantryItems.length > 0;
    return true;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${(step / 3) * 100}%` }]} />
        </View>
        <Text style={styles.stepIndicator}>Step {step} of 3</Text>
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {step === 1 && (
          <View style={styles.stepContainer}>
            <Text style={styles.title}>Welcome to Guardian</Text>
            <Text style={styles.subtitle}>Let's personalize your experience</Text>

            <GlassCard style={styles.card}>
              <Text style={styles.cardLabel}>Your Nationality</Text>
              <View style={styles.nationalityGrid}>
                {NATIONALITIES.map((nat) => (
                  <TouchableOpacity
                    key={nat}
                    style={[
                      styles.nationalityChip,
                      nationality === nat && styles.nationalityChipSelected,
                    ]}
                    onPress={() => handleNationalitySelect(nat)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.nationalityText,
                        nationality === nat && styles.nationalityTextSelected,
                      ]}
                    >
                      {nat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </GlassCard>

            <GlassCard style={styles.card}>
              <Text style={styles.cardLabel}>Monthly Food Budget</Text>
              <View style={styles.budgetInput}>
                <Text style={styles.currencySymbol}>$</Text>
                <TextInput
                  style={styles.input}
                  value={budgetLimit}
                  onChangeText={setBudgetLimit}
                  keyboardType="numeric"
                  placeholder="400"
                  placeholderTextColor={Colors.gray400}
                />
              </View>
              <Text style={styles.budgetHint}>
                Average: $300-500/month for one person
              </Text>
            </GlassCard>
          </View>
        )}

        {step === 2 && (
          <View style={styles.stepContainer}>
            <QuickStartPantryGrid onSelectionChange={setSelectedPantryItems} />
          </View>
        )}

        {step === 3 && (
          <View style={styles.stepContainer}>
            <View style={styles.successContainer}>
              <Text style={styles.successEmoji}>🎉</Text>
              <Text style={styles.title}>You're all set!</Text>
              <Text style={styles.subtitle}>
                Guardian has personalized {selectedPantryItems.length} recipes based on your pantry
              </Text>

              <GlassCard style={styles.summaryCard}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Nationality</Text>
                  <Text style={styles.summaryValue}>{nationality}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Budget</Text>
                  <Text style={[styles.summaryValue, { fontFamily: Typography.monoFamily }]}>
                    ${budgetLimit}/month
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Pantry Items</Text>
                  <Text style={styles.summaryValue}>{selectedPantryItems.length} items</Text>
                </View>
              </GlassCard>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {step > 1 && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setStep(step - 1)}
            activeOpacity={0.7}
          >
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.nextButton, !canProceed() && styles.nextButtonDisabled]}
          onPress={handleNext}
          disabled={!canProceed() || isLoading}
          activeOpacity={0.85}
        >
          <Text style={styles.nextButtonText}>
            {isLoading ? 'Saving...' : step === 3 ? 'Start Cooking' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.md,
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.08)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  progressFill: {
    height: 4,
    backgroundColor: Colors.biometricMint,
    borderRadius: 2,
  },
  stepIndicator: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
    fontWeight: Typography.weights.medium,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingBottom: 120,
  },
  stepContainer: {
    paddingTop: Spacing.lg,
  },
  title: {
    fontSize: Typography.sizes.xxxl,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
    marginBottom: Spacing.xs,
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: Typography.sizes.md,
    color: Colors.gray600,
    marginBottom: Spacing.xxl,
    lineHeight: 24,
  },
  card: {
    marginBottom: Spacing.base,
  },
  cardLabel: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray600,
    fontWeight: Typography.weights.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.md,
  },
  nationalityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  nationalityChip: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255, 250, 245, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
  },
  nationalityChipSelected: {
    backgroundColor: Colors.biometricMint,
    borderColor: Colors.biometricMint,
  },
  nationalityText: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray700,
    fontWeight: Typography.weights.medium,
  },
  nationalityTextSelected: {
    color: Colors.white,
    fontWeight: Typography.weights.bold,
  },
  budgetInput: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  currencySymbol: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
    marginRight: Spacing.xs,
    fontFamily: Typography.monoFamily,
  },
  input: {
    flex: 1,
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
    fontFamily: Typography.monoFamily,
    padding: 0,
  },
  budgetHint: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray500,
  },
  successContainer: {
    alignItems: 'center',
    paddingTop: Spacing.xxl,
  },
  successEmoji: {
    fontSize: 64,
    marginBottom: Spacing.lg,
  },
  summaryCard: {
    width: '100%',
    marginTop: Spacing.xxl,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  summaryLabel: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray600,
    fontWeight: Typography.weights.medium,
  },
  summaryValue: {
    fontSize: Typography.sizes.base,
    color: Colors.black,
    fontWeight: Typography.weights.semibold,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.base,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.08)',
  },
  backButton: {
    flex: 1,
    paddingVertical: Spacing.base,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.semibold,
    color: Colors.gray700,
  },
  nextButton: {
    flex: 2,
    paddingVertical: Spacing.base,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.biometricMint,
    alignItems: 'center',
  },
  nextButtonDisabled: {
    backgroundColor: Colors.gray300,
  },
  nextButtonText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
    letterSpacing: 0.5,
  },
});
