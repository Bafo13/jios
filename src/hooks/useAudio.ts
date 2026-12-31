// ============================================================
// JIOS — useAudio Hook
// Audio recording and playback using expo-av
// ============================================================

import { useState, useCallback, useEffect } from 'react';
import { Alert } from 'react-native';
import { Audio } from 'expo-av';
import { useStorage } from './useStorage';

export function useAudio() {
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activePlayUrl, setActivePlayUrl] = useState<string | null>(null);
  const { uploadFile } = useStorage();

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recording) recording.stopAndUnloadAsync();
      if (sound) sound.unloadAsync();
    };
  }, [recording, sound]);

  const startRecording = useCallback(async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Microphone Permission', 'Permission to access microphone is required.');
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(recording);
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording', err);
    }
  }, []);

  const stopRecording = useCallback(async (): Promise<string | null> => {
    if (!recording) return null;
    setIsRecording(false);
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);

      // Upload to Supabase Storage immediately
      if (uri) {
        const url = await uploadFile(uri, 'voice_notes', 'audio');
        return url;
      }
      return null;
    } catch (err) {
      console.error('Failed to stop recording', err);
      return null;
    }
  }, [recording, uploadFile]);

  const playAudio = useCallback(async (uri: string) => {
    // If something is already playing, stop it (one at a time rule)
    if (sound) {
      await sound.stopAsync();
      await sound.unloadAsync();
    }

    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true }
      );
      setSound(newSound);
      setActivePlayUrl(uri);
      setIsPlaying(true);

      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setIsPlaying(false);
          setActivePlayUrl(null);
        }
      });
    } catch (err) {
      console.error('Failed to play audio', err);
    }
  }, [sound]);

  const stopAudio = useCallback(async () => {
    if (sound) {
      await sound.stopAsync();
      setIsPlaying(false);
      setActivePlayUrl(null);
    }
  }, [sound]);

  return {
    isRecording,
    startRecording,
    stopRecording,
    playAudio,
    stopAudio,
    isPlaying,
    activePlayUrl
  };
}
