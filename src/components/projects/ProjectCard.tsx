// ============================================================
// JIOS — ProjectCard Component
// Rich card for project list views (Director & Supervisor)
// Shows: name, client, service type, supervisor, health score,
//        status badge, and start/end dates.
// ============================================================

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Colors, Spacing, Radius, TextStyles } from '../../constants/theme';
import { StatusBadge } from './StatusBadge';

// ── Types ─────────────────────────────────────────────────────

export interface Project {
  id: string;
  name: string;
  client_name: string;
  service_type: string;
  status: string;
  health_score: number | null;
  start_date: string | null;
  estimated_end_date: string | null;
  supervisor?: {
    first_name: string;
    last_name: string;
  } | { first_name: string; last_name: string }[] | null;
}

interface ProjectCardProps {
  project: Project;
  onPress?: (project: Project) => void;
}

// ── Helpers ───────────────────────────────────────────────────

function formatServiceType(raw: string): string {
  return raw
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });
}

function HealthBar({ score }: { score: number | null }) {
  if (score === null) return null;

  const pct = Math.max(0, Math.min(100, score));
  const colour =
    pct >= 80 ? Colors.success :
    pct >= 50 ? Colors.warning :
    Colors.error;

  return (
    <View style={healthStyles.container}>
      <View style={healthStyles.track}>
        <View
          style={[
            healthStyles.fill,
            { width: `${pct}%` as any, backgroundColor: colour },
          ]}
        />
      </View>
      <Text style={[healthStyles.label, { color: colour }]}>{pct}</Text>
    </View>
  );
}

const healthStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    marginTop: Spacing[2],
  },
  track: {
    flex: 1,
    height: 4,
    backgroundColor: Colors.surfaceBorder,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    width: 24,
    textAlign: 'right',
  },
});

// ── Main Component ─────────────────────────────────────────────

export function ProjectCard({ project, onPress }: ProjectCardProps) {
  const supervisorName = (() => {
    if (!project.supervisor) return 'Unassigned';
    const s = Array.isArray(project.supervisor) ? project.supervisor[0] : project.supervisor;
    return s ? `${s.first_name} ${s.last_name}` : 'Unassigned';
  })();

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress?.(project)}
      activeOpacity={0.75}
    >
      {/* Header row: service type + status */}
      <View style={styles.headerRow}>
        <Text style={styles.serviceType}>
          {formatServiceType(project.service_type)}
        </Text>
        <StatusBadge status={project.status} />
      </View>

      {/* Project name */}
      <Text style={styles.name} numberOfLines={1}>
        {project.name}
      </Text>

      {/* Client */}
      <Text style={styles.meta}>
        <Text style={styles.metaLabel}>Client  </Text>
        {project.client_name}
      </Text>

      {/* Supervisor */}
      <Text style={styles.meta}>
        <Text style={styles.metaLabel}>Supervisor  </Text>
        {supervisorName}
      </Text>

      {/* Date range */}
      <Text style={styles.meta}>
        <Text style={styles.metaLabel}>Schedule  </Text>
        {formatDate(project.start_date)} → {formatDate(project.estimated_end_date)}
      </Text>

      {/* Health score bar */}
      {project.health_score !== null && (
        <>
          <View style={styles.divider} />
          <Text style={styles.healthLabel}>Project Health</Text>
          <HealthBar score={project.health_score} />
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing.cardPadding,
    marginBottom: Spacing[3],
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing[1],
  },
  serviceType: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  name: {
    ...TextStyles.h3,
    color: Colors.textPrimary,
    marginBottom: Spacing[2],
  },
  meta: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  metaLabel: {
    color: Colors.textTertiary,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.surfaceBorder,
    marginTop: Spacing[3],
    marginBottom: Spacing[2],
  },
  healthLabel: {
    fontSize: 11,
    color: Colors.textTertiary,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
