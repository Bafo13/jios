import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useReports } from '../../../../src/hooks/useReports';

export default function ReportsListScreen() {
  const router = useRouter();
  const { fetchReports, isLoading } = useReports();
  const [reports, setReports] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    const data = await fetchReports();
    setReports(data);
  };

  useFocusEffect(useCallback(() => { load(); }, []));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/(app)/(supervisor)/reports/${item.id}` as any)}
      activeOpacity={0.8}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.dateText}>{item.report_date}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{item.status.toUpperCase()}</Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.summaryText}>
          Tasks: {item.compiled_data?.tasks?.length || 0} | 
          Snags: {item.compiled_data?.snags?.length || 0} | 
          Materials: {item.compiled_data?.materials?.length || 0}
        </Text>
        {item.voice_summary_url && <Text style={styles.voiceIcon}>🎙️ Voice Note Included</Text>}
      </View>
      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Daily Reports</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/(app)/(supervisor)/reports/new' as any)}>
          <Text style={styles.addBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {isLoading && !refreshing && reports.length === 0 ? (
        <ActivityIndicator style={{ marginTop: Spacing[10] }} color={Colors.accent} size="large" />
      ) : (
        <FlatList
          data={reports}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
          ListEmptyComponent={<Text style={styles.emptyText}>No reports found.</Text>}
        />
      )}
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
    paddingTop: Spacing.safeAreaTop + Spacing[4],
    paddingBottom: Spacing[4],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  title: { ...TextStyles.h1, color: Colors.textPrimary },
  addBtn: { backgroundColor: Colors.accent, paddingHorizontal: Spacing[4], paddingVertical: Spacing[2], borderRadius: Radius.full },
  addBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
  list: { padding: Spacing.screenPaddingH, gap: Spacing[3], paddingBottom: 100 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardHeader: { flex: 1, gap: Spacing[2] },
  dateText: { ...TextStyles.h3, color: Colors.textPrimary },
  badge: { alignSelf: 'flex-start', backgroundColor: Colors.successSurface, paddingHorizontal: Spacing[2], paddingVertical: 2, borderRadius: Radius.sm },
  badgeText: { ...TextStyles.caption, color: Colors.success, fontWeight: '700' },
  cardBody: { flex: 2, paddingLeft: Spacing[3], gap: Spacing[1] },
  summaryText: { ...TextStyles.caption, color: Colors.textSecondary },
  voiceIcon: { ...TextStyles.caption, color: Colors.accent, marginTop: 2 },
  arrow: { ...TextStyles.h2, color: Colors.textTertiary, paddingLeft: Spacing[2] },
  emptyText: { ...TextStyles.body, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing[10] },
});
