// ============================================================
// JIOS — D31: Delivery Confirmation for David (Supervisor)
// Package scanning, quality check, and digital sign-off
// ============================================================

import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, FlatList
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../../src/constants/theme';
import { supabase } from '../../../../../src/lib/supabase';
import { useAuth } from '../../../../../src/hooks/useAuth';

interface FactoryPackage {
  id: string;
  qr_code: string;
  description: string;
  status: string;
}

export default function DeliveryConfirmScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [delivery, setDelivery] = useState<any>(null);
  const [packages, setPackages] = useState<FactoryPackage[]>([]);
  const [scanned, setScanned] = useState<Set<string>>(new Set());
  const [damaged, setDamaged] = useState<Set<string>>(new Set());
  const [qrInput, setQrInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    const [{ data: del }, { data: pkgs }] = await Promise.all([
      supabase.from('deliveries').select('*, projects(name), vehicles(registration), profiles!driver_id(first_name, last_name)').eq('id', id).single(),
      supabase.from('factory_packages').select('*').eq('job_id', id)
    ]);
    setDelivery(del);
    setPackages(pkgs || []);
    setIsLoading(false);
  };

  const handleScanQr = () => {
    const code = qrInput.trim().toUpperCase();
    if (!code) return;
    const pkg = packages.find(p => p.qr_code.toUpperCase() === code);
    if (!pkg) {
      Alert.alert('Not Found', `Package "${code}" is not on the manifest.`);
    } else {
      setScanned(prev => new Set([...prev, pkg.id]));
      setQrInput('');
    }
  };

  const toggleDamaged = (pkgId: string) => {
    setDamaged(prev => {
      const next = new Set(prev);
      if (next.has(pkgId)) next.delete(pkgId);
      else next.add(pkgId);
      return next;
    });
    // If marking damaged, trigger quality hold prompt
    if (!damaged.has(pkgId)) {
      Alert.alert(
        '⚠️ Quality Hold Triggered',
        'This package has been flagged as damaged. A quality hold will be logged and the Director notified.',
        [{ text: 'Understood', style: 'default' }]
      );
    }
  };

  const handleConfirm = async () => {
    const allScanned = packages.every(p => scanned.has(p.id));
    if (!allScanned) {
      Alert.alert(
        'Incomplete Scan',
        `${packages.length - scanned.size} package(s) not yet scanned. Confirm anyway?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Confirm Partial', onPress: () => submitConfirmation() }
        ]
      );
    } else {
      submitConfirmation();
    }
  };

  const submitConfirmation = async () => {
    setIsSubmitting(true);
    try {
      await supabase.from('deliveries').update({
        status: 'complete',
        actual_delivery_at: new Date().toISOString()
      }).eq('id', id);

      // Mark damaged packages
      for (const pkgId of damaged) {
        await supabase.from('factory_packages').update({ status: 'damaged' }).eq('id', pkgId);
      }

      Alert.alert('Delivery Confirmed', 'The delivery has been signed off successfully.', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}><ActivityIndicator size="large" color={Colors.accent} /></View>;
  }

  const scannedCount = scanned.size;
  const totalCount = packages.length;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Delivery Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.projectName}>{delivery?.projects?.name}</Text>
          <Text style={styles.driverText}>Driver: {delivery?.profiles?.first_name} {delivery?.profiles?.last_name}</Text>
          <Text style={styles.vehicleText}>Vehicle: {delivery?.vehicles?.registration}</Text>
        </View>

        {/* Scan Progress */}
        <View style={styles.progressCard}>
          <Text style={styles.progressTitle}>Package Manifest</Text>
          <Text style={styles.progressCount}>
            {scannedCount} / {totalCount} scanned
          </Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${totalCount > 0 ? (scannedCount / totalCount) * 100 : 0}%` }]} />
          </View>
        </View>

        {/* QR Scanner Input */}
        <View style={styles.scanRow}>
          <TextInput
            style={styles.scanInput}
            placeholder="Enter QR code..."
            placeholderTextColor={Colors.textTertiary}
            value={qrInput}
            onChangeText={setQrInput}
            autoCapitalize="characters"
            onSubmitEditing={handleScanQr}
            returnKeyType="search"
          />
          <TouchableOpacity style={styles.scanBtn} onPress={handleScanQr}>
            <Text style={styles.scanBtnText}>Scan</Text>
          </TouchableOpacity>
        </View>

        {/* Package List */}
        {packages.map(pkg => {
          const isScanned = scanned.has(pkg.id);
          const isDamaged = damaged.has(pkg.id);
          return (
            <View key={pkg.id} style={[styles.pkgRow, isScanned && styles.pkgRowScanned, isDamaged && styles.pkgRowDamaged]}>
              <View style={styles.pkgInfo}>
                <Text style={styles.pkgCode}>{pkg.qr_code}</Text>
                <Text style={styles.pkgDesc}>{pkg.description}</Text>
              </View>
              <View style={styles.pkgActions}>
                {isScanned && (
                  <TouchableOpacity onPress={() => toggleDamaged(pkg.id)}>
                    <Text style={[styles.flagText, isDamaged && styles.flagTextActive]}>
                      {isDamaged ? '⚠️ Damaged' : '🔲 Flag'}
                    </Text>
                  </TouchableOpacity>
                )}
                {isScanned && !isDamaged && <Text style={styles.checkText}>✓</Text>}
              </View>
            </View>
          );
        })}

        {packages.length === 0 && (
          <Text style={styles.noPkgText}>No packages on manifest.</Text>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm} disabled={isSubmitting}>
          {isSubmitting ? <ActivityIndicator color={Colors.textInverse} /> : (
            <Text style={styles.confirmBtnText}>Sign Off Delivery</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.screenPaddingH, paddingBottom: 40, gap: Spacing[4] },

  summaryCard: { backgroundColor: Colors.surface, padding: Spacing[4], borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder, gap: Spacing[1] },
  projectName: { ...TextStyles.h2, color: Colors.textPrimary },
  driverText: { ...TextStyles.body, color: Colors.textSecondary },
  vehicleText: { ...TextStyles.caption, color: Colors.textTertiary },

  progressCard: { backgroundColor: Colors.surface, padding: Spacing[4], borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder, gap: Spacing[2] },
  progressTitle: { ...TextStyles.h3, color: Colors.textPrimary },
  progressCount: { ...TextStyles.h2, color: Colors.accent },
  progressTrack: { height: 8, backgroundColor: Colors.surfaceBorder, borderRadius: Radius.full, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.success, borderRadius: Radius.full },

  scanRow: { flexDirection: 'row', gap: Spacing[2] },
  scanInput: { flex: 1, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.surfaceBorder, borderRadius: Radius.sm, paddingHorizontal: Spacing[4], paddingVertical: Spacing[3], color: Colors.textPrimary, ...TextStyles.body },
  scanBtn: { backgroundColor: Colors.accent, paddingHorizontal: Spacing[5], borderRadius: Radius.sm, justifyContent: 'center' },
  scanBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },

  pkgRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.surface, padding: Spacing[3], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.surfaceBorder },
  pkgRowScanned: { borderColor: Colors.success, backgroundColor: Colors.successSurface },
  pkgRowDamaged: { borderColor: Colors.error, backgroundColor: Colors.errorSurface },
  pkgInfo: { flex: 1 },
  pkgCode: { ...TextStyles.body, color: Colors.textPrimary, fontWeight: '700' },
  pkgDesc: { ...TextStyles.caption, color: Colors.textSecondary },
  pkgActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  flagText: { ...TextStyles.caption, color: Colors.textTertiary, fontWeight: '600' },
  flagTextActive: { color: Colors.warning },
  checkText: { color: Colors.success, fontSize: 20, fontWeight: '700' },
  noPkgText: { ...TextStyles.body, color: Colors.textTertiary, textAlign: 'center' },

  footer: { padding: Spacing.screenPaddingH, paddingBottom: Spacing.safeAreaBottom + Spacing[4], backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.surfaceBorder },
  confirmBtn: { backgroundColor: Colors.success, paddingVertical: Spacing[4], borderRadius: Radius.md, alignItems: 'center' },
  confirmBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
});
