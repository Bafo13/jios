// ============================================================
// JIOS — Supervisor: Project List Screen
// Shows only projects where this supervisor is assigned as
// the responsible supervisor (supervisor_id = current user).
// ============================================================

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { supabase } from '../../../../src/lib/supabase';
import { useAuth } from '../../../../src/hooks/useAuth';
import { Colors, Spacing, Radius, TextStyles } from '../../../../src/constants/theme';
import { ProjectCard, type Project } from '../../../../src/components/projects/ProjectCard';

export default function SupervisorProjectListScreen() {
  const { user } = useAuth();

  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchProjects = useCallback(async (showRefresh = false) => {
    if (!user?.id) return;

    showRefresh ? setIsRefreshing(true) : setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from('projects')
        .select(`
          id,
          name,
          client_name,
          service_type,
          status,
          health_score,
          start_date,
          estimated_end_date,
          supervisor:supervisor_id (
            first_name,
            last_name
          )
        `)
        .eq('supervisor_id', user.id)
        .is('deleted_at', null)
        .not('status', 'in', '(archived,complete)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProjects((data as Project[]) ?? []);
    } catch (err) {
      console.error('[SupervisorProjects] fetch error:', err);
      Alert.alert('Error', 'Could not load your projects. Please try again.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>🏗️</Text>
      <Text style={styles.emptyTitle}>No Active Projects</Text>
      <Text style={styles.emptyBody}>
        You have no active projects assigned to you. Your director will assign projects to you shortly.
      </Text>
    </View>
  );

  const renderItem = ({ item }: { item: Project }) => (
    <ProjectCard
      project={item}
      onPress={() => {
        Alert.alert(item.name, `Project detail view coming in Sprint 4.`);
      }}
    />
  );

  // ── Stats summary ──────────────────────────────────────────

  const activeCount = projects.filter((p) => p.status === 'active').length;
  const snagCount = projects.filter((p) => p.status === 'snag').length;

  return (
    <View style={styles.container}>
      {/* ── Top Bar ── */}
      <View style={styles.topBar}>
        <Text style={styles.screenTitle}>My Projects</Text>
        <Text style={styles.screenSubtitle}>
          {projects.length} assigned
        </Text>
      </View>

      {/* ── Quick Stats ── */}
      {projects.length > 0 && (
        <View style={styles.statsRow}>
          <View style={[styles.statChip, { borderColor: Colors.accent }]}>
            <Text style={[styles.statNum, { color: Colors.accent }]}>{activeCount}</Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>
          {snagCount > 0 && (
            <View style={[styles.statChip, { borderColor: Colors.warning }]}>
              <Text style={[styles.statNum, { color: Colors.warning }]}>{snagCount}</Text>
              <Text style={styles.statLabel}>In Snag</Text>
            </View>
          )}
        </View>
      )}

      {/* ── Content ── */}
      {isLoading ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={Colors.accent} />
        </View>
      ) : (
        <FlatList
          data={projects}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => fetchProjects(true)}
              tintColor={Colors.accent}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: Spacing.safeAreaTop,
  },
  topBar: {
    paddingHorizontal: Spacing.screenPaddingH,
    paddingVertical: Spacing[4],
  },
  screenTitle: {
    ...TextStyles.h1,
    color: Colors.textPrimary,
  },
  screenSubtitle: {
    ...TextStyles.caption,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingBottom: Spacing[3],
    gap: Spacing[2],
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1] + 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    backgroundColor: Colors.surface,
  },
  statNum: {
    fontSize: 16,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  list: {
    paddingHorizontal: Spacing.screenPaddingH,
    paddingBottom: Spacing[10],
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
  emptyIcon: {
    fontSize: 48,
    marginBottom: Spacing[4],
  },
  emptyTitle: {
    ...TextStyles.h3,
    color: Colors.textPrimary,
    marginBottom: Spacing[2],
  },
  emptyBody: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});
