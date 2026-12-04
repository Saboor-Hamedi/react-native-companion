import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useTheme, borderRadius } from '@/constants/Theme';
import { useAuth } from '@/services/AuthContext';
import { getAuthHeaders } from '@/services/authHeaders';
import { addNotification } from '@/services/notificationStore';
import { getApiBase } from '@/utils/apiBase';
import { SettingsScreenShell, SettingsSection } from '@/components/settings/SettingsLayout';

export default function PersonalInfoScreen() {
  const router = useRouter();
  const { colors, typography } = useTheme();
  const { user, updateUser } = useAuth();

  const [fullName, setFullName] = useState((user?.fullName || '').trim());
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [nameFocused, setNameFocused] = useState(false);
  const [saving, setSaving] = useState(false);

  const initials = (fullName || user?.email || 'C')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const handlePickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.35,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const mime = result.assets[0].mimeType || 'image/jpeg';
      setAvatarUrl(`data:${mime};base64,${result.assets[0].base64}`);
      Haptics.selectionAsync();
    }
  };

  const handleSave = async () => {
    if (!user) return;
    if (!fullName.trim()) {
      addNotification('Name Required', 'Please enter your display name.', 'alert-circle', '#F59E0B');
      return;
    }

    setSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch(`${getApiBase()}/api/auth/profile`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          id: user.id,
          fullName: fullName.trim(),
          avatarUrl: avatarUrl || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update profile.');

      await updateUser(data.user, data.token);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      addNotification(
        'Profile Updated',
        'Your personal information has been saved.',
        'check-circle',
        '#059669'
      );
      router.back();
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      addNotification('Update Failed', err?.message || 'Please try again.', 'x-circle', '#EF4444');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsScreenShell title="Personal Info" subtitle="Your identity across Companion">
      {/* Seamless Editorial Avatar Hero */}
      <View style={styles.heroWrap}>
        <Pressable
          onPress={handlePickPhoto}
          style={({ pressed }) => [styles.avatarPressable, pressed && { opacity: 0.88 }]}
        >
          <View
            style={[
              styles.avatarRing,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarImage} resizeMode="cover" />
            ) : (
              <View style={[styles.initialsWrap, { backgroundColor: `${colors.accent}18` }]}>
                <Text
                  style={[
                    styles.initialsText,
                    { color: colors.accent, fontFamily: typography.fonts.serif },
                  ]}
                >
                  {initials}
                </Text>
              </View>
            )}
          </View>

          <View
            style={[
              styles.cameraBadge,
              { backgroundColor: colors.accent, borderColor: colors.background },
            ]}
          >
            <Feather name="camera" size={14} color="#FFFFFF" />
          </View>
        </Pressable>

        <Text
          style={[
            styles.heroName,
            { color: colors.text, fontFamily: typography.fonts.serif },
          ]}
          numberOfLines={1}
        >
          {fullName.trim() || 'Your Name'}
        </Text>

        <View style={styles.heroMetaRow}>
          <View style={[styles.rolePill, { backgroundColor: `${colors.accent}18` }]}>
            <Feather name="award" size={11} color={colors.accent} />
            <Text style={[styles.rolePillText, { color: colors.accent }]}>
              {user?.role === 'admin' ? 'Administrator' : 'Reader'}
            </Text>
          </View>

          {avatarUrl ? (
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setAvatarUrl('');
              }}
              hitSlop={8}
              style={({ pressed }) => [pressed && { opacity: 0.6 }]}
            >
              <Text style={[styles.removePhotoText, { color: colors.textSecondary }]}>
                Remove photo
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Clean Inset Profile Details */}
      <SettingsSection title="PROFILE DETAILS">
        <View style={styles.formBody}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>DISPLAY NAME</Text>
          <View
            style={[
              styles.inputWrap,
              {
                backgroundColor: colors.background,
                borderColor: nameFocused ? colors.accent : colors.border,
              },
            ]}
          >
            <Feather
              name="user"
              size={16}
              color={nameFocused ? colors.accent : colors.textSecondary}
              style={{ marginRight: 10 }}
            />
            <TextInput
              style={[styles.inputField, { color: colors.text }]}
              placeholder="Enter your display name"
              placeholderTextColor={colors.textSecondary}
              value={fullName}
              onChangeText={setFullName}
              onFocus={() => setNameFocused(true)}
              onBlur={() => setNameFocused(false)}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="done"
            />
            {fullName.length > 0 && (
              <Pressable onPress={() => setFullName('')} hitSlop={8} style={{ padding: 4 }}>
                <Feather name="x" size={15} color={colors.textSecondary} />
              </Pressable>
            )}
          </View>

          <View style={[styles.fieldDivider, { backgroundColor: colors.border }]} />

          <Text style={[styles.label, { color: colors.textSecondary }]}>EMAIL ADDRESS</Text>
          <View
            style={[
              styles.readOnlyRow,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
            ]}
          >
            <Feather name="mail" size={15} color={colors.textSecondary} />
            <Text style={[styles.readOnlyText, { color: colors.text }]} numberOfLines={1}>
              {user?.email || '—'}
            </Text>
            <View style={[styles.verifiedChip, { backgroundColor: 'rgba(16,185,129,0.14)' }]}>
              <Feather name="check" size={11} color="#059669" />
              <Text style={styles.verifiedText}>Verified</Text>
            </View>
          </View>
        </View>
      </SettingsSection>

      <Pressable
        onPress={handleSave}
        disabled={saving}
        style={({ pressed }) => [
          styles.saveBtn,
          { backgroundColor: colors.accent },
          pressed && { opacity: 0.92, transform: [{ scale: 0.985 }] },
          saving && { opacity: 0.7 },
        ]}
      >
        {saving ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Feather name="check" size={17} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>Save Changes</Text>
          </>
        )}
      </Pressable>
    </SettingsScreenShell>
  );
}

const styles = StyleSheet.create({
  heroWrap: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  avatarPressable: {
    position: 'relative',
    marginBottom: 14,
  },
  avatarRing: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 2,
    padding: 3,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 48,
  },
  initialsWrap: {
    width: '100%',
    height: '100%',
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialsText: {
    fontSize: 34,
    fontWeight: '700',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroName: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.card,
  },
  rolePillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  removePhotoText: {
    fontSize: 12.5,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  formBody: {
    padding: 18,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    borderWidth: 1.5,
    borderRadius: borderRadius.card,
    paddingHorizontal: 14,
  },
  inputField: {
    flex: 1,
    height: '100%',
    fontSize: 15.5,
    fontWeight: '500',
  },
  fieldDivider: {
    height: 1,
    marginVertical: 18,
    opacity: 0.6,
  },
  readOnlyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    borderWidth: 1,
    borderRadius: borderRadius.card,
    paddingHorizontal: 14,
  },
  readOnlyText: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '500',
  },
  verifiedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.card,
  },
  verifiedText: {
    color: '#059669',
    fontSize: 11,
    fontWeight: '700',
  },
  saveBtn: {
    flexDirection: 'row',
    height: 52,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
});
