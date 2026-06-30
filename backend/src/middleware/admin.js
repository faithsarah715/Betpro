export function requireAdminKey(req, res, next) {
  const provided = req.headers['x-admin-key'];
  const expected = process.env.ADMIN_KEY;

  if (!expected) {
    console.error('[requireAdminKey] ADMIN_KEY is not set in .env');
    return res.status(500).json({ success: false, message: 'Server misconfiguration.' });
  }

  if (!provided || provided !== expected) {
    return res.status(403).json({ success: false, message: 'Admin access denied.' });
  }

  next();
}
