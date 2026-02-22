import React from 'react';
import { Text, StyleSheet, TextStyle } from 'react-native';
import { Colors, Typography as T } from '../../constants/colors';

// ─── SHARED PROPS ────────────────────────────────────────────────────────────
interface TypographyProps {
  children: React.ReactNode;
  style?: TextStyle | TextStyle[];
  numberOfLines?: number;
  testID?: string;
}

// ─── HEADING ─────────────────────────────────────────────────────────────────
// Screen titles, card headlines, primary focal points.
// 24px bold with -0.3 letter-spacing — the tight tracking is the signature
// of polished product type at this size.
export function Heading({ children, style, numberOfLines, testID }: TypographyProps) {
  return (
    <Text style={[styles.heading, style]} numberOfLines={numberOfLines} testID={testID}>
      {children}
    </Text>
  );
}

// ─── SUBHEADING ──────────────────────────────────────────────────────────────
// Section labels, card sub-titles, category headers.
// 16px semibold, gray600 — clearly secondary to a Heading without disappearing.
export function Subheading({ children, style, numberOfLines, testID }: TypographyProps) {
  return (
    <Text style={[styles.subheading, style]} numberOfLines={numberOfLines} testID={testID}>
      {children}
    </Text>
  );
}

// ─── MONOSPACE DATA ──────────────────────────────────────────────────────────
// Dollar amounts, percentages, numeric KPIs.
// Courier New so every digit is the same width — numbers line up vertically
// when stacked in the budget gauge and daily-stats row.
export function MonospaceData({ children, style, numberOfLines, testID }: TypographyProps) {
  return (
    <Text style={[styles.monospaceData, style]} numberOfLines={numberOfLines} testID={testID}>
      {children}
    </Text>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  heading: {
    fontSize: T.sizes.xxl,                         // 24
    fontWeight: T.weights.bold,                    // '700'
    color: Colors.gray900,                         // #111827
    letterSpacing: -0.3,
    lineHeight: T.sizes.xxl * 1.2,                 // 28.8
  },

  subheading: {
    fontSize: T.sizes.md,                          // 16
    fontWeight: T.weights.semibold,                // '600'
    color: Colors.gray600,                         // #4B5563
    letterSpacing: 0,
    lineHeight: T.sizes.md * 1.4,                  // 22.4
  },

  monospaceData: {
    fontFamily: 'Courier New',                     // cross-platform monospace
    fontSize: T.sizes.lg,                          // 18
    fontWeight: T.weights.bold,                    // '700'
    color: Colors.gray900,                         // #111827
    letterSpacing: -0.2,                           // monospace can feel wide; rein in slightly
    lineHeight: T.sizes.lg * 1.3,                  // 23.4
  },
});
