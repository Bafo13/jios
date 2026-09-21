import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Switch, Alert, ActivityIndicator
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useTeam } from '../../../../src/hooks/useTeam';
import { ALL_PERMISSIONS } from '../../../../src/types/teamTypes';
import type { TeamMember } from '../../../../src/types/teamTypes';
import type { UserRole } from '../../../../src/constants/theme';
import { UserRoles } from '../../../../src/constants/theme';

const ROLES: { value: UserRole; label: string }[] = [
  { value: UserRoles.DIRECTOR, label: 'Director' },
  { value: UserRoles.SUPERVISOR, label: 'Supervisor' },
  { value: UserRoles.FIELD_STAFF, label: 'Field Staff' },
  { value: UserRoles.FACTORY, label: 'Factory' },
  { value: UserRoles.DRIVER, label: 'Driver' },
];

export default function TeamMemberProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { fetchMember, updateMemberRole, updateMemberPermissions, toggleMemberActive, isLoading } = useTeam();

  const [member, setMember] = useState<TeamMember | null>(null);
  const [fetching, setFetching] = useState(true);
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const data = await fetchMember(id);
      if (data) {
        setMember(data);
        setSelectedRole(data.role);
        setSelectedPerms(data.permissions || []);
      }
      setFetching(false);
    })();
  }, [id]);

  const togglePerm = (code: string) => {
    setSelectedPerms(prev =>
      prev.includes(code) ? prev.filter(p => p !== code) : [...prev, code]
    );
  };

  const handleSave = async () => {
    if (!member || !selectedRole) return;
    setIsSaving(true);
    try {
      await Promise.all([
        selectedRole !== member.role ? updateMemberRole(id, selectedRole) : Promise.resolve(true),
        updateMemberPermissions(id, selectedPerms)
      ]);
      Alert.alert('Saved', 'Team member permissions have been updated.', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (err) {
      Alert.alert('Error', 'Failed to save changes.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!member) return;
    const newStatus = !member.is_active;
    Alert.alert(
      newStatus ? 'Activate User' : 'Deactivate User',
      `Are you sure you want to ${newStatus ? 'activate' : 'deactivate'} ${member.first_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: newStatus ? 'default' : 'destructive',
          onPress: async () => {
            await toggleMemberActive(id, newStatus);
            setMember(prev => prev ? { ...prev, is_active: newStatus } : prev);
          }
        }
      ]
    );
  };

  if (fetching) {
    return <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}><ActivityIndicator color={Colors.accent} size="large" /></View>;
  }
  if (!member) {
    return <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}><Text style={{ color: Colors.textTertiary }}>Member not found.</Text></View>;
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Profile */}
        <View style={styles.profileHeader}>
          <View style={styles.bigAvatar}>
            <Text style={styles.bigAvatarText}>{member.first_name?.[0]}{member.last_name?.[0]}</Text>
          </View>
          <Text style={styles.memberName}>{member.first_name} {member.last_name}</Text>
          <Text style={styles.memberEmail}>{member.email || 'No email'}</Text>
          <TouchableOpacity
            style={[styles.activeToggleBtn, !member.is_active && styles.inactiveBtn]}
            onPress={handleToggleActive}
          >
            <Text style={[styles.activeToggleBtnText, !member.is_active && styles.inactiveBtnText]}>
              {member.is_active ? '✓ Active' : '✗ Inactive — Tap to Activate'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Role */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ROLE</Text>
          <View style={styles.roleGrid}>
            {ROLES.map(r => (
              <TouchableOpacity
                key={r.value}
                style={[styles.roleItem, selectedRole === r.value && styles.roleItemActive]}
                onPress={() => setSelectedRole(r.value)}
              >
                <Text style={[styles.roleItemText, selectedRole === r.value && styles.roleItemTextActive]}>
                  {r.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Permissions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>PERMISSIONS</Text>
          <Text style={styles.sectionSubtitle}>{selectedPerms.length} of {ALL_PERMISSIONS.length} granted</Text>
          {ALL_PERMISSIONS.map(perm => (
            <View key={perm.code} style={styles.permRow}>
              <View style={styles.permInfo}>
                <Text style={styles.permLabel}>{perm.code} — {perm.label}</Text>
                <Text style={styles.permDesc}>{perm.description}</Text>
              </View>
              <Switch
                value={selectedPerms.includes(perm.code)}
                onValueChange={() => togglePerm(perm.code)}
                trackColor={{ false: Colors.surfaceBorder, true: Colors.accent }}
                thumbColor={Colors.textInverse}
              />
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={isSaving}>
          {isSaving ? <ActivityIndicator color={Colors.textInverse} /> : (
            <Text style={styles.saveBtnText}>Save Changes</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 40 },

  profileHeader: { alignItems: 'center', padding: Spacing[6], backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder, gap: Spacing[2] },
  bigAvatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.accentSurface, justifyContent: 'center', alignItems: 'center' },
  bigAvatarText: { fontSize: 28, fontWeight: '800', color: Colors.accent },
  memberName: { ...TextStyles.h2, color: Colors.textPrimary },
  memberEmail: { ...TextStyles.caption, color: Colors.textSecondary },
  activeToggleBtn: { marginTop: Spacing[2], paddingHorizontal: Spacing[4], paddingVertical: Spacing[2], borderRadius: Radius.sm, backgroundColor: Colors.successSurface },
  activeToggleBtnText: { ...TextStyles.caption, color: Colors.success, fontWeight: '700' },
  inactiveBtn: { backgroundColor: Colors.surfaceElevated },
  inactiveBtnText: { color: Colors.textTertiary },

  section: { padding: Spacing.screenPaddingH, paddingTop: Spacing[5] },
  sectionTitle: { fontSize: 10, fontWeight: '700', color: Colors.textTertiary, letterSpacing: 1.5, marginBottom: Spacing[1] },
  sectionSubtitle: { ...TextStyles.caption, color: Colors.textSecondary, marginBottom: Spacing[3] },

  roleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2] },
  roleItem: { paddingHorizontal: Spacing[3], paddingVertical: Spacing[2], borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.surfaceBorder, backgroundColor: Colors.surface },
  roleItemActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  roleItemText: { ...TextStyles.body, color: Colors.textPrimary, fontWeight: '600' },
  roleItemTextActive: { color: Colors.textInverse },

  permRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing[3], borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder },
  permInfo: { flex: 1, marginRight: Spacing[4] },
  permLabel: { ...TextStyles.body, color: Colors.textPrimary, fontWeight: '600' },
  permDesc: { ...TextStyles.caption, color: Colors.textSecondary, marginTop: 2 },

  footer: { padding: Spacing.screenPaddingH, paddingBottom: Spacing.safeAreaBottom + Spacing[4], backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.surfaceBorder },
  saveBtn: { backgroundColor: Colors.accent, paddingVertical: Spacing[4], borderRadius: Radius.md, alignItems: 'center' },
  saveBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
});
