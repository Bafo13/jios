// ============================================================
// JIOS — Create Toolbox Talk (Supervisor)
// Supervisor publishes a daily toolbox talk that field staff
// must acknowledge during their daily startup sequence.
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, Radius, TextStyles } from '../../../../src/constants/theme';
import { useAttendance } from '../../../../src/hooks/useAttendance';
import { useProjects } from '../../../../src/hooks/useProjects';

const TOPIC_SUGGESTIONS = [
  'Working at Heights',
  'Electrical Safety',
  'Manual Handling',
  'Fire Safety & Emergency Procedures',
  'Chemical Handling & COSHH',
  'Housekeeping & Slips/Trips/Falls',
  'PPE Usage',
  'Tool Safety & Inspections',
  'Heat & Cold Stress',
  'Traffic Management on Site',
];

export default function CreateToolboxTalkScreen() {
  const router = useRouter();
  const { isLoading, createToolboxTalk } = useAttendance();
  const { fetchProjects } = useProjects();

  const [projects, setProjects] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [topic, setTopic] = useState('');
  const [content, setContent] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    fetchProjects().then((data: any[]) => {
      const list = (data ?? []).map((p: any) => ({ id: p.id, name: p.name }));
      setProjects(list);
      if (list.length === 1) setSelectedProjectId(list[0].id);
    });
  }, []);

  const handleSubmit = async () => {
    if (!selectedProjectId) {
      Alert.alert('Select a Project', 'Please select which project this talk applies to.');
      return;
    }
    if (!topic.trim()) {
      Alert.alert('Topic Required', 'Please enter a topic for the toolbox talk.');
      return;
    }
    if (!content.trim()) {
      Alert.alert('Content Required', 'Please enter the content of the toolbox talk.');
      return;
    }

    const result = await createToolboxTalk({
      projectId: selectedProjectId,
      topic: topic.trim(),
      content: content.trim(),
    });

    if (result) {
      Alert.alert('Published!', 'The toolbox talk has been published. Field staff will see it during today\'s startup.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } else {
      Alert.alert('Error', 'Failed to publish the toolbox talk. Please try again.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {/* Header */}
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Text style={styles.backBtnText}>‹ Back</Text>
      </TouchableOpacity>
      <Text style={styles.title}>Toolbox Talk</Text>
      <Text style={styles.subtitle}>
        Publish today's safety message. All field staff will need to read and acknowledge it before starting work.
      </Text>

      {/* Project Selector */}
      {projects.length > 1 && (
        <View style={styles.section}>
          <Text style={styles.label}>Project *</Text>
          {projects.map(p => (
            <TouchableOpacity
              key={p.id}
              style={[styles.projectChip, selectedProjectId === p.id && styles.projectChipSelected]}
              onPress={() => setSelectedProjectId(p.id)}
            >
              <Text style={[styles.projectChipText, selectedProjectId === p.id && styles.projectChipTextSelected]}>
                {p.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Topic */}
      <View style={styles.section}>
        <Text style={styles.label}>Topic *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Working at Heights"
          placeholderTextColor={Colors.textSecondary}
          value={topic}
          onChangeText={setTopic}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
        />
        {showSuggestions && (
          <View style={styles.suggestions}>
            {TOPIC_SUGGESTIONS.filter(s => s.toLowerCase().includes(topic.toLowerCase()) && s !== topic).map(s => (
              <TouchableOpacity key={s} style={styles.suggestionItem} onPress={() => { setTopic(s); setShowSuggestions(false); }}>
                <Text style={styles.suggestionText}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* Content */}
      <View style={styles.section}>
        <Text style={styles.label}>Safety Message *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Describe the key safety points field staff need to know today..."
          placeholderTextColor={Colors.textSecondary}
          value={content}
          onChangeText={setContent}
          multiline
          numberOfLines={8}
          textAlignVertical="top"
        />
      </View>

      {/* Today's date note */}
      <Text style={styles.dateNote}>
        📅 This talk will be visible to field staff today ({new Date().toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' })}).
      </Text>

      {/* Submit */}
      <TouchableOpacity
        style={[styles.submitBtn, isLoading && styles.submitBtnDisabled]}
        onPress={handleSubmit}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color={Colors.textInverse} />
        ) : (
          <Text style={styles.submitBtnText}>📢 Publish Toolbox Talk</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing[4],
    paddingTop: 60,
    paddingBottom: 40,
  },
  backBtn: {
    marginBottom: Spacing[4],
  },
  backBtnText: {
    ...TextStyles.body,
    color: Colors.accent,
    fontWeight: '600' as const,
  },
  title: {
    ...TextStyles.h1,
    color: Colors.textPrimary,
    marginBottom: Spacing[2],
  },
  subtitle: {
    ...TextStyles.body,
    color: Colors.textSecondary,
    marginBottom: Spacing[6],
    lineHeight: 22,
  },
  section: {
    marginBottom: Spacing[4],
  },
  label: {
    ...TextStyles.label,
    color: Colors.textSecondary,
    marginBottom: Spacing[2],
  },
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderRadius: Radius.md,
    padding: Spacing[4],
    color: Colors.textPrimary,
    ...TextStyles.body,
  },
  textArea: {
    minHeight: 160,
    lineHeight: 22,
  },
  suggestions: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderRadius: Radius.md,
    marginTop: 4,
    overflow: 'hidden',
  },
  suggestionItem: {
    padding: Spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  suggestionText: {
    ...TextStyles.body,
    color: Colors.textPrimary,
  },
  projectChip: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[2],
    marginBottom: Spacing[2],
  },
  projectChipSelected: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  projectChipText: {
    ...TextStyles.body,
    color: Colors.textPrimary,
  },
  projectChipTextSelected: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  dateNote: {
    ...TextStyles.caption,
    color: Colors.textSecondary,
    textAlign: 'center' as const,
    marginBottom: Spacing[4],
  },
  submitBtn: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    paddingVertical: Spacing[4],
    alignItems: 'center' as const,
  },
  submitBtnDisabled: {
    opacity: 0.5,
  },
  submitBtnText: {
    ...TextStyles.body,
    color: Colors.textInverse,
    fontWeight: '700' as const,
  },
});
