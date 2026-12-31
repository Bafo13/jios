import { Tabs } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';
import { Colors, PermissionFlags } from '../../src/constants/theme';
import { ActivityIndicator, Text, View } from 'react-native';

function TabIcon({ emoji }: { emoji: string }) {
  return <Text style={{ fontSize: 18 }}>{emoji}</Text>;
}

export default function AppLayout() {
  const { hasP, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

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

      <Tabs.Screen
        name="(director)"
        options={{
          title: 'Command',
          href: hasP(PermissionFlags.P18) ? undefined : null,
          tabBarIcon: () => <TabIcon emoji="⌘" />,
        }}
      />

      <Tabs.Screen
        name="(supervisor)"
        options={{
          title: 'Site',
          href: hasP(PermissionFlags.P01) && !hasP(PermissionFlags.P18) ? undefined : null,
          tabBarIcon: () => <TabIcon emoji="🏗️" />,
        }}
      />

      <Tabs.Screen
        name="(field)"
        options={{
          title: 'Tasks',
          href: hasP(PermissionFlags.P02) && !hasP(PermissionFlags.P01) ? undefined : null,
          tabBarIcon: () => <TabIcon emoji="📋" />,
        }}
      />

      <Tabs.Screen
        name="(factory)"
        options={{
          title: 'Factory',
          href: hasP(PermissionFlags.P08) ? undefined : null,
          tabBarIcon: () => <TabIcon emoji="🏭" />,
        }}
      />

      <Tabs.Screen
        name="(driver)"
        options={{
          title: 'Delivery',
          href: hasP(PermissionFlags.P14) ? undefined : null,
          tabBarIcon: () => <TabIcon emoji="🚚" />,
        }}
      />

      <Tabs.Screen
        name="chat"
        options={{
          title: 'Chat',
          tabBarIcon: () => <TabIcon emoji="💬" />,
        }}
      />
    </Tabs>
  );
}
