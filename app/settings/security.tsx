import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useTheme, borderRadius } from '@/constants/Theme';
import { useAuth } from '@/services/AuthContext';
import { getAuthHeaders } from '@/services/authHeaders';
import { addNotification } from '@/services/notificationStore';
import { getApiBase } from '@/utils/apiBase';
import { SettingsScreenShell, SettingsSection } from '@/components/settings/SettingsLayout';

function PasswordInput({
  label,
  value,
  onChangeText,
  placeholder,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
}) {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          {
            backgroundColor: colors.background,
            borderColor: focused ? colors.accent : colors.border,
          },
        ]}
      >
        <Feather
          name="lock"
          size={15}
          color={focused ? colors.accent : colors.textSecondary}
          style={{ marginRight: 10 }}
        />
        <TextInput
          style={[styles.inputField, { color: colors.text }]}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Pressable onPress={() => setVisible((v) => !v)} hitSlop={10} style={{ padding: 6 }}>
          <Feather name={visible ? 'eye-off' : 'eye'} size={17} color={colors.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}

export default function SecurityScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const strength =
    newPassword.length === 0
      ? 0
      : newPassword.length < 6
      ? 1
      : newPassword.length >= 10 && /[0-9]/.test(newPassword)
      ? 3
      : 2;

  const strengthColor =
    strength === 3 ? '#059669' : strength === 2 ? '#F59E0B' : '#EF4444';
  const strengthLabel =
    strength === 3 ? 'Strong' : strength === 2 ? 'Good' : strength === 1 ? 'Too short' : '';

  const handleUpdatePassword = async () => {
    if (!user) return;
    if (!currentPassword || !newPassword || !confirmPassword) {
      addNotification('Missing Fields', 'Fill in all password fields.', 'alert-circle', '#F59E0B');
      return;
    }
    if (newPassword.length < 6) {
      addNotification(
        'Weak Password',
        'New password must be at least 6 characters.',
        'alert-circle',
        '#F59E0B'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      addNotification('Mismatch', 'New passwords do not match.', 'x-circle', '#EF4444');
      return;
    }

    setSavingPw(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch(`${getApiBase()}/api/auth/password`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          userId: user.id,
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update password.');

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      addNotification(
        'Password Updated',
        'Your account password has been changed securely.',
        'check-circle',
        '#059669'
      );
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      addNotification('Password Error', err?.message || 'Try again.', 'x-circle', '#EF4444');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <SettingsScreenShell title="Security & Password" subtitle="Protect your Companion account">
      <SettingsSection title="CHANGE PASSWORD">
        <View style={styles.formBody}>
          <PasswordInput
            label="CURRENT PASSWORD"
            value={currentPassword}
            onChangeText={setCurrentPassword}
            placeholder="Enter current password"
          />
          <PasswordInput
            label="NEW PASSWORD"
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="At least 6 characters"
          />

          {strength > 0 && (
            <View style={styles.strengthRow}>
              <View style={styles.strengthBars}>
                {[1, 2, 3].map((lvl) => (
                  <View
                    key={lvl}
                    style={[
                      styles.strengthBar,
                      {
                        backgroundColor:
                          lvl <= strength ? strengthColor : colors.surfaceMuted,
                      },
                    ]}
                  />
                ))}
              </View>
              <Text style={[styles.strengthText, { color: strengthColor }]}>
                {strengthLabel}
              </Text>
            </View>
          )}

          <PasswordInput
            label="CONFIRM NEW PASSWORD"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Re-enter new password"
          />

          <Pressable
            onPress={handleUpdatePassword}
            disabled={savingPw}
            style={({ pressed }) => [
              styles.primaryBtn,
              { backgroundColor: colors.accent },
              pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] },
              savingPw && { opacity: 0.7 },
            ]}
          >
            {savingPw ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryBtnText}>Update Password</Text>
            )}
          </Pressable>
        </View>
      </SettingsSection>

      <View style={[styles.securityTip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.tipIcon, { backgroundColor: `${colors.accent}15` }]}>
          <Feather name="shield" size={16} color={colors.accent} />
        </View>
        <Text style={[styles.tipText, { color: colors.textSecondary }]}>
          Passwords are encrypted with bcrypt before storage. Use at least 10 characters with numbers for strongest protection.
        </Text>
      </View>
    </SettingsScreenShell>
  );
}

const styles = StyleSheet.create({
  formBody: {
    padding: 18,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 7,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    borderWidth: 1.5,
    borderRadius: borderRadius.card,
    paddingLeft: 14,
    paddingRight: 8,
  },
  inputField: {
    flex: 1,
    height: '100%',
    fontSize: 15,
  },
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: -6,
    marginBottom: 16,
  },
  strengthBars: {
    flex: 1,
    flexDirection: 'row',
    gap: 5,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  strengthText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  primaryBtn: {
    height: 50,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  securityTip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: borderRadius.card,
    borderWidth: 1,
  },
  tipIcon: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tipText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
});
