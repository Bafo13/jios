// ============================================================
// JIOS — useTasks Hook
// Data fetching, mutations, and real-time subscriptions for tasks
// ============================================================

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type {
  Task,
  TaskCompletion,
  TaskReworkEvent,
  TaskStatus,
  ChecklistItem,
} from '../types/taskTypes';

// ── Filter Types ──────────────────────────────────────────────

interface TaskFilters {
  date?: string;        // YYYY-MM-DD
  assignee?: string;    // user UUID
  status?: TaskStatus;
  projectId?: string;   // override if querying across projects
}

// ── useTasks — list tasks for a project ───────────────────────

export function useTasks(projectId: string | null, filters?: TaskFilters) {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchTasks = useCallback(async (showRefresh = false) => {
    if (!projectId && !filters?.projectId) return;

    showRefresh ? setIsRefreshing(true) : setIsLoading(true);

    try {
      let query = supabase
        .from('tasks')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (projectId) {
        query = query.eq('project_id', projectId);
      }

      if (filters?.status) {
        query = query.eq('status', filters.status);
      }

      if (filters?.assignee) {
        query = query.contains('assigned_to', [filters.assignee]);
      }

      if (filters?.date) {
        query = query.eq('due_date', filters.date);
      }

      const { data, error } = await query;

      if (error) throw error;
      setTasks((data as Task[]) ?? []);
    } catch (err) {
      console.error('[useTasks] fetch error:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [projectId, filters?.status, filters?.assignee, filters?.date]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Real-time subscription for task changes
  useEffect(() => {
    if (!projectId) return;

    const channel = supabase
      .channel(`tasks:${projectId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
          filter: `project_id=eq.${projectId}`,
        },
        () => {
          // Refetch on any change
          fetchTasks();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [projectId, fetchTasks]);

  return { tasks, isLoading, isRefreshing, refetch: fetchTasks };
}

// ── useMyTasks — tasks assigned to current user ───────────────

export function useMyTasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchMyTasks = useCallback(async (showRefresh = false) => {
    if (!user?.id) return;

    showRefresh ? setIsRefreshing(true) : setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from('tasks')
        .select(`
          *,
          project:project_id (
            name,
            service_type
          )
        `)
        .contains('assigned_to', [user.id])
        .is('deleted_at', null)
        .not('status', 'eq', 'complete')
        .order('priority', { ascending: true })
        .order('due_date', { ascending: true });

      if (error) throw error;
      setTasks((data as Task[]) ?? []);
    } catch (err) {
      console.error('[useMyTasks] fetch error:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchMyTasks();
  }, [fetchMyTasks]);

  return { tasks, isLoading, isRefreshing, refetch: fetchMyTasks };
}

// ── useTask — single task with completions & rework ───────────

export function useTask(taskId: string | null) {
  const [task, setTask] = useState<Task | null>(null);
  const [completions, setCompletions] = useState<TaskCompletion[]>([]);
  const [reworkEvents, setReworkEvents] = useState<TaskReworkEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchTask = useCallback(async () => {
    if (!taskId) return;
    setIsLoading(true);

    try {
      // Fetch task
      const { data: taskData, error: taskError } = await supabase
        .from('tasks')
        .select('*')
        .eq('id', taskId)
        .single();

      if (taskError) throw taskError;
      setTask(taskData as Task);

      // Fetch completions
      const { data: completionData } = await supabase
        .from('task_completions')
        .select(`
          *,
          user:user_id (
            first_name,
            last_name,
            profile_photo_url
          )
        `)
        .eq('task_id', taskId)
        .order('submitted_at', { ascending: false });

      setCompletions((completionData as TaskCompletion[]) ?? []);

      // Fetch rework events
      const { data: reworkData } = await supabase
        .from('task_rework_events')
        .select(`
          *,
          reviewer:returned_by (
            first_name,
            last_name
          )
        `)
        .eq('task_id', taskId)
        .order('returned_at', { ascending: false });

      setReworkEvents((reworkData as TaskReworkEvent[]) ?? []);
    } catch (err) {
      console.error('[useTask] fetch error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    fetchTask();
  }, [fetchTask]);

  return { task, completions, reworkEvents, isLoading, refetch: fetchTask };
}

// ── useTaskMutations ──────────────────────────────────────────

export function useTaskMutations() {
  const { user } = useAuth();

  const createTask = useCallback(async (taskData: {
    project_id: string;
    name: string;
    instructions?: string | null;
    instructions_voice_url?: string | null;
    assigned_to: string[];
    priority: string;
    estimated_hours?: number | null;
    delivery_dependency_id?: string | null;
    linked_package_id?: string | null;
    acknowledgement_required?: boolean;
    ppe_required?: string[];
    tools_required?: string[];
    checklist_items?: ChecklistItem[];
    reference_photo_url?: string | null;
    due_date?: string | null;
  }) => {
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('tasks')
      .insert({
        ...taskData,
        org_id: user.org_id,
        created_by: user.id,
        status: taskData.delivery_dependency_id ? 'locked' : 'not_started',
      })
      .select()
      .single();

    if (error) throw error;
    return data as Task;
  }, [user]);

  const batchCreateTasks = useCallback(async (
    projectId: string,
    tasks: Array<{
      name: string;
      instructions?: string | null;
      assigned_to: string[];
      priority: string;
      estimated_hours?: number | null;
      ppe_required?: string[];
      tools_required?: string[];
      checklist_items?: ChecklistItem[];
    }>
  ) => {
    if (!user) throw new Error('Not authenticated');

    const rows = tasks.map((t) => ({
      ...t,
      project_id: projectId,
      org_id: user.org_id,
      created_by: user.id,
      status: 'not_started' as const,
    }));

    const { data, error } = await supabase
      .from('tasks')
      .insert(rows)
      .select();

    if (error) throw error;
    return data as Task[];
  }, [user]);

  const startTask = useCallback(async (taskId: string) => {
    const { error } = await supabase
      .from('tasks')
      .update({
        status: 'in_progress',
        started_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', taskId);

    if (error) throw error;
  }, []);

  const completeTask = useCallback(async (
    taskId: string,
    completion: {
      photo_urls: string[];
      voice_note_url?: string | null;
      checklist_items: ChecklistItem[];
    }
  ) => {
    if (!user) throw new Error('Not authenticated');

    // Insert completion record
    const { error: completionError } = await supabase
      .from('task_completions')
      .insert({
        task_id: taskId,
        org_id: user.org_id,
        user_id: user.id,
        photo_urls: completion.photo_urls,
        voice_note_url: completion.voice_note_url ?? null,
        checklist_items: completion.checklist_items,
      });

    if (completionError) throw completionError;

    // Update task status
    const { error: updateError } = await supabase
      .from('tasks')
      .update({
        status: 'awaiting_review',
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', taskId);

    if (updateError) throw updateError;
  }, [user]);

  const reviewTask = useCallback(async (
    taskId: string,
    action: 'pass' | 'rework',
    reason?: { voice_url?: string; text?: string }
  ) => {
    if (!user) throw new Error('Not authenticated');

    if (action === 'pass') {
      const { error } = await supabase
        .from('tasks')
        .update({
          status: 'complete',
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', taskId);

      if (error) throw error;
    } else {
      // Insert rework event (immutable)
      const { error: reworkError } = await supabase
        .from('task_rework_events')
        .insert({
          task_id: taskId,
          org_id: user.org_id,
          returned_by: user.id,
          reason_voice_url: reason?.voice_url ?? null,
          reason_text: reason?.text ?? null,
        });

      if (reworkError) throw reworkError;

      // Update task status and increment rework count
      const { error: updateError } = await supabase
        .rpc('increment_rework_count', { task_id_param: taskId });

      // Fallback if RPC doesn't exist yet
      if (updateError) {
        await supabase
          .from('tasks')
          .update({
            status: 'rework_required',
            updated_at: new Date().toISOString(),
          })
          .eq('id', taskId);
      }
    }
  }, [user]);

  const acknowledgeTask = useCallback(async (taskId: string) => {
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('task_acknowledgements')
      .insert({
        task_id: taskId,
        user_id: user.id,
        org_id: user.org_id,
        device_id: user.device_id ?? null,
      });

    if (error) throw error;
  }, [user]);

  return {
    createTask,
    batchCreateTasks,
    startTask,
    completeTask,
    reviewTask,
    acknowledgeTask,
  };
}
