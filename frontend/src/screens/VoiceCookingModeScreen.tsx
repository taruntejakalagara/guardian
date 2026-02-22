import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import GlassCard from '../components/ui/GlassCard';
import apiClient from '../services/apiClient';

type VoiceIntent = 'START' | 'NEXT_STEP' | 'REPEAT' | 'INGREDIENT_CHECK';

export default function VoiceCookingModeScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { recipeId, recipeName } = route.params as any;

  const [currentStep, setCurrentStep] = useState<any>(null);
  const [totalSteps, setTotalSteps] = useState(0);
  const [missingSubstitutions, setMissingSubstitutions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [stepHistory, setStepHistory] = useState<number[]>([1]);

  useEffect(() => {
    loadStep('START');
  }, []);

  const loadStep = async (intent: VoiceIntent) => {
    setIsLoading(true);
    try {
      const response = await apiClient.post('/gemini/cooking-guide', {
        recipeId,
        intent,
      });

      if (response.data.guide) {
        setCurrentStep(response.data.guide.currentStep);
        setTotalSteps(response.data.guide.totalSteps || 5);
        setMissingSubstitutions(response.data.guide.missingSubstitutions || []);
      }
    } catch (error) {
      console.error('Voice cooking error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNext = () => {
    if (currentStep && currentStep.number < totalSteps) {
      const nextStepNum = currentStep.number + 1;
      setStepHistory(prev => [...prev, nextStepNum]);
      loadStep('NEXT_STEP');
    } else {
      navigation.goBack();
    }
  };

  const handleRepeat = () => {
    loadStep('REPEAT');
  };

  const handleIngredientCheck = () => {
    loadStep('INGREDIENT_CHECK');
  };

  if (isLoading && !currentStep) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.biometricMint} />
          <Text style={styles.loadingText}>Preparing your cooking guide...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.recipeName}>{recipeName}</Text>
          <Text style={styles.stepProgress}>
            Step {currentStep?.number || 1} of {totalSteps}
          </Text>
        </View>
      </View>

      <View style={styles.content}>
        <GlassCard style={styles.stepCard}>
          <View style={styles.stepHeader}>
            <View style={styles.stepNumberBadge}>
              <Text style={styles.stepNumber}>{currentStep?.number || 1}</Text>
            </View>
            <Text style={styles.stepDuration}>{currentStep?.duration || '5 min'}</Text>
          </View>

          <Text style={styles.stepInstruction}>
            {currentStep?.instruction || 'Loading instruction...'}
          </Text>

          {currentStep?.voiceHint && (
            <View style={styles.voiceHintContainer}>
              <Text style={styles.voiceHintIcon}>🎤</Text>
              <Text style={styles.voiceHint}>{currentStep.voiceHint}</Text>
            </View>
          )}
        </GlassCard>

        {missingSubstitutions.length > 0 && (
          <GlassCard style={styles.substitutionsCard}>
            <Text style={styles.substitutionsTitle}>💡 Smart Substitutions</Text>
            {missingSubstitutions.map((sub, index) => (
              <View key={index} style={styles.substitutionItem}>
                <Text style={styles.substitutionText}>
                  <Text style={styles.substitutionMissing}>{sub.missing}</Text>
                  {' → '}
                  <Text style={styles.substitutionUse}>{sub.use}</Text>
                </Text>
                <Text style={styles.substitutionReason}>{sub.reason}</Text>
              </View>
            ))}
          </GlassCard>
        )}

        <View style={styles.progressBar}>
          <View style={styles.progressTrack}>
            <View 
              style={[
                styles.progressFill,
                { width: `${((currentStep?.number || 1) / totalSteps) * 100}%` }
              ]} 
            />
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={styles.secondaryButton} 
            onPress={handleRepeat}
            activeOpacity={0.8}
          >
            <Text style={styles.secondaryButtonIcon}>🔁</Text>
            <Text style={styles.secondaryButtonText}>Repeat</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.secondaryButton} 
            onPress={handleIngredientCheck}
            activeOpacity={0.8}
          >
            <Text style={styles.secondaryButtonIcon}>📋</Text>
            <Text style={styles.secondaryButtonText}>Ingredients</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={styles.nextButton} 
          onPress={handleNext}
          activeOpacity={0.85}
        >
          <Text style={styles.nextButtonText}>
            {currentStep?.number >= totalSteps ? 'Finish' : 'Next Step'}
          </Text>
          <Text style={styles.nextButtonIcon}>→</Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: Spacing.lg,
    fontSize: Typography.sizes.base,
    color: Colors.gray600,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  backIcon: {
    fontSize: 24,
    color: Colors.black,
  },
  headerInfo: {
    flex: 1,
  },
  recipeName: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
    marginBottom: 2,
  },
  stepProgress: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  content: {
    flex: 1,
    padding: Spacing.base,
  },
  stepCard: {
    marginBottom: Spacing.lg,
    minHeight: 300,
  },
  stepHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  stepNumberBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.biometricMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumber: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
  },
  stepDuration: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray600,
    fontWeight: Typography.weights.semibold,
  },
  stepInstruction: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
    lineHeight: 36,
    marginBottom: Spacing.xl,
  },
  voiceHintContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
  },
  voiceHintIcon: {
    fontSize: 20,
    marginRight: Spacing.sm,
  },
  voiceHint: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray600,
    fontStyle: 'italic',
  },
  substitutionsCard: {
    marginBottom: Spacing.lg,
  },
  substitutionsTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
    marginBottom: Spacing.md,
  },
  substitutionItem: {
    marginBottom: Spacing.sm,
  },
  substitutionText: {
    fontSize: Typography.sizes.sm,
    color: Colors.black,
    marginBottom: 2,
  },
  substitutionMissing: {
    textDecorationLine: 'line-through',
    color: Colors.gray500,
  },
  substitutionUse: {
    fontWeight: Typography.weights.bold,
    color: Colors.biometricMint,
  },
  substitutionReason: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
  },
  progressBar: {
    marginTop: 'auto',
  },
  progressTrack: {
    height: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    backgroundColor: Colors.biometricMint,
    borderRadius: 3,
  },
  footer: {
    padding: Spacing.base,
    paddingBottom: Spacing.xl,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    gap: Spacing.xs,
  },
  secondaryButtonIcon: {
    fontSize: 20,
  },
  secondaryButtonText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.black,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.biometricMint,
    borderRadius: BorderRadius.full,
    gap: Spacing.sm,
  },
  nextButtonText: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
    letterSpacing: -0.3,
  },
  nextButtonIcon: {
    fontSize: 24,
    color: Colors.white,
  },
});
