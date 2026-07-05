import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, KeyboardAvoidingView, Platform, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/constants/Theme';
import { useAuth, User } from '@/services/AuthContext';
import Feather from '@expo/vector-icons/Feather';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBase } from '@/utils/apiBase';


export default function AuthScreen() {
  const router = useRouter();
  const { colors, typography } = useTheme();
  const { login } = useAuth();
  
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
      } catch (err) {}
    }
    loadRememberedCreds();
  }, []);

  const handleSubmit = async () => {
    if (!email || !password || (!isLogin && !fullName)) {
      Alert.alert('Error', 'Please fill in all fields.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const payload = isLogin ? { email, password } : { email, password, fullName };
      const API_BASE = getApiBase();
      console.log('[auth] posting to:', `${API_BASE}${endpoint}`);

      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      if (isLogin) {
        if (rememberMe) {
          await AsyncStorage.setItem('@companion_remember_me', JSON.stringify({ e: email, p: password }));
        } else {
          await AsyncStorage.removeItem('@companion_remember_me');
        }
      }

      await login(data.user as User);
      router.back(); // Go back to the post or feed
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Feather name="x" size={28} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text, fontFamily: typography.fonts.serif }]}>
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {isLogin 
            ? 'Sign in to read and unlock premium posts.' 
            : 'Join to read premium content and support writers.'}
        </Text>

        {!isLogin && (
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            placeholder="Full Name"
            placeholderTextColor={colors.textSecondary}
            value={fullName}
            onChangeText={setFullName}
            autoCapitalize="words"
          />
        )}

        <TextInput
          style={[styles.input, { borderColor: colors.border, color: colors.text }]}
          placeholder="Email Address"
          placeholderTextColor={colors.textSecondary}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <TextInput
          style={[styles.input, { borderColor: colors.border, color: colors.text }]}
          placeholder="Password"
          placeholderTextColor={colors.textSecondary}
          value={password}
          onChangeText={setPassword}
          secureTextEntry={true}
          autoComplete="off"
          autoCorrect={false}
          textContentType="none"
        />

        {isLogin && (
          <Pressable 
            onPress={() => setRememberMe(!rememberMe)} 
            style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}
          >
            <View style={[styles.checkbox, rememberMe && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
              {rememberMe && <Feather name="check" size={14} color="#FFF" />}
            </View>
            <Text style={{ color: colors.textSecondary, marginLeft: 8 }}>Remember Me</Text>
          </Pressable>
        )}

        <Pressable 
          onPress={handleSubmit} 
          style={[styles.button, { backgroundColor: colors.primary }]}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.buttonText}>{isLogin ? 'Sign In' : 'Sign Up'}</Text>
          )}
        </Pressable>

        <Pressable onPress={() => setIsLogin(!isLogin)} style={styles.toggleBtn}>
          <Text style={[styles.toggleText, { color: colors.textSecondary }]}>
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <Text style={{ color: colors.primary, fontWeight: '700' }}>
              {isLogin ? 'Sign Up' : 'Sign In'}
            </Text>
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: 24,
    alignItems: 'flex-end',
  },
  closeBtn: {
    padding: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
    justifyContent: 'center',
    paddingBottom: 100,
  },
  title: {
    fontSize: 40,
    fontWeight: '900',
    marginBottom: 12,
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 17,
    lineHeight: 26,
    marginBottom: 48,
  },
  input: {
    height: 56,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 16,
  },
  button: {
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
  },
  toggleBtn: {
    marginTop: 32,
    alignItems: 'center',
    padding: 16,
  },
  toggleText: {
    fontSize: 15,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#94A3B8',
    justifyContent: 'center',
    alignItems: 'center',
  }
});
