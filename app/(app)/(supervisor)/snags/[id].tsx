// ============================================================
// JIOS — D13: Snag Detail Screen (Supervisor)
// Review a snag, see fixing history, and close it when resolved.
// ============================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Spacing, Radius, TextStyles } from '../../../../src/constants/theme';
import { useSnag, useSnagMutations } from '../../../../src/hooks/useSnags';
import { SNAG_STATUS_CONFIG, SNAG_SEVERITY_CONFIG } from '../../../../src/types/taskTypes';
import { VoiceNotePlayer } from '../../../../src/components/tasks/VoiceNotePlayer';

export default function SnagDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { snag, isLoading, refetch } = useSnag(id ?? null);
  const { updateSnag } = useSnagMutations();

  const [playingUri, setPlayingUri] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  if (!snag) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Snag not found.</Text>
      </View>
    );
  }

  const statusConfig = SNAG_STATUS_CONFIG[snag.status];
  const severityConfig = SNAG_SEVERITY_CONFIG[snag.severity];

  const handleClose = () => {
    Alert.alert('Close Snag', 'Are you sure this issue has been resolved?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Close Snag',
        onPress: async () => {
          setIsClosing(true);
          try {
            await updateSnag(snag.id, { status: 'closed' });
            await refetch();
          } catch (err: any) {
            Alert.alert('Error', err.message);
          } finally {
            setIsClosing(false);
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Snag Detail</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {/* ── Status & Severity ── */}
        <View style={styles.badgeRow}>
          <View style={[styles.badge, { backgroundColor: statusConfig.bgColour }]}>
            <Text style={[styles.badgeText, { color: statusConfig.colour }]}>
              Status: {statusConfig.label}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: `${severityConfig.colour}22` }]}>
            <Text style={[styles.badgeText, { color: severityConfig.colour }]}>
              {severityConfig.icon} {severityConfig.label}
            </Text>
          </View>
        </View>

        {/* ── Evidence ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Defect Evidence</Text>
          {snag.photo_url ? (
            <Image source={{ uri: snag.photo_url }} style={styles.photo} />
          ) : (
            <View style={styles.noPhoto}>
              <Text style={styles.noPhotoText}>No photo provided</Text>
            </View>
          )}

          {snag.voice_note_url && (
            <View style={styles.voiceWrap}>
              <VoiceNotePlayer
                uri={snag.voice_note_url}
                isPlaying={playingUri === snag.voice_note_url}
                onPlay={(u) => setPlayingUri(u)}
                onStop={() => setPlayingUri(null)}
                label="Voice Description"
              />
            </View>
          )}
          {snag.description && (
            <Text style={styles.description}>{snag.description}</Text>
          )}
        </View>

        {/* ── Resolution Proof (if fixed) ── */}
        {snag.status === 'fixed' && snag.fix_photo_url && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Fix Evidence (by Staff)</Text>
            <Image source={{ uri: snag.fix_photo_url }} style={styles.photo} />
            {snag.fix_voice_url && (
              <View style={styles.voiceWrap}>
                <VoiceNotePlayer
                  uri={snag.fix_voice_url}
                  isPlaying={playingUri === snag.fix_voice_url}
                  onPlay={(u) => setPlayingUri(u)}
                  onStop={() => setPlayingUri(null)}
                  label="Fix Explanation"
                />
              </View>
            )}
          </View>
        )}

        {/* ── Actions ── */}
        {snag.status === 'fixed' && (
          <View style={styles.actionCard}>
            <Text style={styles.actionTitle}>Review Fix</Text>
            <Text style={styles.actionDesc}>
              The staff member has marked this as fixed. If you are satisfied, close the snag.
            </Text>
            <TouchableOpacity
              style={[styles.closeBtn, isClosing && styles.closeBtnDisabled]}
              onPress={handleClose}
              disabled={isClosing}
            >
              {isClosing ? (
                <ActivityIndicator color={Colors.textInverse} />
              ) : (
                <Text style={styles.closeBtnText}>✅ Approve & Close</Text>
              )}
            </TouchableOpacity>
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
  title: { ...TextStyles.h3, color: Colors.textPrimary },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing.screenPaddingH, paddingTop: Spacing[4], paddingBottom: 100 },

  badgeRow: { flexDirection: 'row', gap: Spacing[3], marginBottom: Spacing[6] },
  badge: { paddingHorizontal: Spacing[3], paddingVertical: Spacing[1] + 2, borderRadius: Radius.full },
  badgeText: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },

  section: { marginBottom: Spacing[6] },
  sectionTitle: {
    fontSize: 13, fontWeight: '700', color: Colors.textTertiary,
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: Spacing[3],
  },
  photo: { width: '100%', height: 250, borderRadius: Radius.md, backgroundColor: Colors.surface },
  noPhoto: {
    width: '100%', height: 100, borderRadius: Radius.md, backgroundColor: Colors.surface,
    justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: Colors.surfaceBorder,
    borderStyle: 'dashed',
  },
  noPhotoText: { color: Colors.textTertiary, fontSize: 14 },
  voiceWrap: { marginTop: Spacing[3] },
  description: { fontSize: 15, color: Colors.textPrimary, lineHeight: 22, marginTop: Spacing[3] },

  actionCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Colors.surfaceBorder, padding: Spacing[4], marginTop: Spacing[4],
  },
  actionTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing[2] },
  actionDesc: { fontSize: 14, color: Colors.textSecondary, lineHeight: 20, marginBottom: Spacing[4] },
  closeBtn: {
    backgroundColor: Colors.success, borderRadius: Radius.md, height: Spacing.buttonHeight,
    justifyContent: 'center', alignItems: 'center',
  },
  closeBtnDisabled: { opacity: 0.6 },
  closeBtnText: { fontSize: 16, fontWeight: '700', color: Colors.textInverse },
});
