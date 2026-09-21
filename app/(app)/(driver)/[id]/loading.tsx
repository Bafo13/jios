import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useDelivery } from '../../../../src/hooks/useDelivery';
// Mock scanner for this iteration since we don't have a hardware barcode scanner hooked up yet
// We will simulate a QR scanner reading package IDs

export default function LoadingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { submitLoadingRecord, updateDeliveryStatus, isLoading } = useDelivery();
  
  const [scannedPackages, setScannedPackages] = useState<string[]>([]);
  const [expectedPackages] = useState(['PKG-001', 'PKG-002', 'PKG-003']); // In a real app, fetched from Job/Delivery details

  const simulateScan = (pkgId: string) => {
    if (!scannedPackages.includes(pkgId)) {
      setScannedPackages(prev => [...prev, pkgId]);
    }
  };

  const allScanned = expectedPackages.every(pkg => scannedPackages.includes(pkg));

  const handleComplete = async () => {
    if (!allScanned) return;

    const success = await submitLoadingRecord(id, scannedPackages);
    if (success) {
      await updateDeliveryStatus(id, 'in_transit');
      router.replace(`/(app)/(driver)/${id}/driving` as any);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Loading Verification</Text>
        <Text style={styles.subHeaderText}>
          Scan all packages before departure
        </Text>
      </View>

      <View style={styles.progressBox}>
        <Text style={styles.progressText}>
          {scannedPackages.length} / {expectedPackages.length} Scanned
        </Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${(scannedPackages.length / expectedPackages.length) * 100}%` }]} />
        </View>
      </View>

      <ScrollView style={styles.list}>
        {expectedPackages.map(pkg => {
          const isScanned = scannedPackages.includes(pkg);
          return (
            <TouchableOpacity 
              key={pkg} 
              style={[styles.packageItem, isScanned && styles.packageItemScanned]}
              onPress={() => simulateScan(pkg)}
              disabled={isScanned}
            >
              <Text style={[styles.packageText, isScanned && styles.packageTextScanned]}>
                {pkg}
              </Text>
              {isScanned ? (
                <Text style={styles.scannedIcon}>✅</Text>
              ) : (
                <Text style={styles.scanBtn}>Tap to Scan</Text>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {allScanned && (
        <View style={styles.footer}>
          <TouchableOpacity 
            style={styles.primaryBtn} 
            onPress={handleComplete}
            disabled={isLoading}
          >
            {isLoading ? <ActivityIndicator color={Colors.textInverse} /> : <Text style={styles.primaryBtnText}>Complete Loading</Text>}
          </TouchableOpacity>
        </View>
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
    padding: Spacing.screenPaddingH,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  headerText: {
    ...TextStyles.h2,
    color: Colors.textPrimary,
  },
  subHeaderText: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    marginTop: Spacing[1],
  },
  progressBox: {
    padding: Spacing.screenPaddingH,
    backgroundColor: Colors.surface,
    marginTop: Spacing[2],
  },
  progressText: {
    ...TextStyles.h3,
    color: Colors.accent,
    marginBottom: Spacing[2],
  },
  progressBar: {
    height: 8,
    backgroundColor: Colors.surfaceBorder,
    borderRadius: Radius.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent,
  },
  list: {
    flex: 1,
    padding: Spacing.screenPaddingH,
  },
  packageItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing[4],
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: Spacing[2],
  },
  packageItemScanned: {
    backgroundColor: Colors.successSurface,
    borderColor: Colors.success,
  },
  packageText: {
    ...TextStyles.body,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  packageTextScanned: {
    color: Colors.success,
  },
  scanBtn: {
    ...TextStyles.caption,
    color: Colors.accent,
    fontWeight: '600',
  },
  scannedIcon: {
    fontSize: 16,
  },
  footer: {
    padding: Spacing.screenPaddingH,
    paddingBottom: Spacing.safeAreaBottom + Spacing[4],
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
  },
  primaryBtn: {
    backgroundColor: Colors.accent,
    paddingVertical: Spacing[4],
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  primaryBtnText: {
    ...TextStyles.body,
    color: Colors.textInverse,
    fontWeight: '700',
  },
});
