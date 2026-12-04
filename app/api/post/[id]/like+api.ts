import { supabase } from '@/services/supabase';
import { requireAuthenticatedUser } from '@/services/sessionToken';

export async function POST(request: Request, { id }: { id: string }) {
  try {
    const auth = await requireAuthenticatedUser(request);
    if (auth.errorResponse) return auth.errorResponse;

    const userId = auth.user.id;

    const { data: existing } = await supabase
      .from('likes')
      .select('user_id')
      .eq('user_id', userId)
      .eq('post_id', id)
      .maybeSingle();

    const { data: post } = await supabase
      .from('posts')
      .select('likes_count')
      .eq('id', id)
      .single();

    const currentLikes = Number(post?.likes_count || 0);

    if (existing) {
      await supabase.from('likes').delete().eq('user_id', userId).eq('post_id', id);
      await supabase
        .from('posts')
        .update({ likes_count: Math.max(0, currentLikes - 1) })
        .eq('id', id);
    } else {
      await supabase.from('likes').insert({ user_id: userId, post_id: id });
      await supabase
        .from('posts')
        .update({ likes_count: currentLikes + 1 })
        .eq('id', id);
    }

    return Response.json({ success: true });
  } catch (error: any) {
    console.error(`API Error POST /api/post/${id}/like:`, error);
    return Response.json({ error: error?.message || 'Failed to toggle like' }, { status: 500 });
  }
}
