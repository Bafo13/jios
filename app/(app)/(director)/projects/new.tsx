// ============================================================
// JIOS — Director: New Project Wizard (9 Steps)
//
// Step 1: Client details & project name
// Step 2: Branch selection
// Step 3: Site address & geo-fence radius
// Step 4: Service type & template selection
// Step 5: Supervisor assignment
// Step 6: Team assignment (multi-select)
// Step 7: Schedule (start & end dates)
// Step 8: Payment milestones
// Step 9: Review & Submit
//
// On submit: creates project → project_assignments → tasks
// (from selected template) → payment_milestones
// ============================================================

import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../../../src/lib/supabase';
import { useAuth } from '../../../../src/hooks/useAuth';
import {
  Colors,
  Spacing,
  Radius,
  TextStyles,
} from '../../../../src/constants/theme';

// ── Constants ─────────────────────────────────────────────────

const TOTAL_STEPS = 9;

const SERVICE_TYPES = [
  { value: 'kitchen_renovation',    label: 'Kitchen Renovation' },
  { value: 'bedroom_cupboards',     label: 'Bedroom Cupboards (BIC)' },
  { value: 'bathroom_renovation',   label: 'Bathroom Renovation' },
  { value: 'full_home_renovation',  label: 'Full Home Renovation' },
  { value: 'painting',              label: 'Painting' },
  { value: 'waterproofing',         label: 'Waterproofing' },
  { value: 'tiling',                label: 'Tiling' },
  { value: 'roofing',               label: 'Roofing' },
  { value: 'shopfitting',           label: 'Shopfitting' },
  { value: 'plumbing',              label: 'Plumbing' },
  { value: 'electrical',            label: 'Electrical' },
  { value: 'rope_access',           label: 'Rope Access' },
  { value: 'steel_fabrication',     label: 'Steel Fabrication' },
  { value: 'solar_installation',    label: 'Solar Installation' },
  { value: 'cctv_access_control',   label: 'CCTV & Access Control' },
];

const GEO_FENCE_OPTIONS = [50, 75, 100, 150, 200, 300, 500];

// ── Type definitions ──────────────────────────────────────────

interface Branch {
  id: string;
  name: string;
  city: string;
}

interface StaffUser {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
}

interface Template {
  id: string;
  name: string;
  service_type: string;
}

interface Milestone {
  name: string;
  amount: string;
  trigger_description: string;
}

interface WizardData {
  // Step 1
  project_name: string;
  client_name: string;
  client_phone: string;
  notes: string;
  // Step 2
  branch_id: string;
  // Step 3
  site_address: string;
  geo_fence_radius_m: number;
  // Step 4
  service_type: string;
  template_id: string;
  // Step 5
  supervisor_id: string;
  // Step 6
  team_member_ids: string[];
  // Step 7
  start_date: string;
  estimated_end_date: string;
  // Step 8
  milestones: Milestone[];
}

const INITIAL_DATA: WizardData = {
  project_name: '',
  client_name: '',
  client_phone: '',
  notes: '',
  branch_id: '',
  site_address: '',
  geo_fence_radius_m: 100,
  service_type: '',
  template_id: '',
  supervisor_id: '',
  team_member_ids: [],
  start_date: '',
  estimated_end_date: '',
  milestones: [
    { name: 'Deposit', amount: '', trigger_description: 'Upon signing of contract' },
    { name: 'Progress Payment', amount: '', trigger_description: '50% completion of works' },
    { name: 'Final Payment', amount: '', trigger_description: 'Upon client sign-off' },
  ],
};

// ── Sub-components ────────────────────────────────────────────

function StepHeader({
  step,
  title,
  subtitle,
}: {
  step: number;
  title: string;
  subtitle: string;
}) {
  return (
    <View style={sh.container}>
      <Text style={sh.stepNum}>Step {step} of {TOTAL_STEPS}</Text>
      <Text style={sh.title}>{title}</Text>
      <Text style={sh.subtitle}>{subtitle}</Text>
    </View>
  );
}

const sh = StyleSheet.create({
  container: { marginBottom: Spacing[6] },
  stepNum: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.accent,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: Spacing[1],
  },
  title: { ...TextStyles.h2, color: Colors.textPrimary, marginBottom: Spacing[1] },
  subtitle: { ...TextStyles.body, color: Colors.textSecondary },
});

function Field({
  label,
  children,
  required,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <View style={fieldStyles.container}>
      <Text style={fieldStyles.label}>
        {label}
        {required && <Text style={{ color: Colors.error }}> *</Text>}
      </Text>
      {children}
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  container: { marginBottom: Spacing[4] },
  label: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: Spacing[1] },
});

function JInput({
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  id,
}: {
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'phone-pad' | 'numeric' | 'decimal-pad';
  multiline?: boolean;
  id?: string;
}) {
  return (
    <TextInput
      testID={id}
      style={[inputStyles.input, multiline && inputStyles.multiline]}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={Colors.textTertiary}
      keyboardType={keyboardType ?? 'default'}
      multiline={multiline}
      numberOfLines={multiline ? 3 : 1}
      autoCapitalize="sentences"
    />
  );
}

const inputStyles = StyleSheet.create({
  input: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
    color: Colors.textPrimary,
    fontSize: 15,
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
});

function OptionList<T extends { value: string; label: string }>({
  options,
  selected,
  onSelect,
  multi,
}: {
  options: T[];
  selected: string | string[];
  onSelect: (v: string) => void;
  multi?: boolean;
}) {
  return (
    <View style={{ gap: Spacing[2] }}>
      {options.map((opt) => {
        const isSelected = multi
          ? (selected as string[]).includes(opt.value)
          : selected === opt.value;
        return (
          <TouchableOpacity
            key={opt.value}
            id={`option-${opt.value}`}
            style={[
              optStyles.option,
              isSelected && optStyles.selected,
            ]}
            onPress={() => onSelect(opt.value)}
            activeOpacity={0.7}
          >
            <View style={[optStyles.dot, isSelected && optStyles.dotSelected]}>
              {isSelected && <View style={optStyles.dotFill} />}
            </View>
            <Text style={[optStyles.label, isSelected && optStyles.labelSelected]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const optStyles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
    gap: Spacing[3],
  },
  selected: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentMuted,
  },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Colors.textTertiary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotSelected: { borderColor: Colors.accent },
  dotFill: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.accent,
  },
  label: { fontSize: 14, color: Colors.textSecondary, flex: 1 },
  labelSelected: { color: Colors.textPrimary, fontWeight: '600' },
});

// ── Progress Bar ───────────────────────────────────────────────

function ProgressBar({ step }: { step: number }) {
  const progress = useRef(new Animated.Value(step / TOTAL_STEPS)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: step / TOTAL_STEPS,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [step]);

  return (
    <View style={pbStyles.track}>
      <Animated.View
        style={[
          pbStyles.fill,
          {
            width: progress.interpolate({
              inputRange: [0, 1],
              outputRange: ['0%', '100%'],
            }),
          },
        ]}
      />
    </View>
  );
}

const pbStyles = StyleSheet.create({
  track: {
    height: 3,
    backgroundColor: Colors.surfaceBorder,
    width: '100%',
  },
  fill: {
    height: '100%',
    backgroundColor: Colors.accent,
  },
});

// ── Main Wizard Screen ────────────────────────────────────────

export default function NewProjectScreen() {
  const { user } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [data, setData] = useState<WizardData>(INITIAL_DATA);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Remote data
  const [branches, setBranches] = useState<Branch[]>([]);
  const [supervisors, setSupervisors] = useState<StaffUser[]>([]);
  const [fieldStaff, setFieldStaff] = useState<StaffUser[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // ── Helper updater ─────────────────────────────────────────

  const update = useCallback(<K extends keyof WizardData>(key: K, value: WizardData[K]) => {
    setData((prev) => ({ ...prev, [key]: value }));
  }, []);

  const toggleTeamMember = useCallback((id: string) => {
    setData((prev) => {
      const ids = prev.team_member_ids;
      return {
        ...prev,
        team_member_ids: ids.includes(id)
          ? ids.filter((x) => x !== id)
          : [...ids, id],
      };
    });
  }, []);

  // ── Remote data loaders ────────────────────────────────────

  useEffect(() => {
    if (!user?.org_id) return;
    setLoadingData(true);

    Promise.all([
      supabase
        .from('branches')
        .select('id, name, city')
        .eq('org_id', user.org_id)
        .eq('is_active', true),

      supabase
        .from('users')
        .select('id, first_name, last_name, role')
        .eq('org_id', user.org_id)
        .eq('role', 'supervisor')
        .eq('is_active', true),

      supabase
        .from('users')
        .select('id, first_name, last_name, role')
        .eq('org_id', user.org_id)
        .in('role', ['field_staff', 'driver', 'factory_staff'])
        .eq('is_active', true),

      supabase
        .from('service_templates')
        .select('id, name, service_type')
        .eq('is_system_default', true)
        .is('deleted_at', null),
    ]).then(([b, sup, staff, tmpl]) => {
      if (b.data)    setBranches(b.data as Branch[]);
      if (sup.data)  setSupervisors(sup.data as StaffUser[]);
      if (staff.data) setFieldStaff(staff.data as StaffUser[]);
      if (tmpl.data)  setTemplates(tmpl.data as Template[]);
      setLoadingData(false);
    });
  }, [user?.org_id]);

  // ── Validation per step ────────────────────────────────────

  const isStepValid = useCallback((): boolean => {
    switch (step) {
      case 1: return !!data.project_name.trim() && !!data.client_name.trim();
      case 2: return true; // branch optional
      case 3: return !!data.site_address.trim();
      case 4: return !!data.service_type && !!data.template_id;
      case 5: return !!data.supervisor_id;
      case 6: return true; // team optional but encouraged
      case 7: return !!data.start_date;
      case 8: return true; // milestones optional
      case 9: return true;
      default: return false;
    }
  }, [step, data]);

  // ── Navigation ─────────────────────────────────────────────

  const goNext = () => {
    if (!isStepValid()) {
      Alert.alert('Required Fields', 'Please fill in all required fields before continuing.');
      return;
    }
    if (step < TOTAL_STEPS) setStep((s) => s + 1);
  };

  const goBack = () => {
    if (step > 1) setStep((s) => s - 1);
    else router.back();
  };

  // ── Submit ─────────────────────────────────────────────────

  const handleSubmit = async () => {
    if (!user) return;
    setIsSubmitting(true);

    try {
      // 1. Create the project
      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .insert({
          org_id:               user.org_id,
          branch_id:            data.branch_id || null,
          name:                 data.project_name.trim(),
          client_name:          data.client_name.trim(),
          client_phone:         data.client_phone.trim() || null,
          site_address:         data.site_address.trim(),
          service_type:         data.service_type,
          supervisor_id:        data.supervisor_id || null,
          start_date:           data.start_date || null,
          estimated_end_date:   data.estimated_end_date || null,
          geo_fence_radius_m:   data.geo_fence_radius_m,
          notes:                data.notes.trim() || null,
          status:               'active',
          created_by:           user.id,
        })
        .select('id')
        .single();

      if (projectError || !projectData) throw projectError ?? new Error('Project creation failed');

      const projectId = projectData.id;

      // 2. Assign supervisor + team members
      const assignees = [
        ...(data.supervisor_id ? [data.supervisor_id] : []),
        ...data.team_member_ids,
      ];

      if (assignees.length > 0) {
        const assignments = assignees.map((uid) => ({
          project_id:  projectId,
          user_id:     uid,
          org_id:      user.org_id,
          assigned_by: user.id,
        }));

        const { error: assignError } = await supabase
          .from('project_assignments')
          .insert(assignments);

        if (assignError) throw assignError;
      }

      // 3. Generate tasks from template
      if (data.template_id) {
        const { data: templateTasks, error: ttError } = await supabase
          .from('template_tasks')
          .select('*')
          .eq('template_id', data.template_id)
          .order('sort_order', { ascending: true });

        if (ttError) throw ttError;

        if (templateTasks && templateTasks.length > 0) {
          const tasks = templateTasks.map((tt: any) => ({
            project_id:    projectId,
            org_id:        user.org_id,
            name:          tt.name,
            instructions:  tt.instructions,
            estimated_hours: tt.estimated_hours,
            priority:      'normal' as const,
            status:        'not_started' as const,
            ppe_required:  tt.ppe_items ?? [],
            tools_required: tt.tools_required ?? [],
            created_by:    user.id,
          }));

          const { error: taskError } = await supabase
            .from('tasks')
            .insert(tasks);

          if (taskError) throw taskError;
        }
      }

      // 4. Create payment milestones
      const validMilestones = data.milestones.filter(
        (m) => m.name.trim() && m.amount.trim()
      );

      if (validMilestones.length > 0) {
        const milestoneRows = validMilestones.map((m) => ({
          project_id:          projectId,
          org_id:              user.org_id,
          name:                m.name.trim(),
          amount:              parseFloat(m.amount) || 0,
          trigger_description: m.trigger_description.trim(),
          status:              'pending' as const,
          created_by:          user.id,
        }));

        const { error: msError } = await supabase
          .from('payment_milestones')
          .insert(milestoneRows);

        if (msError) throw msError;
      }

      // ✅ Success
      Alert.alert(
        '🎉 Project Created!',
        `"${data.project_name}" has been created with tasks generated from the selected template.`,
        [
          {
            text: 'View Projects',
            onPress: () => router.replace('/(app)/(director)/projects'),
          },
        ]
      );
    } catch (err: any) {
      console.error('[NewProject] submit error:', err);
      Alert.alert('Error', err.message ?? 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Milestone helpers ──────────────────────────────────────

  const updateMilestone = (
    index: number,
    field: keyof Milestone,
    value: string
  ) => {
    setData((prev) => {
      const updated = [...prev.milestones];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, milestones: updated };
    });
  };

  const addMilestone = () => {
    setData((prev) => ({
      ...prev,
      milestones: [
        ...prev.milestones,
        { name: '', amount: '', trigger_description: '' },
      ],
    }));
  };

  const removeMilestone = (index: number) => {
    setData((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((_, i) => i !== index),
    }));
  };

  // ── Filtered templates for selected service type ───────────

  const filteredTemplates = templates.filter(
    (t) => t.service_type === data.service_type
  );

  // ── Step content renderer ──────────────────────────────────

  const renderStep = () => {
    if (loadingData && step >= 2) {
      return (
        <View style={styles.loadingCenter}>
          <ActivityIndicator size="large" color={Colors.accent} />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      );
    }

    switch (step) {
      // ── STEP 1: Client & Project Info ──────────────────────
      case 1:
        return (
          <View>
            <StepHeader
              step={1}
              title="Project Details"
              subtitle="Enter the client's information and give this project a unique name."
            />
            <Field label="Project Name" required>
              <JInput
                id="input-project-name"
                value={data.project_name}
                onChangeText={(v) => update('project_name', v)}
                placeholder="e.g. Okonkwo Kitchen Renovation"
              />
            </Field>
            <Field label="Client Name" required>
              <JInput
                id="input-client-name"
                value={data.client_name}
                onChangeText={(v) => update('client_name', v)}
                placeholder="e.g. Mrs Okonkwo"
              />
            </Field>
            <Field label="Client Phone">
              <JInput
                id="input-client-phone"
                value={data.client_phone}
                onChangeText={(v) => update('client_phone', v)}
                placeholder="+27 82 000 0000"
                keyboardType="phone-pad"
              />
            </Field>
            <Field label="Notes">
              <JInput
                id="input-notes"
                value={data.notes}
                onChangeText={(v) => update('notes', v)}
                placeholder="Any additional context about this project..."
                multiline
              />
            </Field>
          </View>
        );

      // ── STEP 2: Branch Selection ────────────────────────────
      case 2:
        return (
          <View>
            <StepHeader
              step={2}
              title="Branch"
              subtitle="Which branch is responsible for this project?"
            />
            {branches.length === 0 ? (
              <View style={styles.emptyNotice}>
                <Text style={styles.emptyNoticeText}>
                  No branches found. You can add branches in your organisation settings. This step is optional.
                </Text>
              </View>
            ) : (
              <OptionList
                options={branches.map((b) => ({
                  value: b.id,
                  label: `${b.name} — ${b.city}`,
                }))}
                selected={data.branch_id}
                onSelect={(v) => update('branch_id', data.branch_id === v ? '' : v)}
              />
            )}
          </View>
        );

      // ── STEP 3: Site Address & Geo-fence ───────────────────
      case 3:
        return (
          <View>
            <StepHeader
              step={3}
              title="Site Location"
              subtitle="Enter the full site address and set the geo-fence check-in radius."
            />
            <Field label="Site Address" required>
              <JInput
                id="input-site-address"
                value={data.site_address}
                onChangeText={(v) => update('site_address', v)}
                placeholder="e.g. 12 Buitenkant Street, Cape Town"
                multiline
              />
            </Field>
            <Field label={`Geo-fence Radius: ${data.geo_fence_radius_m}m`}>
              <Text style={styles.helpText}>
                Staff must be within this distance of the site to clock in via GPS.
              </Text>
              <View style={styles.radioRow}>
                {GEO_FENCE_OPTIONS.map((r) => (
                  <TouchableOpacity
                    key={r}
                    id={`geo-${r}`}
                    style={[
                      styles.radioPill,
                      data.geo_fence_radius_m === r && styles.radioPillActive,
                    ]}
                    onPress={() => update('geo_fence_radius_m', r)}
                  >
                    <Text
                      style={[
                        styles.radioPillText,
                        data.geo_fence_radius_m === r && styles.radioPillTextActive,
                      ]}
                    >
                      {r}m
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Field>
          </View>
        );

      // ── STEP 4: Service Type & Template ────────────────────
      case 4:
        return (
          <View>
            <StepHeader
              step={4}
              title="Service Type"
              subtitle="Select the type of work and a task template to auto-generate the task list."
            />
            <Field label="Service Type" required>
              <OptionList
                options={SERVICE_TYPES}
                selected={data.service_type}
                onSelect={(v) => {
                  update('service_type', v);
                  update('template_id', ''); // reset template on service change
                }}
              />
            </Field>

            {data.service_type ? (
              <Field label="Task Template" required>
                {filteredTemplates.length === 0 ? (
                  <Text style={styles.helpText}>
                    No templates found for this service type.
                  </Text>
                ) : (
                  <OptionList
                    options={filteredTemplates.map((t) => ({
                      value: t.id,
                      label: t.name,
                    }))}
                    selected={data.template_id}
                    onSelect={(v) => update('template_id', v)}
                  />
                )}
              </Field>
            ) : (
              <View style={styles.emptyNotice}>
                <Text style={styles.emptyNoticeText}>
                  Select a service type above to see available templates.
                </Text>
              </View>
            )}
          </View>
        );

      // ── STEP 5: Supervisor Assignment ──────────────────────
      case 5:
        return (
          <View>
            <StepHeader
              step={5}
              title="Supervisor"
              subtitle="Assign a supervisor who will be responsible for managing this project on site."
            />
            {supervisors.length === 0 ? (
              <View style={styles.emptyNotice}>
                <Text style={styles.emptyNoticeText}>
                  No supervisors found. Please add users with the Supervisor role first.
                </Text>
              </View>
            ) : (
              <OptionList
                options={supervisors.map((s) => ({
                  value: s.id,
                  label: `${s.first_name} ${s.last_name}`,
                }))}
                selected={data.supervisor_id}
                onSelect={(v) =>
                  update('supervisor_id', data.supervisor_id === v ? '' : v)
                }
              />
            )}
          </View>
        );

      // ── STEP 6: Team Assignment ─────────────────────────────
      case 6:
        return (
          <View>
            <StepHeader
              step={6}
              title="Team Members"
              subtitle="Select all staff members who will work on this project. You can update this later."
            />
            <Text style={styles.selectedCount}>
              {data.team_member_ids.length} selected
            </Text>
            {fieldStaff.length === 0 ? (
              <View style={styles.emptyNotice}>
                <Text style={styles.emptyNoticeText}>
                  No field staff found. You can assign team members after project creation.
                </Text>
              </View>
            ) : (
              <OptionList
                options={fieldStaff.map((s) => ({
                  value: s.id,
                  label: `${s.first_name} ${s.last_name} (${s.role.replace('_', ' ')})`,
                }))}
                selected={data.team_member_ids}
                onSelect={toggleTeamMember}
                multi
              />
            )}
          </View>
        );

      // ── STEP 7: Schedule ───────────────────────────────────
      case 7:
        return (
          <View>
            <StepHeader
              step={7}
              title="Schedule"
              subtitle="Set the planned start and end dates for this project."
            />
            <Field label="Start Date" required>
              <JInput
                id="input-start-date"
                value={data.start_date}
                onChangeText={(v) => update('start_date', v)}
                placeholder="YYYY-MM-DD"
                keyboardType="numeric"
              />
              <Text style={styles.helpText}>Enter date as YYYY-MM-DD (e.g. 2026-08-01)</Text>
            </Field>
            <Field label="Estimated End Date">
              <JInput
                id="input-end-date"
                value={data.estimated_end_date}
                onChangeText={(v) => update('estimated_end_date', v)}
                placeholder="YYYY-MM-DD"
                keyboardType="numeric"
              />
            </Field>
          </View>
        );

      // ── STEP 8: Payment Milestones ─────────────────────────
      case 8:
        return (
          <View>
            <StepHeader
              step={8}
              title="Payment Milestones"
              subtitle="Define payment milestones. These help track what has been invoiced and paid."
            />
            {data.milestones.map((m, i) => (
              <View key={i} style={styles.milestoneCard}>
                <View style={styles.milestoneHeader}>
                  <Text style={styles.milestoneTitle}>Milestone {i + 1}</Text>
                  {i >= 0 && (
                    <TouchableOpacity
                      id={`btn-remove-milestone-${i}`}
                      onPress={() => removeMilestone(i)}
                    >
                      <Text style={{ color: Colors.error, fontSize: 13 }}>Remove</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <Field label="Name">
                  <JInput
                    id={`milestone-name-${i}`}
                    value={m.name}
                    onChangeText={(v) => updateMilestone(i, 'name', v)}
                    placeholder="e.g. Deposit"
                  />
                </Field>
                <Field label="Amount (ZAR)">
                  <JInput
                    id={`milestone-amount-${i}`}
                    value={m.amount}
                    onChangeText={(v) => updateMilestone(i, 'amount', v)}
                    placeholder="e.g. 15000"
                    keyboardType="decimal-pad"
                  />
                </Field>
                <Field label="Trigger / Description">
                  <JInput
                    id={`milestone-trigger-${i}`}
                    value={m.trigger_description}
                    onChangeText={(v) => updateMilestone(i, 'trigger_description', v)}
                    placeholder="e.g. Upon client sign-off"
                  />
                </Field>
              </View>
            ))}
            <TouchableOpacity
              id="btn-add-milestone"
              style={styles.addMilestoneButton}
              onPress={addMilestone}
            >
              <Text style={styles.addMilestoneText}>+ Add Milestone</Text>
            </TouchableOpacity>
          </View>
        );

      // ── STEP 9: Review & Submit ────────────────────────────
      case 9:
        const supervisorObj = supervisors.find((s) => s.id === data.supervisor_id);
        const branchObj = branches.find((b) => b.id === data.branch_id);
        const templateObj = templates.find((t) => t.id === data.template_id);
        const teamNames = fieldStaff
          .filter((s) => data.team_member_ids.includes(s.id))
          .map((s) => `${s.first_name} ${s.last_name}`);

        return (
          <View>
            <StepHeader
              step={9}
              title="Review & Create"
              subtitle="Check all details below before creating the project."
            />

            <View style={styles.reviewCard}>
              <ReviewRow label="Project" value={data.project_name} />
              <ReviewRow label="Client" value={data.client_name} />
              {data.client_phone ? <ReviewRow label="Client Phone" value={data.client_phone} /> : null}
              <ReviewRow label="Branch" value={branchObj ? `${branchObj.name} — ${branchObj.city}` : 'Not specified'} />
              <ReviewRow label="Site Address" value={data.site_address} />
              <ReviewRow label="Geo-fence" value={`${data.geo_fence_radius_m}m`} />
              <ReviewRow label="Service Type" value={SERVICE_TYPES.find((s) => s.value === data.service_type)?.label ?? data.service_type} />
              <ReviewRow label="Template" value={templateObj?.name ?? 'None'} />
              <ReviewRow label="Supervisor" value={supervisorObj ? `${supervisorObj.first_name} ${supervisorObj.last_name}` : 'Unassigned'} />
              <ReviewRow label="Team" value={teamNames.length > 0 ? teamNames.join(', ') : 'No team assigned'} />
              <ReviewRow label="Start Date" value={data.start_date || 'Not set'} />
              <ReviewRow label="End Date" value={data.estimated_end_date || 'Not set'} />
              <ReviewRow
                label="Milestones"
                value={`${data.milestones.filter((m) => m.name && m.amount).length} milestone(s)`}
              />
            </View>

            <View style={styles.reviewNotice}>
              <Text style={styles.reviewNoticeText}>
                ✓ Tasks will be automatically generated from the selected template.{'\n'}
                ✓ Assigned team members will be notified once the project is created.
              </Text>
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  // ── Main Render ────────────────────────────────────────────

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity id="btn-back" onPress={goBack} style={styles.backButton}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Project</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* ── Progress ── */}
      <ProgressBar step={step} />

      {/* ── Content ── */}
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {renderStep()}
      </ScrollView>

      {/* ── Footer ── */}
      <View style={styles.footer}>
        {step < TOTAL_STEPS ? (
          <TouchableOpacity
            id="btn-next"
            style={styles.primaryButton}
            onPress={goNext}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryButtonText}>
              Continue →
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            id="btn-submit"
            style={[styles.primaryButton, isSubmitting && styles.buttonDisabled]}
            onPress={handleSubmit}
            disabled={isSubmitting}
            activeOpacity={0.8}
          >
            {isSubmitting ? (
              <ActivityIndicator color={Colors.textInverse} />
            ) : (
              <Text style={styles.primaryButtonText}>🎉 Create Project</Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

// ── Review row helper ─────────────────────────────────────────

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={rrStyles.row}>
      <Text style={rrStyles.label}>{label}</Text>
      <Text style={rrStyles.value} numberOfLines={2}>{value}</Text>
    </View>
  );
}

const rrStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  label: { fontSize: 13, color: Colors.textTertiary, flex: 1 },
  value: { fontSize: 13, color: Colors.textPrimary, fontWeight: '500', flex: 2, textAlign: 'right' },
});

// ── Styles ────────────────────────────────────────────────────

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.safeAreaTop + Spacing[2],
    paddingHorizontal: Spacing.screenPaddingH,
    paddingBottom: Spacing[3],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  backButton: { width: 60 },
  backText: { color: Colors.accent, fontSize: 16, fontWeight: '600' },
  headerTitle: { ...TextStyles.label, color: Colors.textPrimary, fontSize: 16 },
  scrollContent: {
    padding: Spacing.screenPaddingH,
    paddingBottom: Spacing[10],
  },
  footer: {
    padding: Spacing.screenPaddingH,
    paddingBottom: Spacing.safeAreaBottom + Spacing[4],
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
  },
  primaryButton: {
    backgroundColor: Colors.accent,
    height: 52,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  primaryButtonText: {
    color: Colors.textInverse,
    fontSize: 16,
    fontWeight: '700',
  },
  loadingCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
    gap: Spacing[3],
  },
  loadingText: { ...TextStyles.body, color: Colors.textSecondary },
  emptyNotice: {
    backgroundColor: Colors.infoSurface,
    borderRadius: Radius.md,
    padding: Spacing[4],
    marginTop: Spacing[2],
  },
  emptyNoticeText: { color: Colors.info, fontSize: 14, lineHeight: 20 },
  helpText: { fontSize: 12, color: Colors.textTertiary, marginTop: Spacing[1], marginBottom: Spacing[2] },
  radioRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[2],
    marginTop: Spacing[2],
  },
  radioPill: {
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: Colors.surfaceElevated,
  },
  radioPillActive: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentMuted,
  },
  radioPillText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' },
  radioPillTextActive: { color: Colors.accent, fontWeight: '700' },
  selectedCount: {
    fontSize: 12,
    color: Colors.accent,
    fontWeight: '600',
    marginBottom: Spacing[3],
  },
  milestoneCard: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing[4],
    marginBottom: Spacing[4],
  },
  milestoneHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing[3],
  },
  milestoneTitle: {
    ...TextStyles.label,
    color: Colors.textSecondary,
    fontSize: 13,
  },
  addMilestoneButton: {
    borderWidth: 1.5,
    borderColor: Colors.accent,
    borderStyle: 'dashed',
    borderRadius: Radius.md,
    paddingVertical: Spacing[3],
    alignItems: 'center',
    marginTop: Spacing[2],
  },
  addMilestoneText: { color: Colors.accent, fontWeight: '600', fontSize: 14 },
  reviewCard: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing[4],
    marginBottom: Spacing[4],
  },
  reviewNotice: {
    backgroundColor: Colors.successSurface,
    borderRadius: Radius.md,
    padding: Spacing[4],
  },
  reviewNoticeText: {
    color: Colors.success,
    fontSize: 13,
    lineHeight: 22,
  },
});
