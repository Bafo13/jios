// ============================================================
// JIOS — D11: Snag List Screen
// All snag items for supervisor's projects
// Filterable by Open / In Progress / Fixed / Closed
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
  Image,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Spacing, Radius, TextStyles } from '../../../../src/constants/theme';
import { useSnags } from '../../../../src/hooks/useSnags';
import { SNAG_STATUS_CONFIG, SNAG_SEVERITY_CONFIG, type SnagStatus, type SnagItem } from '../../../../src/types/taskTypes';

const FILTERS: Array<{ key: SnagStatus | 'all'; label: string }> = [
  { key: 'all',         label: 'All' },
  { key: 'open',        label: 'Open' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'fixed',       label: 'Fixed (Review)' },
  { key: 'closed',      label: 'Closed' },
];

export default function SnagListScreen() {
  const router = useRouter();
  const { projectId } = useLocalSearchParams<{ projectId?: string }>();
  const { snags, isLoading, isRefreshing, refetch } = useSnags(projectId ?? null);

  const [activeFilter, setActiveFilter] = useState<SnagStatus | 'all'>('all');

  const filteredSnags = activeFilter === 'all'
    ? snags
    : snags.filter((s) => s.status === activeFilter);

  const openCount = snags.filter(s => s.status === 'open' || s.status === 'in_progress').length;
  const fixedCount = snags.filter(s => s.status === 'fixed').length;

  const handlePress = useCallback((snag: SnagItem) => {
    router.push({
      pathname: '/(app)/(supervisor)/snags/[id]',
      params: { id: snag.id },
    });
  }, [router]);

  const renderItem = ({ item }: { item: SnagItem }) => {
    const statusConfig = SNAG_STATUS_CONFIG[item.status];
    const severityConfig = SNAG_SEVERITY_CONFIG[item.severity];

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => handlePress(item)}
        activeOpacity={0.75}
      >
        <View style={[styles.severityBorder, { backgroundColor: severityConfig.colour }]} />
        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <View style={styles.severityWrap}>
              <Text style={styles.severityIcon}>{severityConfig.icon}</Text>
              <Text style={[styles.severityLabel, { color: severityConfig.colour }]}>
                {severityConfig.label}
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: statusConfig.bgColour }]}>
              <Text style={[styles.statusText, { color: statusConfig.colour }]}>
                {statusConfig.label}
              </Text>
            </View>
          </View>

          <View style={styles.bodyRow}>
            {item.photo_url ? (
              <Image source={{ uri: item.photo_url }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, styles.thumbFallback]}>
                <Text style={styles.thumbIcon}>📷</Text>
              </View>
            )}
            <View style={styles.descWrap}>
              <Text style={styles.description} numberOfLines={2}>
                {item.description || 'Voice note recorded'}
              </Text>
              {item.assignee && (
                <Text style={styles.assignee}>
                  Assigned to: {item.assignee.first_name} {item.assignee.last_name}
                </Text>
              )}
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>🎉</Text>
      <Text style={styles.emptyTitle}>Zero Snags</Text>
      <Text style={styles.emptyBody}>
        {activeFilter === 'all'
          ? "There are no quality issues logged for this project."
          : `No ${activeFilter.replace('_', ' ')} snags found.`}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Snag List</Text>
        <View style={{ width: 60 }} />
      </View>

      {snags.length > 0 && (
        <View style={styles.statsRow}>
          {fixedCount > 0 && (
            <View style={[styles.statChip, { borderColor: Colors.info }]}>
              <Text style={[styles.statNum, { color: Colors.info }]}>{fixedCount}</Text>
              <Text style={styles.statLabel}>Review</Text>
            </View>
          )}
          {openCount > 0 && (
            <View style={[styles.statChip, { borderColor: Colors.error }]}>
              <Text style={[styles.statNum, { color: Colors.error }]}>{openCount}</Text>
              <Text style={styles.statLabel}>Open</Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.filtersWrap}>
        <FlatList
          horizontal
          data={FILTERS}
          showsHorizontalScrollIndicator={false}
          keyExtractor={item => item.key}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.filterPill,
                activeFilter === item.key && styles.filterPillActive,
              ]}
              onPress={() => setActiveFilter(item.key)}
            >
              <Text style={[
                styles.filterText,
                activeFilter === item.key && styles.filterTextActive,
              ]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.filters}
        />
      </View>

      {isLoading ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={Colors.accent} />
        </View>
      ) : (
        <FlatList
          data={filteredSnags}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={() => refetch(true)} tintColor={Colors.accent} />
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push({
          pathname: '/(app)/(supervisor)/snags/create',
          params: projectId ? { projectId } : {},
        })}
        activeOpacity={0.85}
      >
        <Text style={styles.fabText}>+ Snag</Text>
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

  filtersWrap: { height: 44, marginBottom: Spacing[2] },
  filters: { paddingHorizontal: Spacing.screenPaddingH, gap: Spacing[2] },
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
  filterText: { fontSize: 13, fontWeight: '500', color: Colors.textSecondary },
  filterTextActive: { color: Colors.accent, fontWeight: '700' },

  list: { paddingHorizontal: Spacing.screenPaddingH, paddingBottom: 100 },
  card: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: Spacing[3],
    overflow: 'hidden',
  },
  severityBorder: { width: 4 },
  cardContent: { flex: 1, padding: Spacing[3] },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing[2],
  },
  severityWrap: { flexDirection: 'row', alignItems: 'center', gap: Spacing[1] },
  severityIcon: { fontSize: 12 },
  severityLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  statusBadge: {
    paddingHorizontal: Spacing[2],
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  statusText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  bodyRow: { flexDirection: 'row', gap: Spacing[3] },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceElevated,
  },
  thumbFallback: { justifyContent: 'center', alignItems: 'center' },
  thumbIcon: { fontSize: 24 },
  descWrap: { flex: 1, justifyContent: 'center' },
  description: { fontSize: 14, color: Colors.textPrimary, lineHeight: 20 },
  assignee: { fontSize: 12, color: Colors.textTertiary, marginTop: Spacing[1] },

  loadingState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyState: { alignItems: 'center', marginTop: Spacing[12], paddingHorizontal: Spacing[8] },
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
  fabText: { fontSize: 16, fontWeight: '800', color: Colors.textInverse },
});
