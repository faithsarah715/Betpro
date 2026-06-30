/**
 * Live Betting Routes
 *
 * GET  /api/live         — all live matches (mock + DB-managed)
 * GET  /api/live/stats   — summary counts
 * GET  /api/live/:id     — single match detail
 * PUT  /api/live/:id/score — admin: update live score + minute
 */

import express                  from 'express';
import { getLiveData }          from '../services/liveData/index.js';
import { query }                from '../db.js';
import { requireAdminKey as requireAdmin } from '../middleware/admin.js';

const router = express.Router();

/* ── DB match → live format ─────────────────────────────────────── */
function dbMarketsToLive(row, mkt) {
  if (!mkt || !Object.keys(mkt).length) return [];
  const home = row.home_team || row.home || '';
  const away = row.away_team || row.away || '';
  const out  = [];

  if (mkt.home != null || mkt.draw != null || mkt.away != null) {
    out.push({
      id: 'mw', name: 'Match Winner', suspended: false,
      selections: [
        { key: 'home', label: home,   odd: Number(mkt.home || 2.00) },
        { key: 'draw', label: 'Draw', odd: Number(mkt.draw || 3.30) },
        { key: 'away', label: away,   odd: Number(mkt.away || 3.50) },
      ],
    });
  }
  if (mkt.dc_1x != null || mkt.dc_12 != null || mkt.dc_x2 != null) {
    out.push({
      id: 'dc', name: 'Double Chance', suspended: false,
      selections: [
        { key: 'dc_1x', label: '1X', odd: Number(mkt.dc_1x || 1.30) },
        { key: 'dc_12', label: '12', odd: Number(mkt.dc_12 || 1.20) },
        { key: 'dc_x2', label: 'X2', odd: Number(mkt.dc_x2 || 1.65) },
      ],
    });
  }
  if (mkt.over25 != null || mkt.under25 != null) {
    out.push({
      id: 'ou', name: 'Over / Under 2.5', suspended: false,
      selections: [
        { key: 'over25',  label: 'Over 2.5',  odd: Number(mkt.over25  || 1.90) },
        { key: 'under25', label: 'Under 2.5', odd: Number(mkt.under25 || 1.95) },
      ],
    });
  }
  if (mkt.btts_yes != null || mkt.btts_no != null) {
    out.push({
      id: 'btts', name: 'Both Teams To Score', suspended: false,
      selections: [
        { key: 'btts_yes', label: 'Yes', odd: Number(mkt.btts_yes || 1.75) },
        { key: 'btts_no',  label: 'No',  odd: Number(mkt.btts_no  || 2.05) },
      ],
    });
  }

  if (Boolean(row.betting_suspended)) out.forEach(mk => { mk.suspended = true; });
  return out;
}

function dbMatchToLive(row) {
  let markets = [];
  try {
    if (row.markets) markets = dbMarketsToLive(row, JSON.parse(row.markets));
  } catch (_) {}

  const period = row.status === 'half_time' ? 'HT'
               : Number(row.match_minute || 0) <= 45 ? '1H' : '2H';

  return {
    id:        `db_${row.id}`,
    sport:     row.sport    || 'Football',
    league:    row.league   || '',
    home:      row.home_team || row.home || '',
    away:      row.away_team || row.away || '',
    home_logo: row.home_logo || null,
    away_logo: row.away_logo || null,
    score:     { home: Number(row.score_home || 0), away: Number(row.score_away || 0) },
    minute:    Number(row.match_minute || 0),
    period,
    status:    row.status === 'half_time' ? 'halftime' : 'live',
    markets,
    stats:     { possession: [50, 50], shots: [0, 0], corners: [0, 0], yellows: [0, 0] },
    source:    'db',
    betting_suspended: Boolean(row.betting_suspended),
  };
}

/* ── GET /api/live ──────────────────────────────────────────────── */
router.get('/', async (_req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');

    /* Mock simulation matches */
    const mockMatches = await getLiveData.getLiveMatches();

    /* Admin-managed DB matches with status = live or half_time */
    let dbMatches = [];
    try {
      const r = await query(
        "SELECT * FROM matches WHERE status IN ('live','half_time') ORDER BY match_date DESC"
      );
      dbMatches = (r.rows || []).map(dbMatchToLive);
    } catch (e) {
      console.error('[live route] DB matches fetch error:', e.message);
    }

    const matches = [...dbMatches, ...mockMatches];
    return res.json({ success: true, count: matches.length, matches });
  } catch (err) {
    console.error('[GET /api/live]', err.message);
    return next(err);
  }
});

/* ── GET /api/live/stats ────────────────────────────────────────── */
router.get('/stats', async (_req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    const matches = await getLiveData.getLiveMatches();

    let liveBets = 0, dbCount = 0;
    try {
      const [b, d] = await Promise.all([
        query("SELECT COUNT(*) AS cnt FROM bets WHERE result = 'Pending'"),
        query("SELECT COUNT(*) AS cnt FROM matches WHERE status IN ('live','half_time')"),
      ]);
      liveBets = Number(b.rows[0]?.cnt || 0);
      dbCount  = Number(d.rows[0]?.cnt || 0);
    } catch (_) {}

    return res.json({
      success:     true,
      liveMatches: matches.length + dbCount,
      liveBets,
    });
  } catch (err) {
    console.error('[GET /api/live/stats]', err.message);
    return next(err);
  }
});

/* ── GET /api/live/:id ──────────────────────────────────────────── */
router.get('/:id', async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    const { id } = req.params;

    if (id.startsWith('db_')) {
      const dbId = Number(id.slice(3));
      const r = await query("SELECT * FROM matches WHERE id = ? AND status IN ('live','half_time')", [dbId]);
      if (!r.rows[0]) return res.status(404).json({ success: false, message: 'Match not found or not live.' });
      return res.json({ success: true, match: dbMatchToLive(r.rows[0]) });
    }

    const matches = await getLiveData.getLiveMatches();
    const match   = matches.find(m => m.id === id);
    if (!match) return res.status(404).json({ success: false, message: 'Match not found.' });
    return res.json({ success: true, match });
  } catch (err) {
    console.error('[GET /api/live/:id]', err.message);
    return next(err);
  }
});

/* ── PUT /api/live/:id/score — admin only ───────────────────────── */
router.put('/:id/score', requireAdmin, async (req, res, next) => {
  try {
    const id = req.params.id;
    if (!id.startsWith('db_'))
      return res.status(400).json({ success: false, message: 'Score updates only apply to admin-managed matches.' });

    const dbId  = Number(id.slice(3));
    const { score_home, score_away, match_minute } = req.body;
    await query(
      'UPDATE matches SET score_home = ?, score_away = ?, match_minute = ? WHERE id = ?',
      [Number(score_home || 0), Number(score_away || 0), Number(match_minute || 0), dbId]
    );
    try {
      await query(
        'INSERT INTO admin_logs (admin_email, action, entity, entity_id, details) VALUES (?,?,?,?,?)',
        [req.admin?.email || '', 'update_score', 'match', dbId,
          JSON.stringify({ score_home, score_away, match_minute })]
      );
    } catch (_) {}
    return res.json({ success: true });
  } catch (err) {
    console.error('[PUT /api/live/:id/score]', err.message);
    return next(err);
  }
});

export default router;
