import React from 'react';
import { View, Text, StyleSheet, Pressable, Switch } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useTheme, borderRadius, THEME_PALETTES, AppThemeMode } from '@/constants/Theme';
import { READING_FONT_SCALE, ReadingFontSize } from '@/services/preferences';
import {
  SettingsScreenShell,
  SettingsSection,
  SettingsRow,
} from '@/components/settings/SettingsLayout';

const THEME_OPTIONS: { id: AppThemeMode; label: string }[] = [
  { id: 'paper', label: 'Light' },
  { id: 'warm', label: 'Warm' },
  { id: 'night', label: 'Dark' },
];

export default function AppearanceScreen() {
  const { colors, mode, preferences, setThemeMode, setPref } = useTheme();

  const handleSelectTheme = async (next: AppThemeMode) => {
    if (preferences.hapticsEnabled) Haptics.selectionAsync();
    await setThemeMode(next);
  };

  const handleSelectFont = async (sz: ReadingFontSize) => {
    if (preferences.hapticsEnabled) Haptics.selectionAsync();
    await setPref({ readingFontSize: sz });
  };

  const handleToggle = async (
    key: 'notificationsEnabled' | 'hapticsEnabled' | 'autoplayMedia' | 'dataSaver',
    val: boolean
  ) => {
    if (preferences.hapticsEnabled) Haptics.selectionAsync();
    await setPref({ [key]: val });
  };

  return (
    <SettingsScreenShell title="Appearance & Reading" subtitle="Theme, typography & comfort">
      <SettingsSection title="THEME">
        <View style={{ padding: 14 }}>
          <View style={styles.themeGrid}>
            {THEME_OPTIONS.map((opt) => {
              const pal = THEME_PALETTES[opt.id];
              const active = mode === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => handleSelectTheme(opt.id)}
                  style={[
                    styles.themeTile,
                    {
                      borderColor: active ? colors.accent : colors.border,
                      borderWidth: active ? 2 : 1,
                      backgroundColor: pal.background,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.miniCard,
                      { backgroundColor: pal.surface, borderColor: pal.border },
                    ]}
                  >
                    <View style={[styles.miniLineLg, { backgroundColor: pal.text }]} />
                    <View style={[styles.miniLineSm, { backgroundColor: pal.textSecondary }]} />
                  </View>
                  <View style={styles.themeFooter}>
                    <Text style={[styles.themeLabel, { color: pal.text }]}>{opt.label}</Text>
                    {active ? (
                      <View style={[styles.checkDot, { backgroundColor: colors.accent }]}>
                        <Feather name="check" size={10} color="#FFFFFF" />
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.innerLabel, { color: colors.textSecondary }]}>
            READING TEXT SIZE
          </Text>
          <View style={[styles.segmentWrap, { backgroundColor: colors.surfaceMuted }]}>
            {(['small', 'medium', 'large'] as ReadingFontSize[]).map((sz) => {
              const active = preferences.readingFontSize === sz;
              return (
                <Pressable
                  key={sz}
                  onPress={() => handleSelectFont(sz)}
                  style={[
                    styles.segmentItem,
                    active && {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      { color: active ? colors.text : colors.textSecondary },
                    ]}
                  >
                    {READING_FONT_SCALE[sz].label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View
            style={[
              styles.livePreview,
              { backgroundColor: colors.background, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.previewEyebrow, { color: colors.accent }]}>
              LIVE READER PREVIEW
            </Text>
            <Text
              style={{
                color: colors.text,
                fontSize: READING_FONT_SCALE[preferences.readingFontSize].previewSize,
                lineHeight: READING_FONT_SCALE[preferences.readingFontSize].previewSize * 1.55,
              }}
            >
              Companion adapts smoothly across phones, tablets, and desktops for effortless reading.
            </Text>
          </View>
        </View>
      </SettingsSection>

      <SettingsSection title="READING & FEEDBACK">
        <SettingsRow
          icon="bell"
          title="Push Notifications"
          subtitle="New posts from writers you follow"
          right={
            <Switch
              value={preferences.notificationsEnabled}
              onValueChange={(v) => handleToggle('notificationsEnabled', v)}
              trackColor={{ false: colors.border, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          }
        />
        <SettingsRow
          icon="play-circle"
          title="Autoplay Video & Media"
          subtitle="Play media smoothly on Wi-Fi"
          right={
            <Switch
              value={preferences.autoplayMedia}
              onValueChange={(v) => handleToggle('autoplayMedia', v)}
              trackColor={{ false: colors.border, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          }
        />
        <SettingsRow
          icon="wifi"
          title="Data Saver Mode"
          subtitle="Lighter previews on mobile data"
          right={
            <Switch
              value={preferences.dataSaver}
              onValueChange={(v) => handleToggle('dataSaver', v)}
              trackColor={{ false: colors.border, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          }
        />
        <SettingsRow
          icon="smartphone"
          title="Haptic Feedback"
          subtitle="Subtle tactile vibrations on actions"
          isLast
          right={
            <Switch
              value={preferences.hapticsEnabled}
              onValueChange={(v) => handleToggle('hapticsEnabled', v)}
              trackColor={{ false: colors.border, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          }
        />
      </SettingsSection>
    </SettingsScreenShell>
  );
}

const styles = StyleSheet.create({
  themeGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  themeTile: {
    flex: 1,
    borderRadius: borderRadius.card,
    padding: 8,
    gap: 8,
  },
  miniCard: {
    borderRadius: 4,
    borderWidth: 1,
    padding: 8,
    gap: 5,
  },
  miniLineLg: {
    height: 6,
    width: '75%',
    borderRadius: 3,
  },
  miniLineSm: {
    height: 4,
    width: '50%',
    borderRadius: 2,
    opacity: 0.5,
  },
  themeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  themeLabel: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  checkDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  innerLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginTop: 16,
    marginBottom: 8,
  },
  segmentWrap: {
    flexDirection: 'row',
    borderRadius: borderRadius.card,
    padding: 3,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 4,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
  },
  livePreview: {
    marginTop: 14,
    padding: 12,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    gap: 5,
  },
  previewEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
});
