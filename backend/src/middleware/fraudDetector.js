import { query } from '../db.js';

/* ── Internal: deduplicated alert insert ──────────────────────── */
async function createAlert({ alertType, severity, userId, ip, details }) {
  try {
    /* Skip if an identical open alert exists in the last 24 h */
    const { rows } = await query(
      `SELECT id FROM fraud_alerts
       WHERE alert_type = ? AND (user_id <=> ?) AND (ip_address <=> ?)
         AND status = 'open' AND created_at > NOW() - INTERVAL 24 HOUR
       LIMIT 1`,
      [alertType, userId ?? null, ip ?? null]
    );
    if (rows.length) return;

    await query(
      `INSERT INTO fraud_alerts
         (alert_type, severity, user_id, ip_address, details, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'open', NOW())`,
      [alertType, severity, userId ?? null, ip ?? null, JSON.stringify(details)]
    );
  } catch (_e) { /* silent */ }
}

/* ── Public detection helpers ─────────────────────────────────── */

/** Called after a failed login attempt. Returns true if IP should be rate-blocked. */
export async function checkBruteForce(ip, userId = null) {
  try {
    const { rows } = await query(
      `SELECT COUNT(*) AS cnt FROM audit_logs
       WHERE action = 'LOGIN_FAIL' AND ip_address = ?
         AND created_at > NOW() - INTERVAL 15 MINUTE`,
      [ip]
    );
    const cnt = Number(rows[0]?.cnt ?? 0);
    if (cnt >= 5) {
      await createAlert({
        alertType: 'BRUTE_FORCE_LOGIN',
        severity:  cnt >= 10 ? 'critical' : 'high',
        userId,
        ip,
        details: { attempts: cnt, window_mins: 15 },
      });
      return true;
    }
    return false;
  } catch { return false; }
}

/** Called after successful login — checks if multiple accounts share this IP. */
export async function checkMultiAccount(ip, userId) {
  try {
    const { rows } = await query(
      `SELECT COUNT(DISTINCT user_id) AS cnt FROM audit_logs
       WHERE action = 'LOGIN_SUCCESS' AND ip_address = ?
         AND user_id != ? AND created_at > NOW() - INTERVAL 30 DAY`,
      [ip, userId]
    );
    const cnt = Number(rows[0]?.cnt ?? 0);
    if (cnt >= 3) {
      await createAlert({
        alertType: 'MULTI_ACCOUNT_IP',
        severity:  'medium',
        userId,
        ip,
        details: { other_accounts: cnt, window_days: 30 },
      });
    }
  } catch { /* silent */ }
}

/** Called at bet placement — detects oversized or rapid betting. */
export async function checkBettingPattern(userId, stake, balance) {
  try {
    if (balance > 0 && stake / balance > 0.8) {
      await createAlert({
        alertType: 'UNUSUAL_BET_SIZE',
        severity:  'low',
        userId,
        ip: null,
        details: { stake, balance, pct: ((stake / balance) * 100).toFixed(1) },
      });
    }

    const { rows } = await query(
      `SELECT COUNT(*) AS cnt FROM bets
       WHERE user_id = ? AND created_at > NOW() - INTERVAL 10 MINUTE`,
      [userId]
    );
    if (Number(rows[0]?.cnt ?? 0) > 20) {
      await createAlert({
        alertType: 'RAPID_BETTING',
        severity:  'medium',
        userId,
        ip: null,
        details: { bets_in_10min: rows[0].cnt },
      });
    }
  } catch { /* silent */ }
}

/** Called when a withdrawal is submitted. */
export async function checkLargeWithdrawal(userId, amount) {
  try {
    const THRESHOLD = 100_000; // ₦100K
    if (amount < THRESHOLD) return;

    const { rows } = await query(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM deposits
       WHERE user_id = ? AND status = 'approved'`,
      [userId]
    );
    const totalDeposits = Number(rows[0]?.total ?? 0);
    await createAlert({
      alertType: 'LARGE_WITHDRAWAL',
      severity:  amount >= 500_000 ? 'critical' : 'high',
      userId,
      ip: null,
      details: { amount, total_approved_deposits: totalDeposits },
    });
  } catch { /* silent */ }
}

/** Called on payment failure. */
export async function checkPaymentFailures(userId) {
  try {
    const { rows } = await query(
      `SELECT COUNT(*) AS cnt FROM payments
       WHERE user_id = ? AND status = 'failed'
         AND created_at > NOW() - INTERVAL 24 HOUR`,
      [userId]
    );
    if (Number(rows[0]?.cnt ?? 0) >= 3) {
      await createAlert({
        alertType: 'PAYMENT_FAILURES',
        severity:  'medium',
        userId,
        ip: null,
        details: { failures_24h: rows[0].cnt },
      });
    }
  } catch { /* silent */ }
}

/**
 * Run all fraud checks on a schedule (called from server.js setInterval).
 * Runs bulk DB queries instead of per-request to avoid overhead.
 */
export async function runScheduledFraudScan() {
  try {
    /* Multi-account from same IP in last 7 days */
    const { rows: multiIPs } = await query(
      `SELECT ip_address, COUNT(DISTINCT user_id) AS cnt,
              GROUP_CONCAT(DISTINCT user_id ORDER BY user_id) AS user_ids
       FROM audit_logs
       WHERE action = 'LOGIN_SUCCESS'
         AND created_at > NOW() - INTERVAL 7 DAY
         AND ip_address IS NOT NULL
       GROUP BY ip_address
       HAVING cnt > 3
       LIMIT 100`
    );
    for (const row of multiIPs) {
      await createAlert({
        alertType: 'MULTI_ACCOUNT_IP',
        severity:  row.cnt > 6 ? 'high' : 'medium',
        userId:    null,
        ip:        row.ip_address,
        details:   { accounts: row.cnt, user_ids: row.user_ids, window_days: 7 },
      });
    }
  } catch (_e) { /* silent */ }
}
