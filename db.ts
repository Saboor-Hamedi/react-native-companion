import { Pool, QueryResult, QueryResultRow } from 'pg';
import dns from 'dns';

// Prefer IPv4 on Windows to avoid IPv6 DNS timeouts when connecting to Supabase
if (typeof dns.setDefaultResultOrder === 'function') {
  dns.setDefaultResultOrder('ipv4first');
}

let _pool: Pool | null = null;

function getPool(): Pool {
  if (!_pool) {
    const connectionString =
      process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;

    if (!connectionString) {
      throw new Error(
        'DATABASE_URL is not set. Add your Supabase PostgreSQL connection string in .env'
      );
    }

    const isLocal =
      connectionString.includes('localhost') ||
      connectionString.includes('127.0.0.1');

    _pool = new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });

    _pool.on('error', (err) => {
      console.error('[Supabase Pool] Unexpected idle client error:', err.message);
    });
  }
  return _pool;
}

/**
 * Supabase PostgreSQL query helper with automatic transient retry.
 * Drop-in compatible with all Companion API routes.
 */
export const pool = {
  async query<T extends QueryResultRow = any>(
    text: string,
    params?: any[]
  ): Promise<QueryResult<T>> {
    const retries = 3;
    let lastError: any;

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        return await getPool().query<T>(text, params);
      } catch (err: any) {
        lastError = err;
        const isTransient =
          err?.code === 'ECONNRESET' ||
          err?.code === 'ETIMEDOUT' ||
          err?.code === '57P01' ||
          /Connection terminated|timeout/i.test(err?.message || '');

        if (!isTransient || attempt === retries) {
          throw err;
        }
        console.warn(
          `[Supabase PG] Query failed (attempt ${attempt}/${retries}). Retrying...`,
          err?.message
        );
        await new Promise((res) => setTimeout(res, 600 * attempt));
      }
    }

    throw lastError;
  },
};
