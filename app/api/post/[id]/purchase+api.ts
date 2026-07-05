import { pool } from '@/db';

export async function POST(request: Request, { id }: { id: string }) {
  try {
    const body = await request.json();
    const userId = body.userId;

    if (!userId) {
      return Response.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Get the post price
    const postRes = await pool.query('SELECT price FROM posts WHERE id = $1', [id]);
    if (postRes.rows.length === 0) {
      return Response.json({ error: 'Post not found' }, { status: 404 });
    }
    const price = postRes.rows[0].price;

    // Insert purchase record
    await pool.query(`
      INSERT INTO purchases (user_id, post_id, amount_paid, payment_status)
      VALUES ($1, $2, $3, 'completed')
      ON CONFLICT (user_id, post_id) DO NOTHING
    `, [userId, id, price]);

    return Response.json({ success: true });
  } catch (error: any) {
    console.error(`API Error POST /api/post/${id}/purchase:`, error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
