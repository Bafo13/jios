import { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../src/constants/theme';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/hooks/useAuth';

export default function OtpScreen() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email: string }>();
  const { refreshSession } = useAuth();
  
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  
  const inputs = useRef<Array<TextInput | null>>([]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleChange = (text: string, index: number) => {
    // Handle paste of full 6 digits
    if (text.length === 6) {
      setOtp(text.split(''));
      inputs.current[5]?.focus();
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = text;
    setOtp(newOtp);

    // Auto-advance
    if (text && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const otpString = otp.join('');
    if (otpString.length !== 6) return;

    setLoading(true);
    try {
      const { error, data } = await supabase.auth.verifyOtp({
        email: email as string,
        token: otpString,
        type: 'email',
      });

      if (error) throw error;
      
      await refreshSession();

      // Check if user is fully set up (has profile photo). If not -> profile-photo.
      // We'll rely on the global auth state change to route them to /(app) 
      // if they are fully set up.
      // For Sprint 1/2, if they have an active session, RootLayout handles routing to /(app).
    } catch (err: any) {
      Alert.alert('Verification Failed', err.message || 'Invalid OTP code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0) return;
    
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email as string,
      });
      if (error) throw error;
      setCountdown(60);
      Alert.alert('Sent', 'A new OTP has been sent.');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const isComplete = otp.every(digit => digit !== '');

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[TextStyles.h1, styles.title]}>Verification Code</Text>
        <Text style={[TextStyles.body, styles.subtitle]}>
          Sent to {email}
        </Text>
      </View>

      <View style={styles.otpContainer}>
        {otp.map((digit, index) => (
          <TextInput
            key={index}
            ref={ref => { inputs.current[index] = ref; }}
            style={[TextStyles.displayMd, styles.otpInput, digit && styles.otpInputFilled]}
            keyboardType="number-pad"
            maxLength={6}
            value={digit}
            onChangeText={text => handleChange(text, index)}
            onKeyPress={e => handleKeyPress(e, index)}
            editable={!loading}
            selectTextOnFocus
          />
        ))}
      </View>

      {isComplete && (
        <TouchableOpacity 
          style={[styles.button, loading && styles.buttonDisabled]} 
          onPress={handleVerify}
          disabled={loading}
        >
          <Text style={[TextStyles.labelLg, styles.buttonText]}>
            {loading ? 'Verifying...' : 'Verify'}
          </Text>
        </TouchableOpacity>
      )}

      <View style={styles.resendContainer}>
        <Text style={[TextStyles.bodySm, styles.resendText]}>
          Didn't receive the code?{' '}
        </Text>
        <TouchableOpacity onPress={handleResend} disabled={countdown > 0}>
          <Text style={[TextStyles.label, countdown > 0 ? styles.resendDisabled : styles.resendActive]}>
            {countdown > 0 ? `Resend in ${countdown}s` : 'Resend Code'}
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
  },
  header: {
    marginBottom: Spacing[10],
  },
  title: {
    color: Colors.textPrimary,
    marginBottom: Spacing[2],
  },
  subtitle: {
    color: Colors.textSecondary,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing[8],
  },
  otpInput: {
    width: 48,
    height: 64,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderRadius: Radius.md,
    textAlign: 'center',
    color: Colors.textPrimary,
  },
  otpInputFilled: {
    borderColor: Colors.accent,
    backgroundColor: Colors.surfaceElevated,
  },
  button: {
    height: Spacing.buttonHeight,
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing[6],
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: Colors.textInverse,
  },
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing[4],
  },
  resendText: {
    color: Colors.textSecondary,
  },
  resendDisabled: {
    color: Colors.textTertiary,
  },
  resendActive: {
    color: Colors.accent,
  },
});
