import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useDrawings } from '../../../../src/hooks/useDrawings';
import { useStorage } from '../../../../src/hooks/useStorage';
import type { Drawing, DrawingRevision } from '../../../../src/types/drawingTypes';

export default function DrawingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { fetchDrawings, addRevision, isLoading: isDrawingLoading } = useDrawings();
  const { uploadFile, isUploading } = useStorage();

  const [drawing, setDrawing] = useState<(Drawing & { drawing_revisions: DrawingRevision[] }) | null>(null);

  useEffect(() => {
    loadDrawing();
  }, [id]);

  const loadDrawing = async () => {
    // A more optimal approach is to fetch by ID, but since fetchDrawings fetches all we can just find it
    const all = await fetchDrawings();
    const found = all.find(d => d.id === id);
    if (found) setDrawing(found);
  };

  const handleUploadRevision = async () => {
    if (!drawing) return;

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;
      const asset = result.assets[0];

      // In a real app we'd show a modal to enter revision notes.
      // For now, we'll prompt or use a default.
      const revisionNote = `Revision ${drawing.current_revision + 1}`;

      const pathPrefix = `drawings/${Date.now()}_`;
      const uploadedUrl = await uploadFile(asset.uri, 'drawings', pathPrefix);
      if (!uploadedUrl) throw new Error('File upload failed');

      await addRevision(
        drawing.id,
        drawing.current_revision + 1,
        uploadedUrl,
        asset.name,
        revisionNote
      );

      Alert.alert('Success', 'New revision uploaded');
      loadDrawing(); // Reload
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const openFile = (url: string) => {
    Linking.openURL(url).catch(() => Alert.alert('Error', 'Could not open file'));
  };

  if (!drawing && isDrawingLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  if (!drawing) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={{ color: Colors.textSecondary }}>Drawing not found.</Text>
      </View>
    );
  }

  // Sort revisions descending
  const sortedRevisions = [...drawing.drawing_revisions].sort((a, b) => b.revision_number - a.revision_number);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={[TextStyles.h2, styles.title]} numberOfLines={1}>{drawing.name}</Text>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.infoCard}>
          <Text style={styles.label}>Category</Text>
          <Text style={styles.value}>{drawing.category.toUpperCase()}</Text>

          <Text style={styles.label}>Status</Text>
          <Text style={styles.value}>{drawing.status.toUpperCase()}</Text>

          {drawing.description && (
            <>
              <Text style={styles.label}>Description</Text>
              <Text style={styles.value}>{drawing.description}</Text>
            </>
          )}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={TextStyles.h3}>Revisions</Text>
          <TouchableOpacity 
            style={styles.newRevBtn}
            onPress={handleUploadRevision}
            disabled={isUploading}
          >
            {isUploading ? (
              <ActivityIndicator size="small" color={Colors.accent} />
            ) : (
              <Text style={styles.newRevBtnText}>+ New Rev</Text>
            )}
          </TouchableOpacity>
        </View>

        {sortedRevisions.map((rev) => (
          <TouchableOpacity 
            key={rev.id} 
            style={[styles.revCard, rev.is_current && styles.revCardCurrent]}
            onPress={() => openFile(rev.file_url)}
          >
            <View style={styles.revHeader}>
              <Text style={styles.revTitle}>Rev {rev.revision_number}</Text>
              {rev.is_current && (
                <View style={styles.currentBadge}>
                  <Text style={styles.currentBadgeText}>CURRENT</Text>
                </View>
              )}
            </View>
            <Text style={styles.fileName}>{rev.file_name}</Text>
            {rev.revision_note && (
              <Text style={styles.revNote}>Note: {rev.revision_note}</Text>
            )}
            <Text style={styles.date}>
              Uploaded {new Date(rev.uploaded_at).toLocaleDateString()}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    flex: 1,
    textAlign: 'center',
  },
  content: {
    padding: Spacing.screenPaddingH,
    gap: Spacing[4],
    paddingBottom: Spacing[10],
  },
  infoCard: {
    backgroundColor: Colors.surface,
    padding: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  label: {
    fontSize: 12,
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    fontWeight: '700',
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
    color: Colors.textPrimary,
    marginBottom: Spacing[3],
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing[2],
  },
  newRevBtn: {
    backgroundColor: Colors.accentSurface,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderRadius: Radius.full,
  },
  newRevBtnText: {
    color: Colors.accent,
    fontWeight: '700',
    fontSize: 14,
  },
  revCard: {
    backgroundColor: Colors.surface,
    padding: Spacing[4],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  revCardCurrent: {
    borderColor: Colors.accent,
    borderWidth: 2,
  },
  revHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing[2],
  },
  revTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  currentBadge: {
    backgroundColor: Colors.success,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  currentBadgeText: {
    color: Colors.textInverse,
    fontSize: 10,
    fontWeight: '800',
  },
  fileName: {
    fontSize: 14,
    color: Colors.accent,
    textDecorationLine: 'underline',
    marginBottom: Spacing[2],
  },
  revNote: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: Spacing[1],
  },
  date: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
});
