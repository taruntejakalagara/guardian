import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, StatusBar, Dimensions, RefreshControl,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import apiClient from '../services/apiClient';

const { width: W } = Dimensions.get('window');

const C = {
  bg: '#FAFAFA', card: '#FFFFFF', text: '#1A1A1A', sub: '#717171',
  muted: '#A0A0A0', green: '#06C167', greenBg: '#E8F8EE',
  amber: '#F59E0B', amberBg: '#FEF3C7', red: '#EF4444', redBg: '#FEE2E2',
  purple: '#8B5CF6', purpleBg: '#F3E8FF', blue: '#3B82F6', blueBg: '#DBEAFE',
  border: '#EBEBEB', softBg: '#F3F3F3',
};

const Ring = ({ pct, color, size = 80, stroke = 6, label, value }: {
  pct: number; color: string; size?: number; stroke?: number; label: string; value: string;
}) => {
  const r = (size - stroke) / 2;
  const circum = 2 * Math.PI * r;
  const dashOffset = circum * (1 - Math.min(pct, 1));
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.softBg} strokeWidth={stroke} fill="none" />
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none"
            strokeDasharray={`${circum}`} strokeDashoffset={dashOffset}
            strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        </Svg>
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: C.text }}>{value}</Text>
        </View>
      </View>
      <Text style={{ fontSize: 11, fontWeight: '600', color: C.sub, marginTop: 6, letterSpacing: 0.2 }}>{label}</Text>
    </View>
  );
};

export default function ProgressDashboardScreen() {
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const r = await apiClient.get('/progress/weekly');
      setData(r.data);
    } catch (err) { console.error('Progress fetch error:', err); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, []));

  if (loading || !data) return (
    <View style={s.loader}>
      <StatusBar barStyle="dark-content" />
      <ActivityIndicator size="large" color={C.text} />
      <Text style={s.loaderSub}>Loading your progress...</Text>
    </View>
  );

  const { week, budget, hydration, streak, today } = data;
  const mealPct = week.meals_expected > 0 ? week.meals_logged / week.meals_expected : 0;
  const budgetPct = budget.monthly_limit > 0 ? budget.month_spent / budget.monthly_limit : 0;
  const hydrPct = hydration.goal_ml > 0 ? hydration.avg_ml / hydration.goal_ml : 0;

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchData(true)} tintColor={C.text} />}
      >
        {/* Header */}
        <View style={[s.header, { paddingTop: insets.top + 12 }]}>
          <TouchableOpacity onPress={() => nav.goBack()}>
            <Text style={s.backTxt}>← Back</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>Weekly Progress</Text>
          <View style={{ width: 50 }} />
        </View>

        {/* Streak Banner */}
        {streak.current > 0 && (
          <View style={s.streakBanner}>
            <Text style={s.streakFire}>🔥</Text>
            <View>
              <Text style={s.streakNum}>{streak.current} day streak</Text>
              <Text style={s.streakSub}>Keep it going — consistency wins!</Text>
            </View>
          </View>
        )}

        {/* Progress Rings */}
        <View style={s.ringRow}>
          <Ring pct={mealPct} color={C.green} label="Meals" value={`${week.meals_logged}/${week.meals_expected}`} />
          <Ring pct={1 - budgetPct} color={C.amber} label="Budget" value={`$${Math.round(budget.remaining)}`} />
          <Ring pct={hydrPct} color={C.blue} label="Water" value={`${Math.round(hydration.avg_ml)}ml`} />
        </View>

        {/* Week Stats */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>This Week</Text>
          <View style={s.statGrid}>
            <StatCard label="Avg Calories" value={`${week.avg_calories_per_day}`} sub="/ day" color={C.green} bg={C.greenBg} />
            <StatCard label="Avg Protein" value={`${week.avg_protein_per_day}g`} sub="/ day" color={C.purple} bg={C.purpleBg} />
            <StatCard label="Total Spent" value={`$${week.total_spent}`} sub={`of $${budget.monthly_limit}/mo`} color={C.amber} bg={C.amberBg} />
            <StatCard label="Meals Skipped" value={`${week.meals_skipped}`} sub={week.meals_skipped === 0 ? 'Perfect!' : 'Try to eat all 3'} color={week.meals_skipped === 0 ? C.green : C.red} bg={week.meals_skipped === 0 ? C.greenBg : C.redBg} />
          </View>
        </View>

        {/* Budget Insight */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Budget Health</Text>
          <View style={s.insightCard}>
            <View style={[s.budgetBar, { backgroundColor: C.softBg }]}>
              <View style={[s.budgetFill, {
                width: `${Math.min(budgetPct * 100, 100)}%`,
                backgroundColor: budgetPct > 0.9 ? C.red : budgetPct > 0.7 ? C.amber : C.green,
              }]} />
            </View>
            <View style={s.budgetMeta}>
              <Text style={s.budgetLabel}>
                ${Math.round(budget.month_spent)} of ${Math.round(budget.monthly_limit)} spent
              </Text>
              <Text style={[s.budgetStatus, {
                color: budget.on_track ? C.green : C.red,
              }]}>
                {budget.on_track ? '✓ On track' : '⚠ Over pace'}
              </Text>
            </View>
            <Text style={s.budgetHint}>
              Daily budget: ~${budget.daily_budget}/day
            </Text>
          </View>
        </View>

        {/* Today's Meals */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Today</Text>
          {today.meals.length === 0 ? (
            <Text style={s.emptyTxt}>No meals logged yet today</Text>
          ) : (
            today.meals.map((m: any, i: number) => (
              <View key={i} style={s.todayRow}>
                <View style={[s.todayDot, { backgroundColor: m.skipped ? C.red : C.green }]} />
                <View style={{ flex: 1 }}>
                  <Text style={s.todayMealType}>{m.meal_type}</Text>
                  <Text style={s.todayDish}>{m.skipped ? 'Skipped' : m.dish_name}</Text>
                </View>
                {m.calories && <Text style={s.todayCal}>{m.calories} cal</Text>}
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const StatCard = ({ label, value, sub, color, bg }: { label: string; value: string; sub: string; color: string; bg: string }) => (
  <View style={[s.statCard, { backgroundColor: bg }]}>
    <Text style={[s.statVal, { color }]}>{value}</Text>
    <Text style={s.statLabel}>{label}</Text>
    <Text style={s.statSub}>{sub}</Text>
  </View>
);

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  loader: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' },
  loaderSub: { marginTop: 12, fontSize: 13, color: C.sub },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16 },
  backTxt: { fontSize: 15, color: C.sub, fontWeight: '600' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: C.text },

  streakBanner: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, marginBottom: 20,
    backgroundColor: C.amberBg, borderRadius: 12, padding: 14, gap: 12,
  },
  streakFire: { fontSize: 28 },
  streakNum: { fontSize: 18, fontWeight: '800', color: C.text },
  streakSub: { fontSize: 12, color: C.sub, fontWeight: '500', marginTop: 1 },

  ringRow: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 30, marginBottom: 28 },

  section: { paddingHorizontal: 20, marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: C.text, letterSpacing: -0.2, marginBottom: 12 },

  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: { width: (W - 50) / 2, borderRadius: 12, padding: 14 },
  statVal: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  statLabel: { fontSize: 11, fontWeight: '600', color: C.sub, marginTop: 2, letterSpacing: 0.3, textTransform: 'uppercase' },
  statSub: { fontSize: 11, color: C.muted, fontWeight: '500', marginTop: 1 },

  insightCard: { backgroundColor: C.card, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: C.border },
  budgetBar: { height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 10 },
  budgetFill: { height: '100%', borderRadius: 4 },
  budgetMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  budgetLabel: { fontSize: 14, fontWeight: '600', color: C.text },
  budgetStatus: { fontSize: 13, fontWeight: '700' },
  budgetHint: { fontSize: 12, color: C.muted, marginTop: 6 },

  todayRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 10 },
  todayDot: { width: 8, height: 8, borderRadius: 4 },
  todayMealType: { fontSize: 11, fontWeight: '700', color: C.muted, textTransform: 'uppercase', letterSpacing: 0.3 },
  todayDish: { fontSize: 14, fontWeight: '600', color: C.text },
  todayCal: { fontSize: 13, color: C.sub, fontWeight: '600' },
  emptyTxt: { fontSize: 13, color: C.muted, fontStyle: 'italic' },
});
