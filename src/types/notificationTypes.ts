export type NotificationLevel = 1 | 2 | 3 | 4;

export interface AppNotification {
  id: string;
  org_id: string;
  user_id: string;
  level: NotificationLevel;
  event_type: string;
  title: string;
  body: string;
  data: Record<string, any>;
  is_read: boolean;
  acknowledged_at: string | null;
  escalated_at: string | null;
  created_at: string;
}

export interface UserDevice {
  id: string;
  user_id: string;
  push_token: string;
  platform: 'ios' | 'android' | 'web';
  last_active_at: string;
}

export const NOTIFICATION_LEVEL_COLORS: Record<NotificationLevel, string> = {
  1: '#6B7280', // Info
  2: '#3B82F6', // Warning/Standard
  3: '#F59E0B', // Important (Requires Ack)
  4: '#EF4444', // Critical (Immediate Ack)
};
