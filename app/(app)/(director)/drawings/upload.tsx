import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useDrawings } from '../../../../src/hooks/useDrawings';
import { useStorage } from '../../../../src/hooks/useStorage';
import type { DrawingCategory } from '../../../../src/types/drawingTypes';

const CATEGORIES: DrawingCategory[] = ['general', 'structural', 'electrical', 'plumbing', 'joinery'];

export default function UploadDrawingScreen() {
  const router = useRouter();
  const { createDrawing, isLoading: isDrawingLoading } = useDrawings();
  const { uploadFile, isUploading } = useStorage();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<DrawingCategory>('general');
  const [fileUri, setFileUri] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const handlePickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;
      
      const asset = result.assets[0];
      setFileUri(asset.uri);
      setFileName(asset.name);
      
      // Auto-fill name if empty
      if (!name) {
        setName(asset.name.replace(/\.[^/.]+$/, ''));
      }
    } catch (err) {
      Alert.alert('Error', 'Could not pick file');
    }
  };

  const handleSave = async () => {
    if (!name.trim()) return Alert.alert('Validation Error', 'Please enter a drawing name');
    if (!fileUri || !fileName) return Alert.alert('Validation Error', 'Please select a file');

    try {
      // 1. Upload to Supabase Storage
      const pathPrefix = `drawings/${Date.now()}_`;
      const uploadedUrl = await uploadFile(fileUri, 'drawings', pathPrefix);
      if (!uploadedUrl) throw new Error('File upload failed');

      // 2. Create DB record
      await createDrawing(name.trim(), category, description.trim(), uploadedUrl, fileName);

      Alert.alert('Success', 'Drawing uploaded successfully');
      router.back();
    } catch (err: any) {
      Alert.alert('Upload Failed', err.message);
    }
  };

  const isLoading = isDrawingLoading || isUploading;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} disabled={isLoading}>
          <Text style={styles.backText}>Cancel</Text>
        </TouchableOpacity>
        <Text style={[TextStyles.h2, styles.title]}>Upload Drawing</Text>
        <View style={{ width: 50 }} />
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>Drawing Name</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Ground Floor Plan"
          placeholderTextColor={Colors.textTertiary}
          value={name}
          onChangeText={setName}
          editable={!isLoading}
        />

        <Text style={styles.label}>Category</Text>
        <View style={styles.categoryRow}>
          {CATEGORIES.map(c => (
            <TouchableOpacity
              key={c}
              style={[styles.categoryBadge, category === c && styles.categoryBadgeActive]}
              onPress={() => setCategory(c)}
              disabled={isLoading}
            >
              <Text style={[styles.categoryText, category === c && styles.categoryTextActive]}>
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Description (Optional)</Text>
        <TextInput
          style={[styles.input, { height: 80 }]}
          placeholder="Notes about this drawing..."
          placeholderTextColor={Colors.textTertiary}
          value={description}
          onChangeText={setDescription}
          multiline
          editable={!isLoading}
        />

        <Text style={styles.label}>File (PDF or Image)</Text>
        <TouchableOpacity style={styles.filePicker} onPress={handlePickFile} disabled={isLoading}>
          <Text style={styles.filePickerText}>
            {fileName ? `📄 ${fileName}` : 'Tap to select a file...'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.saveBtn, isLoading && styles.saveBtnDisabled]} 
          onPress={handleSave}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color={Colors.textInverse} />
          ) : (
            <Text style={styles.saveBtnText}>Upload Drawing</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[4],
    paddingBottom: Spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
    backgroundColor: Colors.surface,
  },
  backText: {
    color: Colors.accent,
    fontSize: 16,
  },
  title: {
    color: Colors.textPrimary,
  },
  form: {
    padding: Spacing.screenPaddingH,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: Spacing[2],
    marginTop: Spacing[4],
  },
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderRadius: Radius.md,
    padding: Spacing[3],
    color: Colors.textPrimary,
    fontSize: 16,
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[2],
  },
  categoryBadge: {
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  categoryBadgeActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  categoryText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  categoryTextActive: {
    color: Colors.textInverse,
  },
  filePicker: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderStyle: 'dashed',
    borderRadius: Radius.md,
    padding: Spacing[6],
    alignItems: 'center',
  },
  filePickerText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '500',
  },
  saveBtn: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    height: Spacing.buttonHeight,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing[8],
  },
  saveBtnDisabled: {
    opacity: 0.7,
  },
  saveBtnText: {
    color: Colors.textInverse,
    fontSize: 16,
    fontWeight: '700',
  },
});
