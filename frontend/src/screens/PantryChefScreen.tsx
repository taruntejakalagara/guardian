import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, StatusBar, Image, Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import apiClient from '../services/apiClient';

const { width: W, height: H } = Dimensions.get('window');

const C = {
  bg: '#FAFAFA', card: '#FFFFFF', text: '#1A1A1A', sub: '#717171',
  muted: '#A0A0A0', green: '#06C167', greenBg: '#E8F8EE',
  amber: '#F59E0B', amberBg: '#FEF3C7', red: '#EF4444', redBg: '#FEE2E2',
  border: '#EBEBEB', softBg: '#F3F3F3',
};

export default function PantryChefScreen() {
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const [recipes, setRecipes] = useState<any[]>([]);
  const [pantry, setPantry] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadRecipes(); }, []);

  const loadRecipes = async () => {
    setLoading(true);
    try {
      const r = await apiClient.get('/pantry-chef');
      setRecipes(r.data.recipes || []);
      setPantry(r.data.pantry_summary || null);
    } catch (err) { console.error('PantryChef error:', err); }
    finally { setLoading(false); }
  };

  const cook = (recipe: any) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    nav.navigate('VoiceCookingGuide' as never, { dish: recipe } as never);
  };

  if (loading) return (
    <View style={s.loader}>
      <StatusBar barStyle="dark-content" />
      <ActivityIndicator size="large" color={C.text} />
      <Text style={s.loaderSub}>Checking your pantry...</Text>
    </View>
  );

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
          <Text style={s.headerTitle}>Cook From Pantry</Text>
          <View style={{ width: 50 }} />
        </View>

        {/* Expiring alert */}
        {pantry && pantry.expiring_soon > 0 && (
          <View style={s.alertCard}>
            <Text style={s.alertIcon}>⚠️</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.alertTitle}>{pantry.expiring_soon} item{pantry.expiring_soon > 1 ? 's' : ''} expiring soon</Text>
              <Text style={s.alertSub}>
                {pantry.expiring_items.map((i: any) =>
                  `${i.name} (${i.days_left <= 0 ? 'today!' : `${i.days_left}d left`})`
                ).join(', ')}
              </Text>
            </View>
          </View>
        )}

        {/* Pantry summary */}
        {pantry && (
          <View style={s.summaryRow}>
            <View style={s.sumCard}>
              <Text style={s.sumNum}>{pantry.total_items}</Text>
              <Text style={s.sumLabel}>Items</Text>
            </View>
            <View style={[s.sumCard, pantry.expiring_soon > 0 && { backgroundColor: C.amberBg }]}>
              <Text style={[s.sumNum, pantry.expiring_soon > 0 && { color: C.amber }]}>{pantry.expiring_soon}</Text>
              <Text style={s.sumLabel}>Expiring</Text>
            </View>
            <View style={s.sumCard}>
              <Text style={s.sumNum}>{recipes.length}</Text>
              <Text style={s.sumLabel}>Recipes</Text>
            </View>
          </View>
        )}

        {/* Recipes */}
        {recipes.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyIcon}>🍽️</Text>
            <Text style={s.emptyTitle}>Pantry is empty</Text>
            <Text style={s.emptySub}>Add items via barcode scan or manual entry, then come back for recipe ideas!</Text>
            <TouchableOpacity style={s.addBtn} onPress={() => nav.navigate('Pantry' as never)}>
              <Text style={s.addBtnTxt}>Go to Pantry →</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={s.recipeSection}>
            <Text style={s.sectionTitle}>Recipes from your pantry</Text>
            {recipes.map((r, i) => (
              <TouchableOpacity key={i} style={s.recipeCard} activeOpacity={0.95} onPress={() => cook(r)}>
                <Image source={{ uri: r.imageUrl }} style={s.recipeImg} />
                <LinearGradient colors={['transparent', 'rgba(0,0,0,0.65)']} style={s.recipeGrad} />
                <View style={s.recipeContent}>
                  <Text style={s.recipeDish}>{r.dish}</Text>
                  <Text style={s.recipeCuisine}>{r.cuisine}</Text>
                  <View style={s.pills}>
                    <View style={s.pill}><Text style={s.pillTxt}>{r.calories} cal</Text></View>
                    <View style={s.pill}><Text style={s.pillTxt}>{r.protein}g protein</Text></View>
                    <View style={s.pill}><Text style={s.pillTxt}>{r.prepTime} min</Text></View>
                  </View>
                </View>

                {/* Expiring badge */}
                {r.expiring_used?.length > 0 && (
                  <View style={s.expiringBadge}>
                    <Text style={s.expiringTxt}>Uses {r.expiring_used.length} expiring</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
            {recipes.map((r, i) => (
              <View key={`info-${i}`} style={s.recipeInfo}>
                <Text style={s.usesLabel}>Uses:</Text>
                <Text style={s.usesList}>{r.ingredients_used?.join(', ')}</Text>
                {r.whyThisMeal && <Text style={s.whyTxt}>{r.whyThisMeal}</Text>}
                <TouchableOpacity style={s.cookBtn} onPress={() => cook(r)}>
                  <Text style={s.cookTxt}>Start Cooking →</Text>
                </TouchableOpacity>
              </View>
            )).filter((_, i) => i < 3)}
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

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16 },
  backTxt: { fontSize: 15, color: C.sub, fontWeight: '600' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: C.text },

  alertCard: {
    flexDirection: 'row', marginHorizontal: 20, marginBottom: 16,
    backgroundColor: C.amberBg, borderRadius: 12, padding: 14, gap: 10, alignItems: 'center',
  },
  alertIcon: { fontSize: 22 },
  alertTitle: { fontSize: 14, fontWeight: '700', color: C.text },
  alertSub: { fontSize: 12, color: C.sub, fontWeight: '500', marginTop: 2 },

  summaryRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 10, marginBottom: 20 },
  sumCard: { flex: 1, backgroundColor: C.card, borderRadius: 10, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  sumNum: { fontSize: 20, fontWeight: '800', color: C.text },
  sumLabel: { fontSize: 10, fontWeight: '600', color: C.muted, textTransform: 'uppercase', letterSpacing: 0.3, marginTop: 2 },

  empty: { alignItems: 'center', paddingHorizontal: 40, marginTop: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: C.text },
  emptySub: { fontSize: 13, color: C.sub, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  addBtn: { marginTop: 16, backgroundColor: C.text, borderRadius: 10, paddingHorizontal: 24, paddingVertical: 12 },
  addBtnTxt: { fontSize: 14, fontWeight: '700', color: '#fff' },

  recipeSection: { paddingHorizontal: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 14 },

  recipeCard: { borderRadius: 14, overflow: 'hidden', height: H * 0.22, marginBottom: 10, backgroundColor: C.softBg },
  recipeImg: { width: '100%', height: '100%', position: 'absolute' },
  recipeGrad: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' },
  recipeContent: { position: 'absolute', bottom: 12, left: 12, right: 12 },
  recipeDish: { fontSize: 19, fontWeight: '800', color: '#fff', marginBottom: 1 },
  recipeCuisine: { fontSize: 11, color: 'rgba(255,255,255,0.75)', fontWeight: '500', marginBottom: 6 },
  pills: { flexDirection: 'row', gap: 5 },
  pill: { backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 5 },
  pillTxt: { fontSize: 10, fontWeight: '600', color: '#fff' },

  expiringBadge: { position: 'absolute', top: 12, right: 12, backgroundColor: C.amber, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  expiringTxt: { fontSize: 10, fontWeight: '700', color: '#fff' },

  recipeInfo: { backgroundColor: C.card, borderRadius: 12, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: C.border },
  usesLabel: { fontSize: 11, fontWeight: '700', color: C.muted, textTransform: 'uppercase', letterSpacing: 0.3 },
  usesList: { fontSize: 13, color: C.sub, fontWeight: '500', marginTop: 2 },
  whyTxt: { fontSize: 13, color: C.sub, fontWeight: '500', marginTop: 8, fontStyle: 'italic' },
  cookBtn: { marginTop: 12, backgroundColor: C.text, borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
  cookTxt: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
