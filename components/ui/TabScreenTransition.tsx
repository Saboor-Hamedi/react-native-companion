import React, { useRef, useCallback } from 'react';
import { Animated, Easing, ViewStyle, StyleProp } from 'react-native';
import { useFocusEffect } from 'expo-router';

interface TabScreenTransitionProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Gentle upward glide distance in px (default 8) */
  distance?: number;
  /** Animation duration in ms (default 200) */
  duration?: number;
}

/**
 * Ultra-lightweight 60fps native-driver fade + gentle glide wrapper
 * for smooth transitions whenever a tab or screen gains focus.
 */
export default function TabScreenTransition({
  children,
  style,
  distance = 8,
  duration = 200,
}: TabScreenTransitionProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(distance)).current;

  useFocusEffect(
    useCallback(() => {
      opacity.setValue(0);
      translateY.setValue(distance);

      const anim = Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]);

      anim.start();
      return () => anim.stop();
    }, [opacity, translateY, distance, duration])
  );

  return (
    <Animated.View style={[{ flex: 1, opacity, transform: [{ translateY }] }, style]}>
      {children}
    </Animated.View>
  );
}
