// ============================================================
// JIOS — useProjects Hook
// Shared hook for fetching projects the current user is
// assigned to. Used by startup flow, attendance checks, etc.
// ============================================================

import { useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';

export interface ProjectBasic {
  id: string;
  name: string;
  status: string;
}

export function useProjects() {
  const { user } = useAuth();

  const fetchProjects = useCallback(async (): Promise<ProjectBasic[]> => {
    if (!user?.id) return [];
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('id, name, status')
        .eq('supervisor_id', user.id)
        .is('deleted_at', null)
        .not('status', 'in', '(archived,complete)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as ProjectBasic[]) ?? [];
    } catch {
      return [];
    }
  }, [user?.id]);

  return { fetchProjects };
}
