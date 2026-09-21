// ============================================================
// JIOS — D10: Task Detail Screen (Supervisor)
// Full task detail with completion review flow.
// Quality review: Approve (1-tap) or Return for Rework (voice required)
// Side-by-side photo comparison when linked to factory package
// ============================================================

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  SafeAreaView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Spacing, Radius, TextStyles } from '../../../../src/constants/theme';
import { useTask, useTaskMutations } from '../../../../src/hooks/useTasks';
import { useStorage } from '../../../../src/hooks/useStorage';
import { TaskStatusBadge } from '../../../../src/components/tasks/TaskStatusBadge';
import { PriorityIndicator } from '../../../../src/components/tasks/PriorityIndicator';
import { ChecklistView } from '../../../../src/components/tasks/ChecklistView';
import { PhotoGrid } from '../../../../src/components/tasks/PhotoGrid';
import { VoiceNotePlayer } from '../../../../src/components/tasks/VoiceNotePlayer';
import { VoiceRecorder } from '../../../../src/components/tasks/VoiceRecorder';

export default function TaskDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { task, completions, reworkEvents, isLoading, refetch } = useTask(id ?? null);
  const { reviewTask } = useTaskMutations();
  const { uploadFile, isUploading } = useStorage();

  const [playingUri, setPlayingUri] = useState<string | null>(null);
  const [showReworkSheet, setShowReworkSheet] = useState(false);
  const [reworkVoiceUri, setReworkVoiceUri] = useState<string | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);

  const latestCompletion = completions[0] ?? null;

  // ── Approve task ─────────────────────────────────────────────
  const handleApprove = useCallback(() => {
    Alert.alert(
      'Approve Task',
      `Mark "${task?.name}" as complete?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          onPress: async () => {
            setIsReviewing(true);
            try {
              await reviewTask(id, 'pass');
              await refetch();
            } catch (err: any) {
              Alert.alert('Error', err.message ?? 'Could not approve task.');
            } finally {
              setIsReviewing(false);
            }
          },
        },
      ]
    );
  }, [task, id, reviewTask, refetch]);

  // ── Return for rework ─────────────────────────────────────────
  const handleRework = useCallback(async () => {
    if (!reworkVoiceUri) {
      Alert.alert('Voice Note Required', 'Please record a voice note explaining what needs to change.');
      return;
    }

    setIsReviewing(true);
    try {
      let finalVoiceUrl = reworkVoiceUri;
      if (!reworkVoiceUri.startsWith('http')) {
        const url = await uploadFile(reworkVoiceUri, 'voice-notes', `${id}/rework/`);
        if (!url) throw new Error('Failed to upload voice note.');
        finalVoiceUrl = url;
      }

      await reviewTask(id, 'rework', { voice_url: finalVoiceUrl });
      setShowReworkSheet(false);
      await refetch();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Could not return task for rework.');
    } finally {
      setIsReviewing(false);
    }
  }, [id, reworkVoiceUri, reviewTask, refetch, uploadFile]);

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

  const isAwaitingReview = task.status === 'awaiting_review';

  return (
    <View style={styles.container}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <TaskStatusBadge status={task.status} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Task name + priority ── */}
        <View style={styles.titleSection}>
          <PriorityIndicator priority={task.priority} showLabel />
          <Text style={styles.taskName}>{task.name}</Text>
          {task.rework_count > 0 && (
            <View style={styles.reworkCountBadge}>
              <Text style={styles.reworkCountText}>
                🔄 Returned {task.rework_count}x
              </Text>
            </View>
          )}
        </View>

        {/* ── Meta ── */}
        <View style={styles.metaCard}>
          {task.estimated_hours && (
            <MetaRow label="Estimated" value={`${task.estimated_hours}h`} />
          )}
          {task.due_date && (
            <MetaRow
              label="Due"
              value={new Date(task.due_date).toLocaleDateString('en-ZA', {
                day: 'numeric', month: 'short', year: 'numeric',
              })}
            />
          )}
          {task.acknowledgement_required && (
            <MetaRow label="Acknowledgement" value="Required before start" />
          )}
        </View>

        {/* ── Instructions ── */}
        {(task.instructions || task.instructions_voice_url) && (
          <Section title="Instructions">
            {task.instructions_voice_url && (
              <VoiceNotePlayer
                uri={task.instructions_voice_url}
                isPlaying={playingUri === task.instructions_voice_url}
                onPlay={(u) => setPlayingUri(u)}
                onStop={() => setPlayingUri(null)}
                label="Voice instructions"
              />
            )}
            {task.instructions && (
              <Text style={styles.bodyText}>{task.instructions}</Text>
            )}
          </Section>
        )}

        {/* ── Checklist (read-only for supervisor) ── */}
        {task.checklist_items.length > 0 && (
          <Section title="Quality Checklist">
            <ChecklistView
              items={latestCompletion?.checklist_items ?? task.checklist_items}
              onChange={() => {}}
              readOnly
            />
          </Section>
        )}

        {/* ── Latest completion ── */}
        {latestCompletion && (
          <Section title={isAwaitingReview ? '📸 Completion Evidence' : 'Completion Photo'}>
            <PhotoGrid
              photos={latestCompletion.photo_urls}
              referencePhoto={task.reference_photo_url}
              showComparison={!!task.reference_photo_url}
            />
            {latestCompletion.voice_note_url && (
              <View style={styles.voiceWrap}>
                <VoiceNotePlayer
                  uri={latestCompletion.voice_note_url}
                  isPlaying={playingUri === latestCompletion.voice_note_url}
                  onPlay={(u) => setPlayingUri(u)}
                  onStop={() => setPlayingUri(null)}
                  label="Staff voice note"
                />
              </View>
            )}
          </Section>
        )}

        {/* ── Rework history ── */}
        {reworkEvents.length > 0 && (
          <Section title="Rework History">
            {reworkEvents.map((event, i) => (
              <View key={event.id} style={styles.reworkEvent}>
                <View style={styles.reworkEventHeader}>
                  <Text style={styles.reworkEventNum}>Return #{reworkEvents.length - i}</Text>
                  <Text style={styles.reworkEventDate}>
                    {new Date(event.returned_at).toLocaleDateString('en-ZA', {
                      day: 'numeric', month: 'short',
                    })}
                  </Text>
                </View>
                {event.reason_voice_url && (
                  <VoiceNotePlayer
                    uri={event.reason_voice_url}
                    isPlaying={playingUri === event.reason_voice_url}
                    onPlay={(u) => setPlayingUri(u)}
                    onStop={() => setPlayingUri(null)}
                    label={`Supervisor note — ${event.reviewer?.first_name ?? ''}`}
                    compact
                  />
                )}
              </View>
            ))}
          </Section>
        )}

        {/* ── Review actions (awaiting_review only) ── */}
        {isAwaitingReview && (
          <View style={styles.reviewActions}>
            <Text style={styles.reviewTitle}>Review Submission</Text>
            <TouchableOpacity
              style={styles.approveBtn}
              onPress={handleApprove}
              disabled={isReviewing}
            >
              {isReviewing
                ? <ActivityIndicator size="small" color={Colors.textInverse} />
                : <Text style={styles.approveBtnText}>✅ Approve — Task Complete</Text>
              }
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.reworkBtn}
              onPress={() => setShowReworkSheet(true)}
              disabled={isReviewing}
            >
              <Text style={styles.reworkBtnText}>🔄 Return for Rework</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* ── Rework bottom sheet ── */}
      <Modal
        visible={showReworkSheet}
        animationType="slide"
        transparent
        onRequestClose={() => setShowReworkSheet(false)}
      >
        <SafeAreaView style={styles.sheetOverlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Return for Rework</Text>
            <Text style={styles.sheetHint}>
              Record a voice note explaining what needs to change. This is required and will be sent to the staff member.
            </Text>
            <View style={styles.sheetBody}>
              <VoiceRecorder
                label="Rework Reason"
                optional={false}
                onRecordingComplete={(uri) => setReworkVoiceUri(uri)}
                onDiscard={() => setReworkVoiceUri(null)}
              />
            </View>
            <View style={styles.sheetActions}>
              <TouchableOpacity
                style={styles.sheetCancelBtn}
                onPress={() => { setShowReworkSheet(false); setReworkVoiceUri(null); }}
              >
                <Text style={styles.sheetCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.sheetConfirmBtn, (!reworkVoiceUri || isReviewing || isUploading) && styles.sheetConfirmDisabled]}
                onPress={handleRework}
                disabled={!reworkVoiceUri || isReviewing || isUploading}
              >
                {isReviewing || isUploading ? (
                  <ActivityIndicator size="small" color={Colors.textInverse} />
                ) : (
                  <Text style={styles.sheetConfirmText}>Send Rework Request</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

// ── Sub-components ────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={sectionStyles.container}>
      <Text style={sectionStyles.title}>{title}</Text>
      {children}
    </View>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={metaStyles.row}>
      <Text style={metaStyles.label}>{label}</Text>
      <Text style={metaStyles.value}>{value}</Text>
    </View>
  );
}

const sectionStyles = StyleSheet.create({
  container: { marginBottom: Spacing[6] },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing[3],
  },
});

const metaStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  label: { fontSize: 13, color: Colors.textTertiary },
  value: { fontSize: 13, color: Colors.textPrimary, fontWeight: '500' },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: Spacing.safeAreaTop,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  errorText: { fontSize: 15, color: Colors.textSecondary },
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
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing[4],
  },
  titleSection: { marginBottom: Spacing[4], gap: Spacing[2] },
  taskName: { ...TextStyles.h2, color: Colors.textPrimary, lineHeight: 32 },
  reworkCountBadge: {
    backgroundColor: Colors.errorSurface,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1],
    alignSelf: 'flex-start',
  },
  reworkCountText: { fontSize: 12, color: Colors.error, fontWeight: '600' },
  metaCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    paddingHorizontal: Spacing[4],
    marginBottom: Spacing[6],
  },
  bodyText: {
    fontSize: 15,
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  voiceWrap: { marginTop: Spacing[3] },
  reworkEvent: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing[3],
    marginBottom: Spacing[3],
    gap: Spacing[2],
  },
  reworkEventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  reworkEventNum: { fontSize: 13, fontWeight: '700', color: Colors.error },
  reworkEventDate: { fontSize: 12, color: Colors.textTertiary },

  reviewActions: {
    gap: Spacing[3],
    marginBottom: Spacing[6],
    padding: Spacing[4],
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  reviewTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  approveBtn: {
    backgroundColor: Colors.success,
    borderRadius: Radius.md,
    height: Spacing.buttonHeight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  approveBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  reworkBtn: {
    backgroundColor: Colors.errorSurface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.error,
    height: Spacing.buttonHeight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reworkBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.error,
  },

  // Rework bottom sheet
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    backgroundColor: Colors.surfaceElevated,
    borderTopLeftRadius: Radius['2xl'],
    borderTopRightRadius: Radius['2xl'],
    padding: Spacing[5],
    gap: Spacing[3],
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.surfaceBorder,
    borderRadius: Radius.full,
    alignSelf: 'center',
    marginBottom: Spacing[2],
  },
  sheetTitle: { ...TextStyles.h3, color: Colors.textPrimary },
  sheetHint: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  sheetBody: { marginTop: Spacing[2] },
  sheetActions: {
    flexDirection: 'row',
    gap: Spacing[3],
    marginTop: Spacing[2],
  },
  sheetCancelBtn: {
    flex: 1,
    height: Spacing.buttonHeight,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetCancelText: { fontSize: 15, color: Colors.textSecondary, fontWeight: '600' },
  sheetConfirmBtn: {
    flex: 2,
    height: Spacing.buttonHeight,
    backgroundColor: Colors.error,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetConfirmDisabled: { opacity: 0.4 },
  sheetConfirmText: { fontSize: 15, fontWeight: '700', color: Colors.white },

  bottomSpacer: { height: Spacing[20] },
});
