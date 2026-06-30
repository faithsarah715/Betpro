import express from 'express';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/wallet', requireAuth, async (req, res) => {
  try {
    const result = await query('SELECT balance FROM users WHERE id = ?', [req.user.id]);
    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'User not found.' });
    return res.json({ success: true, balance: Number(result.rows[0].balance) });
  } catch (err) {
    console.error('[GET /wallet]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* GET /api/users/:id/balance — no JWT required, used by wallet page */
router.get('/users/:id/balance', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    const result = await query('SELECT balance FROM users WHERE id = ?', [id]);
    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'User not found.' });
    return res.json({ success: true, balance: Number(result.rows[0].balance) });
  } catch (err) {
    console.error('[/users/:id/balance]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

router.get('/transactions', requireAuth, async (req, res) => {
  try {
    const result = await query(
      `SELECT type, amount, status, ref, created_at
       FROM transactions
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 200`,
      [req.user.id]
    );

    return res.json({
      success: true,
      transactions: result.rows.map((row) => ({
        type:   row.type,
        amount: Number(row.amount),
        status: row.status,
        ref:    row.ref,
        date:   row.created_at,
      })),
    });
  } catch (err) {
    console.error('[GET /transactions]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

router.post('/wallet/deposit', requireAuth, async (req, res) => {
  try {
    const amount = Number(req.body?.amount || 0);
    if (!Number.isFinite(amount) || amount < 100) {
      return res.status(400).json({ success: false, message: 'Minimum deposit is ₦100.' });
    }

    await query('UPDATE users SET balance = balance + ? WHERE id = ?', [amount, req.user.id]);
    const ref = `DP-${Date.now().toString().slice(-6)}`;
    await query(
      "INSERT INTO transactions (user_id, type, amount, status, ref) VALUES (?, 'Deposit', ?, 'Completed', ?)",
      [req.user.id, amount, ref]
    );

    const wallet = await query('SELECT balance FROM users WHERE id = ?', [req.user.id]);
    return res.json({ success: true, balance: Number(wallet.rows[0].balance), ref });
  } catch (err) {
    console.error('[POST /wallet/deposit]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

router.post('/wallet/withdraw', requireAuth, async (req, res) => {
  try {
    const amount = Number(req.body?.amount || 0);
    if (!Number.isFinite(amount) || amount < 100) {
      return res.status(400).json({ success: false, message: 'Minimum withdrawal is ₦100.' });
    }

    const wallet = await query('SELECT balance FROM users WHERE id = ?', [req.user.id]);
    const balance = Number(wallet.rows[0]?.balance || 0);
    if (amount > balance) {
      return res.status(400).json({ success: false, message: 'Insufficient balance.' });
    }

    await query('UPDATE users SET balance = balance - ? WHERE id = ?', [amount, req.user.id]);
    const ref = `WD-${Date.now().toString().slice(-6)}`;
    await query(
      "INSERT INTO transactions (user_id, type, amount, status, ref) VALUES (?, 'Withdrawal', ?, 'Completed', ?)",
      [req.user.id, amount, ref]
    );

    const next = await query('SELECT balance FROM users WHERE id = ?', [req.user.id]);
    return res.json({ success: true, balance: Number(next.rows[0].balance), ref });
  } catch (err) {
    console.error('[POST /wallet/withdraw]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

export default router;
