/**
 * Cash Out Controller
 *
 * Value formula (time-weighted, no real-time odds required):
 *   cashout = stake + (potential_win - stake) * timeRemaining * HOUSE_MARGIN
 *   timeRemaining = clamp((maxTime - matchMinute) / maxTime, 0, 1)
 *   HOUSE_MARGIN  = 0.90  (bookmaker keeps 10%)
 *
 * Result is clamped to [MIN_PAYOUT, potential_win].
 */

import { query, withTransaction } from '../db.js';

const HOUSE_MARGIN = 0.90;
const MIN_PAYOUT   = 10;        // ₦10 floor

const MAX_GAME_TIME = {
  Football:   90,
  Basketball: 48,
  Tennis:     3,   // sets
  eSports:    3,   // maps
  default:    90,
};

/* ── Helpers ─────────────────────────────────────────────────────── */
function naira(v) {
  return '₦' + Number(v).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

async function getGlobalEnabled() {
  try {
    const r = await query("SELECT value FROM settings WHERE `key` = 'cashout_enabled' LIMIT 1");
    return r.rows[0]?.value !== '0';
  } catch (_) { return true; }
}

function calcCashoutValue(stake, potentialWin, matchMinute, sport) {
  const maxTime = MAX_GAME_TIME[sport] || MAX_GAME_TIME.default;
  const timeRemaining = Math.max(0, Math.min(1, (maxTime - (matchMinute || 0)) / maxTime));
  const value = stake + (potentialWin - stake) * timeRemaining * HOUSE_MARGIN;
  return Math.max(MIN_PAYOUT, parseFloat(value.toFixed(2)));
}

/* ── Resolve match from a selection's match_id string ────────────── */
async function resolveMatch(matchIdStr) {
  if (!matchIdStr) return null;
  /* db_5 → id 5 */
  const dbPrefixed = String(matchIdStr).startsWith('db_');
  const numId      = dbPrefixed
    ? Number(String(matchIdStr).slice(3))
    : Number(matchIdStr);

  if (!numId || isNaN(numId)) return null;

  const r = await query(
    `SELECT id, status, live, cashout_enabled, match_minute,
            score_home, score_away, sport, betting_suspended
     FROM matches WHERE id = ? LIMIT 1`,
    [numId]
  );
  return r.rows[0] || null;
}

/* ── GET /api/cashout/value/:betId ───────────────────────────────── */
export async function getCashoutValue(req, res) {
  try {
    const betId = Number(req.params.betId);
    const uid   = req.user.id;
    if (!betId || isNaN(betId))
      return res.status(400).json({ success: false, eligible: false, reason: 'Invalid bet ID.' });

    /* 1. Load bet */
    const betRes = await query(
      `SELECT id, stake, total_odds, potential_win, result, cashed_out, bet_type
       FROM bets WHERE id = ? AND user_id = ? LIMIT 1`,
      [betId, uid]
    );
    const bet = betRes.rows[0];
    if (!bet) return res.status(404).json({ success: false, eligible: false, reason: 'Bet not found.' });

    /* 2. Already settled? */
    if (bet.result !== 'Pending')
      return res.json({ success: true, eligible: false, reason: `Bet is already ${bet.result}.` });
    if (bet.cashed_out)
      return res.json({ success: true, eligible: false, reason: 'Already cashed out.' });

    /* 3. Global cashout enabled? */
    const globalOn = await getGlobalEnabled();
    if (!globalOn)
      return res.json({ success: true, eligible: false, reason: 'Cash out is currently unavailable.' });

    /* 4. Find live match via selections */
    const selRes = await query(
      `SELECT match_id, odd FROM bet_selections WHERE bet_id = ? ORDER BY id LIMIT 10`,
      [betId]
    );
    const sels = selRes.rows;
    if (!sels.length)
      return res.json({ success: true, eligible: false, reason: 'No selections found.' });

    let liveMatch = null;
    for (const s of sels) {
      const m = await resolveMatch(s.match_id);
      if (m && (m.status === 'live' || m.status === 'half_time' || m.live)) {
        liveMatch = m;
        break;
      }
    }

    if (!liveMatch)
      return res.json({ success: true, eligible: false, reason: 'No live matches for this bet.' });

    /* 5. Match-level cashout toggle */
    if (liveMatch.cashout_enabled === 0 || liveMatch.cashout_enabled === false)
      return res.json({ success: true, eligible: false, reason: 'Cash out disabled for this match.' });

    /* 6. Calculate value */
    const stake       = Number(bet.stake);
    const potentialWin = Number(bet.potential_win) || parseFloat((stake * Number(bet.total_odds)).toFixed(2));
    const sport        = liveMatch.sport || 'Football';
    const minute       = Number(liveMatch.match_minute || 0);
    const value        = calcCashoutValue(stake, potentialWin, minute, sport);

    return res.json({
      success:       true,
      eligible:      true,
      value,
      stake,
      potential_win: potentialWin,
      match_minute:  minute,
      sport,
      match_id:      liveMatch.id,
    });

  } catch (err) {
    console.error('[getCashoutValue]', err.message);
    return res.status(500).json({ success: false, eligible: false, reason: 'Server error.' });
  }
}

/* ── POST /api/cashout/execute/:betId ────────────────────────────── */
export async function executeCashout(req, res) {
  try {
    const betId = Number(req.params.betId);
    const uid   = req.user.id;
    if (!betId || isNaN(betId))
      return res.status(400).json({ success: false, message: 'Invalid bet ID.' });

    /* Re-validate eligibility inside a transaction to prevent race conditions */
    const result = await withTransaction(async (conn) => {

      /* Lock the bet row */
      const [betRows] = await conn.query(
        `SELECT id, stake, total_odds, potential_win, result, cashed_out, bet_type, ref
         FROM bets WHERE id = ? AND user_id = ? FOR UPDATE`,
        [betId, uid]
      );
      const bet = betRows[0];
      if (!bet) { const e = new Error('Bet not found.'); e.status = 404; throw e; }
      if (bet.result !== 'Pending') { const e = new Error(`Bet is already ${bet.result}.`); e.status = 409; throw e; }
      if (bet.cashed_out) { const e = new Error('Already cashed out.'); e.status = 409; throw e; }

      /* Global toggle */
      const globalOn = await getGlobalEnabled();
      if (!globalOn) { const e = new Error('Cash out is currently unavailable.'); e.status = 403; throw e; }

      /* Find live match */
      const [selRows] = await conn.query(
        `SELECT match_id FROM bet_selections WHERE bet_id = ? ORDER BY id LIMIT 10`,
        [betId]
      );
      let liveMatch = null;
      for (const s of selRows) {
        const m = await resolveMatch(s.match_id);
        if (m && (m.status === 'live' || m.status === 'half_time' || m.live)) {
          if (m.cashout_enabled !== 0) { liveMatch = m; break; }
        }
      }
      if (!liveMatch) { const e = new Error('No live match eligible for cash out.'); e.status = 422; throw e; }

      /* Server-side value (source of truth) */
      const stake       = Number(bet.stake);
      const potWin      = Number(bet.potential_win) || parseFloat((stake * Number(bet.total_odds)).toFixed(2));
      const sport        = liveMatch.sport || 'Football';
      const minute       = Number(liveMatch.match_minute || 0);
      const cashoutAmt   = calcCashoutValue(stake, potWin, minute, sport);

      /* Mark bet cashed out */
      await conn.query(
        `UPDATE bets SET result = 'CashedOut', cashed_out = 1,
                         cashout_amount = ?, cashed_out_at = NOW()
         WHERE id = ?`,
        [cashoutAmt, betId]
      );

      /* Credit wallet */
      await conn.query(
        'UPDATE users SET balance = balance + ? WHERE id = ?',
        [cashoutAmt, uid]
      );

      /* Record transaction */
      const ref = `CO-${bet.ref || betId}-${Date.now().toString(36).toUpperCase().slice(-6)}`;
      await conn.query(
        `INSERT INTO transactions (user_id, type, amount, status, ref)
         VALUES (?, 'Cash Out', ?, 'completed', ?)`,
        [uid, cashoutAmt, ref]
      );

      /* Fetch new balance */
      const [balRows] = await conn.query('SELECT balance FROM users WHERE id = ?', [uid]);

      return { cashoutAmt, ref, newBalance: Number(balRows[0]?.balance || 0) };
    });

    /* Notification (non-fatal) */
    query(
      'INSERT INTO notifications (user_id, message) VALUES (?, ?)',
      [uid, `💰 Cash Out successful! ${naira(result.cashoutAmt)} credited to your wallet. Ref: ${result.ref}`]
    ).catch(() => {});

    return res.json({
      success:       true,
      message:       `Cash out successful. ${naira(result.cashoutAmt)} credited.`,
      cashout_amount: result.cashoutAmt,
      ref:           result.ref,
      balance:       result.newBalance,
    });

  } catch (err) {
    if (err.status === 404 || err.status === 409 || err.status === 422 || err.status === 403)
      return res.status(err.status).json({ success: false, message: err.message });
    console.error('[executeCashout]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/* ── GET /api/cashout/settings ───────────────────────────────────── */
export async function getSettings(req, res) {
  try {
    const enabled = await getGlobalEnabled();
    return res.json({ success: true, cashout_enabled: enabled });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}
