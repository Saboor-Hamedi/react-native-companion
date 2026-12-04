import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  Modal,
  ScrollView,
  Share,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import Constants from 'expo-constants';
import { useTheme, borderRadius } from '@/constants/Theme';
import { useAuth } from '@/services/AuthContext';
import { removeItem, STORAGE_KEYS } from '@/services/storage';
import { addNotification } from '@/services/notificationStore';
import { PAYPAL_ME_HANDLE } from '@/services/paypal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import {
  SettingsScreenShell,
  SettingsSection,
  SettingsRow,
} from '@/components/settings/SettingsLayout';

type LegalDoc = 'privacy' | 'terms' | null;

export default function SettingsHubScreen() {
  const router = useRouter();
  const { colors, mode } = useTheme();
  const { user, logout } = useAuth();

  const [legalDoc, setLegalDoc] = useState<LegalDoc>(null);
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  const appVersion = Constants.expoConfig?.version || '1.0.0';
  const isAdmin = user?.role === 'admin';
  const themeLabel = mode === 'night' ? 'Dark' : mode === 'warm' ? 'Warm' : 'Light';

  const handleClearCache = async () => {
    await removeItem(STORAGE_KEYS.BOOKMARKS);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    addNotification('Cache Cleared', 'Local saved cache has been reset.', 'check-circle', '#059669');
  };

  const handleShareApp = async () => {
    try {
      await Share.share({
        message: 'Read, learn, and explore curated posts on Companion — https://companion.app',
      });
    } catch {}
  };

  const handleSignOut = async () => {
    setConfirmSignOut(false);
    await logout();
    addNotification('Logged Out', 'You have been signed out safely.', 'log-out', colors.accent);
    router.replace('/(tabs)');
  };

  return (
    <SettingsScreenShell title="Settings" subtitle="Account, security, reading & analytics">
      {/* Admin Administration Section (Admin Only) */}
      {isAdmin && (
        <SettingsSection title="ADMINISTRATION">
          <SettingsRow
            icon="users"
            iconColor="#FFFFFF"
            iconBg="#2563EB"
            title="Manage Users & Roles"
            subtitle="Promote to Admin or Manager, or demote to Reader"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/settings/users');
            }}
          />
          <SettingsRow
            icon="bar-chart-2"
            iconColor="#FFFFFF"
            iconBg={colors.accent}
            title="App Performance & Analytics"
            subtitle="Total users, revenue, most purchased & top liked posts"
            badge="LIVE"
            isLast
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/settings/analytics');
            }}
          />
        </SettingsSection>
      )}

      {/* Account & Security */}
      {user ? (
        <SettingsSection title="ACCOUNT & SECURITY">
          <SettingsRow
            icon="user"
            title="Personal Information"
            subtitle="Profile photo, display name, email & role"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/settings/personal-info');
            }}
          />
          <SettingsRow
            icon="shield"
            title="Security & Password"
            subtitle="Change password & protect your account"
            isLast
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/settings/security');
            }}
          />
        </SettingsSection>
      ) : (
        <SettingsSection title="ACCOUNT">
          <SettingsRow
            icon="log-in"
            iconColor="#FFFFFF"
            iconBg={colors.accent}
            title="Sign In to Companion"
            subtitle="Sync your reading, bookmarks & PayPal purchases"
            isLast
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/auth');
            }}
          />
        </SettingsSection>
      )}

      {/* Appearance & Reading */}
      <SettingsSection title="EXPERIENCE">
        <SettingsRow
          icon="sun"
          title="Appearance & Reading"
          subtitle={`Theme: ${themeLabel} · Text size, media & notifications`}
          isLast
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push('/settings/appearance');
          }}
        />
      </SettingsSection>

      {/* Payments */}
      <SettingsSection title="PAYMENTS">
        <SettingsRow
          icon="credit-card"
          iconColor="#FFFFFF"
          iconBg="#003087"
          title="PayPal Checkout"
          subtitle={`paypal.me/${PAYPAL_ME_HANDLE} · USD (Global & Indonesia)`}
          isLast
          onPress={() => Linking.openURL(`https://paypal.me/${PAYPAL_ME_HANDLE}`)}
          right={
            <View style={styles.paypalTag}>
              <Text style={styles.paypalTagText}>PayPal</Text>
            </View>
          }
        />
      </SettingsSection>

      {/* Legal & App */}
      <SettingsSection title="ABOUT & LEGAL">
        <SettingsRow
          icon="lock"
          title="Privacy Policy"
          onPress={() => setLegalDoc('privacy')}
        />
        <SettingsRow
          icon="file-text"
          title="Terms of Service"
          onPress={() => setLegalDoc('terms')}
        />
        <SettingsRow
          icon="share-2"
          title="Share Companion"
          onPress={handleShareApp}
        />
        <SettingsRow
          icon="trash"
          title="Clear Local Cache"
          isLast
          onPress={handleClearCache}
        />
      </SettingsSection>

      {/* Safe Standalone Log Out Button */}
      {user && (
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setConfirmSignOut(true);
          }}
          style={({ pressed }) => [
            styles.logoutBtn,
            { backgroundColor: colors.surface, borderColor: colors.error },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Feather name="log-out" size={18} color={colors.error} />
          <Text style={[styles.logoutBtnText, { color: colors.error }]}>Log Out</Text>
        </Pressable>
      )}

      <Text style={[styles.footerVersion, { color: colors.textSecondary }]}>
        Companion v{appVersion}
      </Text>

      {/* Legal Modal */}
      <Modal
        visible={legalDoc !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setLegalDoc(null)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setLegalDoc(null)} />
          <View style={[styles.legalSheet, { backgroundColor: colors.surface }]}>
            <View style={styles.legalHeader}>
              <Text style={[styles.legalTitle, { color: colors.text }]}>
                {legalDoc === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
              </Text>
              <Pressable
                onPress={() => setLegalDoc(null)}
                style={[styles.closeModalBtn, { backgroundColor: colors.surfaceMuted }]}
              >
                <Feather name="x" size={18} color={colors.text} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.legalBody, { color: colors.textSecondary }]}>
                {legalDoc === 'privacy'
                  ? 'Companion collects only the account information needed to deliver your reading feed, bookmarks, and PayPal purchases. We never sell personal data to third parties.'
                  : 'By using Companion, you agree to respect authors’ intellectual property and community standards. Paid posts grant permanent personal reading access upon PayPal confirmation.'}
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <ConfirmModal
        visible={confirmSignOut}
        title="Log Out"
        message="Log out of Companion on this device? Your account and posts stay completely safe."
        confirmText="Log Out"
        confirmColor={colors.accent}
        iconName="log-out"
        onConfirm={handleSignOut}
        onCancel={() => setConfirmSignOut(false)}
      />
    </SettingsScreenShell>
  );
}

const styles = StyleSheet.create({
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    gap: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  accountName: {
    fontSize: 16,
    fontWeight: '700',
  },
  adminTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  adminTagText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  accountSub: {
    fontSize: 12.5,
    marginTop: 2,
  },
  paypalTag: {
    backgroundColor: '#003087',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: borderRadius.card,
  },
  paypalTagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 24,
    paddingVertical: 14,
    borderRadius: borderRadius.card,
    borderWidth: 1,
  },
  logoutBtnText: {
    fontSize: 15,
    fontWeight: '800',
  },
  footerVersion: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 20,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  legalSheet: {
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    padding: 20,
    maxHeight: '70%',
  },
  legalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  legalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  closeModalBtn: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  legalBody: {
    fontSize: 14,
    lineHeight: 22,
    paddingBottom: 24,
  },
});
