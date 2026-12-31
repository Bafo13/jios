// ============================================================
// JIOS — useVoiceNote Hook
// Record and play back voice notes for tasks, rework, snags
// Uses expo-av. One note plays at a time (per-message state).
// ============================================================

import { useState, useCallback, useRef, useEffect } from 'react';
// Graceful fallback for expo-av to prevent red screens in simulators without native modules
let Audio: any = null;
try {
  Audio = require('expo-av').Audio;
} catch (e) {
  console.warn('expo-av native module not available');
}
import { Alert } from 'react-native';

export interface VoiceNoteState {
  uri: string | null;
  durationMs: number;
  isRecording: boolean;
  isPlaying: boolean;
}

export function useVoiceNote() {
  const recording = useRef<any | null>(null);
  const sound = useRef<any | null>(null);

  const [uri, setUri] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordingElapsedMs, setRecordingElapsedMs] = useState(0);

  const elapsedTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPlayback();
      if (elapsedTimer.current) clearInterval(elapsedTimer.current);
    };
  }, []);

  // ── Recording ───────────────────────────────────────────────

  const startRecording = useCallback(async () => {
    if (!Audio) {
      Alert.alert(
        'Audio Unavailable',
        'Voice recording is not supported in this browser or device.'
      );
      return;
    }

    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        Alert.alert(
          'Microphone Permission Required',
          'JIOS needs microphone access to record voice notes.'
        );
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording: rec } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      recording.current = rec;
      setIsRecording(true);
      setRecordingElapsedMs(0);

      // Track elapsed time for display
      elapsedTimer.current = setInterval(() => {
        setRecordingElapsedMs((prev) => prev + 100);
      }, 100);
    } catch (err) {
      console.error('[useVoiceNote] start recording error:', err);
      Alert.alert('Recording Error', 'Could not start recording. Please try again.');
    }
  }, []);

  const stopRecording = useCallback(async (): Promise<string | null> => {
    if (!recording.current) return null;

    try {
      if (elapsedTimer.current) {
        clearInterval(elapsedTimer.current);
        elapsedTimer.current = null;
      }

      await recording.current.stopAndUnloadAsync();

      const status = await recording.current.getStatusAsync();
      const recordingUri = recording.current.getURI();

      recording.current = null;
      setIsRecording(false);

      if (recordingUri) {
        setUri(recordingUri);
        setDurationMs((status as any).durationMillis ?? recordingElapsedMs);
        return recordingUri;
      }

      return null;
    } catch (err) {
      console.error('[useVoiceNote] stop recording error:', err);
      return null;
    }
  }, [recordingElapsedMs]);

  const discardRecording = useCallback(async () => {
    if (recording.current) {
      try {
        await recording.current.stopAndUnloadAsync();
      } catch {}
      recording.current = null;
    }
    if (elapsedTimer.current) {
      clearInterval(elapsedTimer.current);
      elapsedTimer.current = null;
    }
    setIsRecording(false);
    setUri(null);
    setDurationMs(0);
    setRecordingElapsedMs(0);
  }, []);

  // ── Playback ────────────────────────────────────────────────

  const playVoiceNote = useCallback(async (playUri?: string) => {
    const targetUri = playUri ?? uri;
    if (!targetUri || !Audio) return;

    try {
      // Stop any current playback
      await stopPlayback();

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      const { sound: s } = await Audio.Sound.createAsync(
        { uri: targetUri },
        { shouldPlay: true }
      );

      sound.current = s;
      setIsPlaying(true);

      s.setOnPlaybackStatusUpdate((status: any) => {
        if (!status.isLoaded) return;
        if (status.didJustFinish) {
          setIsPlaying(false);
          sound.current = null;
        }
      });
    } catch (err) {
      console.error('[useVoiceNote] playback error:', err);
      setIsPlaying(false);
    }
  }, [uri]);

  const stopPlayback = useCallback(async () => {
    if (sound.current) {
      try {
        await sound.current.stopAsync();
        await sound.current.unloadAsync();
      } catch {}
      sound.current = null;
    }
    setIsPlaying(false);
  }, []);

  const reset = useCallback(() => {
    setUri(null);
    setDurationMs(0);
    setRecordingElapsedMs(0);
    setIsRecording(false);
    setIsPlaying(false);
  }, []);

  return {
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
    reset,
  };
}

// ── Format duration helper ────────────────────────────────────

export function formatDuration(ms: number): string {
  const totalSecs = Math.floor(ms / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
