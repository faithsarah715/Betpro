import express from 'express';
import { query }           from '../db.js';
import { requireAdminKey } from '../middleware/admin.js';

const router = express.Router();

/* ── POST /api/errors/report — receive frontend/backend errors ──
   Public endpoint (no auth) so JS errors before login are captured.
   Rate-limited by server-level limiter. Max payload 10 KB.
   ─────────────────────────────────────────────────────────────── */
router.post('/report', async (req, res) => {
  try {
    const {
      source = 'frontend',
      type   = 'unknown',
      message,
      stack,
      url,
      line,
      col,
      user_id,
      metadata,
    } = req.body;

    if (!message) return res.status(400).json({ success: false, message: 'message required.' });

    /* Sanitise — drop any field over 5000 chars */
    const safe = (v) => (typeof v === 'string' ? v.slice(0, 5000) : null);

    await query(
      `INSERT INTO error_reports
         (source, type, message, stack, url, line_no, col_no,
          user_id, user_agent, ip_address, metadata, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        safe(source), safe(type), safe(message), safe(stack),
        safe(url), line ?? null, col ?? null,
        user_id ?? null,
        req.get('user-agent')?.slice(0, 300) ?? null,
        req.ip ?? null,
        metadata ? JSON.stringify(metadata).slice(0, 2000) : null,
      ]
    );

    return res.json({ success: true });
  } catch (err) {
    /* Swallow — never let error reporting itself crash the server */
    return res.json({ success: true });
  }
});

/* ── GET /api/admin/errors — list error reports ─────────────── */
router.get('/', requireAdminKey, async (req, res) => {
  try {
    const { source, type, from, to, page = 1, limit = 50 } = req.query;

    const conds  = [];
    const params = [];
    if (source) { conds.push('source = ?'); params.push(source); }
    if (type)   { conds.push('type = ?');   params.push(type);   }
    if (from)   { conds.push('created_at >= ?'); params.push(`${from} 00:00:00`); }
    if (to)     { conds.push('created_at <= ?'); params.push(`${to} 23:59:59`); }

    const where  = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const lmt    = Math.min(200, Number(limit));
    const offset = (Math.max(1, Number(page)) - 1) * lmt;

    const [countRes, dataRes] = await Promise.all([
      query(`SELECT COUNT(*) AS total FROM error_reports ${where}`, params),
      query(
        `SELECT id, source, type, message, url, line_no, col_no,
                user_id, ip_address, created_at
         FROM error_reports ${where}
         ORDER BY created_at DESC
         LIMIT ? OFFSET ?`,
        [...params, lmt, offset]
      ),
    ]);

    return res.json({
      success: true,
      data: {
        errors: dataRes.rows,
        total:  Number(countRes.rows[0]?.total ?? 0),
        page:   Number(page),
        pages:  Math.ceil(Number(countRes.rows[0]?.total ?? 0) / lmt),
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── GET /api/admin/errors/meta/summary — group by type/source ─ */
router.get('/meta/summary', requireAdminKey, async (_req, res) => {
  try {
    const { rows } = await query(
      `SELECT source, type, COUNT(*) AS cnt,
              MAX(created_at) AS last_seen
       FROM error_reports
       WHERE created_at > NOW() - INTERVAL 7 DAY
       GROUP BY source, type
       ORDER BY cnt DESC
       LIMIT 50`
    );
    return res.json({ success: true, data: rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── DELETE /api/admin/errors/clear — clear old reports ──────── */
router.delete('/clear', requireAdminKey, async (req, res) => {
  try {
    const days = Number(req.query.days ?? 30);
    const { rowCount } = await query(
      `DELETE FROM error_reports WHERE created_at < NOW() - INTERVAL ? DAY`, [days]
    );
    return res.json({ success: true, deleted: rowCount ?? 0 });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── GET /api/admin/errors/:id — full error detail ─────────── */
router.get('/:id', requireAdminKey, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT * FROM error_reports WHERE id = ? LIMIT 1`, [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Not found.' });
    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

export default router;
