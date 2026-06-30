import express from 'express';
import bcrypt   from 'bcryptjs';
import {
  register,
  login,
  refreshToken,
  logout,
  logoutAll,
  forgotPassword,
  resetPassword,
  sendVerificationEmail,
  verifyEmail,
} from '../controllers/authController.js';
import { requireAuth, requireEmailVerified } from '../middleware/auth.js';
import {
  validateRegister,
  validateLogin,
  validateChangePassword,
  validateForgotPassword,
  validateResetPassword,
  checkValidation,
} from '../middleware/validate.js';
import { query } from '../db.js';

const router = express.Router();

/* ── Authentication ──────────────────────────────────────────────── */
router.post('/register',          validateRegister,       register);
router.post('/login',             validateLogin,          login);
router.post('/refresh',           refreshToken);
router.post('/logout',            logout);
router.post('/logout-all',        requireAuth,            logoutAll);

/* ── Password reset ──────────────────────────────────────────────── */
router.post('/forgot-password',   validateForgotPassword, forgotPassword);
router.post('/reset-password',    validateResetPassword,  resetPassword);

/* ── Email verification ───────────────────────────────────────────── */
router.post('/send-verification', requireAuth,            sendVerificationEmail);
router.get('/verify-email',                               verifyEmail);

/* ── Profile ─────────────────────────────────────────────────────── */
router.get('/me', requireAuth, async (req, res) => {
  try {
    const r = await query(
      `SELECT id, full_name, email, balance, status, email_verified,
              username, phone_number, country, created_at
       FROM users WHERE id = ?`,
      [req.user.id]
    );
    if (!r.rowCount)
      return res.status(404).json({ success: false, message: 'User not found.' });

    const u = r.rows[0];
    return res.json({
      success: true,
      user: {
        id:             u.id,
        full_name:      u.full_name,
        email:          u.email,
        balance:        Number(u.balance),
        status:         u.status,
        email_verified: Boolean(u.email_verified),
        username:       u.username     || null,
        phone_number:   u.phone_number || null,
        country:        u.country      || null,
        created_at:     u.created_at,
      },
    });
  } catch (err) {
    console.error('[GET /me]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── Profile update ──────────────────────────────────────────────── */
router.patch('/profile', requireAuth, [
  /* Inline validators for profile */
  (req, _res, next) => {
    req.body.full_name = String(req.body.full_name || '').trim();
    next();
  },
  checkValidation,
], async (req, res) => {
  const { full_name, username, phone_number, country } = req.body || {};

  const trimName = String(full_name || '').trim();
  if (!trimName || trimName.length < 2 || trimName.length > 100)
    return res.status(400).json({ success: false, message: 'Full name must be 2–100 characters.' });

  const trimUsername = username ? String(username).trim() : null;
  if (trimUsername && !/^[a-zA-Z0-9_]{3,30}$/.test(trimUsername))
    return res.status(400).json({ success: false, message: 'Username must be 3–30 chars (letters, numbers, underscores).' });

  const trimPhone = phone_number ? String(phone_number).trim() : null;
  if (trimPhone && !/^\+?[\d\s\-().]{7,20}$/.test(trimPhone))
    return res.status(400).json({ success: false, message: 'Enter a valid phone number.' });

  const trimCountry = country ? String(country).trim().slice(0, 80) : null;

  try {
    await query(
      'UPDATE users SET full_name = ?, username = ?, phone_number = ?, country = ? WHERE id = ?',
      [trimName, trimUsername, trimPhone, trimCountry, req.user.id]
    );
    const r  = await query(
      `SELECT id, full_name, email, balance, status, email_verified,
              username, phone_number, country, created_at
       FROM users WHERE id = ?`,
      [req.user.id]
    );
    const u = r.rows[0];
    return res.json({
      success: true,
      message: 'Profile updated.',
      user: {
        id:             u.id,
        full_name:      u.full_name,
        email:          u.email,
        balance:        Number(u.balance),
        status:         u.status,
        email_verified: Boolean(u.email_verified),
        username:       u.username     || null,
        phone_number:   u.phone_number || null,
        country:        u.country      || null,
        created_at:     u.created_at,
      },
    });
  } catch (err) {
    console.error('[PATCH /profile]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── Change password ─────────────────────────────────────────────── */
router.post('/change-password', requireAuth, validateChangePassword, async (req, res) => {
  const { current_password, new_password } = req.body;
  try {
    const r = await query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    if (!r.rowCount) return res.status(404).json({ success: false, message: 'User not found.' });

    const valid = await bcrypt.compare(String(current_password), r.rows[0].password_hash);
    if (!valid) return res.status(400).json({ success: false, message: 'Current password is incorrect.' });

    if (current_password === new_password)
      return res.status(400).json({ success: false, message: 'New password must differ from current.' });

    const hash = await bcrypt.hash(String(new_password), 12);
    await query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);

    /* Revoke all refresh tokens — forces re-login on other devices */
    const { revokeAllRefreshTokens } = await import('../utils/tokens.js');
    await revokeAllRefreshTokens(req.user.id);

    return res.json({ success: true, message: 'Password changed. Please log in again.' });
  } catch (err) {
    console.error('[POST /change-password]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

export default router;
