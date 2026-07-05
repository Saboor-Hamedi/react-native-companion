import { pool } from '@/db';

export async function PUT(request: Request) {
  try {
    const { id, fullName, avatarUrl } = await request.json();
    
    if (!id || !fullName) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const result = await pool.query(`
      UPDATE users 
      SET full_name = $1, avatar_url = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING id, email, full_name as "fullName", role, avatar_url as "avatarUrl"
    `, [fullName.trim(), avatarUrl?.trim() || null, id]);

    if (result.rows.length === 0) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    return Response.json({ success: true, user: result.rows[0] });
  } catch (error: any) {
    console.error('API Error /api/auth/profile:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
