// ============================================================
// JIOS — useSnags Hook
// Data fetching and mutations for snag list management
// ============================================================

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { SnagItem, SnagStatus, SnagSeverity } from '../types/taskTypes';

// ── useSnags — list snag items for a project ──────────────────

export function useSnags(projectId: string | null) {
  const [snags, setSnags] = useState<SnagItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchSnags = useCallback(async (showRefresh = false) => {
    if (!projectId) return;

    showRefresh ? setIsRefreshing(true) : setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from('snag_items')
        .select(`
          *,
          assignee:assigned_to (
            first_name,
            last_name,
            profile_photo_url
          ),
          project:project_id (
            name
          )
        `)
        .eq('project_id', projectId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSnags((data as SnagItem[]) ?? []);
    } catch (err) {
      console.error('[useSnags] fetch error:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchSnags();
  }, [fetchSnags]);

  return { snags, isLoading, isRefreshing, refetch: fetchSnags };
}

// ── useMySnags — snags assigned to current user ───────────────

export function useMySnags() {
  const { user } = useAuth();
  const [snags, setSnags] = useState<SnagItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchMySnags = useCallback(async () => {
    if (!user?.id) return;
    setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from('snag_items')
        .select(`
          *,
          project:project_id (name)
        `)
        .eq('assigned_to', user.id)
        .is('deleted_at', null)
        .in('status', ['open', 'in_progress'])
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSnags((data as SnagItem[]) ?? []);
    } catch (err) {
      console.error('[useMySnags] fetch error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchMySnags();
  }, [fetchMySnags]);

  return { snags, isLoading, refetch: fetchMySnags };
}

// ── useSnag — single snag item ────────────────────────────────

export function useSnag(snagId: string | null) {
  const [snag, setSnag] = useState<SnagItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSnag = useCallback(async () => {
    if (!snagId) { setIsLoading(false); return; }
    setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from('snag_items')
        .select(`
          *,
          assignee:assigned_to (
            first_name,
            last_name,
            profile_photo_url
          ),
          project:project_id (name)
        `)
        .eq('id', snagId)
        .single();

      if (error) throw error;
      setSnag(data as SnagItem);
    } catch (err) {
      console.error('[useSnag] fetch error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [snagId]);

  useEffect(() => {
    fetchSnag();
  }, [fetchSnag]);

  return { snag, isLoading, refetch: fetchSnag };
}

// ── useSnagMutations ──────────────────────────────────────────

export function useSnagMutations() {
  const { user } = useAuth();

  const createSnag = useCallback(async (snagData: {
    project_id: string;
    task_id?: string | null;
    description: string;
    voice_note_url?: string | null;
    photo_url?: string | null;
    severity: SnagSeverity;
    assigned_to?: string | null;
    deadline?: string | null;
  }) => {
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('snag_items')
      .insert({
        ...snagData,
        org_id: user.org_id,
        created_by: user.id,
        status: 'open',
      })
      .select()
      .single();

    if (error) throw error;
    return data as SnagItem;
  }, [user]);

  const submitFix = useCallback(async (
    snagId: string,
    fixPhotoUrl: string
  ) => {
    const { error } = await supabase
      .from('snag_items')
      .update({
        status: 'fixed',
        fix_photo_url: fixPhotoUrl,
        fixed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', snagId);

    if (error) throw error;
  }, []);

  const reviewSnag = useCallback(async (
    snagId: string,
    action: 'approve' | 'return'
  ) => {
    const newStatus: SnagStatus = action === 'approve' ? 'closed' : 'in_progress';

    const { error } = await supabase
      .from('snag_items')
      .update({
        status: newStatus,
        updated_at: new Date().toISOString(),
        ...(action === 'return' ? { fix_photo_url: null, fixed_at: null } : {}),
      })
      .eq('id', snagId);

    if (error) throw error;
  }, []);

  const updateSnag = useCallback(async (
    snagId: string,
    updates: Partial<Pick<SnagItem, 'status' | 'description' | 'severity' | 'assigned_to' | 'deadline'>>
  ) => {
    const { error } = await supabase
      .from('snag_items')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', snagId);

    if (error) throw error;
  }, []);

  return { createSnag, submitFix, reviewSnag, updateSnag };
}
