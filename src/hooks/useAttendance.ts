// ============================================================
// JIOS — useAttendance Hook
// Manages clock-in, site inductions, toolbox talks, and
// daily startup log creation for field staff.
// ============================================================

import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type {
  AttendanceLog,
  SiteInduction,
  ToolboxTalk,
  DailyStartupLog,
} from '../types/attendanceTypes';

export function useAttendance() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Check if today's startup is already complete ──────────────
  const checkTodayStartup = useCallback(async (projectId: string): Promise<DailyStartupLog | null> => {
    if (!user) return null;
    const today = new Date().toISOString().split('T')[0];
    try {
      const { data, error: err } = await supabase
        .from('daily_startup_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('project_id', projectId)
        .eq('date', today)
        .maybeSingle();
      if (err) throw err;
      return data as DailyStartupLog | null;
    } catch (err: any) {
      return null;
    }
  }, [user]);

  // ── Clock In with GPS ─────────────────────────────────────────
  const clockIn = useCallback(async (
    projectId: string,
    latitude: number | null,
    longitude: number | null,
    method: 'gps' | 'qr_code' = 'gps'
  ): Promise<AttendanceLog | null> => {
    if (!user?.org_id) return null;
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase
        .from('attendance_logs')
        .insert({
          org_id: user.org_id,
          project_id: projectId,
          user_id: user.id,
          clock_in_method: method,
          latitude,
          longitude,
        })
        .select()
        .single();
      if (err) throw err;
      return data as AttendanceLog;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // ── Check if user has completed induction for this project ────
  const checkInduction = useCallback(async (projectId: string): Promise<SiteInduction | null> => {
    if (!user) return null;
    try {
      const { data, error: err } = await supabase
        .from('site_inductions')
        .select('*')
        .eq('user_id', user.id)
        .eq('project_id', projectId)
        .maybeSingle();
      if (err) throw err;
      return data as SiteInduction | null;
    } catch {
      return null;
    }
  }, [user]);

  // ── Complete the site induction for this project ──────────────
  const completeInduction = useCallback(async (projectId: string): Promise<SiteInduction | null> => {
    if (!user?.org_id) return null;
    setIsLoading(true);
    try {
      const { data, error: err } = await supabase
        .from('site_inductions')
        .upsert({
          org_id: user.org_id,
          project_id: projectId,
          user_id: user.id,
        }, { onConflict: 'project_id,user_id' })
        .select()
        .single();
      if (err) throw err;
      return data as SiteInduction;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // ── Fetch today's toolbox talk for this project ───────────────
  const fetchTodayToolboxTalk = useCallback(async (projectId: string): Promise<ToolboxTalk | null> => {
    const today = new Date().toISOString().split('T')[0];
    try {
      const { data, error: err } = await supabase
        .from('toolbox_talks')
        .select('*')
        .eq('project_id', projectId)
        .eq('date', today)
        .order('created_at', { ascending: false })
        .maybeSingle();
      if (err) throw err;
      return data as ToolboxTalk | null;
    } catch {
      return null;
    }
  }, []);

  // ── Acknowledge a toolbox talk ────────────────────────────────
  const acknowledgeToolboxTalk = useCallback(async (toolboxTalkId: string): Promise<boolean> => {
    if (!user) return false;
    try {
      const { error: err } = await supabase
        .from('toolbox_talk_acknowledgements')
        .upsert({
          toolbox_talk_id: toolboxTalkId,
          user_id: user.id,
        }, { onConflict: 'toolbox_talk_id,user_id' });
      if (err) throw err;
      return true;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  }, [user]);

  // ── Save completed daily startup log ─────────────────────────
  const completeStartup = useCallback(async (params: {
    projectId: string;
    attendanceId: string;
    inductionId: string | null;
    toolboxTalkId: string | null;
  }): Promise<DailyStartupLog | null> => {
    if (!user?.org_id) return null;
    const today = new Date().toISOString().split('T')[0];
    setIsLoading(true);
    try {
      const { data, error: err } = await supabase
        .from('daily_startup_logs')
        .upsert({
          org_id: user.org_id,
          project_id: params.projectId,
          user_id: user.id,
          date: today,
          attendance_id: params.attendanceId,
          ppe_confirmed: true,
          fit_for_work: true,
          induction_id: params.inductionId,
          toolbox_talk_id: params.toolboxTalkId,
        }, { onConflict: 'project_id,user_id,date' })
        .select()
        .single();
      if (err) throw err;
      return data as DailyStartupLog;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // ── Supervisor: create a toolbox talk ─────────────────────────
  const createToolboxTalk = useCallback(async (params: {
    projectId: string;
    topic: string;
    content: string;
  }): Promise<ToolboxTalk | null> => {
    if (!user?.org_id) return null;
    setIsLoading(true);
    try {
      const { data, error: err } = await supabase
        .from('toolbox_talks')
        .insert({
          org_id: user.org_id,
          project_id: params.projectId,
          created_by: user.id,
          topic: params.topic,
          content: params.content,
        })
        .select()
        .single();
      if (err) throw err;
      return data as ToolboxTalk;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  return {
    isLoading,
    error,
    checkTodayStartup,
    clockIn,
    checkInduction,
    completeInduction,
    fetchTodayToolboxTalk,
    acknowledgeToolboxTalk,
    completeStartup,
    createToolboxTalk,
  };
}
