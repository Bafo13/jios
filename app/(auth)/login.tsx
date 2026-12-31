import { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, TextStyles, Radius } from '../../src/constants/theme';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/hooks/useAuth';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { refreshSession } = useAuth();

  const handleLogin = async () => {
    if (!email.includes('@') || password.length < 6) {
      Alert.alert('Invalid Input', 'Please enter a valid email and a password of at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.toLowerCase().trim(),
        password: password,
      });

      if (error) throw error;

      await refreshSession();
      // RootLayout will automatically handle routing to /(app) once session is active
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[TextStyles.displayLg, styles.title]}>JIOS</Text>
        <Text style={[TextStyles.bodyLg, styles.subtitle]}>Intelligent Operating System</Text>
      </View>

      <View style={styles.form}>
        <Text style={[TextStyles.label, styles.label]}>Email Address</Text>
        
        <View style={styles.inputContainer}>
          <TextInput
            style={[TextStyles.body, styles.input]}
            placeholder="you@example.com"
            placeholderTextColor={Colors.textTertiary}
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            editable={!loading}
          />
        </View>

        <Text style={[TextStyles.label, styles.label]}>Password</Text>
        
        <View style={styles.inputContainer}>
          <TextInput
            style={[TextStyles.body, styles.input]}
            placeholder="••••••••"
            placeholderTextColor={Colors.textTertiary}
            secureTextEntry
            autoCapitalize="none"
            value={password}
            onChangeText={setPassword}
            editable={!loading}
            returnKeyType="go"
            onSubmitEditing={handleLogin}
          />
        </View>

        <TouchableOpacity 
          style={[styles.button, loading && styles.buttonDisabled]} 
          onPress={handleLogin}
          disabled={loading}
        >
          <Text style={[TextStyles.labelLg, styles.buttonText]}>
            {loading ? 'Signing In...' : 'Sign In'}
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
    color: Colors.accent,
    marginBottom: Spacing[2],
  },
  subtitle: {
    color: Colors.textSecondary,
  },
  form: {
    gap: Spacing[4],
  },
  label: {
    color: Colors.textPrimary,
  },
  inputContainer: {
    flexDirection: 'row',
    height: Spacing.inputHeight,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    overflow: 'hidden',
  },
  input: {
    flex: 1,
    paddingHorizontal: Spacing[4],
    color: Colors.textPrimary,
  },
  button: {
    height: Spacing.buttonHeight,
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing[6],
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: Colors.textInverse,
  },
});
