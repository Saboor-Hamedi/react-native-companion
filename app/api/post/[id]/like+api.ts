import { pool } from '@/db';

export async function POST(request: Request, { id }: { id: string }) {
  try {
    const body = await request.json().catch(() => ({}));
    const userIdFromBody = body.userId;

    let userId = userIdFromBody;
    if (!userId) {
      // Fallback to first user for testing if none provided
      let userRes = await pool.query(`SELECT id FROM users LIMIT 1`);
      if (userRes.rows.length === 0) {
        return Response.json({ error: 'No user found' }, { status: 400 });
      }
      userId = userRes.rows[0].id;
    }

    // Toggle like
    await pool.query(`
      WITH existing AS (
        SELECT 1 FROM likes WHERE user_id = $1 AND post_id = $2
      ),
      deleted AS (
        DELETE FROM likes WHERE user_id = $1 AND post_id = $2 RETURNING 1
      ),
      inserted AS (
        INSERT INTO likes (user_id, post_id)
        SELECT $1, $2 WHERE NOT EXISTS (SELECT 1 FROM existing)
        RETURNING 1
      )
      UPDATE posts 
      SET likes_count = likes_count + (CASE WHEN EXISTS (SELECT 1 FROM inserted) THEN 1 WHEN EXISTS (SELECT 1 FROM deleted) THEN -1 ELSE 0 END)
      WHERE id = $2;
    `, [userId, id]);

    return Response.json({ success: true });
  } catch (error: any) {
    console.error(`API Error POST /api/post/${id}/like:`, error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
