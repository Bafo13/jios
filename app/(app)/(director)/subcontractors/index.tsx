import { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, ActivityIndicator
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useSubcontractors } from '../../../../src/hooks/useSubcontractors';
import type { Subcontractor } from '../../../../src/types/subcontractorTypes';

export default function SubcontractorsListScreen() {
  const router = useRouter();
  const { fetchAll, isLoading } = useSubcontractors();
  const [subs, setSubs] = useState<Subcontractor[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => { setSubs(await fetchAll()); };
  useFocusEffect(useCallback(() => { load(); }, []));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  // Flag CIDB expiring within 60 days
  const isExpiringOrExpired = (date: string | null) => {
    if (!date) return false;
    const diff = new Date(date).getTime() - Date.now();
    return diff < 60 * 24 * 60 * 60 * 1000; // 60 days
  };

  const renderItem = ({ item }: { item: Subcontractor }) => {
    const cidbWarning = isExpiringOrExpired(item.cidb_expiry_date);
    const docWarning = item.compliance_docs?.some(d => isExpiringOrExpired(d.expiry_date));
    const hasAlert = cidbWarning || docWarning;

    return (
      <TouchableOpacity
        style={[styles.card, hasAlert && styles.cardAlert]}
        onPress={() => router.push(`/(app)/(director)/subcontractors/${item.id}` as any)}
        activeOpacity={0.8}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.companyName}>{item.company_name}</Text>
          {hasAlert && <Text style={styles.alertIcon}>⚠️</Text>}
        </View>
        {item.contact_name && <Text style={styles.contact}>{item.contact_name}</Text>}
        <View style={styles.metaRow}>
          {item.cidb_number ? (
            <View style={[styles.badge, cidbWarning ? styles.badgeWarn : styles.badgeOk]}>
              <Text style={[styles.badgeText, cidbWarning ? styles.badgeTextWarn : styles.badgeTextOk]}>
                CIDB: {item.cidb_grade || '—'}  {cidbWarning ? '⚠️ Expiring' : '✓'}
              </Text>
            </View>
          ) : (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>No CIDB</Text>
            </View>
          )}
          {!item.is_active && (
            <View style={styles.inactiveBadge}><Text style={styles.inactiveBadgeText}>Inactive</Text></View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Subcontractors</Text>
          <Text style={styles.subtitle}>{subs.length} registered</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push('/(app)/(director)/subcontractors/new' as any)}
        >
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {isLoading && !refreshing && subs.length === 0 ? (
        <ActivityIndicator style={{ marginTop: Spacing[10] }} color={Colors.accent} size="large" />
      ) : (
        <FlatList
          data={subs}
          keyExtractor={i => i.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
          ListEmptyComponent={<Text style={styles.empty}>No subcontractors found.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[4], paddingBottom: Spacing[4],
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder,
  },
  title: { ...TextStyles.h1, color: Colors.textPrimary },
  subtitle: { ...TextStyles.caption, color: Colors.textSecondary, marginTop: 2 },
  addBtn: { backgroundColor: Colors.accent, paddingHorizontal: Spacing[4], paddingVertical: Spacing[2], borderRadius: Radius.full },
  addBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
  list: { padding: Spacing.screenPaddingH, gap: Spacing[3], paddingBottom: 100 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.surfaceBorder, padding: Spacing[4], gap: Spacing[2] },
  cardAlert: { borderColor: Colors.warning },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  companyName: { ...TextStyles.h3, color: Colors.textPrimary, flex: 1 },
  alertIcon: { fontSize: 18 },
  contact: { ...TextStyles.body, color: Colors.textSecondary },
  metaRow: { flexDirection: 'row', gap: Spacing[2], flexWrap: 'wrap' },
  badge: { backgroundColor: Colors.surfaceElevated, paddingHorizontal: Spacing[2], paddingVertical: 2, borderRadius: Radius.sm },
  badgeOk: { backgroundColor: Colors.successSurface },
  badgeWarn: { backgroundColor: Colors.warningSurface },
  badgeText: { ...TextStyles.caption, color: Colors.textSecondary, fontWeight: '600' },
  badgeTextOk: { color: Colors.success },
  badgeTextWarn: { color: Colors.warning },
  inactiveBadge: { backgroundColor: Colors.surfaceElevated, paddingHorizontal: Spacing[2], paddingVertical: 2, borderRadius: Radius.sm },
  inactiveBadgeText: { ...TextStyles.caption, color: Colors.textTertiary, fontWeight: '600' },
  empty: { ...TextStyles.body, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing[10] },
});
