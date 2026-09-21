import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { Template } from '../types/reportTypes';

export function useTemplates() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTemplates = useCallback(async () => {
    if (!user) return [];
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('templates')
        .select('*')
        .eq('org_id', user.org_id)
        .order('name', { ascending: true });
      
      if (error) throw error;
      return data as Template[];
    } catch (err: any) {
      console.error('[useTemplates] fetch error:', err);
      setError(err.message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  const saveTemplate = useCallback(async (template: Partial<Template>) => {
    if (!user) return null;
    setIsLoading(true);
    try {
      const isNew = !template.id;
      let query;

      if (isNew) {
        query = supabase.from('templates').insert({
          org_id: user.org_id,
          created_by: user.id,
          name: template.name,
          type: template.type,
          content: template.content,
          is_public: template.is_public ?? true
        });
      } else {
        query = supabase.from('templates').update({
          name: template.name,
          type: template.type,
          content: template.content,
          is_public: template.is_public,
          updated_at: new Date().toISOString()
        }).eq('id', template.id);
      }

      const { data, error } = await query.select('*').single();
      if (error) throw error;
      return data as Template;
    } catch (err: any) {
      console.error('[useTemplates] save error:', err);
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  const deleteTemplate = useCallback(async (id: string) => {
    setIsLoading(true);
    try {
      const { error } = await supabase.from('templates').delete().eq('id', id);
      if (error) throw error;
      return true;
    } catch (err: any) {
      console.error('[useTemplates] delete error:', err);
      setError(err.message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { isLoading, error, fetchTemplates, saveTemplate, deleteTemplate };
}
