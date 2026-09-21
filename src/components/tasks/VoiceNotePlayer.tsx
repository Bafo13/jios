// ============================================================
// JIOS — VoiceNotePlayer Component
// Playback control for existing voice notes
// One note plays at a time — caller manages global play state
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
import { formatDuration } from '../../hooks/useVoiceNote';

interface VoiceNotePlayerProps {
  uri: string;
  durationMs?: number;
  isPlaying: boolean;
  onPlay: (uri: string) => void;
  onStop: () => void;
  label?: string;
  compact?: boolean;
}

export function VoiceNotePlayer({
  uri,
  durationMs = 0,
  isPlaying,
  onPlay,
  onStop,
  label,
  compact = false,
}: VoiceNotePlayerProps) {
  const handlePress = () => {
    if (isPlaying) {
      onStop();
    } else {
      onPlay(uri);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.container, compact && styles.containerCompact]}
      onPress={handlePress}
      activeOpacity={0.8}
    >
      {/* Play/Pause button */}
      <View style={[styles.playBtn, isPlaying && styles.playBtnActive]}>
        <Text style={styles.playIcon}>{isPlaying ? '⏸' : '▶'}</Text>
      </View>

      {/* Waveform visual + label */}
      <View style={styles.middle}>
        {label && <Text style={styles.label} numberOfLines={1}>{label}</Text>}
        <WaveformBars isPlaying={isPlaying} />
      </View>

      {/* Duration */}
      <Text style={styles.duration}>{formatDuration(durationMs)}</Text>
    </TouchableOpacity>
  );
}

// Simple animated waveform bars
function WaveformBars({ isPlaying }: { isPlaying: boolean }) {
  const BAR_COUNT = 12;
  const heights = [4, 8, 12, 6, 10, 14, 8, 12, 6, 10, 8, 4];

  return (
    <View style={waveStyles.container}>
      {heights.map((h, i) => (
        <View
          key={i}
          style={[
            waveStyles.bar,
            {
              height: h,
              backgroundColor: isPlaying ? Colors.accent : Colors.textTertiary,
              opacity: isPlaying ? 1 : 0.5,
            },
          ]}
        />
      ))}
    </View>
  );
}

const waveStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 16,
  },
  bar: {
    width: 3,
    borderRadius: 2,
  },
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.lg,
    padding: Spacing[3],
    gap: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  containerCompact: {
    padding: Spacing[2],
    gap: Spacing[2],
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    backgroundColor: Colors.accentMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playBtnActive: {
    backgroundColor: Colors.accent,
  },
  playIcon: {
    fontSize: 14,
    color: Colors.textPrimary,
  },
  middle: {
    flex: 1,
    gap: Spacing[1],
  },
  label: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  duration: {
    fontSize: 12,
    color: Colors.textTertiary,
    fontWeight: '600',
    minWidth: 32,
    textAlign: 'right',
  },
});
