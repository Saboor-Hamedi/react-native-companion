const { Pool, neonConfig } = require('@neondatabase/serverless');
const ws = require('ws');
neonConfig.webSocketConstructor = ws;
require('dotenv').config();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

pool.query("UPDATE users SET role = 'admin' WHERE full_name ILIKE '%Abdul%' RETURNING *")
  .then(res => console.log('UPDATED:', res.rows.length, res.rows[0]?.email))
  .catch(console.error)
  .finally(() => pool.end());
