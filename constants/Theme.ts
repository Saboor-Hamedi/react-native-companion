import {
  useThemeContext,
  THEME_PALETTES,
  typography,
  spacing,
  borderRadius,
  shadows,
  ThemeColors,
  AppThemeMode,
} from '@/services/ThemeContext';

export { typography, spacing, borderRadius, shadows, THEME_PALETTES };
export type { ThemeColors, AppThemeMode };

export const palette = {
  ink: '#111827',
  inkSoft: '#1F2937',
  charcoal: '#374151',
  stone: '#6B7280',
  stoneMuted: '#9CA3AF',
  paper: '#F7F8FA',
  paperWarm: '#F1F5F9',
  white: '#FFFFFF',
  hairline: '#E5E7EB',
  crimson: '#EF4444',
  crimsonSoft: '#FEF2F2',
  paypalBlue: '#003087',
  success: '#059669',
  error: '#DC2626',
  overlay: 'rgba(17, 24, 39, 0.35)',
} as const;

export const colors: ThemeColors = THEME_PALETTES.paper;

export function useTheme() {
  return useThemeContext();
}
