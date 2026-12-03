import { Pool, neonConfig, neon } from '@neondatabase/serverless';
import ws from 'ws';

// Required for Node.js environments (like Expo Dev Server)
neonConfig.webSocketConstructor = ws;
neonConfig.wsProxyTimeout = 10000;
require('dns').setDefaultResultOrder('ipv4first'); // Fix for Windows IPv6 60s DNS timeout

let _pool: Pool | null = null;

function initPool(): Pool {
  if (!_pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set in the environment variables');
    }
    
    const sqlClient = neon(connectionString);

    // Mock Pool using HTTP fetch to bypass WebSocket timeout issues entirely
    _pool = {
      query: async (text: any, params?: any) => {
        let retries = 3;
        for (let i = 0; i < retries; i++) {
          try {
            // neon http client returns an array of rows
            const rows = await sqlClient.query(text, params);
            return { rows };
          } catch (err: any) {
            if (i === retries - 1) throw err;
            console.warn(`[Neon HTTP] Query failed (attempt ${i + 1}/${retries}). Retrying in 1s...`, err?.message);
            await new Promise(res => setTimeout(res, 1000));
          }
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

export const sql = neon(process.env.DATABASE_URL || '');
