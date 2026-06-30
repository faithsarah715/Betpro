/**
 * PM2 ecosystem — BETPRO backend
 * ------------------------------------------------------------------
 * Start:    pm2 start ecosystem.config.cjs --env production
 * Reload:   pm2 reload betpro-api            (zero-downtime)
 * Logs:     pm2 logs betpro-api
 * Monitor:  pm2 monit
 * Boot:     pm2 startup && pm2 save          (restart on server reboot)
 *
 * Secrets are NOT defined here — they load from backend/.env +
 * backend/.env.production via Node's --env-file flags (node_args below).
 * This file contains no credentials and is safe to commit.
 * ------------------------------------------------------------------
 */
module.exports = {
  apps: [
    {
      name: 'betpro-api',
      cwd: './backend',
      script: 'server.js',

      /* Load env from .env then .env.production (later file wins). */
      node_args: '--env-file=.env --env-file=.env.production',

      /* Cluster mode for multi-core throughput + zero-downtime reloads.
         server.js guards scheduled jobs to NODE_APP_INSTANCE '0' so the
         fraud scan runs once, not once per worker. */
      exec_mode: 'cluster',
      instances: 'max',

      /* Restart policy */
      autorestart: true,
      max_restarts: 10,
      min_uptime: '20s',
      restart_delay: 4000,
      max_memory_restart: '500M',

      /* Graceful shutdown — server.js handles SIGTERM (drain + close pool) */
      kill_timeout: 12000,
      wait_ready: false,

      env: {
        NODE_ENV: 'production',
      },

      /* Logs (rotate with: pm2 install pm2-logrotate) */
      time: true,
      merge_logs: true,
      out_file: './logs/betpro-out.log',
      error_file: './logs/betpro-error.log',
    },
  ],
};
