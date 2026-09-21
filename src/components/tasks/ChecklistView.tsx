// ============================================================
// JIOS — ChecklistView Component
// Individual-item checklist for task completion
// Submit button is ABSENT (not disabled) until all items ticked
// Per spec: cannot uncheck once confirmed (for PPE checklists)
// ============================================================

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Colors, Spacing, Radius, TextStyles } from '../../constants/theme';
import type { ChecklistItem } from '../../types/taskTypes';

interface ChecklistViewProps {
  items: ChecklistItem[];
  onChange: (items: ChecklistItem[]) => void;
  immutable?: boolean;   // once checked, cannot uncheck (PPE mode)
  readOnly?: boolean;    // display only — no interaction
}

export function ChecklistView({
  items,
  onChange,
  immutable = false,
  readOnly = false,
}: ChecklistViewProps) {
  const allChecked = items.every((i) => i.checked);
  const checkedCount = items.filter((i) => i.checked).length;

  const toggle = (id: string) => {
    if (readOnly) return;
    onChange(
      items.map((item) => {
        if (item.id !== id) return item;
        // Immutable mode: only allow checking, never unchecking
        if (immutable && item.checked) return item;
        return { ...item, checked: !item.checked };
      })
    );
  };

  if (items.length === 0) {
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyText}>No checklist items defined for this task.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Progress header */}
      <View style={styles.header}>
        <Text style={styles.headerText}>Quality Checklist</Text>
        <View style={styles.progressPill}>
          <Text style={[styles.progressText, allChecked && styles.progressTextDone]}>
            {checkedCount}/{items.length}
          </Text>
        </View>
      </View>

      {/* Progress bar */}
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${items.length > 0 ? (checkedCount / items.length) * 100 : 0}%` as any,
              backgroundColor: allChecked ? Colors.success : Colors.info,
            },
          ]}
        />
      </View>

      {/* Items */}
      <View style={styles.items}>
        {items.map((item, index) => (
          <TouchableOpacity
            key={item.id}
            style={[
              styles.item,
              item.checked && styles.itemChecked,
              index < items.length - 1 && styles.itemBorder,
            ]}
            onPress={() => toggle(item.id)}
            activeOpacity={readOnly || (immutable && item.checked) ? 1 : 0.7}
          >
            {/* Checkbox */}
            <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
              {item.checked && <Text style={styles.checkmark}>✓</Text>}
            </View>

            {/* Label */}
            <View style={styles.itemTextWrap}>
              <Text style={[styles.itemText, item.checked && styles.itemTextChecked]}>
                {item.item}
              </Text>
              {item.required && !item.checked && (
                <Text style={styles.requiredLabel}>Required</Text>
              )}
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Not-all-checked notice */}
      {!allChecked && !readOnly && (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            ⓘ Tick all items before proceeding to photo step
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[3],
    paddingBottom: Spacing[2],
  },
  headerText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  progressPill: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing[2],
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  progressTextDone: {
    color: Colors.success,
  },
  progressTrack: {
    height: 3,
    backgroundColor: Colors.surfaceBorder,
    marginHorizontal: Spacing[4],
    marginBottom: Spacing[2],
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  items: {
    paddingHorizontal: Spacing[4],
  },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: Spacing[3],
    gap: Spacing[3],
  },
  itemChecked: {
    opacity: 0.7,
  },
  itemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: Radius.sm,
    borderWidth: 2,
    borderColor: Colors.surfaceBorder,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 1,
    flexShrink: 0,
  },
  checkboxChecked: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  checkmark: {
    color: Colors.textInverse,
    fontSize: 14,
    fontWeight: '800',
  },
  itemTextWrap: {
    flex: 1,
  },
  itemText: {
    fontSize: 14,
    color: Colors.textPrimary,
    lineHeight: 20,
  },
  itemTextChecked: {
    color: Colors.textTertiary,
    textDecorationLine: 'line-through',
  },
  requiredLabel: {
    fontSize: 10,
    color: Colors.warning,
    fontWeight: '600',
    marginTop: 2,
  },
  notice: {
    backgroundColor: Colors.infoSurface,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
    marginTop: Spacing[1],
  },
  noticeText: {
    fontSize: 12,
    color: Colors.info,
  },
  emptyState: {
    padding: Spacing[4],
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textTertiary,
  },
});
