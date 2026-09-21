import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Colors, Spacing, TextStyles, Radius } from '../../src/constants/theme';
import { useAuth } from '../../src/hooks/useAuth';

type BiometricState = 'idle' | 'scanning' | 'success' | 'fail';

export default function BiometricScreen() {
  const router = useRouter();
  const { refreshSession } = useAuth();
  
  const [bioState, setBioState] = useState<BiometricState>('idle');
  const [failures, setFailures] = useState(0);

  // We automatically trigger biometric scan on mount
  useEffect(() => {
    handleScan();
  }, []);

  const handleScan = async () => {
    try {
      setBioState('scanning');
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        fallbackToOtp();
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to access JIOS',
        disableDeviceFallback: true,
        cancelLabel: 'Use OTP',
      });

      if (result.success) {
        setBioState('success');
        await refreshSession(); 
        // RootLayout will automatically redirect to /(app) based on auth state
      } else {
        handleFailure();
      }
    } catch (err) {
      handleFailure();
    }
  };

  const handleFailure = () => {
    setBioState('fail');
    setFailures(f => f + 1);
    
    // Spec requirement: Biometric fallback to OTP login after 2 consecutive failures
    if (failures >= 1) { // This is the 2nd failure
      fallbackToOtp();
    }
  };

  const fallbackToOtp = async () => {
    // Try to get the stored email from a previous session
    const storedEmail = await SecureStore.getItemAsync('jios_email');
    
    Alert.alert(
      'Biometric Failed',
      'Please login using your email address and OTP.',
      [
        { 
          text: 'OK', 
          onPress: () => router.replace('/(auth)/login') 
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[TextStyles.h1, styles.title]}>Welcome Back</Text>
        <Text style={[TextStyles.body, styles.subtitle]}>
          Verify your identity to continue.
        </Text>
      </View>

      <View style={styles.statusContainer}>
        {/* Simple visual state indicator */}
        <View style={[
          styles.indicator,
          bioState === 'scanning' && styles.indicatorScanning,
          bioState === 'success' && styles.indicatorSuccess,
          bioState === 'fail' && styles.indicatorFail,
        ]} />
        <Text style={[TextStyles.labelLg, styles.statusText]}>
          {bioState === 'idle' && 'Ready'}
          {bioState === 'scanning' && 'Scanning...'}
          {bioState === 'success' && 'Verified'}
          {bioState === 'fail' && 'Try Again'}
        </Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity 
          style={styles.button} 
          onPress={handleScan}
          disabled={bioState === 'scanning'}
        >
          <Text style={[TextStyles.labelLg, styles.buttonText]}>
            Scan Again
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.buttonSecondary]} 
          onPress={fallbackToOtp}
        >
          <Text style={[TextStyles.labelLg, styles.buttonSecondaryText]}>
            Use OTP Instead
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
  },
  statusContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing[6],
  },
  indicator: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 2,
    borderColor: Colors.surfaceBorder,
  },
  indicatorScanning: {
    borderColor: Colors.accent,
    opacity: 0.8,
  },
  indicatorSuccess: {
    borderColor: Colors.success,
    backgroundColor: Colors.successSurface,
  },
  indicatorFail: {
    borderColor: Colors.error,
    backgroundColor: Colors.errorSurface,
  },
  statusText: {
    color: Colors.textPrimary,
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
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  buttonSecondaryText: {
    color: Colors.textPrimary,
  },
});
