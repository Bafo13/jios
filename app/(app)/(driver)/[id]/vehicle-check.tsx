import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Image, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useCamera } from '../../../../src/hooks/useCamera';
import { useStorage } from '../../../../src/hooks/useStorage';
import { useDelivery } from '../../../../src/hooks/useDelivery';
import type { FuelLevel } from '../../../../src/types/deliveryTypes';

export default function VehicleCheckScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { capturePhoto, isCapturing } = useCamera();
  const { uploadFile } = useStorage();
  const { submitVehicleCheck, updateDeliveryStatus, isLoading } = useDelivery();

  const [photos, setPhotos] = useState<{ front?: string; back?: string; left?: string; right?: string }>({});
  const [odometer, setOdometer] = useState('');
  const [fuel, setFuel] = useState<FuelLevel | null>(null);
  const [isSafe, setIsSafe] = useState(false);
  const [issues, setIssues] = useState('');

  const handleCapture = async (side: 'front' | 'back' | 'left' | 'right') => {
    const photo = await capturePhoto();
    if (photo) {
      setPhotos(prev => ({ ...prev, [side]: photo.uri }));
    }
  };

  const handleSubmit = async () => {
    if (!photos.front || !photos.back || !photos.left || !photos.right) {
      Alert.alert('Incomplete', 'Please capture all 4 sides of the vehicle.');
      return;
    }
    if (!odometer) {
      Alert.alert('Incomplete', 'Please enter the odometer reading.');
      return;
    }
    if (!fuel) {
      Alert.alert('Incomplete', 'Please select the fuel level.');
      return;
    }

    if (!isSafe && !issues.trim()) {
      Alert.alert('Issues Required', 'If the vehicle is not safe to drive, you must describe the issues.');
      return;
    }

    try {
      // 1. Upload photos
      const photoUrls: string[] = [];
      const sides = [photos.front, photos.back, photos.left, photos.right];
      for (const uri of sides) {
        if (uri) {
          const url = await uploadFile(uri, 'delivery_photos');
          if (url) photoUrls.push(url);
        }
      }

      // 2. Submit check
      const success = await submitVehicleCheck(
        id, 
        'pre_departure', 
        photoUrls, 
        fuel, 
        parseInt(odometer, 10), 
        isSafe, 
        issues
      );

      if (!success) return;

      // 3. Status update
      if (isSafe) {
        await updateDeliveryStatus(id, 'loading');
        router.replace(`/(app)/(driver)/${id}/loading` as any);
      } else {
        Alert.alert(
          'Vehicle Grounded',
          'Departure blocked. Supervisor has been notified.',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      }

    } catch (err) {
      Alert.alert('Error', 'Failed to submit vehicle check.');
    }
  };

  const renderPhotoBox = (side: 'front' | 'back' | 'left' | 'right', label: string) => (
    <TouchableOpacity 
      style={styles.photoBox} 
      onPress={() => handleCapture(side)}
      disabled={isLoading || isCapturing}
    >
      {photos[side] ? (
        <Image source={{ uri: photos[side] }} style={styles.photoImg} />
      ) : (
        <View style={styles.photoPlaceholder}>
          <Text style={styles.cameraIcon}>📷</Text>
          <Text style={styles.photoLabel}>{label}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. Exterior Photos (Required)</Text>
          <View style={styles.photoGrid}>
            {renderPhotoBox('front', 'Front')}
            {renderPhotoBox('back', 'Back')}
            {renderPhotoBox('left', 'Left Side')}
            {renderPhotoBox('right', 'Right Side')}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. Odometer Reading (km)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 125400"
            placeholderTextColor={Colors.textTertiary}
            keyboardType="number-pad"
            value={odometer}
            onChangeText={setOdometer}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. Fuel Level</Text>
          <View style={styles.fuelRow}>
            {(['full', 'three_quarter', 'half', 'quarter', 'low'] as FuelLevel[]).map(level => (
              <TouchableOpacity 
                key={level} 
                style={[styles.fuelBtn, fuel === level && styles.fuelBtnActive]}
                onPress={() => setFuel(level)}
              >
                <Text style={[styles.fuelBtnText, fuel === level && styles.fuelBtnTextActive]}>
                  {level.replace('_', ' ')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>4. Safety Declaration</Text>
          
          <TouchableOpacity 
            style={styles.checkboxRow} 
            onPress={() => setIsSafe(!isSafe)}
            activeOpacity={0.8}
          >
            <View style={[styles.checkbox, isSafe && styles.checkboxChecked]}>
              {isSafe && <Text style={{color: Colors.textInverse}}>✓</Text>}
            </View>
            <Text style={styles.checkboxLabel}>Vehicle is safe to drive</Text>
          </TouchableOpacity>

          {!isSafe && (
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Describe any issues..."
              placeholderTextColor={Colors.textTertiary}
              multiline
              numberOfLines={3}
              value={issues}
              onChangeText={setIssues}
            />
          )}
        </View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.primaryBtn, (!isSafe && !issues) && { opacity: 0.5 }]} 
          onPress={handleSubmit}
          disabled={isLoading || isCapturing}
        >
          {isLoading ? (
            <ActivityIndicator color={Colors.textInverse} />
          ) : (
            <Text style={styles.primaryBtnText}>Submit Check</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { padding: Spacing.screenPaddingH, gap: Spacing[6], paddingBottom: 40 },
  section: { gap: Spacing[3] },
  sectionTitle: { ...TextStyles.h3, color: Colors.textPrimary },
  
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[3] },
  photoBox: {
    width: '47%',
    aspectRatio: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    overflow: 'hidden',
  },
  photoPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing[2],
  },
  cameraIcon: { fontSize: 24 },
  photoLabel: { ...TextStyles.caption, color: Colors.textSecondary },
  photoImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderRadius: Radius.sm,
    padding: Spacing[3],
    color: Colors.textPrimary,
    ...TextStyles.body,
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  
  fuelRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2] },
  fuelBtn: {
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: Colors.surface,
  },
  fuelBtnActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  fuelBtnText: { ...TextStyles.caption, color: Colors.textSecondary, textTransform: 'capitalize' },
  fuelBtnTextActive: { color: Colors.textInverse, fontWeight: '700' },
  
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], marginBottom: Spacing[2] },
  checkbox: {
    width: 24, height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: Colors.accent,
    justifyContent: 'center', alignItems: 'center',
  },
  checkboxChecked: { backgroundColor: Colors.accent },
  checkboxLabel: { ...TextStyles.body, color: Colors.textPrimary },
  
  footer: {
    padding: Spacing.screenPaddingH,
    paddingBottom: Spacing.safeAreaBottom + Spacing[4],
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
  },
  primaryBtn: {
    backgroundColor: Colors.accent,
    paddingVertical: Spacing[4],
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  primaryBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
});
