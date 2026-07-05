const { Pool } = require('pg');
require('dotenv').config({ path: '.env' });

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function test() {
  try {
    const res = await pool.query('SELECT * FROM posts LIMIT 1');
    console.log("Posts table columns:", Object.keys(res.rows[0] || {}));
  } catch (e) {
    console.error("Error posts:", e.message);
  }
  try {
    const res = await pool.query('SELECT * FROM search_history LIMIT 1');
    console.log("Search history table columns:", Object.keys(res.rows[0] || {}));
  } catch (e) {
    console.error("Error search_history:", e.message);
  }
  process.exit(0);
}
test();
