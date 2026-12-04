import crypto from 'crypto';
import { supabase } from '@/services/supabase';

export interface SessionPayload {
  sub: string;
  role: 'admin' | 'manager' | 'reader';
  iat: number;
  exp: number;
}

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getSigningSecret(): string {
  const explicit = process.env.SESSION_SECRET?.trim();
  if (explicit && explicit.length >= 16) return explicit;
  const fallback =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || 'companion-dev-fallback-secret-key';
  return crypto.createHash('sha256').update(`companion-session::${fallback}`).digest('hex');
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

export function signSessionToken(userId: string, role: string): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const normalizedRole =
    role === 'admin' || role === 'manager' ? role : 'reader';
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: userId,
      role: normalizedRole,
      iat: now,
      exp: now + TOKEN_TTL_SECONDS,
    } satisfies SessionPayload)
  );

  const data = `${header}.${payload}`;
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(data)
    .digest();
  return `${data}.${base64UrlEncode(sig)}`;
}

export function verifySessionToken(token?: string | null): SessionPayload | null {
  if (!token) return null;
  const parts = token.trim().split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, sigB64] = parts;
  const data = `${headerB64}.${payloadB64}`;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', getSigningSecret()).update(data).digest()
  );

  const a = Buffer.from(sigB64);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(payloadB64)) as SessionPayload;
    if (!parsed?.sub || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function extractBearerToken(request: Request): string | null {
  const auth = request.headers.get('authorization') || request.headers.get('Authorization') || '';
  if (!auth.toLowerCase().startsWith('bearer ')) return null;
  return auth.slice(7).trim() || null;
}

/**
 * Verifies the Bearer token AND fetches the user's live role from `profiles`
 * so role changes (promote/demote) take effect immediately server-side.
 */
export async function requireAuthenticatedUser(
  request: Request
): Promise<
  | { user: { id: string; role: 'admin' | 'manager' | 'reader' }; errorResponse?: undefined }
  | { user?: undefined; errorResponse: Response }
> {
  const token = extractBearerToken(request);
  const payload = verifySessionToken(token);
  if (!payload) {
    return {
      errorResponse: Response.json(
        { error: 'Please sign in again to continue.' },
        { status: 401 }
      ),
    };
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', payload.sub)
    .maybeSingle();

  if (error || !profile) {
    return {
      errorResponse: Response.json(
        { error: 'Please sign in again to continue.' },
        { status: 401 }
      ),
    };
  }

  const liveRole: 'admin' | 'manager' | 'reader' =
    profile.role === 'admin' || profile.role === 'manager' ? profile.role : 'reader';

  return { user: { id: profile.id, role: liveRole } };
}
