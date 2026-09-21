import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, TextInput, Modal, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useApprovals } from '../../../../src/hooks/useApprovals';
import type { Approval, ApprovalType } from '../../../../src/types/approvalTypes';

const TYPE_LABELS: Record<ApprovalType, string> = {
  variation: 'Variation Order',
  material: 'Material Request',
  set_out: 'Factory Set Out',
};

const TYPE_EMOJIS: Record<ApprovalType, string> = {
  variation: '💸',
  material: '📦',
  set_out: '🏭',
};

const TYPE_COLORS: Record<ApprovalType, string> = {
  variation: Colors.warning,
  material: Colors.info,
  set_out: '#E67E22',
};

export default function ApprovalsInboxScreen() {
  const router = useRouter();
  const { fetchPendingApprovals, isLoading } = useApprovals();
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<ApprovalType | 'all'>('all');

  const load = async () => {
    const data = await fetchPendingApprovals();
    setApprovals(data);
  };

  useFocusEffect(useCallback(() => { load(); }, []));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const filtered = filter === 'all' ? approvals : approvals.filter(a => a.type === filter);

  const renderApproval = ({ item }: { item: Approval }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/(app)/(director)/approvals/${item.id}` as any)}
      activeOpacity={0.8}
    >
      <View style={styles.cardTopRow}>
        <View style={[styles.typeBadge, { backgroundColor: TYPE_COLORS[item.type] + '20' }]}>
          <Text style={styles.typeEmoji}>{TYPE_EMOJIS[item.type]}</Text>
          <Text style={[styles.typeLabel, { color: TYPE_COLORS[item.type] }]}>
            {TYPE_LABELS[item.type]}
          </Text>
        </View>
        <Text style={styles.projectName}>{item.projects?.name}</Text>
      </View>

      <Text style={styles.title}>{item.title}</Text>
      {item.cost_amount != null && (
        <Text style={styles.cost}>
          Cost: R{item.cost_amount.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}
        </Text>
      )}
      <Text style={styles.requester}>
        Requested by {item.requester?.first_name} {item.requester?.last_name}
      </Text>

      <View style={styles.cardFooter}>
        <Text style={styles.approveHint}>Tap to review and approve ›</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Approvals</Text>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterBar}>
        {(['all', 'variation', 'material', 'set_out'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterTab, filter === f && styles.filterTabActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterTabText, filter === f && styles.filterTabTextActive]}>
              {f === 'all' ? 'All' : TYPE_LABELS[f as ApprovalType].split(' ')[0]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading && !refreshing && approvals.length === 0 ? (
        <ActivityIndicator style={{ marginTop: Spacing[10] }} color={Colors.accent} size="large" />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderApproval}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
          ListEmptyComponent={
            <Text style={styles.emptyText}>🎉 No pending approvals!</Text>
          }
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
    paddingBottom: Spacing[3],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  headerTitle: { ...TextStyles.h1, color: Colors.textPrimary },

  filterBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.screenPaddingH,
    paddingBottom: Spacing[3],
    gap: Spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  filterTab: {
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderRadius: Radius.sm,
    backgroundColor: Colors.background,
  },
  filterTabActive: { backgroundColor: Colors.accent },
  filterTabText: { ...TextStyles.caption, color: Colors.textSecondary, fontWeight: '600' },
  filterTabTextActive: { color: Colors.textInverse },

  list: { padding: Spacing.screenPaddingH, gap: Spacing[4], paddingBottom: 100 },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    overflow: 'hidden',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing[4],
    paddingBottom: Spacing[2],
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[2],
    paddingVertical: Spacing[1],
    borderRadius: Radius.sm,
    gap: 4,
  },
  typeEmoji: { fontSize: 12 },
  typeLabel: { ...TextStyles.caption, fontWeight: '700' },
  projectName: { ...TextStyles.caption, color: Colors.textTertiary },

  title: { ...TextStyles.h3, color: Colors.textPrimary, paddingHorizontal: Spacing[4], paddingBottom: Spacing[1] },
  cost: { ...TextStyles.body, color: Colors.warning, fontWeight: '600', paddingHorizontal: Spacing[4], paddingBottom: Spacing[1] },
  requester: { ...TextStyles.caption, color: Colors.textSecondary, paddingHorizontal: Spacing[4], paddingBottom: Spacing[3] },

  cardFooter: {
    backgroundColor: Colors.accentSurface,
    padding: Spacing[3],
    alignItems: 'center',
  },
  approveHint: { ...TextStyles.caption, color: Colors.accent, fontWeight: '700' },

  emptyText: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing[10],
  },
});
