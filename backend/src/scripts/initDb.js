import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '../../');

async function run() {
  const schemaSql = await fs.readFile(path.join(root, 'sql/schema.sql'), 'utf8');
  const seedSql   = await fs.readFile(path.join(root, 'sql/seed.sql'),   'utf8');

  await pool.query(schemaSql);
  await pool.query(seedSql);

  console.log('Database schema and seed applied successfully.');
  await pool.end();
}

run().catch((err) => {
  console.error('DB init failed:', err.message);
  process.exit(1);
});
