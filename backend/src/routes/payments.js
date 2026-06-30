import express from 'express';
import { query, withTransaction } from '../db.js';
import { requireAuth, requireEmailVerified } from '../middleware/auth.js';

const router = express.Router();

/* ── helpers ────────────────────────────────────────────────────────── */
const makeRef = () =>
  `BETPRO-${Date.now()}-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;

const PAYSTACK_URL    = 'https://api.paystack.co';
const FLUTTERWAVE_URL = 'https://api.flutterwave.com/v3';

async function paystackPost(path, body) {
  const res = await fetch(`${PAYSTACK_URL}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  return res.json();
}

async function paystackGet(path) {
  const res = await fetch(`${PAYSTACK_URL}${path}`, {
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
  });
  return res.json();
}

async function flutterwaveGet(path) {
  const res = await fetch(`${FLUTTERWAVE_URL}${path}`, {
    headers: { Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}` },
  });
  return res.json();
}

/* ══════════════════════════════════════════════════════════════════════
 *  POST /api/payments/initialize
 *  Body: { user_id, amount, gateway: 'paystack' | 'flutterwave' }
 *
 *  Returns for Paystack    : { authorization_url, reference }
 *  Returns for Flutterwave : { public_key, tx_ref, amount, email, name }
 * ════════════════════════════════════════════════════════════════════*/
router.post('/initialize', requireAuth, requireEmailVerified, async (req, res) => {
  try {
    const { user_id, amount, gateway } = req.body;

    if (!['paystack', 'flutterwave'].includes(gateway))
      return res.status(400).json({ success: false, message: 'gateway must be paystack or flutterwave.' });

    const amt = Number(amount);
    if (!amt || amt < 100)
      return res.status(400).json({ success: false, message: 'Minimum deposit is ₦100.' });

    if (!user_id)
      return res.status(400).json({ success: false, message: 'user_id is required.' });

    const userRes = await query('SELECT id, email, full_name FROM users WHERE id = ?', [user_id]);
    const user    = userRes.rows[0];
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const reference = makeRef();

    /* Save pending payment record */
    await query(
      `INSERT INTO payments (user_id, gateway, reference, tx_ref, amount, currency, status)
       VALUES (?, ?, ?, ?, ?, 'NGN', 'pending')`,
      [user.id, gateway, reference, reference, amt]
    );

    /* ── Paystack: return authorization URL for redirect ─── */
    if (gateway === 'paystack') {
      const callbackUrl = `${process.env.FRONTEND_BASE_URL || 'http://127.0.0.1:5500'}/payment-callback.html`;

      const data = await paystackPost('/transaction/initialize', {
        email:        user.email,
        amount:       Math.round(amt * 100), /* kobo */
        reference,
        callback_url: callbackUrl,
        currency:     'NGN',
        metadata: {
          user_id:       String(user.id),
          custom_fields: [{ display_name: 'User ID', variable_name: 'user_id', value: String(user.id) }],
        },
      });

      if (!data.status) {
        await query("UPDATE payments SET status='failed' WHERE reference=?", [reference]);
        return res.status(502).json({ success: false, message: data.message || 'Paystack initialization failed.' });
      }

      return res.json({
        success:           true,
        gateway:           'paystack',
        reference,
        authorization_url: data.data.authorization_url,
      });
    }

    /* ── Flutterwave: return config for inline popup SDK ─── */
    if (gateway === 'flutterwave') {
      return res.json({
        success:    true,
        gateway:    'flutterwave',
        reference,
        tx_ref:     reference,
        public_key: process.env.FLUTTERWAVE_PUBLIC_KEY,
        amount:     amt,
        email:      user.email,
        name:       user.full_name || user.email,
      });
    }
  } catch (err) {
    console.error('[payments/initialize]', err.message);
    return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});

/* ══════════════════════════════════════════════════════════════════════
 *  GET /api/payments/verify/:reference
 *  ?transaction_id=<fw_transaction_id>   (Flutterwave only)
 *
 *  Flow:
 *   1. Look up payment record by reference
 *   2. Idempotency guard — if already success, return cached result
 *   3. Call gateway API to verify
 *   4. On success (atomic transaction):
 *      a. Credit user wallet (SELECT FOR UPDATE prevents race conditions)
 *      b. Mark payment as success
 *      c. INSERT transaction record
 *      d. INSERT into deposits table (requirement: every deposit saved there)
 *      e. INSERT notification
 *   5. Return result
 * ════════════════════════════════════════════════════════════════════*/
router.get('/verify/:reference', async (req, res) => {
  try {
    const { reference }    = req.params;
    const { transaction_id } = req.query;

    /* Fetch payment record */
    const pmtRes  = await query('SELECT * FROM payments WHERE reference = ?', [reference]);
    const payment = pmtRes.rows[0];
    if (!payment)
      return res.status(404).json({ success: false, message: 'Payment record not found.' });

    /* ── Idempotency: already processed ────────────────────── */
    if (payment.status === 'success') {
      return res.json({
        success: true,
        status:  'success',
        amount:  Number(payment.amount),
        message: 'Payment already processed. Your wallet was credited.',
      });
    }

    /* ── Prevent re-verifying a definitively failed payment ── */
    if (payment.status === 'failed' || payment.status === 'cancelled') {
      return res.json({
        success: false,
        status:  payment.status,
        message: `Payment was ${payment.status}. Please initiate a new deposit.`,
      });
    }

    let verified    = false;
    let gatewayStatus = 'unknown';
    let gwTxId      = null;

    /* ── Verify with Paystack ───────────────────────────────── */
    if (payment.gateway === 'paystack') {
      const data    = await paystackGet(`/transaction/verify/${encodeURIComponent(reference)}`);
      gatewayStatus = data.data?.status  || 'unknown';
      gwTxId        = data.data?.id      ? String(data.data.id) : null;
      verified      = data.status === true && gatewayStatus === 'success';
    }

    /* ── Verify with Flutterwave ────────────────────────────── */
    if (payment.gateway === 'flutterwave') {
      if (!transaction_id)
        return res.status(400).json({ success: false, message: 'transaction_id query param required for Flutterwave.' });

      const data    = await flutterwaveGet(`/transactions/${encodeURIComponent(transaction_id)}/verify`);
      gatewayStatus = data.data?.status || 'unknown';
      gwTxId        = String(transaction_id);

      /* Amount and reference must match exactly */
      const amountMatch = Math.abs(Number(data.data?.amount) - Number(payment.amount)) < 1;
      const refMatch    = data.data?.tx_ref === reference;
      verified = data.status === 'success' && gatewayStatus === 'successful' && amountMatch && refMatch;
    }

    /* ── Payment not successful ─────────────────────────────── */
    if (!verified) {
      const finalStatus = ['abandoned', 'cancelled'].includes(gatewayStatus) ? 'cancelled' : 'failed';
      await query(
        'UPDATE payments SET status=?, gateway_status=?, transaction_id=? WHERE reference=?',
        [finalStatus, gatewayStatus, gwTxId, reference]
      );
      return res.json({
        success: false,
        status:  finalStatus,
        message: finalStatus === 'cancelled'
          ? 'Payment was cancelled. No funds were deducted.'
          : 'Payment verification failed. Contact support if money was deducted.',
      });
    }

    /* ── Payment verified — atomic wallet credit ────────────── */
    const gwLabel   = payment.gateway === 'paystack' ? 'Paystack' : 'Flutterwave';
    const amountNum = Number(payment.amount);

    await withTransaction(async (conn) => {
      /* Lock user row to prevent concurrent credit race conditions */
      const [userRows] = await conn.query(
        'SELECT id, balance FROM users WHERE id = ? FOR UPDATE',
        [payment.user_id]
      );
      const balBefore = Number(userRows[0].balance);
      const balAfter  = parseFloat((balBefore + amountNum).toFixed(2));

      /* 1. Credit wallet */
      await conn.query('UPDATE users SET balance = ? WHERE id = ?', [balAfter, payment.user_id]);

      /* 2. Mark payment success */
      await conn.query(
        'UPDATE payments SET status=?, gateway_status=?, transaction_id=?, processed_at=NOW() WHERE reference=?',
        ['success', gatewayStatus, gwTxId, reference]
      );

      /* 3. Transaction audit record */
      await conn.query(
        `INSERT INTO transactions (user_id, type, amount, status, ref)
         VALUES (?, 'deposit', ?, 'completed', ?)`,
        [payment.user_id, amountNum, `PAY-${reference}`]
      );

      /* 4. Save into deposits table ─────────────────────────────────
       * Requirement: every successful deposit (including gateway payments)
       * must appear in the deposits table alongside manual bank transfers.
       * Check for existing row first to avoid duplicates on any edge-case
       * re-entry (belt-and-suspenders; the idempotency guard above handles
       * the primary protection). ─────────────────────────────────────*/
      const [existingDep] = await conn.query(
        'SELECT id FROM deposits WHERE reference = ? LIMIT 1',
        [reference]
      );
      if (!existingDep.length) {
        await conn.query(
          `INSERT INTO deposits (user_id, amount, payment_method, status, reference)
           VALUES (?, ?, ?, 'approved', ?)`,
          [payment.user_id, amountNum, payment.gateway, reference]
        );
      }

      /* 5. Notification */
      try {
        await conn.query(
          `INSERT INTO notifications (user_id, type, message, amount)
           VALUES (?, 'deposit', ?, ?)`,
          [
            payment.user_id,
            `Your wallet has been credited ₦${amountNum.toFixed(2)} via ${gwLabel}. New balance: ₦${balAfter.toFixed(2)}.`,
            amountNum,
          ]
        );
      } catch (_) { /* non-fatal — notifications table may have different schema */ }
    });

    return res.json({
      success: true,
      status:  'success',
      amount:  amountNum,
      message: `Payment successful! ₦${amountNum.toLocaleString('en-NG', { minimumFractionDigits: 2 })} has been added to your wallet.`,
    });

  } catch (err) {
    console.error('[payments/verify]', err.message);
    return res.status(500).json({ success: false, message: 'Verification error. Please contact support with your reference number.' });
  }
});

/* ══════════════════════════════════════════════════════════════════════
 *  GET /api/payments/user/:userId
 *  Returns a user's gateway payment history (deposits page, wallet page)
 * ════════════════════════════════════════════════════════════════════*/
router.get('/user/:userId', async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    if (!userId || userId <= 0)
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });

    const result = await query(
      `SELECT id, gateway, reference, amount, currency, status,
              gateway_status, processed_at, created_at
       FROM payments
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 100`,
      [userId]
    );

    return res.json({
      success:  true,
      payments: result.rows.map(r => ({ ...r, amount: Number(r.amount) })),
    });
  } catch (err) {
    console.error('[payments/user]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

export default router;
