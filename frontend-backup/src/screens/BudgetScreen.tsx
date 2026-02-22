import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Modal, TextInput,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store/store';
import { fetchBudgetStatus, logTransaction, setMonthlyTarget } from '../store/slices/budgetSlice';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { AIAlertBanner, FloatingAIButton } from '../components/AIFloatingButton';
import AIChatScreen from './AIChatScreen';

// ─── BUDGET SCREEN ───────────────────────────────────────────────────────────
export default function BudgetScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const { foodSpent, foodAllocated, remainingBudget, transactions, isLoading, rebalanceSuggestion } =
    useSelector((state: RootState) => state.budget);
  const { isChatOpen } = useSelector((state: RootState) => state.aiChat);

  const [showAddTransaction, setShowAddTransaction] = useState(false);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('groceries');
  const [description, setDescription] = useState('');

  useEffect(() => {
    dispatch(fetchBudgetStatus());
  }, [dispatch]);

  const percentUsed = foodAllocated > 0 ? Math.round((foodSpent / foodAllocated) * 100) : 0;

  const gaugeColor =
    percentUsed >= 100 ? '#EF4444' :
    percentUsed >= 80  ? '#F59E0B' :
                         Colors.primary;

  const handleAddTransaction = () => {
    if (!amount || isNaN(parseFloat(amount))) return;
    dispatch(logTransaction({
      amount: parseFloat(amount),
      category,
      description: description || category,
    }));
    setAmount('');
    setDescription('');
    setShowAddTransaction(false);
  };

  return (
    <View style={styles.container}>
      <AIAlertBanner />

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <Text style={styles.screenTitle}>💰 Budget</Text>

        {/* Spending gauge */}
        <View style={styles.gaugeCard}>
          <View style={styles.gaugeBar}>
            <View style={[styles.gaugeFill, { width: `${Math.min(percentUsed, 100)}%`, backgroundColor: gaugeColor }]} />
          </View>
          <View style={styles.gaugeLabels}>
            <Text style={styles.gaugeSpent}>${foodSpent.toFixed(2)} spent</Text>
            <Text style={styles.gaugeTarget}>of ${foodAllocated.toFixed(2)}</Text>
          </View>
          <Text style={[styles.gaugePercent, { color: gaugeColor }]}>{percentUsed}%</Text>
        </View>

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Remaining</Text>
            <Text style={[styles.statValue, { color: remainingBudget >= 0 ? Colors.primary : '#EF4444' }]}>
              ${remainingBudget.toFixed(2)}
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Transactions</Text>
            <Text style={styles.statValue}>{transactions.length}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Avg / txn</Text>
            <Text style={styles.statValue}>
              ${transactions.length > 0 ? (foodSpent / transactions.length).toFixed(2) : '0.00'}
            </Text>
          </View>
        </View>

        {/* Rebalance suggestion */}
        {rebalanceSuggestion && (
          <View style={styles.rebalanceCard}>
            <Text style={styles.rebalanceTitle}>💡 Rebalance Suggestion</Text>
            <Text style={styles.rebalanceText}>{rebalanceSuggestion}</Text>
            <TouchableOpacity style={styles.rebalanceDismiss} onPress={() => {}}>
              <Text style={styles.rebalanceDismissText}>Got it</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Add transaction */}
        {!showAddTransaction ? (
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddTransaction(true)}>
            <Text style={styles.addBtnText}>+ Add Transaction</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.addForm}>
            <TextInput
              style={styles.formInput}
              value={amount}
              onChangeText={setAmount}
              placeholder="Amount ($)"
              keyboardType="decimal-pad"
              placeholderTextColor={Colors.gray400}
            />
            <TextInput
              style={styles.formInput}
              value={description}
              onChangeText={setDescription}
              placeholder="Description"
              placeholderTextColor={Colors.gray400}
            />
            <View style={styles.formActions}>
              <TouchableOpacity style={styles.formSubmit} onPress={handleAddTransaction}>
                <Text style={styles.formSubmitText}>Add</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.formCancel} onPress={() => setShowAddTransaction(false)}>
                <Text style={styles.formCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Transaction history */}
        <Text style={styles.sectionTitle}>Recent Transactions</Text>
        {isLoading ? (
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: Spacing.sm }} />
        ) : transactions.length === 0 ? (
          <Text style={styles.emptyText}>No transactions yet this month.</Text>
        ) : (
          transactions.map((txn: any, i: number) => (
            <View key={i} style={styles.txnRow}>
              <View>
                <Text style={styles.txnDesc}>{txn.description || txn.category}</Text>
                <Text style={styles.txnCat}>{txn.category}</Text>
              </View>
              <Text style={styles.txnAmount}>-${parseFloat(txn.amount).toFixed(2)}</Text>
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
  screenTitle: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.textPrimary,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  // Gauge
  gaugeCard: {
    marginHorizontal: Spacing.md,
    backgroundColor: Colors.cardBackground,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  gaugeBar: {
    height: 12,
    backgroundColor: Colors.gray100,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  gaugeFill: { height: '100%', borderRadius: 6 },
  gaugeLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  gaugeSpent: { fontSize: Typography.sizes.base, fontWeight: Typography.weights.bold, color: Colors.textPrimary },
  gaugeTarget: { fontSize: Typography.sizes.sm, color: Colors.gray500 },
  gaugePercent: { fontSize: Typography.sizes.lg, fontWeight: Typography.weights.bold, marginTop: Spacing.xs, textAlign: 'right' },
  // Stats
  statsRow: { flexDirection: 'row', gap: Spacing.xs, paddingHorizontal: Spacing.md, marginBottom: Spacing.md },
  statCard: { flex: 1, backgroundColor: Colors.cardBackground, borderRadius: BorderRadius.md, padding: Spacing.sm, alignItems: 'center' },
  statLabel: { fontSize: Typography.sizes.xs, color: Colors.gray500, marginBottom: 2 },
  statValue: { fontSize: Typography.sizes.base, fontWeight: Typography.weights.bold, color: Colors.textPrimary },
  // Rebalance
  rebalanceCard: { marginHorizontal: Spacing.md, backgroundColor: '#FEF3C7', borderRadius: BorderRadius.md, padding: Spacing.sm, marginBottom: Spacing.sm },
  rebalanceTitle: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.bold, color: '#92400E' },
  rebalanceText: { fontSize: Typography.sizes.xs, color: '#92400E', marginTop: 2 },
  rebalanceDismiss: { alignSelf: 'flex-end', marginTop: Spacing.xs },
  rebalanceDismissText: { fontSize: Typography.sizes.xs, color: Colors.primary, fontWeight: Typography.weights.semibold },
  // Add transaction
  addBtn: { marginHorizontal: Spacing.md, padding: Spacing.sm, borderRadius: BorderRadius.md, borderWidth: 1, borderColor: Colors.primary, borderStyle: 'dashed', alignItems: 'center', marginBottom: Spacing.md },
  addBtnText: { color: Colors.primary, fontWeight: Typography.weights.semibold, fontSize: Typography.sizes.sm },
  addForm: { marginHorizontal: Spacing.md, backgroundColor: Colors.cardBackground, borderRadius: BorderRadius.md, padding: Spacing.sm, marginBottom: Spacing.md },
  formInput: { borderWidth: 1, borderColor: Colors.gray200, borderRadius: BorderRadius.sm, paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs, fontSize: Typography.sizes.base, color: Colors.textPrimary, marginBottom: Spacing.xs, height: 44 },
  formActions: { flexDirection: 'row', gap: Spacing.xs, marginTop: Spacing.xs },
  formSubmit: { flex: 1, backgroundColor: Colors.primary, borderRadius: BorderRadius.sm, paddingVertical: Spacing.xs, alignItems: 'center' },
  formSubmitText: { color: '#fff', fontWeight: Typography.weights.semibold, fontSize: Typography.sizes.sm },
  formCancel: { flex: 1, borderWidth: 1, borderColor: Colors.gray300, borderRadius: BorderRadius.sm, paddingVertical: Spacing.xs, alignItems: 'center' },
  formCancelText: { color: Colors.gray600, fontSize: Typography.sizes.sm },
  // Transactions
  sectionTitle: { fontSize: Typography.sizes.base, fontWeight: Typography.weights.bold, color: Colors.textPrimary, paddingHorizontal: Spacing.md, marginBottom: Spacing.sm },
  emptyText: { textAlign: 'center', color: Colors.gray500, fontSize: Typography.sizes.sm, paddingHorizontal: Spacing.md },
  txnRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  txnDesc: { fontSize: Typography.sizes.base, color: Colors.textPrimary },
  txnCat: { fontSize: Typography.sizes.xs, color: Colors.gray500, textTransform: 'capitalize' },
  txnAmount: { fontSize: Typography.sizes.base, fontWeight: Typography.weights.semibold, color: '#EF4444' },
});
