import { supabase } from '@/services/supabase';
import { signSessionToken } from '@/services/sessionToken';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
  try {
    const { email, password, fullName } = await request.json();
    if (!email || !password || !fullName) {
      return Response.json({ error: 'Please fill in all fields.' }, { status: 400 });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const hash = await bcrypt.hash(String(password), 10);

    const { data, error } = await supabase
      .from('profiles')
      .insert({
        email: normalizedEmail,
        password_hash: hash,
        full_name: String(fullName).trim(),
        auth_provider: 'email',
        role: 'reader',
      })
      .select('id, email, full_name, role, avatar_url')
      .single();

    if (error) {
      if (error.code === '23505') {
        return Response.json(
          { error: 'An account with this email already exists.' },
          { status: 400 }
        );
      }
      throw error;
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
    console.error('API Error /api/auth/register:', error);
    return Response.json(
      { error: error?.message || 'Registration failed.' },
      { status: 500 }
    );
  }
}
