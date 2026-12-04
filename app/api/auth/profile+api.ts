import { supabase } from '@/services/supabase';
import { requireAuthenticatedUser, signSessionToken } from '@/services/sessionToken';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    if (!userId) {
      return Response.json({ error: 'userId is required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, avatar_url')
      .eq('id', userId)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    const token = signSessionToken(data.id, data.role);

    return Response.json({
      token,
      user: {
        id: data.id,
        email: data.email,
        fullName: data.full_name,
        role: data.role,
        avatarUrl: data.avatar_url || undefined,
      },
    });
  } catch (error: any) {
    console.error('API Error GET /api/auth/profile:', error);
    return Response.json({ error: 'Unable to load profile.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireAuthenticatedUser(request);
    if (auth.errorResponse) return auth.errorResponse;

    const { fullName, avatarUrl } = await request.json();

    if (!fullName) {
      return Response.json({ error: 'Display name is required.' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: String(fullName).trim(),
        avatar_url: avatarUrl?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', auth.user.id)
      .select('id, email, full_name, role, avatar_url')
      .single();

    if (error) throw error;
    if (!data) {
      return Response.json({ error: 'User not found.' }, { status: 404 });
    }

    const token = signSessionToken(data.id, data.role);

    return Response.json({
      success: true,
      token,
      user: {
        id: data.id,
        email: data.email,
        fullName: data.full_name,
        role: data.role,
        avatarUrl: data.avatar_url,
      },
    });
  } catch (error: any) {
    console.error('API Error /api/auth/profile:', error);
    return Response.json({ error: 'Could not update profile right now.' }, { status: 500 });
  }
}
