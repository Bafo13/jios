import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Switch, Alert, ActivityIndicator
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useSubcontractors } from '../../../../src/hooks/useSubcontractors';
import type { Subcontractor } from '../../../../src/types/subcontractorTypes';

function InfoRow({ label, value }: { label: string; value: string | null }) {
  return (
    <View style={ir.row}>
      <Text style={ir.label}>{label}</Text>
      <Text style={ir.value}>{value || '—'}</Text>
    </View>
  );
}
const ir = StyleSheet.create({
  row: { borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder, paddingVertical: Spacing[3] },
  label: { ...TextStyles.caption, color: Colors.textTertiary, marginBottom: 2 },
  value: { ...TextStyles.body, color: Colors.textPrimary },
});

export default function SubcontractorDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { fetchById, save, isLoading } = useSubcontractors();
  const isNew = id === 'new';

  const [form, setForm] = useState<Partial<Subcontractor>>({ is_active: true, compliance_docs: [] });
  const [fetching, setFetching] = useState(!isNew);
  const [isSaving, setIsSaving] = useState(false);
  const [editing, setEditing] = useState(isNew);

  useEffect(() => {
    if (!isNew) {
      (async () => {
        const data = await fetchById(id);
        if (data) setForm(data);
        setFetching(false);
      })();
    }
  }, [id]);

  const field = (key: keyof Subcontractor) => (val: string) => setForm(p => ({ ...p, [key]: val }));

  // 60-day CIDB expiry warning
  const cidbWarning = form.cidb_expiry_date
    ? new Date(form.cidb_expiry_date).getTime() - Date.now() < 60 * 24 * 60 * 60 * 1000
    : false;

  const handleSave = async () => {
    if (!form.company_name?.trim()) { Alert.alert('Required', 'Company name is required.'); return; }
    setIsSaving(true);
    const result = await save({ ...form, id: isNew ? undefined : id });
    setIsSaving(false);
    if (result) {
      Alert.alert('Saved', 'Subcontractor saved.', [{ text: 'OK', onPress: () => { if (isNew) router.back(); else setEditing(false); } }]);
    }
  };

  if (fetching) return <View style={[s.container, s.center]}><ActivityIndicator color={Colors.accent} size="large" /></View>;

  return (
    <View style={s.container}>
      <ScrollView contentContainerStyle={s.scroll}>
        {/* CIDB Expiry Alert */}
        {cidbWarning && (
          <View style={s.alertBanner}>
            <Text style={s.alertText}>⚠️ CIDB certificate expires within 60 days. Renew before work can continue.</Text>
          </View>
        )}

        <View style={s.card}>
          <Text style={s.sectionTitle}>Company Information</Text>
          {editing ? (
            <View style={s.formGroup}>
              <Text style={s.label}>Company Name *</Text>
              <TextInput style={s.input} value={form.company_name || ''} onChangeText={field('company_name')} placeholder="Trading name" placeholderTextColor={Colors.textTertiary} />
              <Text style={s.label}>Contact Person</Text>
              <TextInput style={s.input} value={form.contact_name || ''} onChangeText={field('contact_name')} placeholder="Full name" placeholderTextColor={Colors.textTertiary} />
              <Text style={s.label}>Phone</Text>
              <TextInput style={s.input} value={form.contact_phone || ''} onChangeText={field('contact_phone')} placeholder="+27..." placeholderTextColor={Colors.textTertiary} keyboardType="phone-pad" />
              <Text style={s.label}>Email</Text>
              <TextInput style={s.input} value={form.contact_email || ''} onChangeText={field('contact_email')} placeholder="email@company.com" placeholderTextColor={Colors.textTertiary} keyboardType="email-address" autoCapitalize="none" />
              <View style={s.switchRow}>
                <Text style={s.label}>Active</Text>
                <Switch value={form.is_active} onValueChange={v => setForm(p => ({ ...p, is_active: v }))} trackColor={{ false: Colors.surfaceBorder, true: Colors.accent }} />
              </View>
            </View>
          ) : (
            <>
              <InfoRow label="Company Name" value={form.company_name || null} />
              <InfoRow label="Contact" value={form.contact_name || null} />
              <InfoRow label="Phone" value={form.contact_phone || null} />
              <InfoRow label="Email" value={form.contact_email || null} />
              <InfoRow label="Status" value={form.is_active ? 'Active' : 'Inactive'} />
            </>
          )}
        </View>

        <View style={s.card}>
          <Text style={s.sectionTitle}>CIDB Registration</Text>
          {editing ? (
            <View style={s.formGroup}>
              <Text style={s.label}>CIDB Number</Text>
              <TextInput style={s.input} value={form.cidb_number || ''} onChangeText={field('cidb_number')} placeholder="e.g. ZNT12345" placeholderTextColor={Colors.textTertiary} autoCapitalize="characters" />
              <Text style={s.label}>CIDB Grade</Text>
              <TextInput style={s.input} value={form.cidb_grade || ''} onChangeText={field('cidb_grade')} placeholder="e.g. 3GB" placeholderTextColor={Colors.textTertiary} autoCapitalize="characters" />
              <Text style={s.label}>Expiry Date</Text>
              <TextInput style={[s.input, cidbWarning && s.inputWarn]} value={form.cidb_expiry_date || ''} onChangeText={field('cidb_expiry_date')} placeholder="YYYY-MM-DD" placeholderTextColor={Colors.textTertiary} />
            </View>
          ) : (
            <>
              <InfoRow label="CIDB Number" value={form.cidb_number || null} />
              <InfoRow label="CIDB Grade" value={form.cidb_grade || null} />
              <InfoRow label="Expiry" value={form.cidb_expiry_date || null} />
            </>
          )}
        </View>
      </ScrollView>

      <View style={s.footer}>
        {editing ? (
          <TouchableOpacity style={s.saveBtn} onPress={handleSave} disabled={isSaving}>
            {isSaving ? <ActivityIndicator color={Colors.textInverse} /> : <Text style={s.saveBtnText}>Save</Text>}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={s.editBtn} onPress={() => setEditing(true)}>
            <Text style={s.editBtnText}>Edit</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: Spacing.screenPaddingH, paddingBottom: 40, gap: Spacing[4] },
  alertBanner: { backgroundColor: Colors.warningSurface, borderWidth: 1, borderColor: Colors.warning, borderRadius: Radius.md, padding: Spacing[4] },
  alertText: { ...TextStyles.body, color: Colors.warning, fontWeight: '600' },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder, padding: Spacing[4] },
  sectionTitle: { ...TextStyles.h2, color: Colors.textPrimary, marginBottom: Spacing[4] },
  formGroup: { gap: Spacing[2] },
  label: { ...TextStyles.caption, color: Colors.textTertiary, marginTop: Spacing[2] },
  input: { backgroundColor: Colors.surfaceElevated, borderWidth: 1, borderColor: Colors.surfaceBorder, borderRadius: Radius.sm, padding: Spacing[3], color: Colors.textPrimary, ...TextStyles.body },
  inputWarn: { borderColor: Colors.warning },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing[2] },
  footer: { padding: Spacing.screenPaddingH, paddingBottom: Spacing.safeAreaBottom + Spacing[4], backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.surfaceBorder },
  saveBtn: { backgroundColor: Colors.accent, paddingVertical: Spacing[4], borderRadius: Radius.md, alignItems: 'center' },
  saveBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
  editBtn: { backgroundColor: Colors.surfaceElevated, paddingVertical: Spacing[4], borderRadius: Radius.md, alignItems: 'center', borderWidth: 1, borderColor: Colors.surfaceBorder },
  editBtnText: { ...TextStyles.body, color: Colors.textPrimary, fontWeight: '700' },
});
