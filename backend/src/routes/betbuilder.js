/**
 * BETPRO — Bet Builder API routes
 * Mounted at /api/betbuilder
 *
 * Public:
 *   GET  /config              → builder config (enabled, limits, bonuses)
 *   GET  /matches             → available matches (from DB or mock)
 *   POST /calculate           → server-side combined odds
 *   POST /place               → place a builder bet
 *   GET  /load/:code          → load a shared builder by code
 *   GET  /popular             → popular/trending builders
 *
 * Auth required:
 *   POST /save                → save a builder config
 *   GET  /my                  → user's saved builders
 *   DELETE /my/:id            → delete saved builder
 *
 * Admin (requireAdmin):
 *   GET  /admin/config        → read builder config
 *   PUT  /admin/config        → update builder config
 *   GET  /admin/builders      → all saved builders
 *   PUT  /admin/builders/:id/status → enable/disable
 */

import express from 'express';
import jwt     from 'jsonwebtoken';
import crypto  from 'crypto';
import { query } from '../../config/db.js';
import { requireAdmin } from '../middleware/adminAuth.js';

const router = express.Router();

/* ── Optional user auth (does not block unauthenticated) ─────────────── */
function optionalAuth(req, _res, next) {
  const raw   = req.headers.authorization || '';
  const token = raw.startsWith('Bearer ') ? raw.slice(7) : '';
  if (token) {
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET, {
        issuer: 'betpro', audience: 'betpro-client',
      });
    } catch (_) { /* anonymous ok */ }
  }
  next();
}

/* ── Required user auth ───────────────────────────────────────────────── */
function requireUser(req, res, next) {
  const raw   = req.headers.authorization || '';
  const token = raw.startsWith('Bearer ') ? raw.slice(7) : '';
  if (!token) return res.status(401).json({ success: false, message: 'Authentication required.' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'betpro', audience: 'betpro-client' });
    next();
  } catch (_) {
    return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
  }
}

/* ══ Schema bootstrap (auto-run on first request) ════════════════════════ */
let _migrated = false;
async function ensureSchema() {
  if (_migrated) return;
  _migrated = true;
  try {
    await query(`CREATE TABLE IF NOT EXISTS bet_builders (
      id            BIGINT AUTO_INCREMENT PRIMARY KEY,
      user_id       BIGINT DEFAULT NULL,
      match_id      VARCHAR(100) NOT NULL,
      match_data    JSON NOT NULL,
      selections    JSON NOT NULL,
      combined_odds DECIMAL(10,4) NOT NULL,
      name          VARCHAR(200)  DEFAULT NULL,
      share_code    VARCHAR(20)   UNIQUE,
      is_public     TINYINT(1)    NOT NULL DEFAULT 1,
      times_used    INT           NOT NULL DEFAULT 0,
      times_viewed  INT           NOT NULL DEFAULT 0,
      created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_bb_user   (user_id),
      INDEX idx_bb_match  (match_id),
      INDEX idx_bb_public (is_public, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (_) {}

  try {
    await query(`CREATE TABLE IF NOT EXISTS betbuilder_config (
      id                INT NOT NULL DEFAULT 1 PRIMARY KEY,
      enabled           TINYINT(1)    NOT NULL DEFAULT 1,
      max_selections    INT           NOT NULL DEFAULT 8,
      min_selections    INT           NOT NULL DEFAULT 2,
      min_stake         DECIMAL(14,2) NOT NULL DEFAULT 100.00,
      max_stake         DECIMAL(14,2) NOT NULL DEFAULT 100000.00,
      max_payout        DECIMAL(14,2) NOT NULL DEFAULT 5000000.00,
      sgp_discount_pct  DECIMAL(5,2)  NOT NULL DEFAULT 3.00,
      bonus_threshold   INT           NOT NULL DEFAULT 4,
      bonus_pct         DECIMAL(5,2)  NOT NULL DEFAULT 5.00,
      tax_pct           DECIMAL(5,2)  NOT NULL DEFAULT 7.50,
      available_markets JSON          DEFAULT NULL,
      updated_at        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

    await query(`INSERT IGNORE INTO betbuilder_config (id) VALUES (1)`);
  } catch (_) {}
}

router.use(async (_req, _res, next) => { await ensureSchema(); next(); });

/* ══ SGP odds calculation ════════════════════════════════════════════════ */
function calcSGP(odds, discountPctPerLeg = 3) {
  if (!odds.length) return 1.00;
  const raw    = odds.reduce((a, o) => a * o, 1.0);
  const n      = odds.length;
  const factor = n > 2 ? Math.pow(1 - discountPctPerLeg / 100, n - 2) : 1;
  return parseFloat(Math.max(1.01, raw * factor).toFixed(4));
}

/* ══ GET /config ════════════════════════════════════════════════════════ */
router.get('/config', async (_req, res) => {
  try {
    const { rows } = await query('SELECT * FROM betbuilder_config WHERE id=1 LIMIT 1');
    const cfg = rows[0] || {};
    return res.json({
      success:          true,
      enabled:          !!cfg.enabled,
      maxSelections:    cfg.max_selections    ?? 8,
      minSelections:    cfg.min_selections    ?? 2,
      minStake:         cfg.min_stake         ?? 100,
      maxStake:         cfg.max_stake         ?? 100000,
      maxPayout:        cfg.max_payout        ?? 5000000,
      sgpDiscountPct:   cfg.sgp_discount_pct  ?? 3,
      bonusThreshold:   cfg.bonus_threshold   ?? 4,
      bonusPct:         cfg.bonus_pct         ?? 5,
      taxPct:           cfg.tax_pct           ?? 7.5,
      availableMarkets: cfg.available_markets ? JSON.parse(cfg.available_markets) : null,
    });
  } catch (e) {
    return res.json({ success: true, enabled: true, maxSelections: 8, minSelections: 2, minStake: 100, maxStake: 100000, taxPct: 7.5 });
  }
});

/* ══ GET /matches ════════════════════════════════════════════════════════ */
router.get('/matches', async (_req, res) => {
  try {
    const { rows } = await query(`
      SELECT id, home_team, away_team, league, status, match_date, match_time,
             score_home, score_away, match_minute
      FROM matches
      WHERE status IN ('upcoming','live')
        AND betting_suspended = 0
      ORDER BY FIELD(status,'live','upcoming'), match_date ASC, match_time ASC
      LIMIT 20`);
    return res.json({ success: true, matches: rows });
  } catch (_) {
    /* Fallback to mock if DB query fails */
    return res.json({
      success: true, matches: [
        { id:'mci-ars', home_team:'Manchester City', away_team:'Arsenal', league:'Premier League', status:'live', match_date:'2026-06-28', match_time:'15:00', score_home:2, score_away:1, match_minute:67 },
        { id:'tot-che', home_team:'Tottenham', away_team:'Chelsea', league:'Premier League', status:'upcoming', match_date:'2026-06-28', match_time:'17:30', score_home:0, score_away:0, match_minute:0 },
        { id:'lfc-mun', home_team:'Liverpool', away_team:'Man United', league:'Premier League', status:'upcoming', match_date:'2026-06-28', match_time:'20:00', score_home:0, score_away:0, match_minute:0 },
      ],
    });
  }
});

/* ══ POST /calculate ═════════════════════════════════════════════════════ */
router.post('/calculate', async (req, res) => {
  const { selections } = req.body;
  if (!Array.isArray(selections) || !selections.length) {
    return res.status(400).json({ success: false, message: 'selections array required' });
  }

  const { rows: cfgRows } = await query('SELECT sgp_discount_pct, bonus_threshold, bonus_pct, tax_pct FROM betbuilder_config WHERE id=1').catch(() => ({ rows: [{}] }));
  const cfg   = cfgRows[0] || {};
  const disc  = parseFloat(cfg.sgp_discount_pct ?? 3);
  const bThr  = parseInt(cfg.bonus_threshold ?? 4);
  const bPct  = parseFloat(cfg.bonus_pct ?? 5);
  const taxP  = parseFloat(cfg.tax_pct ?? 7.5);

  const odds = selections.map(s => parseFloat(s.odd) || 1);
  const base = calcSGP(odds, disc);
  const n    = selections.length;
  const bonusPct  = n >= bThr ? bPct : 0;
  const combined  = parseFloat((base * (1 + bonusPct / 100)).toFixed(4));

  return res.json({ success: true, combinedOdds: combined, bonusPct, taxPct: taxP, rawOdds: base });
});

/* ══ POST /place ═════════════════════════════════════════════════════════ */
router.post('/place', optionalAuth, async (req, res) => {
  const { matchId, home, away, league, selections, combinedOdds, stake } = req.body;

  if (!Array.isArray(selections) || selections.length < 2) {
    return res.status(400).json({ success: false, message: 'At least 2 selections required.' });
  }
  if (!stake || isNaN(stake) || stake < 100) {
    return res.status(400).json({ success: false, message: 'Minimum stake is ₦100.' });
  }

  const { rows: cfgRows } = await query('SELECT * FROM betbuilder_config WHERE id=1').catch(() => ({ rows: [{}] }));
  const cfg = cfgRows[0] || {};
  if (!cfg.enabled) return res.status(403).json({ success: false, message: 'Bet Builder is currently disabled.' });
  if (stake < (cfg.min_stake ?? 100))    return res.status(400).json({ success: false, message: `Minimum stake is ₦${cfg.min_stake ?? 100}.` });
  if (stake > (cfg.max_stake ?? 100000)) return res.status(400).json({ success: false, message: `Maximum stake is ₦${cfg.max_stake ?? 100000}.` });

  const odds    = selections.map(s => parseFloat(s.odd) || 1);
  const disc    = parseFloat(cfg.sgp_discount_pct ?? 3);
  const base    = calcSGP(odds, disc);
  const bThr    = parseInt(cfg.bonus_threshold ?? 4);
  const bPct    = parseFloat(cfg.bonus_pct ?? 5);
  const bonusPct = selections.length >= bThr ? bPct : 0;
  const serverOdds = parseFloat((base * (1 + bonusPct / 100)).toFixed(4));

  const potentialWin = parseFloat((stake * serverOdds).toFixed(2));
  if (potentialWin > (cfg.max_payout ?? 5000000)) {
    return res.status(400).json({ success: false, message: `Maximum payout is ₦${(cfg.max_payout ?? 5000000).toLocaleString()}.` });
  }

  /* If user is authenticated, deduct balance and record bet */
  if (req.user) {
    try {
      const userId = req.user.id;

      /* Check balance */
      const { rows: balRows } = await query('SELECT balance FROM users WHERE id=? FOR UPDATE', [userId]);
      if (!balRows.length || parseFloat(balRows[0].balance) < stake) {
        return res.status(400).json({ success: false, message: 'Insufficient balance.' });
      }

      /* Deduct stake */
      await query('UPDATE users SET balance = balance - ? WHERE id=?', [stake, userId]);

      /* Insert bet */
      const { rows: betRows } = await query(`
        INSERT INTO bets (user_id, amount, total_odds, potential_win, status, bet_type, created_at)
        VALUES (?,?,?,?,'Pending','builder',NOW())`,
        [userId, stake, serverOdds, potentialWin]
      );
      const betId = betRows.insertId;

      /* Insert bet_selections rows */
      for (const s of selections) {
        await query(`
          INSERT INTO bet_selections (bet_id, match_id, home_team, away_team, league, market, odd)
          VALUES (?,?,?,?,?,?,?)`,
          [betId, matchId || '', home || '', away || '', league || '', s.label || s.marketId, parseFloat(s.odd)]
        );
      }

      /* New balance */
      const { rows: newBal } = await query('SELECT balance FROM users WHERE id=?', [userId]);

      return res.json({
        success: true, betId, combinedOdds: serverOdds, stake, potentialWin,
        balance: newBal[0]?.balance ?? null,
        message: 'Bet Builder placed successfully!',
      });
    } catch (e) {
      console.error('[betbuilder/place]', e.message);
      return res.status(500).json({ success: false, message: 'Failed to place bet. Please try again.' });
    }
  }

  /* Guest / unauthenticated — return simulated success (e.g., demo mode) */
  return res.json({
    success: true, betId: null,
    combinedOdds: serverOdds, stake, potentialWin,
    message: 'Bet placed (demo mode — log in to place real bets).',
    demo: true,
  });
});

/* ══ POST /save ══════════════════════════════════════════════════════════ */
router.post('/save', requireUser, async (req, res) => {
  const { matchId, matchData, selections, combinedOdds, name, isPublic } = req.body;
  if (!matchId || !Array.isArray(selections) || !selections.length) {
    return res.status(400).json({ success: false, message: 'matchId and selections required.' });
  }

  const shareCode = crypto.randomBytes(5).toString('hex').toUpperCase(); /* e.g. A1B2C3D4E5 */
  try {
    const { rows } = await query(`
      INSERT INTO bet_builders (user_id, match_id, match_data, selections, combined_odds, name, share_code, is_public)
      VALUES (?,?,?,?,?,?,?,?)`,
      [
        req.user.id, matchId,
        JSON.stringify(matchData || {}),
        JSON.stringify(selections),
        combinedOdds || 1.00,
        name || null,
        shareCode,
        isPublic ? 1 : 0,
      ]
    );
    return res.json({ success: true, id: rows.insertId, shareCode });
  } catch (e) {
    console.error('[betbuilder/save]', e.message);
    return res.status(500).json({ success: false, message: 'Could not save builder.' });
  }
});

/* ══ GET /load/:code ═════════════════════════════════════════════════════ */
router.get('/load/:code', async (req, res) => {
  const code = (req.params.code || '').toUpperCase().slice(0, 20);
  try {
    const { rows } = await query(
      'SELECT * FROM bet_builders WHERE share_code=? AND is_public=1 LIMIT 1',
      [code]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Builder not found.' });

    await query('UPDATE bet_builders SET times_viewed=times_viewed+1 WHERE id=?', [rows[0].id]).catch(() => {});

    const b = rows[0];
    return res.json({
      success: true,
      builder: {
        id:           b.id,
        matchId:      b.match_id,
        matchData:    typeof b.match_data   === 'string' ? JSON.parse(b.match_data)   : b.match_data,
        selections:   typeof b.selections   === 'string' ? JSON.parse(b.selections)   : b.selections,
        combinedOdds: parseFloat(b.combined_odds),
        shareCode:    b.share_code,
        timesViewed:  b.times_viewed,
        timesUsed:    b.times_used,
      },
    });
  } catch (e) {
    return res.status(500).json({ success: false, message: 'Error loading builder.' });
  }
});

/* ══ GET /popular ════════════════════════════════════════════════════════ */
router.get('/popular', async (_req, res) => {
  try {
    const { rows } = await query(`
      SELECT bb.id, bb.match_id, bb.match_data, bb.selections, bb.combined_odds,
             bb.share_code, bb.times_used, bb.times_viewed, bb.created_at
      FROM bet_builders bb
      WHERE bb.is_public=1
      ORDER BY bb.times_used DESC, bb.times_viewed DESC, bb.created_at DESC
      LIMIT 10`);
    return res.json({
      success: true,
      builders: rows.map(b => ({
        id:           b.id,
        matchId:      b.match_id,
        matchData:    typeof b.match_data === 'string' ? JSON.parse(b.match_data) : b.match_data,
        selections:   typeof b.selections === 'string' ? JSON.parse(b.selections) : b.selections,
        combinedOdds: parseFloat(b.combined_odds),
        shareCode:    b.share_code,
        timesUsed:    b.times_used,
        timesViewed:  b.times_viewed,
      })),
    });
  } catch (_) {
    return res.json({ success: true, builders: [] });
  }
});

/* ══ GET /my — user's saved builders ════════════════════════════════════ */
router.get('/my', requireUser, async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM bet_builders WHERE user_id=? ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );
    return res.json({
      success: true,
      builders: rows.map(b => ({
        id:           b.id,
        matchId:      b.match_id,
        matchData:    typeof b.match_data === 'string' ? JSON.parse(b.match_data) : b.match_data,
        selections:   typeof b.selections === 'string' ? JSON.parse(b.selections) : b.selections,
        combinedOdds: parseFloat(b.combined_odds),
        shareCode:    b.share_code,
        isPublic:     !!b.is_public,
        timesUsed:    b.times_used,
        createdAt:    b.created_at,
      })),
    });
  } catch (e) {
    return res.status(500).json({ success: false, message: 'Could not load builders.' });
  }
});

/* ══ DELETE /my/:id ══════════════════════════════════════════════════════ */
router.delete('/my/:id', requireUser, async (req, res) => {
  try {
    await query('DELETE FROM bet_builders WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
    return res.json({ success: true });
  } catch (_) {
    return res.status(500).json({ success: false, message: 'Delete failed.' });
  }
});

/* ══ ADMIN ROUTES ════════════════════════════════════════════════════════ */

/* GET /admin/config */
router.get('/admin/config', requireAdmin, async (_req, res) => {
  try {
    const { rows } = await query('SELECT * FROM betbuilder_config WHERE id=1 LIMIT 1');
    return res.json({ success: true, config: rows[0] || {} });
  } catch (_) {
    return res.status(500).json({ success: false, message: 'Could not read config.' });
  }
});

/* PUT /admin/config */
router.put('/admin/config', requireAdmin, async (req, res) => {
  const fields = [
    'enabled','max_selections','min_selections','min_stake','max_stake',
    'max_payout','sgp_discount_pct','bonus_threshold','bonus_pct','tax_pct',
  ];
  const updates = [];
  const values  = [];
  fields.forEach(f => {
    if (req.body[f] !== undefined) {
      updates.push(`${f}=?`);
      values.push(req.body[f]);
    }
  });
  if (req.body.available_markets !== undefined) {
    updates.push('available_markets=?');
    values.push(JSON.stringify(req.body.available_markets));
  }
  if (!updates.length) return res.status(400).json({ success: false, message: 'No fields to update.' });

  try {
    await query(`UPDATE betbuilder_config SET ${updates.join(',')} WHERE id=1`, values);
    const { rows } = await query('SELECT * FROM betbuilder_config WHERE id=1');
    return res.json({ success: true, config: rows[0] });
  } catch (e) {
    return res.status(500).json({ success: false, message: 'Config update failed.' });
  }
});

/* GET /admin/builders */
router.get('/admin/builders', requireAdmin, async (req, res) => {
  const page  = parseInt(req.query.page  || 1);
  const limit = parseInt(req.query.limit || 20);
  const off   = (page - 1) * limit;
  try {
    const { rows }  = await query('SELECT * FROM bet_builders ORDER BY created_at DESC LIMIT ? OFFSET ?', [limit, off]);
    const { rows: cnt } = await query('SELECT COUNT(*) AS total FROM bet_builders');
    return res.json({ success: true, builders: rows, total: cnt[0].total, page, limit });
  } catch (_) {
    return res.status(500).json({ success: false, message: 'Could not load builders.' });
  }
});

/* PUT /admin/builders/:id/status */
router.put('/admin/builders/:id/status', requireAdmin, async (req, res) => {
  const { isPublic } = req.body;
  try {
    await query('UPDATE bet_builders SET is_public=? WHERE id=?', [isPublic ? 1 : 0, req.params.id]);
    return res.json({ success: true });
  } catch (_) {
    return res.status(500).json({ success: false, message: 'Update failed.' });
  }
});

export default router;
