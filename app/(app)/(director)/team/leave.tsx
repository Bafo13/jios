import { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Modal, TextInput, Alert, ActivityIndicator, RefreshControl
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useLeave } from '../../../../src/hooks/useSubcontractors';

export default function LeaveApprovalScreen() {
  const { fetchPending, reviewLeave, isLoading } = useLeave();
  const [requests, setRequests] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [rejectModal, setRejectModal] = useState<{ id: string } | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const load = async () => { setRequests(await fetchPending()); };
  useFocusEffect(useCallback(() => { load(); }, []));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const handleApprove = async (id: string) => {
    const ok = await reviewLeave(id, true);
    if (ok) { setRequests(prev => prev.filter(r => r.id !== id)); }
  };

  const handleReject = async () => {
    if (!rejectModal || !rejectionReason.trim()) {
      Alert.alert('Required', 'Please provide a reason for rejection.');
      return;
    }
    const ok = await reviewLeave(rejectModal.id, false, rejectionReason);
    if (ok) {
      setRequests(prev => prev.filter(r => r.id !== rejectModal.id));
      setRejectModal(null);
      setRejectionReason('');
    }
  };

  const renderItem = ({ item }: { item: any }) => {
    const name = `${item.profiles?.first_name} ${item.profiles?.last_name}`;
    const days = Math.ceil((new Date(item.end_date).getTime() - new Date(item.start_date).getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.role}>{item.profiles?.role?.replace('_', ' ').toUpperCase()}</Text>
          </View>
          <View style={styles.typeBadge}>
            <Text style={styles.typeText}>{item.type.toUpperCase()}</Text>
          </View>
        </View>
        <Text style={styles.dates}>{item.start_date} → {item.end_date} ({days} day{days !== 1 ? 's' : ''})</Text>
        {item.reason && <Text style={styles.reason}>"{item.reason}"</Text>}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.rejectBtn} onPress={() => setRejectModal({ id: item.id })}>
            <Text style={styles.rejectBtnText}>Reject</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.approveBtn} onPress={() => handleApprove(item.id)}>
            <Text style={styles.approveBtnText}>Approve</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Leave Requests</Text>
        <Text style={styles.subtitle}>{requests.length} pending</Text>
      </View>

      {isLoading && !refreshing && requests.length === 0 ? (
        <ActivityIndicator style={{ marginTop: Spacing[10] }} color={Colors.accent} size="large" />
      ) : (
        <FlatList
          data={requests}
          keyExtractor={i => i.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
          ListEmptyComponent={<Text style={styles.empty}>No pending leave requests.</Text>}
        />
      )}

      {/* Reject Modal */}
      <Modal visible={!!rejectModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Rejection Reason</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Explain why the leave is being rejected..."
              placeholderTextColor={Colors.textTertiary}
              value={rejectionReason}
              onChangeText={setRejectionReason}
              multiline
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => { setRejectModal(null); setRejectionReason(''); }}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalReject} onPress={handleReject}>
                <Text style={styles.modalRejectText}>Confirm Rejection</Text>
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
  header: {
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[4], paddingBottom: Spacing[4],
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder,
  },
  title: { ...TextStyles.h1, color: Colors.textPrimary },
  subtitle: { ...TextStyles.caption, color: Colors.warning, fontWeight: '700', marginTop: 2 },
  list: { padding: Spacing.screenPaddingH, gap: Spacing[4], paddingBottom: 100 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder, padding: Spacing[4], gap: Spacing[2] },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  name: { ...TextStyles.h3, color: Colors.textPrimary },
  role: { ...TextStyles.caption, color: Colors.textSecondary },
  typeBadge: { backgroundColor: Colors.accentSurface, paddingHorizontal: Spacing[2], paddingVertical: 2, borderRadius: Radius.sm },
  typeText: { ...TextStyles.caption, color: Colors.accent, fontWeight: '700' },
  dates: { ...TextStyles.body, color: Colors.textPrimary, fontWeight: '600' },
  reason: { ...TextStyles.body, color: Colors.textSecondary, fontStyle: 'italic' },
  actions: { flexDirection: 'row', gap: Spacing[3], marginTop: Spacing[2] },
  rejectBtn: { flex: 1, paddingVertical: Spacing[3], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.error, alignItems: 'center' },
  rejectBtnText: { ...TextStyles.body, color: Colors.error, fontWeight: '700' },
  approveBtn: { flex: 2, backgroundColor: Colors.success, paddingVertical: Spacing[3], borderRadius: Radius.md, alignItems: 'center' },
  approveBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
  empty: { ...TextStyles.body, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing[10] },
  modalOverlay: { flex: 1, backgroundColor: '#00000060', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: Colors.surface, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, padding: Spacing[5], paddingBottom: Spacing.safeAreaBottom + Spacing[5], gap: Spacing[4] },
  modalTitle: { ...TextStyles.h2, color: Colors.textPrimary },
  modalInput: { backgroundColor: Colors.surfaceElevated, borderWidth: 1, borderColor: Colors.surfaceBorder, borderRadius: Radius.md, padding: Spacing[4], minHeight: 100, color: Colors.textPrimary, ...TextStyles.body, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', gap: Spacing[3] },
  modalCancel: { flex: 1, paddingVertical: Spacing[4], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.surfaceBorder, alignItems: 'center' },
  modalCancelText: { ...TextStyles.body, color: Colors.textSecondary, fontWeight: '600' },
  modalReject: { flex: 2, backgroundColor: Colors.error, paddingVertical: Spacing[4], borderRadius: Radius.md, alignItems: 'center' },
  modalRejectText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
});
