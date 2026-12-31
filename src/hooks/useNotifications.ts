import { useState, useEffect, useCallback } from 'react';
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { AppNotification } from '../types/notificationTypes';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export function useNotifications() {
  const { user } = useAuth();
  const [expoPushToken, setExpoPushToken] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [criticalAlerts, setCriticalAlerts] = useState<AppNotification[]>([]);

  // Request permissions & get token (native push only; web uses Realtime critical alert overlay)
  const registerForPushNotificationsAsync = async () => {
    if (Platform.OS === 'web') return undefined;

    let token;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') {
        console.log('Failed to get push token for push notification!');
        return;
      }
      try {
        const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
        token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
      } catch (e) {
        console.error(e);
      }
    }

    return token;
  };

  // Sync token to DB
  useEffect(() => {
    if (!user) return;
    registerForPushNotificationsAsync().then(async (token) => {
      if (token) {
        setExpoPushToken(token);
        const { error } = await supabase.from('user_devices').upsert(
          { user_id: user.id, push_token: token, platform: Platform.OS, last_active_at: new Date().toISOString() },
          { onConflict: 'user_id,push_token' }
        );
        if (error) console.error('Error saving device token:', error);
      }
    });
  }, [user]);

  // Load unread and critical alerts
  const loadNotifications = useCallback(async () => {
    if (!user) return;
    const { count } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
    
    setUnreadCount(count || 0);

    const { data: criticalData } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .in('level', [3, 4])
      .is('acknowledged_at', null)
      .order('created_at', { ascending: false });

    setCriticalAlerts(criticalData || []);
  }, [user]);

  // Subscribe to changes
  useEffect(() => {
    if (!user) return;
    loadNotifications();

    const channel = supabase.channel('public:notifications')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, () => {
        loadNotifications();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, loadNotifications]);

  const acknowledge = async (notificationId: string) => {
    await supabase.from('notifications').update({ acknowledged_at: new Date().toISOString(), is_read: true }).eq('id', notificationId);
  };

  const markRead = async (notificationId: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', notificationId);
  };

  return { expoPushToken, unreadCount, criticalAlerts, acknowledge, markRead, reload: loadNotifications };
}
