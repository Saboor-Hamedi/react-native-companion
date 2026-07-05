require('dotenv').config({ path: '.env' });
const { Pool, neonConfig } = require('@neondatabase/serverless');
const ws = require('ws');
neonConfig.webSocketConstructor = ws;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function test() {
  try {
    const r = await pool.query(
      `SELECT p.id, p.title, p.category, p.thumbnail_style, u.full_name as author
       FROM posts p 
       JOIN users u ON p.author_id = u.id 
       WHERE p.status = 'public' 
       ORDER BY p.created_at DESC LIMIT 5`
    );
    console.log('Total posts:', r.rows.length);
    console.log('Posts:', JSON.stringify(r.rows, null, 2));
  } catch(e) {
    console.error('Query error:', e.message);
  }
  process.exit(0);
}
test();
