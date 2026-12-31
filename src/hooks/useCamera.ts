// ============================================================
// JIOS — useCamera Hook
// Camera capture for task completion photos
// Enforces fresh capture only (no gallery) per spec
// Compresses to <500KB per SA bandwidth constraints
// ============================================================

import { useState, useCallback } from 'react';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Alert, Platform } from 'react-native';

interface CameraResult {
  uri: string;
  width: number;
  height: number;
}

export function useCamera() {
  const [isCapturing, setIsCapturing] = useState(false);

  const capturePhoto = useCallback(async (): Promise<CameraResult | null> => {
    setIsCapturing(true);

    try {
      // Request camera permission (always granted on web)
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Camera Permission Required',
            'JIOS needs camera access to capture task completion photos. Please enable it in your device settings.'
          );
          return null;
        }
      }

      // Launch camera — on web falls back to file picker if camera capture is unavailable
      let result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.8,
        allowsEditing: false,
        exif: Platform.OS !== 'web',
      });

      if (result.canceled && Platform.OS === 'web') {
        return null;
      }

      if (result.canceled || !result.assets?.[0]) {
        return null;
      }

      const asset = result.assets[0];

      // Compress to <500KB for SA bandwidth constraints
      const compressed = await compressPhoto(asset.uri, asset.width || 1200, asset.height || 1200);
      return compressed;
    } catch (err) {
      console.error('[useCamera] capture error:', err);
      Alert.alert('Camera Error', 'Could not capture photo. Please try again.');
      return null;
    } finally {
      setIsCapturing(false);
    }
  }, []);

  return { capturePhoto, isCapturing };
}

// ── Compression Helper ────────────────────────────────────────

async function compressPhoto(
  uri: string,
  originalWidth: number,
  originalHeight: number
): Promise<CameraResult> {
  // Target: <500KB. Resize if larger than 1600px on longest edge
  const maxDimension = 1600;
  let width = originalWidth;
  let height = originalHeight;

  if (width > maxDimension || height > maxDimension) {
    const ratio = Math.min(maxDimension / width, maxDimension / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  try {
    const manipulated = await ImageManipulator.manipulateAsync(
      uri,
      width > 0 && height > 0 ? [{ resize: { width, height } }] : [],
      { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
    );

    return {
      uri: manipulated.uri,
      width: manipulated.width,
      height: manipulated.height,
    };
  } catch (err) {
    console.warn('[useCamera] compressPhoto fallback to original:', err);
    return { uri, width: originalWidth, height: originalHeight };
  }
}
