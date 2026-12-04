import { supabase } from '@/services/supabase';
import { requireAuthenticatedUser } from '@/services/sessionToken';

export async function DELETE(request: Request) {
  try {
    const auth = await requireAuthenticatedUser(request);
    if (auth.errorResponse) return auth.errorResponse;

    const { error } = await supabase.from('profiles').delete().eq('id', auth.user.id);
    if (error) throw error;

    return Response.json({ success: true });
  } catch (error: any) {
    console.error('API Error DELETE /api/auth/account:', error);
    return Response.json({ error: 'Could not delete account right now.' }, { status: 500 });
  }
}
