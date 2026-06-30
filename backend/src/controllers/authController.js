/**
 * Auth controller — handles:
 *  register, login, refresh, logout,
 *  forgot-password, reset-password,
 *  send-verify-email, verify-email
 */

import crypto   from 'crypto';
import bcrypt   from 'bcryptjs';
import jwt      from 'jsonwebtoken';
import { findUserByEmail } from '../models/userModel.js';
import { query }           from '../db.js';
import {
  issueRefreshToken,
  rotateRefreshToken,
  revokeAllRefreshTokens,
  issuePasswordResetToken,
  consumePasswordResetToken,
  issueEmailVerifyToken,
  consumeEmailVerifyToken,
} from '../utils/tokens.js';
import {
  sendEmailVerification,
  sendPasswordResetEmail,
} from '../utils/email.js';

const ACCESS_EXPIRY  = process.env.JWT_EXPIRY  || '1h';
const FRONTEND_URL   = process.env.FRONTEND_URL || 'http://127.0.0.1:5500';

/* ── Referral code generator ──────────────────────────────────────── */
const REF_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function buildCode(fullName) {
  const prefix = String(fullName).replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 3).padEnd(3, 'X');
  let suffix = '';
  for (let i = 0; i < 5; i++) suffix += REF_CHARS[Math.floor(Math.random() * REF_CHARS.length)];
  return prefix + suffix;
}
async function generateUniqueCode(fullName) {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = buildCode(fullName);
    const { rowCount } = await query('SELECT id FROM users WHERE referral_code = ? LIMIT 1', [code]);
    if (!rowCount) return code;
  }
  return ('REF' + Date.now().toString(36).toUpperCase()).slice(0, 8);
}

/* ── Sign a short-lived access token ─────────────────────────────── */
function signAccess(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: ACCESS_EXPIRY, issuer: 'betpro', audience: 'betpro-client' }
  );
}

/* ── Set refresh token as httpOnly cookie ─────────────────────────── */
function setRefreshCookie(res, rawToken) {
  res.cookie('bp_rt', rawToken, {
    httpOnly:  true,
    secure:    process.env.NODE_ENV === 'production',
    sameSite:  'Strict',
    maxAge:    30 * 24 * 60 * 60 * 1000, /* 30 days */
    path:      '/api/auth/refresh',
  });
}

function clearRefreshCookie(res) {
  res.clearCookie('bp_rt', { path: '/api/auth/refresh' });
}

/* ═══════════════════════════════════════════════════════════════════
 *  POST /api/auth/register
 * ═══════════════════════════════════════════════════════════════════ */
export async function register(req, res) {
  try {
    const { full_name, email, password, referralCode } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();

    const existing = await findUserByEmail(normalizedEmail);
    if (existing)
      return res.status(409).json({ success: false, message: 'An account with that email already exists.' });

    const password_hash = await bcrypt.hash(String(password), 12);

    /* Referral lookup */
    let referrerId = null;
    const code = String(referralCode || '').trim().toUpperCase();
    if (code) {
      const refRow = await query(
        'SELECT id, affiliate_suspended FROM users WHERE referral_code = ? LIMIT 1', [code]
      );
      if (refRow.rowCount && !refRow.rows[0].affiliate_suspended)
        referrerId = refRow.rows[0].id;
    }

    const newCode = await generateUniqueCode(String(full_name).trim());

    await query(
      `INSERT INTO users (full_name, email, password_hash, balance, status, email_verified, referral_code, referred_by)
       VALUES (?, ?, ?, 0.00, 'active', 0, ?, ?)`,
      [String(full_name).trim(), normalizedEmail, password_hash, newCode, referrerId]
    );

    /* Fetch new user ID */
    const newUser = await query('SELECT id FROM users WHERE email = ? LIMIT 1', [normalizedEmail]);
    const newUserId = newUser.rows[0]?.id;

    /* Referral relationship */
    if (referrerId && newUserId) {
      await query(
        `INSERT INTO referrals (referrer_id, referred_id, status)
         VALUES (?, ?, 'pending') ON DUPLICATE KEY UPDATE referrer_id = referrer_id`,
        [referrerId, newUserId]
      );
    }

    /* Send verification email (non-fatal) */
    if (newUserId) {
      try {
        const token = await issueEmailVerifyToken(newUserId);
        const link  = `${FRONTEND_URL}/verify-email.html?token=${token}`;
        await sendEmailVerification({ to: normalizedEmail, full_name: String(full_name).trim(), link });
      } catch (_) {}
    }

    return res.status(201).json({
      success: true,
      message: 'Registration successful. Please check your email to verify your account.',
      referral_code: newCode,
    });
  } catch (err) {
    console.error('[register]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/* ═══════════════════════════════════════════════════════════════════
 *  POST /api/auth/login
 * ═══════════════════════════════════════════════════════════════════ */
export async function login(req, res) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await findUserByEmail(normalizedEmail);

    /* Generic message prevents user enumeration */
    const INVALID = { success: false, message: 'Invalid email or password.' };

    if (!user) return res.status(401).json(INVALID);

    const match = await bcrypt.compare(String(password), user.password_hash);
    if (!match) {
      /* Increment failed login counter asynchronously */
      query('UPDATE users SET failed_logins = COALESCE(failed_logins, 0) + 1 WHERE id = ?', [user.id]).catch(() => {});
      return res.status(401).json(INVALID);
    }

    if (user.status !== 'active')
      return res.status(403).json({ success: false, message: 'Your account has been suspended. Contact support.' });

    /* Reset failed login counter on success */
    query('UPDATE users SET failed_logins = 0, last_active = NOW() WHERE id = ?', [user.id]).catch(() => {});

    const accessToken  = signAccess(user);
    const refreshToken = await issueRefreshToken(user.id);

    setRefreshCookie(res, refreshToken);

    return res.json({
      success: true,
      message: 'Login successful.',
      token:         accessToken,
      refresh_token: refreshToken, /* Also in body for mobile clients that can't use cookies */
      user: {
        id:             user.id,
        full_name:      user.full_name,
        email:          user.email,
        balance:        Number(user.balance),
        status:         user.status,
        email_verified: Boolean(user.email_verified),
      },
    });
  } catch (err) {
    console.error('[login]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/* ═══════════════════════════════════════════════════════════════════
 *  POST /api/auth/refresh  — rotate refresh token → new access token
 * ═══════════════════════════════════════════════════════════════════ */
export async function refreshToken(req, res) {
  /* Accept token from cookie (web) or request body (mobile) */
  const raw = req.cookies?.bp_rt || req.body?.refresh_token;
  if (!raw) return res.status(401).json({ success: false, message: 'Refresh token required.' });

  try {
    const { userId, newRaw } = await rotateRefreshToken(raw);

    const userRes = await query(
      'SELECT id, email, full_name, balance, status FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    const user = userRes.rows[0];
    if (!user || user.status !== 'active')
      return res.status(403).json({ success: false, message: 'Account inactive.' });

    const accessToken = signAccess(user);
    setRefreshCookie(res, newRaw);

    return res.json({
      success:       true,
      token:         accessToken,
      refresh_token: newRaw,
    });
  } catch (err) {
    clearRefreshCookie(res);
    return res.status(err.status || 401).json({ success: false, message: err.message });
  }
}

/* ═══════════════════════════════════════════════════════════════════
 *  POST /api/auth/logout
 * ═══════════════════════════════════════════════════════════════════ */
export async function logout(req, res) {
  const raw = req.cookies?.bp_rt || req.body?.refresh_token;
  if (raw) {
    try {
      const hash = crypto.createHash('sha256').update(raw).digest('hex');
      await query('UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ? LIMIT 1', [hash]);
    } catch (_) {}
  }
  clearRefreshCookie(res);
  return res.json({ success: true, message: 'Logged out.' });
}

/* ═══════════════════════════════════════════════════════════════════
 *  POST /api/auth/logout-all  — invalidate ALL refresh tokens
 * ═══════════════════════════════════════════════════════════════════ */
export async function logoutAll(req, res) {
  if (!req.user) return res.status(401).json({ success: false, message: 'Not authenticated.' });
  await revokeAllRefreshTokens(req.user.id);
  clearRefreshCookie(res);
  return res.json({ success: true, message: 'All sessions terminated.' });
}

/* ═══════════════════════════════════════════════════════════════════
 *  POST /api/auth/forgot-password
 * ═══════════════════════════════════════════════════════════════════ */
export async function forgotPassword(req, res) {
  /* Always return same response to prevent email enumeration */
  const OK = { success: true, message: 'If that email is registered, a reset link has been sent.' };

  try {
    const normalizedEmail = String(req.body.email).trim().toLowerCase();
    const r = await query('SELECT id, full_name, status FROM users WHERE email = ? LIMIT 1', [normalizedEmail]);
    const user = r.rows[0];

    /* Don't reveal whether email exists */
    if (!user || user.status !== 'active') return res.json(OK);

    const raw  = await issuePasswordResetToken(user.id);
    const link = `${FRONTEND_URL}/reset-password.html?token=${raw}`;
    await sendPasswordResetEmail({ to: normalizedEmail, full_name: user.full_name, link });
  } catch (err) {
    console.error('[forgotPassword]', err.message);
  }
  return res.json(OK);
}

/* ═══════════════════════════════════════════════════════════════════
 *  POST /api/auth/reset-password
 * ═══════════════════════════════════════════════════════════════════ */
export async function resetPassword(req, res) {
  try {
    const { token, new_password } = req.body;

    const userId = await consumePasswordResetToken(String(token).trim());
    const hash   = await bcrypt.hash(String(new_password), 12);

    await query('UPDATE users SET password_hash = ?, failed_logins = 0 WHERE id = ?', [hash, userId]);

    /* Revoke all refresh tokens — forces re-login everywhere */
    await revokeAllRefreshTokens(userId);

    clearRefreshCookie(res);
    return res.json({ success: true, message: 'Password reset successfully. Please log in.' });
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
}

/* ═══════════════════════════════════════════════════════════════════
 *  POST /api/auth/send-verification
 * ═══════════════════════════════════════════════════════════════════ */
export async function sendVerificationEmail(req, res) {
  if (!req.user) return res.status(401).json({ success: false, message: 'Not authenticated.' });
  try {
    const r = await query(
      'SELECT email, full_name, email_verified FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    const user = r.rows[0];
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (user.email_verified)
      return res.json({ success: true, message: 'Email already verified.' });

    const raw  = await issueEmailVerifyToken(req.user.id);
    const link = `${FRONTEND_URL}/verify-email.html?token=${raw}`;
    await sendEmailVerification({ to: user.email, full_name: user.full_name, link });

    return res.json({ success: true, message: 'Verification email sent. Please check your inbox.' });
  } catch (err) {
    console.error('[sendVerificationEmail]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/* ═══════════════════════════════════════════════════════════════════
 *  GET /api/auth/verify-email?token=...
 * ═══════════════════════════════════════════════════════════════════ */
export async function verifyEmail(req, res) {
  try {
    const raw = String(req.query.token || '').trim();
    if (!raw) return res.status(400).json({ success: false, message: 'Token required.' });

    await consumeEmailVerifyToken(raw);
    return res.json({ success: true, message: 'Email verified successfully.' });
  } catch (err) {
    return res.status(err.status || 400).json({ success: false, message: err.message });
  }
}
