import { supabase } from '@/services/supabase';
import { extractPostIdFromSlug } from '@/utils/share';
import { getThumbnailColors } from '@/utils/posts';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET(_request: Request, { id }: { id: string }) {
  const postId = extractPostIdFromSlug(id);

  try {
    const { data: row } = await supabase
      .from('posts')
      .select('title, cover_image, thumbnail_style, category, profiles!posts_author_id_fkey(full_name)')
      .eq('id', postId)
      .maybeSingle();

    if (row) {
      const cover: string | null = row.cover_image;
      if (cover && cover.startsWith('data:image/')) {
        const match = cover.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
        if (match) {
          return new Response(Buffer.from(match[2], 'base64'), {
            status: 200,
            headers: { 'Content-Type': match[1], 'Cache-Control': 'public, max-age=86400' },
          });
        }
      }

      if (cover && (cover.startsWith('http://') || cover.startsWith('https://'))) {
        return Response.redirect(cover, 302);
      }

      const authorObj = Array.isArray((row as any).profiles)
        ? (row as any).profiles[0]
        : (row as any).profiles;
      const [c1, c2] = getThumbnailColors(row.thumbnail_style || 'solid-dark');
      const safeTitle = escapeXml((row.title || 'Companion Post').slice(0, 72));
      const safeAuthor = escapeXml(authorObj?.full_name || 'Companion');
      const safeCategory = escapeXml((row.category || 'Editorial').toUpperCase());

      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}" /><stop offset="100%" stop-color="${c2}" /></linearGradient></defs>
  <rect width="1200" height="630" fill="url(#bg)" />
  <rect width="1200" height="630" fill="rgba(15,23,42,0.32)" />
  <rect x="72" y="72" width="170" height="38" rx="5" fill="rgba(255,255,255,0.18)" />
  <text x="157" y="97" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="16" font-weight="700" letter-spacing="1.5">${safeCategory}</text>
  <text x="72" y="310" fill="#FFFFFF" font-family="Georgia, serif" font-size="54" font-weight="700">${safeTitle}</text>
  <text x="72" y="540" fill="rgba(255,255,255,0.9)" font-family="system-ui, sans-serif" font-size="24" font-weight="600">By ${safeAuthor}  ·  Companion</text>
</svg>`;

      return new Response(svg, {
        status: 200,
        headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
      });
    }
  } catch (err) {
    console.warn('Cover image API error:', err);
  }

  return new Response('Not found', { status: 404 });
}
