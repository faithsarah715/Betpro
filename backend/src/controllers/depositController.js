import {
  createDeposit,
  getDepositsByUserId,
  getAllDeposits,
  findDepositById,
  setDepositStatus,
} from '../models/depositModel.js';
import { query } from '../db.js';
import { checkExclusion, checkDepositLimits } from '../middleware/checkGamblingLimits.js';
import { maybeAwardCommission } from '../services/affiliate/commissionService.js';

/* ── Helpers ──────────────────────────────────────────────── */
const genRef = () =>
  'DEP-' +
  Date.now().toString(36).toUpperCase() +
  '-' +
  Math.random().toString(36).slice(2, 6).toUpperCase();

const naira = (v) =>
  '₦' + Number(v).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const notify = async (user_id, message) => {
  try {
    await query('INSERT INTO notifications (user_id, message) VALUES (?, ?)', [user_id, message]);
  } catch (e) {
    console.error('[notify:deposit]', e.message);
  }
};

const recordTx = async (user_id, amount, ref) => {
  try {
    await query(
      "INSERT INTO transactions (user_id, type, amount, status, ref) VALUES (?, 'Deposit', ?, 'Completed', ?)",
      [user_id, amount, ref]
    );
  } catch (e) {
    console.error('[recordTx:deposit]', e.message);
  }
};

/* ── Route handlers ───────────────────────────────────────── */
export async function submitDeposit(req, res) {
  try {
    const { user_id, amount, payment_method } = req.body || {};

    const uid = Number(user_id);
    if (!uid || uid <= 0) {
      return res.status(401).json({ success: false, message: 'User not logged in.' });
    }

    const parsed = parseFloat(amount);
    if (!parsed || parsed < 100) {
      return res.status(400).json({ success: false, message: 'Minimum deposit is ₦100.' });
    }

    // Responsible gambling checks
    const exclusionBlock = await checkExclusion(uid);
    if (exclusionBlock) return res.status(403).json({ success: false, ...exclusionBlock });

    const limitBlock = await checkDepositLimits(uid, parsed);
    if (limitBlock) return res.status(403).json({ success: false, ...limitBlock });

    const VALID_METHODS = ['bank_transfer', 'card', 'paystack', 'flutterwave', 'crypto'];
    const method = payment_method || 'bank_transfer';
    if (!VALID_METHODS.includes(method)) {
      return res.status(400).json({ success: false, message: 'Invalid payment method.' });
    }

    const reference = genRef();
    await createDeposit({ user_id: uid, amount: parsed, payment_method: method, reference });

    return res.status(201).json({
      success: true,
      message: 'Deposit request submitted. Awaiting admin approval.',
      reference,
    });
  } catch (err) {
    console.error('[submitDeposit]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

export async function getUserDeposits(req, res) {
  try {
    const user_id = Number(req.params.userId);
    if (!Number.isInteger(user_id) || user_id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    }
    const deposits = await getDepositsByUserId(user_id);
    return res.json({ success: true, deposits });
  } catch (err) {
    console.error('[getUserDeposits]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

export async function adminGetDeposits(req, res) {
  try {
    const s = req.query.status || 'all';
    const VALID = ['pending', 'approved', 'rejected', 'all'];
    const filter = VALID.includes(s) ? (s === 'all' ? null : s) : null;
    const deposits = await getAllDeposits(filter);
    return res.json({ success: true, deposits });
  } catch (err) {
    console.error('[adminGetDeposits]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

export async function adminApproveDeposit(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid deposit ID.' });
    }

    const deposit = await findDepositById(id);
    if (!deposit) {
      return res.status(404).json({ success: false, message: 'Deposit not found.' });
    }
    if (deposit.status !== 'pending') {
      return res.status(409).json({ success: false, message: `Deposit already ${deposit.status}.` });
    }

    /* Credit wallet */
    await query('UPDATE users SET balance = balance + ? WHERE id = ?', [deposit.amount, deposit.user_id]);
    await setDepositStatus(id, 'approved');

    /* Transaction record */
    const ref = deposit.reference || `DEP-${id}`;
    await recordTx(deposit.user_id, deposit.amount, ref);

    /* Notification */
    await notify(
      deposit.user_id,
      `Your deposit of ${naira(deposit.amount)} (Ref: ${ref}) has been approved. Your wallet has been credited.`
    );

    /* Affiliate commission — fire-and-forget, never blocks the response */
    maybeAwardCommission(deposit.user_id, Number(deposit.amount));

    return res.json({ success: true, message: 'Deposit approved. User balance credited.' });
  } catch (err) {
    console.error('[adminApproveDeposit]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

export async function adminRejectDeposit(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid deposit ID.' });
    }

    const deposit = await findDepositById(id);
    if (!deposit) {
      return res.status(404).json({ success: false, message: 'Deposit not found.' });
    }
    if (deposit.status !== 'pending') {
      return res.status(409).json({ success: false, message: `Deposit already ${deposit.status}.` });
    }

    const admin_note = String(req.body?.reason || '').trim() || null;
    await setDepositStatus(id, 'rejected', admin_note);

    /* Notification */
    const ref = deposit.reference || `DEP-${id}`;
    const reason = admin_note ? ` Reason: ${admin_note}.` : ' Please contact support for details.';
    await notify(
      deposit.user_id,
      `Your deposit request of ${naira(deposit.amount)} (Ref: ${ref}) was declined.${reason}`
    );

    return res.json({ success: true, message: 'Deposit rejected.' });
  } catch (err) {
    console.error('[adminRejectDeposit]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}
