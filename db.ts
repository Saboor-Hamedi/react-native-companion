import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';

// Required for Node.js environments (like Expo Dev Server)
neonConfig.webSocketConstructor = ws;

let _pool: Pool | null = null;

function initPool(): Pool {
  if (!_pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set in the environment variables');
    }
    _pool = new Pool({ connectionString });

    // Add resilience for Neon serverless cold starts and network drops
    const originalQuery = _pool.query.bind(_pool);
    _pool.query = async function (text: any, params?: any) {
      let retries = 3;
      for (let i = 0; i < retries; i++) {
        try {
          return await originalQuery(text, params);
        } catch (err: any) {
          if (i === retries - 1) throw err;
          console.warn(`[Neon DB] Query failed (attempt ${i + 1}/${retries}). Retrying in 1s...`, err?.message);
          await new Promise(res => setTimeout(res, 1000));
        }
      }
    } as any;
  }
  return _pool;
}

export const pool = new Proxy({} as Pool, {
  get(_, prop) {
    return (initPool() as any)[prop];
  },
});
