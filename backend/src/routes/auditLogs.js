import express from 'express';
import { query }           from '../db.js';
import { requireAdminKey } from '../middleware/admin.js';

const router = express.Router();

/* ── GET /api/admin/audit ───────────────────────────────────────
   Paginated audit log with search + filters.
   Query params: action, entity, user_id, success, from, to, page, limit
   ─────────────────────────────────────────────────────────────── */
router.get('/', requireAdminKey, async (req, res) => {
  try {
    const {
      action, entity, user_id, success: successParam,
      from, to,
      page  = 1,
      limit = 50,
      q,
    } = req.query;

    const conditions = [];
    const params     = [];

    if (action)         { conditions.push('a.action = ?');        params.push(action); }
    if (entity)         { conditions.push('a.entity = ?');        params.push(entity); }
    if (user_id)        { conditions.push('a.user_id = ?');       params.push(Number(user_id)); }
    if (successParam !== undefined && successParam !== '') {
      conditions.push('a.success = ?');
      params.push(successParam === 'true' || successParam === '1' ? 1 : 0);
    }
    if (from)           { conditions.push('a.created_at >= ?');   params.push(`${from} 00:00:00`); }
    if (to)             { conditions.push('a.created_at <= ?');   params.push(`${to} 23:59:59`); }
    if (q) {
      conditions.push('(a.action LIKE ? OR a.ip_address LIKE ? OR u.email LIKE ? OR u.full_name LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }

    const where   = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset  = (Math.max(1, Number(page)) - 1) * Math.min(200, Number(limit));
    const lmt     = Math.min(200, Number(limit));

    const [countRes, rows] = await Promise.all([
      query(`SELECT COUNT(*) AS total FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id ${where}`, params),
      query(
        `SELECT a.id, a.action, a.entity, a.entity_id, a.user_id,
                u.full_name, u.email,
                a.admin_email, a.ip_address, a.user_agent,
                a.details, a.success, a.created_at
         FROM audit_logs a
         LEFT JOIN users u ON u.id = a.user_id
         ${where}
         ORDER BY a.created_at DESC
         LIMIT ? OFFSET ?`,
        [...params, lmt, offset]
      ),
    ]);

    const total = Number(countRes.rows[0]?.total ?? 0);

    return res.json({
      success: true,
      data: {
        logs:       rows.rows,
        total,
        page:       Number(page),
        pages:      Math.ceil(total / lmt),
        limit:      lmt,
      },
    });
  } catch (err) {
    console.error('[GET /api/admin/audit]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── GET /api/admin/audit/actions — distinct action list for filter ── */
router.get('/actions', requireAdminKey, async (_req, res) => {
  try {
    const { rows } = await query(
      `SELECT DISTINCT action FROM audit_logs ORDER BY action ASC LIMIT 100`
    );
    return res.json({ success: true, data: rows.map(r => r.action) });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── GET /api/admin/audit/export — CSV download ─────────────── */
/* Also accepts _key query param for browser window.open downloads */
router.get('/export', (req, _res, next) => {
  if (req.query._key) req.headers['x-admin-key'] = req.query._key;
  next();
}, requireAdminKey, async (req, res) => {
  try {
    const { from, to, action } = req.query;
    const conditions = [];
    const params     = [];
    if (action) { conditions.push('action = ?'); params.push(action); }
    if (from)   { conditions.push('created_at >= ?'); params.push(`${from} 00:00:00`); }
    if (to)     { conditions.push('created_at <= ?'); params.push(`${to} 23:59:59`); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await query(
      `SELECT id, action, entity, entity_id, user_id, admin_email,
              ip_address, success, created_at
       FROM audit_logs ${where}
       ORDER BY created_at DESC LIMIT 10000`, params
    );

    const cols = ['id','action','entity','entity_id','user_id','admin_email','ip_address','success','created_at'];
    const csv  = [cols.join(','),
      ...rows.map(r => cols.map(c => JSON.stringify(r[c] ?? '')).join(','))
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="audit-${Date.now()}.csv"`);
    return res.send(csv);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Export failed.' });
  }
});

export default router;
