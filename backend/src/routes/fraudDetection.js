import express from 'express';
import { query }                  from '../db.js';
import { requireAdminKey }        from '../middleware/admin.js';
import { runScheduledFraudScan }  from '../middleware/fraudDetector.js';

const router = express.Router();

/* ── GET /api/admin/fraud — list alerts ─────────────────────── */
router.get('/', requireAdminKey, async (req, res) => {
  try {
    const {
      status = '', severity = '', alert_type = '',
      page = 1, limit = 50,
    } = req.query;

    const conditions = [];
    const params     = [];
    if (status)     { conditions.push('f.status = ?');     params.push(status); }
    if (severity)   { conditions.push('f.severity = ?');   params.push(severity); }
    if (alert_type) { conditions.push('f.alert_type = ?'); params.push(alert_type); }

    const where  = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const lmt    = Math.min(200, Number(limit));
    const offset = (Math.max(1, Number(page)) - 1) * lmt;

    const [countRes, dataRes] = await Promise.all([
      query(`SELECT COUNT(*) AS total FROM fraud_alerts f ${where}`, params),
      query(
        `SELECT f.id, f.alert_type, f.severity, f.user_id,
                u.full_name, u.email,
                f.ip_address, f.details, f.status, f.notes,
                f.created_at, f.updated_at
         FROM fraud_alerts f
         LEFT JOIN users u ON u.id = f.user_id
         ${where}
         ORDER BY
           CASE f.severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
           f.created_at DESC
         LIMIT ? OFFSET ?`,
        [...params, lmt, offset]
      ),
    ]);

    const total = Number(countRes.rows[0]?.total ?? 0);

    return res.json({
      success: true,
      data: {
        alerts: dataRes.rows,
        total,
        page: Number(page),
        pages: Math.ceil(total / lmt),
      },
    });
  } catch (err) {
    console.error('[GET /api/admin/fraud]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── GET /api/admin/fraud/summary — counts by severity/type ─── */
router.get('/summary', requireAdminKey, async (_req, res) => {
  try {
    const [bySeverity, byType] = await Promise.all([
      query(
        `SELECT severity, status, COUNT(*) AS cnt
         FROM fraud_alerts GROUP BY severity, status`
      ),
      query(
        `SELECT alert_type, COUNT(*) AS cnt,
                SUM(status='open') AS open_cnt
         FROM fraud_alerts
         GROUP BY alert_type ORDER BY cnt DESC`
      ),
    ]);

    return res.json({
      success: true,
      data: { by_severity: bySeverity.rows, by_type: byType.rows },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── PUT /api/admin/fraud/:id/status — review/dismiss ──────── */
router.put('/:id/status', requireAdminKey, async (req, res) => {
  try {
    const { status, notes } = req.body;
    if (!['open','reviewed','dismissed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    await query(
      `UPDATE fraud_alerts SET status = ?, notes = ?, updated_at = NOW() WHERE id = ?`,
      [status, notes ?? null, req.params.id]
    );

    return res.json({ success: true, message: 'Alert updated.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── PUT /api/admin/fraud/user/:userId/flag — flag account ──── */
router.put('/user/:userId/flag', requireAdminKey, async (req, res) => {
  try {
    const { reason } = req.body;
    await query(
      `UPDATE users SET status = 'suspended' WHERE id = ?`,
      [req.params.userId]
    );
    await query(
      `INSERT INTO audit_logs (action, entity, entity_id, admin_email, details, success, created_at)
       VALUES ('ADMIN_SUSPEND_USER', 'user', ?, 'admin', ?, 1, NOW())`,
      [req.params.userId, JSON.stringify({ reason })]
    );
    return res.json({ success: true, message: 'Account flagged and suspended.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── POST /api/admin/fraud/scan — trigger manual scan ──────── */
router.post('/scan', requireAdminKey, async (_req, res) => {
  try {
    await runScheduledFraudScan();
    return res.json({ success: true, message: 'Fraud scan completed.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Scan failed.' });
  }
});

export default router;
