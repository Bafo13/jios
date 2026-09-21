import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Switch, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../../src/constants/theme';
import { supabase } from '../../../../../src/lib/supabase';
import { useAuth } from '../../../../../src/hooks/useAuth';

export default function BossBusyConfigScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); // project_id
  const router = useRouter();
  const { user } = useAuth();
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [configId, setConfigId] = useState<string | null>(null);
  
  const [bossBusyActive, setBossBusyActive] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [approvalLimit, setApprovalLimit] = useState('500');

  useEffect(() => {
    fetchConfig();
  }, [id]);

  const fetchConfig = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('ai_project_configs')
        .select('*')
        .eq('project_id', id)
        .single();
        
      if (error && error.code !== 'PGRST116') {
        console.error(error);
        return;
      }
      
      if (data) {
        setConfigId(data.id);
        setBossBusyActive(data.boss_busy_active);
        setSystemPrompt(data.system_prompt || '');
        setApprovalLimit(data.approval_limit_amount?.toString() || '500');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      const payload = {
        project_id: id,
        org_id: user.org_id,
        boss_busy_active: bossBusyActive,
        system_prompt: systemPrompt,
        approval_limit_amount: parseFloat(approvalLimit) || 0,
        updated_at: new Date().toISOString(),
        updated_by: user.id
      };

      if (bossBusyActive && !configId) {
        // We are activating it for the first time, need to generate a session ID
        (payload as any).boss_busy_session_id = require('uuid').v4?.() || 'session-' + Date.now();
        (payload as any).boss_busy_activated_at = new Date().toISOString();
      }

      let error;
      if (configId) {
        const { error: updateErr } = await supabase
          .from('ai_project_configs')
          .update(payload)
          .eq('id', configId);
        error = updateErr;
      } else {
        const { data, error: insertErr } = await supabase
          .from('ai_project_configs')
          .insert(payload)
          .select('id')
          .single();
        error = insertErr;
        if (data) setConfigId(data.id);
      }

      if (error) throw error;
      
      Alert.alert('Success', 'AI Configuration updated.');
      
      // If deactivating, we could optionally show a summary of what the AI did.
      if (!bossBusyActive && configId) {
        // Provide mock summary
        Alert.alert(
          'Boss Busy Summary',
          'While you were away, the AI handled 3 queries and escalated 1 issue to David.'
        );
      }
      
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to save configuration.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>AI Configuration</Text>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.cardTitle}>Boss Busy Mode</Text>
              <Text style={styles.cardSubtitle}>Let the AI handle messages while you're away.</Text>
            </View>
            <Switch
              value={bossBusyActive}
              onValueChange={setBossBusyActive}
              trackColor={{ false: Colors.surfaceBorder, true: Colors.accent }}
            />
          </View>
          
          {bossBusyActive && (
            <View style={styles.activeSection}>
              <Text style={styles.label}>System Prompt / Instructions</Text>
              <TextInput
                style={styles.textArea}
                multiline
                placeholder="e.g. I am in a meeting until 3 PM. Approve any material requests under R500."
                placeholderTextColor={Colors.textTertiary}
                value={systemPrompt}
                onChangeText={setSystemPrompt}
              />
              
              <Text style={[styles.label, { marginTop: Spacing[4] }]}>Auto-Approval Limit (ZAR)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={approvalLimit}
                onChangeText={setApprovalLimit}
              />
            </View>
          )}
        </View>
        
        <View style={styles.infoBox}>
          <Text style={styles.infoIcon}>💡</Text>
          <Text style={styles.infoText}>
            When Boss Busy Mode is active, the AI Assistant will intercept direct messages to you, responding on your behalf according to the instructions provided.
          </Text>
        </View>
        
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.primaryBtn} 
          onPress={handleSave}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color={Colors.textInverse} />
          ) : (
            <Text style={styles.primaryBtnText}>Save Configuration</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[2],
    paddingBottom: Spacing[4],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  backBtn: { paddingVertical: Spacing[2] },
  backText: { ...TextStyles.body, color: Colors.accent },
  title: { ...TextStyles.h3, color: Colors.textPrimary },
  
  scroll: { padding: Spacing.screenPaddingH, paddingTop: Spacing[6], paddingBottom: 40 },
  
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing[4],
    marginBottom: Spacing[6],
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: { ...TextStyles.h3, color: Colors.textPrimary },
  cardSubtitle: { ...TextStyles.caption, color: Colors.textSecondary, marginTop: 2, maxWidth: '80%' },
  
  activeSection: {
    marginTop: Spacing[6],
    paddingTop: Spacing[4],
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
  },
  label: { ...TextStyles.caption, color: Colors.textPrimary, fontWeight: '600', marginBottom: Spacing[2] },
  textArea: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderRadius: Radius.sm,
    padding: Spacing[3],
    color: Colors.textPrimary,
    ...TextStyles.body,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderRadius: Radius.sm,
    padding: Spacing[3],
    color: Colors.textPrimary,
    ...TextStyles.body,
  },

  infoBox: {
    flexDirection: 'row',
    backgroundColor: Colors.infoSurface,
    padding: Spacing[4],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.info,
  },
  infoIcon: { fontSize: 20, marginRight: Spacing[3] },
  infoText: { ...TextStyles.caption, color: Colors.info, flex: 1, lineHeight: 20 },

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
