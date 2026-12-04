import { loadItem, saveItem, STORAGE_KEYS } from '@/services/storage';
export { timeAgo, formatPrice, formatCount, estimateReadingTime, slugifyTitle } from '@/utils/format';
export { sharePost, buildPostShareUrl, extractPostIdFromSlug } from '@/utils/share';

export const POST_CATEGORIES = ['Study Notes', 'Discussion', 'Question', 'Resources', 'Tips'] as const;
export const FEED_CATEGORIES = ['All', ...POST_CATEGORIES] as const;
export const POST_TONES = ['Professional', 'Casual', 'Academic', 'Summary'] as const;
export type PostTone = (typeof POST_TONES)[number];

export interface ThumbnailStyleOption {
  id: string;
  colors: [string, string];
}

export const THUMBNAIL_STYLES: ThumbnailStyleOption[] = [
  { id: 'gradient-blue', colors: ['#4FACFE', '#00F2FE'] },
  { id: 'gradient-orange', colors: ['#FA709A', '#FEE140'] },
  { id: 'gradient-purple', colors: ['#667EEA', '#764BA2'] },
  { id: 'gradient-green', colors: ['#43E97B', '#38F9D7'] },
  { id: 'solid-dark', colors: ['#0F172A', '#1E293B'] },
];

export function getThumbnailColors(styleId?: string): [string, string] {
  if (!styleId) return ['#F1F5F9', '#E2E8F0'];
  return THUMBNAIL_STYLES.find((t) => t.id === styleId)?.colors ?? ['#F1F5F9', '#E2E8F0'];
}

export async function getBookmarkedPostIds(): Promise<string[]> {
  return loadItem<string[]>(STORAGE_KEYS.BOOKMARKS, []);
}

export async function toggleBookmarkPost(postId: string): Promise<boolean> {
  const existing = await getBookmarkedPostIds();
  const isBookmarked = existing.includes(postId);
  const next = isBookmarked ? existing.filter((id) => id !== postId) : [postId, ...existing];
  await saveItem(STORAGE_KEYS.BOOKMARKS, next);
  return !isBookmarked;
}
