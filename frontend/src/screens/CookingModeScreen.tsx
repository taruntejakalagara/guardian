import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Platform, Vibration,
  StatusBar, Dimensions, Alert,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';

const { width: W, height: H } = Dimensions.get('window');

const C = {
  bg: '#111111', card: '#1E1E1E', text: '#FFFFFF', sub: 'rgba(255,255,255,0.6)',
  muted: 'rgba(255,255,255,0.3)', green: '#06C167', greenDim: 'rgba(6,193,103,0.15)',
  amber: '#F59E0B', amberDim: 'rgba(245,158,11,0.15)',
  red: '#EF4444', redDim: 'rgba(239,68,68,0.15)',
  accent: '#FFFFFF',
};

interface CookingStep {
  step: number;
  instruction: string;
  duration?: number; // seconds
  tip?: string;
}

export default function CookingModeScreen() {
  const nav = useNavigation();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const { dish, steps: rawSteps, ingredients } = route.params as any;

  const steps: CookingStep[] = rawSteps || [];
  const [current, setCurrent] = useState(0);
  const [voiceOn, setVoiceOn] = useState(false);
  const [timer, setTimer] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerTarget, setTimerTarget] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const step = steps[current];

  // ─── VOICE ─────────────────────────────────────────────────────────────────
  const speak = useCallback((text: string) => {
    if (!voiceOn) return;
    Speech.stop();
    Speech.speak(text, {
      language: 'en-US',
      rate: 0.9,
      pitch: 1.0,
    });
  }, [voiceOn]);

  useEffect(() => {
    if (step && voiceOn) {
      const text = `Step ${step.step}. ${step.instruction}`;
      speak(text);
    }
    return () => { Speech.stop(); };
  }, [current, voiceOn]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      Speech.stop();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // ─── TIMER ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (timerRunning && timer > 0) {
      timerRef.current = setInterval(() => {
        setTimer(prev => {
          if (prev <= 1) {
            // Timer done
            clearInterval(timerRef.current!);
            setTimerRunning(false);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Vibration.vibrate([200, 200, 200, 200, 200]);
            if (voiceOn) {
              Speech.speak('Timer is done! Ready for the next step.', { language: 'en-US' });
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [timerRunning]);

  const startTimer = (seconds: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setTimer(seconds);
    setTimerTarget(seconds);
    setTimerRunning(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (voiceOn) {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      Speech.speak(`Timer set for ${mins > 0 ? `${mins} minute${mins > 1 ? 's' : ''}` : ''}${secs > 0 ? ` ${secs} seconds` : ''}.`, { language: 'en-US' });
    }
  };

  // ─── NAVIGATION ────────────────────────────────────────────────────────────
  const goNext = () => {
    if (current < steps.length - 1) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (timerRef.current) clearInterval(timerRef.current);
      setTimerRunning(false);
      setTimer(0);
      setCurrent(prev => prev + 1);
    } else {
      // Done!
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (voiceOn) Speech.speak('Congratulations! Your meal is ready. Enjoy!', { language: 'en-US' });
      Alert.alert(
        'Meal Complete! 🎉',
        `Your ${dish.dish || dish.name} is ready. Enjoy your meal!`,
        [{ text: 'Done', onPress: () => nav.goBack() }]
      );
    }
  };

  const goPrev = () => {
    if (current > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (timerRef.current) clearInterval(timerRef.current);
      setTimerRunning(false);
      setTimer(0);
      setCurrent(prev => prev - 1);
    }
  };

  const toggleVoice = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const newState = !voiceOn;
    setVoiceOn(newState);
    if (newState && step) {
      setTimeout(() => {
        Speech.speak(`Voice mode on. Step ${step.step}. ${step.instruction}`, { language: 'en-US', rate: 0.9 });
      }, 300);
    } else {
      Speech.stop();
    }
  };

  const repeatStep = () => {
    if (step) speak(`Step ${step.step}. ${step.instruction}`);
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (!step) return null;

  const progress = ((current + 1) / steps.length) * 100;
  const isLast = current === steps.length - 1;

  return (
    <View style={[s.root, { paddingTop: insets.top + 8 }]}>
      <StatusBar barStyle="light-content" />

      {/* Top bar */}
      <View style={s.topBar}>
        <TouchableOpacity onPress={() => nav.goBack()} style={s.closeBtn}>
          <Text style={s.closeTxt}>✕</Text>
        </TouchableOpacity>
        <Text style={s.stepCounter}>Step {current + 1} of {steps.length}</Text>
        <TouchableOpacity
          onPress={toggleVoice}
          style={[s.voiceBtn, voiceOn && s.voiceBtnOn]}
        >
          <Text style={s.voiceTxt}>{voiceOn ? '🔊' : '🔇'}</Text>
        </TouchableOpacity>
      </View>

      {/* Progress bar */}
      <View style={s.progressBg}>
        <View style={[s.progressFill, { width: `${progress}%` }]} />
      </View>

      {/* Main instruction area — BIG text, readable from distance */}
      <View style={s.mainArea}>
        <Text style={s.instruction}>{step.instruction}</Text>

        {step.tip && (
          <View style={s.tipCard}>
            <Text style={s.tipLabel}>💡 TIP</Text>
            <Text style={s.tipText}>{step.tip}</Text>
          </View>
        )}
      </View>

      {/* Timer section */}
      {(step.duration || timerRunning) ? (
        <View style={s.timerSection}>
          {timerRunning ? (
            <View style={s.timerActive}>
              <Text style={[s.timerValue, timer <= 10 && timer > 0 && s.timerWarning]}>
                {formatTime(timer)}
              </Text>
              <TouchableOpacity
                style={s.timerStopBtn}
                onPress={() => { clearInterval(timerRef.current!); setTimerRunning(false); setTimer(0); }}
              >
                <Text style={s.timerStopTxt}>Cancel Timer</Text>
              </TouchableOpacity>
            </View>
          ) : timer === 0 && step.duration ? (
            <TouchableOpacity
              style={s.startTimerBtn}
              onPress={() => startTimer(step.duration!)}
              activeOpacity={0.8}
            >
              <Text style={s.startTimerTxt}>
                ⏱ Start Timer · {formatTime(step.duration)}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {/* Bottom controls — BIG touch targets */}
      <View style={[s.controls, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        {/* Repeat button (voice) */}
        {voiceOn && (
          <TouchableOpacity style={s.repeatBtn} onPress={repeatStep}>
            <Text style={s.repeatTxt}>🔁 Repeat</Text>
          </TouchableOpacity>
        )}

        <View style={s.navRow}>
          <TouchableOpacity
            style={[s.prevBtn, current === 0 && s.btnDisabled]}
            onPress={goPrev}
            disabled={current === 0}
            activeOpacity={0.7}
          >
            <Text style={[s.prevTxt, current === 0 && s.txtDisabled]}>← Back</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[s.nextBtn, isLast && s.doneBtn]}
            onPress={goNext}
            activeOpacity={0.8}
          >
            <Text style={s.nextTxt}>
              {isLast ? 'Finish! 🎉' : 'Next Step →'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },

  // Top bar
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 12,
  },
  closeBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: C.card,
    alignItems: 'center', justifyContent: 'center',
  },
  closeTxt: { color: C.text, fontSize: 18 },
  stepCounter: { fontSize: 14, color: C.sub, fontWeight: '600', letterSpacing: 0.3 },
  voiceBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: C.card,
    alignItems: 'center', justifyContent: 'center',
  },
  voiceBtnOn: { backgroundColor: C.greenDim },
  voiceTxt: { fontSize: 18 },

  // Progress
  progressBg: {
    height: 3, backgroundColor: C.card, marginHorizontal: 20, borderRadius: 2, marginBottom: 20,
  },
  progressFill: { height: 3, backgroundColor: C.green, borderRadius: 2 },

  // Main area
  mainArea: {
    flex: 1, justifyContent: 'center', paddingHorizontal: 28,
  },
  instruction: {
    fontSize: 28, fontWeight: '700', color: C.text, lineHeight: 38,
    letterSpacing: -0.3,
  },
  tipCard: {
    marginTop: 20, backgroundColor: C.amberDim, borderRadius: 12, padding: 16,
  },
  tipLabel: {
    fontSize: 11, fontWeight: '700', color: C.amber, letterSpacing: 0.5, marginBottom: 4,
  },
  tipText: { fontSize: 14, color: C.amber, fontWeight: '500', lineHeight: 20 },

  // Timer
  timerSection: { paddingHorizontal: 28, marginBottom: 12 },
  timerActive: { alignItems: 'center' },
  timerValue: { fontSize: 56, fontWeight: '800', color: C.green, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  timerWarning: { color: C.red },
  timerStopBtn: { marginTop: 8 },
  timerStopTxt: { fontSize: 13, color: C.sub, fontWeight: '600' },
  startTimerBtn: {
    backgroundColor: C.amberDim, borderRadius: 12, paddingVertical: 16, alignItems: 'center',
  },
  startTimerTxt: { fontSize: 16, fontWeight: '700', color: C.amber },

  // Controls
  controls: { paddingHorizontal: 20 },
  repeatBtn: {
    backgroundColor: C.card, borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginBottom: 10,
  },
  repeatTxt: { fontSize: 14, fontWeight: '600', color: C.sub },

  navRow: { flexDirection: 'row', gap: 10 },
  prevBtn: {
    width: 100, backgroundColor: C.card, borderRadius: 12, paddingVertical: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  prevTxt: { fontSize: 16, fontWeight: '700', color: C.text },
  nextBtn: {
    flex: 1, backgroundColor: C.accent, borderRadius: 12, paddingVertical: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  doneBtn: { backgroundColor: C.green },
  nextTxt: { fontSize: 17, fontWeight: '800', color: C.bg, letterSpacing: 0.1 },
  btnDisabled: { opacity: 0.3 },
  txtDisabled: { opacity: 0.5 },
});
