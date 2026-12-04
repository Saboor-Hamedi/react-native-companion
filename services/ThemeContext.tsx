import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Platform, View, Animated, StyleSheet, Easing } from 'react-native';
import {
  loadPreferences,
  updatePreferences,
  DEFAULT_PREFERENCES,
  ReadingTheme,
  ReadingFontSize,
  UserPreferences,
} from '@/services/preferences';

export type AppThemeMode = ReadingTheme; // 'paper' (Light White) | 'warm' | 'night' (Dark)

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  tabBar: string;
  text: string;
  textSecondary: string;
  textInverse: string;
  primary: string;
  accent: string;
  border: string;
  success: string;
  error: string;
  overlay: string;
  statusBarStyle: 'dark-content' | 'light-content';
  expoStatusBar: 'dark' | 'light';
}

export const THEME_PALETTES: Record<AppThemeMode, ThemeColors> = {
  paper: {
    background: '#F5F5F3',
    surface: '#FFFFFF',
    surfaceMuted: '#EFEFED',
    tabBar: '#FFFFFF',
    text: '#141413',
    textSecondary: '#6E6D6A',
    textInverse: '#FFFFFF',
    primary: '#141413',
    accent: '#E5484D',
    border: '#E6E5E1',
    success: '#059669',
    error: '#DC2626',
    overlay: 'rgba(20, 20, 19, 0.36)',
    statusBarStyle: 'dark-content',
    expoStatusBar: 'dark',
  },
  warm: {
    background: '#F3EEE4',
    surface: '#FCF9F2',
    surfaceMuted: '#EAE3D5',
    tabBar: '#FCF9F2',
    text: '#221D18',
    textSecondary: '#7A7065',
    textInverse: '#FCF9F2',
    primary: '#221D18',
    accent: '#D14343',
    border: '#E2D9C7',
    success: '#059669',
    error: '#DC2626',
    overlay: 'rgba(34, 29, 24, 0.38)',
    statusBarStyle: 'dark-content',
    expoStatusBar: 'dark',
  },
  night: {
    background: '#0C0E12',
    surface: '#14171F',
    surfaceMuted: '#1E232F',
    tabBar: '#14171F',
    text: '#F2F4F7',
    textSecondary: '#949BA8',
    textInverse: '#0C0E12',
    primary: '#F2F4F7',
    accent: '#F06A6A',
    border: '#232936',
    success: '#10B981',
    error: '#F87171',
    overlay: 'rgba(0, 0, 0, 0.62)',
    statusBarStyle: 'light-content',
    expoStatusBar: 'light',
  },
};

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
    tight: 1.15,
    normal: 1.5,
    relaxed: 1.75,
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
  card: 5,
  md: 8,
  lg: 12,
  xl: 16,
  dock: 24,
  full: 9999,
} as const;

export const shadows = {
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.09,
    shadowRadius: 14,
    elevation: 5,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 12,
  },
} as const;

interface ThemeContextValue {
  mode: AppThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  preferences: UserPreferences;
  fontSize: ReadingFontSize;
  setThemeMode: (mode: AppThemeMode) => Promise<void>;
  setPref: (partial: Partial<UserPreferences>) => Promise<void>;
  typography: typeof typography;
  spacing: typeof spacing;
  borderRadius: typeof borderRadius;
  shadows: typeof shadows;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'paper',
  isDark: false,
  colors: THEME_PALETTES.paper,
  preferences: DEFAULT_PREFERENCES,
  fontSize: 'medium',
  setThemeMode: async () => {},
  setPref: async () => {},
  typography,
  spacing,
  borderRadius,
  shadows,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [transitionColor, setTransitionColor] = useState<string | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadPreferences().then(setPreferences);
  }, []);

  const setPref = useCallback(async (partial: Partial<UserPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...partial }));
    await updatePreferences(partial);
  }, []);

  const setThemeMode = useCallback(
    async (nextMode: AppThemeMode) => {
      const currentMode = preferences.readingTheme || 'paper';
      if (nextMode !== currentMode) {
        const prevBg = THEME_PALETTES[currentMode]?.background ?? '#FFFFFF';
        setTransitionColor(prevBg);
        fadeAnim.setValue(0.75);
        await setPref({ readingTheme: nextMode });
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start(() => setTransitionColor(null));
      } else {
        await setPref({ readingTheme: nextMode });
      }
    },
    [fadeAnim, preferences.readingTheme, setPref]
  );

  const value = useMemo<ThemeContextValue>(() => {
    const mode = preferences.readingTheme || 'paper';
    return {
      mode,
      isDark: mode === 'night',
      colors: THEME_PALETTES[mode] ?? THEME_PALETTES.paper,
      preferences,
      fontSize: preferences.readingFontSize || 'medium',
      setThemeMode,
      setPref,
      typography,
      spacing,
      borderRadius,
      shadows,
    };
  }, [preferences, setThemeMode, setPref]);

  return (
    <ThemeContext.Provider value={value}>
      <View style={{ flex: 1 }}>
        {children}
        {transitionColor ? (
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: transitionColor, opacity: fadeAnim, zIndex: 9999 },
            ]}
          />
        ) : null}
      </View>
    </ThemeContext.Provider>
  );
}

export function useThemeContext() {
  return useContext(ThemeContext);
}
