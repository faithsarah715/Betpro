/**
 * KYC Admin Routes — requireAdminKey protected
 *
 * GET   /api/admin/kyc              — all submissions (paginated, filterable)
 * GET   /api/admin/kyc/:id          — single submission details
 * PATCH /api/admin/kyc/:id/approve  — approve KYC
 * PATCH /api/admin/kyc/:id/reject   — reject KYC with reason
 * GET   /api/admin/kyc/files/:filename — serve any KYC document (admin access)
 */

import express             from 'express';
import path                from 'path';
import fs                  from 'fs';
import { requireAdminKey } from '../middleware/admin.js';
import { query }           from '../db.js';
import { KYC_UPLOADS_DIR } from './kyc.js';

const router = express.Router();
router.use(requireAdminKey);

/* ── GET /api/admin/kyc/files/:filename ───────────────────────────
   MUST be defined before /:id to prevent route collision.
──────────────────────────────────────────────────────────────────── */
router.get('/files/:filename', (req, res) => {
  const { filename } = req.params;

  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return res.status(400).json({ success: false, message: 'Invalid filename.' });
  }

  const filePath = path.join(KYC_UPLOADS_DIR, filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, message: 'File not found.' });
  }

  const ext = path.extname(filename).toLowerCase();
  const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.pdf': 'application/pdf' };
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'private, max-age=60');
  res.sendFile(filePath);
});

/* ── GET /api/admin/kyc ────────────────────────────────────────────
   Returns paginated list of KYC submissions with optional status filter.
──────────────────────────────────────────────────────────────────── */
router.get('/', async (req, res, next) => {
  try {
    const status = ['pending', 'verified', 'rejected', 'all'].includes(req.query.status)
      ? req.query.status : 'all';
    const page   = Math.max(1, parseInt(req.query.page  || 1,  10));
    const limit  = Math.min(100, parseInt(req.query.limit || 25, 10));
    const offset = (page - 1) * limit;
    const search = (req.query.search || '').trim();

    const whereParts = [];
    const params     = [];

    if (status !== 'all') {
      whereParts.push('k.status = ?');
      params.push(status);
    }
    if (search) {
      whereParts.push('(u.full_name LIKE ? OR u.email LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const where = whereParts.length ? 'WHERE ' + whereParts.join(' AND ') : '';

    const rows = await query(
      `SELECT
         k.id, k.status, k.id_type, k.submitted_at, k.reviewed_at, k.reviewed_by,
         u.id AS user_id, u.full_name, u.email
       FROM kyc_submissions k
       JOIN users u ON u.id = k.user_id
       ${where}
       ORDER BY
         CASE k.status WHEN 'pending' THEN 0 WHEN 'rejected' THEN 1 ELSE 2 END,
         k.submitted_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const countRow = await query(
      `SELECT COUNT(*) AS total
       FROM kyc_submissions k
       JOIN users u ON u.id = k.user_id
       ${where}`,
      params
    );

    /* Pending count for badge */
    const pendingRow = await query(
      "SELECT COUNT(*) AS cnt FROM kyc_submissions WHERE status = 'pending'"
    );

    return res.json({
      success: true,
      submissions: rows.rows,
      total:        Number(countRow.rows[0]?.total    || 0),
      pending_count: Number(pendingRow.rows[0]?.cnt   || 0),
      page, limit,
    });
  } catch (err) {
    console.error('[admin/kyc GET]', err.message);
    return next(err);
  }
});

/* ── GET /api/admin/kyc/:id ────────────────────────────────────────
   Single submission with all document paths and user info.
──────────────────────────────────────────────────────────────────── */
router.get('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid id.' });

    const row = await query(
      `SELECT
         k.*,
         u.full_name, u.email, u.created_at AS user_created_at
       FROM kyc_submissions k
       JOIN users u ON u.id = k.user_id
       WHERE k.id = ?`,
      [id]
    );

    if (!row.rowCount) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    const sub = row.rows[0];

    /* Build file URLs so the admin frontend can display them */
    const baseUrl  = process.env.BACKEND_URL || 'http://127.0.0.1:3000';
    const fileUrl  = (fn) => fn ? `${baseUrl}/api/admin/kyc/files/${fn}` : null;

    return res.json({
      success: true,
      submission: {
        ...sub,
        id_document_url:      fileUrl(sub.id_document_path),
        selfie_url:           fileUrl(sub.selfie_path),
        address_document_url: fileUrl(sub.address_document_path),
      },
    });
  } catch (err) {
    console.error('[admin/kyc/:id GET]', err.message);
    return next(err);
  }
});

/* ── PATCH /api/admin/kyc/:id/approve ─────────────────────────────
   Approve a KYC submission.
──────────────────────────────────────────────────────────────────── */
router.patch('/:id/approve', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid id.' });

    const row = await query('SELECT * FROM kyc_submissions WHERE id = ?', [id]);
    if (!row.rowCount) return res.status(404).json({ success: false, message: 'Submission not found.' });
    const sub = row.rows[0];

    if (sub.status === 'verified') {
      return res.status(409).json({ success: false, message: 'Already verified.' });
    }

    const reviewedBy = req.headers['x-admin-name'] || 'Admin';

    await query(
      `UPDATE kyc_submissions
         SET status = 'verified', rejection_reason = NULL,
             reviewed_at = NOW(), reviewed_by = ?
       WHERE id = ?`,
      [reviewedBy, id]
    );

    /* Notify user */
    await query(
      'INSERT INTO notifications (user_id, message) VALUES (?, ?)',
      [sub.user_id, '🎉 Your KYC verification has been approved! You can now make withdrawals.']
    );

    return res.json({ success: true, message: 'KYC approved. User notified.' });
  } catch (err) {
    console.error('[admin/kyc/approve]', err.message);
    return next(err);
  }
});

/* ── PATCH /api/admin/kyc/:id/reject ──────────────────────────────
   Reject a KYC submission.
   Body: { reason: string }
──────────────────────────────────────────────────────────────────── */
router.patch('/:id/reject', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid id.' });

    const reason = String(req.body?.reason || '').trim().slice(0, 500);
    if (!reason) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required.' });
    }

    const row = await query('SELECT * FROM kyc_submissions WHERE id = ?', [id]);
    if (!row.rowCount) return res.status(404).json({ success: false, message: 'Submission not found.' });
    const sub = row.rows[0];

    if (sub.status === 'rejected') {
      return res.status(409).json({ success: false, message: 'Already rejected.' });
    }

    const reviewedBy = req.headers['x-admin-name'] || 'Admin';

    await query(
      `UPDATE kyc_submissions
         SET status = 'rejected', rejection_reason = ?, reviewed_at = NOW(), reviewed_by = ?
       WHERE id = ?`,
      [reason, reviewedBy, id]
    );

    /* Notify user */
    await query(
      'INSERT INTO notifications (user_id, message) VALUES (?, ?)',
      [sub.user_id, `Your KYC verification was not approved. Reason: ${reason}. Please resubmit with corrected documents.`]
    );

    return res.json({ success: true, message: 'KYC rejected. User notified.' });
  } catch (err) {
    console.error('[admin/kyc/reject]', err.message);
    return next(err);
  }
});

export default router;
