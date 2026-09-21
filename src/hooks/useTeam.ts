// ============================================================
// JIOS — useTeam Hook
// Team management for the Director
// ============================================================

import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { TeamMember } from '../types/teamTypes';
import type { UserRole } from '../constants/theme';

export function useTeam() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTeamMembers = useCallback(async () => {
    if (!user) return [];
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('org_id', user.org_id)
        .order('first_name', { ascending: true });

      if (error) throw error;
      return data as TeamMember[];
    } catch (err: any) {
      console.error('[useTeam] fetchTeamMembers error:', err);
      setError(err.message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  const fetchMember = useCallback(async (memberId: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', memberId)
        .single();

      if (error) throw error;
      return data as TeamMember;
    } catch (err: any) {
      console.error('[useTeam] fetchMember error:', err);
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateMemberRole = useCallback(async (memberId: string, role: UserRole) => {
    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role, updated_at: new Date().toISOString() })
        .eq('id', memberId);

      if (error) throw error;
      return true;
    } catch (err: any) {
      console.error('[useTeam] updateMemberRole error:', err);
      setError(err.message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateMemberPermissions = useCallback(async (memberId: string, permissions: string[]) => {
    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ permissions, updated_at: new Date().toISOString() })
        .eq('id', memberId);

      if (error) throw error;
      return true;
    } catch (err: any) {
      console.error('[useTeam] updateMemberPermissions error:', err);
      setError(err.message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const toggleMemberActive = useCallback(async (memberId: string, isActive: boolean) => {
    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ is_active: isActive, updated_at: new Date().toISOString() })
        .eq('id', memberId);

      if (error) throw error;
      return true;
    } catch (err: any) {
      console.error('[useTeam] toggleMemberActive error:', err);
      setError(err.message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    error,
    fetchTeamMembers,
    fetchMember,
    updateMemberRole,
    updateMemberPermissions,
    toggleMemberActive
  };
}
