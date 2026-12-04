import { getApiBase } from '@/utils/apiBase';

export interface DeepSeekGenerateOptions {
  prompt: string;
  tone?: 'Professional' | 'Casual' | 'Academic' | 'Summary';
  signal?: AbortSignal;
}

export interface DeepSeekResponse {
  title: string;
  content: string;
  category?: string;
  tags: string[];
}

export function detectPromptLanguage(text: string): 'fa' | 'id' | 'en' {
  if (/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text)) {
    return 'fa';
  }
  const lower = text.toLowerCase();
  if (/\b(yang|dengan|untuk|dari|adalah|cara|belajar|tentang|dalam)\b/i.test(lower)) {
    return 'id';
  }
  return 'en';
}

/**
 * Generates an editorial title + article via /api/ai/generate
 * backed by the Supabase Edge Function `companion-deepseek-ai`.
 */
export async function generatePostWithDeepSeek(
  options: DeepSeekGenerateOptions
): Promise<DeepSeekResponse> {
  const { prompt, tone = 'Professional', signal } = options;
  const cleanPrompt = prompt.trim();

  if (!cleanPrompt) {
    throw new Error('Please enter a topic or idea first.');
  }

  const res = await fetch(`${getApiBase()}/api/ai/generate`, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: cleanPrompt, tone }),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data?.error || 'Could not generate post right now. Please try again.');
  }

  return {
    title: String(data.title || '').trim(),
    content: String(data.content || '').trim(),
    category: typeof data.category === 'string' ? data.category : undefined,
    tags: Array.isArray(data.tags) ? data.tags : ['#Companion'],
  };
}
