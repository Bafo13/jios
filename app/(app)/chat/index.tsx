import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../../src/constants/theme';
import { useChat } from '../../../src/hooks/useChat';
import type { ChatChannel } from '../../../src/types/chatTypes';

export default function ChatInboxScreen() {
  const router = useRouter();
  const { channels, isLoading, fetchChannels } = useChat();

  useFocusEffect(
    useCallback(() => {
      fetchChannels();
    }, [fetchChannels])
  );

  const renderChannel = ({ item }: { item: ChatChannel }) => (
    <TouchableOpacity 
      style={styles.channelItem} 
      onPress={() => router.push(`/(app)/chat/${item.id}` as any)}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {item.type === 'project' ? '🏗️' : item.type === 'group' ? '👥' : '👤'}
        </Text>
      </View>
      <View style={styles.channelInfo}>
        <Text style={styles.channelName}>
          {item.name || (item.type === 'direct' ? 'Direct Message' : 'Group Chat')}
        </Text>
        <Text style={styles.channelMeta}>
          {item.type === 'project' ? 'Project Chat' : 'Active Conversation'}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[TextStyles.h1, styles.title]}>Messages</Text>
        <TouchableOpacity 
          style={styles.newChatBtn}
          onPress={() => router.push('/(app)/chat/new' as any)}
        >
          <Text style={styles.newChatText}>+ New Chat</Text>
        </TouchableOpacity>
      </View>

      {isLoading && channels.length === 0 ? (
        <ActivityIndicator style={{ marginTop: Spacing[10] }} color={Colors.accent} size="large" />
      ) : (
        <FlatList
          data={channels}
          keyExtractor={(item) => item.id}
          renderItem={renderChannel}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No active chats. Start a new conversation!</Text>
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
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  title: {
    color: Colors.textPrimary,
  },
  newChatBtn: {
    backgroundColor: Colors.accentSurface,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderRadius: Radius.sm,
  },
  newChatText: {
    ...TextStyles.body,
    color: Colors.accent,
    fontWeight: '700',
  },
  list: {
    paddingTop: Spacing[2],
  },
  channelItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing[4],
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing[4],
  },
  avatarText: {
    fontSize: 24,
  },
  channelInfo: {
    flex: 1,
  },
  channelName: {
    ...TextStyles.h3,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  channelMeta: {
    ...TextStyles.caption,
    color: Colors.textSecondary,
  },
  emptyText: {
    ...TextStyles.body,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginTop: Spacing[10],
  }
});
