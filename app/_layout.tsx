import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '../src/contexts/AuthContext';
import { Colors } from '../src/constants/theme';
import { useNetworkSync } from '../src/hooks/useNetworkSync';
import { CriticalAlertOverlay } from '../src/components/notifications/CriticalAlertOverlay';
import { WebAlertHost } from '../src/components/ui/WebAlertHost';
import { installWebAlertPolyfill } from '../src/lib/webAlert';

installWebAlertPolyfill();

function RootLayoutNav() {
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  
  // Initialize global network sync listener
  useNetworkSync();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      // Redirect to login if not authenticated
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      // Redirect to app if authenticated
      router.replace('/(app)');
    }
  }, [isAuthenticated, isLoading, segments, router]);

  return (
    <View style={styles.outerShell}>
      <View style={styles.innerShell}>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.background } }}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(app)" options={{ headerShown: false }} />
        </Stack>
      </View>
      {isAuthenticated && <CriticalAlertOverlay />}
      {Platform.OS === 'web' && <WebAlertHost />}
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  outerShell: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#09110E' : Colors.background,
    alignItems: 'center',
  },
  innerShell: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 768 : undefined,
    backgroundColor: Colors.background,
    ...(Platform.OS === 'web'
      ? {
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: Colors.surfaceBorder,
        }
      : null),
  },
});
