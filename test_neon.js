require('dotenv').config({ path: '.env' });
const { neon } = require('@neondatabase/serverless');

const sql = neon(process.env.DATABASE_URL);

async function test() {
  try {
    const res = await sql.query('SELECT * FROM posts WHERE status = $1 LIMIT 2', ['public']);
    console.log("Returned posts:", res.length);
    console.log("Is array?", Array.isArray(res));
    if (res.rows) console.log("Has rows?", res.rows.length);
  } catch (e) {
    console.error("Error:", e.message);
  }
}
test();
