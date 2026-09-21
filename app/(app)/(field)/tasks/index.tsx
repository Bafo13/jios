// ============================================================
// JIOS — SP08: Field Staff "Today's Tasks" Screen
// Filtered specifically for the logged-in field staff member.
// Tabs for To Do (not started + in progress + rework) vs Done
// ============================================================

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, Radius, TextStyles } from '../../../../src/constants/theme';
import { useAuth } from '../../../../src/hooks/useAuth';
import { useTasks } from '../../../../src/hooks/useTasks';
import { TaskCard } from '../../../../src/components/tasks/TaskCard';
import type { Task } from '../../../../src/types/taskTypes';

export default function FieldTasksScreen() {
  const router = useRouter();
  const { user } = useAuth();
  
  // Fetch tasks. We don't filter by status here so we can split them into tabs client-side.
  const { tasks, isLoading, isRefreshing, refetch } = useTasks(null);

  const [activeTab, setActiveTab] = useState<'todo' | 'done'>('todo');

  // Filter tasks to only those assigned to the current user
  // (Though RLS and the hook should already handle this if properly configured,
  // we do it here defensively).
  const myTasks = tasks.filter((t) => t.assigned_to.includes(user?.id ?? ''));

  const todoTasks = myTasks.filter((t) => 
    t.status === 'not_started' || 
    t.status === 'in_progress' || 
    t.status === 'rework_required'
  );
  const doneTasks = myTasks.filter((t) => 
    t.status === 'awaiting_review' || 
    t.status === 'complete'
  );

  const currentList = activeTab === 'todo' ? todoTasks : doneTasks;

  const handleTaskPress = useCallback((task: Task) => {
    router.push({
      pathname: '/(app)/(field)/tasks/[id]',
      params: { id: task.id },
    });
  }, [router]);

  const renderItem = ({ item }: { item: Task }) => (
    <TaskCard task={item} onPress={handleTaskPress} showProject />
  );

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>🎉</Text>
      <Text style={styles.emptyTitle}>
        {activeTab === 'todo' ? "You're all caught up!" : "No completed tasks yet."}
      </Text>
      <Text style={styles.emptyBody}>
        {activeTab === 'todo' 
          ? "Check back later when your supervisor assigns new tasks."
          : "Tasks you complete will appear here."}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>My Tasks</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* ── Tabs ── */}
      <View style={styles.tabsWrap}>
        <View style={styles.tabs}>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'todo' && styles.tabActive]}
            onPress={() => setActiveTab('todo')}
          >
            <Text style={[styles.tabText, activeTab === 'todo' && styles.tabTextActive]}>
              To Do ({todoTasks.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'done' && styles.tabActive]}
            onPress={() => setActiveTab('done')}
          >
            <Text style={[styles.tabText, activeTab === 'done' && styles.tabTextActive]}>
              Done ({doneTasks.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Task List ── */}
      {isLoading ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={Colors.accent} />
        </View>
      ) : (
        <FlatList
          data={currentList}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl 
              refreshing={isRefreshing} 
              onRefresh={() => refetch(true)} 
              tintColor={Colors.accent} 
            />
          }
        />
      )}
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

  tabsWrap: {
    paddingHorizontal: Spacing.screenPaddingH,
    marginBottom: Spacing[4],
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.lg,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing[2],
    alignItems: 'center',
    borderRadius: Radius.md,
  },
  tabActive: {
    backgroundColor: Colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.textPrimary,
  },

  list: {
    paddingHorizontal: Spacing.screenPaddingH,
    paddingBottom: Spacing[10],
  },
  loadingState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: Spacing[12],
    paddingHorizontal: Spacing[8],
  },
  emptyIcon: { fontSize: 48, marginBottom: Spacing[4] },
  emptyTitle: { ...TextStyles.h3, color: Colors.textPrimary, marginBottom: Spacing[2] },
  emptyBody: { ...TextStyles.body, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },
});
