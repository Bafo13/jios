// ============================================================
// JIOS — useApprovals Hook
// Fetching and mutating approval requests for the Director
// ============================================================

import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { Approval, ApprovalType } from '../types/approvalTypes';

export function useApprovals() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch all pending approvals across all projects (Director view)
  const fetchPendingApprovals = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('approvals')
        .select(`
          *,
          projects (id, name),
          requester:profiles!requested_by (id, first_name, last_name, role)
        `)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Approval[];
    } catch (err: any) {
      console.error('[useApprovals] fetchPendingApprovals error:', err);
      setError(err.message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch all approvals for a specific project
  const fetchProjectApprovals = useCallback(async (projectId: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('approvals')
        .select(`
          *,
          projects (id, name),
          requester:profiles!requested_by (id, first_name, last_name, role)
        `)
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Approval[];
    } catch (err: any) {
      console.error('[useApprovals] fetchProjectApprovals error:', err);
      setError(err.message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch single approval
  const fetchApproval = useCallback(async (approvalId: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('approvals')
        .select(`
          *,
          projects (id, name),
          requester:profiles!requested_by (id, first_name, last_name, role)
        `)
        .eq('id', approvalId)
        .single();

      if (error) throw error;
      return data as Approval;
    } catch (err: any) {
      console.error('[useApprovals] fetchApproval error:', err);
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Director approves an item
  const approve = useCallback(async (approvalId: string) => {
    if (!user) return false;
    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('approvals')
        .update({
          status: 'approved',
          approved_by: user.id,
          approved_at: new Date().toISOString()
        })
        .eq('id', approvalId);

      if (error) throw error;
      return true;
    } catch (err: any) {
      console.error('[useApprovals] approve error:', err);
      setError(err.message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Director rejects an item
  const reject = useCallback(async (approvalId: string, reason: string) => {
    if (!user) return false;
    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('approvals')
        .update({
          status: 'rejected',
          approved_by: user.id,
          approved_at: new Date().toISOString(),
          rejection_reason: reason
        })
        .eq('id', approvalId);

      if (error) throw error;
      return true;
    } catch (err: any) {
      console.error('[useApprovals] reject error:', err);
      setError(err.message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Submit an approval request (Supervisor / Factory)
  const requestApproval = useCallback(async (
    projectId: string,
    type: ApprovalType,
    title: string,
    description: string,
    photos: string[],
    costAmount?: number,
    stockContext?: any
  ) => {
    if (!user) return false;
    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('approvals')
        .insert({
          org_id: user.org_id,
          project_id: projectId,
          type,
          title,
          description,
          photos,
          cost_amount: costAmount || null,
          stock_context: stockContext || {},
          requested_by: user.id
        });

      if (error) throw error;
      return true;
    } catch (err: any) {
      console.error('[useApprovals] requestApproval error:', err);
      setError(err.message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  return {
    isLoading,
    error,
    fetchPendingApprovals,
    fetchProjectApprovals,
    fetchApproval,
    approve,
    reject,
    requestApproval
  };
}
