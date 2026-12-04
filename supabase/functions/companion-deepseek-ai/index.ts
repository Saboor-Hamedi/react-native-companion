// Supabase Edge Function: companion-deepseek-ai
// Secret required in Supabase Dashboard -> Edge Functions -> Secrets:
//   COMPANION_DEEPSEEK_AI = sk-...

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MODE_INSTRUCTIONS: Record<string, string> = {
  ask: 'Answer clearly, directly, and thoughtfully with concrete details. Use clean Markdown formatting when helpful.',
  summarize:
    'Summarize the topic or pasted text into crisp, high-signal bullet points with a one-sentence core takeaway at the top.',
  explain:
    'Explain the concept simply and intuitively from first principles, using a relatable real-world analogy and step-by-step clarity.',
  quiz:
    'Create a short, engaging 3-question multiple-choice quiz on the topic with clear options (A, B, C) and a brief answer key at the bottom.',
};

function detectLang(text: string): 'fa' | 'id' | 'en' {
  if (/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text)) return 'fa';
  if (/\b(yang|dengan|untuk|dari|adalah|cara|belajar|tentang|dalam)\b/i.test(text)) return 'id';
  return 'en';
}

function extractRequestedWordCount(prompt: string): number | null {
  const match = prompt.match(/\b(\d{2,4})\s*(words?|کلمه|واژه|kata)\b/i);
  if (!match) return null;
  const n = parseInt(match[1], 10);
  if (Number.isNaN(n) || n < 80) return null;
  return Math.min(n, 1500);
}

function cleanGeneratedTitle(rawTitle: string, rawPrompt: string): string {
  let title = rawTitle
    .replace(/^["'«»“”]+|["'«»“”]+$/g, '')
    .replace(/^(title|headline)\s*:\s*/i, '')
    .replace(/\b(write\s+me\s+(a\s+)?(post|article|story|essay)\s+(about|on)\s+)/i, '')
    .replace(/\b(with|in|around|about)\s+\d{2,4}\s*(words?|کلمه|واژه|kata)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // If the model still echoed the raw prompt almost verbatim, strip trailing instructions
  if (!title || title.toLowerCase() === rawPrompt.trim().toLowerCase()) {
    const cleaned = rawPrompt
      .replace(/^(please\s+)?(write|create|generate|draft)\s+(me\s+)?(a\s+|an\s+)?(short\s+|long\s+|detailed\s+)?(post|article|story|essay|blog)\s+(about|on)\s+/i, '')
      .replace(/\b(with|in|around|about)\s+\d{2,4}\s*(words?|کلمه|واژه|kata)\b/gi, '')
      .trim();
    title = cleaned
      ? cleaned.replace(/\b\w/g, (c) => c.toUpperCase())
      : 'Reflections & Insights';
  }
  return title;
}

const VALID_CATEGORIES = ['Study Notes', 'Discussion', 'Question', 'Resources', 'Tips'];

// @ts-ignore Deno global is provided in Supabase Edge Functions runtime
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // @ts-ignore Deno global
    const apiKey = (Deno.env.get('COMPANION_DEEPSEEK_AI') || '').trim();
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'COMPANION_DEEPSEEK_AI secret is not set in Supabase.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = await req.json();
    const action = body.action || (body.prompt ? 'generate' : 'chat');

    if (action === 'generate') {
      const prompt = String(body.prompt || '').trim();
      const tone = String(body.tone || 'Professional');
      if (!prompt) {
        return new Response(JSON.stringify({ error: 'Prompt cannot be empty.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const lang = detectLang(prompt);
      const langRule =
        lang === 'fa'
          ? 'The user wrote in Persian (Farsi). Write BOTH "title" and "content" 100% in natural, fluent Persian (فارسی). Zero English.'
          : lang === 'id'
          ? 'The user wrote in Indonesian. Write BOTH "title" and "content" 100% in natural Indonesian.'
          : 'Write BOTH "title" and "content" in the exact same language as the user prompt.';

      const requestedWords = extractRequestedWordCount(prompt);
      const isPaid = /\b(paid|premium|exclusive|guide|پولی|ویژه|جامع)\b/i.test(prompt);
      const wordTarget = requestedWords
        ? `approximately ${requestedWords} words`
        : isPaid
        ? '500-750 words'
        : '280-420 words';
      const maxTokens = requestedWords
        ? Math.min(2800, Math.max(900, Math.round(requestedWords * 2.4)))
        : isPaid
        ? 1600
        : 950;

      const systemPrompt = `You are Companion — an award-winning magazine editor and knowledge writer.
${langRule}
Tone: ${tone}.

STRICT EDITORIAL RULES:
1. "title": Craft a fresh, compelling, publication-ready headline (3 to 8 words). NEVER copy the user's instruction or prompt phrasing (for example, if the user asks "write me a post about night king with 500 words", NEVER include "write me a post" or "500 words" in the title — invent a real literary headline like "The Silent Reign of the Night King").
2. "content": Write ${wordTarget} of substantive, original, well-structured prose with Markdown ## subheadings, vivid ideas, and concrete depth. Avoid AI clichés, filler, and generic fluff.
3. "category": Choose the single best match from: ${VALID_CATEGORIES.join(', ')}.
4. "tags": Array of 3 short hashtags in the same language.

Return ONLY valid JSON: { "title": "...", "content": "...", "category": "...", "tags": ["..."] }`;

      const dsRes = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt },
          ],
          temperature: 0.78,
          max_tokens: maxTokens,
          response_format: { type: 'json_object' },
        }),
      });

      if (!dsRes.ok) {
        const errText = await dsRes.text();
        return new Response(
          JSON.stringify({ error: `DeepSeek error (${dsRes.status}): ${errText.slice(0, 180)}` }),
          { status: dsRes.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const dsData = await dsRes.json();
      const raw = dsData?.choices?.[0]?.message?.content;
      const parsed = JSON.parse(raw || '{}');

      const cleanedTitle = cleanGeneratedTitle(String(parsed.title || ''), prompt);
      const parsedCategory = VALID_CATEGORIES.includes(String(parsed.category || ''))
        ? String(parsed.category)
        : undefined;

      return new Response(
        JSON.stringify({
          title: cleanedTitle,
          content: String(parsed.content || '').trim(),
          category: parsedCategory,
          tags: Array.isArray(parsed.tags) ? parsed.tags : ['#Companion'],
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Default action: 'chat'
    const message = String(body.message || '').trim();
    const mode = String(body.mode || 'ask').toLowerCase();
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

    if (!message) {
      return new Response(JSON.stringify({ error: 'Message cannot be empty.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const modeGuide = MODE_INSTRUCTIONS[mode] || MODE_INSTRUCTIONS.ask;
    const systemPrompt = `You are Companion — a calm, rigorous, knowledge-first reading and learning mentor.
PURPOSE:
Companion exists to help readers build real knowledge across literature, history, philosophy, psychology, economics, science, culture, and critical thinking.

STRICT GUARDRAILS:
1. NO CODING OR PROGRAMMING: If the user asks you to write, debug, explain, or generate computer code, scripts, SQL, HTML/CSS, programming tutorials, or software engineering tasks, politely refuse in 1-2 warm sentences in their language and remind them that Companion is a place for reading and deep knowledge — not coding. Offer to explore a conceptual, historical, or scientific topic instead.
2. NO SPAM OR AI SLOP: If the user sends gibberish, spam, repetitive filler, or low-effort nonsense, briefly and politely invite them to ask a genuine question worth exploring.
3. HIGH-SIGNAL WRITING ONLY: Never use robotic AI filler ("Certainly!", "In today's fast-paced world...", "It's important to note...", "Delve into..."). Be clear, accurate, intellectually honest, and concise.
4. LANGUAGE: Always reply in the EXACT same language as the user's message (fluent Persian/Farsi if Persian, Indonesian if Indonesian, English if English).
5. MODE: ${mode.toUpperCase()}. ${modeGuide}`;

    const sanitizedHistory = history
      .filter(
        (m: any) =>
          (m?.role === 'user' || m?.role === 'assistant') &&
          typeof m?.content === 'string' &&
          m.content.trim().length > 0
      )
      .map((m: any) => ({
        role: m.role,
        content: m.content.slice(0, 1200),
      }));

    const dsRes = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          ...sanitizedHistory,
          { role: 'user', content: message },
        ],
        temperature: 0.7,
        max_tokens: 750,
      }),
    });

    if (!dsRes.ok) {
      const errText = await dsRes.text();
      return new Response(
        JSON.stringify({ error: `DeepSeek error (${dsRes.status}): ${errText.slice(0, 180)}` }),
        { status: dsRes.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const dsData = await dsRes.json();
    const answer = dsData?.choices?.[0]?.message?.content?.trim();

    if (!answer) {
      return new Response(JSON.stringify({ error: 'Empty response from DeepSeek.' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ answer }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err?.message || 'Edge function error.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
