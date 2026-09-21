// ============================================================
// JIOS — useAI Hook
// Interfaces with simulated Claude API and Boss Busy Mode
// ============================================================

import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { AiAction } from '../types/chatTypes';

export function useAI(projectId?: string) {
  const { user } = useAuth();
  const [isGenerating, setIsGenerating] = useState(false);

  const askClaude = useCallback(async (question: string) => {
    if (!user) return null;
    setIsGenerating(true);

    try {
      // 1. Initial logging to ai_conversations
      const { data: conv, error: insertError } = await supabase
        .from('ai_conversations')
        .insert({
          project_id: projectId || null,
          org_id: user.org_id,
          user_id: user.id,
          question_text: question
        })
        .select('*')
        .single();

      if (insertError) throw insertError;

      // 2. Check Boss Busy Mode config if project context exists
      let isBossBusy = false;
      let systemPrompt = '';
      if (projectId) {
        const { data: config } = await supabase
          .from('ai_project_configs')
          .select('boss_busy_active, system_prompt')
          .eq('project_id', projectId)
          .single();
        
        if (config?.boss_busy_active) {
          isBossBusy = true;
          systemPrompt = config.system_prompt || '';
        }
      }

      // 3. Simulate Claude API Call (Delay 1.5s)
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Mock AI Logic
      let responseText = '';
      let confidence = 0.95;
      let actionTaken: AiAction = 'none';
      let sourceCited: string | null = 'JIOS Knowledge Base v1';

      if (isBossBusy) {
        responseText = `[Boss Busy Mode] David is currently unavailable. Based on his instructions ("${systemPrompt}"), I am handling this. `;
        if (question.toLowerCase().includes('approve')) {
          responseText += 'I have conditionally approved this request within limits.';
          actionTaken = 'task_created';
        } else {
          responseText += 'I will notify him of this message.';
        }
      } else {
        if (question.toLowerCase().includes('when is the concrete')) {
          responseText = 'The concrete pour for Foundation A is scheduled for Thursday at 06:00 AM.';
          sourceCited = 'Project Timeline (Schedule.pdf)';
        } else if (question.toLowerCase().includes('what is the mix')) {
          responseText = 'The required concrete mix is 30MPa with 19mm stone.';
          sourceCited = 'Structural Specifications (Spec_Rev2.pdf)';
        } else if (question.toLowerCase().includes('i have a problem')) {
          responseText = 'I am not sure how to resolve this specific issue based on the documentation provided.';
          confidence = 0.45; // Below 0.75 threshold
          actionTaken = 'escalated';
          sourceCited = null;
        } else {
          responseText = `I understand you are asking about "${question}". Could you provide more details?`;
        }
      }

      if (confidence < 0.75) {
        responseText += '\n\n[System] Confidence score is below 0.75. This query has been escalated to a human supervisor.';
      }

      // 4. Update the conversation log with results
      await supabase
        .from('ai_conversations')
        .update({
          response_text: responseText,
          confidence_score: confidence,
          action_taken: actionTaken,
          source_cited: sourceCited
        })
        .eq('id', conv.id);

      return {
        text: responseText,
        confidence,
        actionTaken,
        sourceCited
      };

    } catch (err) {
      console.error('[useAI] Error:', err);
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, [user, projectId]);

  return {
    isGenerating,
    askClaude
  };
}
