import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Image, TextInput } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../../src/constants/theme';
import { useFactory } from '../../../../../src/hooks/useFactory';
import { VoiceNotePlayer } from '../../../../../src/components/tasks/VoiceNotePlayer';
import type { ProductionStage } from '../../../../../src/types/factoryTypes';

export default function DirectorStageReviewScreen() {
  const { stageId } = useLocalSearchParams<{ stageId: string }>();
  const router = useRouter();
  
  const { fetchStageById, approveStage, rejectStage, isLoading: isFactoryLoading } = useFactory();

  const [stage, setStage] = useState<ProductionStage | null>(null);
  const [reworkReason, setReworkReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);

  useEffect(() => {
    loadData();
  }, [stageId]);

  const loadData = async () => {
    const data = await fetchStageById(stageId);
    if (data) {
      setStage(data);
    }
  };

  const handleApprove = async () => {
    if (!stage) return;
    try {
      await approveStage(stage.id);
      Alert.alert('Success', 'Stage approved successfully!');
      router.back();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const handleReject = async () => {
    if (!stage) return;
    if (!isRejecting) {
      setIsRejecting(true);
      return;
    }
    
    if (!reworkReason.trim()) {
      return Alert.alert('Validation Error', 'Please provide a reason for the rework.');
    }

    try {
      await rejectStage(stage.id, reworkReason.trim());
      Alert.alert('Rejected', 'Stage marked for rework.');
      router.back();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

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
        <TouchableOpacity onPress={() => router.back()} disabled={isFactoryLoading}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={[TextStyles.h3, styles.title]} numberOfLines={1}>{stage.stage_name}</Text>
          <Text style={styles.subtitle}>Stage {stage.stage_number} Review</Text>
        </View>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        
        <Text style={styles.sectionTitle}>Quality Checklist</Text>
        <View style={styles.checklistCard}>
          {stage.quality_checklist_items?.map((item: { item: string; checked?: boolean }, index: number) => (
            <View key={index} style={[styles.checklistItem, index === stage.quality_checklist_items.length - 1 && { borderBottomWidth: 0 }]}>
              <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
                {item.checked && <Text style={{ color: Colors.textInverse, fontSize: 12, fontWeight: '700' }}>✓</Text>}
              </View>
              <Text style={styles.checklistText}>{item.item}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Completion Evidence</Text>
        <View style={styles.evidenceCard}>
          <View style={styles.photoGrid}>
            {stage.completion_photos?.map((uri: string, idx: number) => (
              <View key={idx} style={styles.photoThumbWrap}>
                <Image source={{ uri }} style={styles.photoThumb} />
              </View>
            ))}
            {(!stage.completion_photos || stage.completion_photos.length === 0) && (
              <Text style={styles.noEvidenceText}>No photos provided.</Text>
            )}
          </View>

          {stage.voice_note_url && (
            <>
              <View style={styles.divider} />
              <Text style={styles.label}>Voice Note</Text>
              <VoiceNotePlayer uri={stage.voice_note_url} isPlaying={false} onPlay={() => {}} onStop={() => {}} label="Stage Note" />
            </>
          )}
        </View>

        {isRejecting && (
          <View style={styles.reworkCard}>
            <Text style={styles.reworkTitle}>Rework Reason</Text>
            <TextInput
              style={styles.reworkInput}
              placeholder="Explain what needs to be fixed..."
              placeholderTextColor={Colors.textTertiary}
              value={reworkReason}
              onChangeText={setReworkReason}
              multiline
            />
            <TouchableOpacity style={styles.cancelRejectBtn} onPress={() => setIsRejecting(false)}>
              <Text style={styles.cancelRejectText}>Cancel Reject</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.actionRow}>
          <TouchableOpacity 
            style={[styles.actionBtn, styles.rejectBtn, (isFactoryLoading && isRejecting) && { opacity: 0.7 }]} 
            onPress={handleReject}
            disabled={isFactoryLoading}
          >
            {isFactoryLoading && isRejecting ? (
              <ActivityIndicator size="small" color={Colors.textInverse} />
            ) : (
              <Text style={styles.actionBtnText}>{isRejecting ? 'Confirm Rework' : 'Reject (Rework)'}</Text>
            )}
          </TouchableOpacity>

          {!isRejecting && (
            <TouchableOpacity 
              style={[styles.actionBtn, styles.approveBtn, isFactoryLoading && { opacity: 0.7 }]} 
              onPress={handleApprove}
              disabled={isFactoryLoading}
            >
              {isFactoryLoading ? (
                <ActivityIndicator size="small" color={Colors.textInverse} />
              ) : (
                <Text style={styles.actionBtnText}>Approve Stage</Text>
              )}
            </TouchableOpacity>
          )}
        </View>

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
  },
  photoThumb: {
    width: '100%',
    height: '100%',
  },
  noEvidenceText: {
    color: Colors.textTertiary,
    fontStyle: 'italic',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.surfaceBorder,
    marginVertical: Spacing[4],
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: Spacing[2],
  },
  reworkCard: {
    backgroundColor: Colors.errorSurface,
    padding: Spacing[4],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.error,
    marginTop: Spacing[4],
  },
  reworkTitle: {
    color: Colors.error,
    fontWeight: '700',
    marginBottom: Spacing[2],
  },
  reworkInput: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.sm,
    padding: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    minHeight: 80,
    color: Colors.textPrimary,
    marginBottom: Spacing[3],
  },
  cancelRejectBtn: {
    alignSelf: 'flex-end',
  },
  cancelRejectText: {
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing[4],
    marginTop: Spacing[6],
  },
  actionBtn: {
    flex: 1,
    height: Spacing.buttonHeight,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  approveBtn: {
    backgroundColor: Colors.success,
  },
  rejectBtn: {
    backgroundColor: Colors.error,
  },
  actionBtnText: {
    color: Colors.textInverse,
    fontSize: 15,
    fontWeight: '700',
  },
});
