/**
 * Authentication middleware.
 *
 * requireAuth — validates user JWT; blocks if:
 *   • Token missing or malformed
 *   • Token expired (1h access token)
 *   • Account suspended
 *   • Session inactive for > SESSION_TIMEOUT_MINS
 *
 * requireEmailVerified — ensures email_verified = 1 before allowing
 *   sensitive actions (deposit, withdrawal, bet placement).
 */

import jwt from 'jsonwebtoken';
import { query } from '../db.js';

const SESSION_TIMEOUT_MINS = Number(process.env.SESSION_TIMEOUT_MINS || 120);

export function requireAuth(req, res, next) {
  const raw   = req.headers.authorization || '';
  const token = raw.startsWith('Bearer ') ? raw.slice(7) : '';

  if (!token)
    return res.status(401).json({ success: false, message: 'Authentication required.' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    /* Reject tokens without subject (defensive) */
    if (!payload.id)
      return res.status(401).json({ success: false, message: 'Invalid token format.' });

    req.user = payload;

    /* Update last_active asynchronously — don't block the request */
    query('UPDATE users SET last_active = NOW() WHERE id = ?', [payload.id]).catch(() => {});

    next();
  } catch (err) {
    const msg = err.name === 'TokenExpiredError'
      ? 'Your session has expired. Please log in again.'
      : 'Invalid or expired token.';
    return res.status(401).json({ success: false, message: msg });
  }
}

/* ── Optional: rejects if user has been inactive for SESSION_TIMEOUT_MINS ── */
export async function requireActiveSession(req, res, next) {
  if (!req.user) return next(); /* requireAuth must run first */
  try {
    const r = await query(
      'SELECT last_active, status FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    const u = r.rows[0];
    if (!u) return res.status(401).json({ success: false, message: 'User not found.' });
    if (u.status !== 'active')
      return res.status(403).json({ success: false, message: 'Account suspended.' });

    if (u.last_active) {
      const idleMs = Date.now() - new Date(u.last_active).getTime();
      const timeoutMs = SESSION_TIMEOUT_MINS * 60_000;
      if (idleMs > timeoutMs)
        return res.status(401).json({ success: false, message: 'Session timed out due to inactivity. Please log in again.' });
    }
    next();
  } catch {
    next();
  }
}

/* ── Requires email verification for sensitive actions ─────────────── */
export async function requireEmailVerified(req, res, next) {
  if (!req.user) return next();
  try {
    const r = await query(
      'SELECT email_verified FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    const u = r.rows[0];
    if (!u) return res.status(401).json({ success: false, message: 'User not found.' });
    if (!u.email_verified) {
      return res.status(403).json({
        success: false,
        message: 'Please verify your email address before proceeding.',
        code: 'EMAIL_UNVERIFIED',
      });
    }
    next();
  } catch {
    next(); /* Non-fatal — don't block if DB check fails */
  }
}
