import { query } from '../db.js';

/**
 * Core logging function — fire-and-forget, never throws.
 */
export async function logAudit({
  action, entity = null, entityId = null,
  userId = null, adminEmail = null,
  ip = null, userAgent = null,
  details = null, success = true,
}) {
  try {
    await query(
      `INSERT INTO audit_logs
         (action, entity, entity_id, user_id, admin_email,
          ip_address, user_agent, details, success, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        action,
        entity     ?? null,
        entityId   ?? null,
        userId     ?? null,
        adminEmail ?? null,
        ip         ?? null,
        userAgent  ?? null,
        details ? JSON.stringify(details) : null,
        success ? 1 : 0,
      ]
    );
  } catch (_e) {
    /* Audit failure must never crash main flow */
  }
}

/**
 * Express middleware factory — attaches to a route and logs after
 * the response JSON is sent (non-blocking, uses setImmediate).
 */
export function auditMiddleware(action, entity = null) {
  return (req, res, next) => {
    const origJson = res.json.bind(res);
    res.json = function (data) {
      const result = origJson(data);
      setImmediate(() => logAudit({
        action,
        entity,
        entityId:   req.params?.id ?? req.body?.id ?? null,
        userId:     req.user?.id   ?? null,
        adminEmail: req.admin?.email ?? null,
        ip:         req.ip ?? req.socket?.remoteAddress,
        userAgent:  req.get('user-agent'),
        details: {
          method: req.method,
          path:   req.originalUrl,
          keys:   req.body
            ? Object.keys(req.body).filter(k => !['password', 'token', 'pin'].includes(k))
            : [],
        },
        success: res.statusCode < 400,
      }));
      return result;
    };
    next();
  };
}
