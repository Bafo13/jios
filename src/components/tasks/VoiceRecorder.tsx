// ============================================================
// JIOS — VoiceRecorder Component
// Record voice notes for task instructions, rework reasons, etc.
// Shows live recording indicator and elapsed timer
// Plays back recording for confirmation before submitting
// ============================================================

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { Colors, Spacing, Radius } from '../../constants/theme';
import { useVoiceNote, formatDuration } from '../../hooks/useVoiceNote';
import { VoiceNotePlayer } from './VoiceNotePlayer';

interface VoiceRecorderProps {
  onRecordingComplete: (uri: string, durationMs: number) => void;
  onDiscard?: () => void;
  label?: string;
  optional?: boolean;
}

export function VoiceRecorder({
  onRecordingComplete,
  onDiscard,
  label = 'Voice Note',
  optional = true,
}: VoiceRecorderProps) {
  const {
    uri,
    durationMs,
    isRecording,
    isPlaying,
    recordingElapsedMs,
    startRecording,
    stopRecording,
    discardRecording,
    playVoiceNote,
    stopPlayback,
  } = useVoiceNote();

  const handleStop = async () => {
    const recordedUri = await stopRecording();
    if (recordedUri) {
      onRecordingComplete(recordedUri, durationMs);
    }
  };

  const handleDiscard = async () => {
    await discardRecording();
    onDiscard?.();
  };

  // If we have a recording, show playback UI
  if (uri) {
    return (
      <View style={styles.container}>
        <Text style={styles.label}>{label}</Text>
        <VoiceNotePlayer
          uri={uri}
          durationMs={durationMs}
          isPlaying={isPlaying}
          onPlay={playVoiceNote}
          onStop={stopPlayback}
          label="Tap to preview"
        />
        <View style={styles.postRecordRow}>
          <TouchableOpacity style={styles.discardBtn} onPress={handleDiscard}>
            <Text style={styles.discardText}>🗑 Discard</Text>
          </TouchableOpacity>
          <Text style={styles.confirmHint}>Recording saved — discard to re-record</Text>
        </View>
      </View>
    );
  }

  // If recording, show live indicator
  if (isRecording) {
    return (
      <View style={styles.container}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.recordingActive}>
          <View style={styles.recordingDot} />
          <Text style={styles.recordingLabel}>Recording…</Text>
          <Text style={styles.elapsed}>{formatDuration(recordingElapsedMs)}</Text>
          <TouchableOpacity style={styles.stopBtn} onPress={handleStop}>
            <Text style={styles.stopText}>⏹ Stop</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Default: prompt to record
  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {optional && <Text style={styles.optionalLabel}>Optional</Text>}
      </View>
      <TouchableOpacity style={styles.recordBtn} onPress={startRecording} activeOpacity={0.8}>
        <View style={styles.micIcon}>
          <Text style={styles.micEmoji}>🎙</Text>
        </View>
        <View>
          <Text style={styles.recordBtnLabel}>Hold to record / tap to start</Text>
          <Text style={styles.recordBtnHint}>Voice is the primary input — preferred over typing</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing[2],
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  optionalLabel: {
    fontSize: 11,
    color: Colors.textTertiary,
    fontWeight: '500',
  },
  recordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.surfaceBorder,
    borderStyle: 'dashed',
    padding: Spacing[3],
  },
  micIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    backgroundColor: Colors.accentMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  micEmoji: {
    fontSize: 22,
  },
  recordBtnLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  recordBtnHint: {
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  recordingActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    backgroundColor: Colors.errorSurface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.error,
    padding: Spacing[3],
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: Radius.full,
    backgroundColor: Colors.error,
  },
  recordingLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.error,
    flex: 1,
  },
  elapsed: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.error,
    minWidth: 40,
    textAlign: 'right',
  },
  stopBtn: {
    backgroundColor: Colors.error,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1] + 2,
  },
  stopText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.white,
  },
  postRecordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
  },
  discardBtn: {
    paddingVertical: Spacing[1],
  },
  discardText: {
    fontSize: 13,
    color: Colors.error,
    fontWeight: '600',
  },
  confirmHint: {
    fontSize: 12,
    color: Colors.textTertiary,
    flex: 1,
  },
});
