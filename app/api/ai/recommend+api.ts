import { supabase } from '@/services/supabase';
import { excerpt } from '@/utils/markdown';

const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'to', 'of', 'in',
  'on', 'at', 'for', 'with', 'about', 'by', 'from', 'and', 'or', 'but', 'if',
  'how', 'what', 'why', 'when', 'where', 'who', 'can', 'could', 'would', 'should',
  'me', 'my', 'i', 'you', 'your', 'we', 'us', 'it', 'this', 'that', 'these',
  'find', 'search', 'show', 'give', 'tell', 'explain', 'summarize', 'post', 'posts',
  'article', 'articles', 'note', 'notes', 'read', 'reading', 'please', 'help', 'any',
]);

function extractKeywords(query: string): string[] {
  const words = query
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
  return Array.from(new Set(words)).slice(0, 5);
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const q = (url.searchParams.get('q') || '').trim();
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '4', 10) || 4, 6);

    if (!q) return Response.json({ posts: [], intent: 'none' });

    const lower = q.toLowerCase();
    const isLatest = /\b(latest|newest|recent|new)\b/.test(lower);
    const isPopular = /\b(popular|trending|top|best|most liked)\b/.test(lower);
    const isPaid = /\b(paid|premium|buy|purchase)\b/.test(lower);
    const isFree = /\b(free)\b/.test(lower);

    const keywords = extractKeywords(q).filter(
      (k) =>
        ![
          'latest', 'newest', 'recent', 'new', 'popular', 'trending',
          'top', 'best', 'paid', 'premium', 'free',
        ].includes(k)
    );

    let query = supabase
      .from('posts')
      .select(
        'id, title, content, category, price, likes_count, cover_image, thumbnail_style, created_at, profiles!posts_author_id_fkey(full_name)'
      )
      .eq('status', 'public');

    if (isPaid) query = query.gt('price', 0);
    if (isFree) query = query.eq('price', 0);

    if (keywords.length > 0) {
      const orClause = keywords
        .flatMap((kw) => [`title.ilike.%${kw}%`, `category.ilike.%${kw}%`])
        .join(',');
      query = query.or(orClause);
    } else if (!isLatest && !isPopular && !isPaid && !isFree) {
      return Response.json({ posts: [], intent: 'general' });
    }

    query = isLatest
      ? query.order('created_at', { ascending: false })
      : query.order('likes_count', { ascending: false }).order('created_at', { ascending: false });

    const { data, error } = await query.limit(limit);
    if (error) throw error;

    const posts = (data || []).map((row: any) => {
      const authorObj = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      return {
        id: row.id,
        title: row.title,
        snippet: excerpt(row.content || '', 110),
        category: row.category || 'Post',
        price: parseFloat(String(row.price || '0')),
        likes: Number(row.likes_count || 0),
        coverImage: row.cover_image || null,
        thumbnailStyle: row.thumbnail_style || null,
        author: authorObj?.full_name || 'Companion',
      };
    });

    const intent = isLatest
      ? 'latest'
      : isPopular
      ? 'popular'
      : isPaid
      ? 'paid'
      : isFree
      ? 'free'
      : 'topic';

    return Response.json({ posts, intent });
  } catch (error: any) {
    console.warn('API Error GET /api/ai/recommend:', error?.message);
    return Response.json({ posts: [], intent: 'error' });
  }
}
