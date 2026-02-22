import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, FlatList, SafeAreaView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { RootState, AppDispatch } from '../store/store';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import GlassCard from '../components/ui/GlassCard';
import MealCard from '../components/MealCard';
import apiClient from '../services/apiClient';

// Mom's greetings based on time of day
function getMomGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning, sweetheart! ☀️";
  if (hour < 17) return "Hi honey! How's your day going? 🌤️";
  if (hour < 21) return "Evening, dear! Ready for dinner? 🌙";
  return "You're up late! Need a light snack? 🌟";
}

function MomGreetingCard() {
  const greeting = getMomGreeting();
  const { current: bioCurrent } = useSelector((s: RootState) => s.biometrics);
  const recoveryScore = bioCurrent?.recoveryScore ?? null;

  let momAdvice = "";
  if (recoveryScore !== null) {
    if (recoveryScore < 30) {
      momAdvice = "You look tired, sweetie. Let's keep meals light today. 💚";
    } else if (recoveryScore >= 70) {
      momAdvice = "You're looking great today! Feeling energetic? 💪";
    } else {
      momAdvice = "Take it easy today, okay? Mom's here if you need anything. 🤗";
    }
  } else {
    momAdvice = "Mom's here to help you eat well today! 🥰";
  }

  return (
    <GlassCard style={styles.momCard}>
      <View style={styles.momHeader}>
        <Text style={styles.momEmoji}>👩‍🍳</Text>
        <View style={styles.momTextContainer}>
          <Text style={styles.momGreeting}>{greeting}</Text>
          <Text style={styles.momAdvice}>{momAdvice}</Text>
        </View>
      </View>
    </GlassCard>
  );
}

function TodaysMealSuggestion({ decision, isLoading, onRefresh }: any) {
  if (isLoading) {
    return (
      <GlassCard style={styles.suggestionCard}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.biometricMint} />
          <Text style={styles.loadingText}>Mom's picking something perfect for you...</Text>
        </View>
      </GlassCard>
    );
  }

  if (!decision) return null;

  return (
    <GlassCard style={styles.suggestionCard}>
      <Text style={styles.suggestionTitle}>Mom's Suggestion for Today</Text>
      <Text style={styles.dishName}>{decision.dish}</Text>
      
      <View style={styles.momTipBox}>
        <Text style={styles.momTipIcon}>💡</Text>
        <Text style={styles.momTip}>
          Mom says: {decision.guardianTip || decision.whyPerfect}
        </Text>
      </View>

      <View style={styles.mealActions}>
        <TouchableOpacity style={styles.actionButton} activeOpacity={0.8}>
          <Text style={styles.actionIcon}>🛒</Text>
          <Text style={styles.actionText}>Order It</Text>
          <Text style={styles.actionSubtext}>${decision.cost}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} activeOpacity={0.8}>
          <Text style={styles.actionIcon}>👩‍🍳</Text>
          <Text style={styles.actionText}>Cook Together</Text>
          <Text style={styles.actionSubtext}>{decision.prepTime || 25} min</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.refreshButton} onPress={onRefresh} activeOpacity={0.7}>
        <Text style={styles.refreshText}>Show me something else</Text>
      </TouchableOpacity>
    </GlassCard>
  );
}

export default function HomeScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const navigation = useNavigation();

  const { filteredRecipes } = useSelector((s: RootState) => s.recipes);
  const { dailyAllowance, foodSpent } = useSelector((s: RootState) => s.budget);

  const [instantDecision, setInstantDecision] = useState<any>(null);
  const [isLoadingDecision, setIsLoadingDecision] = useState(false);

  useEffect(() => {
    loadInstantDecision();
  }, []);

  const loadInstantDecision = async () => {
    setIsLoadingDecision(true);
    try {
      const response = await apiClient.get('/life-guardian/personalized-decision');
      setInstantDecision(response.data.decision);
    } catch (error) {
      console.error('Instant decision error:', error);
    } finally {
      setIsLoadingDecision(false);
    }
  };

  const budgetLeft = (dailyAllowance || 0) - (foodSpent || 0);
  const budgetPercent = dailyAllowance > 0 ? (budgetLeft / dailyAllowance) * 100 : 100;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <MomGreetingCard />

        <View style={styles.budgetReminder}>
          <Text style={styles.budgetLabel}>Today's Budget</Text>
          <Text style={styles.budgetAmount}>${budgetLeft.toFixed(2)} left</Text>
          <View style={styles.budgetBar}>
            <View style={[styles.budgetFill, { width: `${Math.max(0, budgetPercent)}%` }]} />
          </View>
        </View>

        <TodaysMealSuggestion 
          decision={instantDecision}
          isLoading={isLoadingDecision}
          onRefresh={loadInstantDecision}
        />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>This Week's Plan</Text>
          <Text style={styles.sectionSubtitle}>Mom prepared these for you</Text>
        </View>

        <TouchableOpacity
          style={styles.weeklyPlanButton}
          onPress={() => navigation.navigate('WeeklyMealPlan' as never)}
          activeOpacity={0.8}
        >
          <View style={styles.weeklyPlanContent}>
            <Text style={styles.weeklyPlanEmoji}>📅</Text>
            <View style={styles.weeklyPlanText}>
              <Text style={styles.weeklyPlanTitle}>View Weekly Meal Plan</Text>
              <Text style={styles.weeklyPlanSubtitle}>7 meals picked just for you</Text>
            </View>
          </View>
          <Text style={styles.weeklyPlanArrow}>→</Text>
        </TouchableOpacity>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Ideas</Text>
          <Text style={styles.sectionSubtitle}>When you're in a hurry</Text>
        </View>

        <FlatList
          data={filteredRecipes.slice(0, 4)}
          keyExtractor={(item: any) => item.id}
          numColumns={2}
          renderItem={({ item }) => (
            <MealCard recipe={item} onTap={() => console.log(item)} showQuickOrder={true} />
          )}
          contentContainerStyle={styles.gridContainer}
          columnWrapperStyle={styles.gridRow}
          scrollEnabled={false}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8F0', // Warm, homey background
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.base,
    paddingBottom: 120,
  },
  momCard: {
    marginBottom: Spacing.lg,
    backgroundColor: 'rgba(255, 248, 240, 0.95)',
    borderWidth: 0,
  },
  momHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  momEmoji: {
    fontSize: 48,
    marginRight: Spacing.md,
  },
  momTextContainer: {
    flex: 1,
  },
  momGreeting: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: '#2D1810',
    marginBottom: 4,
  },
  momAdvice: {
    fontSize: Typography.sizes.base,
    color: '#8B4513',
    lineHeight: 22,
  },
  budgetReminder: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: BorderRadius.xl,
    padding: Spacing.base,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(139, 69, 19, 0.1)',
  },
  budgetLabel: {
    fontSize: Typography.sizes.xs,
    color: '#8B4513',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  budgetAmount: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
    color: Colors.biometricMint,
    fontFamily: Typography.monoFamily,
    marginBottom: Spacing.sm,
  },
  budgetBar: {
    height: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  budgetFill: {
    height: 6,
    backgroundColor: Colors.biometricMint,
    borderRadius: 3,
  },
  suggestionCard: {
    marginBottom: Spacing.xl,
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: Typography.sizes.sm,
    color: '#8B4513',
  },
  suggestionTitle: {
    fontSize: Typography.sizes.sm,
    color: '#8B4513',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: Spacing.xs,
  },
  dishName: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
    color: '#2D1810',
    marginBottom: Spacing.base,
    letterSpacing: -0.5,
  },
  momTipBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 248, 240, 0.9)',
    padding: Spacing.base,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
    borderLeftWidth: 3,
    borderLeftColor: Colors.biometricMint,
  },
  momTipIcon: {
    fontSize: 20,
    marginRight: Spacing.sm,
  },
  momTip: {
    flex: 1,
    fontSize: Typography.sizes.base,
    color: '#2D1810',
    lineHeight: 22,
  },
  mealActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.base,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    padding: Spacing.base,
    backgroundColor: 'rgba(5, 150, 105, 0.08)',
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(5, 150, 105, 0.2)',
  },
  actionIcon: {
    fontSize: 32,
    marginBottom: 4,
  },
  actionText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: '#2D1810',
    marginBottom: 2,
  },
  actionSubtext: {
    fontSize: Typography.sizes.xs,
    color: '#8B4513',
    fontFamily: Typography.monoFamily,
  },
  refreshButton: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  refreshText: {
    fontSize: Typography.sizes.sm,
    color: Colors.biometricMint,
    textDecorationLine: 'underline',
  },
  sectionHeader: {
    marginBottom: Spacing.base,
    marginTop: Spacing.lg,
  },
  sectionTitle: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: '#2D1810',
  },
  sectionSubtitle: {
    fontSize: Typography.sizes.sm,
    color: '#8B4513',
    marginTop: 2,
  },
  weeklyPlanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.white,
    padding: Spacing.base,
    borderRadius: BorderRadius.xl,
    marginBottom: Spacing.lg,
    borderWidth: 2,
    borderColor: Colors.biometricMint,
  },
  weeklyPlanContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  weeklyPlanEmoji: {
    fontSize: 40,
    marginRight: Spacing.md,
  },
  weeklyPlanText: {
    flex: 1,
  },
  weeklyPlanTitle: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: '#2D1810',
  },
  weeklyPlanSubtitle: {
    fontSize: Typography.sizes.xs,
    color: '#8B4513',
  },
  weeklyPlanArrow: {
    fontSize: 28,
    color: Colors.biometricMint,
  },
  gridContainer: {
    gap: Spacing.base,
  },
  gridRow: {
    justifyContent: 'space-between',
  },
});
