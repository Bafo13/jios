// ============================================================
// JIOS — D12: Create Snag Screen
// Capture defect description, severity, and photo. Assign later/inline.
// ============================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Spacing, Radius, TextStyles } from '../../../../src/constants/theme';
import { useSnagMutations } from '../../../../src/hooks/useSnags';
import { useCamera } from '../../../../src/hooks/useCamera';
import { useStorage } from '../../../../src/hooks/useStorage';
import { VoiceRecorder } from '../../../../src/components/tasks/VoiceRecorder';
import type { SnagSeverity } from '../../../../src/types/taskTypes';

const SEVERITIES: Array<{ key: SnagSeverity; label: string; icon: string }> = [
  { key: 'minor',    label: 'Minor',    icon: '⚡' },
  { key: 'major',    label: 'Major',    icon: '🔶' },
  { key: 'critical', label: 'Critical', icon: '🔴' },
];

export default function CreateSnagScreen() {
  const router = useRouter();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const { createSnag } = useSnagMutations();
  const { capturePhoto, isCapturing } = useCamera();
  const { uploadFile, isUploading } = useStorage();

  const [description, setDescription] = useState('');
  const [voiceUri, setVoiceUri] = useState<string | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [severity, setSeverity] = useState<SnagSeverity>('minor');
  const [isSaving, setIsSaving] = useState(false);

  const handleCapture = async () => {
    const result = await capturePhoto();
    if (result) setPhotoUri(result.uri);
  };

  const handleSave = async () => {
    if (!description.trim() && !voiceUri) {
      Alert.alert('Details Required', 'Please provide a text or voice description of the issue.');
      return;
    }
    if (!projectId) {
      Alert.alert('Error', 'No project selected.');
      return;
    }

    setIsSaving(true);
    try {
      let finalPhotoUrl = photoUri;
      if (photoUri && !photoUri.startsWith('http')) {
        const url = await uploadFile(photoUri, 'snag-photos', `project_${projectId}/`);
        if (url) finalPhotoUrl = url;
      }

      let finalVoiceUrl = voiceUri;
      if (voiceUri && !voiceUri.startsWith('http')) {
        const url = await uploadFile(voiceUri, 'voice-notes', `project_${projectId}/snags/`);
        if (url) finalVoiceUrl = url;
      }

      await createSnag({
        project_id: projectId,
        description: description.trim(),
        voice_note_url: finalVoiceUrl,
        photo_url: finalPhotoUrl,
        severity,
        // Assignment/deadline omitted for brevity, usually handled via picker
      });
      router.back();
    } catch (err: any) {
      Alert.alert('Save Failed', err.message ?? 'Could not log snag.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Log Snag</Text>
        <TouchableOpacity
          style={[styles.saveBtn, (isSaving || isUploading) && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={isSaving || isUploading}
        >
          {isSaving || isUploading
            ? <ActivityIndicator size="small" color={Colors.textInverse} />
            : <Text style={styles.saveBtnText}>Save</Text>
          }
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {/* ── Severity ── */}
        <View style={styles.section}>
          <Text style={styles.fieldLabel}>Severity</Text>
          <View style={styles.severityRow}>
            {SEVERITIES.map((s) => (
              <TouchableOpacity
                key={s.key}
                style={[styles.severityBtn, severity === s.key && styles.severityBtnActive]}
                onPress={() => setSeverity(s.key)}
              >
                <Text style={styles.severityIcon}>{s.icon}</Text>
                <Text style={[styles.severityText, severity === s.key && styles.severityTextActive]}>
                  {s.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── Description ── */}
        <View style={styles.section}>
          <Text style={styles.fieldLabel}>Defect Description</Text>
          <VoiceRecorder
            label="Voice description"
            optional={false}
            onRecordingComplete={(uri) => setVoiceUri(uri)}
            onDiscard={() => setVoiceUri(null)}
          />
          <Text style={styles.orDivider}>— or type below —</Text>
          <TextInput
            style={styles.input}
            placeholder="What needs fixing?"
            placeholderTextColor={Colors.textTertiary}
            value={description}
            onChangeText={setDescription}
            multiline
          />
        </View>

        {/* ── Photo Evidence ── */}
        <View style={styles.section}>
          <Text style={styles.fieldLabel}>Photo Evidence (Optional)</Text>
          {photoUri ? (
            <View style={styles.photoWrap}>
              <Image source={{ uri: photoUri }} style={styles.photo} />
              <TouchableOpacity style={styles.photoRemove} onPress={() => setPhotoUri(null)}>
                <Text style={styles.photoRemoveText}>✕</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.photoBtn} onPress={handleCapture} disabled={isCapturing}>
              {isCapturing ? (
                <ActivityIndicator color={Colors.accent} />
              ) : (
                <>
                  <Text style={styles.photoIcon}>📷</Text>
                  <Text style={styles.photoBtnText}>Take Photo</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, paddingTop: Spacing.safeAreaTop },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.screenPaddingH, paddingVertical: Spacing[3],
    borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder,
  },
  cancelText: { fontSize: 15, color: Colors.textSecondary },
  title: { ...TextStyles.h3, color: Colors.textPrimary },
  saveBtn: {
    backgroundColor: Colors.accent, borderRadius: Radius.md,
    paddingHorizontal: Spacing[4], paddingVertical: Spacing[1] + 4,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { fontSize: 15, fontWeight: '700', color: Colors.textInverse },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing.screenPaddingH, paddingTop: Spacing[4] },
  section: { marginBottom: Spacing[6] },
  fieldLabel: {
    fontSize: 13, fontWeight: '700', color: Colors.textPrimary,
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: Spacing[2],
  },
  severityRow: { flexDirection: 'row', gap: Spacing[2] },
  severityBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing[2], paddingVertical: Spacing[2], borderRadius: Radius.md,
    borderWidth: 1.5, borderColor: Colors.surfaceBorder, backgroundColor: Colors.surface,
  },
  severityBtnActive: { borderColor: Colors.accent, backgroundColor: Colors.accentMuted },
  severityIcon: { fontSize: 16 },
  severityText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  severityTextActive: { color: Colors.accent },

  orDivider: { fontSize: 12, color: Colors.textTertiary, textAlign: 'center', marginVertical: Spacing[2] },
  input: {
    backgroundColor: Colors.surface, borderRadius: Radius.md, borderWidth: 1,
    borderColor: Colors.surfaceBorder, padding: Spacing[3], fontSize: 15,
    color: Colors.textPrimary, height: 100, textAlignVertical: 'top',
  },

  photoBtn: {
    backgroundColor: Colors.surface, borderRadius: Radius.md, borderWidth: 1.5,
    borderColor: Colors.surfaceBorder, borderStyle: 'dashed', height: 120,
    justifyContent: 'center', alignItems: 'center', gap: Spacing[2],
  },
  photoIcon: { fontSize: 28 },
  photoBtnText: { fontSize: 14, color: Colors.textTertiary, fontWeight: '600' },
  photoWrap: { position: 'relative', height: 200, borderRadius: Radius.md, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  photoRemove: {
    position: 'absolute', top: Spacing[2], right: Spacing[2],
    backgroundColor: 'rgba(0,0,0,0.6)', width: 32, height: 32,
    borderRadius: 16, justifyContent: 'center', alignItems: 'center',
  },
  photoRemoveText: { color: Colors.white, fontSize: 16, fontWeight: 'bold' },
});
