// ============================================================
// JIOS Design System — Spacing
// 8pt grid system — consistent throughout all 168 screens
// ============================================================

import { Platform } from 'react-native';

export const Spacing = {
  // Base scale
  px: 1,
  0.5: 2,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  9: 36,
  10: 40,
  12: 48,
  14: 56,
  16: 64,
  20: 80,
  24: 96,

  // Named semantic slots
  screenPaddingH: 16,         // horizontal screen padding
  screenPaddingV: 24,         // vertical screen padding
  safeAreaTop: Platform.OS === 'web' ? 16 : 52,            // safe area — applied ONCE at layout wrapper (spec)
  safeAreaBottom: Platform.OS === 'web' ? 0 : 34,         // safe area bottom — for devices with home indicator
  cardPadding: 16,
  cardGap: 12,
  sectionGap: 24,
  itemGap: 8,
  inputHeight: 52,            // all text inputs — touch-friendly on construction site
  buttonHeight: 52,           // primary CTAs
  buttonHeightSm: 40,
  tabBarHeight: 60,
  headerHeight: 60,
  iconSm: 16,
  iconMd: 24,
  iconLg: 32,
  iconXl: 48,
  avatarSm: 32,
  avatarMd: 44,
  avatarLg: 64,
  avatarXl: 96,
} as const;

// Border radius
export const Radius = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 20,
  '3xl': 28,
  full: 9999,
} as const;

// Shadow styles — minimal in dark UI
export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 12,
  },
} as const;

// Durations for animations
export const Duration = {
  fast: 150,
  normal: 250,
  slow: 400,
  verySlow: 600,
} as const;
