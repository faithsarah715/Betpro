/**
 * Affiliate / Referral Routes  (user-facing, JWT-protected)
 *
 * GET  /api/affiliate/me          — own affiliate stats + referral code/link
 * GET  /api/affiliate/referrals   — list of referred users with commission info
 * GET  /api/affiliate/commissions — commission transaction history
 * POST /api/affiliate/withdraw    — request commission withdrawal
 */

import express         from 'express';
import { requireAuth } from '../middleware/auth.js';
import { query }       from '../db.js';

const router = express.Router();
router.use(requireAuth);   // every route below requires a valid JWT

/* ── GET /api/affiliate/me ────────────────────────────────────────────
   Returns the user's referral code, referral link, and summary stats.
──────────────────────────────────────────────────────────────────────── */
router.get('/me', async (req, res, next) => {
  try {
    const userId = req.user.id;

    /* Ensure user has a referral code (backfill for pre-feature accounts) */
    let codeRow = await query(
      'SELECT referral_code FROM users WHERE id = ?',
      [userId]
    );
    let code = codeRow.rows[0]?.referral_code;

    if (!code) {
      const nameRow = await query('SELECT full_name FROM users WHERE id = ?', [userId]);
      code = await generateUniqueCode(nameRow.rows[0]?.full_name || 'USER');
      await query('UPDATE users SET referral_code = ? WHERE id = ?', [code, userId]);
    }

    /* Aggregate stats */
    const statsRow = await query(
      `SELECT
         COUNT(r.id)                                          AS total_referrals,
         SUM(r.status = 'active')                            AS active_referrals,
         COALESCE(SUM(c.commission_amount), 0)               AS total_earned,
         COALESCE(SUM(CASE WHEN c.status = 'available'  THEN c.commission_amount ELSE 0 END), 0) AS available,
         COALESCE(SUM(CASE WHEN c.status = 'withdrawn'  THEN c.commission_amount ELSE 0 END), 0) AS withdrawn
       FROM users u
       LEFT JOIN referrals r            ON r.referrer_id = u.id
       LEFT JOIN affiliate_commissions c ON c.affiliate_id = u.id
       WHERE u.id = ?`,
      [userId]
    );

    const stats = statsRow.rows[0] || {};

    /* Base URL for the referral link — try to infer from origin or use placeholder */
    const baseUrl = process.env.FRONTEND_URL || 'https://betpro.com';

    return res.json({
      success: true,
      affiliate: {
        referral_code:  code,
        referral_link:  `${baseUrl}/register.html?ref=${code}`,
        total_referrals: Number(stats.total_referrals  || 0),
        active_referrals: Number(stats.active_referrals || 0),
        total_earned:    Number(stats.total_earned      || 0),
        available:       Number(stats.available         || 0),
        withdrawn:       Number(stats.withdrawn         || 0),
      },
    });
  } catch (err) {
    console.error('[GET /affiliate/me]', err.message);
    return next(err);
  }
});

/* ── GET /api/affiliate/referrals ─────────────────────────────────────
   Returns a paginated list of referred users.
──────────────────────────────────────────────────────────────────────── */
router.get('/referrals', async (req, res, next) => {
  try {
    const userId = req.user.id;
    const page   = Math.max(1, parseInt(req.query.page  || 1,  10));
    const limit  = Math.min(50, parseInt(req.query.limit || 20, 10));
    const offset = (page - 1) * limit;

    const rows = await query(
      `SELECT
         u.full_name,
         u.email,
         r.registered_at,
         r.first_deposit,
         r.first_deposit_at,
         r.status,
         COALESCE(c.commission_amount, 0) AS commission_earned
       FROM referrals r
       JOIN users u ON u.id = r.referred_id
       LEFT JOIN affiliate_commissions c ON c.referred_id = r.referred_id AND c.affiliate_id = r.referrer_id
       WHERE r.referrer_id = ?
       ORDER BY r.registered_at DESC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );

    const countRow = await query(
      'SELECT COUNT(*) AS total FROM referrals WHERE referrer_id = ?',
      [userId]
    );

    return res.json({
      success: true,
      referrals: rows.rows.map(r => ({
        full_name:        r.full_name,
        email:            maskEmail(r.email),
        registered_at:    r.registered_at,
        first_deposit:    r.first_deposit ? Number(r.first_deposit) : null,
        first_deposit_at: r.first_deposit_at || null,
        status:           r.status,
        commission_earned: Number(r.commission_earned || 0),
      })),
      total:  Number(countRow.rows[0]?.total || 0),
      page,
      limit,
    });
  } catch (err) {
    console.error('[GET /affiliate/referrals]', err.message);
    return next(err);
  }
});

/* ── GET /api/affiliate/commissions ───────────────────────────────────
   Returns the user's commission transaction log.
──────────────────────────────────────────────────────────────────────── */
router.get('/commissions', async (req, res, next) => {
  try {
    const userId = req.user.id;

    const rows = await query(
      `SELECT
         c.id,
         c.deposit_amount,
         c.commission_rate,
         c.commission_amount,
         c.status,
         c.created_at,
         u.full_name AS referred_name
       FROM affiliate_commissions c
       JOIN users u ON u.id = c.referred_id
       WHERE c.affiliate_id = ?
       ORDER BY c.created_at DESC
       LIMIT 200`,
      [userId]
    );

    return res.json({
      success: true,
      commissions: rows.rows.map(c => ({
        id:                c.id,
        referred_name:     c.referred_name,
        deposit_amount:    Number(c.deposit_amount),
        commission_rate:   Number(c.commission_rate),
        commission_amount: Number(c.commission_amount),
        status:            c.status,
        created_at:        c.created_at,
      })),
    });
  } catch (err) {
    console.error('[GET /affiliate/commissions]', err.message);
    return next(err);
  }
});

/* ── GET /api/affiliate/withdrawals ──────────────────────────────────
   Returns the user's withdrawal request history.
──────────────────────────────────────────────────────────────────────── */
router.get('/withdrawals', async (req, res, next) => {
  try {
    const userId = req.user.id;
    const rows = await query(
      `SELECT id, amount, status, note, created_at, processed_at
       FROM affiliate_withdrawals
       WHERE affiliate_id = ?
       ORDER BY created_at DESC
       LIMIT 100`,
      [userId]
    );
    return res.json({ success: true, withdrawals: rows.rows });
  } catch (err) {
    console.error('[GET /affiliate/withdrawals]', err.message);
    return next(err);
  }
});

/* ── POST /api/affiliate/withdraw ─────────────────────────────────────
   Request a commission payout.
   Body: { amount: number }
──────────────────────────────────────────────────────────────────────── */
router.post('/withdraw', async (req, res, next) => {
  try {
    const userId = req.user.id;
    const amount = parseFloat(req.body?.amount || 0);

    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid withdrawal amount.' });
    }

    /* Load settings */
    const settingsRow = await query(
      'SELECT min_withdrawal FROM affiliate_settings WHERE id = 1'
    );
    const minWithdrawal = Number(settingsRow.rows[0]?.min_withdrawal || 1000);

    if (amount < minWithdrawal) {
      return res.status(400).json({
        success: false,
        message: `Minimum withdrawal is ₦${minWithdrawal.toLocaleString()}.`,
      });
    }

    /* Check available balance */
    const balRow = await query(
      `SELECT COALESCE(SUM(commission_amount), 0) AS available
       FROM affiliate_commissions
       WHERE affiliate_id = ? AND status = 'available'`,
      [userId]
    );
    const available = Number(balRow.rows[0]?.available || 0);

    if (amount > available) {
      return res.status(400).json({
        success: false,
        message: `Insufficient commission balance. Available: ₦${available.toFixed(2)}.`,
      });
    }

    /* Check for a pending withdrawal request already open */
    const pending = await query(
      "SELECT id FROM affiliate_withdrawals WHERE affiliate_id = ? AND status = 'pending' LIMIT 1",
      [userId]
    );
    if (pending.rowCount > 0) {
      return res.status(409).json({
        success: false,
        message: 'You already have a pending withdrawal request. Wait for it to be processed.',
      });
    }

    /* Mark commissions as locked (pending withdrawal — prevent double-spend) */
    await query(
      `UPDATE affiliate_commissions
         SET status = 'pending_withdrawal'
       WHERE affiliate_id = ? AND status = 'available'
       LIMIT ${Math.ceil(amount)}`,   /* rough upper bound — admin decides exact deduction */
      [userId]
    );

    /* Create withdrawal record */
    await query(
      'INSERT INTO affiliate_withdrawals (affiliate_id, amount, status) VALUES (?, ?, ?)',
      [userId, amount, 'pending']
    );

    /* Notification */
    await query(
      'INSERT INTO notifications (user_id, message) VALUES (?, ?)',
      [userId, `Your commission withdrawal request of ₦${amount.toFixed(2)} has been submitted and is pending review.`]
    );

    return res.json({
      success: true,
      message: 'Withdrawal request submitted. Admin will process it shortly.',
    });
  } catch (err) {
    console.error('[POST /affiliate/withdraw]', err.message);
    return next(err);
  }
});

/* ── Helpers ──────────────────────────────────────────────────────── */

function maskEmail(email) {
  if (!email) return '';
  const [local, domain] = email.split('@');
  if (!domain) return email;
  const visible = local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(1, local.length - 2))}@${domain}`;
}

async function generateUniqueCode(fullName) {
  const alpha = String(fullName).replace(/[^A-Za-z]/g, '').toUpperCase();
  const prefix = alpha.slice(0, 3).padEnd(3, 'X');
  const CHARS  = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  for (let attempt = 0; attempt < 10; attempt++) {
    let suffix = '';
    for (let i = 0; i < 5; i++) suffix += CHARS[Math.floor(Math.random() * CHARS.length)];
    const code = prefix + suffix;

    const exists = await query('SELECT id FROM users WHERE referral_code = ? LIMIT 1', [code]);
    if (!exists.rowCount) return code;
  }

  /* Last resort: use a timestamp-based code */
  return ('AFF' + Date.now().toString(36).toUpperCase()).slice(0, 8);
}

export default router;
