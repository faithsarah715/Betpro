/**
 * Affiliate Commission Service
 *
 * Called from depositController.adminApproveDeposit() after a deposit is
 * approved. Awards a one-time commission to the referrer when the referred
 * user makes their qualifying first deposit.
 *
 * Non-fatal: any error here is caught and logged so the deposit approval
 * itself is never blocked.
 */

import { query } from '../../db.js';

const naira = v =>
  '₦' + Number(v).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * @param {number} userId       - The user who just had a deposit approved
 * @param {number} depositAmount - The deposit amount (already validated)
 */
export async function maybeAwardCommission(userId, depositAmount) {
  try {
    /* ── 1. Is this user referred by someone? ───────────────── */
    const refRow = await query(
      'SELECT referred_by FROM users WHERE id = ?',
      [userId]
    );
    const referrerId = refRow.rows[0]?.referred_by;
    if (!referrerId) return;

    /* ── 2. Is the referrer still an active affiliate? ──────── */
    const affRow = await query(
      'SELECT affiliate_suspended FROM users WHERE id = ?',
      [referrerId]
    );
    if (affRow.rows[0]?.affiliate_suspended) return;

    /* ── 3. Has this user already generated a commission? ───── */
    const already = await query(
      'SELECT id FROM affiliate_commissions WHERE referred_id = ? LIMIT 1',
      [userId]
    );
    if (already.rowCount > 0) return; // commission already awarded

    /* ── 4. Load admin-configured settings ──────────────────── */
    const settingsRow = await query(
      'SELECT commission_rate, min_deposit FROM affiliate_settings WHERE id = 1'
    );
    const rate       = Number(settingsRow.rows[0]?.commission_rate ?? 5.00);
    const minDeposit = Number(settingsRow.rows[0]?.min_deposit     ?? 500.00);

    if (depositAmount < minDeposit) {
      console.log(`[affiliate] Deposit ₦${depositAmount} below minimum ₦${minDeposit} — no commission`);
      return;
    }

    /* ── 5. Calculate and record commission ─────────────────── */
    const commissionAmount = Math.round(depositAmount * rate / 100 * 100) / 100;

    await query(
      `INSERT INTO affiliate_commissions
         (affiliate_id, referred_id, deposit_amount, commission_rate, commission_amount, status)
       VALUES (?, ?, ?, ?, ?, 'available')`,
      [referrerId, userId, depositAmount, rate, commissionAmount]
    );

    /* ── 6. Mark referral as active + record first deposit ──── */
    await query(
      `UPDATE referrals
         SET status = 'active', first_deposit = ?, first_deposit_at = NOW()
       WHERE referred_id = ?`,
      [depositAmount, userId]
    );

    /* ── 7. Notify the referrer ─────────────────────────────── */
    await query(
      'INSERT INTO notifications (user_id, message) VALUES (?, ?)',
      [
        referrerId,
        `You earned ${naira(commissionAmount)} affiliate commission from a referral's first deposit!`,
      ]
    );

    console.log(
      `[affiliate] Commission ${naira(commissionAmount)} awarded to user ${referrerId} ` +
      `(referred user ${userId}, deposit ${naira(depositAmount)}, rate ${rate}%)`
    );
  } catch (err) {
    console.error('[affiliate/commissionService]', err.message);
  }
}
