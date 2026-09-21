import { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, RefreshControl
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../src/constants/theme';
import { useAuth } from '../../../src/hooks/useAuth';
import { useCommandCentre } from '../../../src/hooks/useCommandCentre';
import type { ProjectHealthScore } from '../../../src/types/approvalTypes';

// ── Health Score Ring ──────────────────────────────────────────
function HealthRing({ score, size = 80 }: { score: number; size?: number }) {
  const color = score >= 80 ? Colors.success : score >= 60 ? Colors.warning : Colors.error;
  return (
    <View style={[healthStyles.ring, { width: size, height: size, borderRadius: size / 2, borderColor: color }]}>
      <Text style={[healthStyles.ringScore, { color }]}>{score}</Text>
      <Text style={healthStyles.ringLabel}>/ 100</Text>
    </View>
  );
}

const healthStyles = StyleSheet.create({
  ring: {
    borderWidth: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ringScore: { fontSize: 22, fontWeight: '800' },
  ringLabel: { fontSize: 10, color: Colors.textTertiary },
});

// ── Project Health Card ────────────────────────────────────────
function ProjectHealthCard({ project, onPress }: { project: ProjectHealthScore; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.healthCard} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.healthCardLeft}>
        <HealthRing score={project.score} size={64} />
      </View>
      <View style={styles.healthCardRight}>
        <Text style={styles.healthProjectName} numberOfLines={1}>{project.projectName}</Text>
        <View style={styles.healthBreakdown}>
          <Text style={styles.healthStat}>🚨 {project.breakdown.openSnags} snags</Text>
          <Text style={styles.healthStat}>⏰ {project.breakdown.overdueTasks} overdue</Text>
          <Text style={styles.healthStat}>📋 {project.breakdown.pendingApprovals} pending</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ── Summary Metric Card ────────────────────────────────────────
function MetricCard({ emoji, label, value, accent }: {
  emoji: string; label: string; value: number | string; accent: string;
}) {
  return (
    <View style={[styles.metricCard, { borderColor: accent }]}>
      <Text style={styles.metricEmoji}>{emoji}</Text>
      <Text style={[styles.metricValue, { color: accent }]}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

// ── Main Screen ────────────────────────────────────────────────
export default function DirectorHomeScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const { commandCentreData, isLoading, fetchCommandCentreData } = useCommandCentre();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchCommandCentreData();
    }, [fetchCommandCentreData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchCommandCentreData();
    setRefreshing(false);
  };

  const overallHealth = commandCentreData?.healthScores.length
    ? Math.round(
        commandCentreData.healthScores.reduce((sum, p) => sum + p.score, 0) /
        commandCentreData.healthScores.length
      )
    : 0;

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />
        }
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <View>
            <Text style={[TextStyles.h1, styles.title]}>Command Centre</Text>
            <Text style={[TextStyles.body, styles.subtitle]}>
              Good morning, {user?.first_name || 'Justin'} 👋
            </Text>
          </View>
          <TouchableOpacity style={styles.signOutBtn} onPress={signOut}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>

        {/* ── Morning Digest ── */}
        <View style={styles.digestCard}>
          <Text style={styles.sectionLabel}>MORNING DIGEST</Text>
          {isLoading && !refreshing ? (
            <ActivityIndicator color={Colors.accent} style={{ marginTop: Spacing[4] }} />
          ) : (
            <>
              {/* Overall Health */}
              <View style={styles.overallHealth}>
                <HealthRing score={overallHealth} size={96} />
                <View style={styles.overallHealthText}>
                  <Text style={styles.overallHealthTitle}>Business Health Score</Text>
                  <Text style={styles.overallHealthSubtitle}>
                    Based on {commandCentreData?.healthScores.length || 0} active projects
                  </Text>
                </View>
              </View>

              {/* Metric Row */}
              <View style={styles.metricsRow}>
                <MetricCard
                  emoji="📋"
                  label="Pending"
                  value={commandCentreData?.pendingApprovalsCount || 0}
                  accent={Colors.warning}
                />
                <MetricCard
                  emoji="🚚"
                  label="Deliveries"
                  value={commandCentreData?.activeDeliveries || 0}
                  accent={Colors.accent}
                />
                <MetricCard
                  emoji="🏭"
                  label="In Production"
                  value={commandCentreData?.factoryStages || 0}
                  accent={Colors.info}
                />
              </View>
            </>
          )}
        </View>

        {/* ── Approvals CTA ── */}
        {(commandCentreData?.pendingApprovalsCount ?? 0) > 0 && (
          <TouchableOpacity
            style={styles.approvalsCta}
            onPress={() => router.push('/(app)/(director)/approvals' as any)}
          >
            <Text style={styles.approvalsCtaText}>
              ⚡ {commandCentreData?.pendingApprovalsCount} items need your approval
            </Text>
            <Text style={styles.approvalsCtaArrow}>›</Text>
          </TouchableOpacity>
        )}

        {/* ── Project Health Breakdown ── */}
        {(commandCentreData?.healthScores.length ?? 0) > 0 && (
          <>
            <Text style={styles.sectionLabel}>LIVE PROJECT STATUS</Text>
            <View style={styles.healthList}>
              {commandCentreData?.healthScores.map((project) => (
                <ProjectHealthCard
                  key={project.projectId}
                  project={project}
                  onPress={() =>
                    router.push(`/(app)/(director)/projects/${project.projectId}` as any)
                  }
                />
              ))}
            </View>
          </>
        )}

        {/* ── Quick Nav ── */}
        <Text style={[styles.sectionLabel, { marginTop: Spacing[6] }]}>QUICK ACCESS</Text>
        <View style={styles.quickNav}>
          {[
            { label: 'Projects', emoji: '🏗️', route: '/(app)/(director)/projects' },
            { label: 'Drawings', emoji: '📐', route: '/(app)/(director)/drawings' },
            { label: 'Factory', emoji: '🏭', route: '/(app)/(director)/factory' },
            { label: 'Approvals', emoji: '✅', route: '/(app)/(director)/approvals' },
            { label: 'Templates', emoji: '📋', route: '/(app)/(director)/templates' },
          ].map((item) => (
            <TouchableOpacity
              key={item.label}
              style={styles.quickNavItem}
              onPress={() => router.push(item.route as any)}
            >
              <Text style={styles.quickNavEmoji}>{item.emoji}</Text>
              <Text style={styles.quickNavLabel}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: {
    paddingBottom: Spacing[10],
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[4],
    paddingBottom: Spacing[4],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  title: { color: Colors.accent, marginBottom: 2 },
  subtitle: { color: Colors.textSecondary },
  signOutBtn: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderRadius: Radius.sm,
  },
  signOutText: { ...TextStyles.caption, color: Colors.error, fontWeight: '600' },

  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textTertiary,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    paddingHorizontal: Spacing.screenPaddingH,
    marginBottom: Spacing[3],
    marginTop: Spacing[4],
  },

  digestCard: {
    backgroundColor: Colors.surface,
    margin: Spacing.screenPaddingH,
    marginBottom: 0,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing[4],
  },

  overallHealth: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[4],
    marginBottom: Spacing[4],
    paddingBottom: Spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  overallHealthText: { flex: 1 },
  overallHealthTitle: { ...TextStyles.h3, color: Colors.textPrimary, marginBottom: 4 },
  overallHealthSubtitle: { ...TextStyles.caption, color: Colors.textSecondary },

  metricsRow: {
    flexDirection: 'row',
    gap: Spacing[3],
  },
  metricCard: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing[3],
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricEmoji: { fontSize: 20 },
  metricValue: { fontSize: 22, fontWeight: '800' },
  metricLabel: { ...TextStyles.caption, color: Colors.textTertiary, textAlign: 'center' },

  approvalsCta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.warningSurface,
    borderWidth: 1,
    borderColor: Colors.warning,
    borderRadius: Radius.md,
    margin: Spacing.screenPaddingH,
    marginBottom: 0,
    padding: Spacing[4],
  },
  approvalsCtaText: { ...TextStyles.body, color: Colors.warning, fontWeight: '600' },
  approvalsCtaArrow: { ...TextStyles.h2, color: Colors.warning },

  healthList: {
    paddingHorizontal: Spacing.screenPaddingH,
    gap: Spacing[3],
  },
  healthCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing[4],
    gap: Spacing[4],
  },
  healthCardLeft: {},
  healthCardRight: { flex: 1 },
  healthProjectName: { ...TextStyles.h3, color: Colors.textPrimary, marginBottom: Spacing[2] },
  healthBreakdown: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2] },
  healthStat: { ...TextStyles.caption, color: Colors.textSecondary },

  quickNav: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[3],
    paddingHorizontal: Spacing.screenPaddingH,
  },
  quickNavItem: {
    width: '22%',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    paddingVertical: Spacing[3],
    gap: Spacing[1],
  },
  quickNavEmoji: { fontSize: 22 },
  quickNavLabel: { ...TextStyles.caption, color: Colors.textSecondary, textAlign: 'center' },
});
