import express from 'express';
import { query, withTransaction } from '../db.js';
import { requireAdminKey } from '../middleware/admin.js';
import { getSportsData } from '../services/sportsData/index.js';

const router = express.Router();

const MARKET_MAP = {
  home_win: 'Home Win',
  draw:     'Draw',
  away_win: 'Away Win',
};

/* ── GET /api/matches ────────────────────────────────────────────
   Public. Always returns { success: true, matches: [...] }.
   Cache-Control: no-store prevents 304 responses that confuse
   some browsers / fetch implementations.

   Data comes from the active sports data provider (mock or live).
   Switch providers via SPORTS_DATA_PROVIDER in .env.
   See src/services/sportsData/index.js for details.
   ──────────────────────────────────────────────────────────────── */
router.get('/', async (_req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    const matches = await getSportsData.getMatches();
    return res.json({ success: true, matches });
  } catch (err) {
    console.error('[GET /api/matches]', err.message);
    return next(err);
  }
});

/* ── PUT /api/matches/:id/result  (admin only) ───────────────── */
router.put('/:id/result', requireAdminKey, async (req, res) => {
  try {
    const matchId = req.params.id;
    const { result } = req.body || {};

    if (!MARKET_MAP[result]) {
      return res.status(400).json({
        success: false,
        message: 'Invalid result. Accepted: home_win, draw, away_win.',
      });
    }

    const mRow = await query('SELECT * FROM matches WHERE id = ?', [matchId]);
    if (!mRow.rows[0]) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }
    const match = mRow.rows[0];

    if (match.result !== null) {
      return res.status(409).json({
        success:        false,
        alreadySettled: true,
        message:        `Match already settled (${match.result}).`,
      });
    }

    const winningMarket = MARKET_MAP[result];

    const betsRow = await query(
      `SELECT * FROM bets
       WHERE result = 'Pending'
       AND JSON_SEARCH(selections, 'all', ?, NULL, '$[*].match_id') IS NOT NULL`,
      [matchId]
    );

    const stats = { total: betsRow.rowCount, won: 0, lost: 0, still_pending: 0, total_payout: 0 };

    await withTransaction(async (conn) => {
      await conn.query('UPDATE matches SET result = ? WHERE id = ?', [result, matchId]);

      for (const bet of betsRow.rows) {
        let sels = bet.selections;
        if (typeof sels === 'string') {
          try { sels = JSON.parse(sels); } catch (_) { sels = []; }
        }
        if (!Array.isArray(sels)) sels = [];

        sels = sels.map((sel) =>
          sel.match_id === matchId
            ? { ...sel, settled_result: sel.market === winningMarket ? 'won' : 'lost' }
            : sel
        );

        let hasLost = false;
        let hasPending = false;
        for (const sel of sels) {
          if (sel.settled_result === 'lost') { hasLost = true; break; }
          if (!sel.settled_result)           { hasPending = true; }
        }

        const selsJson = JSON.stringify(sels);

        if (hasLost) {
          await conn.query("UPDATE bets SET result = 'Lost', selections = ? WHERE id = ?", [selsJson, bet.id]);
          stats.lost++;
        } else if (!hasPending) {
          const winnings = parseFloat((Number(bet.stake) * Number(bet.total_odds)).toFixed(2));
          const winRef   = `WIN-${bet.ref}`;

          await conn.query("UPDATE bets SET result = 'Won', selections = ? WHERE id = ?", [selsJson, bet.id]);
          await conn.query('UPDATE users SET balance = balance + ? WHERE id = ?', [winnings, bet.user_id]);
          await conn.query(
            `INSERT INTO transactions (user_id, type, amount, status, ref) VALUES (?, 'win', ?, 'completed', ?)`,
            [bet.user_id, winnings, winRef]
          );
          await conn.query(
            `INSERT INTO notifications (user_id, message) VALUES (?, ?)`,
            [
              bet.user_id,
              `Congratulations! Your bet on ${match.home} vs ${match.away} has won. Winnings: ₦${winnings.toLocaleString('en-NG', { minimumFractionDigits: 2 })}`,
            ]
          );
          stats.won++;
          stats.total_payout = parseFloat((stats.total_payout + winnings).toFixed(2));
        } else {
          await conn.query('UPDATE bets SET selections = ? WHERE id = ?', [selsJson, bet.id]);
          stats.still_pending++;
        }
      }
    });

    return res.json({
      success: true,
      message: 'Match settled successfully.',
      match:   { id: matchId, home: match.home, away: match.away, result },
      stats,
    });
  } catch (err) {
    console.error('[settleMatch]', err.message);
    return res.status(500).json({ success: false, message: 'Server error during settlement.' });
  }
});

export default router;
