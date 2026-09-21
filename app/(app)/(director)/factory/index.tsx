import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useFactory } from '../../../../src/hooks/useFactory';
import type { ProductionStage } from '../../../../src/types/factoryTypes';

export default function DirectorFactoryDashboard() {
  const router = useRouter();
  const { fetchPendingReviews, isLoading } = useFactory();
  const [pendingStages, setPendingStages] = useState<(ProductionStage & { production_jobs: any })[]>([]);

  useEffect(() => {
    loadPending();
  }, []);

  const loadPending = async () => {
    const data = await fetchPendingReviews();
    setPendingStages(data);
  };

  const renderStage = ({ item }: { item: ProductionStage & { production_jobs: any } }) => {
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => router.push(`/(app)/(director)/factory/reviews/${item.id}`)}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.jobText}>
            Job {item.production_jobs?.job_number}
          </Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>NEEDS REVIEW</Text>
          </View>
        </View>
        <Text style={styles.stageTitle}>
          Stage {item.stage_number}: {item.stage_name}
        </Text>
        <Text style={styles.metaText}>
          Submitted: {new Date(item.submitted_at!).toLocaleString()}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={[TextStyles.h2, styles.title]}>Factory Approvals</Text>
        <View style={{ width: 50 }} />
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={Colors.accent} style={{ marginTop: Spacing[8] }} />
      ) : (
        <FlatList
          data={pendingStages}
          keyExtractor={(item) => item.id}
          renderItem={renderStage}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>No stages pending review.</Text>
              <Text style={styles.emptyStateSub}>Sipho is hard at work! 🏭</Text>
            </View>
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
  listContent: {
    padding: Spacing.screenPaddingH,
    gap: Spacing[4],
    paddingBottom: Spacing[10],
  },
  card: {
    backgroundColor: Colors.surface,
    padding: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.warning,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing[2],
  },
  jobText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  badge: {
    backgroundColor: Colors.warningSurface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  badgeText: {
    color: Colors.warning,
    fontSize: 10,
    fontWeight: '800',
  },
  stageTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing[2],
  },
  metaText: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  emptyState: {
    padding: Spacing[8],
    alignItems: 'center',
  },
  emptyStateText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: Spacing[2],
  },
  emptyStateSub: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
});
