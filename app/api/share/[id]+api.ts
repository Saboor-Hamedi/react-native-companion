import { supabase } from '@/services/supabase';
import { extractPostIdFromSlug } from '@/utils/share';
import { excerpt } from '@/utils/markdown';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function GET(request: Request, { id }: { id: string }) {
  const postId = extractPostIdFromSlug(id);
  const origin = new URL(request.url).origin;
  const deepLink = `companion://post/${postId}`;

  let title = 'Companion — Curated Reading & Study Notes';
  let description = 'Read, learn, and discover curated stories and study notes on Companion.';
  let author = 'Companion';
  let coverImage = `${origin}/api/post/${postId}/cover`;

  try {
    const { data: row } = await supabase
      .from('posts')
      .select('title, content, cover_image, profiles!posts_author_id_fkey(full_name)')
      .eq('id', postId)
      .maybeSingle();

    if (row) {
      const authorObj = Array.isArray((row as any).profiles)
        ? (row as any).profiles[0]
        : (row as any).profiles;
      title = `${row.title} — Companion`;
      author = authorObj?.full_name || 'Companion';
      description = excerpt(row.content || '', 160);
      if (row.cover_image && row.cover_image.startsWith('http')) {
        coverImage = row.cover_image;
      }
    }
  } catch (err) {
    console.warn('Share preview query error:', err);
  }

  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const safeAuthor = escapeHtml(author);
  const safeImg = escapeHtml(coverImage);
  const safeUrl = escapeHtml(request.url);
  const safeDeepLink = escapeHtml(deepLink);
  const iconUrl = escapeHtml(`${origin}/assets/images/splash.png`);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle}</title>
  <link rel="icon" type="image/png" href="${iconUrl}" />
  <link rel="apple-touch-icon" href="${iconUrl}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Companion" />
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:description" content="${safeDesc}" />
  <meta property="og:image" content="${safeImg}" />
  <meta property="og:image:secure_url" content="${safeImg}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:url" content="${safeUrl}" />
  <meta name="author" content="${safeAuthor}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${safeTitle}" />
  <meta name="twitter:description" content="${safeDesc}" />
  <meta name="twitter:image" content="${safeImg}" />
  <style>
    body { font-family: Georgia, serif; background: #F7F8FA; color: #111827; margin: 0; padding: 32px 18px; display: flex; justify-content: center; }
    .card { max-width: 520px; width: 100%; background: #FFF; border: 1px solid #E5E7EB; border-radius: 5px; overflow: hidden; }
    .hero { width: 100%; height: 220px; object-fit: cover; background: #111827; display: block; }
    .body { padding: 22px; }
    .brand { display: flex; align-items: center; gap: 8px; font-family: system-ui, sans-serif; font-size: 12px; font-weight: 800; letter-spacing: 0.6px; text-transform: uppercase; color: #6B7280; margin-bottom: 10px; }
    .brand img { width: 22px; height: 22px; border-radius: 5px; }
    h1 { font-size: 22px; line-height: 1.3; margin: 0 0 10px; }
    p { font-family: system-ui, sans-serif; font-size: 14px; line-height: 1.6; color: #6B7280; margin: 0 0 20px; }
    .btn { display: inline-block; font-family: system-ui, sans-serif; font-weight: 700; font-size: 14px; background: #111827; color: #FFF; text-decoration: none; padding: 12px 20px; border-radius: 5px; }
  </style>
  <script>
    window.addEventListener('load', function () {
      window.location.href = "${safeDeepLink}";
    });
  </script>
</head>
<body>
  <article class="card">
    <img class="hero" src="${safeImg}" alt="${safeTitle}" />
    <div class="body">
      <div class="brand">
        <img src="${iconUrl}" alt="Companion" />
        <span>Companion · By ${safeAuthor}</span>
      </div>
      <h1>${safeTitle}</h1>
      <p>${safeDesc}</p>
      <a class="btn" href="${safeDeepLink}">Open in Companion App</a>
    </div>
  </article>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
