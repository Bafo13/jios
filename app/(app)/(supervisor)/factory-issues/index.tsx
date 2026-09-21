// ============================================================
// JIOS — FS01: Supervisor Drawing Issues List
// Supervisor can see open drawing issues on jobs they oversee
// and navigate to resolution
// ============================================================

import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useAuth } from '../../../../src/hooks/useAuth';
import { supabase } from '../../../../src/lib/supabase';

interface DrawingIssue {
  id: string;
  description: string;
  status: string;
  voice_note_url: string | null;
  photo_urls: string[];
  created_at: string;
  reported_by_profile: { first_name: string; last_name: string } | null;
  production_job: { job_number: string; project: { name: string } } | null;
}

export default function FactoryIssuesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [issues, setIssues] = useState<DrawingIssue[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    if (!user) return;
    setIsLoading(true);
    const { data } = await supabase
      .from('drawing_issues')
      .select(`*, reported_by_profile:users!reported_by(first_name, last_name), production_job:production_jobs!job_id(job_number, project:projects(name))`)
      .eq('org_id', user.org_id)
      .order('created_at', { ascending: false });
    setIssues((data || []) as any);
    setIsLoading(false);
  };

  useFocusEffect(useCallback(() => { load(); }, [user]));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const getStatusColor = (status: string) => {
    if (status === 'open') return Colors.error;
    if (status === 'resolved') return Colors.success;
    return Colors.warning;
  };

  const renderIssue = ({ item }: { item: DrawingIssue }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/(app)/(director)/factory/issues/${item.id}` as any)}
      activeOpacity={0.8}
    >
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.jobText}>{item.production_job?.job_number}</Text>
          <Text style={styles.projectText}>{item.production_job?.project?.name}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.badgeText, { color: getStatusColor(item.status) }]}>
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>
      <Text style={styles.description} numberOfLines={2}>{item.description}</Text>
      <View style={styles.meta}>
        <Text style={styles.metaText}>
          Reported by {item.reported_by_profile?.first_name} {item.reported_by_profile?.last_name}
        </Text>
        {item.voice_note_url && <Text style={styles.voiceIcon}>🎙️</Text>}
        {item.photo_urls?.length > 0 && <Text style={styles.metaText}>📷 {item.photo_urls.length}</Text>}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Drawing Issues</Text>
        <Text style={styles.subtitle}>{issues.filter(i => i.status === 'open').length} open</Text>
      </View>
      {isLoading && !refreshing && issues.length === 0 ? (
        <ActivityIndicator style={{ marginTop: Spacing[10] }} color={Colors.accent} size="large" />
      ) : (
        <FlatList
          data={issues}
          keyExtractor={i => i.id}
          renderItem={renderIssue}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
          ListEmptyComponent={<Text style={styles.empty}>No drawing issues found.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[4],
    paddingBottom: Spacing[4],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  title: { ...TextStyles.h1, color: Colors.textPrimary },
  subtitle: { ...TextStyles.caption, color: Colors.error, marginTop: 2, fontWeight: '700' },
  list: { padding: Spacing.screenPaddingH, gap: Spacing[3], paddingBottom: 100 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder, padding: Spacing[4], gap: Spacing[2] },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  jobText: { ...TextStyles.h3, color: Colors.textPrimary },
  projectText: { ...TextStyles.caption, color: Colors.textSecondary },
  badge: { paddingHorizontal: Spacing[2], paddingVertical: 2, borderRadius: Radius.sm },
  badgeText: { fontSize: 10, fontWeight: '700' },
  description: { ...TextStyles.body, color: Colors.textSecondary, lineHeight: 20 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  metaText: { ...TextStyles.caption, color: Colors.textTertiary },
  voiceIcon: { fontSize: 14 },
  empty: { ...TextStyles.body, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing[10] },
});
