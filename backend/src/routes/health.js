import express from 'express';
import os      from 'os';
import { query }         from '../db.js';
import { requireAdminKey } from '../middleware/admin.js';

const router = express.Router();

/* GET /api/admin/health — full system health check */
router.get('/', requireAdminKey, async (_req, res) => {
  const t0 = Date.now();

  const [dbResult, statsResult] = await Promise.allSettled([
    _checkDatabase(),
    _getStats(),
  ]);

  const mem     = process.memoryUsage();
  const osTotal = os.totalmem();
  const osFree  = os.freemem();
  const uptime  = process.uptime();
  const cpus    = os.cpus();
  const load    = os.loadavg();

  const db     = dbResult.status === 'fulfilled' ? dbResult.value : { ok: false, error: dbResult.reason?.message };
  const stats  = statsResult.status === 'fulfilled' ? statsResult.value : {};

  /* Determine overall status */
  const allOk = db.ok;
  const overallStatus = allOk ? 'healthy' : 'degraded';

  return res.json({
    success: true,
    data: {
      overall:   overallStatus,
      timestamp: new Date().toISOString(),
      response_ms: Date.now() - t0,

      services: {
        backend: {
          status:      'running',
          uptime_secs: Math.floor(uptime),
          uptime_human: _humanUptime(uptime),
          pid:         process.pid,
          node:        process.version,
          env:         process.env.NODE_ENV || 'development',
        },
        database: {
          status:     db.ok ? 'connected' : 'error',
          latency_ms: db.latency ?? null,
          host:       process.env.DB_HOST,
          name:       process.env.DB_NAME,
          error:      db.error ?? null,
        },
        payment_gateway: {
          status:   (process.env.PAYSTACK_SECRET_KEY || process.env.FLW_SECRET_KEY) ? 'configured' : 'not_configured',
          provider: process.env.PAYSTACK_SECRET_KEY ? 'Paystack' : (process.env.FLW_SECRET_KEY ? 'Flutterwave' : 'None'),
        },
        email: {
          status: (process.env.SMTP_HOST || process.env.MAILER_HOST) ? 'configured' : 'not_configured',
          host:   process.env.SMTP_HOST || process.env.MAILER_HOST || null,
        },
        sports_api:  { status: 'internal', note: 'Using internal match data' },
        queue:       { status: 'in_process', note: 'No external queue configured' },
        cache:       { status: 'in_memory', note: 'Using in-process cache' },
      },

      resources: {
        memory: {
          system_total_mb:  Math.round(osTotal / 1048576),
          system_free_mb:   Math.round(osFree / 1048576),
          system_used_mb:   Math.round((osTotal - osFree) / 1048576),
          system_used_pct:  Math.round(((osTotal - osFree) / osTotal) * 100),
          process_rss_mb:   Math.round(mem.rss / 1048576),
          heap_used_mb:     Math.round(mem.heapUsed / 1048576),
          heap_total_mb:    Math.round(mem.heapTotal / 1048576),
        },
        cpu: {
          count:        cpus.length,
          model:        cpus[0]?.model ?? 'Unknown',
          load_1m:      load[0].toFixed(2),
          load_5m:      load[1].toFixed(2),
          load_15m:     load[2].toFixed(2),
        },
      },

      stats: stats,
    },
  });
});

async function _checkDatabase() {
  const t0 = Date.now();
  await query('SELECT 1');
  return { ok: true, latency: Date.now() - t0 };
}

async function _getStats() {
  const checks = await Promise.allSettled([
    query('SELECT COUNT(*) AS n FROM users'),
    query('SELECT COUNT(*) AS n FROM bets    WHERE created_at > NOW() - INTERVAL 24 HOUR'),
    query('SELECT COUNT(*) AS n FROM deposits WHERE created_at > NOW() - INTERVAL 24 HOUR'),
    query('SELECT COUNT(*) AS n FROM fraud_alerts WHERE status = "open"'),
    query('SELECT COUNT(*) AS n FROM error_reports WHERE created_at > NOW() - INTERVAL 24 HOUR'),
    query('SELECT COUNT(*) AS n FROM audit_logs   WHERE created_at > NOW() - INTERVAL 1 HOUR'),
    query('SELECT COUNT(*) AS n FROM users WHERE created_at > NOW() - INTERVAL 24 HOUR'),
    query('SELECT COALESCE(SUM(amount),0) AS n FROM deposits WHERE status="approved" AND created_at > NOW() - INTERVAL 24 HOUR'),
  ]);

  const [users, bets24h, deposits24h, fraudOpen, errors24h, requests1h, newUsers24h, depositAmt24h] =
    checks.map(c => c.status === 'fulfilled' ? Number(c.value.rows[0]?.n ?? 0) : 0);

  return { users, bets24h, deposits24h, fraudOpen, errors24h, requests1h, newUsers24h, depositAmt24h };
}

function _humanUptime(secs) {
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = Math.floor(secs % 60);
  return `${d}d ${h}h ${m}m ${s}s`;
}

export default router;
