import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StatusBar,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, borderRadius } from '@/constants/Theme';
import { useAuth, User } from '@/services/AuthContext';
import { addNotification } from '@/services/notificationStore';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBase } from '@/utils/apiBase';

export default function AuthScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, typography } = useTheme();
  const { login } = useAuth();

  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    async function loadRememberedCreds() {
      try {
        const creds = await AsyncStorage.getItem('@companion_remember_me');
        if (creds) {
          const { e, p } = JSON.parse(creds);
          if (e && p) {
            setEmail(e);
            setPassword(p);
            setRememberMe(true);
          }
        }
      } catch {}
    }
    loadRememberedCreds();
  }, []);

  const handleSubmit = async () => {
    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();

    if (!trimmedEmail || !password || (!isLogin && !trimmedName)) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      addNotification(
        'Missing Fields',
        isLogin
          ? 'Please enter your email address and password.'
          : 'Please enter your full name, email, and password.',
        'alert-circle',
        '#F59E0B'
      );
      return;
    }

    setLoading(true);
    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const payload = isLogin
        ? { email: trimmedEmail, password }
        : { email: trimmedEmail, password, fullName: trimmedName };
      const API_BASE = getApiBase();

      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Invalid email or password.');
      }

      if (isLogin) {
        if (rememberMe) {
          await AsyncStorage.setItem(
            '@companion_remember_me',
            JSON.stringify({ e: trimmedEmail, p: password })
          );
        } else {
          await AsyncStorage.removeItem('@companion_remember_me');
        }
      }

      await login(data.user as User);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      addNotification(
        isLogin ? 'Welcome Back' : 'Account Created',
        `Signed in as ${data.user.fullName || trimmedEmail}.`,
        'check-circle',
        '#059669'
      );
      router.replace('/(tabs)');
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      addNotification(
        isLogin ? 'Sign In Failed' : 'Registration Failed',
        err?.message || 'Unable to connect right now. Please try again.',
        'x-circle',
        '#EF4444'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colors.statusBarStyle} />

      {/* Top Close Row */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top + 8, 20) }]}>
        <View style={{ width: 38 }} />
        <View style={{ flex: 1 }} />
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
        >
          <Feather name="x" size={20} color={colors.text} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollWrap}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Centered Hero Heading in upper area */}
          <View style={styles.heroCenter}>
            <View style={[styles.brandMark, { backgroundColor: colors.accent }]}>
              <Text style={styles.brandMarkText}>C</Text>
            </View>
            <Text
              style={[
                styles.title,
                { color: colors.text, fontFamily: typography.fonts.serif },
              ]}
            >
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {isLogin
                ? 'Sign in to read, use Companion AI, and unlock premium posts.'
                : 'Join Companion to read curated posts and support writers.'}
            </Text>
          </View>

          {/* Bottom Card: top-left & top-right 10px rounded, 5px shadow */}
          <View
            style={[
              styles.bottomCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                paddingBottom: Math.max(insets.bottom + 24, 32),
              },
            ]}
          >
            {!isLogin && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>FULL NAME</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  placeholder="Your full name"
                  placeholderTextColor={colors.textSecondary}
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                />
              </View>
            )}

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>EMAIL ADDRESS</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder="you@example.com"
                placeholderTextColor={colors.textSecondary}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>PASSWORD</Text>
              <View
                style={[
                  styles.passwordWrap,
                  { backgroundColor: colors.background, borderColor: colors.border },
                ]}
              >
                <TextInput
                  style={[styles.passwordInput, { color: colors.text }]}
                  placeholder="Enter your password"
                  placeholderTextColor={colors.textSecondary}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoComplete="off"
                  autoCorrect={false}
                  textContentType="none"
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  hitSlop={10}
                  style={styles.eyeBtn}
                >
                  <Feather
                    name={showPassword ? 'eye-off' : 'eye'}
                    size={17}
                    color={colors.textSecondary}
                  />
                </Pressable>
              </View>
            </View>

            {isLogin && (
              <Pressable
                onPress={() => setRememberMe(!rememberMe)}
                style={styles.rememberRow}
              >
                <View
                  style={[
                    styles.checkbox,
                    { borderColor: colors.border },
                    rememberMe && {
                      backgroundColor: colors.accent,
                      borderColor: colors.accent,
                    },
                  ]}
                >
                  {rememberMe && <Feather name="check" size={13} color="#FFFFFF" />}
                </View>
                <Text style={[styles.rememberText, { color: colors.textSecondary }]}>
                  Remember Me
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={handleSubmit}
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: colors.accent },
                pressed && { opacity: 0.9 },
                loading && { opacity: 0.7 },
              ]}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitBtnText}>
                  {isLogin ? 'Sign In' : 'Create Account'}
                </Text>
              )}
            </Pressable>

            <Pressable onPress={() => setIsLogin(!isLogin)} style={styles.toggleBtn}>
              <Text style={[styles.toggleText, { color: colors.textSecondary }]}>
                {isLogin ? "Don't have an account? " : 'Already have an account? '}
                <Text style={{ color: colors.accent, fontWeight: '700' }}>
                  {isLogin ? 'Sign Up' : 'Sign In'}
                </Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollWrap: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  heroCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingVertical: 24,
  },
  brandMark: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  brandMarkText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.6,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14.5,
    lineHeight: 21,
    textAlign: 'center',
    maxWidth: 300,
  },
  bottomCard: {
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -5 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
    elevation: 8,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: borderRadius.card,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderWidth: 1,
    borderRadius: borderRadius.card,
    paddingLeft: 14,
    paddingRight: 8,
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    fontSize: 15,
  },
  eyeBtn: {
    padding: 6,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
    marginTop: 2,
  },
  checkbox: {
    width: 19,
    height: 19,
    borderRadius: 4,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rememberText: {
    marginLeft: 8,
    fontSize: 13.5,
    fontWeight: '500',
  },
  submitBtn: {
    height: 50,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '800',
  },
  toggleBtn: {
    marginTop: 18,
    alignItems: 'center',
    paddingVertical: 8,
  },
  toggleText: {
    fontSize: 14,
  },
});
