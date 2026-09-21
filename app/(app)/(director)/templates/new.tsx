import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Switch, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useTemplates } from '../../../../src/hooks/useTemplates';
import type { TemplateType } from '../../../../src/types/reportTypes';

const TYPES: { value: TemplateType; label: string }[] = [
  { value: 'checklist', label: 'Quality Checklist' },
  { value: 'task', label: 'Standard Task' },
  { value: 'snag', label: 'Snag Report' },
  { value: 'material', label: 'Material Request' },
];

export default function NewTemplateScreen() {
  const router = useRouter();
  const { saveTemplate } = useTemplates();

  const [name, setName] = useState('');
  const [type, setType] = useState<TemplateType>('checklist');
  const [isPublic, setIsPublic] = useState(true);
  const [items, setItems] = useState<string[]>(['']);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter a template name.');
      return;
    }
    const cleanItems = items.filter(i => i.trim());
    if (cleanItems.length === 0) {
      Alert.alert('Required', 'Please add at least one item to the template content.');
      return;
    }

    setIsSaving(true);
    const result = await saveTemplate({
      name,
      type,
      is_public: isPublic,
      content: { items: cleanItems }
    });
    setIsSaving(false);

    if (result) {
      Alert.alert('Success', 'Template saved successfully.', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    }
  };

  const updateItem = (idx: number, val: string) => {
    setItems(prev => prev.map((item, i) => i === idx ? val : item));
  };
  const addItem = () => setItems(prev => [...prev, '']);
  const removeItem = (idx: number) => {
    if (items.length > 1) {
      setItems(prev => prev.filter((_, i) => i !== idx));
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.pageTitle}>New Template</Text>

        <View style={styles.section}>
          <Text style={styles.label}>Template Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Drywall QA Checklist"
            placeholderTextColor={Colors.textTertiary}
            value={name}
            onChangeText={setName}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Template Type</Text>
          <View style={styles.typeGrid}>
            {TYPES.map(t => (
              <TouchableOpacity
                key={t.value}
                style={[styles.typeBtn, type === t.value && styles.typeBtnActive]}
                onPress={() => setType(t.value)}
              >
                <Text style={[styles.typeBtnText, type === t.value && styles.typeBtnTextActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={[styles.section, styles.rowBetween]}>
          <View>
            <Text style={styles.label}>Org-wide Public</Text>
            <Text style={styles.helperText}>Make visible to all managers in the org.</Text>
          </View>
          <Switch
            value={isPublic}
            onValueChange={setIsPublic}
            trackColor={{ false: Colors.surfaceBorder, true: Colors.accent }}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Template Content (Items)</Text>
          {items.map((item, idx) => (
            <View key={idx} style={styles.itemRow}>
              <TextInput
                style={[styles.input, styles.flexInput]}
                placeholder={`Item ${idx + 1}...`}
                placeholderTextColor={Colors.textTertiary}
                value={item}
                onChangeText={(val) => updateItem(idx, val)}
              />
              <TouchableOpacity style={styles.removeBtn} onPress={() => removeItem(idx)}>
                <Text style={styles.removeBtnText}>×</Text>
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity style={styles.addBtn} onPress={addItem}>
            <Text style={styles.addBtnText}>+ Add Item</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={isSaving}>
          {isSaving ? <ActivityIndicator color={Colors.textInverse} /> : <Text style={styles.saveBtnText}>Save Template</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { padding: Spacing.screenPaddingH, paddingBottom: 40 },
  pageTitle: { ...TextStyles.h1, color: Colors.textPrimary, marginBottom: Spacing[6], marginTop: Spacing[4] },
  
  section: { marginBottom: Spacing[5] },
  label: { ...TextStyles.h3, color: Colors.textPrimary, marginBottom: Spacing[2] },
  helperText: { ...TextStyles.caption, color: Colors.textSecondary },
  
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  
  input: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.surfaceBorder, borderRadius: Radius.sm, padding: Spacing[4], color: Colors.textPrimary, ...TextStyles.body },
  
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2] },
  typeBtn: { paddingHorizontal: Spacing[4], paddingVertical: Spacing[3], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.surfaceBorder, backgroundColor: Colors.surface },
  typeBtnActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  typeBtnText: { ...TextStyles.body, color: Colors.textPrimary },
  typeBtnTextActive: { color: Colors.textInverse, fontWeight: '700' },

  itemRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginBottom: Spacing[2] },
  flexInput: { flex: 1 },
  removeBtn: { padding: Spacing[4], backgroundColor: Colors.errorSurface, borderRadius: Radius.sm, justifyContent: 'center', alignItems: 'center' },
  removeBtnText: { color: Colors.error, fontSize: 20, fontWeight: '700', lineHeight: 20 },

  addBtn: { padding: Spacing[3], alignItems: 'center', marginTop: Spacing[2] },
  addBtnText: { ...TextStyles.body, color: Colors.accent, fontWeight: '600' },

  footer: { padding: Spacing.screenPaddingH, paddingBottom: Spacing.safeAreaBottom + Spacing[4], backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.surfaceBorder },
  saveBtn: { backgroundColor: Colors.accent, paddingVertical: Spacing[4], borderRadius: Radius.md, alignItems: 'center' },
  saveBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
});
