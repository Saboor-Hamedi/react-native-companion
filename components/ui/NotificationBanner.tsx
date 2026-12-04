import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import {
  AppNotification,
  subscribeToNotifications,
  removeNotification,
  clearAllNotifications,
} from '@/services/notificationStore';
import { useTheme, borderRadius } from '@/constants/Theme';

export default function NotificationBanner() {
  const { colors } = useTheme();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const insets = useSafeAreaInsets();
  const [slideAnim] = useState(() => new Animated.Value(-160));

  useEffect(() => {
    const unsubscribe = subscribeToNotifications((notifs) => {
      setNotifications(notifs);
      if (notifs.length > 0) {
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 70,
          friction: 10,
        }).start();
      } else {
        Animated.timing(slideAnim, {
          toValue: -160,
          duration: 200,
          useNativeDriver: true,
        }).start();
      }
    });
    return () => unsubscribe();
  }, [slideAnim]);

  if (notifications.length === 0) {
    return null;
  }

  const visibleNotifications = notifications.slice(0, 3);
  const extraCount = notifications.length - 3;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          top: Math.max(insets.top + 8, 18),
          transform: [{ translateY: slideAnim }],
        },
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.stackContainer}>
        {visibleNotifications.map((notif, index) => {
          const accent = notif.color || colors.accent;
          return (
            <View
              key={notif.id}
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
                index > 0 && { marginTop: 8, opacity: 0.94 - index * 0.08 },
              ]}
            >
              <View style={[styles.accentBar, { backgroundColor: accent }]} />
              <View style={styles.cardInner}>
                <View style={[styles.iconBox, { backgroundColor: `${accent}18` }]}>
                  <Feather name={(notif.iconName as any) || 'bell'} size={16} color={accent} />
                </View>

                <View style={styles.textWrap}>
                  <Text style={[styles.titleText, { color: colors.text }]} numberOfLines={1}>
                    {notif.title}
                  </Text>
                  <Text
                    style={[styles.bodyText, { color: colors.textSecondary }]}
                    numberOfLines={2}
                  >
                    {notif.body}
                  </Text>
                </View>

                <Pressable
                  onPress={() => removeNotification(notif.id)}
                  hitSlop={12}
                  style={styles.closeBtn}
                >
                  <Feather name="x" size={16} color={colors.textSecondary} />
                </Pressable>
              </View>
            </View>
          );
        })}

        {notifications.length > 1 && (
          <View
            style={[
              styles.multiFooter,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.multiText, { color: colors.textSecondary }]}>
              {extraCount > 0
                ? `+${extraCount} more alert${extraCount > 1 ? 's' : ''}`
                : `${notifications.length} notifications`}
            </Text>
            <Pressable onPress={clearAllNotifications} hitSlop={8}>
              <Text style={[styles.clearText, { color: colors.accent }]}>Clear All</Text>
            </Pressable>
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 99999,
  },
  stackContainer: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  card: {
    flexDirection: 'row',
    borderRadius: borderRadius.card,
    borderWidth: 1,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.14,
        shadowRadius: 14,
      },
      android: {
        elevation: 10,
      },
      default: {},
    }),
  },
  accentBar: {
    width: 4,
  },
  cardInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 11,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textWrap: {
    flex: 1,
  },
  titleText: {
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: -0.1,
  },
  bodyText: {
    fontSize: 12.5,
    lineHeight: 17,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  multiFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    marginTop: 6,
  },
  multiText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  clearText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});
