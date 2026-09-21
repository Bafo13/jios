import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { supabase } from '../../../../src/lib/supabase';
import { useAudio } from '../../../../src/hooks/useAudio';

export default function ReportDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { playAudio, isPlaying, activePlayUrl } = useAudio();
  
  const [report, setReport] = useState<any>(null);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('reports')
        .select('*, profiles!submitted_by(first_name, last_name), projects(name)')
        .eq('id', id)
        .single();
      setReport(data);
      setFetching(false);
    })();
  }, [id]);

  if (fetching) return <View style={[styles.container, styles.centered]}><ActivityIndicator color={Colors.accent} size="large" /></View>;
  if (!report) return <View style={[styles.container, styles.centered]}><Text style={{ color: Colors.textTertiary }}>Report not found.</Text></View>;

  const data = report.compiled_data;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header Info */}
        <View style={styles.headerCard}>
          <Text style={styles.title}>{report.projects?.name}</Text>
          <Text style={styles.subtitle}>Daily Report — {report.report_date}</Text>
          <Text style={styles.submitter}>Submitted by {report.profiles?.first_name} {report.profiles?.last_name}</Text>
        </View>

        {/* Voice Note */}
        {report.voice_summary_url && (
          <View style={styles.voiceSection}>
            <Text style={styles.sectionTitle}>Voice Summary</Text>
            <TouchableOpacity style={styles.playBtn} onPress={() => playAudio(report.voice_summary_url)}>
              <Text style={styles.playBtnText}>
                {isPlaying && activePlayUrl === report.voice_summary_url ? '⏹ Playing...' : '▶️ Play Summary'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Attendance & Anomalies */}
        <View style={styles.infoCard}>
          <Text style={styles.sectionTitle}>Attendance</Text>
          <Text style={styles.infoText}>{data.attendance.present} Present, {data.attendance.absent} Absent</Text>
          
          {data.anomalies?.length > 0 && (
            <View style={styles.anomalyBox}>
              <Text style={styles.anomalyTitle}>⚠️ Anomalies</Text>
              {data.anomalies.map((a: string, i: number) => <Text key={i} style={styles.anomalyText}>• {a}</Text>)}
            </View>
          )}
        </View>

        {/* Tasks */}
        <View style={styles.listCard}>
          <Text style={styles.sectionTitle}>Tasks ({data.tasks.length})</Text>
          {data.tasks.map((t: any, i: number) => (
            <View key={i} style={styles.listItem}>
              <Text style={styles.listTitle}>{t.title}</Text>
              <Text style={styles.listStatus}>{t.status}</Text>
            </View>
          ))}
        </View>

        {/* Snags */}
        <View style={styles.listCard}>
          <Text style={styles.sectionTitle}>Snags ({data.snags.length})</Text>
          {data.snags.map((s: any, i: number) => (
            <View key={i} style={styles.listItem}>
              <Text style={styles.listTitle}>{s.description}</Text>
              <Text style={styles.listStatus}>{s.status}</Text>
            </View>
          ))}
        </View>

        {/* Materials */}
        <View style={styles.listCard}>
          <Text style={styles.sectionTitle}>Materials ({data.materials.length})</Text>
          {data.materials.map((m: any, i: number) => (
            <View key={i} style={styles.listItem}>
              <Text style={styles.listTitle}>{m.description}</Text>
              <Text style={styles.listStatus}>{m.qty} {m.unit}</Text>
            </View>
          ))}
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centered: { justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: Spacing.screenPaddingH, paddingBottom: 40, gap: Spacing[4] },
  
  headerCard: { backgroundColor: Colors.surface, padding: Spacing[5], borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder, marginTop: Spacing[4] },
  title: { ...TextStyles.h1, color: Colors.textPrimary },
  subtitle: { ...TextStyles.h3, color: Colors.accent, marginTop: Spacing[1] },
  submitter: { ...TextStyles.caption, color: Colors.textSecondary, marginTop: Spacing[2] },

  voiceSection: { backgroundColor: Colors.surface, padding: Spacing[5], borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder },
  playBtn: { backgroundColor: Colors.accentSurface, padding: Spacing[3], borderRadius: Radius.md, alignItems: 'center', marginTop: Spacing[2] },
  playBtnText: { ...TextStyles.body, color: Colors.accent, fontWeight: '700' },

  infoCard: { backgroundColor: Colors.surface, padding: Spacing[5], borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder },
  sectionTitle: { ...TextStyles.h2, color: Colors.textPrimary, marginBottom: Spacing[3] },
  infoText: { ...TextStyles.body, color: Colors.textSecondary },
  anomalyBox: { backgroundColor: Colors.warning + '20', padding: Spacing[3], borderRadius: Radius.md, marginTop: Spacing[3] },
  anomalyTitle: { ...TextStyles.body, color: Colors.warning, fontWeight: '700' },
  anomalyText: { ...TextStyles.caption, color: Colors.textPrimary, marginTop: 2 },

  listCard: { backgroundColor: Colors.surface, padding: Spacing[5], borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder },
  listItem: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder, paddingVertical: Spacing[2] },
  listTitle: { ...TextStyles.body, color: Colors.textPrimary, flex: 1, marginRight: Spacing[2] },
  listStatus: { ...TextStyles.caption, color: Colors.textTertiary, fontWeight: '700' },
});
