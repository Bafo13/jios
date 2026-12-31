import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useDelivery } from '../../../../src/hooks/useDelivery';
import * as Location from 'expo-location';

export default function DrivingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { updateDeliveryStatus, logGpsEvent, isLoading } = useDelivery();
  
  const [eta] = useState('14:30'); // Mock ETA
  const [destination] = useState('123 Construction Site Rd'); // Mock Destination
  const [isNearDestination, setIsNearDestination] = useState(Platform.OS === 'web');

  useEffect(() => {
    let locationSubscription: Location.LocationSubscription | null = null;

    const startTracking = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setIsNearDestination(true);
          return;
        }

        locationSubscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 10000,
            distanceInterval: 50,
          },
          (location) => {
            logGpsEvent(id, location.coords.latitude, location.coords.longitude, 'in_transit');
            if (!isNearDestination) {
              setIsNearDestination(true);
            }
          }
        );
      } catch {
        setIsNearDestination(true);
      }
    };

    startTracking();

    return () => {
      if (locationSubscription) {
        locationSubscription.remove();
      }
    };
  }, [id, logGpsEvent, isNearDestination]);

  const handleArrived = async () => {
    const success = await updateDeliveryStatus(id, 'arrived', true);
    if (success) {
      router.replace(`/(app)/(driver)/${id}/handover` as any);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        
        <View style={styles.topSection}>
          <Text style={styles.label}>Navigating to</Text>
          <Text style={styles.destination} numberOfLines={2}>
            {destination}
          </Text>
        </View>

        <View style={styles.middleSection}>
          <Text style={styles.etaLabel}>Estimated Arrival</Text>
          <Text style={styles.etaTime}>{eta}</Text>
        </View>

        <View style={styles.bottomSection}>
          <TouchableOpacity 
            style={[styles.arrivedBtn, !isNearDestination && styles.arrivedBtnDisabled]}
            onPress={handleArrived}
            disabled={!isNearDestination || isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={Colors.textInverse} size="large" />
            ) : (
              <Text style={styles.arrivedBtnText}>
                {isNearDestination ? 'I HAVE ARRIVED' : 'APPROACHING DESTINATION...'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    padding: Spacing.screenPaddingH,
  },
  topSection: {
    alignItems: 'center',
    marginTop: Spacing[10],
  },
  label: {
    ...TextStyles.h3,
    color: Colors.textSecondary,
    marginBottom: Spacing[2],
  },
  destination: {
    ...TextStyles.h1,
    color: Colors.textPrimary,
    textAlign: 'center',
    fontSize: 32,
    lineHeight: 40,
  },
  middleSection: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  etaLabel: {
    ...TextStyles.h3,
    color: Colors.accent,
    marginBottom: Spacing[2],
  },
  etaTime: {
    fontSize: 72,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  bottomSection: {
    marginBottom: Spacing[10],
  },
  arrivedBtn: {
    backgroundColor: Colors.success,
    paddingVertical: Spacing[6],
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.success,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  arrivedBtnDisabled: {
    backgroundColor: Colors.surfaceElevated,
    shadowOpacity: 0,
    elevation: 0,
  },
  arrivedBtnText: {
    ...TextStyles.h2,
    color: Colors.textInverse,
    fontWeight: '800',
  }
});
