import { pool } from '@/db';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');

    if (!userId) {
      return Response.json({ error: 'Missing userId' }, { status: 400 });
    }

    const result = await pool.query(`
      SELECT DISTINCT query, MAX(created_at) as created_at
      FROM search_history
      WHERE user_id = $1
      GROUP BY query
      ORDER BY created_at DESC
      LIMIT 10
    `, [userId]);

    return Response.json(result.rows);
  } catch (err) {
    console.error('Failed to get search history:', err);
    return Response.json({ error: 'Failed to load history' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    const query = url.searchParams.get('query');

    if (!userId) {
      return Response.json({ error: 'Missing userId' }, { status: 400 });
    }

    if (query) {
      await pool.query('DELETE FROM search_history WHERE user_id = $1 AND query = $2', [userId, query]);
    } else {
      await pool.query('DELETE FROM search_history WHERE user_id = $1', [userId]);
    }

    return Response.json({ success: true });
  } catch (err) {
    console.error('Failed to clear search history:', err);
    return Response.json({ error: 'Failed to clear history' }, { status: 500 });
  }
}
