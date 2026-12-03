import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated, Pressable, Image } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';

import { useAuth } from '@/services/AuthContext';

function AnimatedTabIcon({
  name,
  focused,
}: {
  name: React.ComponentProps<typeof Feather>['name'];
  focused: boolean;
}) {
  const scaleAnim = useRef(new Animated.Value(focused ? 1.15 : 1)).current;
  const translateYAnim = useRef(new Animated.Value(focused ? -2 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: focused ? 1.15 : 1,
        friction: 5,
        tension: 100,
        useNativeDriver: true,
      }),
      Animated.spring(translateYAnim, {
        toValue: focused ? -2 : 0,
        friction: 6,
        tension: 100,
        useNativeDriver: true,
      }),
    ]).start();
  }, [focused, scaleAnim, translateYAnim]);

  return (
    <Animated.View
      style={{
        transform: [{ scale: scaleAnim }, { translateY: translateYAnim }],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Feather name={name} color={focused ? '#EF4444' : '#94A3B8'} size={24} />
    </Animated.View>
  );
}

function CustomTabBar({ state, descriptors, navigation, insets, user }: any) {
  // Filter out hidden routes by name explicitly to avoid tangling
  const hiddenRoutes = ['lessons'];
  if (user?.role !== 'admin') hiddenRoutes.push('chat'); // hide chat for non-admin
  
  const visibleRoutes = state.routes.filter(
    (route: any) => !hiddenRoutes.includes(route.name)
  );

  const currentRouteName = state.routes[state.index]?.name;
  if (currentRouteName === 'chat') return null;

  const isAdmin = user?.role === 'admin';
  const renderRoutes = [...visibleRoutes];
  
  if (isAdmin) {
    const middleIndex = Math.ceil(renderRoutes.length / 2);
    renderRoutes.splice(middleIndex, 0, { isSpacer: true, key: 'spacer' });
  }

  return (
    <View style={[styles.tabBarContainer, { paddingBottom: insets.bottom > 0 ? insets.bottom : 20 }]}>
      <View style={styles.tabBarInner}>
        {renderRoutes.map((route: any, index: number) => {
          if (route.isSpacer) {
            return <View key={route.key} style={styles.spacer} />;
          }

          const { options } = descriptors[route.key];
          const label = options.title !== undefined ? options.title : route.name;
          const isFocused = state.index === state.routes.findIndex((r: any) => r.key === route.key);

          const onPress = () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <Pressable key={route.key} onPress={onPress} style={styles.tabButton}>
              {options.tabBarIcon ? (
                options.tabBarIcon({ focused: isFocused, color: isFocused ? '#EF4444' : '#94A3B8', size: 24 })
              ) : null}
              <Text style={[styles.tabLabel, { color: isFocused ? '#EF4444' : '#94A3B8' }]} numberOfLines={1}>
                {label.toUpperCase()}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { user, isLoading } = useAuth();
  
  if (isLoading) return null;

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} insets={insets} user={user} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Feed',
          tabBarIcon: ({ focused }) => <AnimatedTabIcon name="layers" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="lessons"
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: 'Chat',
          tabBarIcon: ({ focused }) => <AnimatedTabIcon name="message-circle" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendar',
          tabBarIcon: ({ focused }) => <AnimatedTabIcon name="calendar" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => {
            if (user?.avatarUrl) {
              return (
                <Animated.View style={{ transform: [{ scale: focused ? 1.15 : 1 }, { translateY: focused ? -2 : 0 }] }}>
                  <Image 
                    source={{ uri: user.avatarUrl }} 
                    style={{ width: 24, height: 24, borderRadius: 12, borderWidth: focused ? 2 : 0, borderColor: '#EF4444' }} 
                  />
                </Animated.View>
              );
            }
            return <AnimatedTabIcon name="user" focused={focused} />;
          },
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    elevation: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  tabBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 50,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: {
    width: 60, // Space for the floating red FAB
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 4,
    letterSpacing: 0.5,
  }
});
