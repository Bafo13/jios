import { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../src/constants/theme';
import { useChat } from '../../../src/hooks/useChat';
import { useAuth } from '../../../src/hooks/useAuth';
import { useAI } from '../../../src/hooks/useAI';
import { useAudio } from '../../../src/hooks/useAudio';
import type { ChatMessage } from '../../../src/types/chatTypes';

export default function ChatRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  
  const { messages, isLoading, sendMessage } = useChat(id);
  const { isGenerating, askClaude } = useAI();
  const { isRecording, startRecording, stopRecording, playAudio, stopAudio, isPlaying, activePlayUrl } = useAudio();

  const [inputText, setInputText] = useState('');
  const flatListRef = useRef<FlatList>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages.length, isGenerating]);

  const handleSendText = async () => {
    if (!inputText.trim()) return;

    const text = inputText.trim();
    setInputText('');

    // 1. Send user message
    await sendMessage(id, text, 'text');

    // 2. Check if AI is mentioned
    if (text.toLowerCase().includes('@ai') || text.toLowerCase().includes('claude')) {
      const aiQuestion = text.replace(/@ai/i, '').trim();
      const aiResponse = await askClaude(aiQuestion);
      
      if (aiResponse) {
        await sendMessage(
          id, 
          aiResponse.text, 
          'ai_response', 
          null, 
          { 
            confidence: aiResponse.confidence, 
            action: aiResponse.actionTaken, 
            source: aiResponse.sourceCited 
          }
        );
      }
    }
  };

  const handleVoiceNote = async () => {
    if (isRecording) {
      const url = await stopRecording();
      if (url) {
        await sendMessage(id, 'Voice Note', 'voice', url);
      }
    } else {
      await startRecording();
    }
  };

  const togglePlayback = (url: string | null) => {
    if (!url) return;
    if (isPlaying && activePlayUrl === url) {
      stopAudio();
    } else {
      playAudio(url);
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isMe = item.sender_id === user?.id;
    const isSystem = item.message_type === 'system';
    const isAI = item.message_type === 'ai_response' || item.message_type === 'ai_prompt';

    if (isSystem) {
      return (
        <View style={styles.systemMsgContainer}>
          <Text style={styles.systemMsgText}>{item.content}</Text>
        </View>
      );
    }

    if (isAI) {
      return (
        <View style={styles.aiMsgContainer}>
          <View style={styles.aiAvatar}><Text>🤖</Text></View>
          <View style={styles.aiBubble}>
            <Text style={styles.aiName}>JIOS Assistant</Text>
            <Text style={styles.aiContent}>{item.content}</Text>
            {item.ai_metadata?.source && (
              <Text style={styles.aiSource}>Source: {item.ai_metadata.source}</Text>
            )}
            {item.ai_metadata?.confidence && item.ai_metadata.confidence < 0.75 && (
              <Text style={styles.aiWarning}>⚠️ Low Confidence - Escalated</Text>
            )}
          </View>
        </View>
      );
    }

    return (
      <View style={[styles.msgContainer, isMe ? styles.msgMe : styles.msgThem]}>
        {!isMe && (
          <Text style={styles.senderName}>
            {item.profiles?.first_name} {item.profiles?.last_name}
          </Text>
        )}
        
        <View style={[styles.msgBubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
          {item.message_type === 'voice' ? (
            <TouchableOpacity 
              style={styles.voiceBtn}
              onPress={() => togglePlayback(item.file_url)}
            >
              <Text style={styles.voiceBtnText}>
                {isPlaying && activePlayUrl === item.file_url ? '⏹️ Stop' : '▶️ Play Voice Note'}
              </Text>
            </TouchableOpacity>
          ) : (
            <Text style={[styles.msgContent, isMe ? styles.textMe : styles.textThem]}>
              {item.content}
            </Text>
          )}
        </View>
        <Text style={styles.msgTime}>
          {new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date(item.created_at))}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90} // Adjust based on header
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Chat</Text>
        <View style={{ width: 50 }} />
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.list}
        ListFooterComponent={
          isGenerating ? (
            <View style={styles.aiMsgContainer}>
              <View style={styles.aiAvatar}><Text>🤖</Text></View>
              <View style={[styles.aiBubble, { backgroundColor: 'transparent' }]}>
                <Text style={styles.aiName}>JIOS Assistant is typing...</Text>
                <ActivityIndicator color={Colors.accent} size="small" style={{ alignSelf: 'flex-start', marginTop: 4 }} />
              </View>
            </View>
          ) : null
        }
      />

      <View style={styles.inputBar}>
        <TextInput
          style={styles.textInput}
          placeholder="Message or type @AI..."
          placeholderTextColor={Colors.textTertiary}
          value={inputText}
          onChangeText={setInputText}
          multiline
        />
        {inputText.trim().length > 0 ? (
          <TouchableOpacity style={styles.sendBtn} onPress={handleSendText}>
            <Text style={styles.sendBtnText}>Send</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={[styles.micBtn, isRecording && styles.micBtnActive]} 
            onPress={handleVoiceNote}
          >
            <Text style={styles.micIcon}>{isRecording ? '⏹️' : '🎙️'}</Text>
          </TouchableOpacity>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[2],
    paddingBottom: Spacing[4],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  backBtn: { paddingVertical: Spacing[2] },
  backText: { ...TextStyles.body, color: Colors.accent },
  title: { ...TextStyles.h3, color: Colors.textPrimary },
  
  list: { padding: Spacing.screenPaddingH, gap: Spacing[3], paddingBottom: Spacing[6] },
  
  systemMsgContainer: { alignItems: 'center', marginVertical: Spacing[4] },
  systemMsgText: { ...TextStyles.caption, color: Colors.textTertiary },
  
  aiMsgContainer: { flexDirection: 'row', marginVertical: Spacing[2], maxWidth: '85%' },
  aiAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.accentSurface, justifyContent: 'center', alignItems: 'center', marginRight: Spacing[2], alignSelf: 'flex-end' },
  aiBubble: { backgroundColor: Colors.surfaceElevated, padding: Spacing[3], borderRadius: Radius.md, borderBottomLeftRadius: 2 },
  aiName: { ...TextStyles.caption, color: Colors.accent, fontWeight: '700', marginBottom: 2 },
  aiContent: { ...TextStyles.body, color: Colors.textPrimary },
  aiSource: { ...TextStyles.caption, color: Colors.textTertiary, marginTop: Spacing[2], fontStyle: 'italic' },
  aiWarning: { ...TextStyles.caption, color: Colors.error, marginTop: Spacing[1], fontWeight: '600' },
  
  msgContainer: { maxWidth: '80%', marginVertical: Spacing[1] },
  msgMe: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  msgThem: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  senderName: { ...TextStyles.caption, color: Colors.textSecondary, marginBottom: 2, marginLeft: 2 },
  msgBubble: { padding: Spacing[3], borderRadius: Radius.md },
  bubbleMe: { backgroundColor: Colors.accent, borderBottomRightRadius: 2 },
  bubbleThem: { backgroundColor: Colors.surface, borderBottomLeftRadius: 2, borderWidth: 1, borderColor: Colors.surfaceBorder },
  msgContent: { ...TextStyles.body },
  textMe: { color: Colors.textInverse },
  textThem: { color: Colors.textPrimary },
  msgTime: { ...TextStyles.caption, color: Colors.textTertiary, marginTop: 2, fontSize: 10 },
  
  voiceBtn: { flexDirection: 'row', alignItems: 'center', padding: Spacing[1] },
  voiceBtnText: { ...TextStyles.body, fontWeight: '600', color: Colors.textPrimary },
  
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: Spacing.screenPaddingH,
    paddingVertical: Spacing[3],
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
    paddingBottom: Spacing.safeAreaBottom > 0 ? Spacing.safeAreaBottom : Spacing[4],
  },
  textInput: {
    flex: 1,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderRadius: 20,
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[3],
    paddingBottom: Spacing[3],
    maxHeight: 120,
    minHeight: 40,
    color: Colors.textPrimary,
    ...TextStyles.body,
  },
  sendBtn: {
    marginLeft: Spacing[3],
    marginBottom: 4,
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
    borderRadius: 20,
  },
  sendBtnText: { ...TextStyles.body, color: Colors.textInverse, fontWeight: '700' },
  micBtn: {
    marginLeft: Spacing[3],
    marginBottom: 4,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  micBtnActive: { backgroundColor: Colors.errorSurface },
  micIcon: { fontSize: 20 },
});
