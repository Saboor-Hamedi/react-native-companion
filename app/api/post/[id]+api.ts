import { pool } from '@/db';

export async function GET(request: Request, { id }: { id: string }) {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');

    let query = `
      SELECT 
        p.id, p.title, p.content, p.prompt_used as prompt, p.tone, 
        p.cover_image as "coverImage", p.created_at as "createdAt", 
        p.likes_count as likes, p.price,
        p.category, p.thumbnail_style as "thumbnailStyle",
        u.full_name as author 
      FROM posts p 
      JOIN users u ON p.author_id = u.id 
      WHERE p.id = $1
    `;
    let params: any[] = [id];

    if (userId && userId !== 'undefined') {
      query = `
        SELECT 
          p.id, p.title, p.content, p.prompt_used as prompt, p.tone, 
          p.cover_image as "coverImage", p.created_at as "createdAt", 
          p.likes_count as likes, p.price,
          p.category, p.thumbnail_style as "thumbnailStyle",
          u.full_name as author,
          CASE WHEN pu.id IS NOT NULL THEN true ELSE false END as "hasPurchased",
          CASE WHEN lk.user_id IS NOT NULL THEN true ELSE false END as "isLiked"
        FROM posts p 
        JOIN users u ON p.author_id = u.id 
        LEFT JOIN purchases pu ON pu.post_id = p.id AND pu.user_id = $2
        LEFT JOIN likes lk ON lk.post_id = p.id AND lk.user_id = $2
        WHERE p.id = $1
      `;
      params = [id, userId];
    }

    const result = await pool.query(query, params);
    
    if (result.rows.length === 0) {
      return Response.json({ error: 'Post not found' }, { status: 404 });
    }

    const row = result.rows[0];
    const post = {
      id: row.id,
      title: row.title,
      content: row.content,
      prompt: row.prompt,
      tone: row.tone,
      author: row.author,
      createdAt: new Date(row.createdAt).toLocaleDateString(),
      likes: row.likes,
      coverImage: row.coverImage,
      category: row.category,
      thumbnailStyle: row.thumbnailStyle,
      tags: [],
      price: parseFloat(row.price || '0'),
      hasPurchased: row.hasPurchased || false,
      isLiked: row.isLiked || false
    };

    return Response.json(post);
  } catch (error: any) {
    console.error(`API Error GET /api/post/${id}:`, error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request, { id }: { id: string }) {
  try {
    const body = await request.json();
    
    await pool.query(`
      UPDATE posts 
      SET title = $1, content = $2, prompt_used = $3, tone = $4, cover_image = $5, category = $6, thumbnail_style = $7
      WHERE id = $8
    `, [
      body.title,
      body.content,
      body.prompt,
      body.tone,
      body.coverImage,
      body.category,
      body.thumbnailStyle,
      id
    ]);

    return Response.json({ success: true });
  } catch (error: any) {
    console.error(`API Error PUT /api/post/${id}:`, error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request, { id }: { id: string }) {
  try {
    await pool.query(`DELETE FROM posts WHERE id = $1`, [id]);
    return Response.json({ success: true });
  } catch (error: any) {
    console.error(`API Error DELETE /api/post/${id}:`, error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
