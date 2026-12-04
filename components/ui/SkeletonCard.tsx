import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { useTheme, borderRadius } from '@/constants/Theme';

export default function SkeletonCard() {
  const { colors } = useTheme();
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 1, duration: 950, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0, duration: 950, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [shimmer]);

  const opacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.78],
  });

  const blockBg = colors.surfaceMuted;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.header}>
        <Animated.View style={[styles.avatar, { backgroundColor: blockBg, opacity }]} />
        <View style={styles.headerLines}>
          <Animated.View style={[styles.line, { width: '48%', backgroundColor: blockBg, opacity }]} />
          <Animated.View
            style={[styles.line, { width: '28%', backgroundColor: blockBg, opacity, marginTop: 6 }]}
          />
        </View>
      </View>

      <Animated.View style={[styles.image, { backgroundColor: blockBg, opacity }]} />

      <View style={styles.content}>
        <Animated.View style={[styles.line, { width: '88%', backgroundColor: blockBg, opacity }]} />
        <Animated.View
          style={[styles.line, { width: '72%', backgroundColor: blockBg, opacity, marginTop: 8 }]}
        />
        <Animated.View
          style={[styles.line, { width: '56%', backgroundColor: blockBg, opacity, marginTop: 8 }]}
        />
      </View>

      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <Animated.View style={[styles.footerBtn, { width: 54, backgroundColor: blockBg, opacity }]} />
        <Animated.View
          style={[styles.footerBtn, { width: 32, backgroundColor: blockBg, opacity, marginLeft: 'auto' }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius.card,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 8,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  headerLines: {
    flex: 1,
  },
  line: {
    height: 11,
    borderRadius: 4,
  },
  image: {
    width: '100%',
    aspectRatio: 16 / 10,
  },
  content: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    gap: 12,
    borderTopWidth: 1,
  },
  footerBtn: {
    height: 14,
    borderRadius: 4,
  },
});
