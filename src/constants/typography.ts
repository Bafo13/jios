// ============================================================
// JIOS Design System — Typography
// Using system fonts (Inter / Roboto) for offline-first perf
// No Google Fonts CDN dependency — matches SA bandwidth constraints
// ============================================================

import type { TextStyle } from 'react-native';

// Font families — Inter is bundled by Expo for both platforms
export const FontFamily = {
  regular: 'System',
  medium: 'System',
  semiBold: 'System',
  bold: 'System',
  mono: 'Courier New',
} as const;

// Font weight map
export const FontWeight = {
  regular: '400' as TextStyle['fontWeight'],
  medium: '500' as TextStyle['fontWeight'],
  semiBold: '600' as TextStyle['fontWeight'],
  bold: '700' as TextStyle['fontWeight'],
  extraBold: '800' as TextStyle['fontWeight'],
} as const;

// Type scale — designed for Android 9, 2GB RAM minimum spec
export const FontSize = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 17,
  lg: 19,
  xl: 22,
  '2xl': 26,
  '3xl': 32,
  '4xl': 40,
} as const;

export const LineHeight = {
  xs: 16,
  sm: 18,
  base: 22,
  md: 24,
  lg: 28,
  xl: 30,
  '2xl': 34,
  '3xl': 40,
  '4xl': 50,
} as const;

export const LetterSpacing = {
  tight: -0.5,
  normal: 0,
  wide: 0.5,
  wider: 1,
} as const;

// Pre-built text styles for consistent usage
export const TextStyles = {
  // Display — Justin morning digest headers
  displayLg: {
    fontSize: FontSize['4xl'],
    lineHeight: LineHeight['4xl'],
    fontWeight: FontWeight.bold,
    letterSpacing: LetterSpacing.tight,
  } as TextStyle,

  displayMd: {
    fontSize: FontSize['3xl'],
    lineHeight: LineHeight['3xl'],
    fontWeight: FontWeight.bold,
    letterSpacing: LetterSpacing.tight,
  } as TextStyle,

  // Headings
  h1: {
    fontSize: FontSize['2xl'],
    lineHeight: LineHeight['2xl'],
    fontWeight: FontWeight.bold,
    letterSpacing: LetterSpacing.tight,
  } as TextStyle,

  h2: {
    fontSize: FontSize.xl,
    lineHeight: LineHeight.xl,
    fontWeight: FontWeight.semiBold,
  } as TextStyle,

  h3: {
    fontSize: FontSize.lg,
    lineHeight: LineHeight.lg,
    fontWeight: FontWeight.semiBold,
  } as TextStyle,

  h4: {
    fontSize: FontSize.md,
    lineHeight: LineHeight.md,
    fontWeight: FontWeight.semiBold,
  } as TextStyle,

  // Body
  bodyLg: {
    fontSize: FontSize.md,
    lineHeight: LineHeight.md,
    fontWeight: FontWeight.regular,
  } as TextStyle,

  body: {
    fontSize: FontSize.base,
    lineHeight: LineHeight.base,
    fontWeight: FontWeight.regular,
  } as TextStyle,

  bodySm: {
    fontSize: FontSize.sm,
    lineHeight: LineHeight.sm,
    fontWeight: FontWeight.regular,
  } as TextStyle,

  // Labels
  labelLg: {
    fontSize: FontSize.base,
    lineHeight: LineHeight.base,
    fontWeight: FontWeight.medium,
    letterSpacing: LetterSpacing.wide,
  } as TextStyle,

  label: {
    fontSize: FontSize.sm,
    lineHeight: LineHeight.sm,
    fontWeight: FontWeight.medium,
    letterSpacing: LetterSpacing.wide,
  } as TextStyle,

  labelSm: {
    fontSize: FontSize.xs,
    lineHeight: LineHeight.xs,
    fontWeight: FontWeight.medium,
    letterSpacing: LetterSpacing.wider,
    textTransform: 'uppercase',
  } as TextStyle,

  // Captions — notifications, timestamps
  caption: {
    fontSize: FontSize.xs,
    lineHeight: LineHeight.xs,
    fontWeight: FontWeight.regular,
  } as TextStyle,

  // Monospace — job numbers, QR codes
  mono: {
    fontSize: FontSize.base,
    lineHeight: LineHeight.base,
    fontFamily: FontFamily.mono,
    letterSpacing: LetterSpacing.wide,
  } as TextStyle,
} as const;
