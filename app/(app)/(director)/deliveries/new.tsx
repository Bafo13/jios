import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useAuth } from '../../../../src/hooks/useAuth';
import { supabase } from '../../../../src/lib/supabase';

export default function ScheduleDeliveryScreen() {
  const { user } = useAuth();
  const router = useRouter();

  const [projects, setProjects] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);

  const [selectedProject, setSelectedProject] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [selectedDriver, setSelectedDriver] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    const [p, v, d] = await Promise.all([
      supabase.from('projects').select('id, name').eq('org_id', user.org_id).eq('status', 'active'),
      supabase.from('vehicles').select('id, registration, make').eq('org_id', user.org_id).eq('status', 'active'),
      supabase.from('profiles').select('id, first_name, last_name').eq('org_id', user.org_id).eq('role', 'driver'),
    ]);
    setProjects(p.data || []);
    setVehicles(v.data || []);
    setDrivers(d.data || []);
  };

  const handleSchedule = async () => {
    if (!selectedProject || !selectedVehicle || !selectedDriver || !scheduledDate) {
      Alert.alert('Required', 'Please fill in all required fields.');
      return;
    }
    setIsSubmitting(true);
    try {
      // 1. Create the delivery
      const { data: delivery, error } = await supabase
        .from('deliveries')
        .insert({
          org_id: user?.org_id,
          project_id: selectedProject,
          vehicle_id: selectedVehicle,
          driver_id: selectedDriver,
          scheduled_date: new Date(scheduledDate).toISOString(),
          status: 'scheduled',
          notes: notes || null
        })
        .select('id')
        .single();

      if (error) throw error;

      // 2. Auto-generate a loading task for the driver
      await supabase.from('tasks').insert({
        org_id: user?.org_id,
        project_id: selectedProject,
        title: `Load vehicle for delivery`,
        description: `Prepare and load vehicle for scheduled delivery on ${scheduledDate}`,
        status: 'pending',
        priority: 'high',
        assigned_to: [selectedDriver],
        due_date: scheduledDate,
        created_by: user?.id,
        updated_by: user?.id
      });

      Alert.alert('Delivery Scheduled', 'The delivery has been scheduled and the driver has been notified.', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderPicker = (label: string, items: any[], selectedId: string, onSelect: (id: string) => void, displayKey: (item: any) => string) => (
    <View style={styles.section}>
      <Text style={styles.label}>{label}</Text>
      {items.map(item => (
        <TouchableOpacity
          key={item.id}
          style={[styles.selectItem, selectedId === item.id && styles.selectItemActive]}
          onPress={() => onSelect(item.id)}
        >
          <Text style={[styles.selectItemText, selectedId === item.id && styles.selectItemTextActive]}>
            {displayKey(item)}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.pageTitle}>Schedule Delivery</Text>

        {renderPicker('Project', projects, selectedProject, setSelectedProject, p => p.name)}
        {renderPicker('Vehicle', vehicles, selectedVehicle, setSelectedVehicle, v => `${v.registration} — ${v.make || ''}`)}
        {renderPicker('Driver', drivers, selectedDriver, setSelectedDriver, d => `${d.first_name} ${d.last_name}`)}

        <View style={styles.section}>
          <Text style={styles.label}>Scheduled Date & Time</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD HH:MM"
            placeholderTextColor={Colors.textTertiary}
            value={scheduledDate}
            onChangeText={setScheduledDate}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Notes (optional)</Text>
          <TextInput
            style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
            placeholder="Any special instructions..."
            placeholderTextColor={Colors.textTertiary}
            value={notes}
            onChangeText={setNotes}
            multiline
          />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.submitBtn} onPress={handleSchedule} disabled={isSubmitting}>
          {isSubmitting ? <ActivityIndicator color={Colors.textInverse} /> : (
            <Text style={styles.submitBtnText}>Schedule Delivery</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.screenPaddingH, paddingBottom: 40 },
  pageTitle: { ...TextStyles.h1, color: Colors.textPrimary, marginBottom: Spacing[6], marginTop: Spacing[4] },
  section: { marginBottom: Spacing[5] },
  label: { ...TextStyles.h3, color: Colors.textPrimary, marginBottom: Spacing[2] },
  input: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.surfaceBorder, borderRadius: Radius.sm, padding: Spacing[4], color: Colors.textPrimary, ...TextStyles.body },
  selectItem: { padding: Spacing[3], backgroundColor: Colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.surfaceBorder, marginBottom: Spacing[2] },
  selectItemActive: { borderColor: Colors.accent, backgroundColor: Colors.accentSurface },
  selectItemText: { ...TextStyles.body, color: Colors.textPrimary },
  selectItemTextActive: { color: Colors.accent, fontWeight: '700' },
  footer: { padding: Spacing.screenPaddingH, paddingBottom: Spacing.safeAreaBottom + Spacing[4], backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.surfaceBorder },
  submitBtn: { backgroundColor: Colors.accent, paddingVertical: Spacing[4], borderRadius: Radius.md, alignItems: 'center' },
  submitBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
});
