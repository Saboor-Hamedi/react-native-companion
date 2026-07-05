import { pool } from '@/db';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
  try {
    const { email, password, fullName } = await request.json();
    if (!email || !password || !fullName) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Hash the password securely
    const hash = await bcrypt.hash(password, 10);

    const result = await pool.query(`
      INSERT INTO users (email, password_hash, full_name, auth_provider, role)
      VALUES ($1, $2, $3, 'email', 'user')
      RETURNING id, email, full_name as "fullName", role, avatar_url as "avatarUrl"
    `, [email.toLowerCase().trim(), hash, fullName.trim()]);

    return Response.json({ success: true, user: result.rows[0] });
  } catch (error: any) {
    console.error('API Error /api/auth/register:', error);
    // Postgres unique constraint violation
    if (error.code === '23505') {
      return Response.json({ error: 'An account with this email already exists' }, { status: 400 });
    }
    return Response.json({ error: error.message }, { status: 500 });
  }
}
