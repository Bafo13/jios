import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { Report } from '../types/reportTypes';

export function useReports() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = useCallback(async (projectId?: string) => {
    if (!user) return [];
    setIsLoading(true);
    try {
      let query = supabase.from('reports').select('*, profiles!submitted_by(first_name, last_name)').eq('org_id', user.org_id);
      if (projectId) query = query.eq('project_id', projectId);
      
      const { data, error } = await query.order('report_date', { ascending: false });
      if (error) throw error;
      return data as any[]; // Includes join
    } catch (err: any) {
      console.error('[useReports] fetchReports error:', err);
      setError(err.message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  const compileDailyData = useCallback(async (projectId: string, date: string) => {
    if (!user) return null;
    setIsLoading(true);
    try {
      // Fetch tasks, snags, materials for that day
      const startOfDay = `${date}T00:00:00.000Z`;
      const endOfDay = `${date}T23:59:59.999Z`;

      const [tasks, snags, materials] = await Promise.all([
        supabase.from('tasks').select('id, title, status').eq('project_id', projectId).gte('updated_at', startOfDay).lte('updated_at', endOfDay),
        supabase.from('snags').select('id, description, status').eq('project_id', projectId).gte('created_at', startOfDay).lte('created_at', endOfDay),
        supabase.from('materials').select('id, description, qty, unit').eq('project_id', projectId).gte('created_at', startOfDay).lte('created_at', endOfDay)
      ]);

      // Mock attendance for now
      const attendance = { present: 8, absent: 2, total: 10 };
      const anomalies = [];
      if (attendance.absent > 1) anomalies.push(`${attendance.absent} workers absent today.`);
      if ((materials.data?.length || 0) > 5) anomalies.push('High volume of material requests.');

      return {
        tasks: tasks.data || [],
        snags: snags.data || [],
        materials: materials.data || [],
        attendance,
        anomalies
      };
    } catch (err: any) {
      console.error('[useReports] compile error:', err);
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  const submitReport = useCallback(async (report: Partial<Report>) => {
    if (!user) return null;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('reports')
        .insert({
          org_id: user.org_id,
          project_id: report.project_id,
          submitted_by: user.id,
          report_date: report.report_date,
          status: 'submitted',
          voice_summary_url: report.voice_summary_url,
          compiled_data: report.compiled_data
        })
        .select('*')
        .single();
      
      if (error) throw error;
      return data as Report;
    } catch (err: any) {
      console.error('[useReports] submit error:', err);
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  return { isLoading, error, fetchReports, compileDailyData, submitReport };
}
