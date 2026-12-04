import React from 'react';
import { Text, StyleSheet, View } from 'react-native';
import { useTheme } from '@/constants/Theme';
import { SettingsScreenShell } from '@/components/settings/SettingsLayout';

export default function PrivacyPolicyScreen() {
  const { colors } = useTheme();

  return (
    <SettingsScreenShell title="Privacy Policy" subtitle="Last updated: 2026">
      <View style={styles.section}>
        <Text style={[styles.heading, { color: colors.text }]}>1. Information We Collect</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          Companion collects only the account information needed to deliver your reading experience:
          your display name, email address, optional profile photo, bookmarks, likes, and purchase
          records for unlocked posts.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.heading, { color: colors.text }]}>2. How We Use Your Data</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          We use your data strictly to authenticate your account, personalize your reading feed,
          sync saved posts, and verify permanent access to paid articles. We never sell or rent your
          personal data to third parties.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.heading, { color: colors.text }]}>3. Payments & Security</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          Passwords are hashed using bcrypt. Payment processing is handled securely by PayPal —
          Companion never stores your credit card or banking credentials.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.heading, { color: colors.text }]}>4. Account Deletion</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          You may request deletion of your account and associated personal data at any time from
          Settings inside the Companion app.
        </Text>
      </View>
    </SettingsScreenShell>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 20,
  },
  heading: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  body: {
    fontSize: 14.5,
    lineHeight: 23,
  },
});
