import { Share, Platform } from 'react-native';
import { Post } from '@/features/posts/PostManager';
import { getApiBase } from '@/utils/apiBase';
import { slugifyTitle, estimateReadingTime } from '@/utils/format';

const PUBLIC_WEB_URL =
  process.env.EXPO_PUBLIC_APP_URL?.replace(/\/$/, '') || 'https://companion.app';

/**
 * Builds a clean, human-readable share URL with slug + post ID.
 * Example: https://companion.app/api/share/how-neural-networks-learn--<uuid>
 * When EXPO_PUBLIC_APP_URL points to your deployed domain, social apps
 * (WhatsApp, Telegram, iMessage, X) render the Companion icon, cover image, and title.
 */
export function buildPostShareUrl(post: Pick<Post, 'id' | 'title'>): string {
  const slug = slugifyTitle(post.title);
  const base = process.env.EXPO_PUBLIC_APP_URL?.replace(/\/$/, '') || getApiBase() || PUBLIC_WEB_URL;
  const identifier = slug ? `${slug}--${post.id}` : post.id;
  return `${base}/api/share/${identifier}`;
}

export function extractPostIdFromSlug(rawId: string): string {
  if (!rawId) return rawId;
  const parts = rawId.split('--');
  return parts.length > 1 ? parts[parts.length - 1] : rawId;
}

export async function sharePost(
  post: Pick<Post, 'id' | 'title' | 'author' | 'content'>
): Promise<void> {
  try {
    const url = buildPostShareUrl(post);
    const readTime = post.content ? estimateReadingTime(post.content) : '';
    const subtitle = readTime ? `By ${post.author} · ${readTime}` : `By ${post.author}`;
    const message = `${post.title}\n${subtitle}\n\nRead on Companion:\n${url}`;

    await Share.share(
      Platform.OS === 'ios'
        ? { title: `${post.title} — Companion`, message, url }
        : { title: `${post.title} — Companion`, message }
    );
  } catch (error) {
    console.error('Error sharing post:', error);
  }
}
