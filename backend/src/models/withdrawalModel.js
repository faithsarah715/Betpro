import { query } from '../db.js';

export async function createWithdrawal({ user_id, amount, bank_name, account_number, account_name, reference }) {
  await query(
    `INSERT INTO withdrawals (user_id, amount, bank_name, account_number, account_name, status, reference)
     VALUES (?, ?, ?, ?, ?, 'pending', ?)`,
    [user_id, amount, bank_name, account_number, account_name, reference || null]
  );
}

export async function getWithdrawalsByUserId(user_id) {
  const result = await query(
    `SELECT id, amount, bank_name, account_number, account_name,
            status, reference, admin_note, created_at
     FROM withdrawals WHERE user_id = ? ORDER BY created_at DESC`,
    [user_id]
  );
  return result.rows;
}

export async function getAllWithdrawals(status = null) {
  const sql = status
    ? `SELECT w.id, w.user_id, w.amount, w.bank_name, w.account_number, w.account_name,
              w.status, w.reference, w.admin_note, w.created_at,
              u.full_name, u.email, u.balance AS user_balance
       FROM withdrawals w JOIN users u ON u.id = w.user_id
       WHERE w.status = ?
       ORDER BY w.created_at DESC`
    : `SELECT w.id, w.user_id, w.amount, w.bank_name, w.account_number, w.account_name,
              w.status, w.reference, w.admin_note, w.created_at,
              u.full_name, u.email, u.balance AS user_balance
       FROM withdrawals w JOIN users u ON u.id = w.user_id
       ORDER BY w.created_at DESC`;
  const result = await query(sql, status ? [status] : []);
  return result.rows;
}

export async function findWithdrawalById(id) {
  const result = await query('SELECT * FROM withdrawals WHERE id = ?', [id]);
  return result.rows[0] || null;
}

export async function setWithdrawalStatus(id, status, admin_note = null) {
  await query(
    'UPDATE withdrawals SET status = ?, admin_note = ? WHERE id = ?',
    [status, admin_note, id]
  );
}

export async function getPendingWithdrawalTotal(user_id) {
  const result = await query(
    "SELECT COALESCE(SUM(amount), 0) AS total FROM withdrawals WHERE user_id = ? AND status = 'pending'",
    [user_id]
  );
  return Number(result.rows[0]?.total || 0);
}
