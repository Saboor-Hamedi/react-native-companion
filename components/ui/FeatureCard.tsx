import React from 'react';
import { View, StyleSheet, Pressable, StyleProp, ViewStyle } from 'react-native';
import { useTheme, borderRadius, shadows } from '@/constants/Theme';
import { LinearGradient } from 'expo-linear-gradient';

interface FeatureCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  gradientColors?: readonly [string, string, ...string[]];
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  start?: { x: number; y: number };
  end?: { x: number; y: number };
}

export default function FeatureCard({
  children,
  onPress,
  gradientColors,
  style,
  contentStyle,
  start = { x: 0, y: 0 },
  end = { x: 1, y: 1 },
}: FeatureCardProps) {
  const { colors } = useTheme();

  const innerStyle = [
    styles.cardInner,
    !gradientColors && {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
    },
    contentStyle,
  ];

  const renderContent = () => {
    if (gradientColors) {
      return (
        <LinearGradient
          colors={gradientColors}
          start={start}
          end={end}
          style={[styles.cardInner, contentStyle]}
        >
          {children}
        </LinearGradient>
      );
    }
    return <View style={innerStyle}>{children}</View>;
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.container,
          shadows.md,
          style,
          { opacity: pressed ? 0.95 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        ]}
      >
        {renderContent()}
      </Pressable>
    );
  }

  return (
    <View style={[styles.container, shadows.md, style]}>
      {renderContent()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    borderRadius: borderRadius.xl,
  },
  cardInner: {
    borderRadius: borderRadius.xl,
    padding: 20,
    overflow: 'hidden',
    flexGrow: 1,
  },
});
