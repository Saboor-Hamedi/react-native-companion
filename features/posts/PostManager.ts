import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBase } from '@/utils/apiBase';
import { getAuthHeaders } from '@/services/authHeaders';

const POSTS_STORAGE_KEY = '@companion_community_posts_v2';

export interface Post {
  id: string;
  authorId?: string;
  title: string;
  content: string;
  prompt: string;
  tone: string;
  author: string;
  authorAvatar?: string;
  createdAt: string;
  likes: number;
  tags: string[];
  isLiked?: boolean;
  coverImage?: string;
  youtubeUrl?: string;
  category?: string;
  thumbnailStyle?: string;
  status?: 'public' | 'private';
  price?: number;
  hasPurchased?: boolean;
}

export type PostEvent =
  | { type: 'created'; post: Post }
  | { type: 'updated'; post: Post }
  | { type: 'deleted'; postId: string };

type PostEventListener = (event: PostEvent) => void;
const postListeners = new Set<PostEventListener>();

export function subscribeToPostEvents(listener: PostEventListener): () => void {
  postListeners.add(listener);
  return () => {
    postListeners.delete(listener);
  };
}

export function emitPostEvent(event: PostEvent) {
  postListeners.forEach((listener) => {
    try {
      listener(event);
    } catch {}
  });
}

export interface LoadPostsResult {
  posts: Post[];
  hasMore: boolean;
  nextCursor?: string | null;
  error?: boolean;
}

/**
 * Load community posts from Supabase via API with keyset cursor pagination
 */
export async function loadPosts(
  userId?: string,
  search?: string,
  category?: string,
  limit?: number,
  offset?: number,
  cursor?: string | null
): Promise<LoadPostsResult> {
  try {
    let url = `${getApiBase()}/api/posts`;
    const params = new URLSearchParams();
    if (userId) params.append('userId', userId);
    if (search) params.append('search', search);
    if (category && category !== 'All') params.append('category', category);
    if (limit) params.append('limit', String(limit));
    if (cursor) {
      params.append('cursor', cursor);
    } else if (offset) {
      params.append('offset', String(offset));
    }
    if (params.toString()) url += `?${params.toString()}`;
    
    const res = await fetch(url);
    if (!res.ok) {
      const txt = await res.text();
      console.warn('[loadPosts] API error', res.status, txt.slice(0, 300));
      return { posts: [], hasMore: false, nextCursor: null, error: true };
    }
    const data = await res.json();
    if (data && Array.isArray(data.posts)) {
      return {
        posts: data.posts,
        hasMore: data.hasMore ?? false,
        nextCursor: data.nextCursor ?? null,
      };
    }
    return { posts: [], hasMore: false, nextCursor: null, error: true };
  } catch (err) {
    console.warn('Failed to load posts from API:', err);
    return { posts: [], hasMore: false, nextCursor: null, error: true };
  }
}

/**
 * Get a single post by ID from Neon DB via API
 */
export async function getPostById(id: string, userId?: string): Promise<Post | undefined> {
  try {
    const url = userId ? `${getApiBase()}/api/post/${id}?userId=${userId}` : `${getApiBase()}/api/post/${id}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Network response was not ok');
    return await res.json();
  } catch (err) {
    console.error('Failed to get post from API:', err);
    const { posts } = await loadPosts();
    return posts.find((p) => p.id === id);
  }
}

/**
 * Create and save a new post to Neon DB
 */
export async function createPost(newPostData: {
  title: string;
  content: string;
  prompt: string;
  tone: string;
  authorId: string;
  tags: string[];
  coverImage?: string;
  youtubeUrl?: string;
  category?: string;
  thumbnailStyle?: string;
  price?: number;
  status?: 'public' | 'private';
}): Promise<Post | null> {
  try {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch(`${getApiBase()}/api/posts`, {
      method: 'POST',
      headers,
      body: JSON.stringify(newPostData),
    });
    if (!res.ok) throw new Error('Failed to create post');
    const data = await res.json();
    const created = (await getPostById(data.post.id, newPostData.authorId)) || null;
    if (created) {
      emitPostEvent({ type: 'created', post: created });
    }
    return created;
  } catch (err) {
    console.error('API Error createPost:', err);
    return null;
  }
}

/**
 * Update an existing post in Neon DB
 */
export async function updatePost(id: string, updateData: Partial<Post>): Promise<boolean> {
  try {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch(`${getApiBase()}/api/post/${id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(updateData),
    });
    if (res.ok) {
      const fresh = await getPostById(id);
      if (fresh) emitPostEvent({ type: 'updated', post: fresh });
    }
    return res.ok;
  } catch (err) {
    console.error('API Error updatePost:', err);
    return false;
  }
}

export async function toggleLikePost(postId: string, userId: string): Promise<boolean> {
  try {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch(`${getApiBase()}/api/post/${postId}/like`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ userId })
    });
    return res.ok;
  } catch (err) {
    console.error('API Error toggleLikePost:', err);
    return false;
  }
}

/**
 * Delete a post by ID in Neon DB
 */
export async function deletePost(postId: string): Promise<boolean> {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`${getApiBase()}/api/post/${postId}`, {
      method: 'DELETE',
      headers,
    });
    if (res.ok) {
      emitPostEvent({ type: 'deleted', postId });
    }
    return res.ok;
  } catch (err) {
    console.error('API Error deletePost:', err);
    return false;
  }
}

/**
 * Purchase a post in Neon DB
 */
export async function purchasePost(postId: string, userId: string): Promise<boolean> {
  try {
    const res = await fetch(`${getApiBase()}/api/post/${postId}/purchase`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    return res.ok;
  } catch (err) {
    console.error('API Error purchasePost:', err);
    return false;
  }
}
