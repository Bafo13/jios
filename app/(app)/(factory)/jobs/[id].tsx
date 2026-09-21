import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useFactory } from '../../../../src/hooks/useFactory';
import type { ProductionJob, ProductionStage } from '../../../../src/types/factoryTypes';

export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { fetchJobById, isLoading } = useFactory();
  const [job, setJob] = useState<ProductionJob | null>(null);

  useEffect(() => {
    loadJob();
  }, [id]);

  const loadJob = async () => {
    const data = await fetchJobById(id);
    if (data) {
      // Sort stages by number
      if (data.production_stages) {
        data.production_stages.sort((a: ProductionStage, b: ProductionStage) => a.stage_number - b.stage_number);
      }
      setJob(data);
    }
  };

  if (!job && isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  if (!job) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={{ color: Colors.textSecondary }}>Job not found.</Text>
      </View>
    );
  }

  const renderStage = (stage: ProductionStage) => {
    // Stage logic: Can only start if previous stage is complete
    const prevStage = job.production_stages?.find(s => s.stage_number === stage.stage_number - 1);
    const isLocked = prevStage ? prevStage.status !== 'complete' : false;

    return (
      <TouchableOpacity 
        key={stage.id} 
        style={[
          styles.stageCard, 
          isLocked && styles.stageCardLocked,
          stage.status === 'complete' && styles.stageCardComplete
        ]}
        disabled={isLocked}
        onPress={() => router.push(`/(app)/(factory)/jobs/stages/${stage.id}`)}
      >
        <View style={styles.stageHeader}>
          <View style={styles.stageNumberBadge}>
            <Text style={styles.stageNumberText}>{stage.stage_number}</Text>
          </View>
          <Text style={[styles.stageName, isLocked && styles.stageTextLocked]}>
            {stage.stage_name}
          </Text>
        </View>
        <View style={styles.stageStatusBadge}>
          {isLocked ? (
            <Text style={styles.stageStatusText}>LOCKED</Text>
          ) : (
            <Text style={styles.stageStatusText}>{stage.status.replace('_', ' ').toUpperCase()}</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={[TextStyles.h2, styles.title]}>{job.job_number}</Text>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.infoCard}>
          <Text style={styles.label}>Project</Text>
          <Text style={styles.value}>{job.project?.name || 'N/A'}</Text>

          <Text style={styles.label}>Status</Text>
          <Text style={styles.value}>{job.status.replace('_', ' ').toUpperCase()}</Text>

          {job.notes && (
            <>
              <Text style={styles.label}>Notes</Text>
              <Text style={styles.value}>{job.notes}</Text>
            </>
          )}
        </View>

        <Text style={styles.sectionTitle}>Production Stages</Text>
        {job.production_stages?.map(renderStage)}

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
  title: {
    color: Colors.textPrimary,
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
    fontSize: 12,
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    fontWeight: '700',
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
    color: Colors.textPrimary,
    marginBottom: Spacing[3],
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    marginTop: Spacing[4],
    marginBottom: Spacing[1],
  },
  stageCard: {
    backgroundColor: Colors.surface,
    padding: Spacing[4],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stageCardLocked: {
    opacity: 0.6,
    backgroundColor: Colors.background,
  },
  stageCardComplete: {
    borderColor: Colors.success,
  },
  stageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
  },
  stageNumberBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.accentSurface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stageNumberText: {
    color: Colors.accent,
    fontWeight: '700',
  },
  stageName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  stageTextLocked: {
    color: Colors.textSecondary,
  },
  stageStatusBadge: {
    backgroundColor: Colors.infoSurface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  stageStatusText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.info,
  },
});
