import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { Drawing, DrawingRevision, DrawingAssignment } from '../types/drawingTypes';

export function useDrawings() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch all drawings for the organisation
  const fetchDrawings = useCallback(async () => {
    if (!user?.org_id) return [];
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase
        .from('drawings')
        .select(`
          *,
          drawing_revisions (
            *
          )
        `)
        .eq('org_id', user.org_id)
        .order('created_at', { ascending: false });

      if (err) throw err;
      return data as (Drawing & { drawing_revisions: DrawingRevision[] })[];
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Create a new drawing and its first revision
  const createDrawing = async (
    name: string,
    category: string,
    description: string,
    fileUrl: string,
    fileName: string
  ) => {
    if (!user?.org_id) throw new Error('Not authenticated');
    setIsLoading(true);
    setError(null);

    try {
      // 1. Insert drawing
      const { data: drawing, error: drawingErr } = await supabase
        .from('drawings')
        .insert({
          org_id: user.org_id,
          name,
          category,
          description,
          current_revision: 1,
          status: 'issued',
          created_by: user.id
        })
        .select()
        .single();

      if (drawingErr) throw drawingErr;

      // 2. Insert first revision
      const { data: revision, error: revErr } = await supabase
        .from('drawing_revisions')
        .insert({
          drawing_id: drawing.id,
          org_id: user.org_id,
          revision_number: 1,
          file_url: fileUrl,
          file_name: fileName,
          is_current: true,
          status: 'issued',
          uploaded_by: user.id
        })
        .select()
        .single();

      if (revErr) throw revErr;

      return { drawing, revision };
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Add a new revision to an existing drawing
  const addRevision = async (
    drawingId: string,
    nextRevisionNumber: number,
    fileUrl: string,
    fileName: string,
    revisionNote: string
  ) => {
    if (!user?.org_id) throw new Error('Not authenticated');
    setIsLoading(true);
    setError(null);

    try {
      // 1. Mark old revisions as not current
      await supabase
        .from('drawing_revisions')
        .update({ is_current: false, status: 'superseded' })
        .eq('drawing_id', drawingId);

      // 2. Insert new revision
      const { data: newRev, error: revErr } = await supabase
        .from('drawing_revisions')
        .insert({
          drawing_id: drawingId,
          org_id: user.org_id,
          revision_number: nextRevisionNumber,
          file_url: fileUrl,
          file_name: fileName,
          revision_note: revisionNote,
          is_current: true,
          status: 'issued',
          uploaded_by: user.id
        })
        .select()
        .single();

      if (revErr) throw revErr;

      // 3. Update drawing current_revision
      await supabase
        .from('drawings')
        .update({ current_revision: nextRevisionNumber })
        .eq('id', drawingId);

      return newRev;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    fetchDrawings,
    createDrawing,
    addRevision,
    isLoading,
    error,
  };
}
