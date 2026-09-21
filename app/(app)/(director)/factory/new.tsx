import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useAuth } from '../../../../src/hooks/useAuth';
import { supabase } from '../../../../src/lib/supabase';

// ── Wizard Step Indicator ─────────────────────────────────────
function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <View style={stepStyles.container}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={[stepStyles.dot, i < current && stepStyles.dotDone, i === current - 1 && stepStyles.dotActive]}
        />
      ))}
      <Text style={stepStyles.label}>Step {current} of {total}</Text>
    </View>
  );
}
const stepStyles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], paddingHorizontal: Spacing.screenPaddingH, paddingVertical: Spacing[3], backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.surfaceBorder },
  dotDone: { backgroundColor: Colors.accent },
  dotActive: { backgroundColor: Colors.accent, width: 20, borderRadius: 4 },
  label: { ...TextStyles.caption, color: Colors.textTertiary, marginLeft: 'auto' as any },
});

// ── Types ─────────────────────────────────────────────────────
interface Stage { name: string; checklist: string[] }

export default function NewProductionJobScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const TOTAL_STEPS = 7;

  // Step data
  const [projects, setProjects] = useState<any[]>([]);
  const [workers, setWorkers] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [jobNumber, setJobNumber] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [stages, setStages] = useState<Stage[]>([{ name: '', checklist: [''] }]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load projects when entering step 1
  const loadProjects = async () => {
    if (projects.length > 0) return;
    const { data } = await supabase.from('projects').select('id, name').eq('org_id', user?.org_id).eq('status', 'active');
    setProjects(data || []);
  };

  // Load factory workers when entering step 3
  const loadWorkers = async () => {
    if (workers.length > 0) return;
    const { data } = await supabase.from('profiles').select('id, first_name, last_name').eq('org_id', user?.org_id).eq('role', 'factory');
    setWorkers(data || []);
  };

  const next = async () => {
    if (step === 1 && !selectedProjectId) { Alert.alert('Required', 'Please select a project.'); return; }
    if (step === 2 && !jobNumber.trim()) { Alert.alert('Required', 'Please enter a job number.'); return; }
    if (step === 4 && !deliveryDate.trim()) { Alert.alert('Required', 'Please enter a delivery date (YYYY-MM-DD).'); return; }
    if (step === 5 && stages.some(s => !s.name.trim())) { Alert.alert('Required', 'All stages need a name.'); return; }

    if (step === 3) await loadWorkers();

    if (step < TOTAL_STEPS) {
      setStep(s => s + 1);
    } else {
      await handleSubmit();
    }
  };

  const handleSubmit = async () => {
    if (!user) return;
    setIsSubmitting(true);
    try {
      // 1. Create the production job
      const { data: job, error: jobError } = await supabase
        .from('production_jobs')
        .insert({
          project_id: selectedProjectId,
          org_id: user.org_id,
          job_number: jobNumber,
          assigned_to: assignedTo || null,
          delivery_date: deliveryDate || null,
          status: 'not_started',
          created_by: user.id,
          updated_by: user.id
        })
        .select('id')
        .single();

      if (jobError) throw jobError;

      // 2. Create each stage
      const stageInserts = stages.map((s, i) => ({
        job_id: job.id,
        org_id: user.org_id,
        stage_number: i + 1,
        stage_name: s.name,
        quality_checklist_items: s.checklist.filter(Boolean).map(item => ({ item, checked: false }))
      }));

      const { error: stageError } = await supabase.from('production_stages').insert(stageInserts);
      if (stageError) throw stageError;

      Alert.alert('Job Created', `Production job ${jobNumber} has been created with ${stages.length} stages.`, [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to create production job.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const addStage = () => setStages(prev => [...prev, { name: '', checklist: [''] }]);

  const updateStage = (idx: number, name: string) =>
    setStages(prev => prev.map((s, i) => i === idx ? { ...s, name } : s));

  const addChecklistItem = (stageIdx: number) =>
    setStages(prev => prev.map((s, i) => i === stageIdx ? { ...s, checklist: [...s.checklist, ''] } : s));

  const updateChecklistItem = (stageIdx: number, itemIdx: number, value: string) =>
    setStages(prev => prev.map((s, i) =>
      i === stageIdx ? { ...s, checklist: s.checklist.map((c, ci) => ci === itemIdx ? value : c) } : s
    ));

  const renderStep = () => {
    switch (step) {
      case 1:
        if (projects.length === 0) loadProjects();
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Select Project</Text>
            {projects.map(p => (
              <TouchableOpacity key={p.id} style={[styles.selectItem, selectedProjectId === p.id && styles.selectItemActive]} onPress={() => setSelectedProjectId(p.id)}>
                <Text style={[styles.selectItemText, selectedProjectId === p.id && styles.selectItemTextActive]}>{p.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        );
      case 2:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Job Number</Text>
            <TextInput style={styles.input} placeholder="e.g. JOB-2026-001" placeholderTextColor={Colors.textTertiary} value={jobNumber} onChangeText={setJobNumber} autoCapitalize="characters" />
          </View>
        );
      case 3:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Assign Factory Worker</Text>
            <TouchableOpacity style={[styles.selectItem, !assignedTo && styles.selectItemActive]} onPress={() => setAssignedTo('')}>
              <Text style={[styles.selectItemText, !assignedTo && styles.selectItemTextActive]}>Unassigned</Text>
            </TouchableOpacity>
            {workers.map(w => (
              <TouchableOpacity key={w.id} style={[styles.selectItem, assignedTo === w.id && styles.selectItemActive]} onPress={() => setAssignedTo(w.id)}>
                <Text style={[styles.selectItemText, assignedTo === w.id && styles.selectItemTextActive]}>{w.first_name} {w.last_name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        );
      case 4:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Delivery Date</Text>
            <TextInput style={styles.input} placeholder="YYYY-MM-DD" placeholderTextColor={Colors.textTertiary} value={deliveryDate} onChangeText={setDeliveryDate} keyboardType="numbers-and-punctuation" />
          </View>
        );
      case 5:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Define Stages</Text>
            {stages.map((s, i) => (
              <View key={i} style={styles.stageRow}>
                <Text style={styles.stageNum}>Stage {i + 1}</Text>
                <TextInput style={styles.input} placeholder="Stage name…" placeholderTextColor={Colors.textTertiary} value={s.name} onChangeText={v => updateStage(i, v)} />
              </View>
            ))}
            {stages.length < 10 && (
              <TouchableOpacity style={styles.addBtn} onPress={addStage}>
                <Text style={styles.addBtnText}>+ Add Stage</Text>
              </TouchableOpacity>
            )}
          </View>
        );
      case 6:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Quality Checklists</Text>
            {stages.map((s, si) => (
              <View key={si} style={styles.checklistSection}>
                <Text style={styles.checklistStageTitle}>{s.name || `Stage ${si + 1}`}</Text>
                {s.checklist.map((item, ci) => (
                  <TextInput key={ci} style={styles.input} placeholder={`Checklist item ${ci + 1}…`} placeholderTextColor={Colors.textTertiary} value={item} onChangeText={v => updateChecklistItem(si, ci, v)} />
                ))}
                <TouchableOpacity onPress={() => addChecklistItem(si)}>
                  <Text style={styles.addBtnText}>+ Add item</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        );
      case 7:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Review & Confirm</Text>
            <View style={styles.reviewCard}>
              <Text style={styles.reviewLabel}>Job Number</Text>
              <Text style={styles.reviewValue}>{jobNumber}</Text>
              <Text style={styles.reviewLabel}>Stages</Text>
              <Text style={styles.reviewValue}>{stages.length} stages defined</Text>
              <Text style={styles.reviewLabel}>Delivery Date</Text>
              <Text style={styles.reviewValue}>{deliveryDate || 'Not set'}</Text>
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <StepIndicator current={step} total={TOTAL_STEPS} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {renderStep()}
      </ScrollView>
      <View style={styles.footer}>
        {step > 1 && (
          <TouchableOpacity style={styles.backBtn} onPress={() => setStep(s => s - 1)}>
            <Text style={styles.backBtnText}>‹ Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.nextBtn} onPress={next} disabled={isSubmitting}>
          {isSubmitting ? <ActivityIndicator color={Colors.textInverse} /> : (
            <Text style={styles.nextBtnText}>{step === TOTAL_STEPS ? 'Create Job' : 'Next ›'}</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.screenPaddingH, paddingBottom: 40 },
  stepContent: { gap: Spacing[4] },
  stepTitle: { ...TextStyles.h2, color: Colors.textPrimary, marginBottom: Spacing[2] },
  input: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.surfaceBorder, borderRadius: Radius.sm, padding: Spacing[4], color: Colors.textPrimary, ...TextStyles.body },
  selectItem: { padding: Spacing[4], backgroundColor: Colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.surfaceBorder },
  selectItemActive: { borderColor: Colors.accent, backgroundColor: Colors.accentSurface },
  selectItemText: { ...TextStyles.body, color: Colors.textPrimary },
  selectItemTextActive: { color: Colors.accent, fontWeight: '700' },
  stageRow: { gap: Spacing[2] },
  stageNum: { ...TextStyles.caption, color: Colors.textTertiary, fontWeight: '700' },
  addBtn: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.surfaceBorder, borderRadius: Radius.sm, padding: Spacing[3], alignItems: 'center' },
  addBtnText: { ...TextStyles.body, color: Colors.accent, fontWeight: '600' },
  checklistSection: { gap: Spacing[2], marginBottom: Spacing[4] },
  checklistStageTitle: { ...TextStyles.h3, color: Colors.textPrimary },
  reviewCard: { backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder, padding: Spacing[4], gap: Spacing[2] },
  reviewLabel: { ...TextStyles.caption, color: Colors.textTertiary },
  reviewValue: { ...TextStyles.body, color: Colors.textPrimary, fontWeight: '600' },
  footer: { flexDirection: 'row', gap: Spacing[3], padding: Spacing.screenPaddingH, paddingBottom: Spacing.safeAreaBottom + Spacing[4], backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.surfaceBorder },
  backBtn: { flex: 1, paddingVertical: Spacing[4], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.surfaceBorder, alignItems: 'center' },
  backBtnText: { ...TextStyles.body, color: Colors.textSecondary, fontWeight: '600' },
  nextBtn: { flex: 2, backgroundColor: Colors.accent, paddingVertical: Spacing[4], borderRadius: Radius.md, alignItems: 'center' },
  nextBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
});
