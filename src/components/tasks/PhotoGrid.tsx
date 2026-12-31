// ============================================================
// JIOS — PhotoGrid Component
// Displays task completion photos in a responsive grid
// Supports full-screen view and side-by-side comparison mode
// ============================================================

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Modal,
  ScrollView,
  StatusBar,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius } from '../../constants/theme';

interface PhotoGridProps {
  photos: string[];
  referencePhoto?: string | null;   // Factory set-out reference for comparison
  showComparison?: boolean;
  onAddPhoto?: () => void;           // If set, shows + button
  maxPhotos?: number;
}

export function PhotoGrid({
  photos,
  referencePhoto,
  showComparison = false,
  onAddPhoto,
  maxPhotos = 10,
}: PhotoGridProps) {
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [comparisonMode, setComparisonMode] = useState(false);
  const { width: windowWidth } = useWindowDimensions();
  const containerWidth = Platform.OS === 'web' ? Math.min(windowWidth, 768) : windowWidth;
  const thumbSize = (containerWidth - Spacing.screenPaddingH * 2 - Spacing[3] * 2) / 3;

  const allPhotos = photos;

  return (
    <>
      {/* Comparison mode header */}
      {referencePhoto && showComparison && (
        <View style={styles.comparisonHeader}>
          <Text style={styles.comparisonLabel}>Completion Photo vs Factory Reference</Text>
          <TouchableOpacity onPress={() => setComparisonMode(true)}>
            <Text style={styles.compareBtn}>Compare ↔</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Photo grid */}
      <View style={styles.grid}>
        {allPhotos.map((uri, index) => (
          <TouchableOpacity
            key={index}
            onPress={() => setViewerIndex(index)}
            activeOpacity={0.85}
          >
            <Image
              source={{ uri }}
              style={[styles.thumb, { width: thumbSize, height: thumbSize }]}
              resizeMode="cover"
            />
            {index === 0 && referencePhoto && showComparison && (
              <View style={styles.completionBadge}>
                <Text style={styles.completionBadgeText}>Completion</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}

        {/* Add photo button */}
        {onAddPhoto && photos.length < maxPhotos && (
          <TouchableOpacity style={[styles.addBtn, { width: thumbSize, height: thumbSize }]} onPress={onAddPhoto}>
            <Text style={styles.addIcon}>📷</Text>
            <Text style={styles.addLabel}>Add</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Full-screen viewer */}
      <Modal visible={viewerIndex !== null} transparent animationType="fade">
        <SafeAreaView style={styles.viewer}>
          <StatusBar barStyle="light-content" />
          <View style={styles.viewerHeader}>
            <Text style={styles.viewerCounter}>
              {viewerIndex !== null ? viewerIndex + 1 : 1} / {allPhotos.length}
            </Text>
            <TouchableOpacity onPress={() => setViewerIndex(null)}>
              <Text style={styles.viewerClose}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: (viewerIndex ?? 0) * windowWidth, y: 0 }}
          >
            {allPhotos.map((uri, i) => (
              <View key={i} style={[styles.viewerPage, { width: windowWidth }]}>
                <Image source={{ uri }} style={[styles.viewerImage, { width: windowWidth }]} resizeMode="contain" />
              </View>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Side-by-side comparison modal */}
      <Modal visible={comparisonMode} transparent animationType="slide">
        <SafeAreaView style={styles.viewer}>
          <View style={styles.viewerHeader}>
            <Text style={styles.viewerCounter}>Side-by-Side Comparison</Text>
            <TouchableOpacity onPress={() => setComparisonMode(false)}>
              <Text style={styles.viewerClose}>✕</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.comparisonBody}>
            <View style={styles.comparisonSide}>
              <Text style={styles.comparisonSideLabel}>Completion Photo</Text>
              {photos[0] && (
                <Image source={{ uri: photos[0] }} style={styles.comparisonImage} resizeMode="contain" />
              )}
            </View>
            <View style={styles.comparisonDivider} />
            <View style={styles.comparisonSide}>
              <Text style={styles.comparisonSideLabel}>Factory Reference</Text>
              {referencePhoto && (
                <Image source={{ uri: referencePhoto }} style={styles.comparisonImage} resizeMode="contain" />
              )}
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  comparisonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing[2],
  },
  comparisonLabel: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  compareBtn: {
    fontSize: 13,
    color: Colors.accent,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[3],
  },
  thumb: {
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceElevated,
  },
  completionBadge: {
    position: 'absolute',
    bottom: Spacing[1],
    left: Spacing[1],
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: Radius.sm,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  completionBadgeText: {
    fontSize: 9,
    color: Colors.white,
    fontWeight: '600',
  },
  addBtn: {
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.surfaceBorder,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing[1],
    backgroundColor: Colors.surface,
  },
  addIcon: { fontSize: 22 },
  addLabel: { fontSize: 11, color: Colors.textTertiary, fontWeight: '600' },

  // Viewer
  viewer: {
    flex: 1,
    backgroundColor: '#000',
  },
  viewerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing[4],
  },
  viewerCounter: {
    fontSize: 14,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  viewerClose: {
    fontSize: 20,
    color: Colors.textPrimary,
    padding: Spacing[1],
  },
  viewerPage: {
    flex: 1,
    justifyContent: 'center',
  },
  viewerImage: {
    height: '100%',
  },

  // Comparison
  comparisonBody: {
    flex: 1,
    flexDirection: 'row',
    padding: Spacing[2],
  },
  comparisonSide: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing[2],
  },
  comparisonSideLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  comparisonImage: {
    flex: 1,
    width: '100%',
    borderRadius: Radius.md,
  },
  comparisonDivider: {
    width: 1,
    backgroundColor: Colors.surfaceBorder,
    marginHorizontal: Spacing[2],
  },
});
