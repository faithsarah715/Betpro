import express from 'express';
import { query, withTransaction } from '../db.js';
import { requireAuth, requireEmailVerified } from '../middleware/auth.js';
import { checkExclusion, checkBetLimits } from '../middleware/checkGamblingLimits.js';
import { validateBetPlace } from '../middleware/validate.js';

const router = express.Router();

/* ─────────────────────────────────────────────────────────────────────
 * POST /api/bets/place  (JWT required)
 *
 * Flow (all DB writes inside one atomic transaction):
 *   1. Validate inputs
 *   2. Responsible-gambling checks (exclusion, daily bet limit)
 *   3. Lock user row (SELECT … FOR UPDATE) — prevents concurrent bets
 *      from both seeing a sufficient balance
 *   4. Re-verify balance inside the lock
 *   5. Deduct stake
 *   6. INSERT into bets (generates auto-increment id)
 *   7. INSERT one row per selection into bet_selections
 *   8. INSERT into transactions (audit trail)
 *   9. COMMIT — everything above is atomic; any error rolls back completely
 *  10. Best-effort INSERT into notifications (outside transaction)
 * ───────────────────────────────────────────────────────────────────*/
router.post('/place', requireAuth, requireEmailVerified, validateBetPlace, async (req, res) => {
  try {
    const body       = req.body || {};
    const stake      = Number(body.stake    || 0);
    const totalOdds  = Number(body.totalOdds ?? body.total_odds ?? 0);
    const betType    = body.betType === 'single' ? 'single' : 'acca';
    const selections = Array.isArray(body.selections) ? body.selections : [];

    /* ── Input validation ─────────────────────────────────────────── */
    if (stake <= 0)
      return res.status(400).json({ success: false, message: 'Stake must be greater than zero.' });
    if (stake < 100)
      return res.status(400).json({ success: false, message: 'Minimum stake is ₦100.' });
    if (!selections.length)
      return res.status(400).json({ success: false, message: 'At least one selection is required.' });
    if (!Number.isFinite(totalOdds) || totalOdds < 1)
      return res.status(400).json({ success: false, message: 'Invalid total odds.' });

    /* ── Responsible gambling checks ─────────────────────────────── */
    const exclusionBlock = await checkExclusion(req.user.id);
    if (exclusionBlock) return res.status(403).json({ success: false, ...exclusionBlock });

    const betLimitBlock = await checkBetLimits(req.user.id, stake);
    if (betLimitBlock) return res.status(403).json({ success: false, ...betLimitBlock });

    /* ── Pre-compute values ───────────────────────────────────────── */
    const ref          = `BP-${Date.now().toString(36).toUpperCase().slice(-8)}`;
    const potentialWin = parseFloat((stake * totalOdds).toFixed(2));
    const userId       = req.user.id;

    /* ── Atomic transaction ───────────────────────────────────────── */
    const { betId, newBalance } = await withTransaction(async (conn) => {

      /* Lock user row to prevent concurrent balance race conditions */
      const [walletRows] = await conn.query(
        'SELECT balance FROM users WHERE id = ? FOR UPDATE',
        [userId]
      );
      if (!walletRows.length) {
        const e = new Error('User account not found.'); e.status = 404; throw e;
      }

      const balance = Number(walletRows[0].balance);
      if (stake > balance) {
        const e = new Error(
          `Insufficient balance. Available: ₦${balance.toFixed(2)}, required: ₦${stake.toFixed(2)}.`
        );
        e.status = 400; throw e;
      }

      /* 1. Deduct stake */
      await conn.query(
        'UPDATE users SET balance = balance - ? WHERE id = ?',
        [stake, userId]
      );

      /* 2. Insert bet record */
      const [betResult] = await conn.query(
        `INSERT INTO bets
           (user_id, ref, stake, total_odds, potential_win, result, bet_type, selections)
         VALUES (?, ?, ?, ?, ?, 'Pending', ?, ?)`,
        [userId, ref, stake, totalOdds, potentialWin, betType, JSON.stringify(selections)]
      );
      const betId = betResult.insertId;

      /* 3. Insert one row per selection into bet_selections */
      for (const sel of selections) {
        await conn.query(
          `INSERT INTO bet_selections
             (bet_id, match_id, home_team, away_team, league, market, odd)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            betId,
            String(sel.match_id || sel.matchId || '').slice(0, 100) || null,
            String(sel.home || '').slice(0, 200),
            String(sel.away || '').slice(0, 200),
            String(sel.league || '').slice(0, 200) || null,
            String(sel.market || '').slice(0, 100),
            Number(sel.odd) || totalOdds,
          ]
        );
      }

      /* 4. Audit trail in transactions */
      await conn.query(
        `INSERT INTO transactions (user_id, type, amount, status, ref)
         VALUES (?, 'bet', ?, 'completed', ?)`,
        [userId, stake, ref]
      );

      /* 5. Fetch updated balance to return to client */
      const [nextRows] = await conn.query(
        'SELECT balance FROM users WHERE id = ?',
        [userId]
      );

      return { betId, newBalance: Number(nextRows[0].balance) };
    });

    /* ── Best-effort notification (outside transaction) ───────────── */
    const selSummary = selections.length === 1
      ? `${selections[0].home || '?'} vs ${selections[0].away || '?'}`
      : `${selections.length} selections`;

    query(
      `INSERT INTO notifications (user_id, message) VALUES (?, ?)`,
      [
        userId,
        `✅ Bet placed — Ref: ${ref} | ${selSummary} | Stake: ₦${stake.toFixed(2)} | Pot. win: ₦${potentialWin.toFixed(2)}`,
      ]
    ).catch(() => { /* non-critical — never block the response */ });

    /* ── Success ──────────────────────────────────────────────────── */
    return res.status(201).json({
      success:       true,
      message:       'Bet placed successfully.',
      ref,
      betId,
      betType,
      stake,
      totalOdds,
      potential_win: potentialWin,
      balance:       newBalance,
    });

  } catch (err) {
    /* Errors thrown inside withTransaction with a .status property are
       client errors (400 / 404); everything else is a server error. */
    if (err.status === 400 || err.status === 404) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    console.error('[POST /api/bets/place]', err.message);
    return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});

/* ─────────────────────────────────────────────────────────────────────
 * GET /api/bets/history  (JWT required)
 * Returns the authenticated user's full bet history including per-bet
 * selections fetched from bet_selections (falls back to JSON blob).
 * ───────────────────────────────────────────────────────────────────*/
router.get('/history', requireAuth, async (req, res) => {
  try {
    const betsResult = await query(
      `SELECT id, ref, stake, total_odds, potential_win, result, bet_type, selections, created_at,
              cashed_out, cashout_amount, cashed_out_at
       FROM bets
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 200`,
      [req.user.id]
    );

    const bets = await Promise.all(betsResult.rows.map(async (row) => {
      /* Try to pull rich data from bet_selections; fall back to JSON blob */
      let sels;
      try {
        const selResult = await query(
          `SELECT match_id, home_team AS home, away_team AS away, league, market, odd, result
           FROM bet_selections WHERE bet_id = ? ORDER BY id`,
          [row.id]
        );
        sels = selResult.rows.length ? selResult.rows : null;
      } catch (_) { sels = null; }

      if (!sels) {
        sels = row.selections;
        if (typeof sels === 'string') { try { sels = JSON.parse(sels); } catch (_) { sels = []; } }
        if (!Array.isArray(sels)) sels = [];
      }

      const stake     = Number(row.stake);
      const totalOdds = Number(row.total_odds);
      const potWin    = Number(row.potential_win) || parseFloat((stake * totalOdds).toFixed(2));

      return {
        id:             row.id,
        ref:            row.ref,
        stake,
        total_odds:     totalOdds,
        potential_win:  potWin,
        actual_win:     row.result === 'Won' ? potWin : 0,
        result:         row.result,
        bet_type:       row.bet_type || 'acca',
        selections:     sels,
        created_at:     row.created_at,
        cashed_out:     Boolean(row.cashed_out),
        cashout_amount: row.cashout_amount ? Number(row.cashout_amount) : null,
        cashed_out_at:  row.cashed_out_at || null,
      };
    }));

    return res.json({ success: true, bets });
  } catch (err) {
    console.error('[GET /api/bets/history]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ─────────────────────────────────────────────────────────────────────
 * GET /api/bets/user/:userId  (public — history page before JWT added)
 * ───────────────────────────────────────────────────────────────────*/
router.get('/user/:userId', async (req, res) => {
  try {
    const uid = Number(req.params.userId);
    if (!uid || uid <= 0)
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });

    const betsResult = await query(
      `SELECT id, ref, stake, total_odds, potential_win, result, bet_type, selections, created_at
       FROM bets
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [uid]
    );

    const bets = await Promise.all(betsResult.rows.map(async (row) => {
      let sels;
      try {
        const selResult = await query(
          `SELECT match_id, home_team AS home, away_team AS away, league, market, odd, result
           FROM bet_selections WHERE bet_id = ? ORDER BY id`,
          [row.id]
        );
        sels = selResult.rows.length ? selResult.rows : null;
      } catch (_) { sels = null; }

      if (!sels) {
        sels = row.selections;
        if (typeof sels === 'string') { try { sels = JSON.parse(sels); } catch (_) { sels = []; } }
        if (!Array.isArray(sels)) sels = [];
      }

      const stake     = Number(row.stake);
      const totalOdds = Number(row.total_odds);
      const potWin    = Number(row.potential_win) || parseFloat((stake * totalOdds).toFixed(2));

      return {
        id:            row.id,
        ref:           row.ref,
        stake,
        total_odds:    totalOdds,
        potential_win: potWin,
        actual_win:    row.result === 'Won' ? potWin : 0,
        result:        row.result,
        bet_type:      row.bet_type || 'acca',
        selections:    sels,
        created_at:    row.created_at,
      };
    }));

    return res.json({ success: true, bets });
  } catch (err) {
    console.error('[GET /api/bets/user/:userId]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

export default router;
