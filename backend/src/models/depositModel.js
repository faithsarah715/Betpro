import { query } from '../db.js';

export async function createDeposit({ user_id, amount, payment_method, reference }) {
  await query(
    `INSERT INTO deposits (user_id, amount, payment_method, status, reference)
     VALUES (?, ?, ?, 'pending', ?)`,
    [user_id, amount, payment_method, reference || null]
  );
}

export async function getDepositsByUserId(user_id) {
  const result = await query(
    `SELECT id, amount, payment_method, status, reference, admin_note, created_at
     FROM deposits WHERE user_id = ? ORDER BY created_at DESC`,
    [user_id]
  );
  return result.rows;
}

export async function getAllDeposits(status = null) {
  const sql = status
    ? `SELECT d.id, d.user_id, d.amount, d.payment_method, d.status,
              d.reference, d.admin_note, d.created_at,
              u.full_name, u.email
       FROM deposits d JOIN users u ON u.id = d.user_id
       WHERE d.status = ?
       ORDER BY d.created_at DESC`
    : `SELECT d.id, d.user_id, d.amount, d.payment_method, d.status,
              d.reference, d.admin_note, d.created_at,
              u.full_name, u.email
       FROM deposits d JOIN users u ON u.id = d.user_id
       ORDER BY d.created_at DESC`;
  const result = await query(sql, status ? [status] : []);
  return result.rows;
}

export async function findDepositById(id) {
  const result = await query('SELECT * FROM deposits WHERE id = ?', [id]);
  return result.rows[0] || null;
}

export async function setDepositStatus(id, status, admin_note = null) {
  await query(
    'UPDATE deposits SET status = ?, admin_note = ? WHERE id = ?',
    [status, admin_note, id]
  );
}
