import { supabase } from '@/services/supabase';
import { requireAuthenticatedUser } from '@/services/sessionToken';
import {
  attachYouTubeFallback,
  normalizeYouTubeUrl,
  stripYouTubeFallback,
} from '@/utils/youtube';

const BASE_SELECT =
  'id, author_id, title, content, prompt_used, tone, cover_image, created_at, likes_count, price, status, category, thumbnail_style, profiles!posts_author_id_fkey(full_name, avatar_url)';
const EXTENDED_SELECT =
  'id, author_id, title, content, prompt_used, tone, cover_image, youtube_url, created_at, likes_count, price, status, category, thumbnail_style, profiles!posts_author_id_fkey(full_name, avatar_url)';

function isMissingColumnError(err: any): boolean {
  const msg = String(err?.message || '').toLowerCase();
  return err?.code === '42703' || msg.includes('youtube_url');
}

export async function GET(request: Request, { id }: { id: string }) {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');

    let { data: row, error } = await supabase
      .from('posts')
      .select(EXTENDED_SELECT)
      .eq('id', id)
      .maybeSingle();

    if (error && isMissingColumnError(error)) {
      const retry = await supabase
        .from('posts')
        .select(BASE_SELECT)
        .eq('id', id)
        .maybeSingle();
      row = retry.data as any;
      error = retry.error;
    }

    if (error) throw error;
    if (!row) {
      return Response.json({ error: 'Post not found' }, { status: 404 });
    }

    let hasPurchased = false;
    let isLiked = false;

    if (userId && userId !== 'undefined') {
      const [purchaseRes, likeRes] = await Promise.all([
        supabase
          .from('purchases')
          .select('id')
          .eq('post_id', id)
          .eq('user_id', userId)
          .eq('payment_status', 'completed')
          .maybeSingle(),
        supabase
          .from('likes')
          .select('user_id')
          .eq('post_id', id)
          .eq('user_id', userId)
          .maybeSingle(),
      ]);
      hasPurchased = Boolean(purchaseRes.data);
      isLiked = Boolean(likeRes.data);
    }

    const r: any = row;
    const authorObj = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
    const stripped = stripYouTubeFallback(r.content || '');

    return Response.json({
      id: r.id,
      authorId: r.author_id,
      title: r.title,
      content: stripped.content,
      prompt: r.prompt_used || '',
      tone: r.tone || '',
      author: authorObj?.full_name || 'Companion',
      authorAvatar: authorObj?.avatar_url || undefined,
      createdAt: r.created_at,
      likes: r.likes_count || 0,
      coverImage: r.cover_image || undefined,
      youtubeUrl: r.youtube_url || stripped.youtubeUrl || undefined,
      category: r.category || undefined,
      thumbnailStyle: r.thumbnail_style || undefined,
      status: r.status || 'public',
      tags: [],
      price: parseFloat(String(r.price || '0')),
      hasPurchased,
      isLiked,
    });
  } catch (error: any) {
    console.error(`API Error GET /api/post/${id}:`, error);
    return Response.json({ error: error?.message || 'Failed to load post' }, { status: 500 });
  }
}

export async function PUT(request: Request, { id }: { id: string }) {
  try {
    const auth = await requireAuthenticatedUser(request);
    if (auth.errorResponse) return auth.errorResponse;

    if (auth.user.role !== 'admin' && auth.user.role !== 'manager') {
      const { data: postRow } = await supabase
        .from('posts')
        .select('author_id')
        .eq('id', id)
        .maybeSingle();
      if (!postRow || postRow.author_id !== auth.user.id) {
        return Response.json({ error: 'You do not have permission to edit this post.' }, { status: 403 });
      }
    }

    const body = await request.json();
    const updatePayload: Record<string, any> = {};

    if (body.title !== undefined) updatePayload.title = body.title;
    if (body.content !== undefined) updatePayload.content = body.content;
    if (body.prompt !== undefined) updatePayload.prompt_used = body.prompt;
    if (body.tone !== undefined) updatePayload.tone = body.tone;
    if (body.coverImage !== undefined) updatePayload.cover_image = body.coverImage || null;
    if (body.youtubeUrl !== undefined) {
      updatePayload.youtube_url = normalizeYouTubeUrl(body.youtubeUrl);
    }
    if (body.category !== undefined) updatePayload.category = body.category;
    if (body.thumbnailStyle !== undefined) updatePayload.thumbnail_style = body.thumbnailStyle || null;
    if (body.status !== undefined) {
      updatePayload.status = body.status === 'private' ? 'private' : 'public';
    }
    if (body.price !== undefined) {
      updatePayload.price = Math.max(0, parseFloat(body.price) || 0);
    }

    if (Object.keys(updatePayload).length === 0) {
      return Response.json({ error: 'No fields to update' }, { status: 400 });
    }

    let { error } = await supabase.from('posts').update(updatePayload).eq('id', id);
    if (error && isMissingColumnError(error)) {
      const { youtube_url, ...fallbackPayload } = updatePayload;
      if (body.youtubeUrl !== undefined) {
        let baseContent = body.content;
        if (baseContent === undefined) {
          const { data: existing } = await supabase
            .from('posts')
            .select('content')
            .eq('id', id)
            .maybeSingle();
          baseContent = existing?.content || '';
        }
        fallbackPayload.content = attachYouTubeFallback(baseContent, youtube_url);
      }
      const retry = await supabase.from('posts').update(fallbackPayload).eq('id', id);
      error = retry.error;
    }

    if (error) throw error;

    return Response.json({ success: true });
  } catch (error: any) {
    console.error(`API Error PUT /api/post/${id}:`, error);
    return Response.json({ error: error?.message || 'Failed to update post' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { id }: { id: string }) {
  try {
    const auth = await requireAuthenticatedUser(request);
    if (auth.errorResponse) return auth.errorResponse;

    if (auth.user.role !== 'admin' && auth.user.role !== 'manager') {
      const { data: postRow } = await supabase
        .from('posts')
        .select('author_id')
        .eq('id', id)
        .maybeSingle();
      if (!postRow || postRow.author_id !== auth.user.id) {
        return Response.json({ error: 'You do not have permission to delete this post.' }, { status: 403 });
      }
    }

    const { error } = await supabase.from('posts').delete().eq('id', id);
    if (error) throw error;
    return Response.json({ success: true });
  } catch (error: any) {
    console.error(`API Error DELETE /api/post/${id}:`, error);
    return Response.json({ error: 'Could not delete post right now.' }, { status: 500 });
  }
}
