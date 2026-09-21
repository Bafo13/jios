// ============================================================
// JIOS — J04A: Project Handover Wizard (6 Steps)
// Director signs off a project for client handover
// ============================================================

import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Switch, TextInput, Alert, ActivityIndicator
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../../src/constants/theme';
import { useHandover } from '../../../../../src/hooks/useSubcontractors';

const STEPS = [
  { key: 'snags_resolved', label: 'Snags Resolved', description: 'All snags on the snag list have been resolved and signed off.' },
  { key: 'punch_list_cleared', label: 'Punch List Cleared', description: 'The contractor punch list has been completed and cleared.' },
  { key: 'final_inspection_passed', label: 'Final Inspection Passed', description: 'A final site inspection has been conducted and passed.' },
  { key: 'documents_handed_over', label: 'Documents Handed Over', description: 'All project documents, certificates, and guarantees have been provided to the client.' },
  { key: 'client_walkthrough_done', label: 'Client Walkthrough Done', description: 'A full walkthrough has been conducted with the client.' },
  { key: 'keys_handed_over', label: 'Keys Handed Over', description: 'All keys, access cards, and codes have been handed to the client.' },
];

function StepCard({ step, checked, onToggle }: { step: typeof STEPS[0]; checked: boolean; onToggle: (v: boolean) => void }) {
  return (
    <View style={[sc.card, checked && sc.cardDone]}>
      <View style={sc.top}>
        <View style={sc.info}>
          <Text style={[sc.label, checked && sc.labelDone]}>{step.label}</Text>
          <Text style={sc.desc}>{step.description}</Text>
        </View>
        <Switch value={checked} onValueChange={onToggle} trackColor={{ false: Colors.surfaceBorder, true: Colors.success }} />
      </View>
    </View>
  );
}
const sc = StyleSheet.create({
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder, padding: Spacing[4] },
  cardDone: { borderColor: Colors.success, backgroundColor: Colors.successSurface },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[4] },
  info: { flex: 1 },
  label: { ...TextStyles.h3, color: Colors.textPrimary },
  labelDone: { color: Colors.success },
  desc: { ...TextStyles.caption, color: Colors.textSecondary, marginTop: 2, lineHeight: 18 },
});

export default function HandoverWizardScreen() {
  const { id: projectId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { fetchForProject, saveHandover, isLoading } = useHandover();

  const [stepData, setStepData] = useState<Record<string, boolean>>({});
  const [clientName, setClientName] = useState('');
  const [notes, setNotes] = useState('');
  const [fetching, setFetching] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const handover = await fetchForProject(projectId);
      if (handover) {
        setStepData(handover.step_data || {});
        setClientName(handover.client_name || '');
        setNotes(handover.step_data?.notes || '');
      }
      setFetching(false);
    })();
  }, [projectId]);

  const toggle = (key: string, val: boolean) => setStepData(prev => ({ ...prev, [key]: val }));
  const allComplete = STEPS.every(s => stepData[s.key]);
  const completedCount = STEPS.filter(s => stepData[s.key]).length;

  const handleSave = async (submit = false) => {
    setIsSaving(true);
    const data = { ...stepData, notes };
    const status = submit ? (allComplete ? 'in_review' : 'draft') : 'draft';
    const result = await saveHandover(projectId, data, status);
    setIsSaving(false);
    if (result) {
      if (submit) {
        Alert.alert('Handover Submitted', 'The handover checklist has been submitted for signing.', [{ text: 'OK', onPress: () => router.back() }]);
      } else {
        Alert.alert('Saved', 'Draft saved successfully.');
      }
    }
  };

  if (fetching) return <View style={[s.container, s.center]}><ActivityIndicator color={Colors.accent} size="large" /></View>;

  return (
    <View style={s.container}>
      {/* Progress Header */}
      <View style={s.progressHeader}>
        <View style={s.progressTrack}>
          <View style={[s.progressFill, { width: `${(completedCount / STEPS.length) * 100}%` }]} />
        </View>
        <Text style={s.progressText}>{completedCount}/{STEPS.length} complete</Text>
      </View>

      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={s.title}>Project Handover</Text>

        {STEPS.map(step => (
          <StepCard
            key={step.key}
            step={step}
            checked={!!stepData[step.key]}
            onToggle={val => toggle(step.key, val)}
          />
        ))}

        <View style={s.section}>
          <Text style={s.label}>Client Name</Text>
          <TextInput style={s.input} placeholder="Client receiving handover..." placeholderTextColor={Colors.textTertiary} value={clientName} onChangeText={setClientName} />
        </View>
        <View style={s.section}>
          <Text style={s.label}>Notes</Text>
          <TextInput style={[s.input, { minHeight: 80, textAlignVertical: 'top' }]} placeholder="Any final notes..." placeholderTextColor={Colors.textTertiary} value={notes} onChangeText={setNotes} multiline />
        </View>
      </ScrollView>

      <View style={s.footer}>
        <TouchableOpacity style={s.draftBtn} onPress={() => handleSave(false)} disabled={isSaving}>
          <Text style={s.draftBtnText}>Save Draft</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.submitBtn, !allComplete && s.submitBtnDisabled]}
          onPress={() => handleSave(true)}
          disabled={isSaving || !allComplete}
        >
          {isSaving ? <ActivityIndicator color={Colors.textInverse} /> : (
            <Text style={s.submitBtnText}>{allComplete ? 'Submit for Signing' : `${STEPS.length - completedCount} remaining`}</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { justifyContent: 'center', alignItems: 'center' },
  progressHeader: {
    paddingHorizontal: Spacing.screenPaddingH, paddingVertical: Spacing[3],
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder,
    flexDirection: 'row', alignItems: 'center', gap: Spacing[3]
  },
  progressTrack: { flex: 1, height: 8, backgroundColor: Colors.surfaceBorder, borderRadius: Radius.full, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.success, borderRadius: Radius.full },
  progressText: { ...TextStyles.caption, color: Colors.success, fontWeight: '700', width: 80, textAlign: 'right' },
  scroll: { padding: Spacing.screenPaddingH, paddingBottom: 40, gap: Spacing[3] },
  title: { ...TextStyles.h1, color: Colors.textPrimary, marginBottom: Spacing[2] },
  section: { gap: Spacing[2] },
  label: { ...TextStyles.h3, color: Colors.textPrimary },
  input: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.surfaceBorder, borderRadius: Radius.sm, padding: Spacing[4], color: Colors.textPrimary, ...TextStyles.body },
  footer: { flexDirection: 'row', gap: Spacing[3], padding: Spacing.screenPaddingH, paddingBottom: Spacing.safeAreaBottom + Spacing[4], backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.surfaceBorder },
  draftBtn: { flex: 1, paddingVertical: Spacing[4], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.surfaceBorder, alignItems: 'center' },
  draftBtnText: { ...TextStyles.body, color: Colors.textSecondary, fontWeight: '600' },
  submitBtn: { flex: 2, backgroundColor: Colors.success, paddingVertical: Spacing[4], borderRadius: Radius.md, alignItems: 'center' },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
});
