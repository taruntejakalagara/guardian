import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Dimensions, Image, TouchableOpacity, Animated, ScrollView, StatusBar, Linking } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useNavigation } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import apiClient from '../services/apiClient';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface DishCard {
  id: string;
  dish: string;
  cuisine: string;
  imageUrl: string;
  calories: number;
  protein: number;
  cost: number;
  prepTime: number;
  whyPerfect: string;
  vibe: string;
}

const FOOD_IMAGES = [
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&h=1200&fit=crop',
  'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&h=1200&fit=crop',
  'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=800&h=1200&fit=crop',
];

export default function GenZHomeScreen() {
  const navigation = useNavigation();
  const scrollX = useRef(new Animated.Value(0)).current;
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dishes, setDishes] = useState<DishCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDishes();
  }, []);

  const loadDishes = async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.get('/life-guardian/personalized-decision');
      const decision = response.data.decision;

      const dishesData: DishCard[] = [
        {
          id: '1',
          dish: decision?.dish || 'Delicious Meal',
          cuisine: decision?.cuisine || 'American',
          imageUrl: decision?.imageUrl || FOOD_IMAGES[0],
          calories: decision?.calories || 400,
          protein: decision?.protein || 30,
          cost: decision?.cost || 12,
          prepTime: decision?.prepTime || 25,
          whyPerfect: decision?.whyPerfect || 'Perfect for you today!',
          vibe: getVibe(decision?.calories || 400, decision?.cost || 12),
        },
        {
          id: '2',
          dish: 'Grilled Salmon Bowl',
          cuisine: 'Asian Fusion',
          imageUrl: FOOD_IMAGES[1],
          calories: 420,
          protein: 38,
          cost: 14,
          prepTime: 20,
          whyPerfect: 'High protein, omega-3s!',
          vibe: '💪 Protein Power',
        },
        {
          id: '3',
          dish: 'Veggie Buddha Bowl',
          cuisine: 'Mediterranean',
          imageUrl: FOOD_IMAGES[2],
          calories: 350,
          protein: 15,
          cost: 9,
          prepTime: 15,
          whyPerfect: 'Light and nutritious!',
          vibe: '💸 Budget & Light',
        },
      ];

      setDishes(dishesData);
    } catch (error) {
      console.error('Load dishes error:', error);
      setDishes([
        {
          id: '1',
          dish: 'Chicken Power Bowl',
          cuisine: 'American',
          imageUrl: FOOD_IMAGES[0],
          calories: 420,
          protein: 42,
          cost: 12,
          prepTime: 25,
          whyPerfect: 'High protein to fuel your day!',
          vibe: '💪 Protein Power',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const getVibe = (calories: number, cost: number): string => {
    if (calories < 400 && cost < 10) return '💸 Budget & Light';
    if (calories > 600) return '💪 Protein Power';
    if (cost > 15) return '✨ Treat Yourself';
    return '⚡ Perfect Balance';
  };

  const handleCookDish = (dish: DishCard) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate('VoiceCookingGuide' as never, { dish } as never);
  };

  const handleOrderDish = (dish: DishCard) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const dishQuery = encodeURIComponent(dish.dish);
    const uberEatsUrl = `ubereats://search?q=${dishQuery}`;
    const uberEatsWebUrl = `https://www.ubereats.com/search?q=${dishQuery}`;
    
    Linking.canOpenURL(uberEatsUrl).then(supported => {
      if (supported) {
        Linking.openURL(uberEatsUrl);
      } else {
        Linking.openURL(uberEatsWebUrl);
      }
    });
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient colors={['#667eea', '#764ba2', '#f093fb']} style={StyleSheet.absoluteFill} />
        <Text style={styles.loadingEmoji}>🔥</Text>
        <Text style={styles.loadingText}>Loading your vibe...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {dishes.map((dish, index) => (
          <DishStoryCard 
            key={dish.id} 
            dish={dish} 
            isActive={index === currentIndex}
            onCook={() => handleCookDish(dish)}
            onOrder={() => handleOrderDish(dish)}
          />
        ))}
      </ScrollView>

      <View style={styles.storyIndicators}>
        {dishes.map((_, index) => (
          <View key={index} style={[styles.indicator, index === currentIndex && styles.indicatorActive]} />
        ))}
      </View>

      <BlurView intensity={80} tint="dark" style={styles.bottomNav} pointerEvents="box-none">
        <TouchableOpacity style={styles.navButton}>
          <Text style={styles.navIcon}>🏠</Text>
          <Text style={styles.navLabel}>Feed</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.navButton} onPress={() => navigation.navigate('WeeklyMealPlan' as never)}>
          <Text style={styles.navIcon}>📅</Text>
          <Text style={styles.navLabel}>Plan</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.navButton, styles.centerButton]} onPress={loadDishes}>
          <LinearGradient colors={['#FF6B9D', '#C364FF']} style={styles.centerGradient}>
            <Text style={styles.centerIcon}>✨</Text>
          </LinearGradient>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.navButton}>
          <Text style={styles.navIcon}>🥫</Text>
          <Text style={styles.navLabel}>Pantry</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.navButton}>
          <Text style={styles.navIcon}>👤</Text>
          <Text style={styles.navLabel}>You</Text>
        </TouchableOpacity>
      </BlurView>
    </View>
  );
}

function DishStoryCard({ dish, isActive, onCook, onOrder }: { 
  dish: DishCard; 
  isActive: boolean;
  onCook: () => void;
  onOrder: () => void;
}) {
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (isActive) {
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 50 }).start();
    } else {
      scaleAnim.setValue(0.95);
    }
  }, [isActive]);

  return (
    <Animated.View style={[styles.storyCard, { transform: [{ scale: scaleAnim }] }]}>
      {!imageError ? (
        <Image 
          source={{ uri: dish.imageUrl }} 
          style={styles.dishImage}
          resizeMode="cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <LinearGradient colors={['#667eea', '#764ba2', '#f093fb']} style={styles.dishImage} />
      )}
      
      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.9)']} style={styles.gradient} />

      <View style={styles.topSection}>
        <BlurView intensity={30} tint="dark" style={styles.vibeBadge}>
          <Text style={styles.vibeText}>{dish.vibe}</Text>
        </BlurView>
      </View>

      <View style={styles.bottomSection}>
        <View style={styles.dishInfo}>
          <Text style={styles.dishName}>{dish.dish}</Text>
          <Text style={styles.cuisine}>{dish.cuisine} Cuisine</Text>
          <Text style={styles.reason}>{dish.whyPerfect}</Text>
          
          <View style={styles.stats}>
            <View style={styles.statItem}>
              <Text style={styles.statIcon}>🔥</Text>
              <Text style={styles.statValue}>{dish.calories}</Text>
              <Text style={styles.statLabel}>cal</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statIcon}>💪</Text>
              <Text style={styles.statValue}>{dish.protein}g</Text>
              <Text style={styles.statLabel}>protein</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statIcon}>⏱️</Text>
              <Text style={styles.statValue}>{dish.prepTime}</Text>
              <Text style={styles.statLabel}>min</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statIcon}>💰</Text>
              <Text style={styles.statValue}>${dish.cost}</Text>
              <Text style={styles.statLabel}>cost</Text>
            </View>
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionButton} onPress={onCook}>
            <LinearGradient colors={['#667eea', '#764ba2']} style={styles.actionGradient}>
              <Text style={styles.actionIcon}>👨‍🍳</Text>
              <Text style={styles.actionLabel}>Cook</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={onOrder}>
            <LinearGradient colors={['#f093fb', '#f5576c']} style={styles.actionGradient}>
              <Text style={styles.actionIcon}>🛵</Text>
              <Text style={styles.actionLabel}>Order</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingEmoji: { fontSize: 80, marginBottom: 20 },
  loadingText: { fontSize: 18, color: '#fff', fontWeight: '600' },
  storyCard: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT },
  dishImage: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT, position: 'absolute' },
  gradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  topSection: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 60, paddingHorizontal: 20 },
  vibeBadge: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, overflow: 'hidden' },
  vibeText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  bottomSection: { position: 'absolute', bottom: '15%', left: 0, right: 0, paddingHorizontal: 20 },
  dishInfo: { marginBottom: 20 },
  dishName: { fontSize: 32, fontWeight: '900', color: '#fff', marginBottom: 4, textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 },
  cuisine: { fontSize: 16, color: '#fff', opacity: 0.8, marginBottom: 12 },
  reason: { fontSize: 15, color: '#fff', lineHeight: 22, marginBottom: 16, opacity: 0.9 },
  stats: { flexDirection: 'row', gap: 12 },
  statItem: { flex: 1, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 12, padding: 10, alignItems: 'center' },
  statIcon: { fontSize: 20, marginBottom: 4 },
  statValue: { fontSize: 16, fontWeight: '800', color: '#fff' },
  statLabel: { fontSize: 10, color: '#fff', opacity: 0.7, textTransform: 'uppercase' },
  actions: { flexDirection: 'row', gap: 12 },
  actionButton: { flex: 1 },
  actionGradient: { paddingVertical: 16, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  actionIcon: { fontSize: 24 },
  actionLabel: { fontSize: 18, fontWeight: '800', color: '#fff' },
  storyIndicators: { position: 'absolute', top: 50, left: 20, right: 20, flexDirection: 'row', gap: 4 },
  indicator: { flex: 1, height: 3, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2 },
  indicatorActive: { backgroundColor: '#fff' },
  bottomNav: {
    zIndex: 1000, position: 'absolute', bottom: SCREEN_HEIGHT * 0.15, left: 0, right: 0, flexDirection: 'row', paddingBottom: 34, paddingTop: 12, paddingHorizontal: 12, overflow: 'hidden' },
  navButton: { flex: 1, alignItems: 'center' },
  navIcon: { fontSize: 24, marginBottom: 4 },
  navLabel: { fontSize: 10, color: '#fff', opacity: 0.7, fontWeight: '600' },
  centerButton: { marginTop: -30 },
  centerGradient: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  centerIcon: { fontSize: 28 },
});
