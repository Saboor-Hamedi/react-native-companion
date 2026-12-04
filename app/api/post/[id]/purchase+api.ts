import { supabase } from '@/services/supabase';

export async function POST(request: Request, { id }: { id: string }) {
  try {
    const body = await request.json();
    const userId = body.userId;

    if (!userId) {
      return Response.json({ error: 'User ID is required' }, { status: 400 });
    }

    const { data: post } = await supabase
      .from('posts')
      .select('price')
      .eq('id', id)
      .maybeSingle();

    if (!post) {
      return Response.json({ error: 'Post not found' }, { status: 404 });
    }

    const { error } = await supabase.from('purchases').upsert(
      {
        user_id: userId,
        post_id: id,
        amount_paid: parseFloat(String(post.price || '0')),
        payment_status: 'completed',
      },
      { onConflict: 'user_id,post_id' }
    );

    if (error) throw error;
    return Response.json({ success: true });
  } catch (error: any) {
    console.error(`API Error POST /api/post/${id}/purchase:`, error);
    return Response.json({ error: error?.message || 'Purchase failed' }, { status: 500 });
  }
}
