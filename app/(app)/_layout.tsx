import { Tabs } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';
import { Colors, PermissionFlags } from '../../src/constants/theme';
import { ActivityIndicator, View } from 'react-native';

// Optional: you can add an icon set later if desired
// import { Ionicons } from '@expo/vector-icons';

export default function AppLayout() {
  const { hasP, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  // The role-adaptive tabs render dynamically based on permission flags
  // Note: the Director role bypasses all checks via `hasP()` and will see all tabs they need
  // For the actual tabs that appear per role, we can fine-tune this with `href: null` to hide tabs entirely

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.surfaceBorder,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: Colors.textTertiary,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          href: null, // Hides the router index from the tab bar
        }}
      />
      
      {/* 
        We are keeping these as simple placeholders for Sprint 1/2.
        A fully dynamic tab bar based on role is usually structured with specific routes for specific roles,
        but here we create one shared app space. The role router (index) directs them to their specific home.
      */}

      <Tabs.Screen
        name="(director)"
        options={{
          title: 'Command',
          href: hasP(PermissionFlags.P18) ? ('/(director)' as any) : null,
        }}
      />

      <Tabs.Screen
        name="(supervisor)"
        options={{
          title: 'Site',
          href: hasP(PermissionFlags.P01) && !hasP(PermissionFlags.P18) ? ('/(supervisor)' as any) : null,
        }}
      />

      <Tabs.Screen
        name="(field)"
        options={{
          title: 'Tasks',
          href: hasP(PermissionFlags.P02) && !hasP(PermissionFlags.P01) ? ('/(field)' as any) : null,
        }}
      />

      <Tabs.Screen
        name="(factory)"
        options={{
          title: 'Factory',
          href: hasP(PermissionFlags.P08) ? ('/(factory)' as any) : null,
        }}
      />

      <Tabs.Screen
        name="(driver)"
        options={{
          title: 'Delivery',
          href: hasP(PermissionFlags.P14) ? ('/(driver)' as any) : null,
        }}
      />
    </Tabs>
  );
}
