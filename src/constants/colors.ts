import type { ColorValue } from 'react-native';

// ============================================================
// JIOS Design System — Colour Palette
// Brand: #0F1A16 deep forest green (from splash + app.json)
// ============================================================

export const Colors = {
  // ── Backgrounds
  background: '#0F1A16',       // deepest — app bg
  surface: '#1A2920',          // cards, sheets
  surfaceElevated: '#233529',  // elevated cards, modals
  surfaceBorder: '#2C4038',    // dividers, input borders

  // ── Brand Green
  accent: '#2ECC71',           // primary CTA, active states
  accentDark: '#27AE60',       // pressed CTA
  accentMuted: '#1A5C38',      // subtle accent tint
  accentSurface: '#0D3B22',    // accent tinted surface (e.g. selected states)

  // ── Text
  textPrimary: '#F0F4F2',      // headings, primary labels
  textSecondary: '#A8B8B0',    // sub-labels, descriptions
  textTertiary: '#5C7A6E',     // placeholders, disabled
  textInverse: '#0F1A16',      // text on accent bg

  // ── Status
  success: '#2ECC71',
  successSurface: '#0F3B22',
  warning: '#F39C12',
  warningSurface: '#3B2C0A',
  error: '#E74C3C',
  errorSurface: '#3B100A',
  info: '#3498DB',
  infoSurface: '#0A1F3B',

  // ── Notification levels (JIOS spec L1–L4)
  notifL1: '#5C7A6E',    // grey dot — silent
  notifL2: '#3498DB',    // blue — action required
  notifL3: '#F39C12',    // amber — critical
  notifL4: '#E74C3C',    // red — emergency

  // ── Attendance status colours (spec)
  attendanceGreen: '#2ECC71',
  attendanceAmber: '#F39C12',
  attendanceRed: '#E74C3C',
  attendanceWhite: '#A8B8B0',

  // ── Task priority colours
  priorityUrgent: '#E74C3C',
  priorityHigh: '#F39C12',
  priorityNormal: '#3498DB',
  priorityLow: '#5C7A6E',

  // ── Role badge colours
  roleDirector: '#9B59B6',
  roleSupervisor: '#3498DB',
  roleFieldStaff: '#2ECC71',
  roleFactory: '#F39C12',
  roleDriver: '#E67E22',

  // ── Primitives
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent' as ColorValue,
} as const;

export type ColorKey = keyof typeof Colors;
