// ============================================================
// JIOS — Field Staff Dashboard
// Checks daily startup on mount and redirects if incomplete.
// ============================================================

import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../src/constants/theme';
import { useAuth } from '../../../src/hooks/useAuth';
import { useAttendance } from '../../../src/hooks/useAttendance';
import { useProjects } from '../../../src/hooks/useProjects';

export default function FieldStaffHomeScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const { checkTodayStartup } = useAttendance();
  const { fetchProjects } = useProjects();
  const [checking, setChecking] = useState(true);
  const [startupDone, setStartupDone] = useState(false);

  useEffect(() => {
    checkStartupStatus();
  }, []);

  const checkStartupStatus = async () => {
    setChecking(true);
    try {
      // Get the user's assigned project(s) and check if startup is done for any
      const projects = await fetchProjects();
      if (!projects || projects.length === 0) {
        // No projects assigned — skip startup
        setStartupDone(true);
        return;
      }

      // Check the first active project
      const firstProject = projects[0];
      const log = await checkTodayStartup(firstProject.id);
      if (!log) {
        // Startup not done — redirect to startup wizard
        router.replace('/(app)/(field)/startup' as any);
        return;
      }
      setStartupDone(true);
    } catch {
      setStartupDone(true);
    } finally {
      setChecking(false);
    }
  };

  if (checking) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.accent} />
        <Text style={{ color: Colors.textSecondary, marginTop: Spacing[4] }}>
          Checking today's startup...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[TextStyles.h1, styles.title]}>Dashboard</Text>
        <Text style={[TextStyles.body, styles.subtitle]}>
          Welcome back, {user?.first_name || 'Thabo'} 👷
        </Text>
      </View>

      <TouchableOpacity
        style={styles.card}
        onPress={() => router.push('/(app)/(field)/tasks' as any)}
        activeOpacity={0.8}
      >
        <View style={styles.cardIconWrap}>
          <Text style={styles.cardIcon}>📋</Text>
        </View>
        <View style={styles.cardContent}>
          <Text style={styles.cardTitle}>My Tasks</Text>
          <Text style={styles.cardDesc}>View your assigned tasks and log completions</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.card, { marginTop: Spacing[2] }]}
        onPress={() => router.push('/(app)/(field)/startup' as any)}
        activeOpacity={0.8}
      >
        <View style={[styles.cardIconWrap, { backgroundColor: Colors.successSurface }]}>
          <Text style={styles.cardIcon}>✅</Text>
        </View>
        <View style={styles.cardContent}>
          <Text style={styles.cardTitle}>Daily Startup</Text>
          <Text style={styles.cardDesc}>Review today's safety checklist</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutButton} onPress={signOut}>
        <Text style={[TextStyles.label, { color: Colors.textInverse }]}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[4],
  },
  header: { marginBottom: Spacing[8] },
  title: { color: Colors.accent, marginBottom: Spacing[1] },
  subtitle: { color: Colors.textSecondary },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    gap: Spacing[4],
  },
  cardIconWrap: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.infoSurface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardIcon: { fontSize: 24 },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginBottom: 2 },
  cardDesc: { fontSize: 13, color: Colors.textTertiary, lineHeight: 18 },

  logoutButton: {
    marginTop: 'auto',
    marginBottom: Spacing[10],
    height: Spacing.buttonHeightSm,
    backgroundColor: Colors.accentDark,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
