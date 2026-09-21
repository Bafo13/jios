import { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, Alert, RefreshControl
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../../src/constants/theme';
import { useAuth } from '../../../../src/hooks/useAuth';
import { supabase } from '../../../../src/lib/supabase';

interface AiLog {
  id: string;
  question_text: string;
  response_text: string | null;
  confidence_score: number | null;
  action_taken: string | null;
  source_cited: string | null;
  created_at: string;
  user_id: string;
  is_flagged?: boolean;
}

export default function AIConversationLogScreen() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<AiLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [flagged, setFlagged] = useState<Set<string>>(new Set());

  const load = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('ai_conversations')
        .select('*')
        .eq('org_id', user.org_id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setLogs(data as AiLog[]);
    } catch (err) {
      console.error('[AILog]', err);
    } finally {
      setIsLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { load(); }, [user]));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const handleFlag = (logId: string) => {
    Alert.alert(
      'Flag AI Response',
      'Mark this response as incorrect to improve future AI quality?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Flag as Incorrect',
          style: 'destructive',
          onPress: () => {
            setFlagged(prev => new Set([...prev, logId]));
            // In a real app this would write to a feedback table
          }
        }
      ]
    );
  };

  const getConfidenceColor = (score: number | null) => {
    if (!score) return Colors.textTertiary;
    if (score >= 0.85) return Colors.success;
    if (score >= 0.75) return Colors.warning;
    return Colors.error;
  };

  const renderLog = ({ item }: { item: AiLog }) => {
    const isFlagged = flagged.has(item.id);
    return (
      <View style={[styles.logCard, isFlagged && styles.logCardFlagged]}>
        <View style={styles.logHeader}>
          <Text style={styles.logTime}>
            {new Intl.DateTimeFormat('en-GB', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(item.created_at))}
          </Text>
          {item.confidence_score != null && (
            <Text style={[styles.confidence, { color: getConfidenceColor(item.confidence_score) }]}>
              {Math.round(item.confidence_score * 100)}% confidence
            </Text>
          )}
        </View>

        <Text style={styles.question}>Q: {item.question_text}</Text>

        {item.response_text && (
          <Text style={styles.response} numberOfLines={4}>A: {item.response_text}</Text>
        )}

        {item.source_cited && (
          <Text style={styles.source}>Source: {item.source_cited}</Text>
        )}

        {item.action_taken && item.action_taken !== 'none' && (
          <View style={styles.actionBadge}>
            <Text style={styles.actionBadgeText}>Action: {item.action_taken.replace('_', ' ')}</Text>
          </View>
        )}

        <View style={styles.logFooter}>
          {isFlagged ? (
            <Text style={styles.flaggedText}>⚑ Flagged as Incorrect</Text>
          ) : (
            <TouchableOpacity style={styles.flagBtn} onPress={() => handleFlag(item.id)}>
              <Text style={styles.flagBtnText}>Flag as Incorrect</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>AI Conversation Log</Text>
        <Text style={styles.subtitle}>{logs.length} conversations</Text>
      </View>

      {isLoading && !refreshing && logs.length === 0 ? (
        <ActivityIndicator style={{ marginTop: Spacing[10] }} color={Colors.accent} size="large" />
      ) : (
        <FlatList
          data={logs}
          keyExtractor={item => item.id}
          renderItem={renderLog}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
          ListEmptyComponent={<Text style={styles.emptyText}>No AI conversations yet.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[4],
    paddingBottom: Spacing[4],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  title: { ...TextStyles.h1, color: Colors.textPrimary },
  subtitle: { ...TextStyles.caption, color: Colors.textSecondary, marginTop: 2 },

  list: { padding: Spacing.screenPaddingH, gap: Spacing[4], paddingBottom: 100 },
  logCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing[4],
    gap: Spacing[2],
  },
  logCardFlagged: { borderColor: Colors.error, backgroundColor: Colors.errorSurface },
  logHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logTime: { ...TextStyles.caption, color: Colors.textTertiary },
  confidence: { ...TextStyles.caption, fontWeight: '700' },
  question: { ...TextStyles.body, color: Colors.textPrimary, fontWeight: '600', lineHeight: 22 },
  response: { ...TextStyles.body, color: Colors.textSecondary, lineHeight: 20 },
  source: { ...TextStyles.caption, color: Colors.accent, fontStyle: 'italic' },
  actionBadge: { alignSelf: 'flex-start', backgroundColor: Colors.accentSurface, paddingHorizontal: Spacing[2], paddingVertical: 2, borderRadius: Radius.sm },
  actionBadgeText: { ...TextStyles.caption, color: Colors.accent, fontWeight: '600' },
  logFooter: { borderTopWidth: 1, borderTopColor: Colors.surfaceBorder, paddingTop: Spacing[2] },
  flagBtn: { alignSelf: 'flex-start' },
  flagBtnText: { ...TextStyles.caption, color: Colors.error, fontWeight: '600' },
  flaggedText: { ...TextStyles.caption, color: Colors.error, fontWeight: '700' },
  emptyText: { ...TextStyles.body, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing[10] },
});
