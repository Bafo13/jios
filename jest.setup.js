// Mock Expo Router
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({ id: 'mock-id' }),
  useSegments: () => ['(app)'],
}));

// Mock Supabase Auth
jest.mock('./src/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'mock-user-123', org_id: 'mock-org-123' },
    isAuthenticated: true,
    isLoading: false,
    profile: { role: 'director' }
  }),
}));

// Mock NetInfo
jest.mock('@react-native-community/netinfo', () => ({
  useNetInfo: () => ({ isConnected: true, isInternetReachable: true }),
  addEventListener: jest.fn(),
  fetch: () => Promise.resolve({ isConnected: true, isInternetReachable: true }),
}));

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
