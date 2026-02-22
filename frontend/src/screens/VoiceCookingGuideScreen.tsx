import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';

interface CookingStep {
  step: number;
  instruction: string;
  duration?: string;
  tip?: string;
}

export default function VoiceCookingGuideScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { dish } = route.params as any;

  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [steps, setSteps] = useState<CookingStep[]>([]);
  const progressAnim = new Animated.Value(0);

  useEffect(() => {
    loadCookingSteps();
  }, []);

  useEffect(() => {
    // Animate progress bar
    Animated.timing(progressAnim, {
      toValue: (currentStep / steps.length) * 100,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [currentStep, steps.length]);

  const loadCookingSteps = async () => {
    // TODO: Get from API - for now use mock data
    const mockSteps: CookingStep[] = [
      {
        step: 1,
        instruction: "Gather all ingredients: chicken breast, vegetables, olive oil, and spices.",
        duration: "2 min",
        tip: "Prep everything before you start cooking - it makes the process much smoother!",
      },
      {
        step: 2,
        instruction: "Heat 2 tablespoons of olive oil in a large pan over medium-high heat.",
        duration: "2 min",
        tip: "Wait until the oil shimmers before adding ingredients.",
      },
      {
        step: 3,
        instruction: "Season the chicken with salt, pepper, and your favorite spices. Add to the hot pan.",
        duration: "1 min",
      },
      {
        step: 4,
        instruction: "Cook chicken for 6-7 minutes on each side until golden brown and cooked through.",
        duration: "14 min",
        tip: "Don't flip too early - let it develop a nice crust!",
      },
      {
        step: 5,
        instruction: "Add chopped vegetables to the pan. Stir frequently for 5-6 minutes.",
        duration: "6 min",
      },
      {
        step: 6,
        instruction: "Plate your dish, garnish with fresh herbs, and enjoy!",
        duration: "1 min",
        tip: "Let the chicken rest for 2 minutes before cutting for juicier results.",
      },
    ];
    setSteps(mockSteps);
  };

  const speakStep = (step: CookingStep) => {
    const text = `Step ${step.step}. ${step.instruction}`;
    Speech.speak(text, {
      rate: 0.85,
      pitch: 1.0,
      onStart: () => setIsPlaying(true),
      onDone: () => setIsPlaying(false),
    });
  };

  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
      speakStep(steps[currentStep + 1]);
    } else {
      // Cooking complete!
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    }
  };

  const handlePrevious = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      speakStep(steps[currentStep - 1]);
    }
  };

  const handlePlayPause = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (isPlaying) {
      Speech.stop();
      setIsPlaying(false);
    } else {
      speakStep(steps[currentStep]);
    }
  };

  if (steps.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#667eea', '#764ba2']} style={StyleSheet.absoluteFill} />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading recipe...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const step = steps[currentStep];

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#667eea', '#764ba2']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.dishName}>{dish?.dish || 'Cooking Guide'}</Text>
          <Text style={styles.stepCounter}>Step {currentStep + 1} of {steps.length}</Text>
        </View>
      </View>

      {/* Progress bar */}
      <View style={styles.progressContainer}>
        <Animated.View 
          style={[
            styles.progressBar, 
            { width: progressAnim.interpolate({
              inputRange: [0, 100],
              outputRange: ['0%', '100%']
            })}
          ]} 
        />
      </View>

      {/* Main content */}
      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.stepCard}>
          <View style={styles.stepHeader}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepNumber}>{step.step}</Text>
            </View>
            {step.duration && (
              <View style={styles.durationBadge}>
                <Text style={styles.durationText}>⏱️ {step.duration}</Text>
              </View>
            )}
          </View>

          <Text style={styles.instruction}>{step.instruction}</Text>

          {step.tip && (
            <View style={styles.tipBox}>
              <Text style={styles.tipIcon}>💡</Text>
              <Text style={styles.tipText}>{step.tip}</Text>
            </View>
          )}
        </View>

        {/* Voice control */}
        <TouchableOpacity style={styles.voiceButton} onPress={handlePlayPause}>
          <LinearGradient
            colors={isPlaying ? ['#f093fb', '#f5576c'] : ['#4facfe', '#00f2fe']}
            style={styles.voiceGradient}
          >
            <Text style={styles.voiceIcon}>{isPlaying ? '⏸️' : '🔊'}</Text>
            <Text style={styles.voiceLabel}>
              {isPlaying ? 'Pause' : 'Read Aloud'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>

      {/* Navigation buttons */}
      <View style={styles.navigationButtons}>
        <TouchableOpacity 
          style={[styles.navButton, currentStep === 0 && styles.navButtonDisabled]}
          onPress={handlePrevious}
          disabled={currentStep === 0}
        >
          <Text style={styles.navButtonText}>← Previous</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.navButtonPrimary}
          onPress={handleNext}
        >
          <LinearGradient
            colors={['#f093fb', '#f5576c']}
            style={styles.navButtonGradient}
          >
            <Text style={styles.navButtonPrimaryText}>
              {currentStep === steps.length - 1 ? '✓ Done!' : 'Next →'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#fff',
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  backIcon: {
    fontSize: 24,
    color: '#fff',
  },
  headerContent: {
    flex: 1,
  },
  dishName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 2,
  },
  stepCounter: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  progressContainer: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: Spacing.base,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: 4,
    backgroundColor: '#fff',
    borderRadius: 2,
  },
  content: {
    flex: 1,
    padding: Spacing.base,
  },
  contentContainer: {
    paddingBottom: Spacing.xxl,
  },
  stepCard: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  stepBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#667eea',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumber: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
  },
  durationBadge: {
    backgroundColor: 'rgba(102, 126, 234, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  durationText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#667eea',
  },
  instruction: {
    fontSize: 18,
    lineHeight: 28,
    color: '#2D1810',
    marginBottom: Spacing.md,
  },
  tipBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 193, 7, 0.1)',
    padding: Spacing.base,
    borderRadius: BorderRadius.lg,
    borderLeftWidth: 3,
    borderLeftColor: '#FFC107',
  },
  tipIcon: {
    fontSize: 20,
    marginRight: Spacing.sm,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: '#8B4513',
  },
  voiceButton: {
    marginBottom: Spacing.lg,
  },
  voiceGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.base,
    borderRadius: BorderRadius.xl,
    gap: 8,
  },
  voiceIcon: {
    fontSize: 24,
  },
  voiceLabel: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
  },
  navigationButtons: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  navButton: {
    flex: 1,
    paddingVertical: Spacing.base,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: BorderRadius.xl,
    alignItems: 'center',
  },
  navButtonDisabled: {
    opacity: 0.3,
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  navButtonPrimary: {
    flex: 1,
  },
  navButtonGradient: {
    paddingVertical: Spacing.base,
    borderRadius: BorderRadius.xl,
    alignItems: 'center',
  },
  navButtonPrimaryText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
  },
});
