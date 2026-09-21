import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';
import { UserRoles, Colors } from '../../src/constants/theme';

export default function RoleRouter() {
  const { role, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    // Route to the appropriate role-based home screen based on JWT role claim
    switch (role) {
      case UserRoles.DIRECTOR:
        router.replace('/(app)/(director)');
        break;
      case UserRoles.SUPERVISOR:
        router.replace('/(app)/(supervisor)');
        break;
      case UserRoles.FIELD_STAFF:
        router.replace('/(app)/(field)');
        break;
      case UserRoles.FACTORY:
        router.replace('/(app)/(factory)');
        break;
      case UserRoles.DRIVER:
        router.replace('/(app)/(driver)');
        break;
      default:
        // Fallback for unexpected roles, just stay here or show an error
        break;
    }
  }, [role, isLoading, router]);

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color={Colors.accent} />
    </View>
  );
}
