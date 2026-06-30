import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { query, withTransaction } from '../db.js';
import {
  sendWithdrawalApprovedEmail,
  sendWithdrawalRejectedEmail,
} from '../utils/email.js';

const __filename_admin = fileURLToPath(import.meta.url);
const __dirname_admin  = path.dirname(__filename_admin);

/* ── Logo upload setup ───────────────────────────────────────────── */
const LOGO_DIR = path.join(__dirname_admin, '../../../uploads/logos');
if (!fs.existsSync(LOGO_DIR)) fs.mkdirSync(LOGO_DIR, { recursive: true });

const logoStorage = multer.diskStorage({
  destination: LOGO_DIR,
  filename: (_req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase() || '.png';
    cb(null, `logo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});
const logoUpload = multer({
  storage: logoStorage,
  limits:  { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /^image\/(jpeg|png|webp|gif|svg\+xml)$/.test(file.mimetype);
    cb(ok ? null : new Error('Only image files allowed.'), ok);
  },
});

/* ── Admin action logger ─────────────────────────────────────────── */
async function adminLog(adminEmail, action, entity, entityId, details, req) {
  try {
    const ip  = req ? (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || null) : null;
    const ua  = req ? (req.headers['user-agent']?.slice(0, 250) || null) : null;
    const safe = details ? JSON.stringify(details, (_k, v) =>
      /* Redact any key containing 'password', 'secret', 'token', 'hash' */
      /password|secret|token|hash/i.test(String(_k)) ? '[REDACTED]' : v
    ) : null;
    await query(
      `INSERT INTO admin_logs (admin_email, action, entity, entity_id, details, ip_address, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [adminEmail || null, action, entity || null, entityId || null, safe, ip, ua]
    );
  } catch (_) { /* non-fatal */ }
}

const router = express.Router();

/* ── Auto-create / migrate tables at startup ───────────────────────── */
(async () => {
  /* result column on matches */
  try { await query("ALTER TABLE matches ADD COLUMN result VARCHAR(50) DEFAULT NULL"); } catch (_) {}

  /* settlement_logs — audit trail for every match settlement */
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS settlement_logs (
        id            INT AUTO_INCREMENT PRIMARY KEY,
        match_id      VARCHAR(100)  NOT NULL,
        home          VARCHAR(100),
        away          VARCHAR(100),
        league        VARCHAR(100),
        result        VARCHAR(50)   NOT NULL,
        admin_email   VARCHAR(255),
        won_bets      INT           DEFAULT 0,
        lost_bets     INT           DEFAULT 0,
        pending_bets  INT           DEFAULT 0,
        total_payout  DECIMAL(14,2) DEFAULT 0,
        settled_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_match (match_id),
        INDEX idx_time  (settled_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
  } catch (_) {}

  /* notifications — extra columns if table was created without them */
  try { await query("ALTER TABLE notifications ADD COLUMN type VARCHAR(50) DEFAULT 'info'");    } catch (_) {}
  try { await query("ALTER TABLE notifications ADD COLUMN bet_ref VARCHAR(100)");               } catch (_) {}
  try { await query("ALTER TABLE notifications ADD COLUMN match_id VARCHAR(100)");              } catch (_) {}
  try { await query("ALTER TABLE notifications ADD COLUMN amount DECIMAL(14,2) DEFAULT NULL");  } catch (_) {}

  /* ensure notifications table exists at all */
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id         INT AUTO_INCREMENT PRIMARY KEY,
        user_id    INT          NOT NULL,
        type       VARCHAR(50)  NOT NULL DEFAULT 'info',
        message    TEXT         NOT NULL,
        bet_ref    VARCHAR(100),
        match_id   VARCHAR(100),
        amount     DECIMAL(14,2),
        is_read    TINYINT(1)   NOT NULL DEFAULT 0,
        created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user   (user_id),
        INDEX idx_unread (user_id, is_read)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
  } catch (_) {}
})();

/* ─────────────────────────────────────────────────────────────────────
 * requireAdmin — JWT middleware for all /api/admin/* routes
 * ────────────────────────────────────────────────────────────────────*/
function requireAdmin(req, res, next) {
  const raw   = req.headers.authorization || '';
  const token = raw.startsWith('Bearer ') ? raw.slice(7) : '';
  if (!token)
    return res.status(401).json({ success: false, message: 'Admin authentication required.' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      issuer:   'betpro',
      audience: 'betpro-admin',
    });
    if (payload.role !== 'admin')
      return res.status(403).json({ success: false, message: 'Admin access denied.' });
    req.admin = payload;
    next();
  } catch (err) {
    const msg = err.name === 'TokenExpiredError'
      ? 'Admin session expired. Please log in again.'
      : 'Invalid or expired admin token.';
    return res.status(401).json({ success: false, message: msg });
  }
}

/* ──────────────────────────────────────────────────────────────────────
 * POST /api/admin/login
 * ─────────────────────────────────────────────────────────────────────*/
router.post('/admin/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password are required.' });

    const adminEmail    = (process.env.ADMIN_EMAIL || 'admin@betpro.com').toLowerCase();
    /* No hardcoded fallback — ADMIN_PASSWORD is loaded from .env only and is
       guaranteed present by the REQUIRED_ENV check at server startup. */
    const adminPassword = process.env.ADMIN_PASSWORD || '';

    if (email.trim().toLowerCase() !== adminEmail)
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    /* Always bcrypt — never plaintext comparison */
    if (!adminPassword.startsWith('$2')) {
      console.error('[admin/login] ADMIN_PASSWORD must be a bcrypt hash. Run: node -e "require(\'bcryptjs\').hash(\'YourPassword\',12).then(console.log)"');
      return res.status(500).json({ success: false, message: 'Server misconfiguration — contact administrator.' });
    }
    const valid = await bcrypt.compare(String(password), adminPassword);

    if (!valid)
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    const token = jwt.sign(
      { role: 'admin', email: adminEmail, iat: Math.floor(Date.now() / 1000) },
      process.env.JWT_SECRET,
      { expiresIn: '12h', issuer: 'betpro', audience: 'betpro-admin' }
    );

    await adminLog(adminEmail, 'admin_login', 'session', null, { ip: req.headers['x-forwarded-for'] || req.socket?.remoteAddress }, req);

    return res.json({ success: true, token, email: adminEmail });
  } catch (err) {
    console.error('[admin/login]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ──────────────────────────────────────────────────────────────────────
 * GET /api/admin/stats
 * ─────────────────────────────────────────────────────────────────────*/
router.get('/admin/stats', requireAdmin, async (_req, res) => {
  try {
    const safe = (p) => p.catch(() => ({ rows: [{}] }));

    const [
      usersRow, activeRow, matchesRow, betsRow, pendingBetsRow,
      depApproved, wdApproved, pendingDep, pendingWd,
    ] = await Promise.all([
      safe(query('SELECT COUNT(*) AS cnt FROM users')),
      safe(query("SELECT COUNT(*) AS cnt FROM users WHERE status = 'active'")),
      safe(query('SELECT COUNT(*) AS cnt FROM matches')),
      safe(query('SELECT COUNT(*) AS cnt FROM bets')),
      safe(query("SELECT COUNT(*) AS cnt FROM bets WHERE result = 'Pending'")),
      safe(query("SELECT COALESCE(SUM(amount),0) AS total FROM deposits WHERE status='approved'")),
      safe(query("SELECT COALESCE(SUM(amount),0) AS total FROM withdrawals WHERE status='approved'")),
      safe(query("SELECT COUNT(*) AS cnt FROM deposits WHERE status='pending'")),
      safe(query("SELECT COUNT(*) AS cnt FROM withdrawals WHERE status='pending'")),
    ]);

    const totalDeposits    = Number(depApproved.rows[0]?.total    || 0);
    const totalWithdrawals = Number(wdApproved.rows[0]?.total     || 0);

    return res.json({
      success: true,
      stats: {
        totalUsers:         Number(usersRow.rows[0]?.cnt         || 0),
        activeUsers:        Number(activeRow.rows[0]?.cnt        || 0),
        totalMatches:       Number(matchesRow.rows[0]?.cnt       || 0),
        totalBets:          Number(betsRow.rows[0]?.cnt          || 0),
        pendingBets:        Number(pendingBetsRow.rows[0]?.cnt   || 0),
        totalDeposits,
        totalWithdrawals,
        totalRevenue:       parseFloat((totalDeposits - totalWithdrawals).toFixed(2)),
        pendingDeposits:    Number(pendingDep.rows[0]?.cnt       || 0),
        pendingWithdrawals: Number(pendingWd.rows[0]?.cnt        || 0),
      },
    });
  } catch (err) {
    console.error('[admin/stats]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ──────────────────────────────────────────────────────────────────────
 * GET /api/admin/charts
 * ─────────────────────────────────────────────────────────────────────*/
router.get('/admin/charts', requireAdmin, async (_req, res) => {
  try {
    const [stakeRows, txRows] = await Promise.all([
      query(`SELECT DATE(created_at) AS day, SUM(stake) AS amount
             FROM bets WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
             GROUP BY DATE(created_at) ORDER BY day`),
      query(`SELECT type, DATE(created_at) AS day, SUM(amount) AS total
             FROM transactions
             WHERE status IN ('Completed','completed')
               AND type IN ('Deposit','Withdrawal')
               AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
             GROUP BY type, DATE(created_at) ORDER BY day`),
    ]);

    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      days.push(d.toISOString().slice(0, 10));
    }

    const stakeMap = {};
    stakeRows.rows.forEach(r => { stakeMap[new Date(r.day).toISOString().slice(0, 10)] = Number(r.amount); });

    const depMap = {}; const wdMap = {};
    txRows.rows.forEach(r => {
      const k = new Date(r.day).toISOString().slice(0, 10);
      if (r.type === 'Deposit')    depMap[k] = Number(r.total);
      if (r.type === 'Withdrawal') wdMap[k]  = Number(r.total);
    });

    return res.json({
      success: true,
      labels:      days.map(d => d.slice(5)),
      stakes:      days.map(d => stakeMap[d]  || 0),
      deposits:    days.map(d => depMap[d]    || 0),
      withdrawals: days.map(d => wdMap[d]     || 0),
    });
  } catch (err) {
    console.error('[admin/charts]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ══════════════════════════════════════════════════════════════════════
 *  USERS
 * ═════════════════════════════════════════════════════════════════════*/

router.get('/admin/users', requireAdmin, async (req, res) => {
  try {
    const q = req.query.search ? `%${req.query.search}%` : null;
    const sql = q
      ? `SELECT id, full_name, email, phone, balance, status, created_at FROM users
         WHERE full_name LIKE ? OR email LIKE ? ORDER BY created_at DESC`
      : `SELECT id, full_name, email, phone, balance, status, created_at FROM users ORDER BY created_at DESC`;
    const result = await query(sql, q ? [q, q] : []);
    return res.json({ success: true, users: result.rows.map(u => ({ ...u, balance: Number(u.balance) })) });
  } catch (err) {
    console.error('[admin/users]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

router.patch('/admin/users/:id/status', requireAdmin, async (req, res) => {
  try {
    const id     = Number(req.params.id);
    const status = req.body?.status;
    if (!['active', 'suspended'].includes(status))
      return res.status(400).json({ success: false, message: 'Status must be active or suspended.' });
    await query('UPDATE users SET status = ? WHERE id = ?', [status, id]);
    return res.json({ success: true, message: `User ${status === 'active' ? 'activated' : 'suspended'}.` });
  } catch (err) {
    console.error('[admin/users/status]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ══════════════════════════════════════════════════════════════════════
 *  MATCHES
 * ═════════════════════════════════════════════════════════════════════*/

/* Legacy match routes replaced by Match Management System at bottom of file */

/* ══════════════════════════════════════════════════════════════════════
 *  MATCH SETTLEMENT
 *
 *  PUT /api/admin/matches/:id/result
 *
 *  Accepted result values (two formats supported):
 *    Preferred : 'home' | 'draw' | 'away'
 *    Legacy    : 'home_win' | 'draw' | 'away_win'
 *
 *  Finding affected bets (dual strategy):
 *    1. bet_selections JOIN  — reliable for bets placed with the current
 *       bets.js (stores one row per selection with match_id VARCHAR).
 *    2. JSON_SEARCH on bets.selections blob — handles old bets that were
 *       placed before bet_selections table existed; searches both
 *       camelCase (matchId) and snake_case (match_id) keys.
 *
 *  Evaluation logic per bet:
 *    • If ANY selection is Lost  → whole bet = Lost (no payout)
 *    • If ALL selections are Won → whole bet = Won  (credit wallet)
 *    • Otherwise (some Pending)  → multi-leg acca, leave Pending
 *
 *  Idempotency: 409 if match.result is already set.
 *  Atomicity  : all DB writes (balance, bets, transactions, notifications,
 *               audit log) inside a single withTransaction call.
 * ═════════════════════════════════════════════════════════════════════*/

/* Maps any accepted result string → canonical market key ('home'/'draw'/'away') */
const RESULT_NORM = {
  home_win: 'home', home:  'home',
  draw:     'draw',
  away_win: 'away', away:  'away',
};
const RESULT_LABEL = { home: 'Home Win', draw: 'Draw', away: 'Away Win' };

router.put('/admin/matches/:id/result', requireAdmin, async (req, res) => {
  try {
    const matchId      = req.params.id;
    const rawResult    = req.body?.result;
    const adminEmail   = req.admin?.email || 'admin';
    const winningMarket = RESULT_NORM[rawResult]; /* 'home' | 'draw' | 'away' */

    if (!winningMarket)
      return res.status(400).json({
        success: false,
        message: 'result must be: home, draw, or away  (legacy: home_win, away_win also accepted).',
      });

    /* ── Fetch match — abort early if not found or already settled ── */
    const mRow = await query('SELECT * FROM matches WHERE id = ?', [matchId]);
    if (!mRow.rows[0])
      return res.status(404).json({ success: false, message: 'Match not found.' });
    const match = mRow.rows[0];

    if (match.result) {
      /* map stored value back to human-readable if possible */
      const stored = RESULT_LABEL[RESULT_NORM[match.result] ?? ''] || match.result;
      return res.status(409).json({
        success: false,
        message: `Match already settled (${stored}). Cannot settle the same match twice.`,
      });
    }

    const matchLabel = `${match.home} vs ${match.away}`;
    const matchIdStr = String(matchId);

    /* ── Find all Pending bets that include a selection for this match ──
     * Strategy 1: bet_selections JOIN (new bets — most reliable).
     * Strategy 2: JSON_SEARCH on the blob (old bets — string IDs only).
     * UNION + DISTINCT ensures each bet appears once even if both match. */
    const betsRes = await query(`
      SELECT DISTINCT b.id, b.user_id, b.ref, b.stake,
                      b.total_odds, b.potential_win, b.bet_type, b.selections
      FROM bets b
      WHERE b.result = 'Pending'
      AND (
        EXISTS (
          SELECT 1 FROM bet_selections bs
          WHERE bs.bet_id  = b.id
            AND bs.match_id = ?
            AND bs.result   = 'Pending'
        )
        OR JSON_SEARCH(b.selections, 'one', ?, NULL, '$[*].matchId')   IS NOT NULL
        OR JSON_SEARCH(b.selections, 'one', ?, NULL, '$[*].match_id')  IS NOT NULL
      )
    `, [matchIdStr, matchIdStr, matchIdStr]);

    const stats = {
      total: betsRes.rows.length,
      won: 0, lost: 0, stillPending: 0, payout: 0,
    };
    const pendingNotifs = []; /* collect first, batch-insert inside txn */

    /* ── Single atomic transaction ─────────────────────────────────── */
    await withTransaction(async (conn) => {

      /* 1. Mark match as settled (live = 0, result = winning side) */
      await conn.query(
        'UPDATE matches SET result = ?, live = 0 WHERE id = ?',
        [winningMarket, matchId]
      );

      /* 2. Bulk-update bet_selections rows for this match.
       *    market column stores 'home'/'draw'/'away' — same as winningMarket. */
      await conn.query(`
        UPDATE bet_selections
        SET result = CASE WHEN market = ? THEN 'Won' ELSE 'Lost' END
        WHERE match_id = ? AND result = 'Pending'
      `, [winningMarket, matchIdStr]);

      /* 3. Process each affected bet */
      for (const bet of betsRes.rows) {

        /* ─── Update the JSON blob ─── */
        let sels = bet.selections;
        if (typeof sels === 'string') { try { sels = JSON.parse(sels); } catch (_) { sels = []; } }
        if (!Array.isArray(sels)) sels = [];

        sels = sels.map(sel => {
          /* handle both camelCase (matchId) and snake_case (match_id) */
          const selMatchId = String(sel.matchId ?? sel.match_id ?? '');
          if (selMatchId !== matchIdStr) return sel;
          return {
            ...sel,
            settled_result: sel.market === winningMarket ? 'won' : 'lost',
          };
        });

        /* ─── Evaluate bet outcome ───────────────────────────────────
         * Prefer bet_selections rows (accurate for multi-leg accas).
         * Fall back to the JSON blob for old bets without those rows. */
        const [bsRows] = await conn.query(
          'SELECT result FROM bet_selections WHERE bet_id = ?',
          [bet.id]
        );

        let hasLost, hasPending;
        if (bsRows.length > 0) {
          /* new bets — use normalised bet_selections table */
          hasLost    = bsRows.some(r => r.result === 'Lost');
          hasPending = bsRows.some(r => r.result === 'Pending');
        } else {
          /* old bets — derive from JSON blob annotations */
          hasLost    = sels.some(s => s.settled_result === 'lost');
          hasPending = sels.some(s => !s.settled_result);
        }

        const selsJson = JSON.stringify(sels);

        if (hasLost) {
          /* ── Bet Lost ─────────────────────────────────────────────── */
          await conn.query(
            "UPDATE bets SET result = 'Lost', selections = ? WHERE id = ?",
            [selsJson, bet.id]
          );
          stats.lost++;
          pendingNotifs.push([
            bet.user_id,
            'bet_lost',
            `Your bet (Ref: ${bet.ref}) on ${matchLabel} has lost. Result: ${RESULT_LABEL[winningMarket]}.`,
            bet.ref,
            matchIdStr,
            null,
          ]);

        } else if (!hasPending) {
          /* ── Bet Won — credit wallet ──────────────────────────────── */
          const winnings = parseFloat(
            (Number(bet.stake) * Number(bet.total_odds)).toFixed(2)
          );

          await conn.query(
            "UPDATE bets SET result = 'Won', selections = ? WHERE id = ?",
            [selsJson, bet.id]
          );
          await conn.query(
            'UPDATE users SET balance = balance + ? WHERE id = ?',
            [winnings, bet.user_id]
          );
          await conn.query(
            `INSERT INTO transactions (user_id, type, amount, status, ref)
             VALUES (?, 'win', ?, 'completed', ?)`,
            [bet.user_id, winnings, `WIN-${bet.ref}`]
          );

          stats.won++;
          stats.payout = parseFloat((stats.payout + winnings).toFixed(2));
          pendingNotifs.push([
            bet.user_id,
            'bet_won',
            `Congratulations! Your bet (Ref: ${bet.ref}) on ${matchLabel} WON! ₦${winnings.toFixed(2)} has been credited to your wallet.`,
            bet.ref,
            matchIdStr,
            winnings,
          ]);

        } else {
          /* ── Multi-leg acca: some legs still pending ─────────────── */
          await conn.query(
            'UPDATE bets SET selections = ? WHERE id = ?',
            [selsJson, bet.id]
          );
          stats.stillPending++;
        }
      }

      /* 4. Batch-insert notifications (non-fatal on schema mismatch) */
      for (const n of pendingNotifs) {
        try {
          await conn.query(
            `INSERT INTO notifications (user_id, type, message, bet_ref, match_id, amount)
             VALUES (?, ?, ?, ?, ?, ?)`,
            n
          );
        } catch (_) { /* extra columns might not exist on older installs */ }
      }

      /* 5. Audit log */
      await conn.query(
        `INSERT INTO settlement_logs
           (match_id, home, away, league, result, admin_email,
            won_bets, lost_bets, pending_bets, total_payout)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          matchIdStr, match.home, match.away, match.league,
          winningMarket, adminEmail,
          stats.won, stats.lost, stats.stillPending, stats.payout,
        ]
      );
    });

    return res.json({
      success: true,
      message: `${matchLabel} settled: ${RESULT_LABEL[winningMarket]}. ` +
               `${stats.won} won, ${stats.lost} lost, ${stats.stillPending} still pending.`,
      matchId,
      result:       winningMarket,
      resultLabel:  RESULT_LABEL[winningMarket],
      matchLabel,
      stats,
    });

  } catch (err) {
    console.error('[admin/settle]', err.message);
    return res.status(500).json({ success: false, message: 'Server error during settlement.' });
  }
});

/* ──────────────────────────────────────────────────────────────────────
 * GET /api/admin/settlements — Audit log of all past settlements
 * ─────────────────────────────────────────────────────────────────────*/
router.get('/admin/settlements', requireAdmin, async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 100, 500);
    const result = await query(
      `SELECT id, match_id, home, away, league, result,
              admin_email, won_bets, lost_bets, pending_bets,
              total_payout, settled_at
       FROM settlement_logs
       ORDER BY settled_at DESC
       LIMIT ?`,
      [limit]
    );
    return res.json({
      success: true,
      settlements: result.rows.map(r => ({
        ...r,
        total_payout:  Number(r.total_payout),
        resultLabel:   RESULT_LABEL[r.result] || r.result,
      })),
    });
  } catch (err) {
    console.error('[admin/settlements]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ══════════════════════════════════════════════════════════════════════
 *  BETS
 * ═════════════════════════════════════════════════════════════════════*/

router.get('/admin/bets', requireAdmin, async (req, res) => {
  try {
    const { status, search } = req.query;
    const where = [];
    const params = [];

    if (status && status !== 'all') { where.push('b.result = ?'); params.push(status); }
    if (search) {
      where.push('(u.full_name LIKE ? OR u.email LIKE ? OR b.ref LIKE ?)');
      const q = `%${search}%`;
      params.push(q, q, q);
    }

    const sql = `SELECT b.id, b.ref, b.stake, b.total_odds, b.potential_win,
                        b.result, b.selections, b.created_at,
                        u.id AS user_id, u.full_name, u.email
                 FROM bets b JOIN users u ON u.id = b.user_id
                 ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
                 ORDER BY b.created_at DESC LIMIT 500`;

    const result = await query(sql, params);
    const bets = result.rows.map(row => {
      let sels = row.selections;
      if (typeof sels === 'string') { try { sels = JSON.parse(sels); } catch(_) { sels = []; } }
      return { ...row, selections: sels, stake: Number(row.stake), total_odds: Number(row.total_odds), potential_win: Number(row.potential_win) };
    });
    return res.json({ success: true, bets });
  } catch (err) {
    console.error('[admin/bets]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ══════════════════════════════════════════════════════════════════════
 *  DEPOSITS
 * ═════════════════════════════════════════════════════════════════════*/

router.get('/admin/deposits', requireAdmin, async (req, res) => {
  try {
    const { status } = req.query;
    const sql = (status && status !== 'all')
      ? `SELECT d.*, u.full_name, u.email FROM deposits d JOIN users u ON u.id=d.user_id WHERE d.status=? ORDER BY d.created_at DESC`
      : `SELECT d.*, u.full_name, u.email FROM deposits d JOIN users u ON u.id=d.user_id ORDER BY d.created_at DESC`;
    const result = await query(sql, (status && status !== 'all') ? [status] : []);
    return res.json({ success: true, deposits: result.rows });
  } catch (err) {
    console.error('[admin/deposits]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

router.post('/admin/deposits/:id/approve', requireAdmin, async (req, res) => {
  try {
    const id  = Number(req.params.id);
    const row = await query('SELECT * FROM deposits WHERE id = ?', [id]);
    const dep = row.rows[0];
    if (!dep) return res.status(404).json({ success: false, message: 'Deposit not found.' });
    if (dep.status !== 'pending') return res.status(409).json({ success: false, message: `Deposit already ${dep.status}.` });

    const ref = dep.reference || `DEP-${id}-${Date.now().toString(36).toUpperCase()}`;
    await withTransaction(async (conn) => {
      await conn.query('UPDATE users SET balance = balance + ? WHERE id = ?', [dep.amount, dep.user_id]);
      await conn.query("UPDATE deposits SET status='approved' WHERE id=?", [id]);
      await conn.query(
        "INSERT INTO transactions (user_id, type, amount, status, ref) VALUES (?, 'Deposit', ?, 'Completed', ?)",
        [dep.user_id, dep.amount, ref]
      );
    });
    const amt = '₦' + Number(dep.amount).toLocaleString('en-NG', { minimumFractionDigits: 2 });
    await query('INSERT INTO notifications (user_id, message) VALUES (?, ?)', [
      dep.user_id,
      `Your deposit of ${amt} (Ref: ${ref}) has been approved. Your wallet has been credited.`,
    ]).catch(e => console.error('[notify deposit approve]', e.message));
    return res.json({ success: true, message: 'Deposit approved. Balance credited.' });
  } catch (err) {
    console.error('[admin/deposits/approve]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

router.post('/admin/deposits/:id/reject', requireAdmin, async (req, res) => {
  try {
    const id  = Number(req.params.id);
    const row = await query('SELECT * FROM deposits WHERE id = ?', [id]);
    const dep = row.rows[0];
    if (!dep) return res.status(404).json({ success: false, message: 'Deposit not found.' });
    if (dep.status !== 'pending') return res.status(409).json({ success: false, message: `Deposit already ${dep.status}.` });
    const admin_note = String(req.body?.reason || '').trim() || null;
    await query("UPDATE deposits SET status='rejected', admin_note=? WHERE id=?", [admin_note, id]);
    const ref = dep.reference || `DEP-${id}`;
    const amt = '₦' + Number(dep.amount).toLocaleString('en-NG', { minimumFractionDigits: 2 });
    const reason = admin_note ? ` Reason: ${admin_note}.` : ' Please contact support for details.';
    await query('INSERT INTO notifications (user_id, message) VALUES (?, ?)', [
      dep.user_id,
      `Your deposit request of ${amt} (Ref: ${ref}) was declined.${reason}`,
    ]).catch(e => console.error('[notify deposit reject]', e.message));
    return res.json({ success: true, message: 'Deposit rejected.' });
  } catch (err) {
    console.error('[admin/deposits/reject]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ══════════════════════════════════════════════════════════════════════
 *  WITHDRAWALS
 * ═════════════════════════════════════════════════════════════════════*/

router.get('/admin/withdrawals', requireAdmin, async (req, res) => {
  try {
    const { status } = req.query;
    const sql = (status && status !== 'all')
      ? `SELECT w.*, u.full_name, u.email, u.balance AS user_balance FROM withdrawals w JOIN users u ON u.id=w.user_id WHERE w.status=? ORDER BY w.created_at DESC`
      : `SELECT w.*, u.full_name, u.email, u.balance AS user_balance FROM withdrawals w JOIN users u ON u.id=w.user_id ORDER BY w.created_at DESC`;
    const result = await query(sql, (status && status !== 'all') ? [status] : []);
    return res.json({ success: true, withdrawals: result.rows });
  } catch (err) {
    console.error('[admin/withdrawals]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

router.post('/admin/withdrawals/:id/approve', requireAdmin, async (req, res) => {
  try {
    const id  = Number(req.params.id);
    const row = await query('SELECT * FROM withdrawals WHERE id = ?', [id]);
    const wd  = row.rows[0];
    if (!wd) return res.status(404).json({ success: false, message: 'Withdrawal not found.' });
    if (wd.status !== 'pending') return res.status(409).json({ success: false, message: `Withdrawal already ${wd.status}.` });

    const balRow = await query('SELECT balance FROM users WHERE id = ?', [wd.user_id]);
    const bal = Number(balRow.rows[0]?.balance || 0);
    if (bal < wd.amount)
      return res.status(400).json({ success: false, message: `User balance ₦${bal.toFixed(2)} is less than withdrawal amount.` });

    const ref = wd.reference || `WDR-${id}-${Date.now().toString(36).toUpperCase()}`;
    await withTransaction(async (conn) => {
      await conn.query('UPDATE users SET balance = balance - ? WHERE id = ?', [wd.amount, wd.user_id]);
      await conn.query("UPDATE withdrawals SET status='approved' WHERE id=?", [id]);
      await conn.query(
        "INSERT INTO transactions (user_id, type, amount, status, ref) VALUES (?, 'Withdrawal', ?, 'Completed', ?)",
        [wd.user_id, wd.amount, ref]
      );
    });
    const amt = '₦' + Number(wd.amount).toLocaleString('en-NG', { minimumFractionDigits: 2 });
    await query('INSERT INTO notifications (user_id, message) VALUES (?, ?)', [
      wd.user_id,
      `Your withdrawal of ${amt} to ${wd.bank_name} (Ref: ${ref}) has been approved and is being processed.`,
    ]).catch(e => console.error('[notify withdrawal approve]', e.message));
    /* email — non-fatal */
    const userRow = await query('SELECT email, full_name FROM users WHERE id = ?', [wd.user_id]);
    if (userRow.rows[0]) {
      sendWithdrawalApprovedEmail({
        to:             userRow.rows[0].email,
        full_name:      userRow.rows[0].full_name || 'Customer',
        amount:         wd.amount,
        reference:      ref,
        bank_name:      wd.bank_name,
        account_number: wd.account_number,
        account_name:   wd.account_name,
      }).catch(e => console.error('[email withdrawal approve]', e.message));
    }
    return res.json({ success: true, message: 'Withdrawal approved. Balance deducted.' });
  } catch (err) {
    console.error('[admin/withdrawals/approve]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

router.post('/admin/withdrawals/:id/reject', requireAdmin, async (req, res) => {
  try {
    const id  = Number(req.params.id);
    const row = await query('SELECT * FROM withdrawals WHERE id = ?', [id]);
    const wd  = row.rows[0];
    if (!wd) return res.status(404).json({ success: false, message: 'Withdrawal not found.' });
    if (wd.status !== 'pending') return res.status(409).json({ success: false, message: `Withdrawal already ${wd.status}.` });
    const admin_note = String(req.body?.reason || '').trim() || null;
    await query("UPDATE withdrawals SET status='rejected', admin_note=? WHERE id=?", [admin_note, id]);
    const ref = wd.reference || `WDR-${id}`;
    const amt = '₦' + Number(wd.amount).toLocaleString('en-NG', { minimumFractionDigits: 2 });
    const reason = admin_note ? ` Reason: ${admin_note}.` : ' Please contact support for details.';
    await query('INSERT INTO notifications (user_id, message) VALUES (?, ?)', [
      wd.user_id,
      `Your withdrawal request of ${amt} (Ref: ${ref}) was declined.${reason} No funds have been deducted.`,
    ]).catch(e => console.error('[notify withdrawal reject]', e.message));
    /* email — non-fatal */
    const userRow2 = await query('SELECT email, full_name FROM users WHERE id = ?', [wd.user_id]);
    if (userRow2.rows[0]) {
      sendWithdrawalRejectedEmail({
        to:        userRow2.rows[0].email,
        full_name: userRow2.rows[0].full_name || 'Customer',
        amount:    wd.amount,
        reference: ref,
        reason:    admin_note,
      }).catch(e => console.error('[email withdrawal reject]', e.message));
    }
    return res.json({ success: true, message: 'Withdrawal rejected.' });
  } catch (err) {
    console.error('[admin/withdrawals/reject]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ══════════════════════════════════════════════════════════════════════
 *  TRANSACTIONS
 * ═════════════════════════════════════════════════════════════════════*/

router.get('/admin/transactions', requireAdmin, async (req, res) => {
  try {
    const { type } = req.query;
    const where = (type && type !== 'all') ? 'WHERE t.type = ?' : '';
    const params = (type && type !== 'all') ? [type] : [];
    const result = await query(
      `SELECT t.id, t.type, t.amount, t.status, t.ref, t.created_at,
              u.full_name, u.email
       FROM transactions t JOIN users u ON u.id = t.user_id
       ${where} ORDER BY t.created_at DESC LIMIT 1000`,
      params
    );
    return res.json({ success: true, transactions: result.rows.map(r => ({ ...r, amount: Number(r.amount) })) });
  } catch (err) {
    console.error('[admin/transactions]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ══════════════════════════════════════════════════════════════════════
 *  REPORTS
 * ═════════════════════════════════════════════════════════════════════*/

router.get('/admin/reports', requireAdmin, async (_req, res) => {
  try {
    const [betStats, topUsers, dailyBets] = await Promise.all([
      query(`SELECT result, COUNT(*) AS cnt, COALESCE(SUM(stake),0) AS total_stake,
                    COALESCE(SUM(potential_win),0) AS total_potwin
             FROM bets GROUP BY result`),
      query(`SELECT u.id, u.full_name, u.email,
                    COUNT(b.id) AS bet_count, COALESCE(SUM(b.stake),0) AS total_staked
             FROM users u LEFT JOIN bets b ON b.user_id=u.id
             GROUP BY u.id ORDER BY total_staked DESC LIMIT 10`),
      query(`SELECT DATE(created_at) AS day, COUNT(*) AS cnt, SUM(stake) AS volume
             FROM bets WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)
             GROUP BY DATE(created_at) ORDER BY day`),
    ]);

    return res.json({
      success: true,
      betStats: betStats.rows,
      topUsers: topUsers.rows.map(u => ({ ...u, total_staked: Number(u.total_staked) })),
      dailyBets: dailyBets.rows,
    });
  } catch (err) {
    console.error('[admin/reports]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ══════════════════════════════════════════════════════════════════════
 *  PAYMENTS (gateway)
 * ═════════════════════════════════════════════════════════════════════*/

router.get('/admin/payments', requireAdmin, async (req, res) => {
  try {
    const { status, gateway, limit = 200 } = req.query;
    let sql = `SELECT p.id, p.gateway, p.reference, p.amount, p.currency,
                      p.status, p.gateway_status, p.processed_at, p.created_at,
                      u.full_name, u.email
               FROM payments p JOIN users u ON u.id = p.user_id
               WHERE 1=1`;
    const params = [];
    if (status  && status  !== 'all') { sql += ' AND p.status = ?';  params.push(status); }
    if (gateway && gateway !== 'all') { sql += ' AND p.gateway = ?'; params.push(gateway); }
    sql += ' ORDER BY p.created_at DESC LIMIT ?';
    params.push(Math.min(Number(limit) || 200, 500));

    const result = await query(sql, params);
    return res.json({
      success: true,
      payments: result.rows.map(r => ({ ...r, amount: Number(r.amount) })),
    });
  } catch (err) {
    console.error('[admin/payments]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ══════════════════════════════════════════════════════════════════════
 *  SYSTEM HEALTH  —  GET /api/admin/health
 * ═════════════════════════════════════════════════════════════════════*/
router.get('/admin/health', requireAdmin, async (_req, res) => {
  const started   = Date.now();
  const checkedAt = new Date().toISOString();
  const uptime    = Math.floor(process.uptime());
  const version   = process.env.npm_package_version || '1.0.0';

  const services = [];
  const logs     = [];
  const metrics  = {};

  services.push({
    name: 'Backend API', key: 'api', status: 'healthy',
    responseTime: Date.now() - started,
    message: 'API server is responding normally',
  });

  try {
    const t0   = Date.now();
    await query('SELECT 1');
    const dbMs = Date.now() - t0;
    metrics.dbResponseTime = dbMs;
    const slow = dbMs > 300;
    services.push({
      name: 'Database', key: 'database',
      status: slow ? 'warning' : 'healthy',
      responseTime: dbMs,
      message: slow ? `Slow response: ${dbMs}ms` : `Connected — ${dbMs}ms`,
    });
    if (slow) logs.push({ level: 'warn', service: 'Database', message: `Query latency ${dbMs}ms`, ts: checkedAt });
  } catch (err) {
    services.push({ name: 'Database', key: 'database', status: 'offline', message: err.message });
    logs.push({ level: 'error', service: 'Database', message: err.message, ts: checkedAt });
  }

  const jwtSet     = !!process.env.JWT_SECRET;
  const jwtDefault = process.env.JWT_SECRET === 'betpro_super_secret_key_change_me';
  services.push({
    name: 'Authentication', key: 'auth',
    status: (!jwtSet || jwtDefault) ? 'warning' : 'healthy',
    message: !jwtSet    ? 'JWT_SECRET is not configured'
           : jwtDefault ? 'JWT_SECRET is using the insecure default'
           : 'JWT configured',
  });

  try {
    const r   = await query('SELECT COUNT(*) AS cnt FROM users');
    metrics.totalUsers = Number(r.rows[0]?.cnt || 0);
    services.push({ name: 'Wallet Service', key: 'wallet', status: 'healthy', message: `${metrics.totalUsers} wallets active` });
  } catch (err) {
    services.push({ name: 'Wallet Service', key: 'wallet', status: 'offline', message: err.message });
  }

  try {
    const r = await query("SELECT COUNT(*) AS total, SUM(result='Pending') AS pending FROM bets");
    metrics.totalBets   = Number(r.rows[0]?.total   || 0);
    metrics.pendingBets = Number(r.rows[0]?.pending  || 0);
    services.push({ name: 'Bets Service', key: 'bets', status: 'healthy', message: `${metrics.totalBets} bets · ${metrics.pendingBets} pending` });
  } catch (err) {
    services.push({ name: 'Bets Service', key: 'bets', status: 'offline', message: err.message });
  }

  try {
    const r = await query("SELECT COUNT(*) AS total, SUM(live=1) AS active FROM matches WHERE result IS NULL");
    metrics.totalMatches  = Number(r.rows[0]?.total  || 0);
    metrics.activeMatches = Number(r.rows[0]?.active || 0);
    services.push({ name: 'Matches Service', key: 'matches', status: 'healthy', message: `${metrics.totalMatches} open · ${metrics.activeMatches} live` });
  } catch (err) {
    services.push({ name: 'Matches Service', key: 'matches', status: 'offline', message: err.message });
  }

  try {
    const r = await query(`
      SELECT COUNT(*) AS total,
             SUM(status='failed')  AS failed_cnt,
             SUM(status='success') AS success_cnt
      FROM payments WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
    `);
    const failed  = Number(r.rows[0]?.failed_cnt  || 0);
    const success = Number(r.rows[0]?.success_cnt || 0);
    const total   = Number(r.rows[0]?.total       || 0);
    metrics.failedPayments = failed;
    services.push({
      name: 'Payment Service', key: 'payments',
      status: failed > 0 ? 'warning' : 'healthy',
      message: failed > 0 ? `${failed} failed in 24h` : total > 0 ? `${success}/${total} ok` : 'No activity',
    });
  } catch (err) {
    services.push({ name: 'Payment Service', key: 'payments', status: 'warning', message: 'Payments table not accessible' });
  }

  try {
    const r     = await query('SELECT COUNT(*) AS total, SUM(is_read=0) AS unread FROM notifications');
    metrics.totalNotifications = Number(r.rows[0]?.total || 0);
    services.push({ name: 'Notifications', key: 'notifications', status: 'healthy',
      message: `${metrics.totalNotifications} delivered · ${Number(r.rows[0]?.unread || 0)} unread` });
  } catch (err) {
    services.push({ name: 'Notifications', key: 'notifications', status: 'offline', message: err.message });
  }

  const overall = services.some(s => s.status === 'offline') ? 'degraded'
                : services.some(s => s.status === 'warning')  ? 'warning' : 'healthy';
  metrics.apiResponseTime = Date.now() - started;

  return res.json({ success: true, overall, uptime, version, checkedAt, services, metrics, logs });
});

/* ══════════════════════════════════════════════════════════════════════
 *  MATCH MANAGEMENT SYSTEM
 * ═════════════════════════════════════════════════════════════════════*/

/* helper — build basic odds array [home, draw, away] from markets obj */
function buildOddsArray(markets = {}) {
  const h = parseFloat(markets.home  || 0);
  const d = parseFloat(markets.draw  || 0);
  const a = parseFloat(markets.away  || 0);
  return JSON.stringify([h, d, a]);
}

/* helper — split JS Date to date_label / time_label */
function splitDateTime(dtStr) {
  const dt = new Date(dtStr);
  if (isNaN(dt)) return { date_label: '', time_label: '' };
  const date_label = dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const time_label = dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  return { date_label, time_label };
}

/* ── GET /api/admin/matches ─────────────────────────────────────── */
router.get('/admin/matches', requireAdmin, async (req, res) => {
  try {
    const { sport, status, date, search, page = 1 } = req.query;
    const PAGE_SIZE = 20;
    const offset    = (Number(page) - 1) * PAGE_SIZE;
    const conditions = [];
    const params     = [];

    if (sport  && sport  !== 'all') { conditions.push('sport = ?');  params.push(sport);  }
    if (status && status !== 'all') { conditions.push('status = ?'); params.push(status); }
    if (date) {
      conditions.push('DATE(created_at) = ?');
      params.push(date);
    }
    if (search) {
      conditions.push('(home LIKE ? OR away LIKE ? OR league LIKE ?)');
      const q = `%${search}%`;
      params.push(q, q, q);
    }

    const WHERE = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows  = await query(
      `SELECT id, sport, league, home, away, date_label, time_label, odds, markets,
              live, result, status, betting_suspended, home_logo, away_logo, venue, created_at
       FROM matches ${WHERE}
       ORDER BY
         CASE status WHEN 'live' THEN 0 WHEN 'half_time' THEN 1 WHEN 'upcoming' THEN 2 ELSE 3 END,
         created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, PAGE_SIZE, offset]
    );
    const total = await query(
      `SELECT COUNT(*) AS cnt FROM matches ${WHERE}`,
      params
    );

    return res.json({
      success: true,
      matches: rows.rows,
      total:   Number(total.rows[0]?.cnt || 0),
      page:    Number(page),
      pages:   Math.ceil(Number(total.rows[0]?.cnt || 0) / PAGE_SIZE),
    });
  } catch (err) {
    console.error('[admin/matches GET]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── POST /api/admin/matches  (create) ─────────────────────────── */
router.post('/admin/matches', requireAdmin, async (req, res) => {
  try {
    const admin = req.admin;
    const {
      sport = 'football', league, home, away, match_date, venue,
      markets = {}, status = 'upcoming',
    } = req.body;

    if (!league || !home || !away || !match_date)
      return res.status(400).json({ success: false, message: 'league, home, away, match_date are required.' });

    const { date_label, time_label } = splitDateTime(match_date);
    const oddsArr  = buildOddsArray(markets);
    const marketsJ = JSON.stringify(markets);
    const isLive   = status === 'live' ? 1 : 0;

    const r = await query(
      `INSERT INTO matches (sport, league, home, away, date_label, time_label, odds, markets, live, status, venue, result)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      [sport, league, home, away, date_label, time_label, oddsArr, marketsJ, isLive, status, venue || null]
    );

    await adminLog(admin?.email, 'create_match', 'match', r.rows?.insertId, { home, away, league, sport, status });
    return res.status(201).json({ success: true, message: 'Match created.', id: r.rows?.insertId });
  } catch (err) {
    console.error('[admin/matches POST]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── PUT /api/admin/matches/:id  (edit) ────────────────────────── */
router.put('/admin/matches/:id', requireAdmin, async (req, res) => {
  try {
    const admin = req.admin;
    const id    = Number(req.params.id);
    const {
      sport, league, home, away, match_date, venue, markets, status,
    } = req.body;

    const existing = await query('SELECT id FROM matches WHERE id = ?', [id]);
    if (!existing.rows[0]) return res.status(404).json({ success: false, message: 'Match not found.' });

    const sets  = [];
    const vals  = [];

    if (sport)      { sets.push('sport = ?');      vals.push(sport); }
    if (league)     { sets.push('league = ?');     vals.push(league); }
    if (home)       { sets.push('home = ?');       vals.push(home); }
    if (away)       { sets.push('away = ?');       vals.push(away); }
    if (venue !== undefined) { sets.push('venue = ?'); vals.push(venue || null); }
    if (match_date) {
      const { date_label, time_label } = splitDateTime(match_date);
      sets.push('date_label = ?', 'time_label = ?');
      vals.push(date_label, time_label);
    }
    if (markets) {
      sets.push('odds = ?', 'markets = ?');
      vals.push(buildOddsArray(markets), JSON.stringify(markets));
    }
    if (status) {
      sets.push('status = ?', 'live = ?');
      vals.push(status, status === 'live' ? 1 : 0);
    }

    if (!sets.length) return res.status(400).json({ success: false, message: 'Nothing to update.' });

    await query(`UPDATE matches SET ${sets.join(', ')} WHERE id = ?`, [...vals, id]);
    await adminLog(admin?.email, 'edit_match', 'match', id, req.body);
    return res.json({ success: true, message: 'Match updated.' });
  } catch (err) {
    console.error('[admin/matches PUT]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── DELETE /api/admin/matches/:id ─────────────────────────────── */
router.delete('/admin/matches/:id', requireAdmin, async (req, res) => {
  try {
    const admin = req.admin;
    const id    = Number(req.params.id);
    const row   = await query('SELECT home, away, league FROM matches WHERE id = ?', [id]);
    if (!row.rows[0]) return res.status(404).json({ success: false, message: 'Match not found.' });

    await query('DELETE FROM matches WHERE id = ?', [id]);
    await adminLog(admin?.email, 'delete_match', 'match', id, row.rows[0]);
    return res.json({ success: true, message: 'Match deleted.' });
  } catch (err) {
    console.error('[admin/matches DELETE]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── PUT /api/admin/matches/:id/status ─────────────────────────── */
router.put('/admin/matches/:id/status', requireAdmin, async (req, res) => {
  try {
    const admin  = req.admin;
    const id     = Number(req.params.id);
    const { status } = req.body;
    const VALID = ['upcoming','live','half_time','finished','postponed','cancelled'];
    if (!VALID.includes(status))
      return res.status(400).json({ success: false, message: `Invalid status. Must be: ${VALID.join(', ')}` });

    await query(
      'UPDATE matches SET status = ?, live = ? WHERE id = ?',
      [status, status === 'live' ? 1 : 0, id]
    );
    await adminLog(admin?.email, 'status_change', 'match', id, { status });
    return res.json({ success: true, message: `Match status set to ${status}.` });
  } catch (err) {
    console.error('[admin/matches/status]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── PUT /api/admin/matches/:id/suspend ────────────────────────── */
router.put('/admin/matches/:id/suspend', requireAdmin, async (req, res) => {
  try {
    const admin  = req.admin;
    const id     = Number(req.params.id);
    const { suspended } = req.body; /* boolean */
    const val = suspended ? 1 : 0;
    await query('UPDATE matches SET betting_suspended = ? WHERE id = ?', [val, id]);
    await adminLog(admin?.email, suspended ? 'suspend_betting' : 'resume_betting', 'match', id);
    return res.json({
      success: true,
      message: suspended ? 'Betting suspended on match.' : 'Betting resumed on match.',
    });
  } catch (err) {
    console.error('[admin/matches/suspend]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── PUT /api/admin/matches/:id/odds ───────────────────────────── */
router.put('/admin/matches/:id/odds', requireAdmin, async (req, res) => {
  try {
    const admin   = req.admin;
    const id      = Number(req.params.id);
    const markets = req.body; /* { home, draw, away, dc_1x, dc_12, dc_x2, over25, under25, btts_yes, btts_no } */

    if (!markets || typeof markets !== 'object')
      return res.status(400).json({ success: false, message: 'Markets object required.' });

    await query(
      'UPDATE matches SET odds = ?, markets = ? WHERE id = ?',
      [buildOddsArray(markets), JSON.stringify(markets), id]
    );
    await adminLog(admin?.email, 'update_odds', 'match', id, markets);
    return res.json({ success: true, message: 'Odds updated.' });
  } catch (err) {
    console.error('[admin/matches/odds]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── POST /api/admin/matches/:id/logo ──────────────────────────── */
router.post('/admin/matches/:id/logo', requireAdmin, logoUpload.single('logo'), async (req, res) => {
  try {
    const admin = req.admin;
    const id    = Number(req.params.id);
    const type  = req.query.type === 'away' ? 'away' : 'home';

    if (!req.file)
      return res.status(400).json({ success: false, message: 'No file uploaded.' });

    const url = `/uploads/logos/${req.file.filename}`;
    const col  = type === 'home' ? 'home_logo' : 'away_logo';
    await query(`UPDATE matches SET ${col} = ? WHERE id = ?`, [url, id]);
    await adminLog(admin?.email, 'upload_logo', 'match', id, { type, url });
    return res.json({ success: true, url, message: `${type} logo uploaded.` });
  } catch (err) {
    console.error('[admin/matches/logo]', err.message);
    return res.status(500).json({ success: false, message: err.message || 'Upload error.' });
  }
});

/* ── POST /api/admin/matches/bulk-import ───────────────────────── */
router.post('/admin/matches/bulk-import', requireAdmin, async (req, res) => {
  try {
    const admin   = req.admin;
    const matches = req.body?.matches;
    if (!Array.isArray(matches) || !matches.length)
      return res.status(400).json({ success: false, message: 'matches array required.' });
    if (matches.length > 200)
      return res.status(400).json({ success: false, message: 'Max 200 matches per import.' });

    let imported = 0;
    const errors = [];

    for (let i = 0; i < matches.length; i++) {
      const m = matches[i];
      if (!m.home || !m.away || !m.league) {
        errors.push({ index: i, reason: 'home, away, league required' });
        continue;
      }
      try {
        const { date_label, time_label } = splitDateTime(m.match_date || m.date || new Date().toISOString());
        const markets = m.markets || m.odds_obj || {};
        const oddsArr = buildOddsArray(markets);
        const status  = m.status  || 'upcoming';
        await query(
          `INSERT INTO matches (sport, league, home, away, date_label, time_label, odds, markets, live, status, venue)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [m.sport || 'football', m.league, m.home, m.away,
           date_label, time_label, oddsArr, JSON.stringify(markets),
           status === 'live' ? 1 : 0, status, m.venue || null]
        );
        imported++;
      } catch (e) {
        errors.push({ index: i, home: m.home, away: m.away, reason: e.message });
      }
    }

    await adminLog(admin?.email, 'bulk_import', 'match', null, { total: matches.length, imported, errors: errors.length });
    return res.json({ success: true, imported, skipped: errors.length, errors });
  } catch (err) {
    console.error('[admin/matches/bulk-import]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── PUT /api/admin/matches/bulk-odds ──────────────────────────── */
router.put('/admin/matches/bulk-odds', requireAdmin, async (req, res) => {
  try {
    const admin   = req.admin;
    const updates = req.body?.updates; /* [{ id, markets: { home, draw, away, ... } }] */
    if (!Array.isArray(updates) || !updates.length)
      return res.status(400).json({ success: false, message: 'updates array required.' });

    let updated = 0;
    const errors = [];
    for (const upd of updates) {
      if (!upd.id || !upd.markets) { errors.push({ id: upd.id, reason: 'id + markets required' }); continue; }
      try {
        await query(
          'UPDATE matches SET odds = ?, markets = ? WHERE id = ?',
          [buildOddsArray(upd.markets), JSON.stringify(upd.markets), upd.id]
        );
        updated++;
      } catch (e) {
        errors.push({ id: upd.id, reason: e.message });
      }
    }
    await adminLog(admin?.email, 'bulk_odds_update', 'match', null, { updated, errors: errors.length });
    return res.json({ success: true, updated, errors });
  } catch (err) {
    console.error('[admin/matches/bulk-odds]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── GET /api/admin/logs ────────────────────────────────────────── */
router.get('/admin/logs', requireAdmin, async (req, res) => {
  try {
    const { entity, action, page = 1 } = req.query;
    const PAGE_SIZE = 50;
    const offset    = (Number(page) - 1) * PAGE_SIZE;
    const conds = [], params = [];
    if (entity && entity !== 'all') { conds.push('entity = ?'); params.push(entity); }
    if (action && action !== 'all') { conds.push('action = ?'); params.push(action); }
    const WHERE = conds.length ? `WHERE ${conds.join(' AND ')}` : '';

    const rows = await query(
      `SELECT id, admin_email, action, entity, entity_id, details, created_at
       FROM admin_logs ${WHERE} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, PAGE_SIZE, offset]
    );
    const total = await query(`SELECT COUNT(*) AS cnt FROM admin_logs ${WHERE}`, params);
    return res.json({
      success: true,
      logs:   rows.rows,
      total:  Number(total.rows[0]?.cnt || 0),
      page:   Number(page),
    });
  } catch (err) {
    console.error('[admin/logs]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ═══════════════════════════════════════════════════════════════════
 *  CASH OUT ADMIN ROUTES
 * ═══════════════════════════════════════════════════════════════════ */

/* GET /api/admin/cashout/settings */
router.get('/admin/cashout/settings', requireAdmin, async (_req, res) => {
  try {
    const r = await query("SELECT `value` FROM settings WHERE `key` = 'cashout_enabled' LIMIT 1");
    const enabled = r.rows[0]?.value !== '0';
    const stats = await query(
      `SELECT COUNT(*) AS total, COALESCE(SUM(cashout_amount), 0) AS total_paid
       FROM bets WHERE cashed_out = 1`
    );
    const row = stats.rows[0] || {};
    return res.json({
      success: true,
      cashout_enabled: enabled,
      stats: {
        total_cashouts: Number(row.total || 0),
        total_paid:     parseFloat(Number(row.total_paid || 0).toFixed(2)),
      },
    });
  } catch (err) {
    console.error('[admin/cashout/settings GET]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* PUT /api/admin/cashout/settings */
router.put('/admin/cashout/settings', requireAdmin, async (req, res) => {
  try {
    const enabled = Boolean(req.body?.cashout_enabled);
    await query(
      "INSERT INTO settings (`key`, `value`) VALUES ('cashout_enabled', ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)",
      [enabled ? '1' : '0']
    );
    await adminLog(req.admin?.email, enabled ? 'enable_cashout' : 'disable_cashout', 'settings', null, {});
    return res.json({ success: true, cashout_enabled: enabled });
  } catch (err) {
    console.error('[admin/cashout/settings PUT]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* GET /api/admin/cashouts — list all cashed-out bets */
router.get('/admin/cashouts', requireAdmin, async (req, res) => {
  try {
    const page  = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(10, Number(req.query.limit || 50)));
    const off   = (page - 1) * limit;

    const r = await query(
      `SELECT b.id, b.ref, b.stake, b.total_odds, b.potential_win,
              b.cashout_amount, b.cashed_out_at,
              u.full_name, u.email
       FROM bets b
       JOIN users u ON u.id = b.user_id
       WHERE b.cashed_out = 1
       ORDER BY b.cashed_out_at DESC
       LIMIT ? OFFSET ?`,
      [limit, off]
    );
    const tot = await query("SELECT COUNT(*) AS cnt FROM bets WHERE cashed_out = 1");
    return res.json({
      success: true,
      cashouts: r.rows,
      total:    Number(tot.rows[0]?.cnt || 0),
      page, limit,
    });
  } catch (err) {
    console.error('[admin/cashouts]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* PUT /api/admin/matches/:id/cashout — toggle per-match cashout */
router.put('/admin/matches/:id/cashout', requireAdmin, async (req, res) => {
  try {
    const id      = Number(req.params.id);
    const enabled = Boolean(req.body?.cashout_enabled ?? true);
    await query('UPDATE matches SET cashout_enabled = ? WHERE id = ?', [enabled ? 1 : 0, id]);
    await adminLog(req.admin?.email, enabled ? 'enable_match_cashout' : 'disable_match_cashout', 'match', id, {});
    return res.json({ success: true, cashout_enabled: enabled });
  } catch (err) {
    console.error('[admin/matches cashout]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

export default router;
