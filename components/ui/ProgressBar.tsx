import { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { useTheme, borderRadius } from '@/constants/Theme';

interface ProgressBarProps {
  progress: number;
  height?: number;
  animated?: boolean;
  fillColor?: string;
  trackColor?: string;
}

export default function ProgressBar({
  progress,
  height = 10,
  animated = true,
  fillColor,
  trackColor,
}: ProgressBarProps) {
  const { colors } = useTheme();
  const widthAnim = useRef(new Animated.Value(0)).current;

  const clampedProgress = Math.min(Math.max(progress, 0), 1);

  useEffect(() => {
    if (animated) {
      Animated.timing(widthAnim, {
        toValue: clampedProgress,
        duration: 700,
        useNativeDriver: false,
      }).start();
    } else {
      widthAnim.setValue(clampedProgress);
    }
  }, [clampedProgress, animated, widthAnim]);

  const animatedWidth = widthAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View
      style={[
        styles.track,
        {
          height,
          borderRadius: borderRadius.full,
          backgroundColor: trackColor || colors.border,
        },
      ]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: clampedProgress * 100 }}
    >
      <Animated.View
        style={[
          styles.fill,
          {
            height,
            borderRadius: borderRadius.full,
            backgroundColor: fillColor || colors.primary,
            width: animatedWidth,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
