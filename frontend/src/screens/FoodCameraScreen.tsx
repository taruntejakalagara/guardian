import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  Image, ActivityIndicator, ScrollView, Dimensions,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import { useNavigation } from '@react-navigation/native';
import { Colors, BorderRadius } from '../constants/colors';
import { recipeExtendedService } from '../services/workoutService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function FoodCameraScreen() {
  const navigation = useNavigation<any>();
  const cameraRef = useRef<any>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  if (!permission) return <View />;

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionCard}>
          <Text style={styles.permissionIcon}>📸</Text>
          <Text style={styles.permissionTitle}>Camera Access Needed</Text>
          <Text style={styles.permissionText}>
            We need camera access to recognize your food and estimate nutrition.
          </Text>
          <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
            <Text style={styles.permissionBtnText}>Grant Access</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backLink}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const takePhoto = async () => {
    if (!cameraRef.current) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const pic = await cameraRef.current.takePictureAsync({ quality: 0.7, base64: false });

      // Resize for faster upload
      const manipulated = await ImageManipulator.manipulateAsync(
        pic.uri,
        [{ resize: { width: 800 } }],
        { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
      );

      setPhoto(manipulated.uri);

      // Convert to base64
      const base64 = await FileSystem.readAsStringAsync(manipulated.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // Recognize
      setLoading(true);
      setError('');
      setResult(null);

      const data = await recipeExtendedService.recognizeFood(base64, 'image/jpeg');
      setResult(data.recognition);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      setError(e.message || 'Recognition failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const retake = () => {
    setPhoto(null);
    setResult(null);
    setError('');
  };

  return (
    <SafeAreaView style={styles.container}>
      {!photo ? (
        /* Camera View */
        <View style={styles.cameraContainer}>
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing="back"
          />
          <View style={styles.cameraOverlay}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()}>
              <Text style={styles.cancelText}>✕</Text>
            </TouchableOpacity>
            <View style={styles.frameGuide}>
              <Text style={styles.frameText}>Point at your food</Text>
            </View>
            <TouchableOpacity style={styles.shutterBtn} onPress={takePhoto}>
              <View style={styles.shutterInner} />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        /* Result View */
        <ScrollView contentContainerStyle={styles.resultScroll}>
          <Image source={{ uri: photo }} style={styles.photoPreview} />

          {loading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color={Colors.neonGreen} />
              <Text style={styles.loadingText}>Analyzing food...</Text>
            </View>
          )}

          {error && (
            <View style={styles.errorCard}>
              <Text style={styles.errorText}>⚠️ {error}</Text>
              <TouchableOpacity style={styles.retakeBtn} onPress={retake}>
                <Text style={styles.retakeBtnText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          )}

          {result && (
            <View style={styles.resultCard}>
              <Text style={styles.foodName}>{result.food_name}</Text>
              <Text style={styles.foodCuisine}>{result.cuisine} • {result.meal_type}</Text>
              <Text style={styles.confidence}>
                {Math.round((result.confidence || 0) * 100)}% confident
              </Text>

              {/* Nutrition */}
              <View style={styles.nutritionGrid}>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{result.nutrition_estimate?.calories || '—'}</Text>
                  <Text style={styles.nutritionLabel}>Calories</Text>
                </View>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{result.nutrition_estimate?.protein || '—'}g</Text>
                  <Text style={styles.nutritionLabel}>Protein</Text>
                </View>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{result.nutrition_estimate?.carbs || '—'}g</Text>
                  <Text style={styles.nutritionLabel}>Carbs</Text>
                </View>
                <View style={styles.nutritionItem}>
                  <Text style={styles.nutritionValue}>{result.nutrition_estimate?.fat || '—'}g</Text>
                  <Text style={styles.nutritionLabel}>Fat</Text>
                </View>
              </View>

              {/* Health Score */}
              <View style={styles.scoreRow}>
                <Text style={styles.scoreLabel}>Healthiness</Text>
                <View style={styles.scoreBar}>
                  <View style={[styles.scoreFill, { width: `${(result.healthiness_score || 5) * 10}%` }]} />
                </View>
                <Text style={styles.scoreValue}>{result.healthiness_score}/10</Text>
              </View>

              {/* Guardian Tip */}
              {result.guardian_tip && (
                <View style={styles.tipCard}>
                  <Text style={styles.tipText}>🛡️ {result.guardian_tip}</Text>
                </View>
              )}

              {/* Ingredients */}
              {result.ingredients_detected?.length > 0 && (
                <View style={styles.ingredientsSection}>
                  <Text style={styles.ingredientsTitle}>Detected Ingredients</Text>
                  <View style={styles.ingredientChips}>
                    {result.ingredients_detected.map((ing: string, idx: number) => (
                      <View key={idx} style={styles.chip}>
                        <Text style={styles.chipText}>{ing}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {/* Actions */}
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.logBtn} onPress={() => navigation.goBack()}>
                  <Text style={styles.logBtnText}>Log This Meal ✓</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.retakeSmall} onPress={retake}>
                  <Text style={styles.retakeSmallText}>Retake</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.black },

  // Permission
  permissionCard: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, backgroundColor: Colors.gray50 },
  permissionIcon: { fontSize: 56, marginBottom: 16 },
  permissionTitle: { fontSize: 22, fontWeight: '700', color: Colors.gray900, marginBottom: 8 },
  permissionText: { fontSize: 14, color: Colors.gray500, textAlign: 'center', marginBottom: 24 },
  permissionBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 32 },
  permissionBtnText: { color: Colors.white, fontWeight: '700', fontSize: 16 },
  backLink: { color: Colors.gray500, marginTop: 16, fontSize: 14 },

  // Camera
  cameraContainer: { flex: 1 },
  camera: { flex: 1 },
  cameraOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'space-between', padding: 20 },
  cancelBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  cancelText: { color: Colors.white, fontSize: 18, fontWeight: '700' },
  frameGuide: { alignItems: 'center' },
  frameText: { color: Colors.white, fontSize: 16, fontWeight: '600', backgroundColor: 'rgba(0,0,0,0.4)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  shutterBtn: {
    alignSelf: 'center', width: 72, height: 72, borderRadius: 36,
    borderWidth: 4, borderColor: Colors.white, justifyContent: 'center', alignItems: 'center',
    marginBottom: 20,
  },
  shutterInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.white },

  // Result
  resultScroll: { paddingBottom: 40 },
  photoPreview: { width: SCREEN_WIDTH, height: SCREEN_WIDTH * 0.75 },
  loadingOverlay: { padding: 32, alignItems: 'center', backgroundColor: Colors.gray50 },
  loadingText: { fontSize: 15, color: Colors.gray700, marginTop: 12 },

  errorCard: { margin: 16, backgroundColor: '#FEF2F2', borderRadius: 12, padding: 20, alignItems: 'center' },
  errorText: { color: '#DC2626', fontSize: 14, marginBottom: 12 },
  retakeBtn: { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
  retakeBtnText: { color: Colors.white, fontWeight: '600' },

  resultCard: { backgroundColor: Colors.gray50, padding: 20 },
  foodName: { fontSize: 24, fontWeight: '800', color: Colors.gray900 },
  foodCuisine: { fontSize: 14, color: Colors.primary, fontWeight: '600', marginTop: 4, textTransform: 'capitalize' },
  confidence: { fontSize: 12, color: Colors.gray500, marginTop: 4 },

  nutritionGrid: { flexDirection: 'row', gap: 10, marginTop: 16 },
  nutritionItem: { flex: 1, backgroundColor: Colors.white, borderRadius: 12, padding: 12, alignItems: 'center' },
  nutritionValue: { fontSize: 18, fontWeight: '800', color: Colors.gray900 },
  nutritionLabel: { fontSize: 11, color: Colors.gray500, marginTop: 2 },

  scoreRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16, gap: 8 },
  scoreLabel: { fontSize: 13, fontWeight: '600', color: Colors.gray700, width: 80 },
  scoreBar: { flex: 1, height: 8, backgroundColor: Colors.gray200, borderRadius: 4 },
  scoreFill: { height: 8, backgroundColor: Colors.neonGreen, borderRadius: 4 },
  scoreValue: { fontSize: 13, fontWeight: '700', color: Colors.gray700, width: 36 },

  tipCard: { backgroundColor: '#ECFDF5', borderRadius: 12, padding: 14, marginTop: 16 },
  tipText: { fontSize: 13, color: '#065F46', lineHeight: 20 },

  ingredientsSection: { marginTop: 16 },
  ingredientsTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray900, marginBottom: 8 },
  ingredientChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { backgroundColor: Colors.white, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: Colors.gray200 },
  chipText: { fontSize: 12, color: Colors.gray700 },

  actionRow: { flexDirection: 'row', gap: 12, marginTop: 20 },
  logBtn: { flex: 1, backgroundColor: Colors.neonGreen, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  logBtnText: { color: Colors.white, fontSize: 16, fontWeight: '700' },
  retakeSmall: { backgroundColor: Colors.gray200, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 20, justifyContent: 'center' },
  retakeSmallText: { color: Colors.gray700, fontWeight: '600' },
});
