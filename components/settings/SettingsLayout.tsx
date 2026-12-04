import React from 'react';
import { View, Text, StyleSheet, Pressable, StatusBar, ScrollView, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useTheme, borderRadius } from '@/constants/Theme';
import ResponsiveContainer from '@/components/ui/ResponsiveContainer';

interface SettingsScreenShellProps {
  title: string;
  subtitle?: string;
  rightNode?: React.ReactNode;
  maxWidth?: number;
  refreshing?: boolean;
  onRefresh?: () => void;
  children: React.ReactNode;
}

export function SettingsScreenShell({
  title,
  subtitle,
  rightNode,
  maxWidth = 720,
  refreshing = false,
  onRefresh,
  children,
}: SettingsScreenShellProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colors.statusBarStyle} />

      <View
        style={[
          styles.topBar,
          {
            paddingTop: Math.max(insets.top + 8, 16),
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <ResponsiveContainer maxWidth={maxWidth} style={styles.topBarInner}>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.back();
            }}
            hitSlop={8}
            style={({ pressed }) => [
              styles.backBtn,
              { backgroundColor: colors.surfaceMuted },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Feather name="arrow-left" size={20} color={colors.text} />
          </Pressable>

          <View style={styles.titleCenter}>
            <Text style={[styles.topTitle, { color: colors.text }]} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={[styles.topSub, { color: colors.textSecondary }]} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>

          <View style={styles.rightSlot}>{rightNode ?? <View style={{ width: 38 }} />}</View>
        </ResponsiveContainer>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.text}
              colors={[colors.accent]}
              progressBackgroundColor={colors.surface}
            />
          ) : undefined
        }
        contentContainerStyle={{ paddingTop: 16, paddingBottom: Math.max(insets.bottom + 36, 48) }}
      >
        <ResponsiveContainer maxWidth={maxWidth}>{children}</ResponsiveContainer>
      </ScrollView>
    </View>
  );
}

export function SettingsSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{title}</Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

export function SettingsRow({
  icon,
  iconColor,
  iconBg,
  title,
  subtitle,
  right,
  badge,
  onPress,
  destructive = false,
  isLast = false,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  iconColor?: string;
  iconBg?: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  badge?: string;
  onPress?: () => void;
  destructive?: boolean;
  isLast?: boolean;
}) {
  const { colors } = useTheme();
  const resolvedIconColor = destructive ? colors.error : iconColor ?? colors.text;
  const resolvedIconBg = destructive
    ? 'rgba(239, 68, 68, 0.12)'
    : iconBg ?? colors.surfaceMuted;

  const inner = (
    <View
      style={[
        styles.row,
        !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border },
      ]}
    >
      <View style={[styles.rowIcon, { backgroundColor: resolvedIconBg }]}>
        <Feather name={icon} size={17} color={resolvedIconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={styles.rowTitleWrap}>
          <Text
            style={[styles.rowTitle, { color: destructive ? colors.error : colors.text }]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {badge ? (
            <View style={[styles.badgePill, { backgroundColor: colors.accent }]}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          ) : null}
        </View>
        {subtitle ? (
          <Text style={[styles.rowSub, { color: colors.textSecondary }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ??
        (onPress ? <Feather name="chevron-right" size={18} color={colors.textSecondary} /> : null)}
    </View>
  );

  if (!onPress) return inner;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.72 }}>
      {inner}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    borderBottomWidth: 1,
    paddingBottom: 12,
  },
  topBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  topSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  rightSlot: {
    minWidth: 38,
    alignItems: 'flex-end',
  },
  section: {
    marginTop: 18,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  card: {
    borderRadius: borderRadius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowTitle: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  badgePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});
