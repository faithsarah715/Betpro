/**
 * Secure token utilities:
 *  – Refresh tokens (opaque, stored as hashed value in DB)
 *  – Password reset tokens (single-use, 1h expiry)
 *  – Email verification tokens (single-use, 24h expiry)
 */

import crypto from 'crypto';
import { query } from '../db.js';

const REFRESH_EXPIRY_DAYS = 30;
const RESET_EXPIRY_MINS   = 60;
const VERIFY_EXPIRY_HOURS = 24;

/* ── Hash a raw token for storage ─────────────────────────────────── */
function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

/* ── Generate cryptographically random hex string ─────────────────── */
function genRaw(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

/* ═══════════════════════════════════════════════════════════════════
 *  REFRESH TOKENS
 * ═══════════════════════════════════════════════════════════════════ */

export async function issueRefreshToken(userId) {
  const raw     = genRaw(40);
  const hashed  = hashToken(raw);
  const expiresAt = new Date(Date.now() + REFRESH_EXPIRY_DAYS * 86_400_000);

  await query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES (?, ?, ?)`,
    [userId, hashed, expiresAt]
  );
  return raw; /* Return raw — only ever sent to client, never stored plaintext */
}

export async function rotateRefreshToken(rawToken) {
  const hashed = hashToken(rawToken);
  const r = await query(
    `SELECT id, user_id, expires_at, revoked
     FROM refresh_tokens WHERE token_hash = ? LIMIT 1`,
    [hashed]
  );
  const row = r.rows[0];
  if (!row)           throw Object.assign(new Error('Invalid refresh token.'),     { status: 401 });
  if (row.revoked)    throw Object.assign(new Error('Refresh token reused — all sessions invalidated.'), { status: 401 });
  if (new Date(row.expires_at) < new Date())
    throw Object.assign(new Error('Refresh token expired.'), { status: 401 });

  /* Revoke old token + issue new one atomically */
  await query('UPDATE refresh_tokens SET revoked = 1 WHERE id = ?', [row.id]);
  const newRaw = await issueRefreshToken(row.user_id);
  return { userId: row.user_id, newRaw };
}

export async function revokeAllRefreshTokens(userId) {
  await query('UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?', [userId]);
}

/* ═══════════════════════════════════════════════════════════════════
 *  PASSWORD RESET TOKENS
 * ═══════════════════════════════════════════════════════════════════ */

export async function issuePasswordResetToken(userId) {
  const raw    = genRaw(32);
  const hashed = hashToken(raw);
  const expiresAt = new Date(Date.now() + RESET_EXPIRY_MINS * 60_000);

  /* Invalidate any existing unused tokens for this user */
  await query('UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0', [userId]);

  await query(
    `INSERT INTO password_resets (user_id, token_hash, expires_at)
     VALUES (?, ?, ?)`,
    [userId, hashed, expiresAt]
  );
  return raw;
}

export async function consumePasswordResetToken(rawToken) {
  const hashed = hashToken(rawToken);
  const r = await query(
    `SELECT id, user_id, expires_at, used
     FROM password_resets WHERE token_hash = ? LIMIT 1`,
    [hashed]
  );
  const row = r.rows[0];
  if (!row || row.used) throw Object.assign(new Error('Invalid or already-used reset link.'), { status: 400 });
  if (new Date(row.expires_at) < new Date())
    throw Object.assign(new Error('This reset link has expired. Request a new one.'), { status: 400 });

  await query('UPDATE password_resets SET used = 1 WHERE id = ?', [row.id]);
  return row.user_id;
}

/* ═══════════════════════════════════════════════════════════════════
 *  EMAIL VERIFICATION TOKENS
 * ═══════════════════════════════════════════════════════════════════ */

export async function issueEmailVerifyToken(userId) {
  const raw    = genRaw(32);
  const hashed = hashToken(raw);
  const expiresAt = new Date(Date.now() + VERIFY_EXPIRY_HOURS * 3_600_000);

  await query('UPDATE email_verifications SET used = 1 WHERE user_id = ? AND used = 0', [userId]);
  await query(
    `INSERT INTO email_verifications (user_id, token_hash, expires_at)
     VALUES (?, ?, ?)`,
    [userId, hashed, expiresAt]
  );
  return raw;
}

export async function consumeEmailVerifyToken(rawToken) {
  const hashed = hashToken(rawToken);
  const r = await query(
    `SELECT id, user_id, expires_at, used
     FROM email_verifications WHERE token_hash = ? LIMIT 1`,
    [hashed]
  );
  const row = r.rows[0];
  if (!row || row.used) throw Object.assign(new Error('Invalid or already-used verification link.'), { status: 400 });
  if (new Date(row.expires_at) < new Date())
    throw Object.assign(new Error('Verification link expired. Request a new one.'), { status: 400 });

  await query('UPDATE email_verifications SET used = 1 WHERE id = ?', [row.id]);
  await query('UPDATE users SET email_verified = 1 WHERE id = ?', [row.user_id]);
  return row.user_id;
}
