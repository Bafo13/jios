import { renderHook, act } from '@testing-library/react-native';
import { useNotifications } from '../../src/hooks/useNotifications';
import { supabase } from '../../src/lib/supabase';

// Mock expo modules
jest.mock('expo-device', () => ({ isDevice: true }));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  getExpoPushTokenAsync: jest.fn().mockResolvedValue({ data: 'ExponentPushToken[mock]' }),
  setNotificationChannelAsync: jest.fn(),
  AndroidImportance: { MAX: 5 }
}));
jest.mock('expo-constants', () => ({
  expoConfig: { extra: { eas: { projectId: 'mock-proj' } } }
}));

// Mock Supabase
jest.mock('../../src/lib/supabase', () => ({
  supabase: {
    from: jest.fn().mockReturnValue({
      upsert: jest.fn().mockResolvedValue({ error: null }),
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({ count: 5 }), // For unread count
          in: jest.fn().mockReturnValue({
            is: jest.fn().mockReturnValue({
              order: jest.fn().mockResolvedValue({ data: [{ id: '1', level: 4 }] })
            })
          })
        })
      })
    }),
    channel: jest.fn().mockReturnValue({
      on: jest.fn().mockReturnThis(),
      subscribe: jest.fn()
    }),
    removeChannel: jest.fn()
  }
}));

describe('useNotifications Hook', () => {
  it('loads notifications and critical alerts on mount', async () => {
    const { result } = renderHook(() => useNotifications());

    // Wait for the useEffects to run
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.unreadCount).toBe(5);
    expect(result.current.criticalAlerts.length).toBe(1);
    expect(result.current.expoPushToken).toBe('ExponentPushToken[mock]');
  });
});
