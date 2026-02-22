import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Spacing, BorderRadius, Typography } from '../../constants/colors';
import Badge from '../ui/Badge';

// ─── TYPES ───────────────────────────────────────────────────────────────────
interface Recipe {
  id: string;
  name: string;
  cuisine: string;
  tier: 'basic' | 'standard' | 'premium';
  costPerServing: number;
  assemblyTimeMinutes: number;
  ingredients?: { name: string; isOptional?: boolean; inPantry?: boolean }[];
}

interface MealCardProps {
  recipe: Recipe;
  onTap: () => void;
}

// ─── MEAL CARD ───────────────────────────────────────────────────────────────
export default function MealCard({ recipe, onTap }: MealCardProps) {
  // Pantry availability — only shown when ingredient data is present
  const required      = recipe.ingredients?.filter(i => !i.isOptional) ?? [];
  const inPantryCount = required.filter(i => i.inPantry).length;
  const pantryPercent = required.length > 0
    ? Math.round((inPantryCount / required.length) * 100)
    : 0;

  return (
    <TouchableOpacity style={styles.card} onPress={onTap} activeOpacity={0.88}>
      {/* ── Cuisine image placeholder ── */}
      <View style={[styles.imageBg, { backgroundColor: getCuisineColor(recipe.cuisine) }]}>
        <Text style={styles.cuisineEmoji}>{getCuisineEmoji(recipe.cuisine)}</Text>

        {/* ── Tier Badge ── */}
        {/* OLD: <View style={[styles.tierBadge, { backgroundColor: tier.bg }]}>
                  <Text style={[styles.tierBadgeText, { color: tier.text }]}>{tier.label}</Text>
                </View> */}
        {/* NEW: Badge primitive handles colour resolution internally */}
        <Badge
          variant="tier"
          tier={recipe.tier}
          style={styles.tierBadgePosition}
        >
          {recipe.tier.charAt(0).toUpperCase() + recipe.tier.slice(1)}
        </Badge>
      </View>

      {/* ── Content ── */}
      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={2}>{recipe.name}</Text>

        {/* Quick info row */}
        <View style={styles.infoRow}>
          <Text style={styles.infoItem}>⏱ {recipe.assemblyTimeMinutes} min</Text>
          <Text style={styles.infoSep}>•</Text>
          <Text style={styles.infoItem}>${recipe.costPerServing.toFixed(2)}</Text>
        </View>

        {/* Pantry progress bar — only when ingredient data is present */}
        {required.length > 0 && (
          <View style={styles.pantryRow}>
            <View style={styles.pantryBarBg}>
              <View style={[styles.pantryBarFill, { width: `${pantryPercent}%` }]} />
            </View>
            <Text style={styles.pantryText}>{inPantryCount}/{required.length} in pantry</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

// ─── CUISINE HELPERS ─────────────────────────────────────────────────────────
function getCuisineEmoji(cuisine: string): string {
  const map: Record<string, string> = {
    mediterranean: '🫒', indian: '🍛', thai: '🌶️', mexican: '🌮',
    japanese: '🍱', italian: '🍝', american: '🍔', chinese: '🥡',
    korean: '🥘', african: '🥣', nigerian: '🥣', 'middle-eastern': '🧆',
  };
  return map[cuisine?.toLowerCase()] ?? '🍽️';
}

function getCuisineColor(cuisine: string): string {
  const map: Record<string, string> = {
    mediterranean: '#FEF3C7', indian: '#FDE68A', thai: '#FEE2E2',
    mexican: '#DCFCE7', japanese: '#EDE9FE', italian: '#FFF7ED',
    american: '#DBEAFE', chinese: '#FEF9C3', korean: '#F0FDF4',
    african: '#FFF1F2', nigerian: '#FFF1F2', 'middle-eastern': '#F0F9FF',
  };
  return map[cuisine?.toLowerCase()] ?? Colors.gray100;
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  card: {
    flex: 1,
    maxWidth: '48.5%',
    backgroundColor: Colors.cardBackground,
    borderRadius: BorderRadius.lg,                 // 14
    overflow: 'hidden',
    shadowColor: Colors.gray900,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },

  // Cuisine image area
  imageBg: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cuisineEmoji: {
    fontSize: 40,
  },

  // Badge is a <Text> with alignSelf:'flex-start' — just position it absolutely
  tierBadgePosition: {
    position: 'absolute',
    top: Spacing.sm,                               // 8
    right: Spacing.sm,                             // 8
  },

  // Content area
  content: {
    padding: Spacing.md,                           // 12
  },
  name: {
    fontSize: Typography.sizes.base,               // 14
    fontWeight: Typography.weights.semibold,       // '600'
    color: Colors.gray900,
    marginBottom: Spacing.xs,                      // 4
    lineHeight: Typography.sizes.base * 1.3,
  },

  // ⏱ 15 min • $7.20
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,                               // 4
    marginBottom: Spacing.sm,                      // 8
  },
  infoItem: {
    fontSize: Typography.sizes.sm,                 // 12
    color: Colors.gray500,
  },
  infoSep: {
    fontSize: Typography.sizes.xs,                 // 10
    color: Colors.gray300,
  },

  // Pantry bar
  pantryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  pantryBarBg: {
    flex: 1,
    height: 4,
    backgroundColor: Colors.gray200,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  pantryBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.full,
  },
  pantryText: {
    fontSize: Typography.sizes.xs,                 // 10
    color: Colors.gray400,
  },
});
