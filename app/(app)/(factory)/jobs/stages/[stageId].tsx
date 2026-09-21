import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../../src/constants/theme';
import { useFactory } from '../../../../../src/hooks/useFactory';
import { useStorage } from '../../../../../src/hooks/useStorage';
import { useCamera } from '../../../../../src/hooks/useCamera';
import { VoiceRecorder } from '../../../../../src/components/tasks/VoiceRecorder';
import type { ProductionStage } from '../../../../../src/types/factoryTypes';

const DEFAULT_CHECKLIST = [
  "Dimensions verified against drawing",
  "Material quality checked",
  "Joints and connections secure",
  "Surface finish is acceptable",
  "Cleaned and prepped for next stage"
];

export default function StageExecutionScreen() {
  const { stageId } = useLocalSearchParams<{ stageId: string }>();
  const router = useRouter();
  
  const { fetchStageById, submitStage, isLoading: isFactoryLoading } = useFactory();
  const { uploadFile, isUploading } = useStorage();
  const { capturePhoto, isCapturing } = useCamera();

  const [stage, setStage] = useState<ProductionStage | null>(null);
  
  const [checklists, setChecklists] = useState<Array<{ item: string; checked: boolean }>>([]);
  const [photoUris, setPhotoUris] = useState<string[]>([]);
  const [voiceUri, setVoiceUri] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [stageId]);

  const loadData = async () => {
    const data = await fetchStageById(stageId);
    if (data) {
      setStage(data);
      if (data.quality_checklist_items && data.quality_checklist_items.length > 0) {
        setChecklists(data.quality_checklist_items);
      } else {
        setChecklists(DEFAULT_CHECKLIST.map(item => ({ item, checked: false })));
      }
    }
  };

  const toggleChecklist = (index: number) => {
    const newLists = [...checklists];
    newLists[index].checked = !newLists[index].checked;
    setChecklists(newLists);
  };

  const handleCapturePhoto = async () => {
    try {
      const result = await capturePhoto();
      if (result?.uri) setPhotoUris([...photoUris, result.uri]);
    } catch (err) {
      Alert.alert('Error', 'Failed to capture photo');
    }
  };

  const removePhoto = (index: number) => {
    const newPhotos = [...photoUris];
    newPhotos.splice(index, 1);
    setPhotoUris(newPhotos);
  };

  const handleSubmit = async () => {
    if (!stage) return;
    
    // Validate checklist
    const allChecked = checklists.every(c => c.checked);
    if (!allChecked) {
      return Alert.alert('Checklist Incomplete', 'Please complete all quality checklist items before submitting.');
    }

    if (photoUris.length === 0) {
      return Alert.alert('Photos Required', 'Please attach at least one photo showing the completed work.');
    }

    try {
      // 1. Upload photos
      const uploadedPhotos: string[] = [];
      for (const uri of photoUris) {
        const pathPrefix = `factory/${stage.job_id}/stage_${stage.stage_number}_`;
        const url = await uploadFile(uri, 'task-photos', pathPrefix); // reusing task-photos for simplicity
        if (url) uploadedPhotos.push(url);
      }

      // 2. Upload voice note if exists
      let uploadedVoiceUrl = null;
      if (voiceUri) {
        const pathPrefix = `factory/${stage.job_id}/stage_${stage.stage_number}_`;
        uploadedVoiceUrl = await uploadFile(voiceUri, 'voice-notes', pathPrefix);
      }

      // 3. Submit
      await submitStage(stage.id, stage.job_id, uploadedPhotos, uploadedVoiceUrl, checklists);

      Alert.alert('Success', 'Stage submitted for review!');
      router.back();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const isLoading = isFactoryLoading || isUploading;

  if (!stage && isFactoryLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  if (!stage) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={{ color: Colors.textSecondary }}>Stage not found.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} disabled={isLoading}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={[TextStyles.h3, styles.title]} numberOfLines={1}>{stage.stage_name}</Text>
          <Text style={styles.subtitle}>Stage {stage.stage_number}</Text>
        </View>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        
        {/* Drawing Link Placeholder */}
        <View style={styles.infoCard}>
          <Text style={styles.label}>Drawings</Text>
          <TouchableOpacity style={styles.drawingBtn}>
            <Text style={styles.drawingBtnText}>View Linked Drawings</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Quality Checklist</Text>
        <View style={styles.checklistCard}>
          {checklists.map((item, index) => (
            <TouchableOpacity 
              key={index} 
              style={[styles.checklistItem, index === checklists.length - 1 && { borderBottomWidth: 0 }]}
              onPress={() => toggleChecklist(index)}
              disabled={isLoading}
            >
              <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
                {item.checked && <Text style={{ color: Colors.textInverse, fontSize: 12, fontWeight: '700' }}>✓</Text>}
              </View>
              <Text style={styles.checklistText}>{item.item}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Completion Evidence</Text>
        <View style={styles.evidenceCard}>
          <View style={styles.photoGrid}>
            {photoUris.map((uri, idx) => (
              <View key={idx} style={styles.photoThumbWrap}>
                <Image source={{ uri }} style={styles.photoThumb} />
                <TouchableOpacity style={styles.removePhotoBtn} onPress={() => removePhoto(idx)} disabled={isLoading}>
                  <Text style={{ color: Colors.textInverse, fontSize: 14, fontWeight: '700' }}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
            
            <TouchableOpacity 
              style={styles.addPhotoBtn}
              onPress={handleCapturePhoto}
              disabled={isLoading || isCapturing}
            >
              <Text style={{ fontSize: 24 }}>📷</Text>
              <Text style={styles.addPhotoText}>Add Photo</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          <Text style={styles.label}>Voice Note (Optional)</Text>
          <VoiceRecorder onRecordingComplete={(uri: string) => setVoiceUri(uri)} />
          {voiceUri && <Text style={styles.voiceNoteAddedText}>✓ Voice Note ready</Text>}
        </View>

        <TouchableOpacity 
          style={[styles.submitBtn, isLoading && { opacity: 0.7 }]} 
          onPress={handleSubmit}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color={Colors.textInverse} />
          ) : (
            <Text style={styles.submitBtnText}>Submit Stage for Review</Text>
          )}
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[4],
    paddingBottom: Spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
    backgroundColor: Colors.surface,
  },
  backText: {
    color: Colors.accent,
    fontSize: 16,
  },
  headerTitleWrap: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  content: {
    padding: Spacing.screenPaddingH,
    gap: Spacing[4],
    paddingBottom: Spacing[10],
  },
  infoCard: {
    backgroundColor: Colors.surface,
    padding: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: Spacing[2],
  },
  drawingBtn: {
    backgroundColor: Colors.accentSurface,
    padding: Spacing[3],
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  drawingBtnText: {
    color: Colors.accent,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    marginTop: Spacing[2],
  },
  checklistCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    overflow: 'hidden',
  },
  checklistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.surfaceBorder,
    marginRight: Spacing[3],
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  checklistText: {
    fontSize: 15,
    color: Colors.textPrimary,
    flex: 1,
  },
  evidenceCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing[4],
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[3],
  },
  photoThumbWrap: {
    width: 80,
    height: 80,
    borderRadius: Radius.md,
    overflow: 'hidden',
    position: 'relative',
  },
  photoThumb: {
    width: '100%',
    height: '100%',
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addPhotoBtn: {
    width: 80,
    height: 80,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  addPhotoText: {
    fontSize: 11,
    color: Colors.accent,
    marginTop: 4,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.surfaceBorder,
    marginVertical: Spacing[4],
  },
  voiceNoteAddedText: {
    color: Colors.success,
    fontSize: 13,
    fontWeight: '600',
    marginTop: Spacing[2],
  },
  submitBtn: {
    backgroundColor: Colors.accent,
    height: Spacing.buttonHeight,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing[6],
  },
  submitBtnText: {
    color: Colors.textInverse,
    fontSize: 16,
    fontWeight: '700',
  },
});
