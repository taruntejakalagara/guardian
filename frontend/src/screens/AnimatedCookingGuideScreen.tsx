import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import * as Speech from 'expo-speech';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import apiClient from '../services/apiClient';

const { width, height } = Dimensions.get('window');

export default function AnimatedCookingGuideScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { recipeId, recipeName } = route.params as any;

  const [instructions, setInstructions] = useState<any>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [timer, setTimer] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadInstructions();
  }, [currentStep]);

  useEffect(() => {
    // Animate in
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();

    // Auto-speak if voice enabled
    if (isVoiceEnabled && instructions?.currentStepDetail) {
      speakInstruction();
    }
  }, [instructions]);

  useEffect(() => {
    // Animate progress bar
    const totalSteps = instructions?.steps?.length || 5;
    const progress = currentStep / totalSteps;
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [currentStep]);

  useEffect(() => {
    let interval: any;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimer(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const loadInstructions = async () => {
    try {
      const response = await apiClient.post('/life-guardian/voice-cooking', {
        recipeId,
        currentStep,
      });
      setInstructions(response.data.instructions);
    } catch (error) {
      console.error('Load instructions error:', error);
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
      // Animate out
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: -50,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setCurrentStep(currentStep + 1);
        fadeAnim.setValue(0);
        slideAnim.setValue(50);
      });
    } else {
      navigation.goBack();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 50,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setCurrentStep(currentStep - 1);
        fadeAnim.setValue(0);
        slideAnim.setValue(-50);
      });
    }
  };

  const toggleTimer = () => {
    setIsTimerRunning(!isTimerRunning);
  };

  const resetTimer = () => {
    setTimer(0);
    setIsTimerRunning(false);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!instructions) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const currentStepData = instructions.currentStepDetail;
  const totalSteps = instructions.steps?.length || 5;
  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeButton} onPress={() => navigation.goBack()}>
          <Text style={styles.closeIcon}>✕</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.recipeName}>{recipeName}</Text>
          <Text style={styles.stepCounter}>{currentStep} / {totalSteps}</Text>
        </View>
        <TouchableOpacity
          style={[styles.voiceToggle, isVoiceEnabled && styles.voiceToggleActive]}
          onPress={() => setIsVoiceEnabled(!isVoiceEnabled)}
        >
          <Text style={styles.voiceIcon}>🔊</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.progressBarContainer}>
        <Animated.View style={[styles.progressBar, { width: progressWidth }]} />
      </View>

      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [
              { translateY: slideAnim },
              { scale: scaleAnim },
            ],
          },
        ]}
      >
        <View style={styles.stepBadgeContainer}>
          <View style={styles.stepBadge}>
            <Text style={styles.stepNumber}>{currentStep}</Text>
          </View>
        </View>

        <Text style={styles.instruction}>{currentStepData?.action}</Text>

        {currentStepData?.visual && (
          <View style={styles.visualHint}>
            <Text style={styles.visualIcon}>👁️</Text>
            <Text style={styles.visualText}>{currentStepData.visual}</Text>
          </View>
        )}

        <View style={styles.timerCard}>
          <Text style={styles.timerLabel}>Cooking Timer</Text>
          <Text style={styles.timerDisplay}>{formatTime(timer)}</Text>
          <View style={styles.timerButtons}>
            <TouchableOpacity
              style={[styles.timerButton, isTimerRunning && styles.timerButtonActive]}
              onPress={toggleTimer}
              activeOpacity={0.8}
            >
              <Text style={styles.timerButtonText}>
                {isTimerRunning ? '⏸ Pause' : '▶ Start'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.timerButton}
              onPress={resetTimer}
              activeOpacity={0.8}
            >
              <Text style={styles.timerButtonText}>↻ Reset</Text>
            </TouchableOpacity>
          </View>
        </View>

        {instructions.substitutes && instructions.substitutes.length > 0 && (
          <View style={styles.substitutesHint}>
            <Text style={styles.substitutesIcon}>💡</Text>
            <Text style={styles.substitutesText}>
              Tap below for ingredient substitutes
            </Text>
          </View>
        )}
      </Animated.View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.navButton, currentStep === 1 && styles.navButtonDisabled]}
          onPress={handlePrevious}
          disabled={currentStep === 1}
          activeOpacity={0.8}
        >
          <Text style={styles.navIcon}>←</Text>
        </TouchableOpacity>

        {isVoiceEnabled && (
          <TouchableOpacity
            style={[styles.speakButton, isSpeaking && styles.speakButtonActive]}
            onPress={speakInstruction}
            activeOpacity={0.8}
          >
            <Text style={styles.speakIcon}>{isSpeaking ? '⏸' : '🔊'}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.nextButton}
          onPress={handleNext}
          activeOpacity={0.8}
        >
          <Text style={styles.navIcon}>→</Text>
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
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.md,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: {
    fontSize: 20,
    color: Colors.black,
    fontWeight: Typography.weights.bold,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  recipeName: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
  },
  stepCounter: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
    marginTop: 2,
  },
  voiceToggle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceToggleActive: {
    backgroundColor: Colors.biometricMint,
  },
  voiceIcon: {
    fontSize: 20,
  },
  progressBarContainer: {
    height: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  progressBar: {
    height: 4,
    backgroundColor: Colors.biometricMint,
  },
  content: {
    flex: 1,
    padding: Spacing.xl,
    justifyContent: 'center',
  },
  stepBadgeContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  stepBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.biometricMint,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.biometricMint,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  stepNumber: {
    fontSize: 36,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
  },
  instruction: {
    fontSize: 28,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
    lineHeight: 38,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  visualHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.base,
    backgroundColor: 'rgba(5, 150, 105, 0.08)',
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.xl,
  },
  visualIcon: {
    fontSize: 20,
    marginRight: Spacing.sm,
  },
  visualText: {
    flex: 1,
    fontSize: Typography.sizes.sm,
    color: Colors.black,
    textAlign: 'center',
  },
  timerCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    marginBottom: Spacing.lg,
  },
  timerLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.xs,
  },
  timerDisplay: {
    fontSize: 48,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
    fontFamily: Typography.monoFamily,
    marginBottom: Spacing.md,
  },
  timerButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  timerButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: BorderRadius.full,
  },
  timerButtonActive: {
    backgroundColor: Colors.biometricMint,
  },
  timerButtonText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.black,
  },
  substitutesHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  substitutesIcon: {
    fontSize: 16,
    marginRight: Spacing.xs,
  },
  substitutesText: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.base,
    padding: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
  navButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  navButtonDisabled: {
    opacity: 0.3,
  },
  navIcon: {
    fontSize: 28,
    color: Colors.black,
    fontWeight: Typography.weights.bold,
  },
  speakButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.biometricMint,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.biometricMint,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  speakButtonActive: {
    backgroundColor: Colors.alertAmber,
  },
  speakIcon: {
    fontSize: 32,
  },
  nextButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.biometricMint,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.biometricMint,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
});
