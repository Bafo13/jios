import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../../src/constants/theme';
import { supabase } from '../../../../../src/lib/supabase';

interface GpsEvent {
  id: string;
  lat: number;
  lng: number;
  recorded_at: string;
}

export default function LiveTrackingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [delivery, setDelivery] = useState<any>(null);
  const [lastGps, setLastGps] = useState<GpsEvent | null>(null);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    fetchData();
    // Poll GPS every 15 seconds
    const interval = setInterval(fetchLatestGps, 15000);
    return () => clearInterval(interval);
  }, [id]);

  const fetchData = async () => {
    const { data } = await supabase
      .from('deliveries')
      .select('*, projects(name, address), profiles!driver_id(first_name, last_name), vehicles(registration)')
      .eq('id', id)
      .single();
    setDelivery(data);
    await fetchLatestGps();
    setFetching(false);
  };

  const fetchLatestGps = async () => {
    const { data } = await supabase
      .from('vehicle_gps_events')
      .select('*')
      .eq('delivery_id', id)
      .order('recorded_at', { ascending: false })
      .limit(1)
      .single();
    if (data) setLastGps(data as GpsEvent);
  };

  if (fetching) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  const formattedTime = lastGps
    ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(lastGps.recorded_at))
    : 'No signal yet';

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Live Tracking</Text>
        <View style={styles.liveDot} />
      </View>

      {/* Map Placeholder */}
      <View style={styles.mapPlaceholder}>
        {lastGps ? (
          <>
            <Text style={styles.mapIcon}>📍</Text>
            <Text style={styles.mapCoords}>
              {lastGps.lat.toFixed(5)}, {lastGps.lng.toFixed(5)}
            </Text>
            <Text style={styles.mapNote}>
              Last updated: {formattedTime}
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.mapIcon}>🗺️</Text>
            <Text style={styles.mapNote}>Waiting for driver's first GPS signal...</Text>
          </>
        )}
      </View>

      {/* Delivery Info */}
      <View style={styles.infoCard}>
        <Text style={styles.infoLabel}>DRIVER</Text>
        <Text style={styles.infoValue}>
          {delivery?.profiles?.first_name} {delivery?.profiles?.last_name}
        </Text>

        <Text style={[styles.infoLabel, { marginTop: Spacing[4] }]}>VEHICLE</Text>
        <Text style={styles.infoValue}>{delivery?.vehicles?.registration}</Text>

        <Text style={[styles.infoLabel, { marginTop: Spacing[4] }]}>DESTINATION</Text>
        <Text style={styles.infoValue}>{delivery?.projects?.name}</Text>
        <Text style={styles.infoSubValue}>{delivery?.projects?.address}</Text>

        <Text style={[styles.infoLabel, { marginTop: Spacing[4] }]}>STATUS</Text>
        <View style={[styles.statusBadge, delivery?.status === 'in_transit' ? styles.badgeTransit : styles.badgeOther]}>
          <Text style={styles.statusText}>{delivery?.status?.replace('_', ' ').toUpperCase()}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[2],
    paddingBottom: Spacing[4],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  backText: { ...TextStyles.body, color: Colors.accent },
  headerTitle: { ...TextStyles.h3, color: Colors.textPrimary },
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.success },

  mapPlaceholder: {
    flex: 1,
    backgroundColor: Colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing[3],
  },
  mapIcon: { fontSize: 64 },
  mapCoords: { ...TextStyles.h2, color: Colors.textPrimary, fontFamily: 'monospace' },
  mapNote: { ...TextStyles.caption, color: Colors.textSecondary },

  infoCard: {
    backgroundColor: Colors.surface,
    padding: Spacing[5],
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
  },
  infoLabel: { ...TextStyles.caption, color: Colors.textTertiary, fontWeight: '700', letterSpacing: 1 },
  infoValue: { ...TextStyles.h3, color: Colors.textPrimary, marginTop: 2 },
  infoSubValue: { ...TextStyles.caption, color: Colors.textSecondary },
  statusBadge: { paddingHorizontal: Spacing[3], paddingVertical: Spacing[1], borderRadius: Radius.sm, marginTop: Spacing[1], alignSelf: 'flex-start' },
  badgeTransit: { backgroundColor: Colors.accentSurface },
  badgeOther: { backgroundColor: Colors.surfaceElevated },
  statusText: { ...TextStyles.caption, color: Colors.accent, fontWeight: '700' },
});
