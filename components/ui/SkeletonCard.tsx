import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';

export default function SkeletonCard() {
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0, duration: 1000, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [shimmer]);

  const opacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <Animated.View style={[styles.avatar, { opacity }]} />
        <View style={styles.headerLines}>
          <Animated.View style={[styles.line, { width: '50%', opacity }]} />
          <Animated.View style={[styles.line, { width: '30%', opacity, marginTop: 6 }]} />
        </View>
      </View>
      {/* Image area */}
      <Animated.View style={[styles.image, { opacity }]} />
      {/* Content lines */}
      <View style={styles.content}>
        <Animated.View style={[styles.line, { width: '90%', opacity }]} />
        <Animated.View style={[styles.line, { width: '75%', opacity, marginTop: 8 }]} />
        <Animated.View style={[styles.line, { width: '60%', opacity, marginTop: 8 }]} />
      </View>
      {/* Footer */}
      <View style={styles.footer}>
        <Animated.View style={[styles.footerBtn, { width: 60, opacity }]} />
        <Animated.View style={[styles.footerBtn, { width: 80, opacity, marginLeft: 'auto' }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 5,
    marginBottom: 12,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
  },
  headerLines: {
    flex: 1,
  },
  line: {
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
  },
  image: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#E2E8F0',
  },
  content: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  footerBtn: {
    height: 16,
    width: 60,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
});
