import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { ProductionJob, ProductionStage, StageStatus } from '../types/factoryTypes';

export function useFactory() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchActiveJobs = useCallback(async () => {
    if (!user?.org_id) return [];
    setIsLoading(true);
    setError(null);
    try {
      // For Sipho, we might filter by assigned_to, but for now we fetch all active org jobs
      const { data, error: err } = await supabase
        .from('production_jobs')
        .select(`
          *,
          project:projects(name),
          production_stages(*)
        `)
        .eq('org_id', user.org_id)
        .neq('status', 'complete')
        .order('created_at', { ascending: false });

      if (err) throw err;
      return data as ProductionJob[];
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  const fetchJobById = async (jobId: string) => {
    setIsLoading(true);
    try {
      const { data, error: err } = await supabase
        .from('production_jobs')
        .select(`
          *,
          project:projects(name),
          production_stages(*)
        `)
        .eq('id', jobId)
        .single();
      
      if (err) throw err;
      return data as ProductionJob;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStageById = async (stageId: string) => {
    setIsLoading(true);
    try {
      const { data, error: err } = await supabase
        .from('production_stages')
        .select(`*`)
        .eq('id', stageId)
        .single();
        
      if (err) throw err;
      return data as ProductionStage;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const submitStage = async (
    stageId: string, 
    jobId: string,
    photos: string[], 
    voiceUrl: string | null, 
    checklists: any[]
  ) => {
    setIsLoading(true);
    setError(null);
    try {
      // 1. Update the stage
      const { error: stageErr } = await supabase
        .from('production_stages')
        .update({
          status: 'awaiting_review',
          completion_photos: photos,
          voice_note_url: voiceUrl,
          quality_checklist_items: checklists,
          submitted_at: new Date().toISOString()
        })
        .eq('id', stageId);

      if (stageErr) throw stageErr;

      // 2. Mark job as in progress if it was not started
      await supabase
        .from('production_jobs')
        .update({ status: 'in_progress' })
        .eq('id', jobId)
        .eq('status', 'not_started');

    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const fetchPendingReviews = async () => {
    if (!user?.org_id) return [];
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase
        .from('production_stages')
        .select(`
          *,
          production_jobs(job_number, project_id, projects(name))
        `)
        .eq('org_id', user.org_id)
        .eq('status', 'awaiting_review')
        .order('submitted_at', { ascending: false });
        
      if (err) throw err;
      return data as (ProductionStage & { production_jobs: any })[];
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  const approveStage = async (stageId: string) => {
    if (!user?.id) throw new Error('Not authenticated');
    setIsLoading(true);
    try {
      const { error: err } = await supabase
        .from('production_stages')
        .update({
          status: 'complete',
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', stageId);
        
      if (err) throw err;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const rejectStage = async (stageId: string, reason: string) => {
    if (!user?.id) throw new Error('Not authenticated');
    setIsLoading(true);
    try {
      const { error: err } = await supabase
        .from('production_stages')
        .update({
          status: 'rework_required',
          rework_reason: reason,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', stageId);
        
      if (err) throw err;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    fetchActiveJobs,
    fetchJobById,
    fetchStageById,
    fetchPendingReviews,
    submitStage,
    approveStage,
    rejectStage,
    isLoading,
    error,
  };
}
