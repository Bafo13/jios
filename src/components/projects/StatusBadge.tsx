// ============================================================
// JIOS — StatusBadge Component
// Coloured pill badge for project/task status values
// ============================================================

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, Radius } from '../../constants/theme';

type ProjectStatus =
  | 'draft'
  | 'active'
  | 'on_hold'
  | 'snag'
  | 'handover'
  | 'complete'
  | 'archived';

interface StatusBadgeProps {
  status: ProjectStatus | string;
}

const STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; text: string }
> = {
  draft:    { label: 'Draft',    bg: Colors.surfaceBorder, text: Colors.textSecondary },
  active:   { label: 'Active',   bg: Colors.accentMuted,   text: Colors.accent },
  on_hold:  { label: 'On Hold',  bg: Colors.warningSurface, text: Colors.warning },
  snag:     { label: 'Snag',     bg: '#2C1F0A',            text: '#E67E22' },
  handover: { label: 'Handover', bg: Colors.infoSurface,   text: Colors.info },
  complete: { label: 'Complete', bg: Colors.successSurface, text: Colors.success },
  archived: { label: 'Archived', bg: Colors.surfaceBorder, text: Colors.textTertiary },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    bg: Colors.surfaceBorder,
    text: Colors.textSecondary,
  };

  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Text style={[styles.label, { color: config.text }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: Spacing[2],
    paddingVertical: 3,
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
});
