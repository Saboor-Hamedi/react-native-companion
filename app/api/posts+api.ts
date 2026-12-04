import { supabase } from '@/services/supabase';
import { requireAuthenticatedUser } from '@/services/sessionToken';
import {
  attachYouTubeFallback,
  normalizeYouTubeUrl,
  stripYouTubeFallback,
} from '@/utils/youtube';

const BASE_SELECT =
  'id, author_id, title, content, prompt_used, tone, cover_image, created_at, likes_count, is_featured, price, status, category, thumbnail_style, profiles!posts_author_id_fkey(full_name, avatar_url)';
const EXTENDED_SELECT =
  'id, author_id, title, content, prompt_used, tone, cover_image, youtube_url, created_at, likes_count, is_featured, price, status, category, thumbnail_style, profiles!posts_author_id_fkey(full_name, avatar_url)';

function isMissingColumnError(err: any): boolean {
  const msg = String(err?.message || '').toLowerCase();
  return err?.code === '42703' || msg.includes('youtube_url');
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    const searchQuery = url.searchParams.get('search');
    const category = url.searchParams.get('category');
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '15', 10) || 15, 50);
    const cursor = url.searchParams.get('cursor');
    const offset = parseInt(url.searchParams.get('offset') || '0', 10) || 0;

    if (searchQuery && userId && userId !== 'undefined') {
      supabase
        .from('search_history')
        .insert({ user_id: userId, query: searchQuery.trim() })
        .then(() => {});
    }

    const buildQuery = (selectCols: string) => {
      let q = supabase
        .from('posts')
        .select(selectCols)
        .eq('status', 'public')
        .order('created_at', { ascending: false });

      if (cursor) {
        q = q.lt('created_at', cursor).limit(limit + 1);
      } else {
        q = q.range(offset, offset + limit);
      }

      if (category && category !== 'All') {
        q = q.eq('category', category);
      }

      if (searchQuery) {
        const safe = searchQuery.trim().replace(/,/g, ' ');
        if (safe.startsWith('#') && safe.length > 1) {
          const bare = safe.slice(1);
          q = q.or(
            `title.ilike.%${bare}%,content.ilike.%${safe}%,content.ilike.%${bare}%`
          );
        } else {
          q = q.or(`title.ilike.%${safe}%,content.ilike.%${safe}%`);
        }
      }
      return q;
    };

    let { data: rows, error } = await buildQuery(EXTENDED_SELECT);
    if (error && isMissingColumnError(error)) {
      const retry = await buildQuery(BASE_SELECT);
      rows = retry.data;
      error = retry.error;
    }
    if (error) throw error;

    const list = rows || [];
    const hasMore = list.length > limit;
    const pageRows = hasMore ? list.slice(0, limit) : list;

    let likedSet = new Set<string>();
    let purchasedSet = new Set<string>();

    if (userId && userId !== 'undefined' && pageRows.length > 0) {
      const postIds = pageRows.map((r: any) => r.id);
      const [likesRes, purchasesRes] = await Promise.all([
        supabase.from('likes').select('post_id').eq('user_id', userId).in('post_id', postIds),
        supabase
          .from('purchases')
          .select('post_id')
          .eq('user_id', userId)
          .eq('payment_status', 'completed')
          .in('post_id', postIds),
      ]);
      likedSet = new Set((likesRes.data || []).map((l: any) => l.post_id));
      purchasedSet = new Set((purchasesRes.data || []).map((p: any) => p.post_id));
    }

    const posts = pageRows.map((row: any) => {
      const authorObj = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      const stripped = stripYouTubeFallback(row.content || '');
      return {
        id: row.id,
        authorId: row.author_id,
        title: row.title,
        content: stripped.content,
        prompt: row.prompt_used || '',
        tone: row.tone || '',
        author: authorObj?.full_name || 'Companion',
        authorAvatar: authorObj?.avatar_url || undefined,
        createdAt: row.created_at,
        likes: row.likes_count || 0,
        coverImage: row.cover_image || undefined,
        youtubeUrl: row.youtube_url || stripped.youtubeUrl || undefined,
        category: row.category || undefined,
        thumbnailStyle: row.thumbnail_style || undefined,
        tags: [],
        isFeatured: Boolean(row.is_featured),
        status: row.status || 'public',
        price: parseFloat(row.price || '0'),
        hasPurchased: purchasedSet.has(row.id),
        isLiked: likedSet.has(row.id),
      };
    });

    const nextCursor =
      hasMore && pageRows.length > 0 ? (pageRows[pageRows.length - 1] as any).created_at : null;

    return Response.json({ posts, hasMore, nextCursor });
  } catch (error: any) {
    console.warn('API Error GET /api/posts:', error);
    return Response.json({ error: error?.message || 'Failed to load posts' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedUser(request);
    if (auth.errorResponse) return auth.errorResponse;
    if (auth.user.role !== 'admin' && auth.user.role !== 'manager') {
      return Response.json({ error: 'Only admins and managers can publish posts.' }, { status: 403 });
    }

    const body = await request.json();
    const userId = auth.user.id;

    const priceValue = Math.max(0, parseFloat(body.price || '0') || 0);
    const statusValue = body.status === 'private' ? 'private' : 'public';
    const normalizedYt = normalizeYouTubeUrl(body.youtubeUrl);

    const basePayload = {
      author_id: userId,
      title: body.title,
      content: body.content,
      prompt_used: body.prompt || '',
      tone: body.tone || 'Professional',
      cover_image: body.coverImage || null,
      category: body.category || null,
      thumbnail_style: body.thumbnailStyle || null,
      is_featured: false,
      status: statusValue,
      price: priceValue,
    };

    let { data, error } = await supabase
      .from('posts')
      .insert({ ...basePayload, youtube_url: normalizedYt })
      .select('id, created_at')
      .single();

    if (error && isMissingColumnError(error)) {
      const retry = await supabase
        .from('posts')
        .insert({
          ...basePayload,
          content: attachYouTubeFallback(body.content || '', normalizedYt),
        })
        .select('id, created_at')
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error || !data) throw error || new Error('Failed to create post');

    return Response.json({
      success: true,
      post: { id: data.id, createdAt: data.created_at },
    });
  } catch (error: any) {
    console.error('API Error POST /api/posts:', error);
    return Response.json({ error: error?.message || 'Failed to create post' }, { status: 500 });
  }
}
