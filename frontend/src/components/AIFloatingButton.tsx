import React, { useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store/store';
import { openChat, dismissAlert, loadProactiveAlerts } from '../store/slices/aiChatSlice';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';

// ─── SEVERITY COLORS ─────────────────────────────────────────────────────────
const SEVERITY_COLORS: Record<string, { bg: string; border: string; text: string; icon: string }> = {
  info:     { bg: '#EEF2FF', border: '#A5B4FC', text: '#3730A3', icon: 'ℹ️' },
  warning:  { bg: '#FEF3C7', border: '#FCD34D', text: '#92400E', icon: '⚠️' },
  critical: { bg: '#FEE2E2', border: '#FCA5A5', text: '#991B1B', icon: '🚨' },
};

// ─── ALERT BANNER (rendered at the top of a screen) ──────────────────────────
export function AIAlertBanner() {
  const dispatch = useDispatch<AppDispatch>();
  const { alerts } = useSelector((state: RootState) => state.aiChat);

  // Load alerts when this component mounts (i.e., when the screen is visible)
  useEffect(() => {
    dispatch(loadProactiveAlerts());
  }, [dispatch]);

  if (alerts.length === 0) return null;

  // Show only the most severe alert
  const priorityOrder = ['critical', 'warning', 'info'];
  const topAlert = [...alerts].sort(
    (a, b) => priorityOrder.indexOf(a.severity) - priorityOrder.indexOf(b.severity)
  )[0];

  const colors = SEVERITY_COLORS[topAlert.severity] || SEVERITY_COLORS.info;

  return (
    <View style={[styles.alertBanner, { backgroundColor: colors.bg, borderColor: colors.border }]}>
      <View style={styles.alertContent}>
        <Text style={styles.alertIcon}>{colors.icon}</Text>
        <View style={styles.alertText}>
          <Text style={[styles.alertTitle, { color: colors.text }]}>{topAlert.title}</Text>
          <Text style={[styles.alertMessage, { color: colors.text }]}>{topAlert.message}</Text>
        </View>
      </View>
      <TouchableOpacity
        onPress={() => dispatch(dismissAlert(alerts.indexOf(topAlert)))}
        style={styles.alertDismiss}
      >
        <Text style={[styles.alertDismissText, { color: colors.text }]}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── FLOATING AI BUTTON ──────────────────────────────────────────────────────
export function FloatingAIButton() {
  const dispatch = useDispatch<AppDispatch>();
  const { alerts } = useSelector((state: RootState) => state.aiChat);

  return (
    <TouchableOpacity
      style={styles.floatBtn}
      onPress={() => dispatch(openChat())}
      activeOpacity={0.8}
    >
      <Text style={styles.floatBtnIcon}>🤖</Text>
      {alerts.length > 0 && (
        <View style={styles.floatBadge}>
          <Text style={styles.floatBadgeText}>{Math.min(alerts.length, 9)}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  // Alert Banner
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    borderBottomWidth: 1,
    marginBottom: 0,
  },
  alertContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  alertIcon: {
    fontSize: 18,
    marginTop: 2,
  },
  alertText: {
    flex: 1,
  },
  alertTitle: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
  },
  alertMessage: {
    fontSize: Typography.sizes.xs,
    marginTop: 2,
  },
  alertDismiss: {
    paddingLeft: Spacing.sm,
    paddingTop: 2,
  },
  alertDismissText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
  },

  // Floating button
  floatBtn: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    // Shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
    zIndex: 100,
  },
  floatBtnIcon: {
    fontSize: 26,
  },
  floatBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  floatBadgeText: {
    fontSize: 11,
    color: '#fff',
    fontWeight: Typography.weights.bold,
  },
});
