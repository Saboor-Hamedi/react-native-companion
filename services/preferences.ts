import { loadItem, saveItem, STORAGE_KEYS } from '@/services/storage';

export type ReadingFontSize = 'small' | 'medium' | 'large';
export type ReadingTheme = 'paper' | 'warm' | 'night';

export interface UserPreferences {
  readingFontSize: ReadingFontSize;
  readingTheme: ReadingTheme;
  notificationsEnabled: boolean;
  hapticsEnabled: boolean;
  autoplayMedia: boolean;
  dataSaver: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  readingFontSize: 'medium',
  readingTheme: 'paper',
  notificationsEnabled: true,
  hapticsEnabled: true,
  autoplayMedia: true,
  dataSaver: false,
};

export const READING_THEME_STYLES: Record<
  ReadingTheme,
  { label: string; bg: string; surface: string; text: string; secondary: string; border: string; swatch: string }
> = {
  paper: {
    label: 'Paper',
    bg: '#FFFFFF',
    surface: '#F8FAFC',
    text: '#0F172A',
    secondary: '#64748B',
    border: '#E2E8F0',
    swatch: '#FFFFFF',
  },
  warm: {
    label: 'Warm',
    bg: '#FAF6F0',
    surface: '#F4ECE1',
    text: '#1C1917',
    secondary: '#78716C',
    border: '#E7DDD0',
    swatch: '#FAF6F0',
  },
  night: {
    label: 'Night',
    bg: '#0F172A',
    surface: '#1E293B',
    text: '#F8FAFC',
    secondary: '#94A3B8',
    border: '#334155',
    swatch: '#0F172A',
  },
};

export const READING_FONT_SCALE: Record<ReadingFontSize, { label: string; scale: number; previewSize: number }> = {
  small: { label: 'Compact', scale: 0.92, previewSize: 13 },
  medium: { label: 'Standard', scale: 1.0, previewSize: 15 },
  large: { label: 'Large', scale: 1.15, previewSize: 17 },
};

export async function loadPreferences(): Promise<UserPreferences> {
  const saved = await loadItem<Partial<UserPreferences>>(STORAGE_KEYS.USER_PREFS, {});
  return { ...DEFAULT_PREFERENCES, ...saved };
}

export async function updatePreferences(partial: Partial<UserPreferences>): Promise<UserPreferences> {
  const current = await loadPreferences();
  const next = { ...current, ...partial };
  await saveItem(STORAGE_KEYS.USER_PREFS, next);
  return next;
}
