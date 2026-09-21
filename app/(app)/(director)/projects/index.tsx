// ============================================================
// JIOS — Director: Project List Screen
// Shows all active projects for the organisation.
// Director can see all projects, filter by status, and
// tap "New Project" to launch the creation wizard.
// ============================================================

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../../../src/lib/supabase';
import { useAuth } from '../../../../src/hooks/useAuth';
import { Colors, Spacing, Radius, TextStyles } from '../../../../src/constants/theme';
import { ProjectCard, type Project } from '../../../../src/components/projects/ProjectCard';

// ── Status filter tabs ────────────────────────────────────────

const FILTERS = [
  { key: 'all',      label: 'All' },
  { key: 'active',   label: 'Active' },
  { key: 'snag',     label: 'Snag' },
  { key: 'on_hold',  label: 'On Hold' },
  { key: 'complete', label: 'Complete' },
] as const;

type FilterKey = typeof FILTERS[number]['key'];

// ── Screen ────────────────────────────────────────────────────

export default function DirectorProjectListScreen() {
  const { user } = useAuth();
  const router = useRouter();

  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');

  // ── Data fetching ──────────────────────────────────────────

  const fetchProjects = useCallback(async (showRefresh = false) => {
    if (!user?.org_id) return;

    showRefresh ? setIsRefreshing(true) : setIsLoading(true);

    try {
      let query = supabase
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
        .eq('org_id', user.org_id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (activeFilter !== 'all') {
        query = query.eq('status', activeFilter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setProjects((data as Project[]) ?? []);
    } catch (err) {
      console.error('[DirectorProjects] fetch error:', err);
      Alert.alert('Error', 'Could not load projects. Please try again.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user?.org_id, activeFilter]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // ── Render helpers ─────────────────────────────────────────

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>📋</Text>
      <Text style={styles.emptyTitle}>No Projects Yet</Text>
      <Text style={styles.emptyBody}>
        Tap the{' '}
        <Text style={{ color: Colors.accent }}>+ New Project</Text>
        {' '}button above to create your first project.
      </Text>
    </View>
  );

  const renderItem = ({ item }: { item: Project }) => (
    <ProjectCard
      project={item}
      onPress={() => {
        router.push({
          pathname: '/(app)/(director)/projects/[id]',
          params: { id: item.id },
        });
      }}
    />
  );

  // ── Main render ────────────────────────────────────────────

  return (
    <View style={styles.container}>
      {/* ── Top Bar ── */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.screenTitle}>Projects</Text>
          <Text style={styles.screenSubtitle}>
            {projects.length} {activeFilter === 'all' ? 'total' : activeFilter}
          </Text>
        </View>
        <TouchableOpacity
          id="btn-new-project"
          style={styles.newButton}
          onPress={() => router.push('/(app)/(director)/projects/new')}
          activeOpacity={0.8}
        >
          <Text style={styles.newButtonText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {/* ── Filter Tabs ── */}
      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.key}
            id={`filter-${f.key}`}
            style={[
              styles.filterTab,
              activeFilter === f.key && styles.filterTabActive,
            ]}
            onPress={() => setActiveFilter(f.key)}
          >
            <Text
              style={[
                styles.filterLabel,
                activeFilter === f.key && styles.filterLabelActive,
              ]}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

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

// ── Styles ────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: Spacing.safeAreaTop,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  newButton: {
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[2],
    borderRadius: Radius.md,
  },
  newButtonText: {
    color: Colors.textInverse,
    fontWeight: '700',
    fontSize: 14,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingBottom: Spacing[3],
    gap: Spacing[2],
  },
  filterTab: {
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1] + 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  filterTabActive: {
    backgroundColor: Colors.accentMuted,
    borderColor: Colors.accent,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  filterLabelActive: {
    color: Colors.accent,
    fontWeight: '700',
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
