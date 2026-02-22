import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { Cuisine } from '../constants/cuisines';

// ─── NATIONALITY SELECTOR ────────────────────────────────────────────────────
interface NationalitySelectorProps {
  cuisines: Cuisine[];
  selectedCuisine: string;
  onSelect: (cuisineId: string) => void;
}

export default function NationalitySelector({ cuisines, selectedCuisine, onSelect }: NationalitySelectorProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      {cuisines.map((cuisine) => {
        const isActive = selectedCuisine === cuisine.id;
        return (
          <TouchableOpacity
            key={cuisine.id}
            style={[styles.pill, isActive && styles.pillActive]}
            onPress={() => onSelect(cuisine.id)}
            activeOpacity={0.8}
          >
            <Text style={styles.emoji}>{cuisine.emoji}</Text>
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {cuisine.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.base,
  },
  contentContainer: {
    paddingHorizontal: Spacing.base,
    gap: Spacing.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.cardBackground,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.gray200,
  },
  pillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  emoji: {
    fontSize: 18,
  },
  label: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.medium,
    color: Colors.gray600,
  },
  labelActive: {
    color: Colors.white,
  },
});
