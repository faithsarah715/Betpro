/**
 * KYC (Know Your Customer) Routes — user-facing, JWT protected
 *
 * POST   /api/kyc/submit         — upload KYC documents
 * GET    /api/kyc/status         — get own KYC status
 * GET    /api/kyc/file/:filename — serve own KYC document (protected)
 */

import express         from 'express';
import multer          from 'multer';
import path            from 'path';
import fs              from 'fs';
import { fileURLToPath } from 'url';
import { requireAuth } from '../middleware/auth.js';
import { query }       from '../db.js';

const router    = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

/* ── Upload directory ─────────────────────────────────────────── */
export const KYC_UPLOADS_DIR = path.join(__dirname, '../../../uploads/kyc');
fs.mkdirSync(KYC_UPLOADS_DIR, { recursive: true });

/* ── Multer config ────────────────────────────────────────────── */
const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.pdf']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, KYC_UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    /* Format: {userId}_{fieldname}_{timestamp}{ext}  e.g. 42_id_document_1700000000000.jpg */
    cb(null, `${req.user.id}_${file.fieldname}_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB per file
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_EXTS.has(ext)) return cb(null, true);
    cb(Object.assign(new Error('Only JPG, PNG and PDF files are allowed.'), { status: 400 }));
  },
});

const kycUpload = upload.fields([
  { name: 'id_document',       maxCount: 1 },
  { name: 'selfie',            maxCount: 1 },
  { name: 'address_document',  maxCount: 1 },
]);

/* ── Helper: delete a file from disk (silent) ─────────────────── */
function safeDelete(filename) {
  if (!filename) return;
  try { fs.unlinkSync(path.join(KYC_UPLOADS_DIR, filename)); } catch (_) { /* already gone */ }
}

/* ── POST /api/kyc/submit ─────────────────────────────────────────
   Accepts multipart/form-data.
   Fields: id_type (string)
   Files:  id_document (required), selfie (required), address_document (optional)
──────────────────────────────────────────────────────────────────── */
router.post('/submit', requireAuth, (req, res, next) => {
  kycUpload(req, res, async (err) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ success: false, message: 'Each file must be under 5 MB.' });
    }
    if (err) {
      return res.status(400).json({ success: false, message: err.message || 'Upload error.' });
    }

    try {
      const userId = req.user.id;
      const { id_type } = req.body || {};

      const VALID_ID_TYPES = ['passport', 'national_id', 'drivers_license'];
      if (!VALID_ID_TYPES.includes(id_type)) {
        /* clean up uploaded files before responding with error */
        Object.values(req.files || {}).flat().forEach(f => safeDelete(f.filename));
        return res.status(400).json({
          success: false,
          message: 'Invalid ID type. Choose passport, national_id, or drivers_license.',
        });
      }

      const idFile      = req.files?.id_document?.[0];
      const selfieFile  = req.files?.selfie?.[0];
      const addrFile    = req.files?.address_document?.[0];

      if (!idFile || !selfieFile) {
        Object.values(req.files || {}).flat().forEach(f => safeDelete(f.filename));
        return res.status(400).json({
          success: false,
          message: 'Government ID and selfie photo are both required.',
        });
      }

      /* ── Check for existing submission and clean up old files ── */
      const existing = await query(
        'SELECT id, status, id_document_path, selfie_path, address_document_path FROM kyc_submissions WHERE user_id = ?',
        [userId]
      );

      if (existing.rowCount > 0) {
        const old = existing.rows[0];

        /* Don't allow resubmission if already verified */
        if (old.status === 'verified') {
          Object.values(req.files || {}).flat().forEach(f => safeDelete(f.filename));
          return res.status(409).json({
            success: false,
            message: 'Your KYC is already verified. No resubmission needed.',
          });
        }

        /* Delete old files from disk */
        safeDelete(old.id_document_path);
        safeDelete(old.selfie_path);
        safeDelete(old.address_document_path);

        /* Update existing row */
        await query(
          `UPDATE kyc_submissions
             SET status = 'pending', id_type = ?, id_document_path = ?, selfie_path = ?,
                 address_document_path = ?, rejection_reason = NULL,
                 submitted_at = NOW(), reviewed_at = NULL, reviewed_by = NULL
           WHERE user_id = ?`,
          [id_type, idFile.filename, selfieFile.filename, addrFile?.filename || null, userId]
        );
      } else {
        /* New submission */
        await query(
          `INSERT INTO kyc_submissions
             (user_id, status, id_type, id_document_path, selfie_path, address_document_path)
           VALUES (?, 'pending', ?, ?, ?, ?)`,
          [userId, id_type, idFile.filename, selfieFile.filename, addrFile?.filename || null]
        );
      }

      /* Notify user */
      await query(
        'INSERT INTO notifications (user_id, message) VALUES (?, ?)',
        [userId, 'Your KYC documents have been submitted and are under review. We will notify you within 24–48 hours.']
      );

      return res.json({
        success: true,
        message: 'KYC documents submitted successfully. Under review.',
        status: 'pending',
      });
    } catch (dbErr) {
      console.error('[kyc/submit]', dbErr.message);
      /* Clean up uploaded files on DB error */
      Object.values(req.files || {}).flat().forEach(f => safeDelete(f.filename));
      return next(dbErr);
    }
  });
});

/* ── GET /api/kyc/status ──────────────────────────────────────────
   Returns the authenticated user's current KYC status.
──────────────────────────────────────────────────────────────────── */
router.get('/status', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const row = await query(
      `SELECT status, id_type, submitted_at, reviewed_at, rejection_reason
       FROM kyc_submissions WHERE user_id = ?`,
      [userId]
    );

    if (!row.rowCount) {
      return res.json({ success: true, status: 'not_started', kyc: null });
    }

    const kyc = row.rows[0];
    return res.json({
      success: true,
      status: kyc.status,
      kyc: {
        status:           kyc.status,
        id_type:          kyc.id_type,
        submitted_at:     kyc.submitted_at,
        reviewed_at:      kyc.reviewed_at,
        rejection_reason: kyc.rejection_reason,
      },
    });
  } catch (err) {
    console.error('[kyc/status]', err.message);
    return next(err);
  }
});

/* ── GET /api/kyc/file/:filename ──────────────────────────────────
   Serve a KYC document. A user can only access their own files.
   Filename format: {userId}_{fieldname}_{timestamp}{ext}
──────────────────────────────────────────────────────────────────── */
router.get('/file/:filename', requireAuth, (req, res) => {
  const { filename } = req.params;
  const userId = String(req.user.id);

  /* Security: filename must start with the authenticated user's id */
  if (!filename.startsWith(userId + '_') || filename.includes('..') || filename.includes('/')) {
    return res.status(403).json({ success: false, message: 'Access denied.' });
  }

  const filePath = path.join(KYC_UPLOADS_DIR, filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, message: 'File not found.' });
  }

  /* Set appropriate content-type for inline viewing */
  const ext = path.extname(filename).toLowerCase();
  const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.pdf': 'application/pdf' };
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.sendFile(filePath);
});

export default router;
