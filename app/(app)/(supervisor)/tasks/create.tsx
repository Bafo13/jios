// ============================================================
// JIOS — D09: Create Task Screen
// All 11 task fields. Voice is primary for name + instructions.
// Template suggestion bottom sheet on task name focus.
// ============================================================

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Spacing, Radius, TextStyles } from '../../../../src/constants/theme';
import { useAuth } from '../../../../src/hooks/useAuth';
import { useTaskMutations } from '../../../../src/hooks/useTasks';
import { VoiceRecorder } from '../../../../src/components/tasks/VoiceRecorder';
import type { TaskPriority, ChecklistItem } from '../../../../src/types/taskTypes';

type Priority = TaskPriority;

const PRIORITIES: Array<{ key: Priority; label: string; colour: string }> = [
  { key: 'urgent',   label: '🔴 Urgent',   colour: Colors.error },
  { key: 'normal',   label: '🔵 Normal',   colour: Colors.info },
  { key: 'flexible', label: '🟢 Flexible', colour: Colors.success },
];

const PPE_OPTIONS = [
  'Hard Hat', 'Safety Boots', 'Hi-Vis Vest', 'Safety Glasses',
  'Gloves', 'Dust Mask', 'Hearing Protection', 'Harness',
];

export default function CreateTaskScreen() {
  const router = useRouter();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const { user } = useAuth();
  const { createTask } = useTaskMutations();

  // ── Form State ───────────────────────────────────────────────
  const [name, setName]                               = useState('');
  const [instructionsText, setInstructionsText]       = useState('');
  const [instructionsVoiceUri, setInstructionsVoiceUri] = useState<string | null>(null);
  const [priority, setPriority]                       = useState<Priority>('normal');
  const [estimatedHours, setEstimatedHours]           = useState('');
  const [acknowledgementRequired, setAcknowledgementRequired] = useState(false);
  const [deliveryDependency, setDeliveryDependency]   = useState(false);
  const [selectedPPE, setSelectedPPE]                 = useState<string[]>([]);
  const [checklistText, setChecklistText]             = useState('');
  const [checklistItems, setChecklistItems]           = useState<ChecklistItem[]>([]);
  const [isSaving, setIsSaving]                       = useState(false);

  // ── Checklist helpers ─────────────────────────────────────────
  const addChecklistItem = useCallback(() => {
    const trimmed = checklistText.trim();
    if (!trimmed) return;
    setChecklistItems((prev) => [
      ...prev,
      { id: `${Date.now()}`, item: trimmed, required: true },
    ]);
    setChecklistText('');
  }, [checklistText]);

  const removeChecklistItem = useCallback((id: string) => {
    setChecklistItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  // ── PPE toggle ────────────────────────────────────────────────
  const togglePPE = useCallback((ppe: string) => {
    setSelectedPPE((prev) =>
      prev.includes(ppe) ? prev.filter((p) => p !== ppe) : [...prev, ppe]
    );
  }, []);

  // ── Save ─────────────────────────────────────────────────────
  const handleSave = useCallback(async () => {
    if (!name.trim()) {
      Alert.alert('Task Name Required', 'Please enter a name for this task.');
      return;
    }
    if (!projectId) {
      Alert.alert('Error', 'No project selected.');
      return;
    }

    setIsSaving(true);
    try {
      await createTask({
        project_id: projectId,
        name: name.trim(),
        instructions: instructionsText || null,
        instructions_voice_url: instructionsVoiceUri,
        assigned_to: [],           // Assigned in batch-assign or inline later
        priority,
        estimated_hours: estimatedHours ? parseFloat(estimatedHours) : null,
        acknowledgement_required: acknowledgementRequired,
        ppe_required: selectedPPE,
        tools_required: [],
        checklist_items: checklistItems,
        delivery_dependency_id: null,
      });

      router.back();
    } catch (err: any) {
      console.error('[CreateTask] save error:', err);
      Alert.alert('Save Failed', err.message ?? 'Could not create task. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }, [
    name, instructionsText, instructionsVoiceUri, priority,
    estimatedHours, acknowledgementRequired, selectedPPE,
    checklistItems, projectId, createTask, router,
  ]);

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.container}>
        {/* ── Header ── */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}>New Task</Text>
          <TouchableOpacity
            style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={isSaving}
          >
            {isSaving
              ? <ActivityIndicator size="small" color={Colors.textInverse} />
              : <Text style={styles.saveBtnText}>Create</Text>
            }
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Task Name ── */}
          <View style={styles.section}>
            <Text style={styles.fieldLabel}>Task Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Install kitchen cabinets"
              placeholderTextColor={Colors.textTertiary}
              value={name}
              onChangeText={setName}
              autoFocus
            />
          </View>

          {/* ── Priority ── */}
          <View style={styles.section}>
            <Text style={styles.fieldLabel}>Priority</Text>
            <View style={styles.priorityRow}>
              {PRIORITIES.map((p) => (
                <TouchableOpacity
                  key={p.key}
                  style={[
                    styles.priorityBtn,
                    priority === p.key && { borderColor: p.colour, backgroundColor: `${p.colour}22` },
                  ]}
                  onPress={() => setPriority(p.key)}
                >
                  <Text style={[styles.priorityText, priority === p.key && { color: p.colour }]}>
                    {p.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* ── Estimated Hours ── */}
          <View style={styles.section}>
            <Text style={styles.fieldLabel}>Estimated Duration (hours)</Text>
            <TextInput
              style={[styles.input, styles.inputSm]}
              placeholder="e.g. 4"
              placeholderTextColor={Colors.textTertiary}
              value={estimatedHours}
              onChangeText={setEstimatedHours}
              keyboardType="decimal-pad"
            />
          </View>

          {/* ── Instructions (voice primary) ── */}
          <View style={styles.section}>
            <Text style={styles.fieldLabel}>Instructions</Text>
            <VoiceRecorder
              label="Voice Instructions"
              optional
              onRecordingComplete={(uri) => setInstructionsVoiceUri(uri)}
              onDiscard={() => setInstructionsVoiceUri(null)}
            />
            <Text style={styles.orDivider}>— or type below —</Text>
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              placeholder="Describe what needs to be done..."
              placeholderTextColor={Colors.textTertiary}
              value={instructionsText}
              onChangeText={setInstructionsText}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {/* ── Quality Checklist ── */}
          <View style={styles.section}>
            <Text style={styles.fieldLabel}>Quality Checklist Items</Text>
            <Text style={styles.fieldHint}>
              Staff must tick all items before submitting completion photo
            </Text>
            {checklistItems.map((item) => (
              <View key={item.id} style={styles.checklistItemRow}>
                <Text style={styles.checklistItemText}>• {item.item}</Text>
                <TouchableOpacity onPress={() => removeChecklistItem(item.id)}>
                  <Text style={styles.checklistRemove}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
            <View style={styles.checklistInputRow}>
              <TextInput
                style={[styles.input, styles.checklistInput]}
                placeholder="Add checklist item…"
                placeholderTextColor={Colors.textTertiary}
                value={checklistText}
                onChangeText={setChecklistText}
                onSubmitEditing={addChecklistItem}
                returnKeyType="done"
              />
              <TouchableOpacity style={styles.addItemBtn} onPress={addChecklistItem}>
                <Text style={styles.addItemText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ── PPE Required ── */}
          <View style={styles.section}>
            <Text style={styles.fieldLabel}>PPE Required</Text>
            <Text style={styles.fieldHint}>Shown during morning startup for this task</Text>
            <View style={styles.ppeGrid}>
              {PPE_OPTIONS.map((ppe) => (
                <TouchableOpacity
                  key={ppe}
                  style={[
                    styles.ppeChip,
                    selectedPPE.includes(ppe) && styles.ppeChipSelected,
                  ]}
                  onPress={() => togglePPE(ppe)}
                >
                  <Text style={[
                    styles.ppeChipText,
                    selectedPPE.includes(ppe) && styles.ppeChipTextSelected,
                  ]}>
                    {ppe}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* ── Acknowledgement Required ── */}
          <View style={styles.section}>
            <View style={styles.toggleRow}>
              <View style={styles.toggleTextWrap}>
                <Text style={styles.fieldLabel}>Acknowledgement Required</Text>
                <Text style={styles.fieldHint}>
                  Staff must confirm they understand before starting
                </Text>
              </View>
              <Switch
                value={acknowledgementRequired}
                onValueChange={setAcknowledgementRequired}
                trackColor={{ false: Colors.surfaceBorder, true: Colors.accentMuted }}
                thumbColor={acknowledgementRequired ? Colors.accent : Colors.textTertiary}
              />
            </View>
          </View>

          {/* ── Delivery Dependency ── */}
          <View style={styles.section}>
            <View style={styles.toggleRow}>
              <View style={styles.toggleTextWrap}>
                <Text style={styles.fieldLabel}>Delivery Dependency</Text>
                <Text style={styles.fieldHint}>
                  Task stays locked until a specified delivery is confirmed
                </Text>
              </View>
              <Switch
                value={deliveryDependency}
                onValueChange={setDeliveryDependency}
                trackColor={{ false: Colors.surfaceBorder, true: Colors.accentMuted }}
                thumbColor={deliveryDependency ? Colors.accent : Colors.textTertiary}
              />
            </View>
            {deliveryDependency && (
              <View style={styles.infoBox}>
                <Text style={styles.infoBoxText}>
                  ℹ️ Link a specific delivery after task creation from the task detail screen.
                </Text>
              </View>
            )}
          </View>

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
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
  cancelText: { fontSize: 15, color: Colors.textSecondary },
  title: { ...TextStyles.h3, color: Colors.textPrimary },
  saveBtn: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[1] + 4,
    minWidth: 70,
    alignItems: 'center',
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { fontSize: 15, fontWeight: '700', color: Colors.textInverse },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing.screenPaddingH, paddingTop: Spacing[4] },

  section: {
    marginBottom: Spacing[6],
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing[2],
  },
  fieldHint: {
    fontSize: 12,
    color: Colors.textTertiary,
    marginBottom: Spacing[2],
    lineHeight: 16,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[3],
    fontSize: 15,
    color: Colors.textPrimary,
    height: Spacing.inputHeight,
  },
  inputSm: { height: Spacing.inputHeight, width: 120 },
  inputMultiline: {
    height: 100,
    paddingTop: Spacing[3],
    textAlignVertical: 'top',
  },
  orDivider: {
    fontSize: 12,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginVertical: Spacing[2],
  },

  priorityRow: {
    flexDirection: 'row',
    gap: Spacing[2],
  },
  priorityBtn: {
    flex: 1,
    paddingVertical: Spacing[2],
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.surfaceBorder,
    alignItems: 'center',
    backgroundColor: Colors.surface,
  },
  priorityText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },

  checklistItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  checklistItemText: {
    fontSize: 14,
    color: Colors.textPrimary,
    flex: 1,
  },
  checklistRemove: {
    fontSize: 16,
    color: Colors.error,
    paddingLeft: Spacing[3],
  },
  checklistInputRow: {
    flexDirection: 'row',
    gap: Spacing[2],
    marginTop: Spacing[2],
  },
  checklistInput: { flex: 1 },
  addItemBtn: {
    backgroundColor: Colors.accentMuted,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing[3],
    justifyContent: 'center',
  },
  addItemText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.accent,
  },

  ppeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[2],
  },
  ppeChip: {
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1] + 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: Colors.surface,
  },
  ppeChipSelected: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentMuted,
  },
  ppeChipText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  ppeChipTextSelected: {
    color: Colors.accent,
    fontWeight: '700',
  },

  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[4],
  },
  toggleTextWrap: { flex: 1 },

  infoBox: {
    marginTop: Spacing[2],
    backgroundColor: Colors.infoSurface,
    borderRadius: Radius.md,
    padding: Spacing[3],
  },
  infoBoxText: {
    fontSize: 13,
    color: Colors.info,
    lineHeight: 18,
  },

  bottomSpacer: { height: Spacing[20] },
});
