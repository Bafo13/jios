import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useLeave } from '../../../../src/hooks/useSubcontractors';
import type { LeaveType } from '../../../../src/types/subcontractorTypes';

const TYPES: { value: LeaveType; label: string; emoji: string }[] = [
  { value: 'annual', label: 'Annual Leave', emoji: '🏖️' },
  { value: 'sick', label: 'Sick Leave', emoji: '🤒' },
  { value: 'family', label: 'Family Responsibility', emoji: '👨‍👩‍👧' },
  { value: 'unpaid', label: 'Unpaid Leave', emoji: '💰' },
  { value: 'other', label: 'Other', emoji: '📋' },
];

export default function LeaveRequestScreen() {
  const router = useRouter();
  const { submitLeave, isLoading } = useLeave();

  const [type, setType] = useState<LeaveType>('annual');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!startDate || !endDate) { Alert.alert('Required', 'Please enter start and end dates.'); return; }
    setIsSubmitting(true);
    const result = await submitLeave({ type, start_date: startDate, end_date: endDate, reason });
    setIsSubmitting(false);
    if (result) {
      Alert.alert('Submitted', 'Your leave request has been submitted and is pending approval.', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.pageTitle}>Leave Request</Text>

        <View style={styles.section}>
          <Text style={styles.label}>Leave Type</Text>
          {TYPES.map(t => (
            <TouchableOpacity
              key={t.value}
              style={[styles.typeRow, type === t.value && styles.typeRowActive]}
              onPress={() => setType(t.value)}
            >
              <Text style={styles.typeEmoji}>{t.emoji}</Text>
              <Text style={[styles.typeLabel, type === t.value && styles.typeLabelActive]}>{t.label}</Text>
              {type === t.value && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Start Date</Text>
          <TextInput style={styles.input} placeholder="YYYY-MM-DD" placeholderTextColor={Colors.textTertiary} value={startDate} onChangeText={setStartDate} />
          <Text style={styles.label}>End Date</Text>
          <TextInput style={styles.input} placeholder="YYYY-MM-DD" placeholderTextColor={Colors.textTertiary} value={endDate} onChangeText={setEndDate} />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Reason (optional)</Text>
          <TextInput
            style={[styles.input, { minHeight: 100, textAlignVertical: 'top' }]}
            placeholder="Additional context for your manager..."
            placeholderTextColor={Colors.textTertiary}
            value={reason}
            onChangeText={setReason}
            multiline
          />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={isSubmitting}>
          {isSubmitting ? <ActivityIndicator color={Colors.textInverse} /> : (
            <Text style={styles.submitBtnText}>Submit Leave Request</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.screenPaddingH, paddingBottom: 40 },
  pageTitle: { ...TextStyles.h1, color: Colors.textPrimary, marginTop: Spacing[4], marginBottom: Spacing[6] },
  section: { marginBottom: Spacing[5], gap: Spacing[2] },
  label: { ...TextStyles.h3, color: Colors.textPrimary, marginBottom: Spacing[1] },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], padding: Spacing[3], backgroundColor: Colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.surfaceBorder },
  typeRowActive: { borderColor: Colors.accent, backgroundColor: Colors.accentSurface },
  typeEmoji: { fontSize: 22 },
  typeLabel: { ...TextStyles.body, color: Colors.textPrimary, flex: 1 },
  typeLabelActive: { color: Colors.accent, fontWeight: '700' },
  checkmark: { color: Colors.accent, fontWeight: '800', fontSize: 16 },
  input: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.surfaceBorder, borderRadius: Radius.sm, padding: Spacing[4], color: Colors.textPrimary, ...TextStyles.body },
  footer: { padding: Spacing.screenPaddingH, paddingBottom: Spacing.safeAreaBottom + Spacing[4], backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.surfaceBorder },
  submitBtn: { backgroundColor: Colors.accent, paddingVertical: Spacing[4], borderRadius: Radius.md, alignItems: 'center' },
  submitBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
});
