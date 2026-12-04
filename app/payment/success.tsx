import React from 'react';
import { View, Text, StyleSheet, Pressable, StatusBar } from 'react-native';
import { useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import { useTheme, borderRadius } from '@/constants/Theme';

export default function PaymentSuccessScreen() {
  const router = useRouter();
  const { colors, typography } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colors.statusBarStyle} />
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.iconBox}>
          <Feather name="check-circle" size={34} color="#059669" />
        </View>
        <Text style={[styles.title, { color: colors.text, fontFamily: typography.fonts.serif }]}>
          PayPal Approved
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Return to the Companion app and tap "Verify PayPal Payment & Unlock" to finish unlocking your post.
        </Text>
        <Pressable
          onPress={() => router.replace('/(tabs)')}
          style={({ pressed }) => [
            styles.btn,
            { backgroundColor: colors.accent },
            pressed && { opacity: 0.9 },
          ]}
        >
          <Text style={styles.btnText}>Back to Companion</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
  },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.card,
    backgroundColor: 'rgba(16,185,129,0.14)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 23,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14.5,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 24,
  },
  btn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: borderRadius.card,
    alignItems: 'center',
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
