import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Image, Platform, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/constants/Theme';
import { useAuth } from '@/services/AuthContext';
import { usePostCreator } from '@/services/PostCreatorContext';
import { canManagePosts } from '@/utils/roles';
import OfflineStatusStrip from '@/components/ui/OfflineStatusStrip';

interface TabItemProps {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  active?: boolean;
  avatarUrl?: string;
  onPress: () => void;
}

function TabItem({ icon, label, active = false, avatarUrl, onPress }: TabItemProps) {
  const { colors } = useTheme();
  const color = active ? colors.accent : colors.textSecondary;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const indicatorAnim = useRef(new Animated.Value(active ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(indicatorAnim, {
      toValue: active ? 1 : 0,
      friction: 7,
      tension: 180,
      useNativeDriver: true,
    }).start();

    if (active) {
      scaleAnim.setValue(0.88);
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 220,
        useNativeDriver: true,
      }).start();
    }
  }, [active, indicatorAnim, scaleAnim]);

  return (
    <Pressable
      onPress={() => {
        Animated.sequence([
          Animated.timing(scaleAnim, { toValue: 0.88, duration: 70, useNativeDriver: true }),
          Animated.spring(scaleAnim, { toValue: 1, friction: 5, tension: 220, useNativeDriver: true }),
        ]).start();
        onPress();
      }}
      style={styles.tabItem}
    >
      <Animated.View
        style={[
          styles.activeDotBar,
          {
            backgroundColor: colors.accent,
            opacity: indicatorAnim,
            transform: [{ scaleX: indicatorAnim }],
          },
        ]}
      />
      <Animated.View style={{ transform: [{ scale: scaleAnim }], alignItems: 'center', gap: 4 }}>
        {avatarUrl ? (
          <Image
            source={{ uri: avatarUrl }}
            style={[
              styles.avatarIcon,
              { borderColor: active ? colors.accent : colors.border },
            ]}
          />
        ) : (
          <Feather name={icon} size={21} color={color} />
        )}
        <Text
          style={[
            styles.tabLabel,
            { color: active ? colors.text : colors.textSecondary },
            active && { fontWeight: '800' },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export default function BottomTabBar({ state, navigation, emitter, navigateToTab }: any) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { user } = useAuth();
  const { openPostCreator } = usePostCreator();

  const currentRouteName = state.routes[state.index]?.name;
  const canCreate = canManagePosts(user);

  const goToTab = (routeName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const targetRoute = state.routes.find((r: any) => r.name === routeName);
    if (!targetRoute) return;

    const isFocused = currentRouteName === routeName;
    const emit = navigation?.emit ?? emitter?.emit;
    const event = emit
      ? emit({ type: 'tabPress', target: targetRoute.key, canPreventDefault: true })
      : { defaultPrevented: false };

    if (!isFocused && !event.defaultPrevented) {
      if (navigation?.navigate) {
        navigation.navigate(targetRoute.name, targetRoute.params);
      } else if (navigateToTab) {
        navigateToTab(targetRoute.key);
      }
    }
  };

  return (
    <View
      style={[
        styles.barContainer,
        {
          backgroundColor: colors.tabBar,
          borderColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 10),
        },
      ]}
    >
      <View style={styles.barInner}>
        {/* Feed is always visible (even when logged out!) */}
        <TabItem
          icon="book-open"
          label="Feed"
          active={currentRouteName === 'index'}
          onPress={() => goToTab('index')}
        />

        {/* AI only works when signed in */}
        {user ? (
          <TabItem
            icon="cpu"
            label="AI"
            active={false}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/ai');
            }}
          />
        ) : null}

        {/* Dead-Center Larger Create Button (Admin & Manager) */}
        {canCreate && (
          <View style={styles.centerSlot}>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                openPostCreator();
              }}
              style={({ pressed }) => [
                styles.createBtn,
                {
                  backgroundColor: colors.accent,
                  borderColor: colors.tabBar,
                },
                pressed && { transform: [{ scale: 0.93 }], opacity: 0.92 },
              ]}
            >
              <Feather name="plus" size={26} color="#FFFFFF" />
            </Pressable>
          </View>
        )}

        {/* Profile / Sign In */}
        <TabItem
          icon={user ? 'user' : 'log-in'}
          label={user ? 'Profile' : 'Sign In'}
          active={currentRouteName === 'profile'}
          avatarUrl={user?.avatarUrl}
          onPress={() => (user ? goToTab('profile') : router.push('/auth'))}
        />

        {/* Settings only shown when signed in */}
        {user ? (
          <TabItem
            icon="settings"
            label="Settings"
            active={false}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/settings');
            }}
          />
        ) : null}
      </View>

      {/* Compact full-width connectivity strip directly underneath the footer buttons */}
      <OfflineStatusStrip />
    </View>
  );
}

const styles = StyleSheet.create({
  barContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    paddingHorizontal: 6,
    overflow: 'visible',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: -6 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
      },
      android: {
        elevation: 16,
      },
      default: {},
    }),
  },
  barInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 54,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    overflow: 'visible',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    position: 'relative',
  },
  activeDotBar: {
    position: 'absolute',
    top: -8,
    width: 24,
    height: 3,
    borderRadius: 2,
  },
  avatarIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  createBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 4,
    marginTop: -30, // Half above the rounded footer, half inside
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 12,
    elevation: 8,
  },
});
