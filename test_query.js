const { pool } = require('./dist/db.js');

async function run() {
  try {
    const postRes = await pool.query(`SELECT id FROM posts LIMIT 1`);
    if (postRes.rows.length === 0) return console.log("No posts");
    const id = postRes.rows[0].id;
    const userId = '11111111-1111-1111-1111-111111111111'; // Dummy UUID

    const query = `
        SELECT 
          p.id, p.title, p.content, p.prompt_used as prompt, p.tone, 
          p.cover_image as "coverImage", p.created_at as "createdAt", 
          p.likes_count as likes, p.price,
          u.full_name as author,
          CASE WHEN pu.id IS NOT NULL THEN true ELSE false END as "hasPurchased"
        FROM posts p 
        JOIN users u ON p.author_id = u.id 
        LEFT JOIN purchases pu ON pu.post_id = p.id AND pu.user_id = $2
        WHERE p.id = $1
      `;
    
    console.log("Running query for id:", id);
    const result = await pool.query(query, [id, userId]);
    console.log("Result:", result.rows);
  } catch(e) {
    console.error("SQL Error:", e);
  } finally {
    process.exit(0);
  }
}
run();
