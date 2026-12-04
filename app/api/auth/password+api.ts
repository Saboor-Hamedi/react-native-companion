import { supabase } from '@/services/supabase';
import { requireAuthenticatedUser } from '@/services/sessionToken';
import bcrypt from 'bcryptjs';

export async function PUT(request: Request) {
  try {
    const auth = await requireAuthenticatedUser(request);
    if (auth.errorResponse) return auth.errorResponse;

    const { currentPassword, newPassword } = await request.json();
    const userId = auth.user.id;

    if (!currentPassword || !newPassword) {
      return Response.json({ error: 'All password fields are required.' }, { status: 400 });
    }

    if (String(newPassword).length < 6) {
      return Response.json(
        { error: 'New password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    const { data: profile, error: fetchErr } = await supabase
      .from('profiles')
      .select('id, password_hash')
      .eq('id', userId)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!profile || !profile.password_hash) {
      return Response.json({ error: 'Account not found.' }, { status: 404 });
    }

    const matches = await bcrypt.compare(String(currentPassword), String(profile.password_hash));
    if (!matches) {
      return Response.json({ error: 'Current password is incorrect.' }, { status: 401 });
    }

    const newHash = await bcrypt.hash(String(newPassword), 10);

    const { error: updateErr } = await supabase
      .from('profiles')
      .update({
        password_hash: newHash,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (updateErr) throw updateErr;

    return Response.json({ success: true });
  } catch (error: any) {
    console.error('API Error PUT /api/auth/password:', error);
    return Response.json(
      { error: error?.message || 'Failed to change password.' },
      { status: 500 }
    );
  }
}
