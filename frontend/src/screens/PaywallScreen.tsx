import React, { useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  ScrollView, Dimensions, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { simulatePurchase, startTrial } from '../store/slices/subscriptionSlice';
import { RootState, AppDispatch } from '../store/store';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const FEATURES = [
  { name: 'AI Chat Messages', basic: '50/day', pro: 'Unlimited', icon: '💬' },
  { name: 'Meal Suggestions', basic: '3/day', pro: 'Unlimited', icon: '🍽️' },
  { name: 'Recipe Morphing', basic: '5/month', pro: 'Unlimited', icon: '🔄' },
  { name: 'YouTube Import', basic: '3/month', pro: 'Unlimited', icon: '📺' },
  { name: 'Photo Recognition', basic: '10/month', pro: 'Unlimited', icon: '📸' },
  { name: 'Voice Cooking', basic: '—', pro: '✓', icon: '🎙️' },
  { name: 'Workout Plans', basic: 'Templates', pro: 'Custom + AI', icon: '💪' },
  { name: 'Wearable Sync', basic: 'Manual', pro: 'Auto-sync', icon: '⌚' },
  { name: 'Budget AI', basic: 'Track', pro: 'AI Rebalance', icon: '💰' },
  { name: 'Achievements', basic: 'Standard', pro: 'Exclusive', icon: '🏆' },
];

export default function PaywallScreen() {
  const navigation = useNavigation<any>();
  const dispatch = useDispatch<AppDispatch>();
  const { isLoading } = useSelector((state: RootState) => state.subscription);

  const [selectedPlan, setSelectedPlan] = useState<'basic' | 'pro'>('pro');
  const [purchasing, setPurchasing] = useState(false);

  const handleSelectPlan = (plan: 'basic' | 'pro') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPlan(plan);
  };

  const handlePurchase = async () => {
    setPurchasing(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      // In production, this triggers RevenueCat native purchase flow
      // For now, use simulate endpoint
      await dispatch(simulatePurchase(selectedPlan)).unwrap();
      navigation.replace('Main');
    } catch (error) {
      console.error('Purchase failed:', error);
    } finally {
      setPurchasing(false);
    }
  };

  const handleStartTrial = async () => {
    setPurchasing(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      await dispatch(startTrial()).unwrap();
      navigation.replace('Main');
    } catch (error) {
      console.error('Trial start failed:', error);
    } finally {
      setPurchasing(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.emoji}>🛡️</Text>
          <Text style={styles.title}>Choose Your Plan</Text>
          <Text style={styles.subtitle}>Start with a 7-day free Pro trial</Text>
        </View>

        {/* Plan Cards */}
        <View style={styles.planRow}>
          {/* Basic */}
          <TouchableOpacity
            style={[styles.planCard, selectedPlan === 'basic' && styles.planCardSelected]}
            onPress={() => handleSelectPlan('basic')}
            activeOpacity={0.8}
          >
            {selectedPlan === 'basic' && <View style={styles.selectedDot} />}
            <Text style={styles.planIcon}>🥗</Text>
            <Text style={styles.planName}>Basic</Text>
            <Text style={styles.planPrice}>$12.99</Text>
            <Text style={styles.planInterval}>/month</Text>
          </TouchableOpacity>

          {/* Pro */}
          <TouchableOpacity
            style={[styles.planCard, styles.planCardPro, selectedPlan === 'pro' && styles.planCardSelected]}
            onPress={() => handleSelectPlan('pro')}
            activeOpacity={0.8}
          >
            {selectedPlan === 'pro' && <View style={[styles.selectedDot, { backgroundColor: Colors.biometricMint }]} />}
            <View style={styles.popularBadge}>
              <Text style={styles.popularText}>BEST VALUE</Text>
            </View>
            <Text style={styles.planIcon}>👑</Text>
            <Text style={[styles.planName, { color: Colors.white }]}>Pro</Text>
            <Text style={[styles.planPrice, { color: Colors.biometricMint }]}>$19.99</Text>
            <Text style={[styles.planInterval, { color: Colors.gray400 }]}>/month</Text>
          </TouchableOpacity>
        </View>

        {/* Feature Comparison */}
        <View style={styles.featureSection}>
          <Text style={styles.featureTitle}>What's Included</Text>
          {FEATURES.map((feature, idx) => (
            <View key={idx} style={[styles.featureRow, idx % 2 === 0 && styles.featureRowAlt]}>
              <View style={styles.featureLeft}>
                <Text style={styles.featureIcon}>{feature.icon}</Text>
                <Text style={styles.featureName}>{feature.name}</Text>
              </View>
              <View style={styles.featureRight}>
                <Text style={[styles.featureValue, selectedPlan === 'basic' && styles.featureValueHighlight]}>
                  {feature.basic}
                </Text>
                <Text style={[styles.featureValue, styles.featureValuePro, selectedPlan === 'pro' && styles.featureValueHighlight]}>
                  {feature.pro}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* CTA */}
        <TouchableOpacity
          style={styles.ctaButton}
          onPress={handleStartTrial}
          disabled={purchasing}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#10B981', '#059669']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ctaGradient}
          >
            {purchasing ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <>
                <Text style={styles.ctaText}>Start 7-Day Free Trial</Text>
                <Text style={styles.ctaSubtext}>Then {selectedPlan === 'pro' ? '$19.99' : '$12.99'}/month</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Skip / Restore */}
        <TouchableOpacity style={styles.restoreBtn} onPress={() => navigation.replace('Main')}>
          <Text style={styles.restoreText}>Restore Purchases</Text>
        </TouchableOpacity>

        <Text style={styles.legal}>
          Payment will be charged to your App Store account. Subscription auto-renews unless cancelled at least 24 hours before the end of the current period. Cancel anytime in Settings.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 40 },

  header: { alignItems: 'center', marginBottom: 24 },
  emoji: { fontSize: 48, marginBottom: 8 },
  title: { fontSize: 28, fontWeight: '700', color: Colors.gray900 },
  subtitle: { fontSize: 15, color: Colors.gray500, marginTop: 4 },

  planRow: { flexDirection: 'row', gap: 12, marginBottom: 28 },
  planCard: {
    flex: 1, backgroundColor: Colors.white, borderRadius: BorderRadius.xl,
    padding: 20, alignItems: 'center', borderWidth: 2, borderColor: Colors.gray200,
  },
  planCardPro: { backgroundColor: Colors.deepObsidian, borderColor: Colors.deepObsidian },
  planCardSelected: { borderColor: Colors.biometricMint, borderWidth: 2 },
  selectedDot: {
    position: 'absolute', top: 12, right: 12, width: 16, height: 16,
    borderRadius: 8, backgroundColor: Colors.neonGreen,
  },
  popularBadge: {
    position: 'absolute', top: -10, backgroundColor: Colors.alertAmber,
    paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10,
  },
  popularText: { fontSize: 10, fontWeight: '800', color: Colors.gray900 },
  planIcon: { fontSize: 32, marginBottom: 8, marginTop: 8 },
  planName: { fontSize: 18, fontWeight: '700', color: Colors.gray900 },
  planPrice: { fontSize: 32, fontWeight: '800', color: Colors.neonGreen, marginTop: 4 },
  planInterval: { fontSize: 13, color: Colors.gray500 },

  featureSection: {
    backgroundColor: Colors.white, borderRadius: BorderRadius.xl,
    padding: 16, marginBottom: 24,
  },
  featureTitle: { fontSize: 16, fontWeight: '700', color: Colors.gray900, marginBottom: 12 },
  featureRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 10, paddingHorizontal: 4,
  },
  featureRowAlt: { backgroundColor: Colors.gray50, borderRadius: 8 },
  featureLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  featureIcon: { fontSize: 16, marginRight: 8, width: 24 },
  featureName: { fontSize: 13, color: Colors.gray700, fontWeight: '500' },
  featureRight: { flexDirection: 'row', gap: 16 },
  featureValue: { fontSize: 12, color: Colors.gray400, width: 70, textAlign: 'center' },
  featureValuePro: { fontWeight: '600' },
  featureValueHighlight: { color: Colors.neonGreen, fontWeight: '700' },

  ctaButton: { marginBottom: 12, borderRadius: BorderRadius.xl, overflow: 'hidden' },
  ctaGradient: { paddingVertical: 18, alignItems: 'center' },
  ctaText: { color: Colors.white, fontSize: 18, fontWeight: '700' },
  ctaSubtext: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 2 },

  restoreBtn: { alignItems: 'center', paddingVertical: 12 },
  restoreText: { color: Colors.gray500, fontSize: 13, fontWeight: '500' },

  legal: { color: Colors.gray400, fontSize: 10, textAlign: 'center', lineHeight: 14, marginTop: 8 },
});
