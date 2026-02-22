import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import * as Speech from 'expo-speech';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import GlassCard from '../components/ui/GlassCard';
import apiClient from '../services/apiClient';

export default function EnhancedVoiceCookingScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { recipeId, recipeName } = route.params as any;

  const [instructions, setInstructions] = useState<any>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadInstructions();
  }, [currentStep]);

  const loadInstructions = async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.post('/life-guardian/voice-cooking', {
        recipeId,
        currentStep,
      });
      setInstructions(response.data.instructions);
    } catch (error) {
      console.error('Voice cooking error:', error);
      Alert.alert('Error', 'Failed to load cooking instructions');
    } finally {
      setIsLoading(false);
    }
  };

  const speakInstruction = () => {
    const currentStepData = instructions?.currentStepDetail;
    if (!currentStepData) return;

    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      Speech.speak(currentStepData.voiceText, {
        language: 'en-US',
        pitch: 1.0,
        rate: 0.85,
        onDone: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
      });
    }
  };

  const handleNext = () => {
    const totalSteps = instructions?.steps?.length || 5;
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      navigation.goBack();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubstitute = async (ingredientName: string) => {
    try {
      const response = await apiClient.post('/life-guardian/substitute', {
        ingredientName,
      });
      const sub = response.data.substitute;
      Alert.alert(
        `Substitute for ${ingredientName}`,
        `Use: ${sub.substitute}\n\nReason: ${sub.reason}\n\nRatio: ${sub.ratio}`,
        [{ text: 'Got it' }]
      );
    } catch (error) {
      console.error('Substitute error:', error);
      Alert.alert('Error', 'Failed to find substitute');
    }
  };

  if (isLoading || !instructions) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading instructions...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const currentStepData = instructions.currentStepDetail;
  const totalSteps = instructions.steps?.length || 5;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.recipeName}>{recipeName}</Text>
          <Text style={styles.stepProgress}>Step {currentStep} of {totalSteps}</Text>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <GlassCard style={styles.stepCard}>
          <View style={styles.stepHeader}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepNumber}>{currentStep}</Text>
            </View>
            <Text style={styles.duration}>{currentStepData?.duration || '5 min'}</Text>
          </View>

          <Text style={styles.instruction}>{currentStepData?.action}</Text>

          {currentStepData?.visual && (
            <View style={styles.visualHint}>
              <Text style={styles.visualIcon}>👁️</Text>
              <Text style={styles.visualText}>{currentStepData.visual}</Text>
            </View>
          )}

          <TouchableOpacity 
            style={[styles.speakButton, isSpeaking && styles.speakButtonActive]} 
            onPress={speakInstruction}
            activeOpacity={0.8}
          >
            <Text style={styles.speakIcon}>{isSpeaking ? '⏸' : '🔊'}</Text>
            <Text style={styles.speakText}>{isSpeaking ? 'Stop' : 'Read Aloud'}</Text>
          </TouchableOpacity>
        </GlassCard>

        {instructions.substitutes && instructions.substitutes.length > 0 && (
          <GlassCard style={styles.substitutesCard}>
            <Text style={styles.substitutesTitle}>🔄 Need Substitutes?</Text>
            {instructions.substitutes.map((sub: any, index: number) => (
              <TouchableOpacity
                key={index}
                style={styles.substituteItem}
                onPress={() => handleSubstitute(sub.missing)}
                activeOpacity={0.7}
              >
                <View style={styles.substituteContent}>
                  <Text style={styles.substituteMissing}>{sub.missing}</Text>
                  <Text style={styles.substituteArrow}>→</Text>
                  <Text style={styles.substituteUse}>{sub.useInstead}</Text>
                </View>
                <Text style={styles.substituteReason}>{sub.reason}</Text>
              </TouchableOpacity>
            ))}
          </GlassCard>
        )}

        <View style={styles.progressBar}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${(currentStep / totalSteps) * 100}%` }]} />
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.navButton, currentStep === 1 && styles.navButtonDisabled]}
          onPress={handlePrevious}
          disabled={currentStep === 1}
          activeOpacity={0.8}
        >
          <Text style={styles.navButtonText}>← Previous</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.nextButton}
          onPress={handleNext}
          activeOpacity={0.8}
        >
          <Text style={styles.nextButtonText}>
            {currentStep === totalSteps ? 'Done' : 'Next →'}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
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
  },
  stepProgress: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
    marginTop: 2,
  },
  content: {
    flex: 1,
    padding: Spacing.base,
  },
  stepCard: {
    marginBottom: Spacing.lg,
  },
  stepHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  stepBadge: {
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
  duration: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray600,
    fontWeight: Typography.weights.semibold,
  },
  instruction: {
    fontSize: 24,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
    lineHeight: 32,
    marginBottom: Spacing.lg,
  },
  visualHint: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    backgroundColor: 'rgba(0, 0, 0, 0.03)',
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  visualIcon: {
    fontSize: 16,
    marginRight: Spacing.xs,
  },
  visualText: {
    flex: 1,
    fontSize: Typography.sizes.sm,
    color: Colors.gray700,
  },
  speakButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.base,
    backgroundColor: Colors.biometricMint,
    borderRadius: BorderRadius.full,
    gap: Spacing.sm,
  },
  speakButtonActive: {
    backgroundColor: Colors.alertAmber,
  },
  speakIcon: {
    fontSize: 24,
  },
  speakText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
  },
  substitutesCard: {
    marginBottom: Spacing.lg,
  },
  substitutesTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
    marginBottom: Spacing.md,
  },
  substituteItem: {
    padding: Spacing.sm,
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  substituteContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  substituteMissing: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray600,
    textDecorationLine: 'line-through',
  },
  substituteArrow: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray400,
    marginHorizontal: Spacing.xs,
  },
  substituteUse: {
    fontSize: Typography.sizes.sm,
    color: Colors.biometricMint,
    fontWeight: Typography.weights.bold,
  },
  substituteReason: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
  },
  progressBar: {
    marginTop: Spacing.lg,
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
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.base,
    paddingBottom: Spacing.xl,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
  },
  navButton: {
    flex: 1,
    paddingVertical: Spacing.base,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
  },
  navButtonDisabled: {
    opacity: 0.3,
  },
  navButtonText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.semibold,
    color: Colors.black,
  },
  nextButton: {
    flex: 1,
    paddingVertical: Spacing.base,
    backgroundColor: Colors.biometricMint,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
  },
  nextButtonText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
  },
});
