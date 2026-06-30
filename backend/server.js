/* ── Environment loading ──────────────────────────────────────────────────────
 * Primary:  npm scripts pass --env-file=.env --env-file=.env.{NODE_ENV}
 *           (Node 20.6+ built-in; later file wins for duplicate keys)
 * Fallback: `import 'dotenv/config'` covers direct `node server.js` runs
 *           that skip the npm scripts. dotenv does NOT override vars that
 *           --env-file already set (override:false is the default).
 * ───────────────────────────────────────────────────────────────────────────*/
import 'dotenv/config';

import express       from 'express';
import cors          from 'cors';
import helmet        from 'helmet';
import compression   from 'compression';
import morgan        from 'morgan';
import rateLimit     from 'express-rate-limit';
import cookieParser  from 'cookie-parser';
import path          from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

import { pool, query } from './config/db.js';

import authRoutes          from './src/routes/auth.js';
import matchesRoutes       from './src/routes/matches.js';
import accountRoutes       from './src/routes/account.js';
import betsRoutes          from './src/routes/bets.js';
import adminRoutes         from './src/routes/admin.js';
import userRoutes          from './src/routes/user.js';
import depositsRoutes      from './src/routes/deposits.js';
import withdrawalsRoutes   from './src/routes/withdrawals.js';
import notificationsRoutes       from './src/routes/notifications.js';
import paymentsRoutes            from './src/routes/payments.js';
import responsibleGamblingRoutes from './src/routes/responsibleGambling.js';
import liveRoutes                from './src/routes/live.js';
import affiliateRoutes           from './src/routes/affiliate.js';
import affiliateAdminRoutes      from './src/routes/affiliateAdmin.js';
import kycRoutes                 from './src/routes/kyc.js';
import kycAdminRoutes            from './src/routes/kycAdmin.js';
import cashoutRoutes             from './src/routes/cashout.js';
import opsRoutes                 from './src/routes/ops.js';
import betbuilderRoutes          from './src/routes/betbuilder.js';
import personalizationRoutes     from './src/routes/personalization.js';

/* ── Phase 6: Production Readiness ──────────────────────────────── */
import healthRoutes              from './src/routes/health.js';
import auditLogsRoutes           from './src/routes/auditLogs.js';
import fraudDetectionRoutes      from './src/routes/fraudDetection.js';
import errorReportsRoutes        from './src/routes/errorReports.js';
import reportsRoutes             from './src/routes/reports.js';
import { runScheduledFraudScan } from './src/middleware/fraudDetector.js';

/* ─────────────────────────────────────────────────────────────────────
 * 1. ENVIRONMENT VALIDATION
 *    Fails fast before the server binds to any port.
 * ───────────────────────────────────────────────────────────────────*/
const REQUIRED_ENV = [
  'DB_HOST', 'DB_USER', 'DB_NAME',
  'JWT_SECRET',
  'ADMIN_EMAIL', 'ADMIN_PASSWORD', 'ADMIN_KEY',
  'FRONTEND_URL',
];
const missingEnv = REQUIRED_ENV.filter(k => !process.env[k]);
if (missingEnv.length) {
  console.error('\n❌  Server cannot start — missing required .env variables:');
  missingEnv.forEach(k => console.error(`     • ${k}`));
  console.error('\n   Copy backend/.env.example → backend/.env and fill in the values.\n');
  process.exit(1);
}

const ENV    = process.env.NODE_ENV || 'development';
const isProd = ENV === 'production';
const isStaging = ENV === 'staging';
const isDev  = ENV === 'development';

/* Block startup in production if any secret is still the default placeholder */
const INSECURE_DEFAULTS = {
  JWT_SECRET:     'betpro_super_secret_key_change_me',
  ADMIN_KEY:      'betpro-admin-2024',
  ADMIN_PASSWORD: 'Admin@2024',
};
for (const [key, placeholder] of Object.entries(INSECURE_DEFAULTS)) {
  if (process.env[key] === placeholder) {
    if (isProd) {
      console.error(`\n❌  PRODUCTION BLOCKED: ${key} is set to an insecure default value. Update .env.\n`);
      process.exit(1);
    }
    console.warn(`⚠️   ${key} is using the default placeholder — change before deploying to production.`);
  }
}

/* ─────────────────────────────────────────────────────────────────────
 * 2. SCHEMA MIGRATIONS  (idempotent — safe to run on every startup)
 * ───────────────────────────────────────────────────────────────────*/
async function runMigrations() {
  /* settlement idempotency column on matches */
  try {
    await query('ALTER TABLE matches ADD COLUMN result VARCHAR(20) DEFAULT NULL');
  } catch (e) {
    if (e.code !== 'ER_DUP_FIELDNAME') console.error('[migration] matches.result:', e.message);
  }

  /* notifications */
  try {
    await query(`CREATE TABLE IF NOT EXISTS notifications (
      id          BIGINT AUTO_INCREMENT PRIMARY KEY,
      user_id     BIGINT NOT NULL,
      message     TEXT NOT NULL,
      is_read     TINYINT(1) NOT NULL DEFAULT 0,
      created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) {
    console.error('[migration] notifications:', e.message);
  }

  /* deposits: reference + admin_note */
  for (const col of [
    ['reference',  'VARCHAR(60)  DEFAULT NULL'],
    ['admin_note', 'VARCHAR(255) DEFAULT NULL'],
  ]) {
    try { await query(`ALTER TABLE deposits ADD COLUMN ${col[0]} ${col[1]}`); }
    catch (e) { if (e.code !== 'ER_DUP_FIELDNAME') console.error(`[migration] deposits.${col[0]}:`, e.message); }
  }

  /* withdrawals: reference + admin_note */
  for (const col of [
    ['reference',  'VARCHAR(60)  DEFAULT NULL'],
    ['admin_note', 'VARCHAR(255) DEFAULT NULL'],
  ]) {
    try { await query(`ALTER TABLE withdrawals ADD COLUMN ${col[0]} ${col[1]}`); }
    catch (e) { if (e.code !== 'ER_DUP_FIELDNAME') console.error(`[migration] withdrawals.${col[0]}:`, e.message); }
  }

  /* profile extended fields */
  for (const [col, def] of [
    ['username',     'VARCHAR(50)  DEFAULT NULL'],
    ['phone_number', 'VARCHAR(20)  DEFAULT NULL'],
    ['country',      'VARCHAR(80)  DEFAULT NULL'],
  ]) {
    try {
      await query(`ALTER TABLE users ADD COLUMN ${col} ${def}`);
    } catch (e) {
      if (e.code !== 'ER_DUP_FIELDNAME') console.error(`[migration] users.${col}:`, e.message);
    }
  }

  /* responsible gambling — limits */
  try {
    await query(`CREATE TABLE IF NOT EXISTS gambling_limits (
      user_id                 BIGINT NOT NULL PRIMARY KEY,
      daily_deposit           DECIMAL(14,2) DEFAULT NULL,
      weekly_deposit          DECIMAL(14,2) DEFAULT NULL,
      monthly_deposit         DECIMAL(14,2) DEFAULT NULL,
      daily_bet               DECIMAL(14,2) DEFAULT NULL,
      session_reminder_mins   INT           DEFAULT NULL,
      pending_daily_deposit   DECIMAL(14,2) DEFAULT NULL,
      pending_weekly_deposit  DECIMAL(14,2) DEFAULT NULL,
      pending_monthly_deposit DECIMAL(14,2) DEFAULT NULL,
      pending_daily_bet       DECIMAL(14,2) DEFAULT NULL,
      pending_effective_at    TIMESTAMP     NULL DEFAULT NULL,
      updated_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) {
    console.error('[migration] gambling_limits:', e.message);
  }

  /* responsible gambling — self-exclusions */
  try {
    await query(`CREATE TABLE IF NOT EXISTS self_exclusions (
      id          BIGINT AUTO_INCREMENT PRIMARY KEY,
      user_id     BIGINT NOT NULL,
      duration    ENUM('24h','7d','30d','permanent') NOT NULL,
      ends_at     DATETIME NULL,
      created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_se_user (user_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) {
    console.error('[migration] self_exclusions:', e.message);
  }

  /* ── KYC submissions ─────────────────────────────────────────────── */
  try {
    await query(`CREATE TABLE IF NOT EXISTS kyc_submissions (
      id                     BIGINT AUTO_INCREMENT PRIMARY KEY,
      user_id                BIGINT NOT NULL,
      status                 ENUM('pending','verified','rejected') NOT NULL DEFAULT 'pending',
      id_type                ENUM('passport','national_id','drivers_license') NOT NULL,
      id_document_path       VARCHAR(300) NOT NULL,
      selfie_path            VARCHAR(300) NOT NULL,
      address_document_path  VARCHAR(300) DEFAULT NULL,
      rejection_reason       VARCHAR(1000) DEFAULT NULL,
      submitted_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      reviewed_at            TIMESTAMP NULL,
      reviewed_by            VARCHAR(100) DEFAULT NULL,
      UNIQUE KEY uq_kyc_user (user_id),
      INDEX  idx_kyc_status  (status),
      FOREIGN KEY (user_id)  REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) {
    console.error('[migration] kyc_submissions:', e.message);
  }

  /* ── Affiliate / Referral system ─────────────────────────────────── */

  /* New columns on users */
  for (const [col, def] of [
    ['referral_code',      'VARCHAR(20)   UNIQUE DEFAULT NULL'],
    ['referred_by',        'BIGINT        DEFAULT NULL'],
    ['affiliate_suspended','TINYINT(1)    NOT NULL DEFAULT 0'],
  ]) {
    try {
      await query(`ALTER TABLE users ADD COLUMN ${col} ${def}`);
    } catch (e) {
      if (e.code !== 'ER_DUP_FIELDNAME') console.error(`[migration] users.${col}:`, e.message);
    }
  }

  /* referrals — one row per referrer→referred pair */
  try {
    await query(`CREATE TABLE IF NOT EXISTS referrals (
      id               BIGINT AUTO_INCREMENT PRIMARY KEY,
      referrer_id      BIGINT NOT NULL,
      referred_id      BIGINT NOT NULL,
      registered_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      first_deposit    DECIMAL(14,2) DEFAULT NULL,
      first_deposit_at TIMESTAMP NULL,
      status           ENUM('pending','active') NOT NULL DEFAULT 'pending',
      UNIQUE KEY uq_referred  (referred_id),
      INDEX  idx_referrer (referrer_id),
      FOREIGN KEY (referrer_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (referred_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) {
    console.error('[migration] referrals:', e.message);
  }

  /* affiliate_commissions — one row per qualified first deposit */
  try {
    await query(`CREATE TABLE IF NOT EXISTS affiliate_commissions (
      id                BIGINT AUTO_INCREMENT PRIMARY KEY,
      affiliate_id      BIGINT NOT NULL,
      referred_id       BIGINT NOT NULL,
      deposit_amount    DECIMAL(14,2) NOT NULL,
      commission_rate   DECIMAL(5,2)  NOT NULL,
      commission_amount DECIMAL(14,2) NOT NULL,
      status            ENUM('available','pending_withdrawal','withdrawn') NOT NULL DEFAULT 'available',
      created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_aff (affiliate_id),
      FOREIGN KEY (affiliate_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (referred_id)  REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) {
    console.error('[migration] affiliate_commissions:', e.message);
  }

  /* affiliate_withdrawals — payout requests */
  try {
    await query(`CREATE TABLE IF NOT EXISTS affiliate_withdrawals (
      id           BIGINT AUTO_INCREMENT PRIMARY KEY,
      affiliate_id BIGINT NOT NULL,
      amount       DECIMAL(14,2) NOT NULL,
      status       ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
      note         VARCHAR(255) DEFAULT NULL,
      created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      processed_at TIMESTAMP NULL,
      INDEX idx_aw_aff (affiliate_id),
      FOREIGN KEY (affiliate_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) {
    console.error('[migration] affiliate_withdrawals:', e.message);
  }

  /* affiliate_settings — single config row */
  try {
    await query(`CREATE TABLE IF NOT EXISTS affiliate_settings (
      id              INT NOT NULL DEFAULT 1 PRIMARY KEY,
      commission_rate DECIMAL(5,2)  NOT NULL DEFAULT 5.00,
      min_deposit     DECIMAL(14,2) NOT NULL DEFAULT 500.00,
      min_withdrawal  DECIMAL(14,2) NOT NULL DEFAULT 1000.00,
      updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

    await query(`INSERT IGNORE INTO affiliate_settings (id, commission_rate, min_deposit, min_withdrawal)
                 VALUES (1, 5.00, 500.00, 1000.00)`);
  } catch (e) {
    console.error('[migration] affiliate_settings:', e.message);
  }

  /* payment gateway transactions */
  try {
    await query(`CREATE TABLE IF NOT EXISTS payments (
      id             BIGINT AUTO_INCREMENT PRIMARY KEY,
      user_id        BIGINT NOT NULL,
      gateway        ENUM('paystack','flutterwave') NOT NULL,
      reference      VARCHAR(120) NOT NULL,
      tx_ref         VARCHAR(120),
      transaction_id VARCHAR(120),
      amount         DECIMAL(14,2) NOT NULL,
      currency       VARCHAR(10) NOT NULL DEFAULT 'NGN',
      status         ENUM('pending','success','failed','cancelled') NOT NULL DEFAULT 'pending',
      gateway_status VARCHAR(60),
      processed_at   TIMESTAMP NULL,
      created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_reference (reference),
      INDEX idx_pay_user   (user_id),
      INDEX idx_pay_status (status),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) {
    console.error('[migration] payments:', e.message);
  }

  /* ── bet_selections — one row per match per placed bet ───────────── */
  try {
    await query(`CREATE TABLE IF NOT EXISTS bet_selections (
      id          BIGINT AUTO_INCREMENT PRIMARY KEY,
      bet_id      BIGINT NOT NULL,
      match_id    VARCHAR(100) DEFAULT NULL,
      home_team   VARCHAR(200) NOT NULL DEFAULT '',
      away_team   VARCHAR(200) NOT NULL DEFAULT '',
      league      VARCHAR(200) DEFAULT NULL,
      market      VARCHAR(100) NOT NULL DEFAULT '',
      odd         DECIMAL(10,4) NOT NULL DEFAULT 1.0000,
      result      ENUM('Pending','Won','Lost','Void') NOT NULL DEFAULT 'Pending',
      created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_bs_bet (bet_id),
      FOREIGN KEY (bet_id) REFERENCES bets(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) {
    console.error('[migration] bet_selections:', e.message);
  }

  /* bets: add bet_type column to distinguish single vs accumulator bets */
  try {
    await query("ALTER TABLE bets ADD COLUMN bet_type VARCHAR(20) NOT NULL DEFAULT 'acca'");
  } catch (e) {
    if (e.code !== 'ER_DUP_FIELDNAME') console.error('[migration] bets.bet_type:', e.message);
  }

  /* ── Live score + clock columns ─────────────────────────────────── */
  for (const [col, def] of [
    ['score_home',   'INT NOT NULL DEFAULT 0'],
    ['score_away',   'INT NOT NULL DEFAULT 0'],
    ['match_minute', 'INT NOT NULL DEFAULT 0'],
  ]) {
    try { await query(`ALTER TABLE matches ADD COLUMN ${col} ${def}`); }
    catch (e) { if (e.code !== 'ER_DUP_FIELDNAME') console.error(`[migration] matches.${col}:`, e.message); }
  }

  /* ── Match Management System columns ────────────────────────────── */
  const matchCols = [
    ['status',            "ENUM('upcoming','live','half_time','finished','postponed','cancelled') DEFAULT 'upcoming'"],
    ['betting_suspended', 'TINYINT(1) NOT NULL DEFAULT 0'],
    ['home_logo',         'VARCHAR(300) DEFAULT NULL'],
    ['away_logo',         'VARCHAR(300) DEFAULT NULL'],
    ['markets',           'TEXT DEFAULT NULL'],
    ['venue',             'VARCHAR(150) DEFAULT NULL'],
  ];
  for (const [col, def] of matchCols) {
    try { await query(`ALTER TABLE matches ADD COLUMN ${col} ${def}`); }
    catch (e) { if (e.code !== 'ER_DUP_FIELDNAME') console.error(`[migration] matches.${col}:`, e.message); }
  }

  /* Backfill status from live flag for existing rows */
  try {
    await query("UPDATE matches SET status='live' WHERE live=1 AND status='upcoming'");
    await query("UPDATE matches SET status='finished' WHERE result IS NOT NULL AND status='upcoming'");
  } catch (e) { console.error('[migration] matches status backfill:', e.message); }

  /* ── Cash Out columns on bets + matches ─────────────────────────── */
  for (const [col, def] of [
    ['cashed_out',    'TINYINT(1) NOT NULL DEFAULT 0'],
    ['cashout_amount','DECIMAL(12,2) DEFAULT NULL'],
    ['cashed_out_at', 'DATETIME DEFAULT NULL'],
  ]) {
    try { await query(`ALTER TABLE bets ADD COLUMN ${col} ${def}`); }
    catch (e) { if (e.code !== 'ER_DUP_FIELDNAME') console.error(`[migration] bets.${col}:`, e.message); }
  }

  try { await query("ALTER TABLE matches ADD COLUMN cashout_enabled TINYINT(1) NOT NULL DEFAULT 1"); }
  catch (e) { if (e.code !== 'ER_DUP_FIELDNAME') console.error('[migration] matches.cashout_enabled:', e.message); }

  /* ── Security: refresh tokens ───────────────────────────────────── */
  try {
    await query(`CREATE TABLE IF NOT EXISTS refresh_tokens (
      id          BIGINT AUTO_INCREMENT PRIMARY KEY,
      user_id     BIGINT NOT NULL,
      token_hash  CHAR(64) NOT NULL,
      expires_at  DATETIME NOT NULL,
      revoked     TINYINT(1) NOT NULL DEFAULT 0,
      created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_rtoken (token_hash),
      INDEX idx_rt_user (user_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) { console.error('[migration] refresh_tokens:', e.message); }

  /* ── Security: password reset tokens ────────────────────────────── */
  try {
    await query(`CREATE TABLE IF NOT EXISTS password_resets (
      id          BIGINT AUTO_INCREMENT PRIMARY KEY,
      user_id     BIGINT NOT NULL,
      token_hash  CHAR(64) NOT NULL,
      expires_at  DATETIME NOT NULL,
      used        TINYINT(1) NOT NULL DEFAULT 0,
      created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_prtoken (token_hash),
      INDEX idx_pr_user (user_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) { console.error('[migration] password_resets:', e.message); }

  /* ── Security: email verification tokens ────────────────────────── */
  try {
    await query(`CREATE TABLE IF NOT EXISTS email_verifications (
      id          BIGINT AUTO_INCREMENT PRIMARY KEY,
      user_id     BIGINT NOT NULL,
      token_hash  CHAR(64) NOT NULL,
      expires_at  DATETIME NOT NULL,
      used        TINYINT(1) NOT NULL DEFAULT 0,
      created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_evtoken (token_hash),
      INDEX idx_ev_user (user_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) { console.error('[migration] email_verifications:', e.message); }

  /* ── Security: user columns ──────────────────────────────────────── */
  for (const [col, def] of [
    ['email_verified', 'TINYINT(1) NOT NULL DEFAULT 0'],
    ['failed_logins',  'INT NOT NULL DEFAULT 0'],
    ['last_active',    'DATETIME DEFAULT NULL'],
  ]) {
    try { await query(`ALTER TABLE users ADD COLUMN ${col} ${def}`); }
    catch (e) { if (e.code !== 'ER_DUP_FIELDNAME') console.error(`[migration] users.${col}:`, e.message); }
  }

  /* ── Security: ip_address + user_agent on admin_logs ─────────────── */
  for (const [col, def] of [
    ['ip_address', 'VARCHAR(45)  DEFAULT NULL'],
    ['user_agent', 'VARCHAR(250) DEFAULT NULL'],
  ]) {
    try { await query(`ALTER TABLE admin_logs ADD COLUMN ${col} ${def}`); }
    catch (e) { if (e.code !== 'ER_DUP_FIELDNAME') console.error(`[migration] admin_logs.${col}:`, e.message); }
  }

  /* ── Settings table + default cashout_enabled ────────────────────── */
  try {
    await query(`CREATE TABLE IF NOT EXISTS settings (
      \`key\`      VARCHAR(100) NOT NULL PRIMARY KEY,
      \`value\`    TEXT         NOT NULL DEFAULT '',
      updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    await query("INSERT IGNORE INTO settings (`key`, `value`) VALUES ('cashout_enabled', '1')");
  } catch (e) { console.error('[migration] settings table:', e.message); }

  /* ── Admin action logs ───────────────────────────────────────────── */
  try {
    await query(`CREATE TABLE IF NOT EXISTS admin_logs (
      id           BIGINT AUTO_INCREMENT PRIMARY KEY,
      admin_email  VARCHAR(255) DEFAULT NULL,
      action       VARCHAR(100) NOT NULL,
      entity       VARCHAR(50)  DEFAULT NULL,
      entity_id    BIGINT       DEFAULT NULL,
      details      TEXT         DEFAULT NULL,
      created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_al_action (action),
      INDEX idx_al_entity (entity, entity_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) { console.error('[migration] admin_logs:', e.message); }

  /* ══ PHASE 6: Production Readiness Tables ════════════════════════ */

  /* Comprehensive audit log (all user + admin actions) */
  try {
    await query(`CREATE TABLE IF NOT EXISTS audit_logs (
      id           BIGINT AUTO_INCREMENT PRIMARY KEY,
      action       VARCHAR(100) NOT NULL,
      entity       VARCHAR(60)  DEFAULT NULL,
      entity_id    BIGINT       DEFAULT NULL,
      user_id      BIGINT       DEFAULT NULL,
      admin_email  VARCHAR(255) DEFAULT NULL,
      ip_address   VARCHAR(60)  DEFAULT NULL,
      user_agent   VARCHAR(500) DEFAULT NULL,
      details      JSON         DEFAULT NULL,
      success      TINYINT(1)   NOT NULL DEFAULT 1,
      created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_audit_action  (action),
      INDEX idx_audit_user    (user_id),
      INDEX idx_audit_ip      (ip_address),
      INDEX idx_audit_ts      (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) { console.error('[migration] audit_logs:', e.message); }

  /* Fraud detection alerts */
  try {
    await query(`CREATE TABLE IF NOT EXISTS fraud_alerts (
      id           BIGINT AUTO_INCREMENT PRIMARY KEY,
      alert_type   VARCHAR(60)  NOT NULL,
      severity     ENUM('low','medium','high','critical') NOT NULL DEFAULT 'medium',
      user_id      BIGINT       DEFAULT NULL,
      ip_address   VARCHAR(60)  DEFAULT NULL,
      details      JSON         DEFAULT NULL,
      status       ENUM('open','reviewed','dismissed') NOT NULL DEFAULT 'open',
      notes        TEXT         DEFAULT NULL,
      created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_fraud_type    (alert_type),
      INDEX idx_fraud_status  (status),
      INDEX idx_fraud_user    (user_id),
      INDEX idx_fraud_sev     (severity)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) { console.error('[migration] fraud_alerts:', e.message); }

  /* Frontend & backend error reports */
  try {
    await query(`CREATE TABLE IF NOT EXISTS error_reports (
      id           BIGINT AUTO_INCREMENT PRIMARY KEY,
      source       ENUM('frontend','backend') NOT NULL DEFAULT 'frontend',
      type         VARCHAR(100) DEFAULT NULL,
      message      TEXT         NOT NULL,
      stack        TEXT         DEFAULT NULL,
      url          VARCHAR(500) DEFAULT NULL,
      line_no      INT          DEFAULT NULL,
      col_no       INT          DEFAULT NULL,
      user_id      BIGINT       DEFAULT NULL,
      user_agent   VARCHAR(500) DEFAULT NULL,
      ip_address   VARCHAR(60)  DEFAULT NULL,
      metadata     JSON         DEFAULT NULL,
      created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_err_source (source),
      INDEX idx_err_type   (type),
      INDEX idx_err_ts     (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) { console.error('[migration] error_reports:', e.message); }

  /* Backup run history */
  try {
    await query(`CREATE TABLE IF NOT EXISTS backup_logs (
      id            BIGINT AUTO_INCREMENT PRIMARY KEY,
      backup_type   ENUM('database','files','config') NOT NULL,
      filename      VARCHAR(255) NOT NULL,
      file_size     BIGINT       DEFAULT 0,
      duration_ms   INT          DEFAULT NULL,
      status        ENUM('success','failed') NOT NULL,
      error_message TEXT         DEFAULT NULL,
      created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_bl_type (backup_type),
      INDEX idx_bl_ts   (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } catch (e) { console.error('[migration] backup_logs:', e.message); }

  /* Extend gambling_limits with loss limit + cooling-off */
  for (const [col, def] of [
    ['loss_limit',           'DECIMAL(14,2) DEFAULT NULL'],
    ['weekly_bet',           'DECIMAL(14,2) DEFAULT NULL'],
    ['monthly_bet',          'DECIMAL(14,2) DEFAULT NULL'],
    ['cooling_off_until',    'DATETIME      DEFAULT NULL'],
    ['pending_loss_limit',   'DECIMAL(14,2) DEFAULT NULL'],
    ['pending_weekly_bet',   'DECIMAL(14,2) DEFAULT NULL'],
    ['pending_monthly_bet',  'DECIMAL(14,2) DEFAULT NULL'],
  ]) {
    try {
      await query(`ALTER TABLE gambling_limits ADD COLUMN ${col} ${def}`);
    } catch (e) {
      if (e.code !== 'ER_DUP_FIELDNAME') console.error(`[migration] gambling_limits.${col}:`, e.message);
    }
  }

  /* Extend admin_logs with ip_address + user_agent (older table) */
  for (const [col, def] of [
    ['ip_address', 'VARCHAR(60)  DEFAULT NULL'],
    ['user_agent', 'VARCHAR(500) DEFAULT NULL'],
  ]) {
    try {
      await query(`ALTER TABLE admin_logs ADD COLUMN ${col} ${def}`);
    } catch (e) {
      if (e.code !== 'ER_DUP_FIELDNAME') console.error(`[migration] admin_logs.${col}:`, e.message);
    }
  }
}

/* ─────────────────────────────────────────────────────────────────────
 * 3. EXPRESS APP
 * ───────────────────────────────────────────────────────────────────*/
const app = express();

/* ── Trust the reverse proxy (Nginx / load balancer) ──────────────
 * In production/staging the app sits behind Nginx, which sets
 * X-Forwarded-For / X-Forwarded-Proto. Without this, express-rate-limit
 * keys every request on the proxy IP (127.0.0.1) — making per-client
 * limits global — and req.ip / audit logs record the proxy, not the
 * real client. `1` trusts exactly one proxy hop (our Nginx). In local
 * dev there is no proxy, so we leave it disabled.
 * ───────────────────────────────────────────────────────────────── */
if (isProd || isStaging) app.set('trust proxy', 1);

/* Remove "X-Powered-By: Express" header — stops fingerprinting the stack */
app.disable('x-powered-by');

/* ── Cookie parser (for refresh-token httpOnly cookie) ──────────── */
app.use(cookieParser());

/* ── CORS — whitelist only origins in CORS_ORIGINS ─────────────── */
const allowedOrigins = new Set(
  (process.env.CORS_ORIGINS || 'http://127.0.0.1:5500,http://localhost:5500')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean)
);

app.use(cors({
  origin(origin, callback) {
    /* Allow Postman / server-to-server calls (no Origin header) */
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    const err = Object.assign(
      new Error('CORS: this origin is not allowed by the server'),
      { status: 403 }
    );
    return callback(err);
  },
  credentials: true,
}));

/* ── Security headers (helmet) ──────────────────────────────────── */
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc:     ["'none'"],
      frameAncestors: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: true,
  crossOriginOpenerPolicy:   { policy: 'same-origin' },
  crossOriginResourcePolicy: { policy: 'same-origin' },
  dnsPrefetchControl:        { allow: false },
  frameguard:                { action: 'deny' },
  hidePoweredBy:             true,
  hsts: isProd
    ? { maxAge: 31_536_000, includeSubDomains: true, preload: true }
    : false,
  noSniff:        true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  xssFilter:      true,
}));

/* ── Simple origin check for state-changing requests ───────────── */
/* Since auth uses Authorization header (not cookies), this is defence-
   in-depth against any future cookie-based flows. */
app.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin  = req.headers.origin  || '';
    const referer = req.headers.referer || '';
    /* Allow if: no origin (server-to-server), or origin is whitelisted */
    if (origin && !allowedOrigins.has(origin)) {
      const refOrigin = referer ? new URL(referer).origin : '';
      if (refOrigin && !allowedOrigins.has(refOrigin)) {
        return res.status(403).json({ success: false, message: 'Forbidden: invalid origin.' });
      }
    }
  }
  next();
});

/* ── Request ID — trace requests across logs ────────────────────── */
app.use((req, _res, next) => {
  req.id = req.headers['x-request-id'] ||
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  next();
});

/* ── Gzip compression for all responses ────────────────────────── */
app.use(compression());

/* ── HTTP request logging ───────────────────────────────────────── */
const morganFormat = isProd ? 'combined' : isStaging ? 'short' : 'dev';
app.use(morgan(morganFormat));

/* ── Serve uploaded files (team logos, KYC docs, etc.) ─────────── */
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

/* ── JSON body parsing ──────────────────────────────────────────── */
/* Bulk-import routes need more headroom; keep default tight for all else */
app.use('/api/admin/matches/bulk-import', express.json({ limit: '2mb' }));
app.use('/api/admin/matches/bulk-odds',   express.json({ limit: '512kb' }));
app.use(express.json({ limit: '10kb' }));

/* ─────────────────────────────────────────────────────────────────────
 * 4. RATE LIMITING
 * ───────────────────────────────────────────────────────────────────*/

const mkLimiter = (windowMs, limit, message) => rateLimit({
  windowMs, limit, message: { success: false, message },
  standardHeaders: 'draft-7', legacyHeaders: false,
  skip: (_req) => !isProd && process.env.DISABLE_RATE_LIMIT === 'true',
});

/* Login / register — brute-force protection */
const authLimiter = mkLimiter(
  15 * 60_000, 10,
  'Too many attempts. Try again in 15 minutes.'
);

/* Registration — prevent account spam */
const registerLimiter = mkLimiter(
  60 * 60_000, 5,
  'Too many registrations from this IP. Try again in an hour.'
);

/* Password reset — prevent abuse + email bombing */
const resetLimiter = mkLimiter(
  60 * 60_000, 3,
  'Too many password-reset requests. Try again in an hour.'
);

/* Payment initialisation */
const paymentLimiter = mkLimiter(
  60 * 60_000, 20,
  'Too many payment requests. Try again in an hour.'
);

/* Payment verification — prevent reference enumeration */
const paymentVerifyLimiter = mkLimiter(
  15 * 60_000, 30,
  'Too many verification requests. Slow down.'
);

/* General API fallback */
const apiLimiter = mkLimiter(
  15 * 60_000, 300,
  'Too many requests. Please slow down.'
);

app.use('/api/auth/register',        registerLimiter);
app.use('/api/auth/forgot-password', resetLimiter);
app.use('/api/auth/reset-password',  resetLimiter);
app.use('/api/auth',                 authLimiter);
app.use('/api/payments/verify',      paymentVerifyLimiter);
app.use('/api/payments',             paymentLimiter);
app.use('/api',                      apiLimiter);

/* ─────────────────────────────────────────────────────────────────────
 * 5. HEALTH CHECK
 *    GET /health — used by load balancers, uptime monitors, Docker.
 *    Performs a real DB ping so it catches connection failures.
 * ───────────────────────────────────────────────────────────────────*/
app.get('/health', async (_req, res) => {
  try {
    await query('SELECT 1');
    return res.json({
      success:   true,
      status:    'running',
      database:  'connected',
      timestamp: new Date().toISOString(),
    });
  } catch {
    return res.status(503).json({
      success:   false,
      status:    'running',
      database:  'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});

/* ─────────────────────────────────────────────────────────────────────
 * 6. API ROUTES
 * ───────────────────────────────────────────────────────────────────*/
app.get('/', (_req, res) => res.json({ success: true, message: 'BETPRO API is running' }));

/* ── Public environment info — consumed by the frontend for staging banner ── */
app.get('/api/info', (_req, res) => {
  res.json({
    environment: ENV,
    /* Only expose version in non-production to avoid fingerprinting */
    ...(isProd ? {} : { node: process.version }),
  });
});

app.use('/api/auth',          authRoutes);
app.use('/api/matches',       matchesRoutes);
app.use('/api',               accountRoutes);       /* /wallet, /transactions, /users/:id/balance */
app.use('/api/bets',          betsRoutes);
app.use('/api',               adminRoutes);         /* /admin/* */
app.use('/api/user',          userRoutes);
app.use('/api/deposits',      depositsRoutes);
app.use('/api/withdrawals',   withdrawalsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/payments',      paymentsRoutes);
app.use('/api/rg',            responsibleGamblingRoutes);
app.use('/api/live',             liveRoutes);
app.use('/api/affiliate',        affiliateRoutes);
app.use('/api/affiliate-admin',  affiliateAdminRoutes);
app.use('/api/kyc',              kycRoutes);
app.use('/api/admin/kyc',        kycAdminRoutes);
app.use('/api/cashout',          cashoutRoutes);
app.use('/api/admin/ops',        opsRoutes);
app.use('/api/betbuilder',       betbuilderRoutes);
app.use('/api/personalization',  personalizationRoutes);

/* ── Phase 6: Production Readiness ──────────────────────────── */
app.use('/api/admin/health',     healthRoutes);
app.use('/api/admin/audit',      auditLogsRoutes);
app.use('/api/admin/fraud',      fraudDetectionRoutes);
app.use('/api/admin/errors',     errorReportsRoutes);
app.use('/api/admin/reports',    reportsRoutes);
app.use('/api/errors',           errorReportsRoutes);   /* Public error submission */

/* ── 404 — any route not matched above ─────────────────────────── */
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint not found.' });
});

/* ─────────────────────────────────────────────────────────────────────
 * 7. CENTRALISED ERROR HANDLER
 *    Standardised error envelope: { success, message, code?, field? }
 *    Never exposes stack traces or internal error details in production.
 * ───────────────────────────────────────────────────────────────────*/
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  const status = err.status || err.statusCode || 500;
  const requestId = req.headers['x-request-id'] || null;

  console.error(JSON.stringify({
    ts:        new Date().toISOString(),
    status,
    method:    req.method,
    url:       req.originalUrl,
    requestId,
    message:   err.message,
    ...(isDev ? { stack: err.stack } : {}),
  }));

  res.status(status).json({
    success: false,
    message: status < 500
      ? err.message
      : 'An unexpected error occurred. Please try again.',
    ...(err.code  ? { code:  err.code  } : {}),
    ...(err.field ? { field: err.field } : {}),
    ...(requestId ? { requestId }         : {}),
  });
});

/* ─────────────────────────────────────────────────────────────────────
 * 8. SERVER STARTUP
 * ───────────────────────────────────────────────────────────────────*/
const PORT = Number(process.env.PORT || 3000);
let server;

runMigrations()
  .catch(err => console.error('[migrations failed]', err.message))
  .finally(() => {
    server = app.listen(PORT, () => {
      console.log(`🚀 BETPRO Server  port=${PORT}  env=${ENV}`);
      if (isStaging)  console.warn('⚠️  STAGING — test keys only, never real money');
      if (isDev)      console.log('🔧  Development mode — verbose logging enabled');
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`❌  Port ${PORT} is already in use. Stop the other process or change PORT in .env.`);
      } else {
        console.error('❌  Server error:', err.message);
      }
      process.exit(1);
    });

    /* ── Phase 6: Scheduled tasks ──────────────────────────────── */
    /* Under PM2 cluster mode every worker runs this file, so guard the
       scheduler to a single worker (NODE_APP_INSTANCE is '0' on the first
       worker, and undefined in fork mode / plain node) to avoid running
       the fraud scan N times in parallel. */
    const isSchedulerWorker =
      process.env.NODE_APP_INSTANCE === undefined ||
      process.env.NODE_APP_INSTANCE === '0';

    if (isSchedulerWorker) {
      /* Fraud scan every 6 hours */
      setInterval(() => {
        runScheduledFraudScan().catch(() => {});
      }, 6 * 60 * 60 * 1000);

      /* Run initial fraud scan 60 s after startup (non-blocking) */
      setTimeout(() => runScheduledFraudScan().catch(() => {}), 60_000);
    }
  });

/* ─────────────────────────────────────────────────────────────────────
 * 9. GRACEFUL SHUTDOWN
 *    SIGTERM: sent by Docker / Kubernetes / PM2 when stopping a container.
 *    SIGINT:  sent when pressing Ctrl+C in the terminal.
 *    In both cases: stop accepting new connections, wait for in-flight
 *    requests to finish, then close the DB pool cleanly.
 * ───────────────────────────────────────────────────────────────────*/
function gracefulShutdown(signal) {
  console.log(`\n${signal} received — shutting down gracefully…`);
  if (!server) { process.exit(0); return; }

  server.close(async () => {
    console.log('HTTP server closed.');
    try {
      await pool.end();
      console.log('Database pool closed.');
    } catch (_) { /* pool already gone — ignore */ }
    process.exit(0);
  });

  /* Force exit if shutdown hasn't completed within 10 seconds */
  setTimeout(() => {
    console.error('Graceful shutdown timed out — forcing exit.');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT',  () => gracefulShutdown('SIGINT'));

/* Log unexpected crashes but do not silently swallow them */
process.on('uncaughtException', (err) => {
  console.error('[uncaughtException]', err.message);
  if (isDev) console.error(err.stack);
  process.exit(1);
});
process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection]', reason);
  process.exit(1);
});
