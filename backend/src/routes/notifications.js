import express from 'express';
import { query } from '../db.js';

const router = express.Router();

/* GET /api/notifications/user/:userId — all notifications, newest first */
router.get('/user/:userId', async (req, res) => {
  try {
    const uid = Number(req.params.userId);
    if (!uid || uid <= 0)
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });

    const result = await query(
      `SELECT id, type, message, bet_ref, match_id, amount, is_read, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 50`,
      [uid]
    );

    return res.json({
      success: true,
      notifications: result.rows.map(n => ({
        ...n,
        amount:  n.amount != null ? Number(n.amount) : null,
        is_read: Boolean(n.is_read),
      })),
    });
  } catch (err) {
    console.error('[getNotifications]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* GET /api/notifications/count/:userId — unread count */
router.get('/count/:userId', async (req, res) => {
  try {
    const uid = Number(req.params.userId);
    if (!uid || uid <= 0)
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });

    const result = await query(
      'SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND is_read = 0',
      [uid]
    );
    return res.json({ success: true, count: Number(result.rows[0]?.cnt || 0) });
  } catch (err) {
    console.error('[notifCount]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* PATCH /api/notifications/:id/read — mark one notification as read */
router.patch('/:id/read', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id || id <= 0)
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });

    await query('UPDATE notifications SET is_read = 1 WHERE id = ?', [id]);
    return res.json({ success: true });
  } catch (err) {
    console.error('[markRead]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* POST /api/notifications/read-all — mark all as read for a user */
router.post('/read-all', async (req, res) => {
  try {
    const uid = Number(req.body?.user_id);
    if (!uid || uid <= 0)
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });

    await query('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', [uid]);
    return res.json({ success: true });
  } catch (err) {
    console.error('[markAllRead]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

export default router;
