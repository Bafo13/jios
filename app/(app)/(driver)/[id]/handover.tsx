import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useDelivery } from '../../../../src/hooks/useDelivery';

export default function DriverHandoverScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { submitHandover, updateDeliveryStatus, isLoading } = useDelivery();
  
  // Mock expected packages
  const [expectedPackages] = useState(['PKG-001', 'PKG-002', 'PKG-003']); 
  const [damagedPackages, setDamagedPackages] = useState<string[]>([]);
  const [signature, setSignature] = useState('');

  const toggleDamage = (pkg: string) => {
    setDamagedPackages(prev => 
      prev.includes(pkg) ? prev.filter(p => p !== pkg) : [...prev, pkg]
    );
  };

  const handleHandover = async () => {
    if (!signature) {
      Alert.alert('Signature Required', 'Driver signature is required.');
      return;
    }

    // Since this is the driver side, the receiver signature comes later from supervisor app
    // We submit handover record and change status to 'confirming'
    const success = await submitHandover(
      id,
      '00000000-0000-0000-0000-000000000000', // Mock receiver UUID
      expectedPackages,
      damagedPackages,
      signature
    );

    if (success) {
      await updateDeliveryStatus(id, 'confirming');
      router.replace('/(app)/(driver)/' as any);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        
        <View style={styles.header}>
          <Text style={styles.title}>Delivery Handover</Text>
          <Text style={styles.subtitle}>
            Please confirm condition of delivered items. Tap any damaged items.
          </Text>
        </View>

        <View style={styles.list}>
          {expectedPackages.map(pkg => {
            const isDamaged = damagedPackages.includes(pkg);
            return (
              <TouchableOpacity 
                key={pkg} 
                style={[styles.packageItem, isDamaged && styles.packageItemDamaged]}
                onPress={() => toggleDamage(pkg)}
              >
                <Text style={[styles.packageText, isDamaged && styles.packageTextDamaged]}>
                  {pkg}
                </Text>
                {isDamaged ? (
                  <Text style={styles.damagedIcon}>⚠️ Damaged</Text>
                ) : (
                  <Text style={styles.okIcon}>✅ OK</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.signatureSection}>
          <Text style={styles.signatureLabel}>Driver Signature (Type Name)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Moses Sibiya"
            placeholderTextColor={Colors.textTertiary}
            value={signature}
            onChangeText={setSignature}
          />
        </View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.primaryBtn, !signature && { opacity: 0.5 }]} 
          onPress={handleHandover}
          disabled={isLoading || !signature}
        >
          {isLoading ? (
            <ActivityIndicator color={Colors.textInverse} />
          ) : (
            <Text style={styles.primaryBtnText}>Handover to Supervisor</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.screenPaddingH, paddingBottom: 40 },
  header: { marginBottom: Spacing[6], marginTop: Spacing[4] },
  title: { ...TextStyles.h1, color: Colors.textPrimary, marginBottom: Spacing[1] },
  subtitle: { ...TextStyles.body, color: Colors.textSecondary },
  
  list: { gap: Spacing[2], marginBottom: Spacing[6] },
  packageItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing[4],
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  packageItemDamaged: {
    backgroundColor: Colors.errorSurface,
    borderColor: Colors.error,
  },
  packageText: { ...TextStyles.body, color: Colors.textPrimary, fontWeight: '600' },
  packageTextDamaged: { color: Colors.error },
  okIcon: { ...TextStyles.caption, color: Colors.success, fontWeight: '600' },
  damagedIcon: { ...TextStyles.caption, color: Colors.error, fontWeight: '600' },

  signatureSection: { gap: Spacing[2] },
  signatureLabel: { ...TextStyles.h3, color: Colors.textPrimary },
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderRadius: Radius.sm,
    padding: Spacing[4],
    color: Colors.textPrimary,
    ...TextStyles.body,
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
  primaryBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
});
