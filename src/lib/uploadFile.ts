// ============================================================
// JIOS — uploadFile Utility
// Upload photos and voice notes to Supabase Storage
// Handles offline queue integration via syncQueue
// ============================================================

import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import { supabase } from './supabase';

type UploadBucket = 'task-photos' | 'voice-notes' | 'snag-photos';

interface UploadResult {
  url: string;
  path: string;
}

// ── Upload a local file URI to Supabase Storage ──────────────

export async function uploadFile(
  localUri: string,
  bucket: UploadBucket,
  pathPrefix: string // e.g. 'tasks/uuid' or 'snags/uuid'
): Promise<UploadResult> {
  const timestamp = Date.now();

  if (Platform.OS === 'web') {
    const response = await fetch(localUri);
    const blob = await response.blob();
    const mime = blob.type || (bucket === 'voice-notes' ? 'audio/webm' : 'image/jpeg');
    const extFromMime = mime.split('/')[1]?.split(';')[0] || 'jpg';
    const fileName = `${timestamp}.${extFromMime}`;
    const storagePath = `${pathPrefix}/${fileName}`;

    const { error } = await supabase.storage
      .from(bucket)
      .upload(storagePath, blob, {
        contentType: mime,
        upsert: false,
      });

    if (error) throw error;

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(storagePath);

    return { url: publicUrl, path: storagePath };
  }

  // Read file as base64 on native
  const base64 = await FileSystem.readAsStringAsync(localUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  // Determine content type from extension
  const ext = localUri.split('.').pop()?.toLowerCase() ?? 'jpg';
  const contentType = ext === 'm4a' || ext === 'caf' || ext === 'mp4'
    ? 'audio/m4a'
    : ext === 'png'
    ? 'image/png'
    : 'image/jpeg';

  // Build unique storage path
  const fileName = `${timestamp}.${ext === 'm4a' || ext === 'caf' ? 'm4a' : 'jpg'}`;
  const storagePath = `${pathPrefix}/${fileName}`;

  // Convert base64 to ArrayBuffer for Supabase upload
  const binaryStr = atob(base64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }

  const { error } = await supabase.storage
    .from(bucket)
    .upload(storagePath, bytes.buffer, {
      contentType,
      upsert: false,
    });

  if (error) throw error;

  // Get public URL
  const { data: { publicUrl } } = supabase.storage
    .from(bucket)
    .getPublicUrl(storagePath);

  return { url: publicUrl, path: storagePath };
}

// ── Upload multiple photos ────────────────────────────────────

export async function uploadPhotos(
  localUris: string[],
  pathPrefix: string
): Promise<string[]> {
  const results = await Promise.all(
    localUris.map((uri) => uploadFile(uri, 'task-photos', pathPrefix))
  );
  return results.map((r) => r.url);
}

// ── Upload a voice note ───────────────────────────────────────

export async function uploadVoiceNote(
  localUri: string,
  pathPrefix: string
): Promise<string> {
  const result = await uploadFile(localUri, 'voice-notes', pathPrefix);
  return result.url;
}

// ── Upload a snag photo ───────────────────────────────────────

export async function uploadSnagPhoto(
  localUri: string,
  snagId: string
): Promise<string> {
  const result = await uploadFile(localUri, 'snag-photos', `snags/${snagId}`);
  return result.url;
}
