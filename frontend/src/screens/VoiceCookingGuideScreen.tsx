import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Image,
  ActivityIndicator, Platform, StatusBar,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import apiClient from '../services/apiClient';

const C = {
  bg: '#FAFAFA', card: '#FFF', text: '#1A1A1A', sub: '#717171',
  muted: '#A0A0A0', green: '#06C167', greenBg: '#E8F8EE',
  border: '#EBEBEB', softBg: '#F3F3F3', red: '#EF4444',
};

interface Ingredient {
  name: string;
  amount: string;
  checked: boolean;
  inPantry?: boolean;
}

interface CookingStep {
  step: number;
  instruction: string;
  duration?: number; // seconds
  tip?: string;
}

export default function VoiceCookingGuideScreen() {
  const nav = useNavigation();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const { dish } = route.params as any;

  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [steps, setSteps] = useState<CookingStep[]>([]);
  const [loading, setLoading] = useState(true);
  const [allChecked, setAllChecked] = useState(false);

  useEffect(() => { generateRecipe(); }, []);

  useEffect(() => {
    setAllChecked(ingredients.length > 0 && ingredients.every(i => i.checked));
  }, [ingredients]);

  const generateRecipe = async () => {
    setLoading(true);
    try {
      const r = await apiClient.post('/gemini/conversation', {
        messages: [
          { role: 'user', content: `Generate a detailed recipe for "${dish.dish || dish.name}" (${dish.cuisine} cuisine).
Return ONLY a JSON object with:
- "ingredients": array of {"name":"ingredient","amount":"quantity with unit"}
- "steps": array of {"step":1,"instruction":"Clear instruction","duration":seconds_or_null,"tip":"optional tip"}
Keep it ${dish.prepTime || 20} minutes or less. JSON only, no markdown.` }
        ],
      });

      const text = r.data.response || r.data.message || '';
      let parsed: any = null;

      try { parsed = JSON.parse(text); } catch {
        const match = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
        if (match) try { parsed = JSON.parse(match[1]); } catch {}
        if (!parsed) {
          const objMatch = text.match(/\{[\s\S]*\}/);
          if (objMatch) try { parsed = JSON.parse(objMatch[0]); } catch {}
        }
      }

      if (parsed?.ingredients) {
        setIngredients(parsed.ingredients.map((i: any) => ({ ...i, checked: false })));
        setSteps(parsed.steps || []);
      } else {
        throw new Error('Parse failed');
      }
    } catch (err) {
      console.error('Recipe gen error:', err);
      // Fallback
      setIngredients([
        { name: 'Main protein', amount: '200g', checked: false },
        { name: 'Vegetables', amount: '1 cup', checked: false },
        { name: 'Olive oil', amount: '2 tbsp', checked: false },
        { name: 'Salt & pepper', amount: 'To taste', checked: false },
        { name: 'Garlic', amount: '2 cloves', checked: false },
        { name: 'Rice or grain', amount: '1 cup', checked: false },
      ]);
      setSteps([
        { step: 1, instruction: 'Prep all ingredients — wash, chop, and measure everything.', duration: 120 },
        { step: 2, instruction: 'Heat oil in a pan over medium-high heat.', duration: 60 },
        { step: 3, instruction: 'Cook protein until golden on both sides.', duration: 300, tip: 'Don\'t move it too much — let it develop a nice sear.' },
        { step: 4, instruction: 'Add vegetables and cook until tender.', duration: 240 },
        { step: 5, instruction: 'Season with salt, pepper, and garlic.', duration: 60 },
        { step: 6, instruction: 'Serve over rice or grain. Enjoy!', tip: 'Squeeze fresh lemon for extra brightness.' },
      ]);
    } finally { setLoading(false); }
  };

  const toggleIngredient = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIngredients(prev => prev.map((item, i) =>
      i === index ? { ...item, checked: !item.checked } : item
    ));
  };

  const checkAll = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const allDone = ingredients.every(i => i.checked);
    setIngredients(prev => prev.map(i => ({ ...i, checked: !allDone })));
  };

  const startCooking = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    nav.navigate('CookingMode' as never, {
      dish,
      steps,
      ingredients,
    } as never);
  };

  if (loading) return (
    <View style={s.loader}>
      <StatusBar barStyle="dark-content" />
      <ActivityIndicator size="large" color={C.text} />
      <Text style={s.loaderTxt}>Preparing your recipe...</Text>
      <Text style={s.loaderSub}>{dish.dish || dish.name}</Text>
    </View>
  );

  const checkedCount = ingredients.filter(i => i.checked).length;

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={[s.header, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity style={s.backBtn} onPress={() => nav.goBack()}>
            <Text style={s.backTxt}>← Back</Text>
          </TouchableOpacity>
        </View>

        {/* Dish info */}
        <View style={s.dishInfo}>
          <View style={s.dishBadge}>
            <Text style={s.dishBadgeTxt}>{dish.cuisine}</Text>
          </View>
          <Text style={s.dishName}>{dish.dish || dish.name}</Text>
          <View style={s.metaRow}>
            <Text style={s.metaItem}>{dish.calories} cal</Text>
            <Text style={s.metaDot}>·</Text>
            <Text style={s.metaItem}>{dish.prepTime} min</Text>
            <Text style={s.metaDot}>·</Text>
            <Text style={s.metaItem}>${dish.cost}</Text>
            <Text style={s.metaDot}>·</Text>
            <Text style={s.metaItem}>{steps.length} steps</Text>
          </View>
        </View>

        {/* Ingredients section */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Ingredients</Text>
            <TouchableOpacity onPress={checkAll}>
              <Text style={s.checkAllTxt}>
                {ingredients.every(i => i.checked) ? 'Uncheck all' : 'Check all'}
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={s.sectionSub}>
            {checkedCount}/{ingredients.length} gathered — check off what you have
          </Text>

          {ingredients.map((ing, i) => (
            <TouchableOpacity
              key={i}
              style={[s.ingRow, ing.checked && s.ingChecked]}
              onPress={() => toggleIngredient(i)}
              activeOpacity={0.7}
            >
              <View style={[s.checkbox, ing.checked && s.checkboxDone]}>
                {ing.checked && <Text style={s.checkmark}>✓</Text>}
              </View>
              <View style={s.ingInfo}>
                <Text style={[s.ingName, ing.checked && s.ingNameDone]}>{ing.name}</Text>
                <Text style={s.ingAmount}>{ing.amount}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Steps preview */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Steps Preview</Text>
          <Text style={s.sectionSub}>{steps.length} steps · Detailed guide in cooking mode</Text>

          {steps.slice(0, 3).map((step, i) => (
            <View key={i} style={s.stepPreview}>
              <View style={s.stepNum}>
                <Text style={s.stepNumTxt}>{step.step}</Text>
              </View>
              <Text style={s.stepText} numberOfLines={2}>{step.instruction}</Text>
            </View>
          ))}
          {steps.length > 3 && (
            <Text style={s.moreSteps}>+{steps.length - 3} more steps...</Text>
          )}
        </View>
      </ScrollView>

      {/* Fixed bottom CTA */}
      <View style={[s.bottomCta, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <TouchableOpacity
          style={[s.readyBtn, !allChecked && s.readyBtnDisabled]}
          onPress={startCooking}
          activeOpacity={0.85}
        >
          <Text style={s.readyTxt}>
            {allChecked ? "I'm Ready — Let's Cook! 🔥" : `Gather Ingredients (${checkedCount}/${ingredients.length})`}
          </Text>
        </TouchableOpacity>
        {!allChecked && (
          <TouchableOpacity onPress={startCooking} style={s.skipBtn}>
            <Text style={s.skipTxt}>Skip to cooking →</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  loader: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' },
  loaderTxt: { marginTop: 16, fontSize: 15, color: C.text, fontWeight: '600' },
  loaderSub: { marginTop: 4, fontSize: 13, color: C.sub },

  header: { paddingHorizontal: 20, paddingBottom: 8 },
  backBtn: { alignSelf: 'flex-start' },
  backTxt: { fontSize: 15, color: C.sub, fontWeight: '600' },

  dishInfo: { paddingHorizontal: 20, marginBottom: 24 },
  dishBadge: { alignSelf: 'flex-start', backgroundColor: C.softBg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, marginBottom: 8 },
  dishBadgeTxt: { fontSize: 11, fontWeight: '700', color: C.sub, textTransform: 'uppercase', letterSpacing: 0.4 },
  dishName: { fontSize: 28, fontWeight: '800', color: C.text, letterSpacing: -0.5, marginBottom: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  metaItem: { fontSize: 13, color: C.sub, fontWeight: '600' },
  metaDot: { fontSize: 13, color: C.muted, marginHorizontal: 6 },

  section: { paddingHorizontal: 20, marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: C.text, letterSpacing: -0.2 },
  sectionSub: { fontSize: 12, color: C.muted, fontWeight: '500', marginTop: 2, marginBottom: 14 },
  checkAllTxt: { fontSize: 13, color: C.green, fontWeight: '600' },

  ingRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: C.card,
    borderRadius: 10, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: C.border,
  },
  ingChecked: { backgroundColor: C.greenBg, borderColor: C.green + '30' },
  checkbox: {
    width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: C.border,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  checkboxDone: { backgroundColor: C.green, borderColor: C.green },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: '800' },
  ingInfo: { flex: 1 },
  ingName: { fontSize: 15, fontWeight: '600', color: C.text },
  ingNameDone: { textDecorationLine: 'line-through', color: C.muted },
  ingAmount: { fontSize: 12, color: C.sub, fontWeight: '500', marginTop: 1 },

  stepPreview: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  stepNum: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: C.softBg,
    alignItems: 'center', justifyContent: 'center', marginRight: 12, marginTop: 1,
  },
  stepNumTxt: { fontSize: 13, fontWeight: '700', color: C.text },
  stepText: { flex: 1, fontSize: 14, color: C.sub, fontWeight: '500', lineHeight: 20 },
  moreSteps: { fontSize: 13, color: C.muted, fontWeight: '500', fontStyle: 'italic', marginLeft: 40 },

  bottomCta: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: C.bg, paddingTop: 12, paddingHorizontal: 20,
    borderTopWidth: 1, borderTopColor: C.border,
  },
  readyBtn: {
    backgroundColor: C.text, borderRadius: 12, paddingVertical: 16, alignItems: 'center',
  },
  readyBtnDisabled: { backgroundColor: C.muted },
  readyTxt: { fontSize: 16, fontWeight: '700', color: '#fff', letterSpacing: 0.1 },
  skipBtn: { alignItems: 'center', marginTop: 10 },
  skipTxt: { fontSize: 13, color: C.sub, fontWeight: '600' },
});
