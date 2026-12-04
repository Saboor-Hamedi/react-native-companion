import { supabase } from '@/services/supabase';
import { signSessionToken } from '@/services/sessionToken';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return Response.json({ error: 'Please enter both email and password.' }, { status: 400 });
    }

    const normalizedEmail = String(email).toLowerCase().trim();

    const { data: user, error } = await supabase
      .from('profiles')
      .select('id, email, password_hash, full_name, role, avatar_url')
      .ilike('email', normalizedEmail)
      .maybeSingle();

    if (error) throw error;
    if (!user || !user.password_hash) {
      return Response.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const isValid = await bcrypt.compare(String(password), String(user.password_hash));
    if (!isValid) {
      return Response.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const token = signSessionToken(user.id, user.role);

    return Response.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
        avatarUrl: user.avatar_url,
      },
    });
  } catch (error: any) {
    console.error('API Error /api/auth/login:', error);
    return Response.json(
      { error: error?.message || 'Unable to sign in. Please try again.' },
      { status: 500 }
    );
  }
}
