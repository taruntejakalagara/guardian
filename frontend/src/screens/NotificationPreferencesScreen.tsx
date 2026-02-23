import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, Switch, ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors, BorderRadius } from '../constants/colors';
import api from '../services/apiClient';

const TOGGLE_OPTIONS = [
  { key: 'meal_reminders', icon: '🍽️', label: 'Meal Reminders', desc: 'Nudge when you haven\'t eaten' },
  { key: 'budget_alerts', icon: '💰', label: 'Budget Alerts', desc: 'Warn when spending exceeds 80%' },
  { key: 'pantry_expiry', icon: '🥫', label: 'Pantry Expiry', desc: 'Items expiring within 24h' },
  { key: 'workout_reminders', icon: '💪', label: 'Workout Reminders', desc: 'Scheduled workout today' },
  { key: 'health_nudges', icon: '😴', label: 'Health Nudges', desc: 'Low recovery, rest suggestions' },
  { key: 'streak_alerts', icon: '🔥', label: 'Streak Alerts', desc: 'Don\'t break your streak' },
  { key: 'achievement_alerts', icon: '🏆', label: 'Achievement Alerts', desc: 'Close to unlocking badges' },
  { key: 'hydration_reminders', icon: '💧', label: 'Hydration', desc: 'Stay on top of water goal' },
];

const QUIET_PRESETS = [
  { label: '10pm – 7am', start: '22:00', end: '07:00' },
  { label: '11pm – 8am', start: '23:00', end: '08:00' },
  { label: '9pm – 6am', start: '21:00', end: '06:00' },
  { label: 'None', start: null, end: null },
];

export default function NotificationPreferencesScreen() {
  const navigation = useNavigation<any>();
  const [prefs, setPrefs] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      const res = await api.get('/notifications/preferences');
      setPrefs(res.data);
    } catch (e) {
      console.error('Failed to load notification prefs:', e);
    } finally {
      setLoading(false);
    }
  };

  const togglePref = async (key: string, value: boolean) => {
    const updated = { ...prefs, [key]: value };
    setPrefs(updated);

    try {
      setSaving(true);
      await api.put('/notifications/preferences', { [key]: value });
    } catch (e) {
      // Revert on failure
      setPrefs({ ...prefs, [key]: !value });
      console.error('Failed to save preference:', e);
    } finally {
      setSaving(false);
    }
  };

  const setQuietHours = async (start: string | null, end: string | null) => {
    const updated = { ...prefs, quiet_hours_start: start || '22:00', quiet_hours_end: end || '07:00' };
    setPrefs(updated);

    try {
      await api.put('/notifications/preferences', {
        quiet_hours_start: start || '22:00',
        quiet_hours_end: end || '07:00',
      });
    } catch (e) {
      console.error('Failed to update quiet hours:', e);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 100 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>🔔 Notifications</Text>
        <Text style={styles.subtitle}>Choose which nudges you want from your Guardian</Text>

        {/* Toggle List */}
        <View style={styles.section}>
          {TOGGLE_OPTIONS.map((opt) => (
            <View key={opt.key} style={styles.toggleRow}>
              <Text style={styles.toggleIcon}>{opt.icon}</Text>
              <View style={styles.toggleInfo}>
                <Text style={styles.toggleLabel}>{opt.label}</Text>
                <Text style={styles.toggleDesc}>{opt.desc}</Text>
              </View>
              <Switch
                value={prefs[opt.key] !== false}
                onValueChange={(v) => togglePref(opt.key, v)}
                trackColor={{ false: Colors.gray300, true: Colors.neonGreen }}
                thumbColor={Colors.white}
              />
            </View>
          ))}
        </View>

        {/* Quiet Hours */}
        <Text style={styles.sectionTitle}>Quiet Hours</Text>
        <Text style={styles.sectionDesc}>No notifications during these hours</Text>
        <View style={styles.quietGrid}>
          {QUIET_PRESETS.map((preset) => {
            const isSelected =
              (prefs.quiet_hours_start === preset.start && prefs.quiet_hours_end === preset.end) ||
              (preset.start === null && !prefs.quiet_hours_start);

            return (
              <TouchableOpacity
                key={preset.label}
                style={[styles.quietChip, isSelected && styles.quietChipSelected]}
                onPress={() => setQuietHours(preset.start, preset.end)}
              >
                <Text style={[styles.quietText, isSelected && styles.quietTextSelected]}>
                  {preset.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {saving && (
          <Text style={styles.savingText}>Saving...</Text>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  scroll: { paddingHorizontal: 20, paddingTop: 16 },
  backBtn: { fontSize: 15, fontWeight: '600', color: Colors.primary, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '800', color: Colors.gray900 },
  subtitle: { fontSize: 14, color: Colors.gray500, marginTop: 4, marginBottom: 20 },

  section: { backgroundColor: Colors.white, borderRadius: BorderRadius.xl, overflow: 'hidden', marginBottom: 24 },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16,
    borderBottomWidth: 1, borderBottomColor: Colors.gray100,
  },
  toggleIcon: { fontSize: 20, marginRight: 12, width: 28 },
  toggleInfo: { flex: 1 },
  toggleLabel: { fontSize: 14, fontWeight: '600', color: Colors.gray800 },
  toggleDesc: { fontSize: 11, color: Colors.gray500, marginTop: 2 },

  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.gray900, marginBottom: 4 },
  sectionDesc: { fontSize: 13, color: Colors.gray500, marginBottom: 12 },

  quietGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quietChip: {
    backgroundColor: Colors.white, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10,
    borderWidth: 2, borderColor: Colors.gray200,
  },
  quietChipSelected: { borderColor: Colors.primary, backgroundColor: '#EEF2FF' },
  quietText: { fontSize: 13, fontWeight: '600', color: Colors.gray600 },
  quietTextSelected: { color: Colors.primary },

  savingText: { color: Colors.gray500, fontSize: 12, textAlign: 'center', marginTop: 12 },
});
