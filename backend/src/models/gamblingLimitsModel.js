import { query } from '../db.js';

/* ─── helpers ────────────────────────────────────────────────── */
const COOLING_OFF_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * A change is "more permissive" (i.e. relaxing a protection) if:
 *   current limit exists  AND  newVal > current  →  raising limit (needs cooling-off)
 *   current limit exists  AND  newVal === null   →  removing limit (needs cooling-off)
 *   current limit is null AND  newVal is null    →  no change
 *   current limit is null AND  newVal is number  →  adding limit (immediate, protective)
 *   newVal <= current                            →  lowering limit (immediate, protective)
 */
function isMorePermissive(current, newVal) {
  if (current === null && newVal === null) return false;        // no change
  if (current === null && newVal !== null) return false;        // adding a limit → protective
  if (current !== null && newVal === null) return true;         // removing limit → permissive
  return Number(newVal) > Number(current);                      // raising limit → permissive
}

/* ─── Apply any due pending limits ───────────────────────────── */
async function applyDuePending(row) {
  if (!row || !row.pending_effective_at) return row;
  const now = new Date();
  if (new Date(row.pending_effective_at) > now) return row;     // still cooling off

  // Cooling-off has expired — apply pending values
  const newDaily      = row.pending_daily_deposit   ?? row.daily_deposit;
  const newWeekly     = row.pending_weekly_deposit  ?? row.weekly_deposit;
  const newMonthly    = row.pending_monthly_deposit ?? row.monthly_deposit;
  const newDailyBet   = row.pending_daily_bet       ?? row.daily_bet;
  const newWeeklyBet  = row.pending_weekly_bet      ?? row.weekly_bet;
  const newMonthlyBet = row.pending_monthly_bet     ?? row.monthly_bet;
  const newLossLimit  = row.pending_loss_limit      ?? row.loss_limit;

  await query(
    `UPDATE gambling_limits
     SET daily_deposit = ?, weekly_deposit = ?, monthly_deposit = ?,
         daily_bet = ?, weekly_bet = ?, monthly_bet = ?, loss_limit = ?,
         pending_daily_deposit = NULL, pending_weekly_deposit = NULL,
         pending_monthly_deposit = NULL, pending_daily_bet = NULL,
         pending_weekly_bet = NULL, pending_monthly_bet = NULL,
         pending_loss_limit = NULL, pending_effective_at = NULL
     WHERE user_id = ?`,
    [newDaily, newWeekly, newMonthly, newDailyBet, newWeeklyBet, newMonthlyBet, newLossLimit, row.user_id]
  );

  return {
    ...row,
    daily_deposit: newDaily,   weekly_deposit: newWeekly,  monthly_deposit: newMonthly,
    daily_bet: newDailyBet,    weekly_bet: newWeeklyBet,   monthly_bet: newMonthlyBet,
    loss_limit: newLossLimit,
    pending_daily_deposit: null, pending_weekly_deposit: null, pending_monthly_deposit: null,
    pending_daily_bet: null, pending_weekly_bet: null, pending_monthly_bet: null,
    pending_loss_limit: null, pending_effective_at: null,
  };
}

/* ─── Public API ─────────────────────────────────────────────── */

export async function getLimits(userId) {
  const res = await query(
    'SELECT * FROM gambling_limits WHERE user_id = ?', [userId]
  );
  if (!res.rows[0]) return null;
  return applyDuePending(res.rows[0]);
}

export async function ensureLimitsRow(userId) {
  await query(
    `INSERT IGNORE INTO gambling_limits (user_id) VALUES (?)`, [userId]
  );
  return getLimits(userId);
}

/**
 * Update one or more limit fields.
 * stricterFields:  applied immediately
 * permissiveFields: queued behind a 24-hour cooling-off
 *
 * Returns { applied, pending, pendingEffectiveAt }
 */
export async function setLimits(userId, incoming) {
  let row = await ensureLimitsRow(userId);

  const LIMIT_FIELDS = [
    'daily_deposit', 'weekly_deposit', 'monthly_deposit',
    'daily_bet', 'weekly_bet', 'monthly_bet', 'loss_limit',
  ];

  const immediateUpdates = {};
  const pendingUpdates   = {};
  let hasPending = false;

  for (const field of LIMIT_FIELDS) {
    if (!(field in incoming)) continue;
    const newVal  = incoming[field] === null ? null : Number(incoming[field]);
    const current = row[field] !== undefined ? row[field] : null;

    if (isMorePermissive(current, newVal)) {
      pendingUpdates[`pending_${field}`] = newVal;
      hasPending = true;
    } else {
      immediateUpdates[field]            = newVal;
      immediateUpdates[`pending_${field}`] = null; // cancel any pending for this field
    }
  }

  // Session reminder has no safety impact — always immediate
  if ('session_reminder_mins' in incoming) {
    const mins = incoming.session_reminder_mins;
    immediateUpdates.session_reminder_mins = (mins === null || mins <= 0) ? null : Number(mins);
  }

  // Cooling-off period — always immediate (protective, user is voluntarily restricting access)
  if ('cooling_off_until' in incoming) {
    const val = incoming.cooling_off_until;
    immediateUpdates.cooling_off_until = val ? new Date(val) : null;
  }

  // Apply immediate changes
  if (Object.keys(immediateUpdates).length) {
    const sets   = Object.keys(immediateUpdates).map(k => `${k} = ?`).join(', ');
    const values = Object.values(immediateUpdates);
    await query(
      `UPDATE gambling_limits SET ${sets} WHERE user_id = ?`,
      [...values, userId]
    );
  }

  // Queue pending changes
  let pendingEffectiveAt = null;
  if (hasPending) {
    const existingPending = new Date(row.pending_effective_at || 0);
    const newDeadline     = new Date(Date.now() + COOLING_OFF_MS);
    pendingEffectiveAt    = newDeadline > existingPending ? newDeadline : existingPending;

    const pendingKeys = Object.keys(pendingUpdates);
    const sets   = [...pendingKeys.map(k => `${k} = ?`), 'pending_effective_at = ?'].join(', ');
    const values = [...Object.values(pendingUpdates), pendingEffectiveAt];
    await query(
      `UPDATE gambling_limits SET ${sets} WHERE user_id = ?`,
      [...values, userId]
    );
  }

  const updated = await getLimits(userId);
  return {
    applied:            immediateUpdates,
    pending:            pendingUpdates,
    pendingEffectiveAt,
    row:                updated,
  };
}

/* ─── Deposit usage ──────────────────────────────────────────── */

export async function getDepositUsage(userId) {
  const [[daily], [weekly], [monthly]] = await Promise.all([
    query(
      `SELECT COALESCE(SUM(amount),0) AS total FROM deposits
       WHERE user_id = ? AND status != 'rejected'
         AND created_at >= CURDATE()`,
      [userId]
    ).then(r => r.rows),
    query(
      `SELECT COALESCE(SUM(amount),0) AS total FROM deposits
       WHERE user_id = ? AND status != 'rejected'
         AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)`,
      [userId]
    ).then(r => r.rows),
    query(
      `SELECT COALESCE(SUM(amount),0) AS total FROM deposits
       WHERE user_id = ? AND status != 'rejected'
         AND MONTH(created_at) = MONTH(NOW()) AND YEAR(created_at) = YEAR(NOW())`,
      [userId]
    ).then(r => r.rows),
  ]);

  return {
    daily:   Number(daily.total   || 0),
    weekly:  Number(weekly.total  || 0),
    monthly: Number(monthly.total || 0),
  };
}

/* ─── Bet usage ──────────────────────────────────────────────── */

export async function getBetUsage(userId) {
  const res = await query(
    `SELECT COALESCE(SUM(stake),0) AS total FROM bets
     WHERE user_id = ? AND created_at >= CURDATE()`,
    [userId]
  );
  return { daily: Number(res.rows[0]?.total || 0) };
}

/* ─── Self-exclusion ─────────────────────────────────────────── */

const DURATION_MAP = {
  '24h':       24 * 60 * 60 * 1000,
  '7d':     7 * 24 * 60 * 60 * 1000,
  '30d':   30 * 24 * 60 * 60 * 1000,
  'permanent': null,
};

export async function getActiveSelfExclusion(userId) {
  const res = await query(
    `SELECT * FROM self_exclusions
     WHERE user_id = ? AND (ends_at IS NULL OR ends_at > NOW())
     ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );
  return res.rows[0] || null;
}

export async function createSelfExclusion(userId, duration) {
  if (!DURATION_MAP.hasOwnProperty(duration)) {
    throw new Error('Invalid duration. Use: 24h, 7d, 30d, permanent.');
  }
  const ms     = DURATION_MAP[duration];
  const endsAt = ms ? new Date(Date.now() + ms) : null;

  await query(
    `INSERT INTO self_exclusions (user_id, duration, ends_at) VALUES (?, ?, ?)`,
    [userId, duration, endsAt]
  );
  return { duration, endsAt };
}
