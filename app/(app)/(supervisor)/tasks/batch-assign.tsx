// ============================================================
// JIOS — D34: Batch Task Assignment Screen
// Each selected template shown as a row with:
//   person assignment, duration, priority
// Confirm All creates all tasks simultaneously
// ============================================================

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Spacing, Radius, TextStyles } from '../../../../src/constants/theme';
import { useTaskMutations } from '../../../../src/hooks/useTasks';
import type { TaskPriority, TemplateTask, ChecklistItem } from '../../../../src/types/taskTypes';

interface DraftTask {
  templateId: string;
  name: string;
  estimatedHours: number;
  assignedName: string;
  priority: TaskPriority;
  instructions: string | null;
  ppe_items: string[];
  tools_required: string[];
  checklist_items: ChecklistItem[];
}

const PRIORITY_CYCLE: TaskPriority[] = ['normal', 'urgent', 'flexible'];
const PRIORITY_ICONS: Record<TaskPriority, string> = {
  urgent: '🔴', normal: '🔵', flexible: '🟢',
};

export default function BatchAssignScreen() {
  const router = useRouter();
  const { projectId, templateData } = useLocalSearchParams<{
    projectId: string;
    templateData: string;
  }>();
  const { batchCreateTasks } = useTaskMutations();

  const templates = templateData ? JSON.parse(templateData) as TemplateTask[] : [];

  const [drafts, setDrafts] = useState<DraftTask[]>(
    templates.map((t) => ({
      templateId: t.id,
      name: t.name,
      estimatedHours: t.estimated_hours ?? 1,
      assignedName: '',
      priority: 'normal',
      instructions: t.instructions,
      ppe_items: t.ppe_items || [],
      tools_required: t.tools_required || [],
      checklist_items: t.checklist_items || [],
    }))
  );
  const [isSaving, setIsSaving] = useState(false);

  const updateDraft = useCallback((
    index: number,
    key: keyof DraftTask,
    value: string | number | TaskPriority
  ) => {
    setDrafts((prev) => prev.map((d, i) => i === index ? { ...d, [key]: value } : d));
  }, []);

  const cyclePriority = useCallback((index: number, current: TaskPriority) => {
    const next = PRIORITY_CYCLE[(PRIORITY_CYCLE.indexOf(current) + 1) % PRIORITY_CYCLE.length];
    updateDraft(index, 'priority', next);
  }, [updateDraft]);

  const handleConfirmAll = useCallback(async () => {
    if (!projectId) return;
    setIsSaving(true);
    try {
      await batchCreateTasks(
        projectId,
        drafts.map((d) => ({
          name: d.name,
          instructions: d.instructions,
          assigned_to: [],        // Assignees set after (no user lookup in this screen yet)
          priority: d.priority,
          estimated_hours: d.estimatedHours,
          checklist_items: d.checklist_items,
          ppe_required: d.ppe_items,
          tools_required: d.tools_required,
        }))
      );
      Alert.alert(
        'Tasks Created',
        `${drafts.length} tasks have been added to the project.`,
        [{ text: 'OK', onPress: () => router.push('/(app)/(supervisor)/tasks/') }]
      );
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Could not create tasks. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }, [projectId, drafts, batchCreateTasks, router]);

  const renderItem = ({ item, index }: { item: DraftTask; index: number }) => (
    <View style={styles.taskRow}>
      {/* Task name */}
      <View style={styles.nameSection}>
        <Text style={styles.taskIndex}>{index + 1}</Text>
        <Text style={styles.taskName} numberOfLines={2}>{item.name}</Text>
      </View>

      {/* Controls row */}
      <View style={styles.controlsRow}>
        {/* Priority cycle button */}
        <TouchableOpacity
          style={styles.priorityBtn}
          onPress={() => cyclePriority(index, item.priority)}
        >
          <Text style={styles.priorityIcon}>{PRIORITY_ICONS[item.priority]}</Text>
        </TouchableOpacity>

        {/* Estimated hours */}
        <View style={styles.hoursWrap}>
          <TextInput
            style={styles.hoursInput}
            value={String(item.estimatedHours)}
            onChangeText={(v) => updateDraft(index, 'estimatedHours', parseFloat(v) || 0)}
            keyboardType="decimal-pad"
          />
          <Text style={styles.hoursLabel}>h</Text>
        </View>

        {/* Assign person (name text for now) */}
        <TextInput
          style={styles.assignInput}
          placeholder="Assign to…"
          placeholderTextColor={Colors.textTertiary}
          value={item.assignedName}
          onChangeText={(v) => updateDraft(index, 'assignedName', v)}
        />
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Batch Assign</Text>
        <Text style={styles.count}>{drafts.length} tasks</Text>
      </View>

      {/* ── Column headers ── */}
      <View style={styles.columnHeaders}>
        <Text style={styles.colLabel}>Task</Text>
        <Text style={[styles.colLabel, { width: 32 }]}>Pri</Text>
        <Text style={[styles.colLabel, { width: 48 }]}>Hours</Text>
        <Text style={styles.colLabel}>Assign</Text>
      </View>

      <FlatList
        data={drafts}
        keyExtractor={(item) => item.templateId}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        keyboardShouldPersistTaps="handled"
      />

      {/* ── Confirm All ── */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.confirmBtn, isSaving && styles.confirmBtnDisabled]}
          onPress={handleConfirmAll}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color={Colors.textInverse} />
          ) : (
            <Text style={styles.confirmBtnText}>✅ Create {drafts.length} Tasks</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: Spacing.safeAreaTop,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingVertical: Spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  backText: { fontSize: 15, color: Colors.accent },
  title: { ...TextStyles.h3, color: Colors.textPrimary },
  count: { fontSize: 14, color: Colors.textTertiary, fontWeight: '600' },

  columnHeaders: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingVertical: Spacing[2],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
    gap: Spacing[2],
  },
  colLabel: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  list: {
    paddingBottom: 120,
  },
  taskRow: {
    paddingHorizontal: Spacing.screenPaddingH,
    paddingVertical: Spacing[3],
    gap: Spacing[2],
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing[2],
  },
  taskIndex: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textTertiary,
    width: 20,
    marginTop: 2,
  },
  taskName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
    lineHeight: 20,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    paddingLeft: Spacing[5],
  },
  priorityBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  priorityIcon: { fontSize: 16 },
  hoursWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    paddingHorizontal: Spacing[2],
    height: 36,
    width: 64,
  },
  hoursInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  hoursLabel: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  assignInput: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    paddingHorizontal: Spacing[2],
    fontSize: 14,
    color: Colors.textPrimary,
    height: 36,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.surfaceBorder,
    marginHorizontal: Spacing.screenPaddingH,
  },

  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: Spacing.screenPaddingH,
    backgroundColor: Colors.surfaceElevated,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
  },
  confirmBtn: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    height: Spacing.buttonHeight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmBtnDisabled: { opacity: 0.6 },
  confirmBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textInverse,
  },
});
