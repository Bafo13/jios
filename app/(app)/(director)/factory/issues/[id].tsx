import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Image, ActivityIndicator, Alert
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../../src/constants/theme';
import { supabase } from '../../../../../src/lib/supabase';
import { useAudio } from '../../../../../src/hooks/useAudio';

export default function DrawingIssueResolutionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { startRecording, stopRecording, playAudio, isRecording, isPlaying, activePlayUrl } = useAudio();

  const [issue, setIssue] = useState<any>(null);
  const [fetching, setFetching] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resolutionVoiceUrl, setResolutionVoiceUrl] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('drawing_issues')
        .select('*, reported_by_profile:users!reported_by(first_name, last_name)')
        .eq('id', id)
        .single();
      setIssue(data);
      setFetching(false);
    })();
  }, [id]);

  const handleRecord = async () => {
    if (isRecording) {
      const url = await stopRecording();
      if (url) setResolutionVoiceUrl(url);
    } else {
      await startRecording();
    }
  };

  const handleResolve = async () => {
    if (!resolutionVoiceUrl) {
      Alert.alert('Voice Note Required', 'Please record a resolution voice note before marking as resolved.');
      return;
    }
    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('drawing_issues')
        .update({
          status: 'resolved',
          resolved_at: new Date().toISOString(),
          resolution_voice_url: resolutionVoiceUrl,
          resolved_by_drawing_manager: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;
      Alert.alert('Issue Resolved', 'The drawing issue has been marked as resolved.', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (fetching) {
    return <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}><ActivityIndicator color={Colors.accent} size="large" /></View>;
  }

  if (!issue) {
    return <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}><Text style={{ color: Colors.textTertiary }}>Issue not found.</Text></View>;
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Issue Detail */}
        <View style={styles.issueCard}>
          <Text style={styles.statusBadge}>{issue.status.toUpperCase()}</Text>
          <Text style={styles.description}>{issue.description}</Text>
          <Text style={styles.reporter}>Reported by {issue.reported_by_profile?.first_name} {issue.reported_by_profile?.last_name}</Text>

          {/* Original Voice Note */}
          {issue.voice_note_url && (
            <TouchableOpacity style={styles.voiceBtn} onPress={() =>
              isPlaying && activePlayUrl === issue.voice_note_url ? undefined : playAudio(issue.voice_note_url)
            }>
              <Text style={styles.voiceBtnText}>
                {isPlaying && activePlayUrl === issue.voice_note_url ? '⏹ Playing...' : '▶️ Play Reporter Voice Note'}
              </Text>
            </TouchableOpacity>
          )}

          {/* Issue Photos */}
          {issue.photo_urls?.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photoRow}>
              {issue.photo_urls.map((uri: string, i: number) => (
                <Image key={i} source={{ uri }} style={styles.photo} />
              ))}
            </ScrollView>
          )}
        </View>

        {/* Resolution Section */}
        {issue.status === 'open' && (
          <View style={styles.resolutionCard}>
            <Text style={styles.resolutionTitle}>Resolution</Text>
            <Text style={styles.resolutionSubtitle}>Record a voice note explaining the resolution.</Text>

            <TouchableOpacity
              style={[styles.micBtn, isRecording && styles.micBtnActive]}
              onPress={handleRecord}
            >
              <Text style={styles.micIcon}>{isRecording ? '⏹️ Stop Recording' : '🎙️ Record Resolution'}</Text>
            </TouchableOpacity>

            {resolutionVoiceUrl && (
              <TouchableOpacity
                style={styles.voiceBtn}
                onPress={() => playAudio(resolutionVoiceUrl)}
              >
                <Text style={styles.voiceBtnText}>
                  {isPlaying && activePlayUrl === resolutionVoiceUrl ? '⏹ Playing...' : '▶️ Play Your Recording'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>

      {issue.status === 'open' && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.resolveBtn, !resolutionVoiceUrl && { opacity: 0.5 }]}
            onPress={handleResolve}
            disabled={isSubmitting || !resolutionVoiceUrl}
          >
            {isSubmitting ? <ActivityIndicator color={Colors.textInverse} /> : (
              <Text style={styles.resolveBtnText}>Mark as Resolved</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.screenPaddingH, paddingBottom: 40 },
  issueCard: { backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder, padding: Spacing[4], marginBottom: Spacing[4], gap: Spacing[3] },
  statusBadge: { ...TextStyles.caption, color: Colors.error, fontWeight: '700', letterSpacing: 1 },
  description: { ...TextStyles.body, color: Colors.textPrimary, lineHeight: 24 },
  reporter: { ...TextStyles.caption, color: Colors.textSecondary },
  voiceBtn: { backgroundColor: Colors.accentSurface, padding: Spacing[3], borderRadius: Radius.sm },
  voiceBtnText: { ...TextStyles.body, color: Colors.accent, fontWeight: '600', textAlign: 'center' },
  photoRow: { marginTop: Spacing[2] },
  photo: { width: 140, height: 100, borderRadius: Radius.md, marginRight: Spacing[2] },
  resolutionCard: { backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder, padding: Spacing[4], gap: Spacing[3] },
  resolutionTitle: { ...TextStyles.h2, color: Colors.textPrimary },
  resolutionSubtitle: { ...TextStyles.body, color: Colors.textSecondary },
  micBtn: { backgroundColor: Colors.surfaceElevated, padding: Spacing[4], borderRadius: Radius.md, alignItems: 'center' },
  micBtnActive: { backgroundColor: Colors.errorSurface },
  micIcon: { ...TextStyles.body, color: Colors.textPrimary, fontWeight: '600' },
  footer: { padding: Spacing.screenPaddingH, paddingBottom: Spacing.safeAreaBottom + Spacing[4], backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.surfaceBorder },
  resolveBtn: { backgroundColor: Colors.success, paddingVertical: Spacing[4], borderRadius: Radius.md, alignItems: 'center' },
  resolveBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
});
