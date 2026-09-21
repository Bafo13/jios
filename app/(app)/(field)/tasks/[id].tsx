// ============================================================
// JIOS — SP09 & SP10: Field Task Execution & Completion
// Staff acknowledges PPE, views instructions, checks off items,
// takes completion photo(s), and submits for review.
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Spacing, Radius, TextStyles } from '../../../../src/constants/theme';
import { useTask, useTaskMutations } from '../../../../src/hooks/useTasks';
import { useStorage } from '../../../../src/hooks/useStorage';
import { useCamera } from '../../../../src/hooks/useCamera';
import { ChecklistView } from '../../../../src/components/tasks/ChecklistView';
import { VoiceRecorder } from '../../../../src/components/tasks/VoiceRecorder';
import { VoiceNotePlayer } from '../../../../src/components/tasks/VoiceNotePlayer';
import { PhotoGrid } from '../../../../src/components/tasks/PhotoGrid';
import { TaskStatusBadge } from '../../../../src/components/tasks/TaskStatusBadge';
import type { ChecklistItem } from '../../../../src/types/taskTypes';

export default function FieldTaskDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { task, isLoading, refetch } = useTask(id ?? null);
  const { acknowledgeTask, completeTask } = useTaskMutations();
  const { capturePhoto, isCapturing } = useCamera();
  const { uploadFile, isUploading } = useStorage();

  const [playingUri, setPlayingUri] = useState<string | null>(null);
  
  // Local state for execution flow
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([]);
  const [photoUris, setPhotoUris] = useState<string[]>([]);
  const [voiceUri, setVoiceUri] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize checklist when task loads
  useEffect(() => {
    if (task && checklistItems.length === 0) {
      setChecklistItems(task.checklist_items);
    }
  }, [task]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  if (!task) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Task not found.</Text>
      </View>
    );
  }

  const isNotStarted = task.status === 'not_started';
  const isExecuting = task.status === 'in_progress' || task.status === 'rework_required';
  const isDone = task.status === 'awaiting_review' || task.status === 'complete';
  const allChecked = checklistItems.every((i) => i.checked);

  // ── 1. Acknowledge (Start) ──
  const handleStart = async () => {
    try {
      await acknowledgeTask(task.id);
      await refetch();
    } catch (err: any) {
      Alert.alert('Error starting task', err.message);
    }
  };

  // ── 2. Add Photo ──
  const handleAddPhoto = async () => {
    if (!allChecked && checklistItems.length > 0) {
      Alert.alert('Checklist Incomplete', 'Please tick all quality checklist items before taking a photo.');
      return;
    }
    const result = await capturePhoto();
    if (result) {
      setPhotoUris((prev) => [...prev, result.uri]);
    }
  };

  // ── 3. Submit ──
  const handleSubmit = async () => {
    if (photoUris.length === 0) {
      Alert.alert('Photo Required', 'Please take at least one completion photo to submit this task.');
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Upload all photos
      const uploadedPhotos: string[] = [];
      for (let i = 0; i < photoUris.length; i++) {
        const pUri = photoUris[i];
        if (pUri.startsWith('http')) {
          uploadedPhotos.push(pUri);
        } else {
          const url = await uploadFile(pUri, 'task-photos', `${task.id}/`);
          if (url) uploadedPhotos.push(url);
        }
      }

      if (uploadedPhotos.length === 0) {
        throw new Error('Failed to upload photos.');
      }

      // 2. Upload voice note if exists
      let uploadedVoice: string | null = null;
      if (voiceUri) {
        if (voiceUri.startsWith('http')) {
          uploadedVoice = voiceUri;
        } else {
          uploadedVoice = await uploadFile(voiceUri, 'voice-notes', `${task.id}/`);
        }
      }

      // 3. Complete Task
      await completeTask(task.id, {
        photo_urls: uploadedPhotos,
        voice_note_url: uploadedVoice,
        checklist_items: checklistItems,
      });

      Alert.alert('Task Submitted', 'Your supervisor has been notified for review.', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (err: any) {
      Alert.alert('Submission Failed', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <TaskStatusBadge status={task.status} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.taskName}>{task.name}</Text>
        
        {/* If rework required, show supervisor's reason at the top */}
        {task.status === 'rework_required' && (
          <View style={styles.reworkAlert}>
            <Text style={styles.reworkAlertTitle}>⚠️ Rework Required</Text>
            <Text style={styles.reworkAlertDesc}>
              Supervisor returned this task. Listen to the voice note for instructions.
            </Text>
            {/* Ideally we'd pull the latest rework_event reason here from the hook */}
          </View>
        )}

        {/* Instructions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Instructions</Text>
          {task.instructions_voice_url && (
            <VoiceNotePlayer
              uri={task.instructions_voice_url}
              isPlaying={playingUri === task.instructions_voice_url}
              onPlay={setPlayingUri}
              onStop={() => setPlayingUri(null)}
              label="Supervisor instructions"
            />
          )}
          {task.instructions && (
            <Text style={styles.instructionsText}>{task.instructions}</Text>
          )}
        </View>

        {/* Not Started Flow */}
        {isNotStarted && (
          <View style={styles.startupCard}>
            <Text style={styles.startupTitle}>Morning Startup</Text>
            
            {task.ppe_required.length > 0 && (
              <View style={styles.ppeSection}>
                <Text style={styles.ppeLabel}>Required PPE:</Text>
                <View style={styles.ppeGrid}>
                  {task.ppe_required.map(ppe => (
                    <View key={ppe} style={styles.ppeChip}>
                      <Text style={styles.ppeChipText}>{ppe}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {task.acknowledgement_required && (
              <Text style={styles.ackWarning}>
                By starting this task, you acknowledge that you understand the instructions and have the required PPE.
              </Text>
            )}

            <TouchableOpacity style={styles.startBtn} onPress={handleStart}>
              <Text style={styles.startBtnText}>Acknowledge & Start</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Executing Flow */}
        {isExecuting && (
          <>
            {/* Checklist */}
            {checklistItems.length > 0 && (
              <View style={styles.section}>
                <ChecklistView
                  items={checklistItems}
                  onChange={setChecklistItems}
                  immutable // Once checked, can't uncheck (for safety compliance)
                />
              </View>
            )}

            {/* Evidence Collection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Completion Evidence</Text>
              
              <PhotoGrid
                photos={photoUris}
                referencePhoto={task.reference_photo_url}
                showComparison={!!task.reference_photo_url}
                onAddPhoto={handleAddPhoto}
                maxPhotos={5}
              />

              <View style={styles.voiceSection}>
                <VoiceRecorder
                  label="Add Note (Optional)"
                  onRecordingComplete={(uri) => setVoiceUri(uri)}
                  onDiscard={() => setVoiceUri(null)}
                />
              </View>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[
                styles.submitBtn,
                (!allChecked || photoUris.length === 0 || isSubmitting || isUploading) && styles.submitBtnDisabled,
              ]}
              onPress={handleSubmit}
              disabled={!allChecked || photoUris.length === 0 || isSubmitting || isUploading}
            >
              {isSubmitting || isUploading ? (
                <ActivityIndicator color={Colors.textInverse} />
              ) : (
                <Text style={styles.submitBtnText}>Submit Task</Text>
              )}
            </TouchableOpacity>
          </>
        )}

        {/* Done Flow */}
        {isDone && (
          <View style={styles.doneCard}>
            <Text style={styles.doneTitle}>🎉 Task Submitted</Text>
            <Text style={styles.doneDesc}>
              This task is currently being reviewed by your supervisor.
            </Text>
          </View>
        )}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, paddingTop: Spacing.safeAreaTop },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { fontSize: 15, color: Colors.textSecondary },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.screenPaddingH, paddingVertical: Spacing[3],
    borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder,
  },
  backText: { fontSize: 15, color: Colors.accent },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing.screenPaddingH, paddingTop: Spacing[4], paddingBottom: 100 },

  taskName: { ...TextStyles.h2, color: Colors.textPrimary, marginBottom: Spacing[6] },

  reworkAlert: {
    backgroundColor: Colors.errorSurface, borderRadius: Radius.md, padding: Spacing[4],
    borderWidth: 1, borderColor: Colors.error, marginBottom: Spacing[6],
  },
  reworkAlertTitle: { fontSize: 14, fontWeight: '700', color: Colors.error, marginBottom: Spacing[1] },
  reworkAlertDesc: { fontSize: 13, color: Colors.error, lineHeight: 18 },

  section: { marginBottom: Spacing[6] },
  sectionTitle: {
    fontSize: 13, fontWeight: '700', color: Colors.textTertiary, textTransform: 'uppercase',
    letterSpacing: 0.5, marginBottom: Spacing[3],
  },
  instructionsText: { fontSize: 15, color: Colors.textPrimary, lineHeight: 22, marginTop: Spacing[3] },

  startupCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing[5],
    borderWidth: 1, borderColor: Colors.surfaceBorder,
  },
  startupTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing[4] },
  ppeSection: { marginBottom: Spacing[4] },
  ppeLabel: { fontSize: 13, color: Colors.textSecondary, marginBottom: Spacing[2] },
  ppeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2] },
  ppeChip: {
    backgroundColor: Colors.warningSurface, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1],
    borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.warning,
  },
  ppeChipText: { fontSize: 12, fontWeight: '700', color: Colors.warning },
  ackWarning: { fontSize: 13, color: Colors.textSecondary, lineHeight: 18, marginBottom: Spacing[4] },
  startBtn: {
    backgroundColor: Colors.accent, borderRadius: Radius.md, height: Spacing.buttonHeight,
    justifyContent: 'center', alignItems: 'center',
  },
  startBtnText: { fontSize: 16, fontWeight: '700', color: Colors.textInverse },

  voiceSection: { marginTop: Spacing[4] },
  submitBtn: {
    backgroundColor: Colors.success, borderRadius: Radius.md, height: Spacing.buttonHeight,
    justifyContent: 'center', alignItems: 'center', marginTop: Spacing[2],
  },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { fontSize: 16, fontWeight: '700', color: Colors.textInverse },

  doneCard: {
    backgroundColor: Colors.success + '22', borderRadius: Radius.lg, padding: Spacing[5],
    alignItems: 'center',
  },
  doneTitle: { fontSize: 18, fontWeight: '700', color: Colors.success, marginBottom: Spacing[2] },
  doneDesc: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});
