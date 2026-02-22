import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useNavigation } from '@react-navigation/native';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import Badge from './ui/Badge';

interface Recipe {
  id: string;
  name: string;
  cuisine?: string;
  tier?: 'basic' | 'standard' | 'premium';
  costPerServing?: number;
  assemblyTimeMinutes?: number;
  ingredients?: { name: string; isOptional?: boolean; inPantry?: boolean }[];
}

interface MealCardProps {
  recipe: Recipe;
  onTap: () => void;
  showQuickOrder?: boolean;
}

export default function MealCard({ recipe, onTap, showQuickOrder = false }: MealCardProps) {
  const navigation = useNavigation();

  if (!recipe) return null;

  const handleQuickOrder = (e: any) => {
    e.stopPropagation();
    
    const ubereatsUrl = `https://www.ubereats.com/search?q=${encodeURIComponent(recipe.name || '')}`;
    Linking.openURL(ubereatsUrl).catch(err => console.error('Failed to open URL:', err));
  };

  const handleCookMode = (e: any) => {
    e.stopPropagation();
    
    navigation.navigate('AnimatedCookingGuide' as never, {
      recipeId: recipe.id,
      recipeName: recipe.name,
    } as never);
  };

  const tier = recipe.tier || 'basic';
  const cuisine = recipe.cuisine || 'General';
  const cost = recipe.costPerServing || 0;
  const time = recipe.assemblyTimeMinutes || 20;

  return (
    <TouchableOpacity 
      style={[styles.card, showQuickOrder && styles.cardWithActions]} 
      onPress={onTap}
      activeOpacity={0.92}
    >
      <View style={styles.cardInner}>
        <LinearGradient
          colors={['rgba(255, 255, 255, 0.3)', 'rgba(245, 240, 230, 0.95)']}
          style={styles.gradient}
        />
        
        <View style={styles.badgeContainer}>
          <BlurView intensity={10} tint="light" style={styles.badgeBlur}>
            <Badge variant="tier" tier={tier}>
              {tier.toUpperCase()}
            </Badge>
          </BlurView>
        </View>

        <View style={styles.content}>
          <Text style={styles.name} numberOfLines={2}>
            {recipe.name}
          </Text>
          
          <View style={styles.meta}>
            <Text style={styles.cuisine}>{cuisine}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.cost}>
                ${cost.toFixed(2)}
              </Text>
              <Text style={styles.dot}>•</Text>
              <Text style={styles.time}>
                {time}min
              </Text>
            </View>
          </View>

          {showQuickOrder && (
            <View style={styles.actionsRow}>
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={handleQuickOrder}
                activeOpacity={0.8}
              >
                <Text style={styles.actionIcon}>🚀</Text>
                <Text style={styles.actionText}>Order</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.actionButton}
                onPress={handleCookMode}
                activeOpacity={0.8}
              >
                <Text style={styles.actionIcon}>👨‍🍳</Text>
                <Text style={styles.actionText}>Cook</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48%',
    aspectRatio: 0.85,
    marginBottom: Spacing.base,
    borderRadius: BorderRadius.xxl,
    overflow: 'hidden',
  },
  cardWithActions: {
    aspectRatio: 0.75,
  },
  cardInner: {
    flex: 1,
    backgroundColor: 'rgba(255, 250, 245, 0.98)',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  badgeContainer: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
  },
  badgeBlur: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  content: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: Spacing.base,
  },
  name: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.black,
    marginBottom: Spacing.xs,
    letterSpacing: -0.3,
  },
  meta: {
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  cuisine: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
    textTransform: 'capitalize',
    letterSpacing: 0.5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  cost: {
    fontSize: Typography.sizes.sm,
    fontFamily: Typography.monoFamily,
    color: Colors.biometricMint,
    fontWeight: Typography.weights.bold,
  },
  dot: {
    color: Colors.gray400,
    fontSize: Typography.sizes.xs,
  },
  time: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
    fontFamily: Typography.monoFamily,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    gap: 4,
  },
  actionIcon: {
    fontSize: 14,
  },
  actionText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semibold,
    color: Colors.black,
  },
});
