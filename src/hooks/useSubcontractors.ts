import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { Subcontractor } from '../types/subcontractorTypes';

export function useSubcontractors() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const fetchAll = useCallback(async () => {
    if (!user) return [];
    setIsLoading(true);
    const { data } = await supabase.from('subcontractors').select('*').eq('org_id', user.org_id).order('company_name');
    setIsLoading(false);
    return (data || []) as Subcontractor[];
  }, [user]);

  const fetchById = useCallback(async (id: string) => {
    setIsLoading(true);
    const { data } = await supabase.from('subcontractors').select('*').eq('id', id).single();
    setIsLoading(false);
    return data as Subcontractor | null;
  }, []);

  const save = useCallback(async (sub: Partial<Subcontractor>) => {
    if (!user) return null;
    setIsLoading(true);
    const isNew = !sub.id;
    let q;
    if (isNew) {
      q = supabase.from('subcontractors').insert({ ...sub, org_id: user.org_id });
    } else {
      q = supabase.from('subcontractors').update({ ...sub, updated_at: new Date().toISOString() }).eq('id', sub.id);
    }
    const { data } = await q.select('*').single();
    setIsLoading(false);
    return data as Subcontractor | null;
  }, [user]);

  return { isLoading, fetchAll, fetchById, save };
}

export function useLeave() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const fetchPending = useCallback(async () => {
    if (!user) return [];
    setIsLoading(true);
    const { data } = await supabase
      .from('leave_requests')
      .select('*, profiles!requested_by(first_name, last_name, role)')
      .eq('org_id', user.org_id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    setIsLoading(false);
    return data || [];
  }, [user]);

  const submitLeave = useCallback(async (req: { type: string; start_date: string; end_date: string; reason?: string }) => {
    if (!user) return null;
    setIsLoading(true);
    const { data } = await supabase.from('leave_requests').insert({
      org_id: user.org_id,
      requested_by: user.id,
      type: req.type,
      start_date: req.start_date,
      end_date: req.end_date,
      reason: req.reason || null,
      status: 'pending'
    }).select('*').single();
    setIsLoading(false);
    return data;
  }, [user]);

  const reviewLeave = useCallback(async (leaveId: string, approved: boolean, rejectionReason?: string) => {
    if (!user) return false;
    setIsLoading(true);
    const { error } = await supabase.from('leave_requests').update({
      status: approved ? 'approved' : 'rejected',
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
      rejection_reason: rejectionReason || null,
      updated_at: new Date().toISOString()
    }).eq('id', leaveId);
    setIsLoading(false);
    return !error;
  }, [user]);

  return { isLoading, fetchPending, submitLeave, reviewLeave };
}

export function useHandover() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const fetchForProject = useCallback(async (projectId: string) => {
    setIsLoading(true);
    const { data } = await supabase.from('project_handovers').select('*').eq('project_id', projectId).maybeSingle();
    setIsLoading(false);
    return data;
  }, []);

  const saveHandover = useCallback(async (projectId: string, stepData: Record<string, any>, status: string) => {
    if (!user) return null;
    setIsLoading(true);
    const { data: existing } = await supabase.from('project_handovers').select('id').eq('project_id', projectId).maybeSingle();
    let result;
    if (existing) {
      result = await supabase.from('project_handovers').update({ step_data: stepData, status, updated_at: new Date().toISOString() }).eq('id', existing.id).select('*').single();
    } else {
      result = await supabase.from('project_handovers').insert({ project_id: projectId, org_id: user.org_id, step_data: stepData, status }).select('*').single();
    }
    setIsLoading(false);
    return result.data;
  }, [user]);

  return { isLoading, fetchForProject, saveHandover };
}

export function useWarranties() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const fetchForProject = useCallback(async (projectId: string) => {
    setIsLoading(true);
    const { data } = await supabase.from('warranties').select('*').eq('project_id', projectId).order('expiry_date');
    setIsLoading(false);
    return data || [];
  }, []);

  const saveWarranty = useCallback(async (warranty: Record<string, any>) => {
    if (!user) return null;
    setIsLoading(true);
    const isNew = !warranty.id;
    let q;
    if (isNew) {
      q = supabase.from('warranties').insert({ ...warranty, org_id: user.org_id });
    } else {
      q = supabase.from('warranties').update({ ...warranty, updated_at: new Date().toISOString() }).eq('id', warranty.id);
    }
    const { data } = await q.select('*').single();
    setIsLoading(false);
    return data;
  }, [user]);

  return { isLoading, fetchForProject, saveWarranty };
}
