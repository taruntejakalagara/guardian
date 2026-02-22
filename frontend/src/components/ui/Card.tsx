import React from 'react';
import { View, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { Colors, Spacing, BorderRadius } from '../../constants/colors';

// ─── TYPES ───────────────────────────────────────────────────────────────────
interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  onPress?: () => void;
  testID?: string;
}

// ─── CARD ────────────────────────────────────────────────────────────────────
// Single elevated container for the Guardian design system.
//
// Baked-in tokens:
//   shadow-sm   → shadowOpacity 0.06 | shadowRadius 8 | elevation 3
//   rounded-2xl → BorderRadius.xl (20)
//   p-4         → Spacing.base (16)
//
// Pass `onPress` and it becomes a TouchableOpacity — no extra wrapper needed.
export default function Card({ children, style, onPress, testID }: CardProps) {
  if (onPress) {
    return (
      <TouchableOpacity
        style={[styles.card, style]}
        onPress={onPress}
        activeOpacity={0.92}
        testID={testID}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.card, style]} testID={testID}>
      {children}
    </View>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.cardBackground,
    borderRadius: BorderRadius.xl,                 // 20
    padding: Spacing.base,                         // 16
    shadowColor: Colors.gray900,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
});
