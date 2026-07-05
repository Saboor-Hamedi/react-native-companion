const { Pool, neonConfig } = require('@neondatabase/serverless');
const ws = require('ws');
neonConfig.webSocketConstructor = ws;
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrate() {
  try {
    console.log('Adding category and thumbnail_style columns to posts table...');
    await pool.query(`
      ALTER TABLE posts ADD COLUMN IF NOT EXISTS category VARCHAR(50);
      ALTER TABLE posts ADD COLUMN IF NOT EXISTS thumbnail_style VARCHAR(50);
    `);
    console.log('Migration successful!');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await pool.end();
  }
}

migrate();
