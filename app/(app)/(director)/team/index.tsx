import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useTeam } from '../../../../src/hooks/useTeam';
import type { TeamMember } from '../../../../src/types/teamTypes';
import { UserRoles } from '../../../../src/constants/theme';

const ROLE_COLORS: Record<string, string> = {
  director: Colors.accent,
  supervisor: Colors.info,
  field_staff: Colors.success,
  factory: Colors.warning,
  driver: '#E67E22',
};

export default function TeamListScreen() {
  const router = useRouter();
  const { fetchTeamMembers, isLoading } = useTeam();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    const data = await fetchTeamMembers();
    setMembers(data);
  };

  useFocusEffect(useCallback(() => { load(); }, []));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const renderMember = ({ item }: { item: TeamMember }) => (
    <TouchableOpacity
      style={styles.memberCard}
      onPress={() => router.push(`/(app)/(director)/team/${item.id}` as any)}
      activeOpacity={0.8}
    >
      <View style={[styles.avatar, { backgroundColor: (ROLE_COLORS[item.role] || Colors.accent) + '20' }]}>
        <Text style={[styles.avatarText, { color: ROLE_COLORS[item.role] || Colors.accent }]}>
          {item.first_name?.[0]}{item.last_name?.[0]}
        </Text>
      </View>
      <View style={styles.memberInfo}>
        <Text style={styles.memberName}>{item.first_name} {item.last_name}</Text>
        <View style={styles.roleRow}>
          <View style={[styles.roleBadge, { backgroundColor: (ROLE_COLORS[item.role] || Colors.accent) + '20' }]}>
            <Text style={[styles.roleText, { color: ROLE_COLORS[item.role] || Colors.accent }]}>
              {item.role?.replace('_', ' ').toUpperCase()}
            </Text>
          </View>
          {!item.is_active && <Text style={styles.inactiveText}>INACTIVE</Text>}
        </View>
        <Text style={styles.permCount}>{item.permissions?.length || 0} permissions</Text>
      </View>
      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Team</Text>
        <Text style={styles.subtitle}>{members.length} members</Text>
      </View>

      {isLoading && !refreshing && members.length === 0 ? (
        <ActivityIndicator style={{ marginTop: Spacing[10] }} color={Colors.accent} size="large" />
      ) : (
        <FlatList
          data={members}
          keyExtractor={item => item.id}
          renderItem={renderMember}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
          ListEmptyComponent={<Text style={styles.emptyText}>No team members found.</Text>}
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
  subtitle: { ...TextStyles.caption, color: Colors.textSecondary, marginTop: 2 },
  list: { paddingVertical: Spacing[2], paddingBottom: 100 },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing[4],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
    gap: Spacing[4],
  },
  avatar: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 16, fontWeight: '700' },
  memberInfo: { flex: 1, gap: Spacing[1] },
  memberName: { ...TextStyles.body, color: Colors.textPrimary, fontWeight: '600' },
  roleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  roleBadge: { paddingHorizontal: Spacing[2], paddingVertical: 2, borderRadius: Radius.sm },
  roleText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  inactiveText: { fontSize: 10, fontWeight: '700', color: Colors.textTertiary },
  permCount: { ...TextStyles.caption, color: Colors.textTertiary },
  arrow: { ...TextStyles.h2, color: Colors.textTertiary },
  emptyText: { ...TextStyles.body, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing[10] },
});
