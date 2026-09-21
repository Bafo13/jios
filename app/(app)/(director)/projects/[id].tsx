// ============================================================
// JIOS — J04: Director Project Detail
// View tasks and snags for a specific project.
// Read-only overview for the director.
// ============================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Spacing, Radius, TextStyles } from '../../../../src/constants/theme';
import { useTasks } from '../../../../src/hooks/useTasks';
import { useSnags } from '../../../../src/hooks/useSnags';
import { TaskCard } from '../../../../src/components/tasks/TaskCard';

export default function DirectorProjectDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  
  const { tasks, isLoading: tasksLoading } = useTasks(id);
  const { snags, isLoading: snagsLoading } = useSnags(id);

  const [activeTab, setActiveTab] = useState<'tasks' | 'snags'>('tasks');

  const isLoading = tasksLoading || snagsLoading;

  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={Colors.accent} />
        </View>
      );
    }

    if (activeTab === 'tasks') {
      if (tasks.length === 0) {
        return (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No tasks for this project yet.</Text>
          </View>
        );
      }
      return tasks.map(task => (
        <View key={task.id} style={styles.cardWrap}>
          <TaskCard task={task} onPress={() => {}} showProject={false} />
        </View>
      ));
    } else {
      if (snags.length === 0) {
        return (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No snags logged for this project.</Text>
          </View>
        );
      }
      return snags.map(snag => (
        <View key={snag.id} style={styles.snagCard}>
          <Text style={styles.snagStatus}>{snag.status.replace('_', ' ').toUpperCase()}</Text>
          <Text style={styles.snagDesc} numberOfLines={2}>
            {snag.description || 'Voice note only'}
          </Text>
        </View>
      ));
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Project Overview</Text>
        <View style={{ width: 60 }} />
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'tasks' && styles.tabActive]}
          onPress={() => setActiveTab('tasks')}
        >
          <Text style={[styles.tabText, activeTab === 'tasks' && styles.tabTextActive]}>
            Tasks ({tasks.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'snags' && styles.tabActive]}
          onPress={() => setActiveTab('snags')}
        >
          <Text style={[styles.tabText, activeTab === 'snags' && styles.tabTextActive]}>
            Snags ({snags.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {renderContent()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: Spacing.safeAreaTop,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingVertical: Spacing[3],
  },
  backBtn: { padding: Spacing[1] },
  backText: { fontSize: 15, color: Colors.accent },
  title: { ...TextStyles.h2, color: Colors.textPrimary },

  tabs: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.screenPaddingH,
    marginBottom: Spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing[3],
    alignItems: 'center',
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: Colors.accent,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.accent,
  },

  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing[4],
    paddingBottom: Spacing[10],
  },
  loadingState: {
    padding: Spacing[10],
    alignItems: 'center',
  },
  emptyState: {
    padding: Spacing[10],
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textTertiary,
  },
  cardWrap: {
    marginBottom: Spacing[3],
  },
  snagCard: {
    backgroundColor: Colors.surface,
    padding: Spacing[4],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: Spacing[3],
  },
  snagStatus: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textTertiary,
    marginBottom: Spacing[1],
  },
  snagDesc: {
    fontSize: 14,
    color: Colors.textPrimary,
  },
});
