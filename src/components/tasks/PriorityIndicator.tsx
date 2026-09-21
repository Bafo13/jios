// ============================================================
// JIOS — PriorityIndicator Component
// Coloured left-border indicator + label for task priority
// Urgent = red, Normal = blue, Flexible = green
// ============================================================

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Spacing, Radius } from '../../constants/theme';
import { TASK_PRIORITY_CONFIG, type TaskPriority } from '../../types/taskTypes';

interface PriorityIndicatorProps {
  priority: TaskPriority | string;
  showLabel?: boolean;
}

export function PriorityIndicator({ priority, showLabel = false }: PriorityIndicatorProps) {
  const config = TASK_PRIORITY_CONFIG[priority as TaskPriority] ?? {
    label: priority,
    colour: '#5C7A6E',
    bgColour: '#1A2920',
    icon: '•',
  };

  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: config.colour }]} />
      {showLabel && (
        <Text style={[styles.label, { color: config.colour }]}>{config.label}</Text>
      )}
    </View>
  );
}

// Priority border — used on task cards as a left-edge accent
export function PriorityBorder({ priority }: { priority: TaskPriority | string }) {
  const config = TASK_PRIORITY_CONFIG[priority as TaskPriority];
  if (!config) return null;
  return <View style={[styles.border, { backgroundColor: config.colour }]} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[1],
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: Radius.full,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  border: {
    width: 3,
    borderRadius: Radius.full,
    alignSelf: 'stretch',
  },
});
