import { supabase } from '@/services/supabase';

export async function DELETE(request: Request) {
  try {
    const { userId } = await request.json();
    if (!userId) {
      return Response.json({ error: 'userId is required' }, { status: 400 });
    }

    const { error } = await supabase.from('profiles').delete().eq('id', userId);
    if (error) throw error;

    return Response.json({ success: true });
  } catch (error: any) {
    console.error('API Error DELETE /api/auth/account:', error);
    return Response.json({ error: error?.message || 'Failed to delete account' }, { status: 500 });
  }
}
