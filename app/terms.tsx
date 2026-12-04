import React from 'react';
import { Text, StyleSheet, View } from 'react-native';
import { useTheme } from '@/constants/Theme';
import { SettingsScreenShell } from '@/components/settings/SettingsLayout';

export default function TermsOfServiceScreen() {
  const { colors } = useTheme();

  return (
    <SettingsScreenShell title="Terms of Service" subtitle="Last updated: 2026">
      <View style={styles.section}>
        <Text style={[styles.heading, { color: colors.text }]}>1. Acceptance of Terms</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          By accessing or using Companion, you agree to these Terms of Service and our Privacy
          Policy. Companion is a reading and knowledge platform built for thoughtful learning.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.heading, { color: colors.text }]}>2. Content & Intellectual Property</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          All articles, study notes, and media published on Companion remain the property of their
          respective authors. You may not redistribute paid or copyrighted posts without permission.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.heading, { color: colors.text }]}>3. Paid Posts</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          Purchasing a premium post grants permanent personal reading access to that post on your
          Companion account once payment is confirmed.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.heading, { color: colors.text }]}>4. Community Standards</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          Accounts engaging in spam, abuse, or unauthorized access attempts may be suspended or
          removed to protect the reading community.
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
