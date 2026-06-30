/**
 * Affiliate Admin Routes  (requireAdminKey protected)
 *
 * GET    /api/affiliate-admin/stats                   — dashboard KPIs
 * GET    /api/affiliate-admin/affiliates              — paginated affiliate list
 * GET    /api/affiliate-admin/affiliates/:id          — single affiliate detail
 * PATCH  /api/affiliate-admin/affiliates/:id/suspend  — toggle suspend
 * GET    /api/affiliate-admin/settings                — get commission settings
 * PATCH  /api/affiliate-admin/settings                — update settings
 * GET    /api/affiliate-admin/withdrawals             — all withdrawal requests
 * PATCH  /api/affiliate-admin/withdrawals/:id         — approve or reject
 */

import express            from 'express';
import { requireAdminKey } from '../middleware/admin.js';
import { query }           from '../db.js';

const router = express.Router();
router.use(requireAdminKey);

/* ── GET /stats ────────────────────────────────────────────────────── */
router.get('/stats', async (_req, res, next) => {
  try {
    const r = await query(`
      SELECT
        (SELECT COUNT(DISTINCT affiliate_id) FROM referrals)                               AS total_affiliates,
        (SELECT COUNT(DISTINCT affiliate_id) FROM referrals r2 WHERE r2.status = 'active') AS active_affiliates,
        (SELECT COALESCE(SUM(commission_amount),0) FROM affiliate_commissions WHERE status IN ('available','withdrawn','pending_withdrawal')) AS total_commission,
        (SELECT COALESCE(SUM(amount),0) FROM affiliate_withdrawals WHERE status = 'pending') AS pending_withdrawals,
        (SELECT COUNT(*) FROM affiliate_withdrawals WHERE status = 'pending')                AS pending_withdrawal_count
    `);
    return res.json({ success: true, stats: r.rows[0] || {} });
  } catch (err) {
    console.error('[affiliate-admin/stats]', err.message);
    return next(err);
  }
});

/* ── GET /affiliates ────────────────────────────────────────────────── */
router.get('/affiliates', async (req, res, next) => {
  try {
    const page   = Math.max(1, parseInt(req.query.page  || 1,  10));
    const limit  = Math.min(100, parseInt(req.query.limit || 25, 10));
    const offset = (page - 1) * limit;
    const search = (req.query.search || '').trim();

    const searchClause = search
      ? `AND (u.full_name LIKE ? OR u.email LIKE ? OR u.referral_code LIKE ?)`
      : '';
    const searchParams = search
      ? [`%${search}%`, `%${search}%`, `%${search}%`]
      : [];

    const rows = await query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.referral_code,
         u.affiliate_suspended,
         u.created_at,
         COUNT(DISTINCT r.referred_id)                                    AS total_referrals,
         SUM(r.status = 'active')                                         AS active_referrals,
         COALESCE(SUM(c.commission_amount), 0)                            AS total_commission,
         COALESCE(SUM(CASE WHEN c.status = 'available' THEN c.commission_amount ELSE 0 END), 0) AS available_commission
       FROM users u
       LEFT JOIN referrals r            ON r.referrer_id = u.id
       LEFT JOIN affiliate_commissions c ON c.affiliate_id = u.id
       WHERE u.referral_code IS NOT NULL
         ${searchClause}
       GROUP BY u.id
       ORDER BY total_commission DESC
       LIMIT ? OFFSET ?`,
      [...searchParams, limit, offset]
    );

    const countRow = await query(
      `SELECT COUNT(DISTINCT u.id) AS total
       FROM users u
       WHERE u.referral_code IS NOT NULL
         ${searchClause}`,
      searchParams
    );

    return res.json({
      success: true,
      affiliates: rows.rows.map(a => ({
        id:                   a.id,
        full_name:            a.full_name,
        email:                a.email,
        referral_code:        a.referral_code,
        affiliate_suspended:  Boolean(a.affiliate_suspended),
        created_at:           a.created_at,
        total_referrals:      Number(a.total_referrals  || 0),
        active_referrals:     Number(a.active_referrals || 0),
        total_commission:     Number(a.total_commission  || 0),
        available_commission: Number(a.available_commission || 0),
      })),
      total: Number(countRow.rows[0]?.total || 0),
      page, limit,
    });
  } catch (err) {
    console.error('[affiliate-admin/affiliates]', err.message);
    return next(err);
  }
});

/* ── GET /affiliates/:id ────────────────────────────────────────────── */
router.get('/affiliates/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid id.' });

    const userRow = await query(
      `SELECT id, full_name, email, referral_code, affiliate_suspended, created_at
       FROM users WHERE id = ? AND referral_code IS NOT NULL`,
      [id]
    );
    if (!userRow.rowCount) return res.status(404).json({ success: false, message: 'Affiliate not found.' });

    const refs = await query(
      `SELECT u.full_name, u.email, r.registered_at, r.first_deposit, r.first_deposit_at,
              r.status, COALESCE(c.commission_amount, 0) AS commission_earned
       FROM referrals r
       JOIN users u ON u.id = r.referred_id
       LEFT JOIN affiliate_commissions c ON c.referred_id = r.referred_id
       WHERE r.referrer_id = ?
       ORDER BY r.registered_at DESC`,
      [id]
    );

    const comms = await query(
      `SELECT c.commission_amount, c.commission_rate, c.deposit_amount, c.status, c.created_at,
              u.full_name AS referred_name
       FROM affiliate_commissions c
       JOIN users u ON u.id = c.referred_id
       WHERE c.affiliate_id = ?
       ORDER BY c.created_at DESC`,
      [id]
    );

    return res.json({
      success: true,
      affiliate: userRow.rows[0],
      referrals: refs.rows,
      commissions: comms.rows,
    });
  } catch (err) {
    console.error('[affiliate-admin/affiliates/:id]', err.message);
    return next(err);
  }
});

/* ── PATCH /affiliates/:id/suspend ─────────────────────────────────── */
router.patch('/affiliates/:id/suspend', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid id.' });

    const userRow = await query('SELECT affiliate_suspended FROM users WHERE id = ?', [id]);
    if (!userRow.rowCount) return res.status(404).json({ success: false, message: 'User not found.' });

    const newStatus = userRow.rows[0].affiliate_suspended ? 0 : 1;
    await query('UPDATE users SET affiliate_suspended = ? WHERE id = ?', [newStatus, id]);

    return res.json({
      success: true,
      message: newStatus ? 'Affiliate suspended.' : 'Affiliate reinstated.',
      affiliate_suspended: Boolean(newStatus),
    });
  } catch (err) {
    console.error('[affiliate-admin/suspend]', err.message);
    return next(err);
  }
});

/* ── GET /settings ──────────────────────────────────────────────────── */
router.get('/settings', async (_req, res, next) => {
  try {
    const row = await query('SELECT * FROM affiliate_settings WHERE id = 1');
    return res.json({ success: true, settings: row.rows[0] || {} });
  } catch (err) {
    console.error('[affiliate-admin/settings]', err.message);
    return next(err);
  }
});

/* ── PATCH /settings ────────────────────────────────────────────────── */
router.patch('/settings', async (req, res, next) => {
  try {
    const { commission_rate, min_deposit, min_withdrawal } = req.body || {};

    const rate    = parseFloat(commission_rate);
    const minDep  = parseFloat(min_deposit);
    const minWith = parseFloat(min_withdrawal);

    if (isNaN(rate)    || rate    < 0   || rate    > 50)  return res.status(400).json({ success: false, message: 'Commission rate must be 0–50%.' });
    if (isNaN(minDep)  || minDep  < 0)                    return res.status(400).json({ success: false, message: 'Invalid minimum deposit.' });
    if (isNaN(minWith) || minWith < 0)                    return res.status(400).json({ success: false, message: 'Invalid minimum withdrawal.' });

    await query(
      `INSERT INTO affiliate_settings (id, commission_rate, min_deposit, min_withdrawal)
       VALUES (1, ?, ?, ?)
       ON DUPLICATE KEY UPDATE commission_rate = ?, min_deposit = ?, min_withdrawal = ?`,
      [rate, minDep, minWith, rate, minDep, minWith]
    );

    return res.json({ success: true, message: 'Settings saved.' });
  } catch (err) {
    console.error('[affiliate-admin/settings PATCH]', err.message);
    return next(err);
  }
});

/* ── GET /withdrawals ───────────────────────────────────────────────── */
router.get('/withdrawals', async (req, res, next) => {
  try {
    const status = ['pending', 'approved', 'rejected', 'all'].includes(req.query.status)
      ? req.query.status : 'all';

    const where  = status !== 'all' ? 'WHERE aw.status = ?' : '';
    const params = status !== 'all' ? [status] : [];

    const rows = await query(
      `SELECT aw.id, aw.amount, aw.status, aw.note, aw.created_at, aw.processed_at,
              u.full_name, u.email
       FROM affiliate_withdrawals aw
       JOIN users u ON u.id = aw.affiliate_id
       ${where}
       ORDER BY aw.created_at DESC
       LIMIT 500`,
      params
    );

    return res.json({ success: true, withdrawals: rows.rows });
  } catch (err) {
    console.error('[affiliate-admin/withdrawals]', err.message);
    return next(err);
  }
});

/* ── PATCH /withdrawals/:id ─────────────────────────────────────────── */
router.patch('/withdrawals/:id', async (req, res, next) => {
  try {
    const id     = parseInt(req.params.id, 10);
    const action = String(req.body?.action || '').trim();  // 'approve' | 'reject'
    const note   = String(req.body?.note   || '').trim().slice(0, 255) || null;

    if (!id || !['approve', 'reject'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Provide id and action (approve|reject).' });
    }

    const wdRow = await query(
      'SELECT * FROM affiliate_withdrawals WHERE id = ?', [id]
    );
    if (!wdRow.rowCount) return res.status(404).json({ success: false, message: 'Withdrawal not found.' });
    const wd = wdRow.rows[0];
    if (wd.status !== 'pending') {
      return res.status(409).json({ success: false, message: `Withdrawal already ${wd.status}.` });
    }

    const newStatus = action === 'approve' ? 'approved' : 'rejected';

    await query(
      `UPDATE affiliate_withdrawals
         SET status = ?, note = ?, processed_at = NOW()
       WHERE id = ?`,
      [newStatus, note, id]
    );

    if (action === 'approve') {
      /* Mark pending commissions as withdrawn */
      await query(
        `UPDATE affiliate_commissions
           SET status = 'withdrawn'
         WHERE affiliate_id = ? AND status = 'pending_withdrawal'`,
        [wd.affiliate_id]
      );

      /* Notify user */
      await query(
        'INSERT INTO notifications (user_id, message) VALUES (?, ?)',
        [wd.affiliate_id, `Your commission withdrawal of ₦${Number(wd.amount).toFixed(2)} has been approved and processed.`]
      );
    } else {
      /* Revert commissions back to available */
      await query(
        `UPDATE affiliate_commissions
           SET status = 'available'
         WHERE affiliate_id = ? AND status = 'pending_withdrawal'`,
        [wd.affiliate_id]
      );

      await query(
        'INSERT INTO notifications (user_id, message) VALUES (?, ?)',
        [wd.affiliate_id, `Your commission withdrawal request of ₦${Number(wd.amount).toFixed(2)} was declined.${note ? ' Reason: ' + note : ' Please contact support.'}`]
      );
    }

    return res.json({ success: true, message: `Withdrawal ${newStatus}.` });
  } catch (err) {
    console.error('[affiliate-admin/withdrawals PATCH]', err.message);
    return next(err);
  }
});

export default router;
