import { useEffect } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';
import { UserRoles, Colors, Spacing, Radius, TextStyles } from '../../src/constants/theme';

export default function RoleRouter() {
  const { role, isLoading, signOut } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    // Route to the appropriate role-based home screen based on JWT/profile role claim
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
        break;
    }
  }, [role, isLoading, router]);

  if (!isLoading && !role) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center', padding: Spacing[6] }}>
        <Text style={[TextStyles.h2, { color: Colors.textPrimary, marginBottom: Spacing[2] }]}>Account Role Not Set</Text>
        <Text style={[TextStyles.body, { color: Colors.textSecondary, textAlign: 'center', marginBottom: Spacing[6] }]}>
          Your profile does not have an assigned role yet. Please contact your administrator or sign out.
        </Text>
        <TouchableOpacity
          onPress={signOut}
          style={{ backgroundColor: Colors.accent, paddingHorizontal: Spacing[6], paddingVertical: Spacing[3], borderRadius: Radius.md }}
        >
          <Text style={[TextStyles.labelLg, { color: Colors.textInverse }]}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color={Colors.accent} />
    </View>
  );
}
