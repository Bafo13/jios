import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useDrawings } from '../../../../src/hooks/useDrawings';
import type { Drawing, DrawingRevision } from '../../../../src/types/drawingTypes';

export default function DrawingsDashboard() {
  const router = useRouter();
  const { fetchDrawings, isLoading } = useDrawings();
  const [drawings, setDrawings] = useState<(Drawing & { drawing_revisions: DrawingRevision[] })[]>([]);

  useEffect(() => {
    loadDrawings();
  }, []);

  const loadDrawings = async () => {
    const data = await fetchDrawings();
    setDrawings(data);
  };

  const renderDrawing = ({ item }: { item: Drawing & { drawing_revisions: DrawingRevision[] } }) => {
    const currentRev = item.drawing_revisions.find(r => r.is_current) || item.drawing_revisions[0];

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => router.push(`/(app)/(director)/drawings/${item.id}`)}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{item.name}</Text>
          <View style={styles.revBadge}>
            <Text style={styles.revBadgeText}>Rev {item.current_revision}</Text>
          </View>
        </View>
        <Text style={styles.cardCategory}>{item.category.toUpperCase()}</Text>
        <Text style={styles.cardMeta}>
          Status: {item.status} • {item.drawing_revisions.length} revision(s)
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={[TextStyles.h1, styles.title]}>Drawing Manager</Text>
        <TouchableOpacity onPress={() => router.push('/(app)/(director)/drawings/upload')}>
          <Text style={styles.uploadText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={Colors.accent} style={{ marginTop: Spacing[8] }} />
      ) : (
        <FlatList
          data={drawings}
          keyExtractor={(item) => item.id}
          renderItem={renderDrawing}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>No drawings uploaded yet.</Text>
            </View>
          }
        />
      )}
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
    fontWeight: '600',
  },
  uploadText: {
    color: Colors.accent,
    fontSize: 16,
    fontWeight: '700',
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 20,
  },
  listContent: {
    padding: Spacing.screenPaddingH,
    gap: Spacing[4],
  },
  card: {
    backgroundColor: Colors.surface,
    padding: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing[1],
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textPrimary,
    flex: 1,
  },
  revBadge: {
    backgroundColor: Colors.accentSurface,
    paddingHorizontal: Spacing[2],
    paddingVertical: 2,
    borderRadius: Radius.sm,
    marginLeft: Spacing[2],
  },
  revBadgeText: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  cardCategory: {
    fontSize: 12,
    color: Colors.textTertiary,
    marginBottom: Spacing[2],
    fontWeight: '600',
  },
  cardMeta: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  emptyState: {
    padding: Spacing[8],
    alignItems: 'center',
  },
  emptyStateText: {
    color: Colors.textTertiary,
    fontSize: 16,
  },
});
