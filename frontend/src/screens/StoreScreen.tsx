import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, TextInput, ActivityIndicator, Image,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { Colors, BorderRadius } from '../constants/colors';
import { storeService } from '../services/storeService';

const CATEGORY_ICONS: Record<string, string> = {
  protein: '🥩', grain: '🌾', vegetable: '🥦', fruit: '🍎', dairy: '🥛',
  snack: '🥜', produce: '🥑', spread: '🥜', oil: '🫒', frozen: '🧊',
};

export default function StoreScreen() {
  const navigation = useNavigation<any>();
  const [stores, setStores] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedStore, setSelectedStore] = useState<string | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'stores' | 'search' | 'compare'>('stores');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [storeData, catData] = await Promise.all([
        storeService.getStores(),
        storeService.getCategories(),
      ]);
      setStores(storeData.stores);
      setCategories(catData.categories);
    } catch (e) {
      console.error('Failed to load stores:', e);
    } finally {
      setLoading(false);
    }
  };

  const selectStore = async (storeId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedStore(storeId);
    try {
      const data = await storeService.getStoreProducts(storeId, { sort: 'price_asc' });
      setProducts(data.products);
    } catch (e) {
      console.error('Failed to load products:', e);
    }
  };

  const handleSearch = async () => {
    if (searchQuery.length < 2) return;
    try {
      const data = await storeService.searchProducts(searchQuery);
      setSearchResults(data.results);
    } catch (e) {
      console.error('Search failed:', e);
    }
  };

  const selectedStoreName = stores.find(s => s.store_id === selectedStore)?.name || '';

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.headerRow}>
          <Text style={styles.title}>🏪 Store Guide</Text>
          <TouchableOpacity
            style={styles.scanBtn}
            onPress={() => navigation.navigate('BarcodeScanner')}
          >
            <Text style={styles.scanBtnText}>📱 Scan</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {(['stores', 'search', 'compare'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'stores' ? '🏪 Stores' : t === 'search' ? '🔍 Search' : '💰 Compare'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 60 }} />
      ) : (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* STORES TAB */}
          {tab === 'stores' && !selectedStore && (
            <View style={styles.storeGrid}>
              {stores.map((store) => (
                <TouchableOpacity
                  key={store.store_id}
                  style={styles.storeCard}
                  onPress={() => selectStore(store.store_id)}
                >
                  <Text style={styles.storeName}>{store.name}</Text>
                  <Text style={styles.storeCount}>{store.product_count} products</Text>
                  <Text style={styles.storeBrands}>{(store.brands || []).join(', ')}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {tab === 'stores' && selectedStore && (
            <>
              <TouchableOpacity onPress={() => setSelectedStore(null)}>
                <Text style={styles.backToStores}>← All Stores</Text>
              </TouchableOpacity>
              <Text style={styles.storeTitle}>{selectedStoreName}</Text>

              {products.map((product: any) => (
                <ProductRow key={product.product_id} product={product} />
              ))}
            </>
          )}

          {/* SEARCH TAB */}
          {tab === 'search' && (
            <>
              <View style={styles.searchRow}>
                <TextInput
                  style={styles.searchInput}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search products across all stores..."
                  placeholderTextColor={Colors.gray400}
                  onSubmitEditing={handleSearch}
                  returnKeyType="search"
                />
                <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
                  <Text style={styles.searchBtnText}>Go</Text>
                </TouchableOpacity>
              </View>

              {searchResults.length > 0 && (
                <>
                  <Text style={styles.resultCount}>{searchResults.length} results</Text>
                  {searchResults.map((product: any) => (
                    <ProductRow key={product.product_id} product={product} showStore />
                  ))}
                </>
              )}
            </>
          )}

          {/* COMPARE TAB */}
          {tab === 'compare' && (
            <>
              <Text style={styles.compareLabel}>Compare prices by category:</Text>
              <View style={styles.categoryGrid}>
                {categories.map((cat: any) => (
                  <TouchableOpacity
                    key={cat.category}
                    style={styles.categoryCard}
                    onPress={async () => {
                      setTab('search');
                      setSearchQuery(cat.category);
                      const data = await storeService.searchProducts(cat.category);
                      setSearchResults(data.results);
                    }}
                  >
                    <Text style={styles.categoryIcon}>{CATEGORY_ICONS[cat.category] || '🛒'}</Text>
                    <Text style={styles.categoryName}>{cat.category}</Text>
                    <Text style={styles.categoryRange}>
                      ${parseFloat(cat.min_price).toFixed(2)} – ${parseFloat(cat.max_price).toFixed(2)}
                    </Text>
                    <Text style={styles.categoryCount}>{cat.count} items</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

// ─── Product Row Component ───────────────────────────────────────────────────
function ProductRow({ product, showStore }: { product: any; showStore?: boolean }) {
  const SCORE_COLORS: Record<string, string> = { A: '#10B981', B: '#F59E0B', C: '#EF4444' };

  return (
    <View style={prStyles.row}>
      <View style={prStyles.info}>
        <Text style={prStyles.name}>{product.name}</Text>
        <Text style={prStyles.meta}>
          {showStore ? `${product.store_name} • ` : ''}{product.brand} • {product.unit}
        </Text>
        {product.aisle && <Text style={prStyles.aisle}>📍 {product.aisle}</Text>}
      </View>
      <View style={prStyles.right}>
        <Text style={prStyles.price}>${parseFloat(product.price).toFixed(2)}</Text>
        {product.nutrition_score && (
          <View style={[prStyles.badge, { backgroundColor: SCORE_COLORS[product.nutrition_score] || Colors.gray400 }]}>
            <Text style={prStyles.badgeText}>{product.nutrition_score}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const prStyles = StyleSheet.create({
  row: { flexDirection: 'row', backgroundColor: Colors.white, borderRadius: 12, padding: 14, marginBottom: 8 },
  info: { flex: 1 },
  name: { fontSize: 14, fontWeight: '600', color: Colors.gray900 },
  meta: { fontSize: 11, color: Colors.gray500, marginTop: 2 },
  aisle: { fontSize: 11, color: Colors.gray400, marginTop: 4, fontStyle: 'italic' },
  right: { alignItems: 'flex-end', justifyContent: 'center' },
  price: { fontSize: 16, fontWeight: '800', color: Colors.gray900 },
  badge: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 4 },
  badgeText: { color: Colors.white, fontWeight: '800', fontSize: 12 },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  header: { paddingHorizontal: 20, paddingTop: 12 },
  backBtn: { fontSize: 15, fontWeight: '600', color: Colors.primary, marginBottom: 8 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: '800', color: Colors.gray900 },
  scanBtn: { backgroundColor: Colors.neonGreen, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  scanBtnText: { color: Colors.white, fontWeight: '700', fontSize: 14 },

  tabRow: { flexDirection: 'row', paddingHorizontal: 20, marginTop: 12, marginBottom: 12, gap: 8 },
  tab: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: Colors.gray200 },
  tabActive: { backgroundColor: Colors.deepObsidian },
  tabText: { fontSize: 13, fontWeight: '600', color: Colors.gray600 },
  tabTextActive: { color: Colors.biometricMint },

  content: { flex: 1, paddingHorizontal: 20 },

  // Store grid
  storeGrid: { gap: 10 },
  storeCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: 16 },
  storeName: { fontSize: 18, fontWeight: '700', color: Colors.gray900 },
  storeCount: { fontSize: 12, color: Colors.primary, fontWeight: '600', marginTop: 4 },
  storeBrands: { fontSize: 11, color: Colors.gray500, marginTop: 4 },

  backToStores: { fontSize: 14, fontWeight: '600', color: Colors.primary, marginBottom: 8 },
  storeTitle: { fontSize: 20, fontWeight: '800', color: Colors.gray900, marginBottom: 16 },

  // Search
  searchRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  searchInput: {
    flex: 1, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.gray200,
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: Colors.gray900,
  },
  searchBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 18, justifyContent: 'center' },
  searchBtnText: { color: Colors.white, fontWeight: '700' },
  resultCount: { fontSize: 13, color: Colors.gray500, marginBottom: 10 },

  // Compare
  compareLabel: { fontSize: 15, fontWeight: '600', color: Colors.gray700, marginBottom: 12 },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  categoryCard: { width: '47%', backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: 14, alignItems: 'center' },
  categoryIcon: { fontSize: 28, marginBottom: 6 },
  categoryName: { fontSize: 14, fontWeight: '700', color: Colors.gray900, textTransform: 'capitalize' },
  categoryRange: { fontSize: 12, color: Colors.neonGreen, fontWeight: '600', marginTop: 4 },
  categoryCount: { fontSize: 11, color: Colors.gray500, marginTop: 2 },
});
