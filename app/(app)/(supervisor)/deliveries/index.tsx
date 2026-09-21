import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useDelivery } from '../../../../src/hooks/useDelivery';
import type { Delivery } from '../../../../src/types/deliveryTypes';

export default function SupervisorDeliveriesScreen() {
  const router = useRouter();
  const { fetchAllDeliveries, isLoading } = useDelivery();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    const data = await fetchAllDeliveries();
    setDeliveries(data);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return Colors.info;
      case 'loading': return Colors.warning;
      case 'in_transit': return Colors.accent;
      case 'arrived': return Colors.success;
      case 'confirming': return Colors.warning;
      case 'complete': return Colors.success;
      default: return Colors.textTertiary;
    }
  };

  const handleDeliveryPress = (delivery: Delivery) => {
    if (delivery.status === 'confirming') {
      router.push(`/(app)/(supervisor)/deliveries/${delivery.id}/handover` as any);
    } else {
      // Could push to a general delivery detail screen if we have one
      alert(`Status: ${delivery.status}`);
    }
  };

  const renderDelivery = ({ item }: { item: Delivery }) => (
    <TouchableOpacity 
      style={styles.card} 
      onPress={() => handleDeliveryPress(item)}
      activeOpacity={0.8}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardTitleRow}>
          <Text style={styles.cardTitle}>{item.projects?.name || 'Unknown Project'}</Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
            <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
              {item.status.replace('_', ' ').toUpperCase()}
            </Text>
          </View>
        </View>
        <Text style={styles.cardSubtitle}>
          Driver: {item.profiles ? `${item.profiles.first_name} ${item.profiles.last_name}` : 'Unknown'}
        </Text>
      </View>

      <View style={styles.cardBody}>
        <Text style={styles.cardDetail}>
          <Text style={styles.detailLabel}>Vehicle:</Text> {item.vehicles?.registration}
        </Text>
        <Text style={styles.cardDetail}>
          <Text style={styles.detailLabel}>Scheduled:</Text> {new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(item.scheduled_date))}
        </Text>
      </View>

      {item.status === 'confirming' && (
        <View style={styles.cardFooter}>
          <Text style={styles.actionText}>Awaiting Receiving Signature ›</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {isLoading && !refreshing && deliveries.length === 0 ? (
        <ActivityIndicator style={{ marginTop: Spacing[10] }} color={Colors.accent} size="large" />
      ) : (
        <FlatList
          data={deliveries}
          keyExtractor={(item) => item.id}
          renderItem={renderDelivery}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No active deliveries found.</Text>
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
  listContent: {
    padding: Spacing.screenPaddingH,
    paddingBottom: 100,
    gap: Spacing[4],
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    overflow: 'hidden',
  },
  cardHeader: {
    padding: Spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  cardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing[1],
  },
  cardTitle: {
    ...TextStyles.h3,
    color: Colors.textPrimary,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: Spacing[2],
    paddingVertical: Spacing[1],
    borderRadius: Radius.sm,
  },
  statusText: {
    ...TextStyles.caption,
    fontWeight: '700',
    fontSize: 10,
  },
  cardSubtitle: {
    ...TextStyles.caption,
    color: Colors.textSecondary,
  },
  cardBody: {
    padding: Spacing[4],
    gap: Spacing[2],
  },
  cardDetail: {
    ...TextStyles.body,
    color: Colors.textPrimary,
  },
  detailLabel: {
    color: Colors.textTertiary,
  },
  cardFooter: {
    backgroundColor: Colors.warningSurface,
    padding: Spacing[3],
    alignItems: 'center',
  },
  actionText: {
    ...TextStyles.body,
    color: Colors.warning,
    fontWeight: '600',
  },
  emptyText: {
    ...TextStyles.body,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginTop: Spacing[10],
  }
});
