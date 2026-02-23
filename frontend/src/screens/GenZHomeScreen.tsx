import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, Dimensions, Image, TouchableOpacity,
  ScrollView, StatusBar, Linking, Platform, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import apiClient from '../services/apiClient';

const { width: W, height: H } = Dimensions.get('window');

const C = {
  bg: '#FAFAFA', card: '#FFFFFF', text: '#1A1A1A', sub: '#717171',
  muted: '#A0A0A0', accent: '#1A1A1A', softBg: '#F3F3F3',
  green: '#06C167', greenBg: '#E8F8EE', border: '#EBEBEB',
  morning: '#F59E0B', noon: '#06C167', evening: '#8B5CF6',
};

const MEAL_ICONS: Record<string, { emoji: string; color: string; label: string }> = {
  breakfast: { emoji: '☀️', color: C.morning, label: 'Breakfast' },
  lunch:     { emoji: '☀️', color: C.noon,    label: 'Lunch' },
  dinner:    { emoji: '🌙', color: C.evening,  label: 'Dinner' },
};

interface Meal {
  id: string;
  meal: string;
  dish: string;
  cuisine: string;
  imageUrl: string;
  calories: number;
  protein: number;
  cost: number;
  prepTime: number;
  whyPerfect: string;
}

const FALLBACK_IMGS = [
  'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=600&h=400&fit=crop',
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&h=400&fit=crop',
  'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=600&h=400&fit=crop',
];

export default function GenZHomeScreen() {
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const tabH = 56 + Math.max(insets.bottom, 12);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const r = await apiClient.get('/life-guardian/personalized-decision');
      const dishes = r.data.dishes || [r.data.decision];
      setMeals(dishes.map((d: any, i: number) => ({
        id: d.id || String(i + 1),
        meal: d.meal || ['breakfast', 'lunch', 'dinner'][i] || 'meal',
        dish: d.dish || 'Delicious Meal',
        cuisine: d.cuisine || 'American',
        imageUrl: d.imageUrl || FALLBACK_IMGS[i % 3],
        calories: d.calories || 400,
        protein: d.protein || 30,
        cost: d.cost || 12,
        prepTime: d.prepTime || 20,
        whyPerfect: d.whyPerfect || 'Great choice for you!',
      })));
    } catch {
      setMeals([{
        id: '1', meal: 'lunch', dish: 'Grilled Chicken Bowl', cuisine: 'American',
        imageUrl: FALLBACK_IMGS[1], calories: 380, protein: 38, cost: 12,
        prepTime: 15, whyPerfect: 'Fits your goals perfectly.',
      }]);
    } finally { setLoading(false); }
  };

  const quickLog = async (type: string, name: string, cal: number, protein: number, cost: number, skipped = false) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      await apiClient.post('/meal-log', {
        meal_type: type, log_method: 'quick', dish_name: name,
        calories: cal, protein, cost, skipped,
      });
    } catch (err) { console.log('Quick log error:', err); }
  };

  const cook = (m: Meal) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    nav.navigate('VoiceCookingGuide' as never, { dish: m } as never);
  };

  const order = (m: Meal) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const q = encodeURIComponent(m.dish);
    Linking.canOpenURL(`ubereats://search?q=${q}`).then(ok =>
      Linking.openURL(ok ? `ubereats://search?q=${q}` : `https://www.ubereats.com/search?q=${q}`)
    );
  };

  if (loading) return (
    <View style={s.loader}>
      <StatusBar barStyle="dark-content" />
      <ActivityIndicator size="large" color={C.text} />
      <Text style={s.loaderTxt}>Planning your day...</Text>
    </View>
  );

  // Calculate daily totals
  const totals = meals.reduce((acc, m) => ({
    cal: acc.cal + m.calories, protein: acc.protein + m.protein, cost: acc.cost + m.cost,
  }), { cal: 0, protein: 0, cost: 0 });

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: tabH + 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={[s.header, { paddingTop: insets.top + 12 }]}>
          <View>
            <Text style={s.greet}>Good {timeOfDay()}</Text>
            <Text style={s.title}>Today's Plan</Text>
          </View>
          <TouchableOpacity style={s.avatar} onPress={() => nav.navigate('Profile' as never)}>
            <Text style={s.avatarLetter}>T</Text>
          </TouchableOpacity>
        </View>

        {/* Daily Summary */}
        <View style={s.summaryRow}>
          <SummaryPill label="Calories" value={`${totals.cal}`} />
          <SummaryPill label="Protein" value={`${totals.protein}g`} />
          <SummaryPill label="Total Cost" value={`$${totals.cost}`} />
        </View>

        {/* Meal Cards */}
        {meals.map((m, i) => {
          const meta = MEAL_ICONS[m.meal] || MEAL_ICONS.lunch;
          return (
            <View key={m.id} style={s.mealSection}>
              {/* Meal type header */}
              <View style={s.mealHeader}>
                <View style={[s.mealDot, { backgroundColor: meta.color }]} />
                <Text style={s.mealType}>{meta.label}</Text>
                {i < meals.length - 1 && <View style={[s.mealLine, { backgroundColor: meta.color }]} />}
              </View>

              {/* Meal card */}
              <TouchableOpacity activeOpacity={0.95} style={s.mealCard} onPress={() => cook(m)}>
                <Image source={{ uri: m.imageUrl }} style={s.mealImg} />
                <LinearGradient colors={['transparent', 'rgba(0,0,0,0.6)']} style={s.mealGrad} />
                <View style={[s.mealTag, { backgroundColor: meta.color }]}>
                  <Text style={s.mealTagTxt}>{meta.emoji} {meta.label}</Text>
                </View>
                <View style={s.mealContent}>
                  <Text style={s.mealDish}>{m.dish}</Text>
                  <Text style={s.mealCuisine}>{m.cuisine}</Text>
                  <View style={s.pills}>
                    <Pill t={`${m.calories} cal`} />
                    <Pill t={`${m.protein}g protein`} />
                    <Pill t={`${m.prepTime} min`} />
                    <Pill t={`$${m.cost}`} />
                  </View>
                </View>
              </TouchableOpacity>

              {/* Why + actions */}
              <Text style={s.why}>{m.whyPerfect}</Text>
              <View style={s.actions}>
                <TouchableOpacity style={s.cookBtn} onPress={() => cook(m)} activeOpacity={0.85}>
                  <Text style={s.cookTxt}>Start Cooking →</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.orderBtn} onPress={() => order(m)} activeOpacity={0.85}>
                  <Text style={s.orderTxt}>Order</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        {/* Quick Log */}
        <View style={s.qSection}>
          <Text style={s.section}>Quick Log</Text>
          <View style={s.qlRow}>
            <QL icon="☕" label="Coffee" color="#8B4513" onPress={() => quickLog('snack', 'Coffee', 5, 0, 3)} />
            <QL icon="🍳" label="Ate In" color={C.green} onPress={() => quickLog('lunch', 'Home cooked meal', 450, 30, 8)} />
            <QL icon="🍔" label="Ate Out" color={C.morning} onPress={() => quickLog('lunch', 'Ate out', 650, 25, 15)} />
            <QL icon="⊘" label="Skipped" color="#EF4444" onPress={() => quickLog('lunch', 'Skipped', 0, 0, 0, true)} />
          </View>
        </View>

        {/* Quick Actions */}
        <View style={s.qSection}>
          <Text style={s.section}>Quick Actions</Text>
          <View style={s.qRow}>
            <QA icon="📊" label="Progress" onPress={() => nav.navigate('ProgressDashboard' as never)} />
            <QA icon="🥘" label="Pantry Chef" onPress={() => nav.navigate('PantryChef' as never)} />
            <QA icon="🛒" label="Grocery" onPress={() => nav.navigate('SmartGrocery' as never)} />
            <QA icon="📷" label="Snap Log" onPress={() => nav.navigate('FoodCamera' as never)} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

// ─── SUBCOMPONENTS ───────────────────────────────────────────────────────────

const Pill = ({ t }: { t: string }) => (
  <View style={s.pill}><Text style={s.pillTxt}>{t}</Text></View>
);

const SummaryPill = ({ label, value }: { label: string; value: string }) => (
  <View style={s.sumCard}>
    <Text style={s.sumLabel}>{label}</Text>
    <Text style={s.sumVal}>{value}</Text>
  </View>
);

const QA = ({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) => (
  <TouchableOpacity style={s.qa} onPress={onPress} activeOpacity={0.7}>
    <View style={s.qaIcon}><Text style={{ fontSize: 18 }}>{icon}</Text></View>
    <Text style={s.qaLabel}>{label}</Text>
  </TouchableOpacity>
);

const QL = ({ icon, label, color, onPress }: { icon: string; label: string; color: string; onPress: () => void }) => (
  <TouchableOpacity style={s.ql} onPress={onPress} activeOpacity={0.7}>
    <View style={[s.qlIcon, { backgroundColor: color + '18' }]}><Text style={{ fontSize: 20 }}>{icon}</Text></View>
    <Text style={s.qlLabel}>{label}</Text>
  </TouchableOpacity>
);

const timeOfDay = () => { const h = new Date().getHours(); return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; };

// ─── STYLES ──────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  loader: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' },
  loaderTxt: { marginTop: 14, fontSize: 14, color: C.sub, fontWeight: '500' },

  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingBottom: 12,
  },
  greet: { fontSize: 13, color: C.sub, fontWeight: '500', letterSpacing: 0.3, marginBottom: 1 },
  title: { fontSize: 24, fontWeight: '700', color: C.text, letterSpacing: -0.4 },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  avatarLetter: { fontSize: 15, fontWeight: '700', color: '#fff' },

  // Summary
  summaryRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 10, marginBottom: 24 },
  sumCard: { flex: 1, backgroundColor: C.card, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: C.border, alignItems: 'center' },
  sumLabel: { fontSize: 10, fontWeight: '600', color: C.muted, letterSpacing: 0.4, textTransform: 'uppercase', marginBottom: 3 },
  sumVal: { fontSize: 18, fontWeight: '800', color: C.text },

  // Meal section
  mealSection: { paddingHorizontal: 20, marginBottom: 24 },
  mealHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  mealDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  mealType: { fontSize: 13, fontWeight: '700', color: C.text, letterSpacing: 0.3, textTransform: 'uppercase' },
  mealLine: { flex: 1, height: 1, marginLeft: 10, opacity: 0.2 },

  mealCard: { borderRadius: 14, overflow: 'hidden', height: H * 0.24, backgroundColor: C.softBg },
  mealImg: { width: '100%', height: '100%', position: 'absolute' },
  mealGrad: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' },
  mealTag: { position: 'absolute', top: 12, left: 12, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 5 },
  mealTagTxt: { fontSize: 10, fontWeight: '700', color: '#fff', letterSpacing: 0.3 },
  mealContent: { position: 'absolute', bottom: 12, left: 12, right: 12 },
  mealDish: { fontSize: 20, fontWeight: '800', color: '#fff', letterSpacing: -0.2, marginBottom: 1 },
  mealCuisine: { fontSize: 12, color: 'rgba(255,255,255,0.75)', fontWeight: '500', marginBottom: 6 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  pill: { backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 5 },
  pillTxt: { fontSize: 10, fontWeight: '600', color: '#fff', letterSpacing: 0.2 },

  why: { fontSize: 13, color: C.sub, fontWeight: '500', lineHeight: 18, marginTop: 10, marginBottom: 10 },

  actions: { flexDirection: 'row', gap: 10 },
  cookBtn: { flex: 1, backgroundColor: C.accent, borderRadius: 10, paddingVertical: 13, alignItems: 'center', justifyContent: 'center' },
  cookTxt: { fontSize: 14, fontWeight: '700', color: '#fff', letterSpacing: 0.1 },
  orderBtn: { width: 72, backgroundColor: C.card, borderRadius: 10, paddingVertical: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: C.border },
  orderTxt: { fontSize: 14, fontWeight: '700', color: C.text },

  // Section
  section: { fontSize: 17, fontWeight: '700', color: C.text, letterSpacing: -0.2, marginBottom: 12 },

  // Quick Actions
  qSection: { marginTop: 4, paddingHorizontal: 20, marginBottom: 20 },
  qRow: { flexDirection: 'row', gap: 9 },
  qa: { flex: 1, alignItems: 'center', backgroundColor: C.card, borderRadius: 11, paddingVertical: 14, borderWidth: 1, borderColor: C.border },
  qaIcon: { width: 36, height: 36, borderRadius: 9, backgroundColor: C.softBg, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  qaLabel: { fontSize: 10, fontWeight: '600', color: C.sub, letterSpacing: 0.2 },

  // Quick Log
  qlRow: { flexDirection: 'row', gap: 9, marginBottom: 16 },
  ql: { flex: 1, alignItems: 'center', backgroundColor: C.card, borderRadius: 11, paddingVertical: 12, borderWidth: 1, borderColor: C.border },
  qlIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  qlLabel: { fontSize: 10, fontWeight: '600', color: C.sub, letterSpacing: 0.2 },
});
