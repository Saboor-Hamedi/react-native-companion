import { supabase } from '@/services/supabase';
import { requireAuthenticatedUser } from '@/services/sessionToken';

const ALLOWED_ROLES = ['admin', 'manager', 'reader'] as const;
type AllowedRole = (typeof ALLOWED_ROLES)[number];

export async function GET(request: Request) {
  try {
    const auth = await requireAuthenticatedUser(request);
    if (auth.errorResponse) return auth.errorResponse;
    if (auth.user.role !== 'admin') {
      return Response.json({ error: 'Admin access required.' }, { status: 403 });
    }

    const url = new URL(request.url);
    const search = (url.searchParams.get('search') || '').trim();

    let query = supabase
      .from('profiles')
      .select('id, email, full_name, role, avatar_url, created_at')
      .order('created_at', { ascending: false });

    if (search) {
      const safe = search.replace(/,/g, ' ');
      query = query.or(`full_name.ilike.%${safe}%,email.ilike.%${safe}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    const users = (data || []).map((u: any) => ({
      id: u.id,
      email: u.email,
      fullName: u.full_name || 'Reader',
      role: u.role || 'reader',
      avatarUrl: u.avatar_url || undefined,
      createdAt: u.created_at,
    }));

    return Response.json({ users });
  } catch (error: any) {
    console.error('API Error GET /api/admin/users:', error);
    return Response.json({ error: error?.message || 'Failed to load users' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAuthenticatedUser(request);
    if (auth.errorResponse) return auth.errorResponse;
    if (auth.user.role !== 'admin') {
      return Response.json({ error: 'Admin access required.' }, { status: 403 });
    }

    const body = await request.json();
    const targetUserId = String(body.targetUserId || '').trim();
    const nextRole = String(body.role || '').toLowerCase().trim() as AllowedRole;

    if (!targetUserId || !ALLOWED_ROLES.includes(nextRole)) {
      return Response.json(
        { error: 'Please select a valid user and role.' },
        { status: 400 }
      );
    }

    if (auth.user.id === targetUserId && nextRole !== 'admin') {
      return Response.json(
        { error: 'You cannot demote your own admin account.' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({
        role: nextRole,
        updated_at: new Date().toISOString(),
      })
      .eq('id', targetUserId)
      .select('id, email, full_name, role, avatar_url, created_at')
      .single();

    if (error) {
      console.error('Supabase role update error:', error);
      return Response.json(
        { error: 'Could not update user role right now. Please try again.' },
        { status: 400 }
      );
    }

    return Response.json({
      success: true,
      user: {
        id: data.id,
        email: data.email,
        fullName: data.full_name || 'Reader',
        role: data.role,
        avatarUrl: data.avatar_url || undefined,
        createdAt: data.created_at,
      },
    });
  } catch (error: any) {
    console.error('API Error PATCH /api/admin/users:', error);
    return Response.json({ error: error?.message || 'Failed to update user role' }, { status: 500 });
  }
}
