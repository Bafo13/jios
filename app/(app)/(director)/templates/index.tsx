import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useTemplates } from '../../../../src/hooks/useTemplates';
import type { Template } from '../../../../src/types/reportTypes';

export default function TemplatesListScreen() {
  const router = useRouter();
  const { fetchTemplates, isLoading } = useTemplates();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    const data = await fetchTemplates();
    setTemplates(data);
  };

  useFocusEffect(useCallback(() => { load(); }, []));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const renderItem = ({ item }: { item: Template }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/(app)/(director)/templates/${item.id}` as any)}
      activeOpacity={0.8}
    >
      <View style={styles.cardInfo}>
        <Text style={styles.nameText}>{item.name}</Text>
        <View style={styles.badgeRow}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{item.type.toUpperCase()}</Text>
          </View>
          {item.is_public ? (
            <Text style={styles.publicText}>👥 Org-wide</Text>
          ) : (
            <Text style={styles.privateText}>🔒 Personal</Text>
          )}
        </View>
      </View>
      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Templates</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/(app)/(director)/templates/new' as any)}>
          <Text style={styles.addBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {isLoading && !refreshing && templates.length === 0 ? (
        <ActivityIndicator style={{ marginTop: Spacing[10] }} color={Colors.accent} size="large" />
      ) : (
        <FlatList
          data={templates}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
          ListEmptyComponent={<Text style={styles.emptyText}>No templates found.</Text>}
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
  list: { padding: Spacing.screenPaddingH, gap: Spacing[3], paddingBottom: 100, paddingTop: Spacing[4] },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardInfo: { flex: 1, gap: Spacing[2] },
  nameText: { ...TextStyles.h3, color: Colors.textPrimary },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  badge: { backgroundColor: Colors.accentSurface, paddingHorizontal: Spacing[2], paddingVertical: 2, borderRadius: Radius.sm },
  badgeText: { fontSize: 10, fontWeight: '700', color: Colors.accent, letterSpacing: 1 },
  publicText: { ...TextStyles.caption, color: Colors.success },
  privateText: { ...TextStyles.caption, color: Colors.textTertiary },
  arrow: { ...TextStyles.h2, color: Colors.textTertiary, paddingLeft: Spacing[2] },
  emptyText: { ...TextStyles.body, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing[10] },
});
