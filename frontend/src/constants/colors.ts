export const Colors = {
  primary: '#6366F1',
  primaryLight: '#EEF2FF',
  primaryDark: '#4F46E5',
  
  deepObsidian: '#0A0A0A',
  semiTransparentCharcoal: 'rgba(30, 30, 30, 0.85)',
  biometricMint: '#A0F0D0',
  alertAmber: '#FFB347',
  guardianBlue: '#3B82F6',
  neonGreen: '#10B981',
  
  tierBasic: '#10B981',
  tierBasicLight: '#ECFDF5',
  tierStandard: '#3B82F6',
  tierStandardLight: '#EFF6FF',
  tierPremium: '#F59E0B',
  tierPremiumLight: '#FFFBEB',
  
  success: '#A0F0D0',
  successLight: '#ECFDF5',
  warning: '#FFB347',
  warningLight: '#FFFBEB',
  error: '#EF4444',
  errorLight: '#FEF2F2',
  info: '#3B82F6',
  infoLight: '#EFF6FF',
  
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
  
  background: '#FFF8F0',
  cardBackground: 'rgba(30, 30, 30, 0.85)',
  glassBackground: 'rgba(255, 255, 255, 0.05)',
  tabBar: 'rgba(25, 25, 25, 0.85)',
};

export const Typography = {
  fontFamily: 'System',
  monoFamily: 'Courier New',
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
  xxl: 28,
  full: 9999,
};
