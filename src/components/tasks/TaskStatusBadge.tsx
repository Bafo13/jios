// ============================================================
// JIOS — TaskStatusBadge Component
// Coloured pill for all 7 task states
// ============================================================

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Spacing, Radius } from '../../constants/theme';
import { TASK_STATUS_CONFIG, type TaskStatus } from '../../types/taskTypes';

interface TaskStatusBadgeProps {
  status: TaskStatus | string;
  size?: 'sm' | 'md';
}

export function TaskStatusBadge({ status, size = 'md' }: TaskStatusBadgeProps) {
  const config = TASK_STATUS_CONFIG[status as TaskStatus] ?? {
    label: status,
    colour: '#5C7A6E',
    bgColour: '#1A2920',
    icon: '•',
  };

  return (
    <View style={[styles.badge, { backgroundColor: config.bgColour }, size === 'sm' && styles.badgeSm]}>
      <Text style={[styles.label, { color: config.colour }, size === 'sm' && styles.labelSm]}>
        {config.icon} {config.label}
      </Text>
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
  badgeSm: {
    paddingHorizontal: Spacing[1] + 2,
    paddingVertical: 2,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  labelSm: {
    fontSize: 10,
  },
});
