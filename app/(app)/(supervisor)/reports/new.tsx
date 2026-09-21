import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useAuth } from '../../../../src/hooks/useAuth';
import { useReports } from '../../../../src/hooks/useReports';
import { useAudio } from '../../../../src/hooks/useAudio';
import { supabase } from '../../../../src/lib/supabase';

export default function NewReportScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { compileDailyData, submitReport } = useReports();
  const { startRecording, stopRecording, playAudio, isRecording, isPlaying, activePlayUrl } = useAudio();

  const [projects, setProjects] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [reportDate, setReportDate] = useState<string>(new Date().toISOString().split('T')[0]);
  
  const [compiledData, setCompiledData] = useState<any>(null);
  const [isCompiling, setIsCompiling] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      supabase.from('projects')
        .select('id, name')
        .eq('org_id', user.org_id)
        .eq('status', 'active')
        .then(({ data }) => setProjects(data || []));
    }
  }, [user]);

  const handleCompile = async () => {
    if (!selectedProjectId) {
      Alert.alert('Required', 'Please select a project first.');
      return;
    }
    setIsCompiling(true);
    const data = await compileDailyData(selectedProjectId, reportDate);
    setCompiledData(data);
    setIsCompiling(false);
  };

  const handleRecord = async () => {
    if (isRecording) {
      const url = await stopRecording();
      if (url) setVoiceUrl(url);
    } else {
      await startRecording();
    }
  };

  const handleSubmit = async () => {
    if (!compiledData || !voiceUrl) {
      Alert.alert('Incomplete', 'Please compile data and record a voice summary before submitting.');
      return;
    }
    setIsSubmitting(true);
    const result = await submitReport({
      project_id: selectedProjectId,
      report_date: reportDate,
      voice_summary_url: voiceUrl,
      compiled_data: compiledData
    });
    setIsSubmitting(false);

    if (result) {
      Alert.alert('Success', 'Daily report submitted successfully.', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.pageTitle}>Daily Report</Text>

        {/* Configuration */}
        <View style={styles.section}>
          <Text style={styles.label}>Project</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.projectList}>
            {projects.map(p => (
              <TouchableOpacity
                key={p.id}
                style={[styles.projectBtn, selectedProjectId === p.id && styles.projectBtnActive]}
                onPress={() => setSelectedProjectId(p.id)}
              >
                <Text style={[styles.projectBtnText, selectedProjectId === p.id && styles.projectBtnTextActive]}>
                  {p.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <TouchableOpacity 
          style={styles.compileBtn} 
          onPress={handleCompile}
          disabled={isCompiling || !selectedProjectId}
        >
          {isCompiling ? <ActivityIndicator color={Colors.accent} /> : <Text style={styles.compileBtnText}>Compile Today's Data</Text>}
        </TouchableOpacity>

        {/* Compiled Data Display */}
        {compiledData && (
          <View style={styles.compiledContainer}>
            <Text style={styles.sectionTitle}>Summary for {reportDate}</Text>
            
            <View style={styles.statsGrid}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Tasks</Text>
                <Text style={styles.statValue}>{compiledData.tasks.length}</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Snags</Text>
                <Text style={styles.statValue}>{compiledData.snags.length}</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Materials</Text>
                <Text style={styles.statValue}>{compiledData.materials.length}</Text>
              </View>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>Attendance</Text>
              <Text style={styles.infoText}>{compiledData.attendance.present} Present, {compiledData.attendance.absent} Absent</Text>
            </View>

            {compiledData.anomalies.length > 0 && (
              <View style={styles.anomalyCard}>
                <Text style={styles.anomalyTitle}>⚠️ Anomalies Detected</Text>
                {compiledData.anomalies.map((a: string, i: number) => (
                  <Text key={i} style={styles.anomalyText}>• {a}</Text>
                ))}
              </View>
            )}

            {/* Voice Summary */}
            <View style={styles.voiceSection}>
              <Text style={styles.label}>Voice Summary</Text>
              <Text style={styles.helperText}>Record a brief end-of-day summary.</Text>
              
              <TouchableOpacity
                style={[styles.micBtn, isRecording && styles.micBtnActive]}
                onPress={handleRecord}
              >
                <Text style={styles.micIcon}>{isRecording ? '⏹️ Stop Recording' : '🎙️ Record Summary'}</Text>
              </TouchableOpacity>

              {voiceUrl && (
                <TouchableOpacity style={styles.playBtn} onPress={() => playAudio(voiceUrl)}>
                  <Text style={styles.playBtnText}>
                    {isPlaying && activePlayUrl === voiceUrl ? '⏹ Playing...' : '▶️ Play Recording'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.submitBtn, (!compiledData || !voiceUrl) && { opacity: 0.5 }]} 
          onPress={handleSubmit} 
          disabled={isSubmitting || !compiledData || !voiceUrl}
        >
          {isSubmitting ? <ActivityIndicator color={Colors.textInverse} /> : (
            <Text style={styles.submitBtnText}>Submit Report</Text>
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
  
  projectList: { gap: Spacing[3], paddingVertical: Spacing[1] },
  projectBtn: { paddingHorizontal: Spacing[4], paddingVertical: Spacing[2], borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.surfaceBorder },
  projectBtnActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  projectBtnText: { ...TextStyles.body, color: Colors.textPrimary, fontWeight: '600' },
  projectBtnTextActive: { color: Colors.textInverse },

  compileBtn: { backgroundColor: Colors.accentSurface, paddingVertical: Spacing[3], borderRadius: Radius.md, alignItems: 'center', marginBottom: Spacing[6] },
  compileBtnText: { ...TextStyles.body, color: Colors.accent, fontWeight: '700' },

  compiledContainer: { gap: Spacing[4] },
  sectionTitle: { ...TextStyles.h2, color: Colors.textPrimary },
  
  statsGrid: { flexDirection: 'row', gap: Spacing[3] },
  statBox: { flex: 1, backgroundColor: Colors.surface, padding: Spacing[4], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.surfaceBorder, alignItems: 'center' },
  statLabel: { ...TextStyles.caption, color: Colors.textTertiary, textTransform: 'uppercase', letterSpacing: 1 },
  statValue: { ...TextStyles.h2, color: Colors.textPrimary, marginTop: Spacing[1] },

  infoCard: { backgroundColor: Colors.surface, padding: Spacing[4], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.surfaceBorder },
  infoTitle: { ...TextStyles.h3, color: Colors.textPrimary, marginBottom: Spacing[1] },
  infoText: { ...TextStyles.body, color: Colors.textSecondary },

  anomalyCard: { backgroundColor: Colors.warning + '20', padding: Spacing[4], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.warning },
  anomalyTitle: { ...TextStyles.h3, color: Colors.warning, marginBottom: Spacing[2] },
  anomalyText: { ...TextStyles.body, color: Colors.textPrimary },

  voiceSection: { marginTop: Spacing[4], gap: Spacing[3] },
  helperText: { ...TextStyles.caption, color: Colors.textSecondary },
  micBtn: { backgroundColor: Colors.surfaceElevated, padding: Spacing[4], borderRadius: Radius.md, alignItems: 'center' },
  micBtnActive: { backgroundColor: Colors.errorSurface },
  micIcon: { ...TextStyles.body, color: Colors.textPrimary, fontWeight: '600' },
  playBtn: { backgroundColor: Colors.surface, padding: Spacing[3], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.surfaceBorder, alignItems: 'center' },
  playBtnText: { ...TextStyles.body, color: Colors.textPrimary, fontWeight: '600' },

  footer: { padding: Spacing.screenPaddingH, paddingBottom: Spacing.safeAreaBottom + Spacing[4], backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.surfaceBorder },
  submitBtn: { backgroundColor: Colors.accent, paddingVertical: Spacing[4], borderRadius: Radius.md, alignItems: 'center' },
  submitBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
});
