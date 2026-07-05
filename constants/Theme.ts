import { Platform } from 'react-native';

export const palette = {
  black: '#111111',
  charcoal: '#333333',
  white: '#FFFFFF',
  warmBeige: '#F4E9DF',
  warmBeigeDarker: '#E8DACB',
  warmBorder: '#E5D5C5',
  editorialRed: '#D93838',
  mutedGray: '#737373',
  success: '#10B981',
  error: '#EF4444',
  overlay: 'rgba(17, 17, 17, 0.4)',
} as const;

export interface ThemeColors {
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  textInverse: string;
  primary: string;
  accent: string;
  border: string;
  success: string;
  error: string;
  overlay: string;
}

export const typography = {
  fonts: {
    serif: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    sans: Platform.OS === 'ios' ? 'System' : 'sans-serif',
  },

  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 18,
    xl: 22,
    xxl: 28,
    display: 36,
  },

  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    heavy: '900' as const,
  },

  lineHeights: {
    tight: 1.1,
    normal: 1.5,
    relaxed: 1.8,
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 24,
  full: 9999,
} as const;

export const shadows = {
  sm: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  md: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  lg: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
} as const;

export const colors: ThemeColors = {
  background: palette.warmBeige,
  surface: palette.white,
  text: palette.black,
  textSecondary: palette.mutedGray,
  textInverse: palette.white,
  primary: palette.black,
  accent: palette.editorialRed,
  border: palette.warmBorder,
  success: palette.success,
  error: palette.error,
  overlay: palette.overlay,
};

export function useTheme() {
  return { colors, typography, spacing, borderRadius, shadows };
}
