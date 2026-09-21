import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../src/constants/theme';
import { useAuth } from '../../../src/hooks/useAuth';
import { useDelivery } from '../../../src/hooks/useDelivery';
import type { Delivery } from '../../../src/types/deliveryTypes';

export default function DriverDashboard() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const { fetchMyDeliveries, isLoading } = useDelivery();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    const data = await fetchMyDeliveries();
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
    // Route based on current status
    switch (delivery.status) {
      case 'scheduled':
        router.push(`/(app)/(driver)/${delivery.id}/vehicle-check` as any);
        break;
      case 'loading':
        router.push(`/(app)/(driver)/${delivery.id}/loading` as any);
        break;
      case 'in_transit':
        router.push(`/(app)/(driver)/${delivery.id}/driving` as any);
        break;
      case 'arrived':
      case 'confirming':
        router.push(`/(app)/(driver)/${delivery.id}/handover` as any);
        break;
      case 'complete':
        // maybe view details
        break;
    }
  };

  const renderDelivery = ({ item }: { item: Delivery }) => (
    <TouchableOpacity 
      style={styles.card} 
      onPress={() => handleDeliveryPress(item)}
      disabled={item.status === 'complete'}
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
          Scheduled: {new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(item.scheduled_date))}
        </Text>
      </View>

      <View style={styles.cardBody}>
        <Text style={styles.cardDetail}>
          <Text style={styles.detailLabel}>Destination:</Text> {item.projects?.address}
        </Text>
        <Text style={styles.cardDetail}>
          <Text style={styles.detailLabel}>Vehicle:</Text> {item.vehicles?.registration}
        </Text>
        {item.notes && (
          <Text style={styles.cardDetail}>
            <Text style={styles.detailLabel}>Notes:</Text> {item.notes}
          </Text>
        )}
      </View>

      {item.status !== 'complete' && (
        <View style={styles.cardFooter}>
          <Text style={styles.actionText}>
            {item.status === 'scheduled' ? 'Start Vehicle Check ›' :
             item.status === 'loading' ? 'Continue Loading ›' :
             item.status === 'in_transit' ? 'Resume Driving Mode ›' :
             item.status === 'arrived' ? 'Start Handover ›' : 
             'View ›'}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[TextStyles.h1, styles.title]}>Deliveries</Text>
        <Text style={[TextStyles.body, styles.subtitle]}>
          Welcome back, {user?.first_name || 'Moses'} 🚚
        </Text>
        <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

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
            <Text style={styles.emptyText}>No deliveries scheduled for today.</Text>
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
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[4],
    paddingBottom: Spacing[6],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
    position: 'relative'
  },
  title: {
    color: Colors.accent,
    marginBottom: Spacing[1]
  },
  subtitle: {
    color: Colors.textSecondary
  },
  logoutBtn: {
    position: 'absolute',
    right: Spacing.screenPaddingH,
    top: Spacing.safeAreaTop + Spacing[4],
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderRadius: Radius.sm,
  },
  logoutText: {
    ...TextStyles.caption,
    color: Colors.error,
    fontWeight: '600'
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
    backgroundColor: Colors.accentSurface,
    padding: Spacing[3],
    alignItems: 'center',
  },
  actionText: {
    ...TextStyles.body,
    color: Colors.accent,
    fontWeight: '600',
  },
  emptyText: {
    ...TextStyles.body,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginTop: Spacing[10],
  }
});
