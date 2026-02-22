import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Colors, Spacing, BorderRadius, Typography } from '../../constants/colors';

const QUICK_ITEMS = [
  { id: '1', name: 'Eggs', emoji: '🥚' },
  { id: '2', name: 'Rice', emoji: '🍚' },
  { id: '3', name: 'Spinach', emoji: '🥬' },
  { id: '4', name: 'Chicken', emoji: '🍗' },
  { id: '5', name: 'Olive Oil', emoji: '🫒' },
];

interface EmptyStateProps {
  type: 'pantry' | 'recipes' | 'budget' | 'biometrics';
  onAction: () => void;
  onQuickAdd?: (itemName: string) => void;
}

export default function EmptyState({ type, onAction, onQuickAdd }: EmptyStateProps) {
  const config = {
    pantry: {
      title: 'Your pantry is empty',
      subtitle: 'Add ingredients to unlock personalized recipes',
      buttonText: 'Add Ingredient',
    },
    recipes: {
      title: 'No meals found',
      subtitle: 'Adjust filters or add pantry items',
      buttonText: 'Clear Filters',
    },
    budget: {
      title: 'No transactions yet',
      subtitle: 'Start tracking your food spending',
      buttonText: 'Log a Meal',
    },
    biometrics: {
      title: 'No biometric data',
      subtitle: 'Connect wearable for AI recommendations',
      buttonText: 'Connect Device',
    },
  };

  const { title, subtitle, buttonText } = config[type];

  return (
    <View style={styles.container}>
      <View style={styles.illustrationContainer}>
        <View style={styles.circle1} />
        <View style={styles.circle2} />
        <View style={styles.circle3} />
      </View>
      
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>

      <TouchableOpacity style={styles.button} onPress={onAction} activeOpacity={0.85}>
        <Text style={styles.buttonText}>{buttonText}</Text>
      </TouchableOpacity>

      {type === 'pantry' && onQuickAdd && (
        <View style={styles.quickActionsContainer}>
          <Text style={styles.quickActionsLabel}>Quick Add (Common Staples)</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickActionsScroll}
          >
            {QUICK_ITEMS.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.quickActionChip}
                onPress={() => onQuickAdd(item.name)}
                activeOpacity={0.7}
              >
                <Text style={styles.quickActionEmoji}>{item.emoji}</Text>
                <Text style={styles.quickActionText}>{item.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    backgroundColor: Colors.background,
  },
  illustrationContainer: {
    width: 120,
    height: 120,
    marginBottom: Spacing.xxl,
    position: 'relative',
  },
  circle1: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: 'rgba(5, 150, 105, 0.3)',
    top: 0,
    left: 30,
  },
  circle2: {
    position: 'absolute',
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: 'rgba(5, 150, 105, 0.4)',
    bottom: 20,
    left: 10,
  },
  circle3: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(5, 150, 105, 0.5)',
    bottom: 20,
    right: 20,
  },
  title: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
    marginBottom: Spacing.sm,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: Typography.sizes.base,
    color: Colors.gray600,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.xxl,
    maxWidth: 280,
  },
  button: {
    backgroundColor: Colors.biometricMint,
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.base,
    borderRadius: BorderRadius.full,
    shadowColor: Colors.biometricMint,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  buttonText: {
    color: Colors.white,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    letterSpacing: 0.5,
  },
  quickActionsContainer: {
    marginTop: Spacing.xxxl,
    width: '100%',
  },
  quickActionsLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
    fontWeight: Typography.weights.medium,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: Spacing.md,
    paddingLeft: Spacing.sm,
  },
  quickActionsScroll: {
    paddingHorizontal: Spacing.sm,
  },
  quickActionChip: {
    backgroundColor: 'rgba(255, 250, 245, 0.98)',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginRight: Spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    minWidth: 70,
  },
  quickActionEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  quickActionText: {
    fontSize: Typography.sizes.xs,
    color: Colors.black,
    fontWeight: Typography.weights.medium,
  },
});
