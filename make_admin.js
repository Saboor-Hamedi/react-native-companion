const { pool } = require('./dist/db.js'); // Use compiled or tsx

async function run() {
  try {
    const res = await pool.query("UPDATE users SET role = 'admin' RETURNING *");
    console.log("Updated users to admin:", res.rows);
  } catch (e) {
    console.error(e);
  } finally {
    process.exit(0);
  }
}
run();
