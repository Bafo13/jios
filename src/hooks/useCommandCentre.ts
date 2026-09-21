// ============================================================
// JIOS — useCommandCentre Hook
// Aggregates data for the Director's Morning Digest & Live View
// ============================================================

import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { CommandCentreData, ProjectHealthScore } from '../types/approvalTypes';

function calculateHealthScore(
  openSnags: number,
  overdueTasks: number,
  attendanceRate: number,
  pendingApprovals: number
): number {
  // Scoring model (each category contributes 25 points max)
  const snagScore = Math.max(0, 25 - openSnags * 2);
  const taskScore = Math.max(0, 25 - overdueTasks * 3);
  const attendanceScore = (attendanceRate / 100) * 25;
  const approvalScore = Math.max(0, 25 - pendingApprovals * 5);
  return Math.round(snagScore + taskScore + attendanceScore + approvalScore);
}

export function useCommandCentre() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [commandCentreData, setCommandCentreData] = useState<CommandCentreData | null>(null);

  const fetchCommandCentreData = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      // 1. Get all active projects
      const { data: projects } = await supabase
        .from('projects')
        .select('id, name, status')
        .eq('org_id', user.org_id)
        .eq('status', 'active');

      const healthScores: ProjectHealthScore[] = [];

      for (const project of projects || []) {
        // 2. Count open snags per project
        const { count: snagCount } = await supabase
          .from('snags')
          .select('id', { count: 'exact', head: true })
          .eq('project_id', project.id)
          .eq('status', 'open');

        // 3. Count overdue tasks per project
        const today = new Date().toISOString().split('T')[0];
        const { count: overdueCount } = await supabase
          .from('tasks')
          .select('id', { count: 'exact', head: true })
          .eq('project_id', project.id)
          .neq('status', 'completed')
          .lt('due_date', today)
          .is('deleted_at', null);

        // 4. Count pending approvals per project
        const { count: approvalCount } = await supabase
          .from('approvals')
          .select('id', { count: 'exact', head: true })
          .eq('project_id', project.id)
          .eq('status', 'pending');

        // Mock attendance rate (would come from attendance_logs in a real calc)
        const attendanceRate = 85;

        const score = calculateHealthScore(
          snagCount || 0,
          overdueCount || 0,
          attendanceRate,
          approvalCount || 0
        );

        healthScores.push({
          projectId: project.id,
          projectName: project.name,
          score,
          breakdown: {
            openSnags: snagCount || 0,
            overdueTasks: overdueCount || 0,
            attendanceRate,
            pendingApprovals: approvalCount || 0,
          },
          trend: [72, 75, 78, 80, score, score, score], // 7-day mock trend
        });
      }

      // 5. Count active deliveries
      const { count: deliveryCount } = await supabase
        .from('deliveries')
        .select('id', { count: 'exact', head: true })
        .eq('org_id', user.org_id)
        .in('status', ['loading', 'in_transit', 'arrived']);

      // 6. Count active factory stages
      const { count: factoryCount } = await supabase
        .from('production_stages')
        .select('id', { count: 'exact', head: true })
        .eq('org_id', user.org_id)
        .in('status', ['in_progress']);

      const pendingApprovalsCount = healthScores.reduce(
        (sum, s) => sum + s.breakdown.pendingApprovals, 0
      );

      setCommandCentreData({
        healthScores,
        pendingApprovalsCount,
        activeDeliveries: deliveryCount || 0,
        factoryStages: factoryCount || 0,
      });

    } catch (err) {
      console.error('[useCommandCentre] error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  return {
    isLoading,
    commandCentreData,
    fetchCommandCentreData
  };
}
