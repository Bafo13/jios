// ============================================================
// JIOS — D32: Factory Status (Read-only for Supervisor David)
// Shows all active production jobs and their stage progress
// ============================================================

import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useFactory } from '../../../../src/hooks/useFactory';
import type { ProductionJob, ProductionStage } from '../../../../src/types/factoryTypes';

const STATUS_COLORS: Record<string, string> = {
  not_started: Colors.textTertiary,
  in_progress: Colors.info,
  waiting_review: Colors.warning,
  rework: Colors.error,
  complete: Colors.success,
};

function StageProgressBar({ stages }: { stages: ProductionStage[] }) {
  const completed = stages.filter(s => s.status === 'complete').length;
  const progress = stages.length > 0 ? completed / stages.length : 0;
  return (
    <View style={pb.row}>
      <View style={pb.track}>
        <View style={[pb.fill, { width: `${progress * 100}%` }]} />
      </View>
      <Text style={pb.label}>{completed}/{stages.length}</Text>
    </View>
  );
}
const pb = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  track: { flex: 1, height: 6, backgroundColor: Colors.surfaceBorder, borderRadius: Radius.full, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: Colors.success, borderRadius: Radius.full },
  label: { ...TextStyles.caption, color: Colors.textTertiary, width: 36, textAlign: 'right' },
});

function JobCard({ job }: { job: ProductionJob }) {
  const [expanded, setExpanded] = useState(false);
  const stages = job.production_stages || [];

  return (
    <View style={styles.card}>
      <TouchableOpacity style={styles.cardHeader} onPress={() => setExpanded(e => !e)} activeOpacity={0.75}>
        <View style={styles.cardTitleRow}>
          <Text style={styles.jobNumber}>{job.job_number}</Text>
          <View style={[styles.badge, { backgroundColor: (STATUS_COLORS[job.status] || Colors.textTertiary) + '25' }]}>
            <Text style={[styles.badgeText, { color: STATUS_COLORS[job.status] || Colors.textTertiary }]}>
              {job.status.replace('_', ' ').toUpperCase()}
            </Text>
          </View>
        </View>
        <StageProgressBar stages={stages} />
        <Text style={styles.chevron}>{expanded ? '▲' : '▼'}</Text>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.stageList}>
          {stages.map(s => (
            <View key={s.id} style={styles.stageRow}>
              <View style={[styles.stageDot, { backgroundColor: STATUS_COLORS[s.status] || Colors.textTertiary }]} />
              <Text style={styles.stageName}>{s.stage_number}. {s.stage_name}</Text>
              <Text style={[styles.stageStatus, { color: STATUS_COLORS[s.status] || Colors.textTertiary }]}>
                {s.status.replace('_', ' ')}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export default function FactoryStatusScreen() {
  const { fetchActiveJobs, isLoading } = useFactory();
  const [jobs, setJobs] = useState<ProductionJob[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    const data = await fetchActiveJobs();
    setJobs(data);
  };

  useFocusEffect(useCallback(() => { load(); }, []));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Factory Status</Text>
        <Text style={styles.subtitle}>Read-only — {jobs.length} active jobs</Text>
      </View>
      {isLoading && !refreshing && jobs.length === 0 ? (
        <ActivityIndicator style={{ marginTop: Spacing[10] }} color={Colors.accent} size="large" />
      ) : (
        <FlatList
          data={jobs}
          keyExtractor={j => j.id}
          renderItem={({ item }) => <JobCard job={item} />}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
          ListEmptyComponent={<Text style={styles.empty}>No active factory jobs.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[4],
    paddingBottom: Spacing[4],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  title: { ...TextStyles.h1, color: Colors.textPrimary },
  subtitle: { ...TextStyles.caption, color: Colors.textSecondary, marginTop: 2 },
  list: { padding: Spacing.screenPaddingH, gap: Spacing[4], paddingBottom: 100 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder, overflow: 'hidden' },
  cardHeader: { padding: Spacing[4], gap: Spacing[2] },
  cardTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  jobNumber: { ...TextStyles.h3, color: Colors.textPrimary },
  badge: { paddingHorizontal: Spacing[2], paddingVertical: 2, borderRadius: Radius.sm },
  badgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  chevron: { ...TextStyles.caption, color: Colors.textTertiary, textAlign: 'right' },
  stageList: { borderTopWidth: 1, borderTopColor: Colors.surfaceBorder, paddingHorizontal: Spacing[4], paddingVertical: Spacing[2] },
  stageRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing[2], gap: Spacing[3], borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder },
  stageDot: { width: 8, height: 8, borderRadius: 4 },
  stageName: { ...TextStyles.body, color: Colors.textPrimary, flex: 1 },
  stageStatus: { ...TextStyles.caption, fontWeight: '700', textTransform: 'capitalize' },
  empty: { ...TextStyles.body, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing[10] },
});
