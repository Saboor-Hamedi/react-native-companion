import { supabase } from '@/services/supabase';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    if (!userId) return Response.json([]);

    const { data, error } = await supabase
      .from('search_history')
      .select('query, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) throw error;

    const seen = new Set<string>();
    const unique: { query: string }[] = [];
    for (const row of data || []) {
      const q = String(row.query || '').trim();
      if (q && !seen.has(q.toLowerCase())) {
        seen.add(q.toLowerCase());
        unique.push({ query: q });
        if (unique.length >= 10) break;
      }
    }

    return Response.json(unique);
  } catch (error: any) {
    console.warn('API Error GET /api/search/history:', error?.message);
    return Response.json([]);
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    const query = url.searchParams.get('query');
    if (!userId) return Response.json({ success: false }, { status: 400 });

    let del = supabase.from('search_history').delete().eq('user_id', userId);
    if (query) del = del.eq('query', query);

    const { error } = await del;
    if (error) throw error;
    return Response.json({ success: true });
  } catch (error: any) {
    console.warn('API Error DELETE /api/search/history:', error?.message);
    return Response.json({ error: error?.message }, { status: 500 });
  }
}
