import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  ScrollView, ActivityIndicator, Dimensions, Alert,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { Colors, BorderRadius } from '../constants/colors';
import { storeService } from '../services/storeService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const NUTRITION_COLORS: Record<string, string> = {
  A: '#10B981', B: '#F59E0B', C: '#EF4444', D: '#DC2626',
};

export default function BarcodeScannerScreen() {
  const navigation = useNavigation<any>();
  const [permission, requestPermission] = useCameraPermissions();
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const scanLock = useRef(false);

  if (!permission) return <View />;

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionCard}>
          <Text style={styles.permIcon}>📱</Text>
          <Text style={styles.permTitle}>Camera Access Needed</Text>
          <Text style={styles.permText}>Point your camera at a product barcode to look it up instantly.</Text>
          <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
            <Text style={styles.permBtnText}>Grant Access</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backLink}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const handleBarCodeScanned = async ({ data }: { type: string; data: string }) => {
    if (scanLock.current || loading) return;
    scanLock.current = true;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setScannedCode(data);
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await storeService.lookupBarcode(data);
      setResult(res);
    } catch (e: any) {
      if (e.message?.includes('404') || e.message?.includes('not in our database')) {
        setResult({ found: false, barcode: data });
      } else {
        setError(e.message || 'Lookup failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAddToPantry = async () => {
    if (!result?.product) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await storeService.addToPantryFromScan(result.product.product_id, 1);
      Alert.alert('Added!', `${result.product.name} added to pantry and logged to budget.`, [
        { text: 'Scan Another', onPress: resetScan },
        { text: 'Done', onPress: () => navigation.goBack() },
      ]);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to add to pantry');
    }
  };

  const resetScan = () => {
    scanLock.current = false;
    setScannedCode(null);
    setResult(null);
    setError('');
  };

  return (
    <SafeAreaView style={styles.container}>
      {!scannedCode ? (
        /* Scanner Mode */
        <View style={styles.cameraContainer}>
          <CameraView
            style={styles.camera}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39'] }}
            onBarcodeScanned={handleBarCodeScanned}
          />
          <View style={styles.overlay}>
            <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>

            <View style={styles.scanFrame}>
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />
            </View>

            <View style={styles.instructionBar}>
              <Text style={styles.instructionText}>Point at a product barcode</Text>
            </View>
          </View>
        </View>
      ) : (
        /* Result Mode */
        <ScrollView contentContainerStyle={styles.resultScroll}>
          <TouchableOpacity onPress={resetScan} style={styles.rescanBtn}>
            <Text style={styles.rescanText}>← Scan Another</Text>
          </TouchableOpacity>

          <Text style={styles.barcodeLabel}>Barcode: {scannedCode}</Text>

          {loading && (
            <View style={styles.loadingCard}>
              <ActivityIndicator size="large" color={Colors.neonGreen} />
              <Text style={styles.loadingText}>Looking up product...</Text>
            </View>
          )}

          {error && (
            <View style={styles.errorCard}>
              <Text style={styles.errorText}>⚠️ {error}</Text>
            </View>
          )}

          {result && !result.found && (
            <View style={styles.notFoundCard}>
              <Text style={styles.notFoundIcon}>🔍</Text>
              <Text style={styles.notFoundTitle}>Product Not Found</Text>
              <Text style={styles.notFoundText}>
                This barcode isn't in our database yet. You can add items to your pantry manually.
              </Text>
              <TouchableOpacity style={styles.manualBtn} onPress={() => navigation.navigate('Pantry')}>
                <Text style={styles.manualBtnText}>Add Manually</Text>
              </TouchableOpacity>
            </View>
          )}

          {result?.found && result.product && (
            <>
              {/* Product Card */}
              <View style={styles.productCard}>
                <View style={styles.productHeader}>
                  <View style={styles.productInfo}>
                    <Text style={styles.productName}>{result.product.name}</Text>
                    <Text style={styles.productBrand}>{result.product.brand} • {result.product.store_name}</Text>
                  </View>
                  <View style={[styles.nutritionBadge, { backgroundColor: NUTRITION_COLORS[result.product.nutrition_score] || Colors.gray400 }]}>
                    <Text style={styles.nutritionText}>{result.product.nutrition_score}</Text>
                  </View>
                </View>

                <View style={styles.metaRow}>
                  <MetaChip icon="💰" value={`$${result.product.price}`} label="Price" />
                  <MetaChip icon="📦" value={result.product.unit} label="Unit" />
                  <MetaChip icon="📍" value={result.product.aisle} label="Aisle" />
                  <MetaChip icon="🌍" value={`${result.product.carbon_footprint}kg`} label="CO₂" />
                </View>

                {result.product.shelf && (
                  <Text style={styles.shelfInfo}>📍 Find it: {result.product.shelf}</Text>
                )}
              </View>

              {/* Guardian Tip */}
              {result.guardian_tip && (
                <View style={styles.tipCard}>
                  <Text style={styles.tipText}>🛡️ {result.guardian_tip}</Text>
                </View>
              )}

              {/* Price Comparisons */}
              {result.price_comparisons?.length > 0 && (
                <View style={styles.compareSection}>
                  <Text style={styles.compareTitle}>Same Category at Other Stores</Text>
                  {result.price_comparisons.map((comp: any, idx: number) => (
                    <View key={idx} style={styles.compareRow}>
                      <View style={styles.compareInfo}>
                        <Text style={styles.compareName}>{comp.name}</Text>
                        <Text style={styles.compareStore}>{comp.store_name}</Text>
                      </View>
                      <Text style={[
                        styles.comparePrice,
                        comp.price < result.product.price && styles.compareCheaper,
                      ]}>
                        ${comp.price}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Actions */}
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.addBtn} onPress={handleAddToPantry}>
                  <Text style={styles.addBtnText}>Add to Pantry + Log $</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.scanAgainBtn} onPress={resetScan}>
                  <Text style={styles.scanAgainText}>Scan Again</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function MetaChip({ icon, value, label }: { icon: string; value: string; label: string }) {
  return (
    <View style={styles.metaChip}>
      <Text style={styles.metaIcon}>{icon}</Text>
      <Text style={styles.metaValue}>{value}</Text>
      <Text style={styles.metaLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.black },

  // Permission
  permissionCard: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, backgroundColor: Colors.gray50 },
  permIcon: { fontSize: 56, marginBottom: 16 },
  permTitle: { fontSize: 22, fontWeight: '700', color: Colors.gray900 },
  permText: { fontSize: 14, color: Colors.gray500, textAlign: 'center', marginTop: 8, marginBottom: 24 },
  permBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 32 },
  permBtnText: { color: Colors.white, fontWeight: '700', fontSize: 16 },
  backLink: { color: Colors.gray500, marginTop: 16 },

  // Camera
  cameraContainer: { flex: 1 },
  camera: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'space-between', alignItems: 'center', padding: 20 },
  closeBtn: { alignSelf: 'flex-start', width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  closeText: { color: Colors.white, fontSize: 18, fontWeight: '700' },

  scanFrame: { width: 250, height: 150, position: 'relative' },
  corner: { position: 'absolute', width: 30, height: 30, borderColor: Colors.neonGreen, borderWidth: 3 },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },

  instructionBar: { backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 20, paddingHorizontal: 20, paddingVertical: 10, marginBottom: 40 },
  instructionText: { color: Colors.white, fontSize: 15, fontWeight: '600' },

  // Result
  resultScroll: { backgroundColor: Colors.gray50, padding: 20, paddingBottom: 40 },
  rescanBtn: { marginBottom: 12 },
  rescanText: { fontSize: 15, fontWeight: '600', color: Colors.primary },
  barcodeLabel: { fontSize: 12, color: Colors.gray400, fontVariant: ['tabular-nums'], marginBottom: 16 },

  loadingCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.xl, padding: 32, alignItems: 'center' },
  loadingText: { fontSize: 15, color: Colors.gray700, marginTop: 12 },

  errorCard: { backgroundColor: '#FEF2F2', borderRadius: 12, padding: 16, marginBottom: 16 },
  errorText: { color: '#DC2626', fontSize: 14 },

  // Not found
  notFoundCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.xl, padding: 32, alignItems: 'center' },
  notFoundIcon: { fontSize: 48, marginBottom: 12 },
  notFoundTitle: { fontSize: 18, fontWeight: '700', color: Colors.gray900 },
  notFoundText: { fontSize: 13, color: Colors.gray500, textAlign: 'center', marginTop: 4, marginBottom: 16 },
  manualBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24 },
  manualBtnText: { color: Colors.white, fontWeight: '600' },

  // Product Card
  productCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.xl, padding: 16, marginBottom: 12 },
  productHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  productInfo: { flex: 1, marginRight: 12 },
  productName: { fontSize: 18, fontWeight: '800', color: Colors.gray900 },
  productBrand: { fontSize: 13, color: Colors.primary, fontWeight: '600', marginTop: 4 },
  nutritionBadge: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  nutritionText: { color: Colors.white, fontWeight: '800', fontSize: 16 },

  metaRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  metaChip: { flex: 1, backgroundColor: Colors.gray50, borderRadius: 10, padding: 10, alignItems: 'center' },
  metaIcon: { fontSize: 16 },
  metaValue: { fontSize: 13, fontWeight: '700', color: Colors.gray900, marginTop: 2 },
  metaLabel: { fontSize: 10, color: Colors.gray500, marginTop: 1 },

  shelfInfo: { fontSize: 13, color: Colors.gray600, marginTop: 12, fontStyle: 'italic' },

  // Tip
  tipCard: { backgroundColor: '#ECFDF5', borderRadius: 12, padding: 14, marginBottom: 12 },
  tipText: { fontSize: 13, color: '#065F46', lineHeight: 20 },

  // Price compare
  compareSection: { backgroundColor: Colors.white, borderRadius: BorderRadius.xl, padding: 16, marginBottom: 12 },
  compareTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray900, marginBottom: 10 },
  compareRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: Colors.gray100 },
  compareInfo: { flex: 1 },
  compareName: { fontSize: 13, fontWeight: '600', color: Colors.gray800 },
  compareStore: { fontSize: 11, color: Colors.gray500, marginTop: 2 },
  comparePrice: { fontSize: 15, fontWeight: '700', color: Colors.gray700 },
  compareCheaper: { color: '#10B981' },

  // Actions
  actionRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  addBtn: { flex: 1, backgroundColor: Colors.neonGreen, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  addBtnText: { color: Colors.white, fontSize: 15, fontWeight: '700' },
  scanAgainBtn: { backgroundColor: Colors.gray200, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 20, justifyContent: 'center' },
  scanAgainText: { color: Colors.gray700, fontWeight: '600' },
});
