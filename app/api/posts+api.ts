import { pool, sql } from '@/db';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    const searchQuery = url.searchParams.get('search');
    const category = url.searchParams.get('category');
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '15'), 50);
    const offset = parseInt(url.searchParams.get('offset') || '0');

    if (searchQuery && userId && userId !== 'undefined') {
      try {
        await pool.query('INSERT INTO search_history (user_id, query) VALUES ($1, $2)', [userId, searchQuery.trim()]);
      } catch (e) {
        console.warn('Failed to save search history', e);
      }
    }

    let params: any[] = [];
    let idx = 0;
    let whereConditions: string[] = ["p.status = 'public'"];

    if (category) {
      idx++;
      params.push(category);
      whereConditions.push(`p.category = $${idx}`);
    }

    if (searchQuery) {
      idx++;
      params.push(`%${searchQuery}%`);
      whereConditions.push(`(p.title ILIKE $${idx} OR p.content ILIKE $${idx})`);
    }

    const whereClause = 'WHERE ' + whereConditions.join(' AND ');

    let userIdIdx = -1;
    if (userId && userId !== 'undefined') {
      idx++;
      params.push(userId);
      userIdIdx = idx;
    }

    idx++;
    params.push(limit + 1);
    const limitIdx = idx;

    idx++;
    params.push(offset);
    const offsetIdx = idx;

    let query: string;

    if (userIdIdx > 0) {
      query = `
        SELECT 
          p.id, p.title, p.content, p.prompt_used as prompt, p.tone, 
          p.cover_image as "coverImage", p.created_at as "createdAt", 
          p.likes_count as likes, p.is_featured, p.price,
          p.category, p.thumbnail_style as "thumbnailStyle",
          u.full_name as author, u.avatar_url as "authorAvatar",
          CASE WHEN pu.id IS NOT NULL THEN true ELSE false END as "hasPurchased",
          CASE WHEN lk.user_id IS NOT NULL THEN true ELSE false END as "isLiked"
        FROM posts p 
        JOIN users u ON p.author_id = u.id 
        LEFT JOIN purchases pu ON pu.post_id = p.id AND pu.user_id = $${userIdIdx}
        LEFT JOIN likes lk ON lk.post_id = p.id AND lk.user_id = $${userIdIdx}
        ${whereClause}
        ORDER BY p.created_at DESC, p.id DESC
        LIMIT $${limitIdx} OFFSET $${offsetIdx}
      `;
    } else {
      query = `
        SELECT 
          p.id, p.title, p.content, p.prompt_used as prompt, p.tone, 
          p.cover_image as "coverImage", p.created_at as "createdAt", 
          p.likes_count as likes, p.is_featured, p.price,
          p.category, p.thumbnail_style as "thumbnailStyle",
          u.full_name as author, u.avatar_url as "authorAvatar"
        FROM posts p 
        JOIN users u ON p.author_id = u.id 
        ${whereClause}
        ORDER BY p.created_at DESC, p.id DESC
        LIMIT $${limitIdx} OFFSET $${offsetIdx}
      `;
    }

    const result = await Promise.race([
      sql.query(query, params),
      new Promise((_, reject) => setTimeout(
        () => reject(new Error('Database query timed out after 15s')), 15000
      )),
    ]) as any[];
    const hasMore = result.length > limit;
    if (hasMore) result.pop();

    const posts = result.map(row => ({
      id: row.id,
      title: row.title,
      content: row.content,
      prompt: row.prompt,
      tone: row.tone,
      author: row.author,
      authorAvatar: row.authorAvatar,
      createdAt: row.createdAt,
      likes: row.likes,
      coverImage: row.coverImage,
      category: row.category,
      thumbnailStyle: row.thumbnailStyle,
      tags: [], 
      isFeatured: row.is_featured,
      price: parseFloat(row.price || '0'),
      hasPurchased: row.hasPurchased || false,
      isLiked: row.isLiked || false
    }));

    return Response.json({ posts, hasMore });
  } catch (error: any) {
    console.warn('API Error /api/posts:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    const userId = body.authorId;
    if (!userId) {
      return Response.json({ error: 'authorId is required' }, { status: 400 });
    }

    // Insert the new post
    const insertPost = await sql.query(`
      INSERT INTO posts (author_id, title, content, prompt_used, tone, cover_image, category, thumbnail_style, is_featured, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id, created_at
    `, [
      userId,
      body.title,
      body.content,
      body.prompt || '',
      body.tone || 'Neutral',
      body.coverImage || null,
      body.category || null,
      body.thumbnailStyle || null,
      false, // is_featured
      'public' // status
    ]);

    const newPost = insertPost[0];

    return Response.json({
      success: true,
      post: {
        id: newPost.id,
        createdAt: newPost.created_at
      }
    });

  } catch (error: any) {
    console.error('API Error POST /api/posts:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
