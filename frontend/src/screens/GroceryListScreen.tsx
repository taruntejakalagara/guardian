import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import GlassCard from '../components/ui/GlassCard';
import apiClient from '../services/apiClient';

const COMMON_STORES = [
  { id: 'walmart', name: 'Walmart', emoji: '🏬' },
  { id: 'target', name: 'Target', emoji: '🎯' },
  { id: 'whole_foods', name: 'Whole Foods', emoji: '🥬' },
  { id: 'trader_joes', name: "Trader Joe's", emoji: '🛒' },
  { id: 'kroger', name: 'Kroger', emoji: '🏪' },
  { id: 'costco', name: 'Costco', emoji: '📦' },
];

export default function GroceryListScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { selectedMeals } = route.params as any;

  const [selectedStore, setSelectedStore] = useState('');
  const [customStore, setCustomStore] = useState('');
  const [groceryList, setGroceryList] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());

  const handleGenerateList = async () => {
    const storeName = selectedStore === 'custom' ? customStore : 
                     COMMON_STORES.find(s => s.id === selectedStore)?.name || 'the store';

    if (!storeName || storeName === 'the store') {
      Alert.alert('Select Store', 'Please select a store first');
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiClient.post('/grocery/grocery-list', {
        selectedMeals,
        storeName,
      });
      setGroceryList(response.data.groceryList);
    } catch (error) {
      console.error('Generate grocery list error:', error);
      Alert.alert('Error', 'Failed to generate grocery list');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleItemCheck = (sectionIndex: number, itemIndex: number) => {
    const key = `${sectionIndex}-${itemIndex}`;
    const newChecked = new Set(checkedItems);
    
    if (newChecked.has(key)) {
      newChecked.delete(key);
    } else {
      newChecked.add(key);
    }
    
    setCheckedItems(newChecked);
  };

  const handleMarkAllPurchased = async () => {
    const purchasedItems: any[] = [];
    
    groceryList?.groceryList?.forEach((section: any, sectionIndex: number) => {
      section.items?.forEach((item: any, itemIndex: number) => {
        const key = `${sectionIndex}-${itemIndex}`;
        if (checkedItems.has(key)) {
          purchasedItems.push({
            name: item.name,
            amount: item.amount,
          });
        }
      });
    });

    if (purchasedItems.length === 0) {
      Alert.alert('No Items Selected', 'Check off items you purchased');
      return;
    }

    try {
      // Mark all as purchased and add to pantry
      for (const item of purchasedItems) {
        await apiClient.post('/grocery/mark-purchased', {
          ingredientName: item.name,
          amount: parseFloat(item.amount) || 1,
          unit: 'unit',
        });
      }

      Alert.alert(
        'Success!',
        `Added ${purchasedItems.length} items to your pantry`,
        [
          {
            text: 'Done',
            onPress: () => navigation.navigate('Main' as never),
          },
        ]
      );
    } catch (error) {
      console.error('Mark purchased error:', error);
      Alert.alert('Error', 'Failed to update pantry');
    }
  };

  if (!groceryList) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Smart Grocery List</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.emoji}>🛒</Text>
          <Text style={styles.question}>Where are you shopping?</Text>
          <Text style={styles.subtitle}>We'll organize your list by store layout</Text>

          <View style={styles.storesGrid}>
            {COMMON_STORES.map((store) => (
              <TouchableOpacity
                key={store.id}
                style={[
                  styles.storeCard,
                  selectedStore === store.id && styles.storeCardSelected,
                ]}
                onPress={() => setSelectedStore(store.id)}
                activeOpacity={0.7}
              >
                <Text style={styles.storeEmoji}>{store.emoji}</Text>
                <Text style={styles.storeName}>{store.name}</Text>
                {selectedStore === store.id && (
                  <View style={styles.checkBadge}>
                    <Text style={styles.checkIcon}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              style={[
                styles.storeCard,
                selectedStore === 'custom' && styles.storeCardSelected,
              ]}
              onPress={() => setSelectedStore('custom')}
              activeOpacity={0.7}
            >
              <Text style={styles.storeEmoji}>🏪</Text>
              <Text style={styles.storeName}>Other</Text>
              {selectedStore === 'custom' && (
                <View style={styles.checkBadge}>
                  <Text style={styles.checkIcon}>✓</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {selectedStore === 'custom' && (
            <View style={styles.customStoreInput}>
              <TextInput
                style={styles.input}
                placeholder="Enter store name..."
                value={customStore}
                onChangeText={setCustomStore}
                placeholderTextColor={Colors.gray400}
              />
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[
              styles.generateButton,
              !selectedStore && styles.generateButtonDisabled,
            ]}
            onPress={handleGenerateList}
            disabled={!selectedStore || isLoading}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <>
                <Text style={styles.generateButtonText}>Generate Smart List</Text>
                <Text style={styles.generateButtonIcon}>→</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const checkedCount = checkedItems.size;
  const totalItems = groceryList?.itemCount || 0;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Your Grocery List</Text>
          <Text style={styles.headerSubtitle}>
            {checkedCount} / {totalItems} checked
          </Text>
        </View>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <GlassCard style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Est. Total</Text>
              <Text style={styles.summaryValue}>
                ${groceryList?.totalEstimatedCost || 0}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Items</Text>
              <Text style={styles.summaryValue}>{totalItems}</Text>
            </View>
          </View>
          {groceryList?.storeTip && (
            <View style={styles.tipBox}>
              <Text style={styles.tipIcon}>💡</Text>
              <Text style={styles.tipText}>{groceryList.storeTip}</Text>
            </View>
          )}
        </GlassCard>

        {groceryList?.groceryList?.map((section: any, sectionIndex: number) => (
          <GlassCard key={sectionIndex} style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionName}>{section.section}</Text>
              {section.aisle && (
                <Text style={styles.sectionAisle}>Aisle {section.aisle}</Text>
              )}
            </View>

            {section.items?.map((item: any, itemIndex: number) => {
              const key = `${sectionIndex}-${itemIndex}`;
              const isChecked = checkedItems.has(key);

              return (
                <TouchableOpacity
                  key={itemIndex}
                  style={styles.itemRow}
                  onPress={() => toggleItemCheck(sectionIndex, itemIndex)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
                    {isChecked && <Text style={styles.checkIcon}>✓</Text>}
                  </View>

                  <View style={styles.itemInfo}>
                    <Text style={[
                      styles.itemName,
                      isChecked && styles.itemNameChecked,
                    ]}>
                      {item.name}
                    </Text>
                    <Text style={styles.itemAmount}>{item.amount}</Text>
                  </View>

                  <Text style={styles.itemCost}>
                    ${item.estimatedCost || 0}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </GlassCard>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.purchaseButton,
            checkedCount === 0 && styles.purchaseButtonDisabled,
          ]}
          onPress={handleMarkAllPurchased}
          disabled={checkedCount === 0}
          activeOpacity={0.8}
        >
          <Text style={styles.purchaseButtonText}>
            Mark {checkedCount} Items as Purchased
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: 24,
    color: Colors.black,
  },
  headerTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerSubtitle: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: Spacing.base,
  },
  emoji: {
    fontSize: 64,
    textAlign: 'center',
    marginTop: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  question: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: Typography.sizes.base,
    color: Colors.gray600,
    textAlign: 'center',
    marginBottom: Spacing.xxl,
  },
  storesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  storeCard: {
    width: '47%',
    aspectRatio: 1.3,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    borderWidth: 2,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.base,
    position: 'relative',
  },
  storeCardSelected: {
    borderColor: Colors.biometricMint,
    backgroundColor: 'rgba(5, 150, 105, 0.05)',
  },
  storeEmoji: {
    fontSize: 36,
    marginBottom: Spacing.sm,
  },
  storeName: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.black,
    textAlign: 'center',
  },
  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.biometricMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkIcon: {
    fontSize: 14,
    color: Colors.white,
    fontWeight: Typography.weights.bold,
  },
  customStoreInput: {
    marginTop: Spacing.lg,
  },
  input: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    borderWidth: 2,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    fontSize: Typography.sizes.base,
    color: Colors.black,
  },
  summaryCard: {
    marginBottom: Spacing.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: Spacing.base,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.biometricMint,
    fontFamily: Typography.monoFamily,
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    backgroundColor: 'rgba(5, 150, 105, 0.08)',
    borderRadius: BorderRadius.md,
  },
  tipIcon: {
    fontSize: 16,
    marginRight: Spacing.xs,
  },
  tipText: {
    flex: 1,
    fontSize: Typography.sizes.xs,
    color: Colors.black,
  },
  sectionCard: {
    marginBottom: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  sectionName: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
  },
  sectionAisle: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
    fontFamily: Typography.monoFamily,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: 'rgba(0, 0, 0, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.biometricMint,
    borderColor: Colors.biometricMint,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.medium,
    color: Colors.black,
  },
  itemNameChecked: {
    textDecorationLine: 'line-through',
    color: Colors.gray500,
  },
  itemAmount: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
  },
  itemCost: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.gray700,
    fontFamily: Typography.monoFamily,
  },
  footer: {
    padding: Spacing.base,
    paddingBottom: Spacing.xl,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.base,
    backgroundColor: Colors.biometricMint,
    borderRadius: BorderRadius.full,
    gap: Spacing.sm,
  },
  generateButtonDisabled: {
    backgroundColor: Colors.gray300,
  },
  generateButtonText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
  },
  generateButtonIcon: {
    fontSize: 24,
    color: Colors.white,
  },
  purchaseButton: {
    paddingVertical: Spacing.base,
    backgroundColor: Colors.biometricMint,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
  },
  purchaseButtonDisabled: {
    backgroundColor: Colors.gray300,
  },
  purchaseButtonText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.bold,
    color: Colors.white,
  },
});
