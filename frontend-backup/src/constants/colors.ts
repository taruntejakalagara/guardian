export const Colors = {
  // ── Primary ──
  primary: '#6366F1',         // Indigo
  primaryLight: '#EEF2FF',
  primaryDark: '#4F46E5',

  // ── Tier colors ──
  tierBasic: '#10B981',       // Green
  tierBasicLight: '#ECFDF5',
  tierStandard: '#3B82F6',    // Blue
  tierStandardLight: '#EFF6FF',
  tierPremium: '#F59E0B',     // Amber
  tierPremiumLight: '#FFFBEB',

  // ── Status ──
  success: '#10B981',
  successLight: '#ECFDF5',
  warning: '#F59E0B',
  warningLight: '#FFFBEB',
  error: '#EF4444',
  errorLight: '#FEF2F2',
  info: '#3B82F6',
  infoLight: '#EFF6FF',

  // ── Mood / Biometric ──
  moodRecovery: '#8B5CF6',    // Purple
  moodStress: '#EF4444',      // Red
  moodSleep: '#1E40AF',       // Dark blue
  moodStrain: '#EA580C',      // Orange
  moodHRV: '#0891B2',         // Cyan
  moodRHR: '#DB2777',         // Pink

  // ── Neutrals ──
  white: '#FFFFFF',
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray900: '#111827',
  black: '#000000',

  // ── Background ──
  background: '#F9FAFB',
  cardBackground: '#FFFFFF',
  tabBar: '#FFFFFF',
};

export const Typography = {
  fontFamily: 'System',  // Falls back to platform default
  sizes: {
    xs: 10,
    sm: 12,
    base: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const BorderRadius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 9999,
};
