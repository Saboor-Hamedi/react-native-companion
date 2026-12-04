import { supabase } from '@/services/supabase';

/**
 * Invokes a Supabase Edge Function and extracts the real JSON error message
 * from non-2xx responses instead of the generic "non-2xx status code" string.
 */
export async function invokeEdgeFunction<T = any>(
  functionName: string,
  body: Record<string, any>
): Promise<{ data: T | null; error: string | null; status: number }> {
  const { data, error } = await supabase.functions.invoke(functionName, { body });

  if (!error) {
    if (data && typeof data === 'object' && 'error' in data && data.error) {
      return { data: null, error: String(data.error), status: 400 };
    }
    return { data: data as T, error: null, status: 200 };
  }

  let status = 502;
  let message = error.message || `Edge Function "${functionName}" failed.`;

  try {
    const ctx: any = (error as any).context;
    if (ctx && typeof ctx.status === 'number') {
      status = ctx.status;
    }
    if (ctx && typeof ctx.text === 'function') {
      const rawText = await ctx.text();
      if (rawText) {
        try {
          const parsed = JSON.parse(rawText);
          message =
            parsed?.error ||
            parsed?.message ||
            parsed?.msg ||
            `${functionName} (${status}): ${rawText.slice(0, 180)}`;
        } catch {
          message = `${functionName} (${status}): ${rawText.slice(0, 180)}`;
        }
      }
    }
  } catch {
    // keep fallback message
  }

  if (status === 404) {
    message = `Edge Function "${functionName}" is not deployed yet on Supabase (404).`;
  }

  console.error(`[EdgeFunction:${functionName}] (${status}):`, message);
  return { data: null, error: message, status };
}
