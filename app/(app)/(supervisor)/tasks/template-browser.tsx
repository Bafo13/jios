// ============================================================
// JIOS — D33: Template Browser
// Browse pre-built task templates by service type
// Already-created tasks appear greyed out (no duplication)
// Multi-select for batch assignment flow
// ============================================================

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Colors, Spacing, Radius, TextStyles } from '../../../../src/constants/theme';

// Real data replaces SAMPLE_TEMPLATES
import { useTemplates } from '../../../../src/hooks/useTemplates';
import type { TemplateType } from '../../../../src/types/reportTypes';

interface LegacyTemplate {
  id: string;
  name: string;
  estimated_hours?: number;
  is_universal?: boolean;
}

export default function TemplateBrowserScreen() {
  const router = useRouter();
  const { projectId, existingTaskNames } = useLocalSearchParams<{
    projectId?: string;
    existingTaskNames?: string;  // JSON-encoded string[]
  }>();

  const { fetchTemplates, isLoading } = useTemplates();
  const [allTasks, setAllTasks] = useState<LegacyTemplate[]>([]);

  useFocusEffect(useCallback(() => {
    (async () => {
      const data = await fetchTemplates();
      // Map new Template format to LegacyTemplate format expected by this screen
      const mapped = data.map(t => ({
        id: t.id,
        name: t.name,
        estimated_hours: 1,
        is_universal: t.is_public
      }));
      setAllTasks(mapped);
    })();
  }, [fetchTemplates]));

  const [selected, setSelected] = useState<string[]>([]);
  const existingNames: string[] = existingTaskNames
    ? JSON.parse(existingTaskNames)
    : [];

  const isExisting = (name: string) =>
    existingNames.some((n) => n.toLowerCase() === name.toLowerCase());

  const toggleSelect = (id: string, name: string) => {
    if (isExisting(name)) return;  // Cannot select already-existing tasks
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handleBatchAssign = () => {
    const selectedTemplates = allTasks.filter((t) => selected.includes(t.id));
    router.push({
      pathname: '/(app)/(supervisor)/tasks/batch-assign',
      params: {
        projectId: projectId ?? '',
        templateData: JSON.stringify(selectedTemplates),
      },
    });
  };

  const handleSingleCreate = (template: LegacyTemplate) => {
    router.push({
      pathname: '/(app)/(supervisor)/tasks/create',
      params: {
        projectId: projectId ?? '',
        prefillName: template.name,
        prefillHours: String(template.estimated_hours ?? 1),
      },
    });
  };

  const renderItem = ({ item }: { item: LegacyTemplate }) => {
    const alreadyExists = isExisting(item.name);
    const isSelected = selected.includes(item.id);

    return (
      <TouchableOpacity
        style={[
          styles.templateItem,
          isSelected && styles.templateItemSelected,
          alreadyExists && styles.templateItemDisabled,
        ]}
        onPress={() => toggleSelect(item.id, item.name)}
        onLongPress={() => !alreadyExists && handleSingleCreate(item)}
        activeOpacity={alreadyExists ? 1 : 0.75}
      >
        {/* Selection checkbox */}
        <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
          {isSelected && <Text style={styles.checkmark}>✓</Text>}
        </View>

        {/* Template info */}
        <View style={styles.templateInfo}>
          <View style={styles.templateNameRow}>
            <Text style={[styles.templateName, alreadyExists && styles.templateNameDisabled]}>
              {item.name}
            </Text>
            {item.is_universal && (
              <View style={styles.universalBadge}>
                <Text style={styles.universalText}>Universal</Text>
              </View>
            )}
          </View>
          <Text style={styles.templateMeta}>~{item.estimated_hours ?? 1}h estimated</Text>
          {alreadyExists && (
            <Text style={styles.existingLabel}>✅ Already created</Text>
          )}
        </View>

        {/* Single create arrow */}
        {!alreadyExists && (
          <TouchableOpacity
            style={styles.singleCreateBtn}
            onPress={() => handleSingleCreate(item)}
          >
            <Text style={styles.singleCreateText}>Create →</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Template Browser</Text>
        <View style={styles.headerRight} />
      </View>

      {/* ── Hint ── */}
      <View style={styles.hint}>
        <Text style={styles.hintText}>
          🔵 Tap to select multiple · Long-press to create individually
        </Text>
      </View>

      {/* ── List ── */}
      {isLoading ? (
        <ActivityIndicator size="large" color={Colors.accent} style={{ marginTop: Spacing[8] }} />
      ) : (
        <FlatList
          data={allTasks}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Text style={styles.sectionHeader}>Site & Interiors Tasks</Text>
          }
        />
      )}

      {/* ── Batch assign bar ── */}
      {selected.length > 0 && (
        <View style={styles.batchBar}>
          <Text style={styles.batchCount}>{selected.length} selected</Text>
          <TouchableOpacity style={styles.batchBtn} onPress={handleBatchAssign}>
            <Text style={styles.batchBtnText}>Assign All →</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: Spacing.safeAreaTop,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingVertical: Spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  backText: { fontSize: 15, color: Colors.accent },
  title: { ...TextStyles.h3, color: Colors.textPrimary },
  headerRight: { width: 60 },

  hint: {
    paddingHorizontal: Spacing.screenPaddingH,
    paddingVertical: Spacing[2],
    backgroundColor: Colors.infoSurface,
  },
  hintText: { fontSize: 12, color: Colors.info },

  sectionHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing[3],
    marginTop: Spacing[4],
  },

  list: {
    paddingHorizontal: Spacing.screenPaddingH,
    paddingBottom: 120,
  },
  templateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing[3],
    marginBottom: Spacing[2],
    gap: Spacing[3],
  },
  templateItemSelected: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentMuted,
  },
  templateItemDisabled: {
    opacity: 0.5,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: Radius.sm,
    borderWidth: 2,
    borderColor: Colors.surfaceBorder,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  checkboxSelected: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  checkmark: { color: Colors.textInverse, fontSize: 14, fontWeight: '800' },
  templateInfo: { flex: 1 },
  templateNameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  templateName: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary, flex: 1 },
  templateNameDisabled: { color: Colors.textTertiary },
  universalBadge: {
    backgroundColor: Colors.warningSurface,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[2],
    paddingVertical: 2,
  },
  universalText: { fontSize: 10, fontWeight: '700', color: Colors.warning },
  templateMeta: { fontSize: 12, color: Colors.textTertiary, marginTop: 2 },
  existingLabel: { fontSize: 12, color: Colors.success, fontWeight: '600', marginTop: 2 },
  singleCreateBtn: {
    paddingVertical: Spacing[1],
  },
  singleCreateText: { fontSize: 13, color: Colors.accent, fontWeight: '600' },

  batchBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.screenPaddingH,
    paddingVertical: Spacing[4],
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
  },
  batchCount: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  batchBtn: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[3],
  },
  batchBtnText: { fontSize: 15, fontWeight: '700', color: Colors.textInverse },
});
