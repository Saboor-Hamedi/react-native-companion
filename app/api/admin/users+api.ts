import { supabase } from '@/services/supabase';

const ALLOWED_ROLES = ['admin', 'manager', 'reader'] as const;
type AllowedRole = (typeof ALLOWED_ROLES)[number];

async function verifyAdmin(adminId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', adminId)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data && data.role === 'admin');
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const adminId = url.searchParams.get('adminId') || url.searchParams.get('userId') || '';
    const search = (url.searchParams.get('search') || '').trim();

    if (!adminId) {
      return Response.json({ error: 'adminId is required' }, { status: 400 });
    }

    const ok = await verifyAdmin(adminId);
    if (!ok) {
      return Response.json({ error: 'Admin access required' }, { status: 403 });
    }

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
    const body = await request.json();
    const adminId = String(body.adminId || '').trim();
    const targetUserId = String(body.targetUserId || '').trim();
    const nextRole = String(body.role || '').toLowerCase().trim() as AllowedRole;

    if (!adminId || !targetUserId || !ALLOWED_ROLES.includes(nextRole)) {
      return Response.json(
        { error: 'Valid adminId, targetUserId, and role (admin | manager | reader) are required.' },
        { status: 400 }
      );
    }

    const ok = await verifyAdmin(adminId);
    if (!ok) {
      return Response.json({ error: 'Admin access required' }, { status: 403 });
    }

    if (adminId === targetUserId && nextRole !== 'admin') {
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
