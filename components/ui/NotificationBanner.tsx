import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { AppNotification, subscribeToNotifications, removeNotification, clearAllNotifications } from '@/services/notificationStore';
import { shadows, borderRadius } from '@/constants/Theme';

export default function NotificationBanner() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const insets = useSafeAreaInsets();
  const [slideAnim] = useState(() => new Animated.Value(-200));

  useEffect(() => {
    const unsubscribe = subscribeToNotifications((notifs) => {
      setNotifications(notifs);
      if (notifs.length > 0) {
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 60,
          friction: 9,
        }).start();
      } else {
        Animated.timing(slideAnim, {
          toValue: -200,
          duration: 250,
          useNativeDriver: true,
        }).start();
      }
    });
    return () => unsubscribe();
  }, [slideAnim]);

  if (notifications.length === 0) {
    return null;
  }

  // Display top 3 notifications in stack to handle multiple app alerts cleanly
  const visibleNotifications = notifications.slice(0, 3);
  const extraCount = notifications.length - 3;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          top: Math.max(insets.top + 8, 20),
          transform: [{ translateY: slideAnim }],
        },
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.stackContainer}>
        {visibleNotifications.map((notif, index) => (
          <View
            key={notif.id}
            style={[
              styles.card,
              shadows.lg,
              index > 0 && { marginTop: 8, opacity: 0.95 - index * 0.1 },
            ]}
          >
            {/* Top Row: Smaller icon on the left top + Title of the content */}
            <View style={styles.topRow}>
              <View style={[styles.iconCircle, { backgroundColor: `${notif.color || '#2563EB'}15` }]}>
                <Feather name={(notif.iconName as any) || 'bell'} size={14} color={notif.color || '#2563EB'} />
              </View>
              <Text style={styles.titleText} numberOfLines={1}>
                {notif.title}
              </Text>
              <Text style={styles.timeText}>{notif.timestamp}</Text>
              <Pressable
                onPress={() => removeNotification(notif.id)}
                hitSlop={12}
                style={styles.closeBtn}
              >
                <Feather name="x" size={16} color="#94A3B8" />
              </Pressable>
            </View>

            {/* Bottom Row: Content itself, truncated to handle multiple notifications */}
            <Text style={styles.bodyText} numberOfLines={2} ellipsizeMode="tail">
              {notif.body}
            </Text>
          </View>
        ))}

        {/* Footer when multiple notifications stack */}
        {notifications.length > 1 && (
          <View style={styles.multiFooter}>
            <Text style={styles.multiText}>
              {extraCount > 0 ? `+${extraCount} more alert${extraCount > 1 ? 's' : ''}` : `${notifications.length} active notifications`}
            </Text>
            <Pressable onPress={clearAllNotifications} style={styles.clearBtn}>
              <Text style={styles.clearText}>Clear All</Text>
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
    left: 16,
    right: 16,
    zIndex: 99999,
  },
  stackContainer: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.xl,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  iconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  titleText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  timeText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
    marginHorizontal: 8,
  },
  closeBtn: {
    padding: 2,
  },
  bodyText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
    paddingLeft: 36, // Indent content slightly under title for clean hierarchy
  },
  multiFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    marginTop: 6,
  },
  multiText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '600',
  },
  clearBtn: {
    backgroundColor: '#334155',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  clearText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});
