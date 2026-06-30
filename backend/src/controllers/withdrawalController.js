import {
  createWithdrawal,
  getWithdrawalsByUserId,
  getAllWithdrawals,
  findWithdrawalById,
  setWithdrawalStatus,
  getPendingWithdrawalTotal,
} from '../models/withdrawalModel.js';
import { query } from '../db.js';
import { sendWithdrawalSubmittedEmail, sendWithdrawalApprovedEmail, sendWithdrawalRejectedEmail } from '../utils/email.js';

const MIN_WITHDRAWAL = 100;
const MAX_WITHDRAWAL = 500000;

const genRef = () =>
  'WDR-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();

const naira = (v) =>
  '₦' + Number(v).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const notify = async (user_id, message) => {
  try {
    await query('INSERT INTO notifications (user_id, message) VALUES (?, ?)', [user_id, message]);
  } catch (e) {
    console.error('[notify:withdrawal]', e.message);
  }
};

const recordTx = async (user_id, amount, ref) => {
  try {
    await query(
      "INSERT INTO transactions (user_id, type, amount, status, ref) VALUES (?, 'Withdrawal', ?, 'Completed', ?)",
      [user_id, amount, ref]
    );
  } catch (e) {
    console.error('[recordTx:withdrawal]', e.message);
  }
};

/* ── Verify bank account via Paystack ─────────────────────────────── */
export async function verifyBankAccount(req, res) {
  try {
    const { account_number, bank_code } = req.query;
    if (!account_number || !/^\d{10}$/.test(String(account_number).trim()))
      return res.status(400).json({ success: false, message: 'Account number must be 10 digits.' });
    if (!bank_code || !String(bank_code).trim())
      return res.status(400).json({ success: false, message: 'bank_code is required.' });

    const url = `https://api.paystack.co/bank/resolve?account_number=${encodeURIComponent(account_number)}&bank_code=${encodeURIComponent(bank_code)}`;
    const ps  = await fetch(url, {
      headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
    });
    const data = await ps.json();

    if (!data.status || !data.data?.account_name)
      return res.status(422).json({ success: false, message: data.message || 'Could not resolve account. Check the details and try again.' });

    return res.json({ success: true, account_name: data.data.account_name });
  } catch (err) {
    console.error('[verifyBankAccount]', err.message);
    return res.status(500).json({ success: false, message: 'Server error verifying account.' });
  }
}

/* ── Submit withdrawal ────────────────────────────────────────────── */
export async function submitWithdrawal(req, res) {
  try {
    const { user_id, amount, bank_name, bank_code, account_number, account_name } = req.body || {};

    const uid = Number(user_id);
    if (!uid || uid <= 0)
      return res.status(401).json({ success: false, message: 'User not logged in.' });

    const parsed = parseFloat(amount);
    if (!parsed || parsed < MIN_WITHDRAWAL)
      return res.status(400).json({ success: false, message: `Minimum withdrawal is ${naira(MIN_WITHDRAWAL)}.` });
    if (parsed > MAX_WITHDRAWAL)
      return res.status(400).json({ success: false, message: `Maximum withdrawal is ${naira(MAX_WITHDRAWAL)} per request.` });

    if (!bank_name || !String(bank_name).trim())
      return res.status(400).json({ success: false, message: 'Bank name is required.' });
    if (!account_number || !/^\d{10}$/.test(String(account_number).trim()))
      return res.status(400).json({ success: false, message: 'Account number must be exactly 10 digits.' });
    if (!account_name || !String(account_name).trim())
      return res.status(400).json({ success: false, message: 'Account name is required.' });

    /* KYC check */
    const kycRow = await query("SELECT status FROM kyc_submissions WHERE user_id = ? LIMIT 1", [uid]);
    if (kycRow.rows[0]?.status !== 'verified') {
      return res.status(403).json({
        success: false,
        message: 'Identity verification (KYC) required before withdrawals. Please complete KYC on your profile.',
        kyc_required: true,
      });
    }

    /* Balance check */
    const userResult = await query('SELECT balance, email, full_name FROM users WHERE id = ?', [uid]);
    if (!userResult.rows[0])
      return res.status(404).json({ success: false, message: 'User not found.' });

    const { balance: rawBal, email, full_name } = userResult.rows[0];
    const balance      = Number(rawBal);
    const pendingTotal = await getPendingWithdrawalTotal(uid);
    const available    = balance - pendingTotal;

    if (parsed > available) {
      return res.status(400).json({
        success: false,
        message: `Insufficient balance. Available: ${naira(available)}.`,
      });
    }

    const reference = genRef();
    await createWithdrawal({
      user_id:        uid,
      amount:         parsed,
      bank_name:      String(bank_name).trim(),
      account_number: String(account_number).trim(),
      account_name:   String(account_name).trim(),
      reference,
    });

    /* In-app notification */
    await notify(uid, `Your withdrawal request of ${naira(parsed)} to ${String(bank_name).trim()} is pending review. Ref: ${reference}.`);

    /* Email — non-fatal */
    sendWithdrawalSubmittedEmail({
      to:             email,
      full_name:      full_name || 'Customer',
      amount:         parsed,
      reference,
      bank_name:      String(bank_name).trim(),
      account_number: String(account_number).trim(),
    }).catch(e => console.error('[email withdrawal submit]', e.message));

    return res.status(201).json({
      success:   true,
      message:   'Withdrawal request submitted. Awaiting admin approval.',
      reference,
    });
  } catch (err) {
    console.error('[submitWithdrawal]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

export async function getUserWithdrawals(req, res) {
  try {
    const user_id = Number(req.params.userId);
    if (!Number.isInteger(user_id) || user_id <= 0)
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    const withdrawals = await getWithdrawalsByUserId(user_id);
    return res.json({ success: true, withdrawals });
  } catch (err) {
    console.error('[getUserWithdrawals]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

export async function adminGetWithdrawals(req, res) {
  try {
    const s = req.query.status || 'all';
    const VALID = ['pending', 'approved', 'rejected', 'all'];
    const filter = VALID.includes(s) ? (s === 'all' ? null : s) : null;
    const withdrawals = await getAllWithdrawals(filter);
    return res.json({ success: true, withdrawals });
  } catch (err) {
    console.error('[adminGetWithdrawals]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

export async function adminApproveWithdrawal(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0)
      return res.status(400).json({ success: false, message: 'Invalid withdrawal ID.' });

    const withdrawal = await findWithdrawalById(id);
    if (!withdrawal) return res.status(404).json({ success: false, message: 'Withdrawal not found.' });
    if (withdrawal.status !== 'pending') return res.status(409).json({ success: false, message: `Withdrawal already ${withdrawal.status}.` });

    const balResult = await query('SELECT balance, email, full_name FROM users WHERE id = ?', [withdrawal.user_id]);
    const userRow   = balResult.rows[0];
    const current   = Number(userRow?.balance || 0);
    if (current < withdrawal.amount)
      return res.status(400).json({ success: false, message: `User balance (${naira(current)}) is less than withdrawal amount.` });

    await query('UPDATE users SET balance = balance - ? WHERE id = ?', [withdrawal.amount, withdrawal.user_id]);
    await setWithdrawalStatus(id, 'approved');

    const ref = withdrawal.reference || `WDR-${id}`;
    await recordTx(withdrawal.user_id, withdrawal.amount, ref);
    await notify(withdrawal.user_id, `Your withdrawal of ${naira(withdrawal.amount)} to ${withdrawal.bank_name} (Ref: ${ref}) has been approved and is being processed.`);

    if (userRow) {
      sendWithdrawalApprovedEmail({
        to:             userRow.email,
        full_name:      userRow.full_name || 'Customer',
        amount:         withdrawal.amount,
        reference:      ref,
        bank_name:      withdrawal.bank_name,
        account_number: withdrawal.account_number,
        account_name:   withdrawal.account_name,
      }).catch(e => console.error('[email withdrawal approve]', e.message));
    }

    return res.json({ success: true, message: 'Withdrawal approved. Balance deducted.' });
  } catch (err) {
    console.error('[adminApproveWithdrawal]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

export async function adminRejectWithdrawal(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0)
      return res.status(400).json({ success: false, message: 'Invalid withdrawal ID.' });

    const withdrawal = await findWithdrawalById(id);
    if (!withdrawal) return res.status(404).json({ success: false, message: 'Withdrawal not found.' });
    if (withdrawal.status !== 'pending') return res.status(409).json({ success: false, message: `Withdrawal already ${withdrawal.status}.` });

    const admin_note = String(req.body?.reason || '').trim() || null;
    await setWithdrawalStatus(id, 'rejected', admin_note);

    const ref    = withdrawal.reference || `WDR-${id}`;
    const reason = admin_note ? ` Reason: ${admin_note}.` : ' Please contact support for details.';
    await notify(withdrawal.user_id, `Your withdrawal request of ${naira(withdrawal.amount)} (Ref: ${ref}) was declined.${reason} No funds have been deducted.`);

    const userRow2 = await query('SELECT email, full_name FROM users WHERE id = ?', [withdrawal.user_id]);
    if (userRow2.rows[0]) {
      sendWithdrawalRejectedEmail({
        to:        userRow2.rows[0].email,
        full_name: userRow2.rows[0].full_name || 'Customer',
        amount:    withdrawal.amount,
        reference: ref,
        reason:    admin_note,
      }).catch(e => console.error('[email withdrawal reject]', e.message));
    }

    return res.json({ success: true, message: 'Withdrawal rejected.' });
  } catch (err) {
    console.error('[adminRejectWithdrawal]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}
