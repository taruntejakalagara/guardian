import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import apiClient from '../services/apiClient';

const C = {
  bg: '#FAFAFA', card: '#FFFFFF', text: '#1A1A1A', sub: '#717171',
  muted: '#A0A0A0', green: '#06C167', greenBg: '#E8F8EE',
  amber: '#F59E0B', border: '#EBEBEB', softBg: '#F3F3F3',
};

const AISLE_ICONS: Record<string, string> = {
  produce: '🥬', dairy: '🥛', meat: '🥩', bakery: '🍞',
  pantry: '🥫', frozen: '🧊', beverages: '🥤', other: '📦',
};

export default function SmartGroceryListScreen() {
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const [grouped, setGrouped] = useState<Record<string, any[]>>({});
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [checked, setChecked] = useState<Set<string>>(new Set());

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const r = await apiClient.get('/grocery/smart');
      setGrouped(r.data.grouped || {});
      setSummary(r.data.summary || null);
    } catch (err) { console.error('Grocery list error:', err); }
    finally { setLoading(false); }
  };

  const toggle = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setChecked(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  if (loading) return (
    <View style={s.loader}>
      <StatusBar barStyle="dark-content" />
      <ActivityIndicator size="large" color={C.text} />
      <Text style={s.loaderSub}>Generating your list...</Text>
    </View>
  );

  const allItems = Object.values(grouped).flat();
  const checkedCount = checked.size;
  const totalEstimate = summary?.estimated_cost || 0;

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[s.header, { paddingTop: insets.top + 12 }]}>
          <TouchableOpacity onPress={() => nav.goBack()}>
            <Text style={s.backTxt}>← Back</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>Grocery List</Text>
          <TouchableOpacity onPress={load}>
            <Text style={s.refreshTxt}>↻</Text>
          </TouchableOpacity>
        </View>

        {/* Summary bar */}
        <View style={s.summaryBar}>
          <View style={s.sumItem}>
            <Text style={s.sumVal}>{allItems.length}</Text>
            <Text style={s.sumLabel}>Items</Text>
          </View>
          <View style={s.sumDivider} />
          <View style={s.sumItem}>
            <Text style={[s.sumVal, { color: C.green }]}>${totalEstimate.toFixed(2)}</Text>
            <Text style={s.sumLabel}>Est. Cost</Text>
          </View>
          <View style={s.sumDivider} />
          <View style={s.sumItem}>
            <Text style={s.sumVal}>{checkedCount}/{allItems.length}</Text>
            <Text style={s.sumLabel}>Got</Text>
          </View>
          {summary?.pantry_items_saved > 0 && (
            <>
              <View style={s.sumDivider} />
              <View style={s.sumItem}>
                <Text style={[s.sumVal, { color: C.amber }]}>{summary.pantry_items_saved}</Text>
                <Text style={s.sumLabel}>In Pantry</Text>
              </View>
            </>
          )}
        </View>

        {/* Grouped items by aisle */}
        {Object.entries(grouped).map(([aisle, items]) => (
          <View key={aisle} style={s.aisleSection}>
            <View style={s.aisleHeader}>
              <Text style={s.aisleIcon}>{AISLE_ICONS[aisle] || '📦'}</Text>
              <Text style={s.aisleName}>{aisle.charAt(0).toUpperCase() + aisle.slice(1)}</Text>
              <Text style={s.aisleCount}>{items.length}</Text>
            </View>

            {items.map((item: any) => {
              const isChecked = checked.has(item.id);
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[s.itemRow, isChecked && s.itemChecked]}
                  onPress={() => toggle(item.id)}
                  activeOpacity={0.7}
                >
                  <View style={[s.checkbox, isChecked && s.checkboxDone]}>
                    {isChecked && <Text style={s.checkmark}>✓</Text>}
                  </View>
                  <View style={s.itemInfo}>
                    <Text style={[s.itemName, isChecked && s.itemNameDone]}>{item.name}</Text>
                    <Text style={s.itemAmount}>{item.amount}</Text>
                  </View>
                  {item.estimated_price > 0 && (
                    <Text style={s.itemPrice}>${item.estimated_price.toFixed(2)}</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}

        {allItems.length === 0 && (
          <View style={s.empty}>
            <Text style={s.emptyIcon}>✅</Text>
            <Text style={s.emptyTitle}>No groceries needed</Text>
            <Text style={s.emptySub}>Your pantry has everything for today's plan!</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  loader: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' },
  loaderSub: { marginTop: 12, fontSize: 13, color: C.sub },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 12 },
  backTxt: { fontSize: 15, color: C.sub, fontWeight: '600' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: C.text },
  refreshTxt: { fontSize: 20, color: C.sub },

  summaryBar: {
    flexDirection: 'row', marginHorizontal: 20, marginBottom: 20,
    backgroundColor: C.card, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'space-around',
  },
  sumItem: { alignItems: 'center' },
  sumVal: { fontSize: 18, fontWeight: '800', color: C.text },
  sumLabel: { fontSize: 10, fontWeight: '600', color: C.muted, textTransform: 'uppercase', letterSpacing: 0.3, marginTop: 2 },
  sumDivider: { width: 1, height: 28, backgroundColor: C.border },

  aisleSection: { paddingHorizontal: 20, marginBottom: 20 },
  aisleHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 6 },
  aisleIcon: { fontSize: 16 },
  aisleName: { fontSize: 14, fontWeight: '700', color: C.text, flex: 1 },
  aisleCount: { fontSize: 12, fontWeight: '600', color: C.muted, backgroundColor: C.softBg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },

  itemRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: C.card,
    borderRadius: 10, padding: 12, marginBottom: 6, borderWidth: 1, borderColor: C.border,
  },
  itemChecked: { backgroundColor: C.greenBg, borderColor: C.green + '30' },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: C.border,
    alignItems: 'center', justifyContent: 'center', marginRight: 10,
  },
  checkboxDone: { backgroundColor: C.green, borderColor: C.green },
  checkmark: { color: '#fff', fontSize: 12, fontWeight: '800' },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: '600', color: C.text },
  itemNameDone: { textDecorationLine: 'line-through', color: C.muted },
  itemAmount: { fontSize: 11, color: C.sub, fontWeight: '500', marginTop: 1 },
  itemPrice: { fontSize: 13, fontWeight: '600', color: C.sub },

  empty: { alignItems: 'center', paddingHorizontal: 40, marginTop: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: C.text },
  emptySub: { fontSize: 13, color: C.sub, textAlign: 'center', marginTop: 6 },
});
