import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Modal,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store/store';
import { fetchPantry, addPantryItem, removePantryItem } from '../store/slices/pantrySlice';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { AIAlertBanner, FloatingAIButton } from '../components/AIFloatingButton';
import AIChatScreen from './AIChatScreen';

// ─── PANTRY SCREEN ───────────────────────────────────────────────────────────
export default function PantryScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const { items, isLoading } = useSelector((state: RootState) => state.pantry);
  const { isChatOpen } = useSelector((state: RootState) => state.aiChat);

  const [showAdd, setShowAdd] = useState(false);
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('pcs');

  useEffect(() => {
    dispatch(fetchPantry());
  }, [dispatch]);

  const handleAdd = () => {
    if (!itemName.trim() || !quantity) return;
    dispatch(addPantryItem({
      item_name: itemName.trim(),
      quantity: parseFloat(quantity),
      unit,
    }));
    setItemName('');
    setQuantity('');
    setShowAdd(false);
  };

  return (
    <View style={styles.container}>
      <AIAlertBanner />

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Text style={styles.screenTitle}>🥡 Pantry</Text>
          <TouchableOpacity onPress={() => setShowAdd(!showAdd)} style={styles.addIconBtn}>
            <Text style={styles.addIconBtnText}>{showAdd ? '✕' : '+'}</Text>
          </TouchableOpacity>
        </View>

        {/* Add item form */}
        {showAdd && (
          <View style={styles.addForm}>
            <TextInput
              style={styles.formInput}
              value={itemName}
              onChangeText={setItemName}
              placeholder="Item name"
              placeholderTextColor={Colors.gray400}
            />
            <View style={styles.formRow}>
              <TextInput
                style={[styles.formInput, styles.formInputSmall]}
                value={quantity}
                onChangeText={setQuantity}
                placeholder="Qty"
                keyboardType="decimal-pad"
                placeholderTextColor={Colors.gray400}
              />
              <TextInput
                style={[styles.formInput, styles.formInputSmall]}
                value={unit}
                onChangeText={setUnit}
                placeholder="Unit"
                placeholderTextColor={Colors.gray400}
              />
            </View>
            <TouchableOpacity style={styles.formSubmit} onPress={handleAdd}>
              <Text style={styles.formSubmitText}>Add to Pantry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Item count summary */}
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>{items.length} item{items.length !== 1 ? 's' : ''} in stock</Text>
        </View>

        {/* Item list */}
        {isLoading ? (
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: Spacing.sm }} />
        ) : items.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>🥡</Text>
            <Text style={styles.emptyText}>Your pantry is empty.</Text>
            <Text style={styles.emptySubtext}>Tap + to add items and get meal suggestions.</Text>
          </View>
        ) : (
          items.map((item: any) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.item_name}</Text>
                <Text style={styles.itemQty}>{item.quantity} {item.unit}</Text>
              </View>
              <TouchableOpacity onPress={() => dispatch(removePantryItem(item.id))} style={styles.removeBtn}>
                <Text style={styles.removeBtnText}>🗑️</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>

      <FloatingAIButton />

      <Modal visible={isChatOpen} animationType="slide" presentationStyle="pageSheet">
        <AIChatScreen />
      </Modal>
    </View>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.md, paddingTop: Spacing.md, paddingBottom: Spacing.sm },
  screenTitle: { fontSize: Typography.sizes.xl, fontWeight: Typography.weights.bold, color: Colors.textPrimary },
  addIconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  addIconBtnText: { color: '#fff', fontSize: 20, fontWeight: Typography.weights.bold },
  // Form
  addForm: { marginHorizontal: Spacing.md, backgroundColor: Colors.cardBackground, borderRadius: BorderRadius.md, padding: Spacing.sm, marginBottom: Spacing.sm },
  formInput: { borderWidth: 1, borderColor: Colors.gray200, borderRadius: BorderRadius.sm, paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs, fontSize: Typography.sizes.base, color: Colors.textPrimary, marginBottom: Spacing.xs, height: 44 },
  formRow: { flexDirection: 'row', gap: Spacing.xs },
  formInputSmall: { flex: 1 },
  formSubmit: { backgroundColor: Colors.primary, borderRadius: BorderRadius.sm, paddingVertical: Spacing.xs, alignItems: 'center', marginTop: Spacing.xs },
  formSubmitText: { color: '#fff', fontWeight: Typography.weights.semibold, fontSize: Typography.sizes.sm },
  // Summary
  summaryRow: { paddingHorizontal: Spacing.md, marginBottom: Spacing.sm },
  summaryText: { fontSize: Typography.sizes.sm, color: Colors.gray500 },
  // Items
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  itemInfo: {},
  itemName: { fontSize: Typography.sizes.base, color: Colors.textPrimary, fontWeight: Typography.weights.medium },
  itemQty: { fontSize: Typography.sizes.xs, color: Colors.gray500 },
  removeBtn: { padding: Spacing.xs },
  removeBtnText: { fontSize: 18 },
  // Empty
  emptyContainer: { alignItems: 'center', paddingTop: Spacing.lg * 2 },
  emptyEmoji: { fontSize: 48, marginBottom: Spacing.sm },
  emptyText: { fontSize: Typography.sizes.base, color: Colors.gray600, fontWeight: Typography.weights.medium },
  emptySubtext: { fontSize: Typography.sizes.sm, color: Colors.gray400, marginTop: 4, textAlign: 'center', paddingHorizontal: Spacing.md },
});
