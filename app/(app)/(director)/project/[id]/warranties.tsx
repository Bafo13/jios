// ============================================================
// JIOS — J08 Tab 3: Warranties Management
// Active, expiring, claimed, and expired warranties per project
// ============================================================

import { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Modal, TextInput, Alert, ActivityIndicator, RefreshControl
} from 'react-native';
import { useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../../src/constants/theme';
import { useWarranties } from '../../../../../src/hooks/useSubcontractors';
import type { Warranty, WarrantyStatus } from '../../../../../src/types/subcontractorTypes';

const STATUS_COLORS: Record<WarrantyStatus, string> = {
  active: Colors.success,
  claimed: Colors.info,
  expired: Colors.textTertiary,
  void: Colors.error,
};

function daysUntil(date: string) {
  return Math.ceil((new Date(date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

export default function WarrantiesScreen() {
  const { id: projectId } = useLocalSearchParams<{ id: string }>();
  const { fetchForProject, saveWarranty, isLoading } = useWarranties();
  const [warranties, setWarranties] = useState<Warranty[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<Partial<Warranty>>({});
  const [isSaving, setIsSaving] = useState(false);

  const load = async () => { setWarranties(await fetchForProject(projectId) as Warranty[]); };
  useFocusEffect(useCallback(() => { load(); }, [projectId]));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const handleSave = async () => {
    if (!form.title || !form.start_date || !form.expiry_date) {
      Alert.alert('Required', 'Title, start date, and expiry date are required.'); return;
    }
    setIsSaving(true);
    const result = await saveWarranty({ ...form, project_id: projectId, status: 'active' });
    setIsSaving(false);
    if (result) {
      setModal(false);
      setForm({});
      await load();
    }
  };

  const renderItem = ({ item }: { item: Warranty }) => {
    const days = daysUntil(item.expiry_date);
    const isExpiringSoon = days <= 30 && days > 0;
    const isExpired = days <= 0;

    return (
      <View style={[styles.card, isExpiringSoon && styles.cardWarn, isExpired && styles.cardExpired]}>
        <View style={styles.cardTop}>
          <Text style={styles.warrantyTitle}>{item.title}</Text>
          <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] + '25' }]}>
            <Text style={[styles.statusText, { color: STATUS_COLORS[item.status] }]}>
              {item.status.toUpperCase()}
            </Text>
          </View>
        </View>
        {item.provider && <Text style={styles.provider}>Provider: {item.provider}</Text>}
        {item.description && <Text style={styles.description}>{item.description}</Text>}
        <View style={styles.datesRow}>
          <Text style={styles.dateText}>From: {item.start_date}</Text>
          <Text style={[styles.dateText, isExpiringSoon && styles.dateWarn, isExpired && styles.dateExpired]}>
            Expires: {item.expiry_date} {isExpired ? '(expired)' : isExpiringSoon ? `(${days}d left)` : ''}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Warranties</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setModal(true)}>
          <Text style={styles.addBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {isLoading && !refreshing && warranties.length === 0 ? (
        <ActivityIndicator style={{ marginTop: Spacing[10] }} color={Colors.accent} size="large" />
      ) : (
        <FlatList
          data={warranties}
          keyExtractor={i => i.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
          ListEmptyComponent={<Text style={styles.empty}>No warranties recorded.</Text>}
        />
      )}

      {/* New Warranty Modal */}
      <Modal visible={modal} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>New Warranty</Text>
            <TextInput style={styles.input} placeholder="Title (e.g. Waterproofing Membrane)" placeholderTextColor={Colors.textTertiary} value={form.title || ''} onChangeText={v => setForm(p => ({ ...p, title: v }))} />
            <TextInput style={styles.input} placeholder="Provider / Manufacturer" placeholderTextColor={Colors.textTertiary} value={form.provider || ''} onChangeText={v => setForm(p => ({ ...p, provider: v }))} />
            <TextInput style={styles.input} placeholder="Description (optional)" placeholderTextColor={Colors.textTertiary} value={form.description || ''} onChangeText={v => setForm(p => ({ ...p, description: v }))} />
            <TextInput style={styles.input} placeholder="Start Date (YYYY-MM-DD)" placeholderTextColor={Colors.textTertiary} value={form.start_date || ''} onChangeText={v => setForm(p => ({ ...p, start_date: v }))} />
            <TextInput style={styles.input} placeholder="Expiry Date (YYYY-MM-DD)" placeholderTextColor={Colors.textTertiary} value={form.expiry_date || ''} onChangeText={v => setForm(p => ({ ...p, expiry_date: v }))} />
            <View style={styles.sheetActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => { setModal(false); setForm({}); }}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={isSaving}>
                {isSaving ? <ActivityIndicator color={Colors.textInverse} /> : <Text style={styles.saveText}>Save</Text>}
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
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[4], paddingBottom: Spacing[4],
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder,
  },
  title: { ...TextStyles.h1, color: Colors.textPrimary },
  addBtn: { backgroundColor: Colors.accent, paddingHorizontal: Spacing[4], paddingVertical: Spacing[2], borderRadius: Radius.full },
  addBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
  list: { padding: Spacing.screenPaddingH, gap: Spacing[3], paddingBottom: 100 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder, padding: Spacing[4], gap: Spacing[2] },
  cardWarn: { borderColor: Colors.warning },
  cardExpired: { borderColor: Colors.error, opacity: 0.7 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  warrantyTitle: { ...TextStyles.h3, color: Colors.textPrimary, flex: 1 },
  statusBadge: { paddingHorizontal: Spacing[2], paddingVertical: 2, borderRadius: Radius.sm },
  statusText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  provider: { ...TextStyles.caption, color: Colors.textSecondary, fontWeight: '600' },
  description: { ...TextStyles.body, color: Colors.textSecondary },
  datesRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dateText: { ...TextStyles.caption, color: Colors.textTertiary },
  dateWarn: { color: Colors.warning, fontWeight: '700' },
  dateExpired: { color: Colors.error, fontWeight: '700' },
  empty: { ...TextStyles.body, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing[10] },
  overlay: { flex: 1, backgroundColor: '#00000060', justifyContent: 'flex-end' },
  sheet: { backgroundColor: Colors.surface, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, padding: Spacing[5], paddingBottom: Spacing.safeAreaBottom + Spacing[5], gap: Spacing[3] },
  sheetTitle: { ...TextStyles.h2, color: Colors.textPrimary },
  input: { backgroundColor: Colors.surfaceElevated, borderWidth: 1, borderColor: Colors.surfaceBorder, borderRadius: Radius.sm, padding: Spacing[3], color: Colors.textPrimary, ...TextStyles.body },
  sheetActions: { flexDirection: 'row', gap: Spacing[3], marginTop: Spacing[2] },
  cancelBtn: { flex: 1, paddingVertical: Spacing[4], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.surfaceBorder, alignItems: 'center' },
  cancelText: { ...TextStyles.body, color: Colors.textSecondary, fontWeight: '600' },
  saveBtn: { flex: 2, backgroundColor: Colors.accent, paddingVertical: Spacing[4], borderRadius: Radius.md, alignItems: 'center' },
  saveText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
});
