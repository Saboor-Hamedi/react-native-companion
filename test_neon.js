require('dotenv').config({ path: '.env' });
const { Pool, neonConfig } = require('@neondatabase/serverless');
const ws = require('ws');
neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function test() {
  try {
    const res = await pool.query('SELECT p.category, p.thumbnail_style FROM posts p LIMIT 1');
    console.log("Success! Columns exist:", res.rows[0]);
  } catch (e) {
    console.error("Posts Error:", e.message);
  }
  process.exit(0);
}
test();
