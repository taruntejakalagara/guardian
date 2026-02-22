import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';

const STAPLE_ITEMS = [
  { id: '1', name: 'Salt', emoji: '🧂' },
  { id: '2', name: 'Pepper', emoji: '🌶️' },
  { id: '3', name: 'Rice', emoji: '🍚' },
  { id: '4', name: 'Flour', emoji: '🌾' },
  { id: '5', name: 'Olive Oil', emoji: '🫒' },
  { id: '6', name: 'Onions', emoji: '🧅' },
  { id: '7', name: 'Garlic', emoji: '🧄' },
  { id: '8', name: 'Eggs', emoji: '🥚' },
  { id: '9', name: 'Milk', emoji: '🥛' },
  { id: '10', name: 'Butter', emoji: '🧈' },
  { id: '11', name: 'Sugar', emoji: '🍬' },
  { id: '12', name: 'Tomatoes', emoji: '🍅' },
];

interface QuickStartPantryGridProps {
  onSelectionChange: (selectedItems: string[]) => void;
}

export default function QuickStartPantryGrid({ onSelectionChange }: QuickStartPantryGridProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const toggleItem = (itemName: string) => {
    const newSelected = new Set(selected);
    if (newSelected.has(itemName)) {
      newSelected.delete(itemName);
    } else {
      newSelected.add(itemName);
    }
    setSelected(newSelected);
    onSelectionChange(Array.from(newSelected));
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>What do you already have?</Text>
      <Text style={styles.subtitle}>Tap items you have in your kitchen</Text>

      <View style={styles.grid}>
        {STAPLE_ITEMS.map((item) => {
          const isSelected = selected.has(item.name);
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.gridItem, isSelected && styles.gridItemSelected]}
              onPress={() => toggleItem(item.name)}
              activeOpacity={0.7}
            >
              <Text style={styles.emoji}>{item.emoji}</Text>
              <Text style={[styles.itemName, isSelected && styles.itemNameSelected]}>
                {item.name}
              </Text>
              {isSelected && <View style={styles.checkmark} />}
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.counter}>
        {selected.size} item{selected.size !== 1 ? 's' : ''} selected
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
    marginBottom: Spacing.xs,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: Typography.sizes.base,
    color: Colors.gray600,
    marginBottom: Spacing.xl,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  gridItem: {
    width: '30%',
    aspectRatio: 1,
    backgroundColor: Colors.cardBackground,
    borderRadius: BorderRadius.xl,
    borderWidth: 2,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.sm,
  },
  gridItemSelected: {
    borderColor: Colors.biometricMint,
    backgroundColor: 'rgba(5, 150, 105, 0.08)',
  },
  emoji: {
    fontSize: 32,
    marginBottom: Spacing.xs,
  },
  itemName: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray700,
    fontWeight: Typography.weights.medium,
    textAlign: 'center',
  },
  itemNameSelected: {
    color: Colors.biometricMint,
    fontWeight: Typography.weights.bold,
  },
  checkmark: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.biometricMint,
  },
  counter: {
    marginTop: Spacing.xl,
    fontSize: Typography.sizes.sm,
    color: Colors.gray600,
    textAlign: 'center',
    fontWeight: Typography.weights.medium,
  },
});
