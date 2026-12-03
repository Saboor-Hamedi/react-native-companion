import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBase } from '@/utils/apiBase';

const POSTS_STORAGE_KEY = '@companion_community_posts_v2';

export interface Post {
  id: string;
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
  category?: string;
  thumbnailStyle?: string;
  price?: number;
  hasPurchased?: boolean;
}

export interface LoadPostsResult {
  posts: Post[];
  hasMore: boolean;
  error?: boolean;
}

/**
 * Load community posts from Neon DB via API with pagination
 */
export async function loadPosts(userId?: string, search?: string, category?: string, limit?: number, offset?: number): Promise<LoadPostsResult> {
  try {
    let url = `${getApiBase()}/api/posts`;
    const params = new URLSearchParams();
    if (userId) params.append('userId', userId);
    if (search) params.append('search', search);
    if (category && category !== 'All') params.append('category', category);
    if (limit) params.append('limit', String(limit));
    if (offset) params.append('offset', String(offset));
    if (params.toString()) url += `?${params.toString()}`;
    
    console.log('[loadPosts] fetching:', url);
    const res = await fetch(url);
    if (!res.ok) {
      const txt = await res.text();
      console.warn('[loadPosts] API error', res.status, txt.slice(0, 300));
      return { posts: [], hasMore: false, error: true };
    }
    const data = await res.json();
    if (data && Array.isArray(data.posts)) {
      return { posts: data.posts, hasMore: data.hasMore ?? false };
    }
    return { posts: [], hasMore: false, error: true };
  } catch (err) {
    console.warn('Failed to load posts from API:', err);
    return { posts: [], hasMore: false, error: true };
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
  category?: string;
  thumbnailStyle?: string;
}): Promise<Post | null> {
  try {
    const res = await fetch(`${getApiBase()}/api/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newPostData),
    });
    if (!res.ok) throw new Error('Failed to create post');
    const data = await res.json();
    return await getPostById(data.post.id) || null;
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
    const res = await fetch(`${getApiBase()}/api/post/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updateData),
    });
    return res.ok;
  } catch (err) {
    console.error('API Error updatePost:', err);
    return false;
  }
}

export async function toggleLikePost(postId: string, userId: string): Promise<boolean> {
  try {
    const res = await fetch(`${getApiBase()}/api/post/${postId}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
    const res = await fetch(`${getApiBase()}/api/post/${postId}`, {
      method: 'DELETE',
    });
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
