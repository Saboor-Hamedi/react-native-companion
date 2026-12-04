import React from 'react';
import { View, StyleSheet, useWindowDimensions, ViewStyle } from 'react-native';

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const isTablet = width >= 680 && width < 1024;
  const isPhone = width < 680;
  const horizontalPadding = isDesktop ? 32 : isTablet ? 24 : 14;
  const kpiColumns = isDesktop ? 4 : isTablet ? 4 : 2;

  return { width, height, isPhone, isTablet, isDesktop, horizontalPadding, kpiColumns };
}

interface ResponsiveContainerProps {
  children: React.ReactNode;
  maxWidth?: number;
  style?: ViewStyle | ViewStyle[];
}

export default function ResponsiveContainer({
  children,
  maxWidth = 720,
  style,
}: ResponsiveContainerProps) {
  const { horizontalPadding } = useResponsive();
  return (
    <View
      style={[
        styles.wrapper,
        { maxWidth, paddingHorizontal: horizontalPadding },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    alignSelf: 'center',
  },
});
