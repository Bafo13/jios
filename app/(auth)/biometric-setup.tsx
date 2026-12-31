import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Colors, Spacing, TextStyles, Radius } from '../../src/constants/theme';
import { useAuth } from '../../src/hooks/useAuth';

export default function BiometricSetupScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [isSupported, setIsSupported] = useState(false);
  const [checked, setChecked] = useState(false);
  const [biometricType, setBiometricType] = useState<string>('Biometrics');

  const handleSkip = () => {
    router.replace('/(app)');
  };

  useEffect(() => {
    if (Platform.OS === 'web') {
      router.replace('/(app)');
      return;
    }

    const checkSupport = async () => {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();

        if (hasHardware && isEnrolled) {
          setIsSupported(true);
          const types = await LocalAuthentication.supportedAuthenticationTypesAsync();

          if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
            setBiometricType('Face ID');
          } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
            setBiometricType('Fingerprint');
          } else if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
            setBiometricType('Iris Scan');
          }
        } else {
          router.replace('/(app)');
        }
      } catch {
        router.replace('/(app)');
      } finally {
        setChecked(true);
      }
    };

    checkSupport();
  }, [router]);

  const handleEnable = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: `Enable ${biometricType} for JIOS`,
        cancelLabel: 'Cancel',
        disableDeviceFallback: true,
      });

      if (result.success) {
        if (Platform.OS !== 'web') {
          await SecureStore.setItemAsync('jios_biometric_enabled', 'true');
          if (user?.phone) {
            await SecureStore.setItemAsync('jios_phone', user.phone);
          }
        }

        Alert.alert('Enabled', `${biometricType} has been enabled for faster login.`, [
          { text: 'OK', onPress: () => router.replace('/(app)') }
        ]);
      } else {
        Alert.alert('Setup Failed', 'Could not verify your identity.');
      }
    } catch (err) {
      Alert.alert('Error', 'An unexpected error occurred.');
    }
  };

  if (!checked || !isSupported) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[TextStyles.h1, styles.title]}>Faster Login</Text>
        <Text style={[TextStyles.body, styles.subtitle]}>
          Enable {biometricType} to skip the OTP on your next login.
        </Text>
      </View>

      <View style={styles.iconContainer}>
        {/* Placeholder for biometric icon */}
        <View style={styles.iconPlaceholder}>
          <Text style={TextStyles.h1}>
            {biometricType === 'Face ID' ? '🧑' : '👆'}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.button} onPress={handleEnable}>
          <Text style={[TextStyles.labelLg, styles.buttonText]}>
            Enable {biometricType}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.buttonSecondary]} 
          onPress={handleSkip}
        >
          <Text style={[TextStyles.labelLg, styles.buttonSecondaryText]}>
            Skip for Now
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.screenPaddingH,
    paddingTop: Spacing.safeAreaTop + Spacing[10],
    justifyContent: 'space-between',
  },
  header: {
    marginBottom: Spacing[10],
    alignItems: 'center',
  },
  title: {
    color: Colors.textPrimary,
    marginBottom: Spacing[2],
  },
  subtitle: {
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  iconContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  actions: {
    gap: Spacing[4],
    marginBottom: Spacing[10],
  },
  button: {
    height: Spacing.buttonHeight,
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: Colors.textInverse,
  },
  buttonSecondary: {
    backgroundColor: 'transparent',
  },
  buttonSecondaryText: {
    color: Colors.textTertiary,
  },
});
