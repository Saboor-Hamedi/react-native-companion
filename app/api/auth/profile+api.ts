import { supabase } from '@/services/supabase';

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

    return Response.json({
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
    return Response.json({ error: error?.message || 'Failed to load profile' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { id, fullName, avatarUrl } = await request.json();

    if (!id || !fullName) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: String(fullName).trim(),
        avatar_url: avatarUrl?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('id, email, full_name, role, avatar_url')
      .single();

    if (error) throw error;
    if (!data) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    return Response.json({
      success: true,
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
    return Response.json({ error: error?.message || 'Failed to update profile' }, { status: 500 });
  }
}
