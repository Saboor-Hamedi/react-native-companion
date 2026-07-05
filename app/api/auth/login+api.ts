import { pool } from '@/db';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();
    
    if (!email || !password) {
      return Response.json({ error: 'Missing email or password' }, { status: 400 });
    }

    const result = await pool.query(`
      SELECT id, email, password_hash, full_name as "fullName", role, avatar_url as "avatarUrl" 
      FROM users 
      WHERE email = $1
    `, [email.toLowerCase().trim()]);

    if (result.rows.length === 0) {
      return Response.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const user = result.rows[0];
    const isValid = await bcrypt.compare(password, user.password_hash);

    if (!isValid) {
      return Response.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    // Never return the hash to the client
    delete user.password_hash;
    
    return Response.json({ success: true, user });
  } catch (error: any) {
    console.error('API Error /api/auth/login:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
