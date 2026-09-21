// ============================================================
// JIOS — useChat Hook
// Data fetching, mutations, and real-time subscriptions for Chat
// ============================================================

import { useState, useCallback, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { ChatChannel, ChatMessage, ChatMessageType } from '../types/chatTypes';

export function useChat(channelId?: string) {
  const { user } = useAuth();
  const [channels, setChannels] = useState<ChatChannel[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch all channels the user is part of
  const fetchChannels = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('chat_channels')
        .select('*')
        .contains('participants', [user.id])
        .order('updated_at', { ascending: false });

      if (error) throw error;
      setChannels(data as ChatChannel[]);
    } catch (err: any) {
      console.error('[useChat] fetchChannels error:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Fetch messages for a specific channel
  const fetchMessages = useCallback(async (cId: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .select(`
          *,
          profiles:sender_id (id, first_name, last_name, role)
        `)
        .eq('channel_id', cId)
        .is('deleted_at', null)
        .order('created_at', { ascending: true }); // older first for chat view

      if (error) throw error;
      setMessages(data as any);
    } catch (err: any) {
      console.error('[useChat] fetchMessages error:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Send a text or voice message
  const sendMessage = useCallback(async (
    cId: string, 
    content: string, 
    type: ChatMessageType = 'text', 
    fileUrl: string | null = null,
    aiMetadata: any = null
  ) => {
    if (!user) return null;
    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .insert({
          channel_id: cId,
          sender_id: user.id, // For system/AI, we might need a different approach, but this handles user sends
          message_type: type,
          content,
          file_url: fileUrl,
          ai_metadata: aiMetadata
        })
        .select(`*, profiles:sender_id (id, first_name, last_name, role)`)
        .single();

      if (error) throw error;
      
      // Update channel updated_at
      await supabase
        .from('chat_channels')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', cId);

      // Optimistic update
      setMessages(prev => [...prev, data as any]);
      
      return data as ChatMessage;
    } catch (err: any) {
      console.error('[useChat] sendMessage error:', err);
      setError(err.message);
      return null;
    }
  }, [user]);

  // Subscribe to real-time messages for the active channel
  useEffect(() => {
    if (!channelId) return;

    fetchMessages(channelId);

    const subscription = supabase
      .channel(`chat_messages_${channelId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `channel_id=eq.${channelId}`,
        },
        (payload) => {
          // In a real app we'd fetch the joined profile or rely on caching
          // For now, re-fetch all to get relations simply, or optimistic append
          fetchMessages(channelId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [channelId, fetchMessages]);

  return {
    channels,
    messages,
    isLoading,
    error,
    fetchChannels,
    fetchMessages,
    sendMessage
  };
}
