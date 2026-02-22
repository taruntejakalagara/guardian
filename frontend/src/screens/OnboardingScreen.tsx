import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useDispatch } from 'react-redux';
import * as Location from 'expo-location';

import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';

// ── Guardian UI primitives ───────────────────────────────────────────────────
import Card       from '../components/ui/Card';
import Badge      from '../components/ui/Badge';
import { Heading, Subheading, MonospaceData } from '../components/ui/Typography';
import MealCard   from '../components/MealCard';

// ── Backend: import only — never rewrite ─────────────────────────────────────
import api from '../services/apiClient';

// ── Redux: mark onboarding complete so App.tsx skips this screen ─────────────
import { setOnboardingComplete } from '../store/slices/authSlice';

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════════

interface WelcomeMeal {
  id: string;
  name: string;
  cuisine: string;
  tier: 'basic' | 'standard' | 'premium';
  costPerServing: number;
  assemblyTimeMinutes: number;
  ingredients?: { name: string; isOptional?: boolean; inPantry?: boolean }[];
  reason?: string;                            // AI-generated explanation
}

// Nationality options rendered as scrollable pills
const NATIONALITIES = [
  { id: 'indian',         label: 'Indian',         flag: '🇮🇳' },
  { id: 'nigerian',       label: 'Nigerian',       flag: '🇳🇬' },
  { id: 'mexican',        label: 'Mexican',        flag: '🇲🇽' },
  { id: 'italian',        label: 'Italian',        flag: '🇮🇹' },
  { id: 'japanese',       label: 'Japanese',       flag: '🇯🇵' },
  { id: 'thai',           label: 'Thai',           flag: '🇹🇭' },
  { id: 'mediterranean',  label: 'Mediterranean',  flag: '🫒'  },
  { id: 'american',       label: 'American',       flag: '🇺🇸' },
  { id: 'korean',         label: 'Korean',         flag: '🇰🇷' },
  { id: 'chinese',        label: 'Chinese',        flag: '🇨🇳' },
];

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 1 — IDENTITY & FINANCES
// Nationality selector + monthly budget input.
// A live Badge reflects the projected saving goal as the user types.
// ═══════════════════════════════════════════════════════════════════════════════

function StepIdentity({
  nationality, setNationality,
  budget, setBudget,
  onNext,
}: {
  nationality: string;
  setNationality: (v: string) => void;
  budget: string;
  setBudget: (v: string) => void;
  onNext: () => void;
}) {
  // Saving Goal heuristic: 15 % of monthly budget, floored at $10
  const budgetNum    = parseFloat(budget) || 0;
  const savingGoal   = Math.max(budgetNum * 0.15, budgetNum > 0 ? 10 : 0);
  const goalVariant: 'success' | 'warning' | 'info' =
    savingGoal >= 60 ? 'success' : savingGoal >= 25 ? 'warning' : 'info';

  return (
    <ScrollView style={styles.stepScroll} showsVerticalScrollIndicator={false}>
      {/* Progress indicator */}
      <ProgressDots current={0} total={4} />

      <Heading style={styles.stepTitle}>Who are you?</Heading>
      <Text style={styles.stepBody}>
        Tell us your background so we can tailor meals and budget advice to your taste.
      </Text>

      {/* ── Nationality pills ── */}
      <Subheading style={styles.fieldLabel}>Your Cuisine</Subheading>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.nationalityScroll}
      >
        {NATIONALITIES.map((n) => (
          <TouchableOpacity
            key={n.id}
            style={[
              styles.nationalityPill,
              nationality === n.id && styles.nationalityPillActive,
            ]}
            onPress={() => setNationality(n.id)}
          >
            <Text style={styles.nationalityFlag}>{n.flag}</Text>
            <Text style={[
              styles.nationalityLabel,
              nationality === n.id && styles.nationalityLabelActive,
            ]}>
              {n.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* ── Monthly budget input ── */}
      <Subheading style={styles.fieldLabel}>Monthly Food Budget</Subheading>
      <View style={styles.budgetRow}>
        <Text style={styles.dollarSign}>$</Text>
        <TextInput
          style={styles.budgetInput}
          value={budget}
          onChangeText={(v) => setBudget(v.replace(/[^0-9.]/g, ''))}
          placeholder="400"
          keyboardType="decimal-pad"
          placeholderTextColor={Colors.gray400}
        />
      </View>

      {/* ── Live Saving Goal badge ── */}
      {budgetNum > 0 && (
        <Card style={styles.savingGoalCard}>
          <View style={styles.savingGoalRow}>
            <View>
              <Text style={styles.savingGoalLabel}>Projected Saving Goal</Text>
              <Text style={styles.savingGoalSub}>
                We recommend setting aside 15% of your budget as a buffer for budget-busting days.
              </Text>
            </View>
            <Badge variant={goalVariant}>
              ${savingGoal.toFixed(0)} / mo
            </Badge>
          </View>
        </Card>
      )}

      <NextButton onPress={onNext} disabled={!nationality || !budget} />
    </ScrollView>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 2 — THE BIOMETRIC HANDSHAKE
// Mock connection to WHOOP / Apple Health.
// On tap: simulates a 1.5 s handshake, then shows a Synced StatusBadge
// with a deterministic mock recovery score of 65 %.
// ═══════════════════════════════════════════════════════════════════════════════

function StepBiometrics({
  synced, setSynced,
  onNext,
}: {
  synced: boolean;
  setSynced: (v: boolean) => void;
  onNext: () => void;
}) {
  const [connecting, setConnecting] = useState(false);
  const MOCK_RECOVERY = 65;

  const handleConnect = useCallback(() => {
    setConnecting(true);
    // Simulate async device handshake
    setTimeout(() => {
      setConnecting(false);
      setSynced(true);
    }, 1800);
  }, [setSynced]);

  return (
    <ScrollView style={styles.stepScroll} showsVerticalScrollIndicator={false}>
      <ProgressDots current={1} total={4} />

      <Heading style={styles.stepTitle}>Connect Your Health</Heading>
      <Text style={styles.stepBody}>
        Link a wearable so Guardian can read your recovery, HRV, and sleep — and pick meals that actually help you heal.
      </Text>

      {/* Device card */}
      <Card style={styles.deviceCard}>
        <View style={styles.deviceRow}>
          <Text style={styles.deviceIcon}>⌚</Text>
          <View style={styles.deviceInfo}>
            <Text style={styles.deviceName}>
              {Platform.OS === 'ios' ? 'Apple Health' : 'WHOOP'}
            </Text>
            <Text style={styles.deviceSub}>
              {synced ? 'Connected · Last sync just now' : 'Tap to connect'}
            </Text>
          </View>
          {synced && <Badge variant="success">Synced</Badge>}
        </View>
      </Card>

      {/* Connect / synced state */}
      {!synced ? (
        <TouchableOpacity
          style={[styles.connectBtn, connecting && styles.connectBtnDisabled]}
          onPress={handleConnect}
          disabled={connecting}
        >
          {connecting ? (
            <View style={styles.connectBtnInner}>
              <ActivityIndicator size="small" color={Colors.white} />
              <Text style={styles.connectBtnText}>Connecting…</Text>
            </View>
          ) : (
            <Text style={styles.connectBtnText}>Connect Health Device</Text>
          )}
        </TouchableOpacity>
      ) : (
        // ── Recovery score card shown after sync ──
        <Card style={styles.recoveryCard}>
          <View style={styles.recoveryHeader}>
            <Subheading>Recovery Score</Subheading>
            <Badge variant="warning">Live</Badge>
          </View>

          {/* Gauge ring (simple arc via percentage width) */}
          <View style={styles.recoveryGaugeBg}>
            <View style={[styles.recoveryGaugeFill, { width: `${MOCK_RECOVERY}%` }]} />
          </View>

          <View style={styles.recoveryValueRow}>
            <MonospaceData style={styles.recoveryNumber}>
              {MOCK_RECOVERY}
            </MonospaceData>
            <Text style={styles.recoveryUnit}>/ 100</Text>
          </View>

          <Text style={styles.recoveryInterpretation}>
            Moderate recovery · Guardian will factor this into tonight's meal pick.
          </Text>
        </Card>
      )}

      <NextButton onPress={onNext} />
    </ScrollView>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 3 — GPS PERMISSION
// Explains the "Workplace Guardian" feature, requests location, and persists
// coordinates to the users.location_data column via apiClient.
// ═══════════════════════════════════════════════════════════════════════════════

function StepGPS({
  gpsGranted, setGpsGranted,
  onNext,
}: {
  gpsGranted: boolean;
  setGpsGranted: (v: boolean) => void;
  onNext: () => void;
}) {
  const [requesting, setRequesting] = useState(false);
  const [error, setError]           = useState<string | null>(null);

  const handleRequestGPS = useCallback(async () => {
    setRequesting(true);
    setError(null);
    try {
      // 1. Ask the OS for permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission is needed for Workplace Guardian. You can enable it in Settings.');
        setRequesting(false);
        return;
      }

      // 2. Read current position
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = pos.coords;

      // 3. Persist to backend — apiClient handles auth header automatically
      await api.put('/users/location', {
        location_data: { lat: latitude, lng: longitude },
      });

      setGpsGranted(true);
    } catch (err: any) {
      setError(err.message || 'Something went wrong. You can skip this for now.');
    } finally {
      setRequesting(false);
    }
  }, [setGpsGranted]);

  return (
    <ScrollView style={styles.stepScroll} showsVerticalScrollIndicator={false}>
      <ProgressDots current={2} total={4} />

      <Heading style={styles.stepTitle}>Workplace Guardian</Heading>
      <Text style={styles.stepBody}>
        Location helps Guardian learn your routine — when you're commuting, at the office, or unwinding at home — so it can suggest meals that fit your schedule.
      </Text>

      {/* Feature explainer card */}
      <Card style={styles.featureCard}>
        <View style={styles.featureRow}>
          <Text style={styles.featureIcon}>📍</Text>
          <View style={styles.featureText}>
            <Text style={styles.featureTitle}>Smart Location Awareness</Text>
            <Text style={styles.featureSub}>
              Guardian uses GPS to detect meal-timing windows. During your commute it will suggest quick-prep options; at home it unlocks full chef-mode recipes.
            </Text>
          </View>
        </View>

        <View style={[styles.featureRow, styles.featureRowBorder]}>
          <Text style={styles.featureIcon}>🔒</Text>
          <View style={styles.featureText}>
            <Text style={styles.featureTitle}>Privacy First</Text>
            <Text style={styles.featureSub}>
              Coordinates are stored server-side only to compute your zone. They are never shared with third parties.
            </Text>
          </View>
        </View>
      </Card>

      {/* Error feedback */}
      {error && (
        <Text style={styles.errorText}>{error}</Text>
      )}

      {/* Action */}
      {!gpsGranted ? (
        <TouchableOpacity
          style={[styles.connectBtn, requesting && styles.connectBtnDisabled]}
          onPress={handleRequestGPS}
          disabled={requesting}
        >
          {requesting ? (
            <View style={styles.connectBtnInner}>
              <ActivityIndicator size="small" color={Colors.white} />
              <Text style={styles.connectBtnText}>Requesting…</Text>
            </View>
          ) : (
            <Text style={styles.connectBtnText}>Allow Location Access</Text>
          )}
        </TouchableOpacity>
      ) : (
        <Badge variant="success" style={styles.gpsGrantedBadge}>
          ✓ Location Enabled
        </Badge>
      )}

      <NextButton onPress={onNext} label={gpsGranted ? 'Continue' : 'Skip for now'} />
    </ScrollView>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 4 — THE "AHA!" MOMENT
// Calls POST /ai/suggest with { context: 'onboarding' } so the backend can
// generate a Welcome Meal tailored to the user's time-of-day, nationality,
// and location.  The result is rendered as a MealCard before the user taps
// "Start Cooking" to land on HomeScreen.
// ═══════════════════════════════════════════════════════════════════════════════

function StepAhaMoment({
  nationality,
  onFinish,
}: {
  nationality: string;
  onFinish: () => void;
}) {
  const [meal, setMeal]       = useState<WelcomeMeal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  // Fire the AI call once on mount
  React.useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await api.post<{ welcomeMeal: WelcomeMeal }>('/ai/welcome', {
          nationality,
          context: 'onboarding',
        });
        if (!cancelled) {
          setMeal(res.data.welcomeMeal);
          setLoading(false);
        }
      } catch (err: any) {
        if (!cancelled) {
          // Graceful fallback: show a deterministic default meal
          setMeal(FALLBACK_WELCOME_MEAL);
          setLoading(false);
        }
      }
    })();

    return () => { cancelled = true; };
  }, [nationality]);

  return (
    <ScrollView style={styles.stepScroll} showsVerticalScrollIndicator={false}>
      <ProgressDots current={3} total={4} />

      <Heading style={styles.stepTitle}>Your first meal</Heading>
      <Text style={styles.stepBody}>
        Guardian picked this based on the time of day, your cuisine, and where you are right now.
      </Text>

      {/* AI-generated meal */}
      {loading ? (
        <Card style={styles.ahaMealLoading}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.ahaMealLoadingText}>Crafting your first meal…</Text>
        </Card>
      ) : meal ? (
        <View>
          {/* Reason bubble — the "why" from the AI */}
          {meal.reason && (
            <Card style={styles.reasonCard}>
              <Text style={styles.reasonIcon}>🤖</Text>
              <Text style={styles.reasonText}>{meal.reason}</Text>
            </Card>
          )}

          {/* MealCard — exact same component used on HomeScreen */}
          <View style={styles.ahaMealRow}>
            <MealCard
              recipe={meal}
              onTap={() => {/* detail nav handled post-onboarding */}}
            />
          </View>
        </View>
      ) : (
        <Text style={styles.errorText}>
          We couldn't generate a meal right now, but you'll see suggestions on the home screen.
        </Text>
      )}

      <TouchableOpacity style={styles.connectBtn} onPress={onFinish}>
        <Text style={styles.connectBtnText}>
          {meal ? 'Start Cooking →' : 'Go to Home →'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// Deterministic fallback so Step 4 never shows an empty screen even if the
// network is down or /ai/welcome hasn't been implemented yet.
const FALLBACK_WELCOME_MEAL: WelcomeMeal = {
  id:                   'welcome-fallback',
  name:                 'Spiced Lentil Bowl',
  cuisine:              'indian',
  tier:                 'basic',
  costPerServing:       4.50,
  assemblyTimeMinutes:  20,
  ingredients: [
    { name: 'Red lentils',   isOptional: false, inPantry: false },
    { name: 'Cumin',         isOptional: false, inPantry: false },
    { name: 'Coconut milk',  isOptional: true,  inPantry: false },
    { name: 'Basmati rice',  isOptional: false, inPantry: false },
  ],
  reason: 'A warm, protein-rich starter that works any time of day and keeps your budget comfortable on day one.',
};

// ═══════════════════════════════════════════════════════════════════════════════
// SHARED SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════

/** Horizontal dot row showing wizard progress. */
function ProgressDots({ current, total }: { current: number; total: number }) {
  return (
    <View style={styles.dotsRow}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            i === current && styles.dotActive,
            i < current  && styles.dotDone,
          ]}
        />
      ))}
    </View>
  );
}

/** Primary action button. Grays out when disabled. */
function NextButton({
  onPress,
  disabled = false,
  label = 'Continue',
}: {
  onPress: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <TouchableOpacity
      style={[styles.nextBtn, disabled && styles.nextBtnDisabled]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={styles.nextBtnText}>{label}</Text>
    </TouchableOpacity>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN SCREEN — wizard orchestrator
// ═══════════════════════════════════════════════════════════════════════════════

export default function OnboardingScreen({ navigation }: { navigation: any }) {
  const dispatch = useDispatch();

  // ── Shared state lifted up so steps can read each other's output ──
  const [step, setStep]             = useState(0);
  const [nationality, setNationality] = useState('');
  const [budget, setBudget]         = useState('');
  const [synced, setSynced]         = useState(false);
  const [gpsGranted, setGpsGranted] = useState(false);

  // Persist nationality + budget to backend before leaving Step 1
  const commitStep1 = useCallback(async () => {
    try {
      await api.put('/users/profile', {
        nationality,
        monthly_budget: parseFloat(budget),
      });
    } catch {
      // Non-blocking — data can be set later in Profile settings
    }
    setStep(1);
  }, [nationality, budget]);

  const handleFinish = useCallback(() => {
    dispatch(setOnboardingComplete(true));
    navigation.replace('Main');                  // jump to the tab navigator
  }, [dispatch, navigation]);

  // ── Render the current step ──
  switch (step) {
    case 0:
      return (
        <View style={styles.container}>
          <StepIdentity
            nationality={nationality}
            setNationality={setNationality}
            budget={budget}
            setBudget={setBudget}
            onNext={commitStep1}
          />
        </View>
      );
    case 1:
      return (
        <View style={styles.container}>
          <StepBiometrics
            synced={synced}
            setSynced={setSynced}
            onNext={() => setStep(2)}
          />
        </View>
      );
    case 2:
      return (
        <View style={styles.container}>
          <StepGPS
            gpsGranted={gpsGranted}
            setGpsGranted={setGpsGranted}
            onNext={() => setStep(3)}
          />
        </View>
      );
    case 3:
      return (
        <View style={styles.container}>
          <StepAhaMoment
            nationality={nationality}
            onFinish={handleFinish}
          />
        </View>
      );
    default:
      return null;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  // ── Shell ────────────────────────────────────────────────────────────────────
  container: {
    flex: 1,
    backgroundColor: Colors.background,           // gray50 #F9FAFB
  },
  stepScroll: {
    flex: 1,
    paddingHorizontal: Spacing.base,              // 16
    paddingTop: Spacing.lg + 40,                  // safe area + breathing room
    paddingBottom: Spacing.xl,                    // 24
  },

  // ── Progress dots ────────────────────────────────────────────────────────────
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.sm,                              // 8
    marginBottom: Spacing.lg,                     // 20
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.gray200,
  },
  dotActive: {
    width: 24,                                    // active dot stretches wide
    backgroundColor: Colors.primary,
  },
  dotDone: {
    backgroundColor: Colors.primary,
    opacity: 0.4,
  },

  // ── Step copy ────────────────────────────────────────────────────────────────
  stepTitle: {
    marginBottom: Spacing.xs,                     // 4
  },
  stepBody: {
    fontSize: Typography.sizes.base,              // 14
    color: Colors.gray500,
    lineHeight: Typography.sizes.base * 1.6,      // 22.4
    marginBottom: Spacing.lg,                     // 20
  },

  // ── Field labels ─────────────────────────────────────────────────────────────
  fieldLabel: {
    fontSize: Typography.sizes.sm,                // 12 — override Subheading default
    color: Colors.gray400,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing.xs,
  },

  // ── Nationality pills ────────────────────────────────────────────────────────
  nationalityScroll: {
    marginBottom: Spacing.lg,
  },
  nationalityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,                              // 4
    paddingHorizontal: Spacing.sm,                // 8
    paddingVertical: Spacing.xs,                  // 4
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.gray200,
    backgroundColor: Colors.cardBackground,
    marginRight: Spacing.xs,
  },
  nationalityPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  nationalityFlag: {
    fontSize: 18,
  },
  nationalityLabel: {
    fontSize: Typography.sizes.sm,                // 12
    color: Colors.gray600,
    fontWeight: Typography.weights.medium,
  },
  nationalityLabelActive: {
    color: Colors.white,
  },

  // ── Budget input ─────────────────────────────────────────────────────────────
  budgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.gray200,
    paddingHorizontal: Spacing.sm,
    marginBottom: Spacing.md,
  },
  dollarSign: {
    fontSize: Typography.sizes.xl,                // 20
    fontWeight: Typography.weights.bold,
    color: Colors.gray400,
    marginRight: 4,
  },
  budgetInput: {
    flex: 1,
    height: 52,
    fontSize: Typography.sizes.xl,                // 20
    fontWeight: Typography.weights.bold,
    color: Colors.gray900,
    fontFamily: 'Courier New',                    // matches MonospaceData
  },

  // ── Saving Goal card ─────────────────────────────────────────────────────────
  savingGoalCard: {
    marginBottom: Spacing.lg,
  },
  savingGoalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  savingGoalLabel: {
    fontSize: Typography.sizes.base,              // 14
    fontWeight: Typography.weights.semibold,
    color: Colors.gray900,
    marginBottom: 2,
  },
  savingGoalSub: {
    fontSize: Typography.sizes.xs,                // 10
    color: Colors.gray400,
    lineHeight: Typography.sizes.xs * 1.5,
    maxWidth: 220,
  },

  // ── Device card (Step 2) ─────────────────────────────────────────────────────
  deviceCard: {
    marginBottom: Spacing.md,
  },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  deviceIcon: {
    fontSize: 28,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.semibold,
    color: Colors.gray900,
  },
  deviceSub: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray400,
    marginTop: 2,
  },

  // ── Connect button (shared by Step 2 & 3) ────────────────────────────────────
  connectBtn: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,                  // 12
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  connectBtnDisabled: {
    opacity: 0.6,
  },
  connectBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  connectBtnText: {
    color: Colors.white,
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.semibold,
  },

  // ── Recovery card (Step 2 post-sync) ─────────────────────────────────────────
  recoveryCard: {
    marginBottom: Spacing.md,
  },
  recoveryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  recoveryGaugeBg: {
    height: 10,
    backgroundColor: Colors.gray200,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  recoveryGaugeFill: {
    height: '100%',
    backgroundColor: Colors.warning,              // amber — 65 % is "moderate"
    borderRadius: BorderRadius.full,
  },
  recoveryValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginBottom: Spacing.xs,
  },
  recoveryNumber: {
    fontSize: Typography.sizes.xxxl,              // 32 — hero number
    color: Colors.warning,
  },
  recoveryUnit: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray400,
  },
  recoveryInterpretation: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray500,
    lineHeight: Typography.sizes.sm * 1.5,
  },

  // ── GPS feature card (Step 3) ────────────────────────────────────────────────
  featureCard: {
    marginBottom: Spacing.md,
  },
  featureRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  featureRowBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.gray100,
  },
  featureIcon: {
    fontSize: 22,
    flexShrink: 0,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.gray900,
    marginBottom: 2,
  },
  featureSub: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray500,
    lineHeight: Typography.sizes.xs * 1.5,
  },

  // ── GPS granted badge ────────────────────────────────────────────────────────
  gpsGrantedBadge: {
    alignSelf: 'center',
    marginBottom: Spacing.md,
    fontSize: Typography.sizes.sm,                // slightly bigger than default badge
  },

  // ── Error text ───────────────────────────────────────────────────────────────
  errorText: {
    fontSize: Typography.sizes.sm,
    color: Colors.error,
    textAlign: 'center',
    marginBottom: Spacing.sm,
    lineHeight: Typography.sizes.sm * 1.4,
  },

  // ── Aha moment (Step 4) ──────────────────────────────────────────────────────
  ahaMealLoading: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    marginBottom: Spacing.md,
  },
  ahaMealLoadingText: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray400,
    marginTop: Spacing.sm,
  },
  reasonCard: {
    marginBottom: Spacing.sm,
    backgroundColor: Colors.infoLight,            // #EFF6FF — soft blue
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xs,
  },
  reasonIcon: {
    fontSize: 18,
    flexShrink: 0,
  },
  reasonText: {
    flex: 1,
    fontSize: Typography.sizes.sm,
    color: Colors.info,                           // #3B82F6
    lineHeight: Typography.sizes.sm * 1.5,
  },
  ahaMealRow: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
  },

  // ── Next / Continue button ───────────────────────────────────────────────────
  nextBtn: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  nextBtnDisabled: {
    borderColor: Colors.gray300,
  },
  nextBtnText: {
    fontSize: Typography.sizes.base,
    fontWeight: Typography.weights.semibold,
    color: Colors.primary,
  },
});
