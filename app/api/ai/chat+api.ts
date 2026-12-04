import { invokeEdgeFunction } from '@/services/supabaseEdge';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const message = String(body.message || '').trim();
    const mode = String(body.mode || 'ask').toLowerCase();
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

    if (!message) {
      return Response.json({ error: 'Message cannot be empty.' }, { status: 400 });
    }

    const { data, error, status } = await invokeEdgeFunction('companion-deepseek-ai', {
      action: 'chat',
      message,
      mode,
      history,
    });

    if (error) {
      return Response.json({ error }, { status: status >= 400 ? status : 502 });
    }

    const answer =
      typeof data === 'string'
        ? data.trim()
        : String(data?.answer || data?.reply || data?.content || data?.choices?.[0]?.message?.content || '').trim();

    if (!answer) {
      return Response.json(
        { error: 'companion-deepseek-ai returned an empty response.' },
        { status: 502 }
      );
    }

    return Response.json({ answer });
  } catch (error: any) {
    console.error('API Error POST /api/ai/chat:', error);
    return Response.json(
      { error: error?.message || 'Failed to reach Supabase AI function.' },
      { status: 500 }
    );
  }
}
