/**
 * Gambling limit enforcement helpers.
 *
 * These are plain async functions (not Express middleware) so they can be
 * called from inside any route handler regardless of how auth is done.
 *
 * Each function returns:
 *   null           — no violation, proceed normally
 *   { message }   — limit exceeded or user excluded, reject the action
 */

import {
  getLimits,
  getDepositUsage,
  getBetUsage,
  getActiveSelfExclusion,
} from '../models/gamblingLimitsModel.js';

const naira = (v) =>
  '₦' + Number(v).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ── Self-exclusion check ────────────────────────────────────── */

export async function checkExclusion(userId) {
  const excl = await getActiveSelfExclusion(userId);
  if (!excl) return null;

  const labels = { '24h':'24 hours', '7d':'7 days', '30d':'30 days', 'permanent':'permanently' };
  const until  = excl.ends_at
    ? `until ${new Date(excl.ends_at).toLocaleDateString('en-NG')}`
    : 'permanently';
  return {
    message: `Your account is self-excluded ${until}. ` +
             `If you need support, contact us at support@betpro.ng or call the National Problem Gambling Helpline.`,
    code: 'SELF_EXCLUDED',
  };
}

/* ── Deposit limit check ─────────────────────────────────────── */

export async function checkDepositLimits(userId, amount) {
  const [limits, usage] = await Promise.all([
    getLimits(userId),
    getDepositUsage(userId),
  ]);

  if (!limits) return null; // no limits configured — allow

  const checks = [
    { field: 'daily_deposit',   used: usage.daily,   label: 'Daily deposit'   },
    { field: 'weekly_deposit',  used: usage.weekly,  label: 'Weekly deposit'  },
    { field: 'monthly_deposit', used: usage.monthly, label: 'Monthly deposit' },
  ];

  for (const { field, used, label } of checks) {
    const limit = limits[field];
    if (limit === null || limit === undefined) continue;
    if (used + Number(amount) > Number(limit)) {
      return {
        message: `${label} limit exceeded. Limit: ${naira(limit)} · Used: ${naira(used)} · Remaining: ${naira(Math.max(0, limit - used))}.`,
        code:    'DEPOSIT_LIMIT_EXCEEDED',
        field,
        limit:   Number(limit),
        used,
        remaining: Math.max(0, Number(limit) - used),
      };
    }
  }

  return null;
}

/* ── Bet limit check ─────────────────────────────────────────── */

export async function checkBetLimits(userId, stake) {
  const [limits, usage] = await Promise.all([
    getLimits(userId),
    getBetUsage(userId),
  ]);

  if (!limits) return null;

  const limit = limits.daily_bet;
  if (limit === null || limit === undefined) return null;

  if (usage.daily + Number(stake) > Number(limit)) {
    return {
      message: `Daily betting limit exceeded. Limit: ${naira(limit)} · Used: ${naira(usage.daily)} · Remaining: ${naira(Math.max(0, limit - usage.daily))}.`,
      code:    'BET_LIMIT_EXCEEDED',
      limit:   Number(limit),
      used:    usage.daily,
      remaining: Math.max(0, Number(limit) - usage.daily),
    };
  }

  return null;
}
