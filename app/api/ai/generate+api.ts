import { invokeEdgeFunction } from '@/services/supabaseEdge';

function cleanTitle(rawTitle: string, rawPrompt: string): string {
  let title = rawTitle
    .replace(/^["'«»“”]+|["'«»“”]+$/g, '')
    .replace(/^(title|headline)\s*:\s*/i, '')
    .replace(/\b(write\s+me\s+(a\s+)?(post|article|story|essay)\s+(about|on)\s+)/i, '')
    .replace(/\b(with|in|around|about)\s+\d{2,4}\s*(words?|کلمه|واژه|kata)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!title || title.toLowerCase() === rawPrompt.trim().toLowerCase()) {
    const cleaned = rawPrompt
      .replace(
        /^(please\s+)?(write|create|generate|draft)\s+(me\s+)?(a\s+|an\s+)?(short\s+|long\s+|detailed\s+)?(post|article|story|essay|blog)\s+(about|on)\s+/i,
        ''
      )
      .replace(/\b(with|in|around|about)\s+\d{2,4}\s*(words?|کلمه|واژه|kata)\b/gi, '')
      .trim();
    title = cleaned ? cleaned.replace(/\b\w/g, (c) => c.toUpperCase()) : 'Reflections & Insights';
  }
  return title;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const prompt = String(body.prompt || '').trim();
    const tone = String(body.tone || 'Professional');

    if (!prompt) {
      return Response.json({ error: 'Prompt cannot be empty.' }, { status: 400 });
    }

    const { data, error, status } = await invokeEdgeFunction('companion-deepseek-ai', {
      action: 'generate',
      prompt,
      tone,
    });

    if (error) {
      return Response.json({ error }, { status: status >= 400 ? status : 502 });
    }

    const title = cleanTitle(String(data?.title || ''), prompt);
    const content = String(data?.content || '').trim();

    if (!title || !content) {
      return Response.json(
        { error: 'Incomplete draft returned by companion-deepseek-ai.' },
        { status: 502 }
      );
    }

    return Response.json({
      title,
      content,
      category: typeof data?.category === 'string' ? data.category : undefined,
      tags: Array.isArray(data?.tags) ? data.tags : ['#Companion'],
    });
  } catch (error: any) {
    console.error('API Error POST /api/ai/generate:', error);
    return Response.json(
      { error: error?.message || 'Failed to generate post.' },
      { status: 500 }
    );
  }
}
