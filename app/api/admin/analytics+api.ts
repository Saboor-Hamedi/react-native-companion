import { supabase } from '@/services/supabase';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');

    if (!userId) {
      return Response.json({ error: 'userId is required' }, { status: 400 });
    }

    // Verify admin role server-side
    const { data: requester, error: authErr } = await supabase
      .from('profiles')
      .select('id, role')
      .eq('id', userId)
      .maybeSingle();

    if (authErr) throw authErr;
    if (!requester || requester.role !== 'admin') {
      return Response.json({ error: 'Admin access required' }, { status: 403 });
    }

    const [profilesRes, postsRes, purchasesRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, email, full_name, role, avatar_url, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('posts')
        .select(
          'id, title, category, price, likes_count, status, cover_image, thumbnail_style, created_at, profiles!posts_author_id_fkey(full_name)'
        )
        .order('likes_count', { ascending: false }),
      supabase
        .from('purchases')
        .select('id, post_id, amount_paid, payment_status, created_at')
        .eq('payment_status', 'completed'),
    ]);

    if (profilesRes.error) throw profilesRes.error;
    if (postsRes.error) throw postsRes.error;
    if (purchasesRes.error) throw purchasesRes.error;

    const profiles = profilesRes.data || [];
    const posts = postsRes.data || [];
    const purchases = purchasesRes.data || [];

    const totalUsers = profiles.length;
    const adminCount = profiles.filter((u: any) => u.role === 'admin').length;
    const readerCount = totalUsers - adminCount;

    const totalPosts = posts.length;
    const paidPostsCount = posts.filter((p: any) => parseFloat(String(p.price || '0')) > 0).length;
    const freePostsCount = totalPosts - paidPostsCount;
    const totalLikes = posts.reduce((sum: number, p: any) => sum + Number(p.likes_count || 0), 0);

    const totalPurchases = purchases.length;
    const totalRevenue = purchases.reduce(
      (sum: number, pu: any) => sum + parseFloat(String(pu.amount_paid || '0')),
      0
    );

    // Aggregate most purchased posts
    const purchaseMap = new Map<string, { count: number; revenue: number }>();
    for (const pu of purchases) {
      const existing = purchaseMap.get(pu.post_id) || { count: 0, revenue: 0 };
      existing.count += 1;
      existing.revenue += parseFloat(String(pu.amount_paid || '0'));
      purchaseMap.set(pu.post_id, existing);
    }

    const postById = new Map<string, any>();
    for (const p of posts) postById.set(p.id, p);

    const mostPurchasedPosts = Array.from(purchaseMap.entries())
      .map(([postId, stats]) => {
        const p = postById.get(postId);
        if (!p) return null;
        const authorObj = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
        return {
          id: p.id,
          title: p.title,
          category: p.category || 'Post',
          price: parseFloat(String(p.price || '0')),
          author: authorObj?.full_name || 'Companion',
          coverImage: p.cover_image || null,
          thumbnailStyle: p.thumbnail_style || null,
          purchasesCount: stats.count,
          revenue: Number(stats.revenue.toFixed(2)),
        };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => b.purchasesCount - a.purchasesCount || b.revenue - a.revenue)
      .slice(0, 5);

    const topLikedPosts = posts.slice(0, 5).map((p: any) => {
      const authorObj = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
      return {
        id: p.id,
        title: p.title,
        category: p.category || 'Post',
        likes: Number(p.likes_count || 0),
        price: parseFloat(String(p.price || '0')),
        author: authorObj?.full_name || 'Companion',
        coverImage: p.cover_image || null,
        thumbnailStyle: p.thumbnail_style || null,
      };
    });

    const recentUsers = profiles.slice(0, 5).map((u: any) => ({
      id: u.id,
      fullName: u.full_name,
      email: u.email,
      role: u.role,
      avatarUrl: u.avatar_url || null,
      createdAt: u.created_at,
    }));

    return Response.json({
      summary: {
        totalUsers,
        adminCount,
        readerCount,
        totalPosts,
        paidPostsCount,
        freePostsCount,
        totalLikes,
        totalPurchases,
        totalRevenue: Number(totalRevenue.toFixed(2)),
      },
      mostPurchasedPosts,
      topLikedPosts,
      recentUsers,
    });
  } catch (error: any) {
    console.error('API Error GET /api/admin/analytics:', error);
    return Response.json(
      { error: error?.message || 'Failed to load analytics' },
      { status: 500 }
    );
  }
}
