// ============================================================
// JIOS — D08: Supervisor Tasks Screen
// All tasks for supervisor's projects — grouped by assignee
// Filterable by status. FAB to create new task.
// ============================================================

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Spacing, Radius, TextStyles } from '../../../../src/constants/theme';
import { useAuth } from '../../../../src/hooks/useAuth';
import { useTasks } from '../../../../src/hooks/useTasks';
import { TaskCard } from '../../../../src/components/tasks/TaskCard';
import type { Task, TaskStatus } from '../../../../src/types/taskTypes';

const STATUS_FILTERS: Array<{ key: TaskStatus | 'all'; label: string }> = [
  { key: 'all',             label: 'All' },
  { key: 'not_started',     label: 'Not Started' },
  { key: 'in_progress',     label: 'In Progress' },
  { key: 'awaiting_review', label: 'Review' },
  { key: 'rework_required', label: 'Rework' },
  { key: 'complete',        label: 'Done' },
];

export default function SupervisorTasksScreen() {
  const router = useRouter();
  const { projectId } = useLocalSearchParams<{ projectId?: string }>();
  const { user } = useAuth();

  const [activeFilter, setActiveFilter] = useState<TaskStatus | 'all'>('all');

  const { tasks, isLoading, isRefreshing, refetch } = useTasks(
    projectId ?? null,
    activeFilter !== 'all' ? { status: activeFilter } : undefined
  );

  // Filter client-side when no projectId (all supervisor tasks)
  const filteredTasks = activeFilter === 'all'
    ? tasks
    : tasks.filter((t) => t.status === activeFilter);

  // Stats
  const awaitingCount = tasks.filter((t) => t.status === 'awaiting_review').length;
  const reworkCount   = tasks.filter((t) => t.status === 'rework_required').length;
  const doneCount     = tasks.filter((t) => t.status === 'complete').length;

  const handleTaskPress = useCallback((task: Task) => {
    router.push({
      pathname: '/(app)/(supervisor)/tasks/[id]',
      params: { id: task.id },
    });
  }, [router]);

  const renderItem = ({ item }: { item: Task }) => (
    <TaskCard task={item} onPress={handleTaskPress} showProject={!projectId} />
  );

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>✅</Text>
      <Text style={styles.emptyTitle}>
        {activeFilter === 'all' ? 'No Tasks Yet' : `No ${activeFilter.replace('_', ' ')} tasks`}
      </Text>
      <Text style={styles.emptyBody}>
        {activeFilter === 'all'
          ? 'Create tasks for your team using the + button below.'
          : 'Try a different filter.'}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Tasks</Text>
        <TouchableOpacity
          style={styles.templateBtn}
          onPress={() => router.push({
            pathname: '/(app)/(supervisor)/tasks/template-browser',
            params: projectId ? { projectId } : {},
          })}
        >
          <Text style={styles.templateBtnText}>Templates</Text>
        </TouchableOpacity>
      </View>

      {/* ── Stats row ── */}
      {tasks.length > 0 && (
        <View style={styles.statsRow}>
          {awaitingCount > 0 && (
            <View style={[styles.statChip, { borderColor: Colors.warning }]}>
              <Text style={[styles.statNum, { color: Colors.warning }]}>{awaitingCount}</Text>
              <Text style={styles.statLabel}>Review</Text>
            </View>
          )}
          {reworkCount > 0 && (
            <View style={[styles.statChip, { borderColor: Colors.error }]}>
              <Text style={[styles.statNum, { color: Colors.error }]}>{reworkCount}</Text>
              <Text style={styles.statLabel}>Rework</Text>
            </View>
          )}
          <View style={[styles.statChip, { borderColor: Colors.accent }]}>
            <Text style={[styles.statNum, { color: Colors.accent }]}>{doneCount}/{tasks.length}</Text>
            <Text style={styles.statLabel}>Done</Text>
          </View>
        </View>
      )}

      {/* ── Filter pills ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
      >
        {STATUS_FILTERS.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[
              styles.filterPill,
              activeFilter === f.key && styles.filterPillActive,
            ]}
            onPress={() => setActiveFilter(f.key)}
          >
            <Text style={[
              styles.filterText,
              activeFilter === f.key && styles.filterTextActive,
            ]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* ── Task List ── */}
      {isLoading ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={Colors.accent} />
        </View>
      ) : (
        <FlatList
          data={filteredTasks}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => refetch(true)}
              tintColor={Colors.accent}
            />
          }
        />
      )}

      {/* ── FAB: Create Task ── */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push({
          pathname: '/(app)/(supervisor)/tasks/create',
          params: projectId ? { projectId } : {},
        })}
        activeOpacity={0.85}
      >
        <Text style={styles.fabText}>+ Task</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: Spacing.safeAreaTop,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingVertical: Spacing[3],
  },
  backBtn: { padding: Spacing[1] },
  backText: { fontSize: 15, color: Colors.accent },
  title: { ...TextStyles.h2, color: Colors.textPrimary },
  templateBtn: {
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1] + 2,
    backgroundColor: Colors.accentMuted,
    borderRadius: Radius.full,
  },
  templateBtnText: { fontSize: 13, fontWeight: '600', color: Colors.accent },

  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingBottom: Spacing[2],
    gap: Spacing[2],
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[1] + 2,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1],
    borderRadius: Radius.full,
    borderWidth: 1,
    backgroundColor: Colors.surface,
  },
  statNum: { fontSize: 14, fontWeight: '700' },
  statLabel: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500' },

  filters: {
    paddingHorizontal: Spacing.screenPaddingH,
    paddingBottom: Spacing[3],
    gap: Spacing[2],
  },
  filterPill: {
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1] + 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: Colors.surface,
  },
  filterPillActive: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentMuted,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  filterTextActive: {
    color: Colors.accent,
    fontWeight: '700',
  },

  list: {
    paddingHorizontal: Spacing.screenPaddingH,
    paddingBottom: 100,
  },
  loadingState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: Spacing[12],
    paddingHorizontal: Spacing[8],
  },
  emptyIcon: { fontSize: 48, marginBottom: Spacing[4] },
  emptyTitle: { ...TextStyles.h3, color: Colors.textPrimary, marginBottom: Spacing[2] },
  emptyBody: { ...TextStyles.body, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },

  fab: {
    position: 'absolute',
    bottom: Spacing[8],
    right: Spacing[5],
    backgroundColor: Colors.accent,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[3],
    elevation: 6,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  fabText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textInverse,
  },
});
