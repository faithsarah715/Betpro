import { query } from '../db.js';

export async function findUserByEmail(email) {
  const result = await query(
    'SELECT id, full_name, email, password_hash, balance, status FROM users WHERE email = ?',
    [email]
  );
  return result.rows[0] || null;
}

export async function findUserById(id) {
  const result = await query(
    `SELECT id, full_name, email, balance, status,
            username, phone_number, country, created_at
     FROM users WHERE id = ?`,
    [id]
  );
  return result.rows[0] || null;
}

export async function createUser({ full_name, email, password_hash, balance = 0.00, status = 'active' }) {
  await query(
    'INSERT INTO users (full_name, email, password_hash, balance, status) VALUES (?, ?, ?, ?, ?)',
    [full_name, email, password_hash, balance, status]
  );
}
