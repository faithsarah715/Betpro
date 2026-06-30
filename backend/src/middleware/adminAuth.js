/**
 * Shared JWT admin authentication middleware.
 * Imported by both admin.js and ops.js so the guard is DRY.
 */
import jwt from 'jsonwebtoken';

export function requireAdmin(req, res, next) {
  const raw   = req.headers.authorization || '';
  const token = raw.startsWith('Bearer ') ? raw.slice(7) : '';
  if (!token)
    return res.status(401).json({ success: false, message: 'Admin authentication required.' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      issuer:   'betpro',
      audience: 'betpro-admin',
    });
    if (payload.role !== 'admin')
      return res.status(403).json({ success: false, message: 'Admin access denied.' });
    req.admin = payload;
    next();
  } catch (err) {
    const msg = err.name === 'TokenExpiredError'
      ? 'Admin session expired. Please log in again.'
      : 'Invalid or expired admin token.';
    return res.status(401).json({ success: false, message: msg });
  }
}
