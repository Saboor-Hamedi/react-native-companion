import React, { useEffect, useRef } from 'react';
import { Text, StyleSheet, Animated } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useNetwork } from '@/services/NetworkContext';

/**
 * Compact, non-intrusive connectivity strip placed underneath the footer buttons.
 * Shows "Disconnected" when offline and briefly "Back online" when reconnected.
 */
export default function OfflineStatusStrip() {
  const { isOnline, justReconnected } = useNetwork();
  const visible = !isOnline || justReconnected;

  const anim = useRef(new Animated.Value(visible ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: visible ? 1 : 0,
      duration: 220,
      useNativeDriver: false,
    }).start();
  }, [visible, anim]);

  const height = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 22],
  });

  const marginTop = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });

  const bgColor = !isOnline ? '#DC2626' : '#059669';

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.strip,
        {
          height,
          marginTop,
          opacity: anim,
          backgroundColor: bgColor,
        },
      ]}
    >
      <Feather
        name={!isOnline ? 'wifi-off' : 'wifi'}
        size={11}
        color="#FFFFFF"
      />
      <Text style={styles.text} numberOfLines={1}>
        {!isOnline ? 'Disconnected · Offline' : 'Back online'}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  strip: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 4,
    overflow: 'hidden',
  },
  text: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
