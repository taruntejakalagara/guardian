import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, TextInput, Alert, Dimensions,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { Colors, BorderRadius } from '../constants/colors';
import { RootState, AppDispatch } from '../store/store';
import { completeWorkoutSession, clearActiveSession } from '../store/slices/workoutSlice';
import { workoutService } from '../services/workoutService';

export default function WorkoutSessionScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const navigation = useNavigation<any>();
  const { activeSession } = useSelector((state: RootState) => state.workout);

  const [exercises, setExercises] = useState<any[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timer, setTimer] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(true);

  useEffect(() => {
    if (activeSession?.exercises) {
      const exs = typeof activeSession.exercises === 'string'
        ? JSON.parse(activeSession.exercises)
        : activeSession.exercises;
      setExercises(exs);
    }
  }, [activeSession]);

  useEffect(() => {
    let interval: any;
    if (isTimerRunning) {
      interval = setInterval(() => setTimer(t => t + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  if (!activeSession) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No active session</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const currentExercise = exercises[currentIdx];
  const completedCount = exercises.filter(e => e.completed).length;
  const progress = exercises.length > 0 ? completedCount / exercises.length : 0;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const updateSet = (setIdx: number, field: string, value: string) => {
    const updated = [...exercises];
    const numVal = parseFloat(value) || 0;
    updated[currentIdx].sets[setIdx][field] = numVal;
    setExercises(updated);
  };

  const completeSet = async (setIdx: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const updated = [...exercises];
    updated[currentIdx].sets[setIdx].completed = true;
    updated[currentIdx].sets[setIdx].completed_at = new Date().toISOString();
    setExercises(updated);

    // Sync to server
    try {
      await workoutService.updateSets(activeSession.session_id, currentIdx, updated[currentIdx].sets);
    } catch (e) { console.error('Failed to sync set:', e); }
  };

  const completeExercise = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const updated = [...exercises];
    updated[currentIdx].completed = true;
    setExercises(updated);

    try {
      await workoutService.completeExercise(activeSession.session_id, currentIdx);
    } catch (e) { console.error('Failed to complete exercise:', e); }

    if (currentIdx < exercises.length - 1) {
      setCurrentIdx(currentIdx + 1);
    }
  };

  const handleFinishWorkout = () => {
    Alert.alert('Finish Workout?', 'Complete this workout session?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Finish',
        onPress: async () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setIsTimerRunning(false);
          try {
            await dispatch(completeWorkoutSession({
              sessionId: activeSession.session_id,
              data: { rating: 4 },
            })).unwrap();
            navigation.goBack();
          } catch (e) {
            console.error('Failed to complete session:', e);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.topBarBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.timerText}>⏱ {formatTime(timer)}</Text>
        <TouchableOpacity onPress={handleFinishWorkout}>
          <Text style={[styles.topBarBtn, { color: Colors.neonGreen }]}>Finish ✓</Text>
        </TouchableOpacity>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressBar, { width: `${progress * 100}%` }]} />
      </View>
      <Text style={styles.progressText}>{completedCount}/{exercises.length} exercises</Text>

      {/* Exercise Navigator */}
      <ScrollView horizontal style={styles.exerciseNav} showsHorizontalScrollIndicator={false}>
        {exercises.map((ex, idx) => (
          <TouchableOpacity
            key={idx}
            style={[
              styles.exerciseNavItem,
              idx === currentIdx && styles.exerciseNavActive,
              ex.completed && styles.exerciseNavDone,
            ]}
            onPress={() => setCurrentIdx(idx)}
          >
            <Text style={[
              styles.exerciseNavText,
              idx === currentIdx && styles.exerciseNavTextActive,
            ]}>
              {ex.completed ? '✓' : idx + 1}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Current Exercise */}
      {currentExercise && (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.exerciseHeader}>
            <Text style={styles.exerciseName}>{currentExercise.exercise_name}</Text>
            <Text style={styles.exerciseMuscle}>{currentExercise.muscle_group}</Text>
          </View>

          {/* Sets Table */}
          <View style={styles.setsHeader}>
            <Text style={[styles.setHeaderText, { flex: 0.5 }]}>Set</Text>
            <Text style={[styles.setHeaderText, { flex: 1 }]}>Weight (kg)</Text>
            <Text style={[styles.setHeaderText, { flex: 1 }]}>Reps</Text>
            <Text style={[styles.setHeaderText, { flex: 0.5 }]}>Done</Text>
          </View>

          {currentExercise.sets?.map((set: any, setIdx: number) => (
            <View key={setIdx} style={[styles.setRow, set.completed && styles.setRowDone]}>
              <Text style={[styles.setNum, { flex: 0.5 }]}>{set.set_number}</Text>
              <View style={{ flex: 1, paddingHorizontal: 4 }}>
                <TextInput
                  style={[styles.setInput, set.completed && styles.setInputDone]}
                  value={set.weight_kg?.toString() || '0'}
                  onChangeText={(v) => updateSet(setIdx, 'weight_kg', v)}
                  keyboardType="numeric"
                  editable={!set.completed}
                />
              </View>
              <View style={{ flex: 1, paddingHorizontal: 4 }}>
                <TextInput
                  style={[styles.setInput, set.completed && styles.setInputDone]}
                  value={set.reps?.toString() || '0'}
                  onChangeText={(v) => updateSet(setIdx, 'reps', v)}
                  keyboardType="numeric"
                  editable={!set.completed}
                />
              </View>
              <TouchableOpacity
                style={[styles.setCheckBtn, set.completed && styles.setCheckBtnDone, { flex: 0.5 }]}
                onPress={() => !set.completed && completeSet(setIdx)}
                disabled={set.completed}
              >
                <Text style={styles.setCheckText}>{set.completed ? '✓' : '○'}</Text>
              </TouchableOpacity>
            </View>
          ))}

          {/* Complete Exercise Button */}
          {!currentExercise.completed && (
            <TouchableOpacity style={styles.completeExBtn} onPress={completeExercise}>
              <Text style={styles.completeExText}>Complete Exercise →</Text>
            </TouchableOpacity>
          )}

          <View style={{ height: 120 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 16, color: Colors.gray500 },
  backBtn: { marginTop: 16, backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
  backBtnText: { color: Colors.white, fontWeight: '600' },

  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  topBarBtn: { fontSize: 15, fontWeight: '600', color: Colors.primary },
  timerText: { fontSize: 20, fontWeight: '800', color: Colors.gray900, fontVariant: ['tabular-nums'] },

  progressContainer: { height: 4, backgroundColor: Colors.gray200, marginHorizontal: 20, borderRadius: 2 },
  progressBar: { height: 4, backgroundColor: Colors.neonGreen, borderRadius: 2 },
  progressText: { fontSize: 12, color: Colors.gray500, textAlign: 'center', marginTop: 4, marginBottom: 8 },

  exerciseNav: { paddingHorizontal: 16, maxHeight: 50, marginBottom: 8 },
  exerciseNavItem: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.gray200,
    justifyContent: 'center', alignItems: 'center', marginHorizontal: 4,
  },
  exerciseNavActive: { backgroundColor: Colors.primary },
  exerciseNavDone: { backgroundColor: Colors.neonGreen },
  exerciseNavText: { fontSize: 14, fontWeight: '700', color: Colors.gray600 },
  exerciseNavTextActive: { color: Colors.white },

  content: { flex: 1, paddingHorizontal: 20 },
  exerciseHeader: { marginBottom: 16 },
  exerciseName: { fontSize: 22, fontWeight: '800', color: Colors.gray900 },
  exerciseMuscle: { fontSize: 14, color: Colors.primary, fontWeight: '600', textTransform: 'capitalize', marginTop: 4 },

  setsHeader: { flexDirection: 'row', paddingVertical: 8, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: Colors.gray200 },
  setHeaderText: { fontSize: 12, fontWeight: '700', color: Colors.gray500, textAlign: 'center' },

  setRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 4 },
  setRowDone: { opacity: 0.6 },
  setNum: { fontSize: 15, fontWeight: '700', color: Colors.gray400, textAlign: 'center' },
  setInput: {
    backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.gray200,
    borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12,
    fontSize: 16, fontWeight: '600', color: Colors.gray900, textAlign: 'center',
  },
  setInputDone: { backgroundColor: Colors.gray100, color: Colors.gray400 },
  setCheckBtn: { alignItems: 'center', justifyContent: 'center' },
  setCheckBtnDone: {},
  setCheckText: { fontSize: 20, color: Colors.neonGreen },

  completeExBtn: {
    backgroundColor: Colors.primary, borderRadius: BorderRadius.lg,
    paddingVertical: 14, alignItems: 'center', marginTop: 20,
  },
  completeExText: { color: Colors.white, fontSize: 16, fontWeight: '700' },
});
