import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Image, ActivityIndicator, Dimensions, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useNavigation } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import apiClient from '../services/apiClient';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 40;

interface MealPlan {
  day: string;
  dishName: string;
  cuisine: string;
  cost: number;
  prepTime: number;
  calories: number;
  protein: number;
  imageUrl: string;
  ingredients: Array<{ name: string; amount: string; inPantry: boolean }>;
}

export default function WeeklyMealPlanScreen() {
  const navigation = useNavigation();
  
  const [mealPlan, setMealPlan] = useState<MealPlan[]>([]);
  const [selectedMeals, setSelectedMeals] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [totalCost, setTotalCost] = useState(0);
  const [pantryUsage, setPantryUsage] = useState('0%');

  useEffect(() => {
    loadWeeklyPlan();
  }, []);

  const loadWeeklyPlan = async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.get('/grocery/weekly-meal-plan');
      const plan = response.data.mealPlan;
      
      setMealPlan(plan.weeklyPlan || []);
      setTotalCost(plan.totalCost || 0);
      setPantryUsage(plan.pantryUsage || '0%');
    } catch (error) {
      console.error('Load weekly plan error:', error);
      // Fallback mock data
      setMealPlan([
        {
          day: 'Monday',
          dishName: 'Grilled Chicken Bowl',
          cuisine: 'American',
          cost: 12,
          prepTime: 25,
          calories: 420,
          protein: 42,
          imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&h=600&fit=crop',
          ingredients: [],
        },
        {
          day: 'Tuesday',
          dishName: 'Thai Green Curry',
          cuisine: 'Thai',
          cost: 14,
          prepTime: 30,
          calories: 380,
          protein: 28,
          imageUrl: 'https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=800&h=600&fit=crop',
          ingredients: [],
        },
        {
          day: 'Wednesday',
          dishName: 'Salmon Teriyaki',
          cuisine: 'Japanese',
          cost: 16,
          prepTime: 20,
          calories: 450,
          protein: 38,
          imageUrl: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=800&h=600&fit=crop',
          ingredients: [],
        },
        {
          day: 'Thursday',
          dishName: 'Veggie Stir Fry',
          cuisine: 'Chinese',
          cost: 10,
          prepTime: 15,
          calories: 320,
          protein: 12,
          imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&h=600&fit=crop',
          ingredients: [],
        },
        {
          day: 'Friday',
          dishName: 'BBQ Ribs',
          cuisine: 'American',
          cost: 18,
          prepTime: 45,
          calories: 620,
          protein: 48,
          imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&h=600&fit=crop',
          ingredients: [],
        },
        {
          day: 'Saturday',
          dishName: 'Margherita Pizza',
          cuisine: 'Italian',
          cost: 11,
          prepTime: 30,
          calories: 480,
          protein: 22,
          imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&h=600&fit=crop',
          ingredients: [],
        },
        {
          day: 'Sunday',
          dishName: 'Buddha Bowl',
          cuisine: 'Mediterranean',
          cost: 13,
          prepTime: 20,
          calories: 360,
          protein: 18,
          imageUrl: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=800&h=600&fit=crop',
          ingredients: [],
        },
      ]);
      setTotalCost(94);
      setPantryUsage('25%');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMealSelection = (day: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newSelected = new Set(selectedMeals);
    if (newSelected.has(day)) {
      newSelected.delete(day);
    } else {
      newSelected.add(day);
    }
    setSelectedMeals(newSelected);
  };

  const handleGenerateGroceryList = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const selected = mealPlan.filter(m => selectedMeals.has(m.day));
    navigation.navigate('GroceryList' as never, { selectedMeals: selected } as never);
  };

  const selectedCost = mealPlan
    .filter(m => selectedMeals.has(m.day))
    .reduce((sum, m) => sum + m.cost, 0);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#667eea', '#764ba2']} style={StyleSheet.absoluteFill} />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingEmoji}>📅</Text>
          <ActivityIndicator size="large" color="#fff" style={{ marginVertical: 20 }} />
          <Text style={styles.loadingText}>Planning your week...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#667eea', '#764ba2']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Your Week</Text>
          <Text style={styles.headerSubtitle}>Personalized for you</Text>
        </View>
        <TouchableOpacity style={styles.refreshButton} onPress={loadWeeklyPlan}>
          <Text style={styles.refreshIcon}>🔄</Text>
        </TouchableOpacity>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <BlurView intensity={30} tint="light" style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Budget</Text>
          <Text style={styles.summaryValue}>${totalCost}</Text>
        </BlurView>
        <BlurView intensity={30} tint="light" style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Pantry Usage</Text>
          <Text style={styles.summaryValue}>{pantryUsage}</Text>
        </BlurView>
      </View>

      {/* Meal Cards */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {mealPlan.map((meal) => (
          <TouchableOpacity
            key={meal.day}
            style={styles.mealCard}
            onPress={() => toggleMealSelection(meal.day)}
            activeOpacity={0.9}
          >
            <Image source={{ uri: meal.imageUrl }} style={styles.mealImage} resizeMode="cover" />
            
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.7)']}
              style={styles.mealGradient}
            />

            {selectedMeals.has(meal.day) && (
              <View style={styles.selectedBadge}>
                <Text style={styles.selectedIcon}>✓</Text>
              </View>
            )}

            <View style={styles.dayBadge}>
              <Text style={styles.dayText}>{meal.day}</Text>
            </View>

            <View style={styles.mealInfo}>
              <Text style={styles.mealName}>{meal.dishName}</Text>
              <Text style={styles.mealCuisine}>{meal.cuisine}</Text>
              
              <View style={styles.mealStats}>
                <View style={styles.statBadge}>
                  <Text style={styles.statText}>💰 ${meal.cost}</Text>
                </View>
                <View style={styles.statBadge}>
                  <Text style={styles.statText}>⏱️ {meal.prepTime}m</Text>
                </View>
                <View style={styles.statBadge}>
                  <Text style={styles.statText}>🔥 {meal.calories}</Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}

        <View style={{ height: 180 }} />
      </ScrollView>

      {/* Bottom Action */}
      {selectedMeals.size > 0 && (
        <BlurView intensity={80} tint="dark" style={styles.bottomAction}>
          <View style={styles.actionContent}>
            <View>
              <Text style={styles.actionTitle}>{selectedMeals.size} meals selected</Text>
              <Text style={styles.actionSubtitle}>${selectedCost.toFixed(0)} total</Text>
            </View>
            <TouchableOpacity style={styles.actionButton} onPress={handleGenerateGroceryList}>
              <LinearGradient colors={['#f093fb', '#f5576c']} style={styles.actionGradient}>
                <Text style={styles.actionButtonText}>Generate List →</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </BlurView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingEmoji: { fontSize: 80 },
  loadingText: { fontSize: 18, color: '#fff', fontWeight: '600' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 20 },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 24, color: '#fff' },
  headerContent: { flex: 1, marginLeft: 15 },
  headerTitle: { fontSize: 24, fontWeight: '900', color: '#fff' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  refreshButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  refreshIcon: { fontSize: 20 },
  summaryContainer: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 20 },
  summaryCard: { flex: 1, padding: 16, borderRadius: 16, overflow: 'hidden' },
  summaryLabel: { fontSize: 12, color: 'rgba(0,0,0,0.6)', marginBottom: 4, textTransform: 'uppercase', fontWeight: '600' },
  summaryValue: { fontSize: 24, fontWeight: '900', color: '#000' },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 20 },
  mealCard: { width: CARD_WIDTH, height: 240, borderRadius: 20, marginBottom: 16, overflow: 'hidden', backgroundColor: '#000' },
  mealImage: { width: '100%', height: '100%', position: 'absolute' },
  mealGradient: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '60%' },
  selectedBadge: { position: 'absolute', top: 16, right: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: '#10b981', alignItems: 'center', justifyContent: 'center' },
  selectedIcon: { fontSize: 24, color: '#fff' },
  dayBadge: { position: 'absolute', top: 16, left: 16, backgroundColor: 'rgba(255,255,255,0.9)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  dayText: { fontSize: 12, fontWeight: '800', color: '#667eea', textTransform: 'uppercase' },
  mealInfo: { position: 'absolute', bottom: 16, left: 16, right: 16 },
  mealName: { fontSize: 22, fontWeight: '900', color: '#fff', marginBottom: 4 },
  mealCuisine: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 12 },
  mealStats: { flexDirection: 'row', gap: 8 },
  statBadge: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  statText: { fontSize: 12, color: '#fff', fontWeight: '600' },
  bottomAction: { position: 'absolute', bottom: Platform.OS === 'ios' ? 90 : 70, left: 0, right: 0, overflow: 'hidden' },
  actionContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingBottom: 34 },
  actionTitle: { fontSize: 18, fontWeight: '800', color: '#fff' },
  actionSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.7)' },
  actionButton: { borderRadius: 16, overflow: 'hidden' },
  actionGradient: { paddingHorizontal: 24, paddingVertical: 14 },
  actionButtonText: { fontSize: 16, fontWeight: '800', color: '#fff' },
});
