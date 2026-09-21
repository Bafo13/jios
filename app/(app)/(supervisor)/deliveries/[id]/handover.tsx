import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../../src/constants/theme';
import { useDelivery } from '../../../../../src/hooks/useDelivery';
import { supabase } from '../../../../../src/lib/supabase';
import type { DeliveryHandover } from '../../../../../src/types/deliveryTypes';

export default function SupervisorHandoverScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { signHandover, updateDeliveryStatus, isLoading } = useDelivery();
  
  const [handoverRecord, setHandoverRecord] = useState<DeliveryHandover | null>(null);
  const [fetching, setFetching] = useState(true);
  const [signature, setSignature] = useState('');

  useEffect(() => {
    fetchHandover();
  }, [id]);

  const fetchHandover = async () => {
    try {
      const { data, error } = await supabase
        .from('delivery_handovers')
        .select('*')
        .eq('delivery_id', id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error;
      if (data) setHandoverRecord(data);
    } catch (err) {
      console.error('[fetchHandover]', err);
    } finally {
      setFetching(false);
    }
  };

  const handleConfirm = async () => {
    if (!signature) {
      Alert.alert('Signature Required', 'Please type your name to sign for receiving.');
      return;
    }
    if (!handoverRecord) return;

    const success = await signHandover(handoverRecord.id, signature);
    if (success) {
      await updateDeliveryStatus(id, 'complete');
      
      if (handoverRecord.damaged_packages?.length > 0) {
        Alert.alert(
          'Delivery Received with Damages',
          'A quality hold has been triggered for the damaged items. Justin has been notified.',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      } else {
        router.back();
      }
    }
  };

  if (fetching) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  if (!handoverRecord) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.errorText}>No handover record found for this delivery.</Text>
      </View>
    );
  }

  const damagedCount = handoverRecord.damaged_packages?.length || 0;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        
        <View style={styles.header}>
          <Text style={styles.title}>Receive Delivery</Text>
          <Text style={styles.subtitle}>
            The driver has arrived. Please confirm receipt and any damaged items.
          </Text>
        </View>

        <View style={styles.summaryBox}>
          <Text style={styles.summaryLabel}>Total Packages Received:</Text>
          <Text style={styles.summaryValue}>{handoverRecord.packages_received?.length || 0}</Text>
          
          <Text style={[styles.summaryLabel, { marginTop: Spacing[4] }]}>Damaged Packages:</Text>
          <Text style={[styles.summaryValue, damagedCount > 0 ? { color: Colors.error } : { color: Colors.success }]}>
            {damagedCount}
          </Text>
        </View>

        {damagedCount > 0 && (
          <View style={styles.damagedList}>
            <Text style={styles.damagedListTitle}>Damaged Items Detail</Text>
            {handoverRecord.damaged_packages.map((pkg: string) => (
              <View key={pkg} style={styles.damagedItem}>
                <Text style={styles.damagedItemText}>{pkg}</Text>
                <Text style={styles.damagedIcon}>⚠️</Text>
              </View>
            ))}
            <Text style={styles.warningText}>
              Receiving this delivery will automatically trigger a Quality Hold for these items.
            </Text>
          </View>
        )}

        <View style={styles.signatureSection}>
          <Text style={styles.signatureLabel}>Supervisor Signature (Type Name)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. David Nkosi"
            placeholderTextColor={Colors.textTertiary}
            value={signature}
            onChangeText={setSignature}
          />
        </View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.primaryBtn, !signature && { opacity: 0.5 }]} 
          onPress={handleConfirm}
          disabled={isLoading || !signature}
        >
          {isLoading ? (
            <ActivityIndicator color={Colors.textInverse} />
          ) : (
            <Text style={styles.primaryBtnText}>Sign & Confirm Receipt</Text>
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
  
  errorText: { ...TextStyles.body, color: Colors.textTertiary },

  summaryBox: {
    backgroundColor: Colors.surface,
    padding: Spacing[4],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: Spacing[6],
  },
  summaryLabel: { ...TextStyles.caption, color: Colors.textSecondary, marginBottom: 2 },
  summaryValue: { ...TextStyles.h2, color: Colors.textPrimary },

  damagedList: {
    marginBottom: Spacing[6],
    backgroundColor: Colors.errorSurface,
    padding: Spacing[4],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.error,
  },
  damagedListTitle: { ...TextStyles.h3, color: Colors.error, marginBottom: Spacing[3] },
  damagedItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    padding: Spacing[3],
    borderRadius: Radius.sm,
    marginBottom: Spacing[2],
  },
  damagedItemText: { ...TextStyles.body, color: Colors.textPrimary, fontWeight: '600' },
  damagedIcon: { fontSize: 16 },
  warningText: { ...TextStyles.caption, color: Colors.error, marginTop: Spacing[2] },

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
