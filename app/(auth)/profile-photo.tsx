import { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Colors, Spacing, TextStyles, Radius } from '../../src/constants/theme';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/hooks/useAuth';

type CaptureState = 'none' | 'capturing' | 'captured';

export default function ProfilePhotoScreen() {
  const router = useRouter();
  const { user, refreshSession } = useAuth();
  
  const [permission, requestPermission] = useCameraPermissions();
  const [captureState, setCaptureState] = useState<CaptureState>('none');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const cameraRef = useRef<CameraView | null>(null);

  const handlePickWebPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
      });
      if (!result.canceled && result.assets?.[0]) {
        setPhotoUri(result.assets[0].uri);
        setCaptureState('captured');
      }
    } catch {
      Alert.alert('Error', 'Could not select image.');
    }
  };

  if (!permission && Platform.OS !== 'web') {
    return <View style={styles.container} />;
  }

  if (Platform.OS !== 'web' && !permission?.granted) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={[TextStyles.h2, styles.title]}>Camera Access Required</Text>
          <Text style={[TextStyles.body, styles.subtitle]}>
            JIOS needs camera access to capture your profile photo for site security.
          </Text>
        </View>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={[TextStyles.labelLg, styles.buttonText]}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleCapture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.5,
          base64: false,
        });
        if (photo) {
          setPhotoUri(photo.uri);
          setCaptureState('captured');
        }
      } catch (err) {
        Alert.alert('Error', 'Failed to capture photo.');
      }
    }
  };

  const handleRetake = () => {
    setPhotoUri(null);
    setCaptureState('capturing');
  };

  const handleUpload = async () => {
    if (!photoUri || !user) return;
    setUploading(true);

    try {
      // 1. Convert local file to blob (using fetch)
      const res = await fetch(photoUri);
      const blob = await res.blob();
      
      const fileName = `${user.id}-${Date.now()}.jpg`;
      const filePath = `profiles/${fileName}`;

      // 2. Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, blob, { contentType: 'image/jpeg' });

      if (uploadError) throw uploadError;

      // 3. Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      // 4. Update user record
      const { error: updateError } = await supabase
        .from('users')
        .update({ profile_photo_url: publicUrl })
        .eq('id', user.id);

      if (updateError) throw updateError;
      
      // Update local context state
      await refreshSession();

      // Route to biometric setup
      router.replace('/(auth)/biometric-setup');
    } catch (err: any) {
      Alert.alert('Upload Failed', err.message || 'Could not upload photo.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[TextStyles.h1, styles.title]}>Profile Photo</Text>
        <Text style={[TextStyles.body, styles.subtitle]}>
          Capture a clear photo of your face for site access and daily toolbox talks.
        </Text>
      </View>

      <View style={styles.cameraContainer}>
        {captureState === 'none' && (
          <TouchableOpacity 
            style={styles.placeholderBox} 
            onPress={() => (Platform.OS === 'web' ? handlePickWebPhoto() : setCaptureState('capturing'))}
          >
            <Text style={[TextStyles.labelLg, { color: Colors.textPrimary }]}>
              {Platform.OS === 'web' ? 'Select Profile Photo' : 'Open Camera'}
            </Text>
          </TouchableOpacity>
        )}

        {captureState === 'capturing' && (
          <CameraView 
            ref={cameraRef} 
            style={styles.camera} 
            facing="front" 
          />
        )}

        {captureState === 'captured' && photoUri && (
          <Image source={{ uri: photoUri }} style={styles.camera} />
        )}
      </View>

      <View style={styles.actions}>
        {captureState === 'capturing' && (
          <TouchableOpacity style={styles.captureButton} onPress={handleCapture}>
            <View style={styles.captureInner} />
          </TouchableOpacity>
        )}

        {captureState === 'captured' && (
          <>
            <TouchableOpacity 
              style={[styles.button, styles.retakeButton]} 
              onPress={handleRetake}
              disabled={uploading}
            >
              <Text style={[TextStyles.labelLg, styles.retakeText]}>Retake</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.button, styles.uploadButton, uploading && styles.disabled]} 
              onPress={handleUpload}
              disabled={uploading}
            >
              <Text style={[TextStyles.labelLg, styles.buttonText]}>
                {uploading ? 'Uploading...' : 'Confirm'}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[10],
  },
  header: {
    marginBottom: Spacing[10],
  },
  title: {
    color: Colors.textPrimary,
    marginBottom: Spacing[2],
  },
  subtitle: {
    color: Colors.textSecondary,
  },
  cameraContainer: {
    aspectRatio: 3/4,
    width: '100%',
    borderRadius: Radius.xl,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    marginBottom: Spacing[10],
  },
  camera: {
    flex: 1,
  },
  placeholderBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.surfaceBorder,
    borderStyle: 'dashed',
    borderRadius: Radius.xl,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing[4],
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'transparent',
    borderWidth: 4,
    borderColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.white,
  },
  button: {
    height: Spacing.buttonHeight,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
  },
  uploadButton: {
    backgroundColor: Colors.accent,
  },
  retakeButton: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  buttonText: {
    color: Colors.textInverse,
  },
  retakeText: {
    color: Colors.textPrimary,
  },
  disabled: {
    opacity: 0.5,
  },
});
