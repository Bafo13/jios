import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,
  ActivityIndicator, Alert, TextInput, Modal
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useApprovals } from '../../../../src/hooks/useApprovals';
import type { Approval } from '../../../../src/types/approvalTypes';

export default function ApprovalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { fetchApproval, approve, reject, isLoading } = useApprovals();

  const [approval, setApproval] = useState<Approval | null>(null);
  const [fetching, setFetching] = useState(true);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [startTime] = useState(Date.now());

  useEffect(() => {
    (async () => {
      const data = await fetchApproval(id);
      setApproval(data);
      setFetching(false);
    })();
  }, [id]);

  const handleApprove = async () => {
    const elapsed = Math.round((Date.now() - startTime) / 1000);

    Alert.alert(
      'Confirm Approval',
      `Are you sure you want to approve "${approval?.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          style: 'default',
          onPress: async () => {
            const success = await approve(id);
            if (success) {
              Alert.alert(
                '✅ Approved',
                `Approved in ${elapsed}s.${elapsed <= 45 ? ' Great speed!' : ''}`,
                [{ text: 'OK', onPress: () => router.back() }]
              );
            }
          }
        }
      ]
    );
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      Alert.alert('Reason Required', 'Please provide a rejection reason.');
      return;
    }
    const success = await reject(id, rejectReason.trim());
    if (success) {
      setShowRejectModal(false);
      router.back();
    }
  };

  if (fetching) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  if (!approval) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.errorText}>Approval not found.</Text>
      </View>
    );
  }

  const typeLabel = approval.type === 'variation' ? 'Variation Order'
    : approval.type === 'material' ? 'Material Request'
    : 'Factory Set Out';

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Type Header */}
        <View style={styles.typeHeader}>
          <Text style={styles.typeLabel}>{typeLabel}</Text>
          <Text style={styles.projectBadge}>{approval.projects?.name}</Text>
        </View>

        {/* Title & Description */}
        <Text style={styles.title}>{approval.title}</Text>
        {approval.description && (
          <Text style={styles.description}>{approval.description}</Text>
        )}

        {/* Cost (Variations) */}
        {approval.cost_amount != null && (
          <View style={styles.costBox}>
            <Text style={styles.costLabel}>Variation Cost</Text>
            <Text style={styles.costValue}>
              R{approval.cost_amount.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}
            </Text>
          </View>
        )}

        {/* Stock Context (Material Requests) */}
        {approval.type === 'material' && approval.stock_context && Object.keys(approval.stock_context).length > 0 && (
          <View style={styles.stockBox}>
            <Text style={styles.stockTitle}>Current Stock Context</Text>
            {Object.entries(approval.stock_context).map(([k, v]) => (
              <Text key={k} style={styles.stockItem}>• {k}: {String(v)}</Text>
            ))}
          </View>
        )}

        {/* Photos */}
        {approval.photos.length > 0 && (
          <View style={styles.photoSection}>
            <Text style={styles.photoTitle}>Supporting Photos</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photoRow}>
              {approval.photos.map((uri, idx) => (
                <Image key={idx} source={{ uri }} style={styles.photo} />
              ))}
            </ScrollView>
          </View>
        )}

        {/* Requester Info */}
        <View style={styles.requesterBox}>
          <Text style={styles.requesterLabel}>Requested by</Text>
          <Text style={styles.requesterName}>
            {approval.requester?.first_name} {approval.requester?.last_name}
          </Text>
          <Text style={styles.requesterRole}>
            {approval.requester?.role?.toUpperCase()}
          </Text>
          <Text style={styles.createdAt}>
            {new Intl.DateTimeFormat('en-GB', {
              dateStyle: 'medium', timeStyle: 'short'
            }).format(new Date(approval.created_at))}
          </Text>
        </View>
      </ScrollView>

      {/* Action Footer */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.rejectBtn}
          onPress={() => setShowRejectModal(true)}
          disabled={isLoading}
        >
          <Text style={styles.rejectBtnText}>Reject</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.approveBtn}
          onPress={handleApprove}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color={Colors.textInverse} />
          ) : (
            <Text style={styles.approveBtnText}>✓ Approve</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Reject Modal */}
      <Modal visible={showRejectModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Reason for Rejection</Text>
            <TextInput
              style={styles.modalInput}
              multiline
              numberOfLines={4}
              placeholder="Explain why this is being rejected..."
              placeholderTextColor={Colors.textTertiary}
              value={rejectReason}
              onChangeText={setRejectReason}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => { setShowRejectModal(false); setRejectReason(''); }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirm} onPress={handleReject} disabled={isLoading}>
                {isLoading ? (
                  <ActivityIndicator color={Colors.textInverse} />
                ) : (
                  <Text style={styles.modalConfirmText}>Confirm Rejection</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.screenPaddingH, paddingBottom: 40 },
  errorText: { ...TextStyles.body, color: Colors.textTertiary },

  typeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing[3],
    marginTop: Spacing[4],
  },
  typeLabel: {
    ...TextStyles.caption,
    color: Colors.warning,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  projectBadge: { ...TextStyles.caption, color: Colors.accent, fontWeight: '600' },

  title: { ...TextStyles.h1, color: Colors.textPrimary, marginBottom: Spacing[3] },
  description: { ...TextStyles.body, color: Colors.textSecondary, marginBottom: Spacing[4], lineHeight: 24 },

  costBox: {
    backgroundColor: Colors.warningSurface,
    borderWidth: 1,
    borderColor: Colors.warning,
    borderRadius: Radius.md,
    padding: Spacing[4],
    marginBottom: Spacing[4],
  },
  costLabel: { ...TextStyles.caption, color: Colors.warning, fontWeight: '600', marginBottom: 4 },
  costValue: { fontSize: 32, fontWeight: '800', color: Colors.warning },

  stockBox: {
    backgroundColor: Colors.infoSurface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.info,
    padding: Spacing[4],
    marginBottom: Spacing[4],
  },
  stockTitle: { ...TextStyles.h3, color: Colors.info, marginBottom: Spacing[2] },
  stockItem: { ...TextStyles.body, color: Colors.textPrimary, marginBottom: 4 },

  photoSection: { marginBottom: Spacing[4] },
  photoTitle: { ...TextStyles.h3, color: Colors.textPrimary, marginBottom: Spacing[2] },
  photoRow: { flexDirection: 'row' },
  photo: { width: 160, height: 120, borderRadius: Radius.md, marginRight: Spacing[3] },

  requesterBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing[4],
  },
  requesterLabel: { ...TextStyles.caption, color: Colors.textTertiary, marginBottom: 4 },
  requesterName: { ...TextStyles.h3, color: Colors.textPrimary },
  requesterRole: { ...TextStyles.caption, color: Colors.accent, fontWeight: '600', marginTop: 2 },
  createdAt: { ...TextStyles.caption, color: Colors.textTertiary, marginTop: Spacing[2] },

  footer: {
    flexDirection: 'row',
    gap: Spacing[3],
    padding: Spacing.screenPaddingH,
    paddingBottom: Spacing.safeAreaBottom + Spacing[4],
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
  },
  rejectBtn: {
    flex: 1,
    paddingVertical: Spacing[4],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.error,
    alignItems: 'center',
  },
  rejectBtnText: { ...TextStyles.body, color: Colors.error, fontWeight: '700' },
  approveBtn: {
    flex: 2,
    backgroundColor: Colors.success,
    paddingVertical: Spacing[4],
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  approveBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '800', fontSize: 18 },

  modalOverlay: { flex: 1, backgroundColor: '#000000AA', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing[6],
    paddingBottom: Spacing.safeAreaBottom + Spacing[4],
  },
  modalTitle: { ...TextStyles.h2, color: Colors.textPrimary, marginBottom: Spacing[4] },
  modalInput: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderRadius: Radius.sm,
    padding: Spacing[3],
    color: Colors.textPrimary,
    ...TextStyles.body,
    textAlignVertical: 'top',
    minHeight: 100,
    marginBottom: Spacing[4],
  },
  modalActions: { flexDirection: 'row', gap: Spacing[3] },
  modalCancel: {
    flex: 1,
    paddingVertical: Spacing[4],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    alignItems: 'center',
  },
  modalCancelText: { ...TextStyles.body, color: Colors.textSecondary, fontWeight: '600' },
  modalConfirm: {
    flex: 2,
    paddingVertical: Spacing[4],
    borderRadius: Radius.md,
    backgroundColor: Colors.error,
    alignItems: 'center',
  },
  modalConfirmText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
});
