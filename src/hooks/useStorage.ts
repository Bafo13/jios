// ============================================================
// JIOS — useStorage Hook
// Handles file uploads to Supabase Storage buckets
// ============================================================

import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export function useStorage() {
  const [isUploading, setIsUploading] = useState(false);

  const uploadFile = useCallback(async (
    uri: string,
    bucket: string,
    pathPrefix: string = ''
  ): Promise<string | null> => {
    setIsUploading(true);
    try {
      // Create a unique filename
      const ext = uri.split('.').pop() || 'jpg';
      const fileName = `${pathPrefix}${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;

      // Convert local URI to Blob
      const response = await fetch(uri);
      const blob = await response.blob();

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(fileName, blob, {
          cacheControl: '3600',
          upsert: false,
        });

      if (error) {
        throw error;
      }

      // Return the public URL
      const { data: publicUrlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(data.path);

      return publicUrlData.publicUrl;
    } catch (error) {
      console.error('[useStorage] Error uploading file:', error);
      return null;
    } finally {
      setIsUploading(false);
    }
  }, []);

  return {
    uploadFile,
    isUploading,
  };
}
