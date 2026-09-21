import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../src/constants/theme';
import { useAuth } from '../../../src/hooks/useAuth';
import { useFactory } from '../../../src/hooks/useFactory';
import type { ProductionJob } from '../../../src/types/factoryTypes';

export default function FactoryHomeScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const { fetchActiveJobs, isLoading } = useFactory();
  const [jobs, setJobs] = useState<ProductionJob[]>([]);

  useEffect(() => {
    loadJobs();
  }, []);

  const loadJobs = async () => {
    const data = await fetchActiveJobs();
    setJobs(data);
  };

  const renderJob = ({ item }: { item: ProductionJob }) => {
    // Determine overall progress
    const stages = item.production_stages || [];
    const completedStages = stages.filter(s => s.status === 'complete').length;
    const totalStages = stages.length || 10;
    const progress = Math.round((completedStages / totalStages) * 100);

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => router.push(`/(app)/(factory)/jobs/${item.id}`)}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.jobNumber}>{item.job_number}</Text>
          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>{item.status.replace('_', ' ').toUpperCase()}</Text>
          </View>
        </View>
        <Text style={styles.projectName}>{item.project?.name || 'Unknown Project'}</Text>
        
        <View style={styles.progressRow}>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.progressText}>{completedStages}/{totalStages} Stages</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[TextStyles.h1, styles.title]}>Factory Floor</Text>
        <Text style={[TextStyles.body, styles.subtitle]}>
          Welcome back, {user?.first_name || 'Sipho'}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Active Production Jobs</Text>

      {isLoading ? (
        <ActivityIndicator size="large" color={Colors.accent} style={{ marginTop: Spacing[8] }} />
      ) : (
        <FlatList
          data={jobs}
          keyExtractor={(item) => item.id}
          renderItem={renderJob}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>No active jobs assigned.</Text>
            </View>
          }
        />
      )}

      <TouchableOpacity style={styles.logoutButton} onPress={signOut}>
        <Text style={[TextStyles.label, { color: Colors.textInverse }]}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: Spacing.safeAreaTop + Spacing[4],
  },
  header: {
    paddingHorizontal: Spacing.screenPaddingH,
    marginBottom: Spacing[6],
  },
  title: {
    color: Colors.accent,
    marginBottom: Spacing[1],
  },
  subtitle: {
    color: Colors.textSecondary,
  },
  sectionTitle: {
    paddingHorizontal: Spacing.screenPaddingH,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing[3],
  },
  listContent: {
    paddingHorizontal: Spacing.screenPaddingH,
    gap: Spacing[4],
    paddingBottom: Spacing[10],
  },
  card: {
    backgroundColor: Colors.surface,
    padding: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing[2],
  },
  jobNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  statusBadge: {
    backgroundColor: Colors.infoSurface,
    paddingHorizontal: Spacing[2],
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.info,
  },
  projectName: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: Spacing[4],
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
  },
  progressBarBg: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.surfaceBorder,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.success,
    borderRadius: Radius.full,
  },
  progressText: {
    fontSize: 12,
    color: Colors.textTertiary,
    fontWeight: '600',
  },
  emptyState: {
    padding: Spacing[8],
    alignItems: 'center',
  },
  emptyStateText: {
    color: Colors.textTertiary,
  },
  logoutButton: {
    marginHorizontal: Spacing.screenPaddingH,
    marginBottom: Spacing[6],
    height: Spacing.buttonHeightSm,
    backgroundColor: Colors.accentDark,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
