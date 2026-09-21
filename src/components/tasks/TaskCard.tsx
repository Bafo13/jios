// ============================================================
// JIOS — TaskCard Component
// Rich card for task list views (supervisor & field staff)
// Shows: name, assignees, priority border, status badge,
//        lock icon, quality hold warning, timer if in-progress
// ============================================================

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Colors, Spacing, Radius, TextStyles } from '../../constants/theme';
import { TaskStatusBadge } from './TaskStatusBadge';
import { PriorityBorder } from './PriorityIndicator';
import type { Task } from '../../types/taskTypes';

interface TaskCardProps {
  task: Task;
  onPress: (task: Task) => void;
  showProject?: boolean;
}

export function TaskCard({ task, onPress, showProject = false }: TaskCardProps) {
  const [elapsed, setElapsed] = useState('');

  // Live timer if in progress
  useEffect(() => {
    if (task.status !== 'in_progress' || !task.started_at) return;

    const update = () => {
      const diffMs = Date.now() - new Date(task.started_at!).getTime();
      const totalMins = Math.floor(diffMs / 60000);
      const hrs = Math.floor(totalMins / 60);
      const mins = totalMins % 60;
      setElapsed(hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`);
    };

    update();
    const interval = setInterval(update, 30000);
    return () => clearInterval(interval);
  }, [task.status, task.started_at]);

  const isLocked = task.status === 'locked';
  const isQualityHold = task.status === 'quality_hold';
  const isRework = task.status === 'rework_required';

  return (
    <TouchableOpacity
      style={[
        styles.card,
        isLocked && styles.cardLocked,
        isQualityHold && styles.cardQualityHold,
        isRework && styles.cardRework,
      ]}
      onPress={() => onPress(task)}
      activeOpacity={0.75}
    >
      {/* Priority left-border */}
      <PriorityBorder priority={task.priority} />

      <View style={styles.content}>
        {/* Top row: task name + status badge */}
        <View style={styles.topRow}>
          <View style={styles.nameFlex}>
            {isLocked && <Text style={styles.lockIcon}>🔒 </Text>}
            <Text style={styles.taskName} numberOfLines={2}>
              {task.name}
            </Text>
          </View>
          <TaskStatusBadge status={task.status} size="sm" />
        </View>

        {/* Quality hold warning */}
        {isQualityHold && (
          <View style={styles.warningBanner}>
            <Text style={styles.warningText}>⚠️ Quality Hold — awaiting instruction</Text>
          </View>
        )}

        {/* Rework banner */}
        {isRework && (
          <View style={styles.reworkBanner}>
            <Text style={styles.reworkText}>🔄 Rework required · Check supervisor note</Text>
          </View>
        )}

        {/* Project name if shown */}
        {showProject && task.project && (
          <Text style={styles.projectLabel} numberOfLines={1}>
            📍 {task.project.name}
          </Text>
        )}

        {/* Bottom row: assignees + elapsed/estimated */}
        <View style={styles.bottomRow}>
          {/* Assignee avatars */}
          <View style={styles.avatarRow}>
            {(task.assignees ?? []).slice(0, 3).map((a, i) => (
              <View
                key={a.id}
                style={[styles.avatarWrap, { marginLeft: i > 0 ? -8 : 0 }]}
              >
                {a.profile_photo_url ? (
                  <Image source={{ uri: a.profile_photo_url }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarFallback]}>
                    <Text style={styles.avatarInitial}>
                      {a.first_name[0]}{a.last_name[0]}
                    </Text>
                  </View>
                )}
              </View>
            ))}
            {task.assigned_to.length > 3 && (
              <View style={[styles.avatarWrap, { marginLeft: -8 }]}>
                <View style={[styles.avatar, styles.avatarFallback]}>
                  <Text style={styles.avatarInitial}>+{task.assigned_to.length - 3}</Text>
                </View>
              </View>
            )}
          </View>

          {/* Timer or estimated hours */}
          <View style={styles.timerRow}>
            {task.status === 'in_progress' && elapsed ? (
              <>
                <View style={styles.timerDot} />
                <Text style={styles.timerText}>{elapsed}</Text>
              </>
            ) : task.estimated_hours ? (
              <Text style={styles.estText}>~{task.estimated_hours}h</Text>
            ) : null}

            {/* Due date */}
            {task.due_date && (
              <Text style={styles.dueText}>
                {' · '}Due {new Date(task.due_date).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' })}
              </Text>
            )}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: Spacing[3],
    overflow: 'hidden',
  },
  cardLocked: {
    opacity: 0.6,
  },
  cardQualityHold: {
    borderColor: Colors.warning,
  },
  cardRework: {
    borderColor: Colors.error,
  },
  content: {
    flex: 1,
    padding: Spacing[3],
    gap: Spacing[2],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing[2],
  },
  nameFlex: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  lockIcon: {
    fontSize: 12,
  },
  taskName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
    lineHeight: 20,
  },
  warningBanner: {
    backgroundColor: Colors.warningSurface,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing[2],
    paddingVertical: Spacing[1],
  },
  warningText: {
    fontSize: 12,
    color: Colors.warning,
    fontWeight: '500',
  },
  reworkBanner: {
    backgroundColor: Colors.errorSurface,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing[2],
    paddingVertical: Spacing[1],
  },
  reworkText: {
    fontSize: 12,
    color: Colors.error,
    fontWeight: '500',
  },
  projectLabel: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing[1],
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrap: {
    borderWidth: 1.5,
    borderColor: Colors.surface,
    borderRadius: Radius.full,
  },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: Radius.full,
  },
  avatarFallback: {
    backgroundColor: Colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timerDot: {
    width: 6,
    height: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.info,
    marginRight: Spacing[1],
  },
  timerText: {
    fontSize: 12,
    color: Colors.info,
    fontWeight: '600',
  },
  estText: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  dueText: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
});
