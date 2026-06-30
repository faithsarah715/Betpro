import { execFile } from 'child_process';
import { promisify } from 'util';
import fs   from 'fs';
import path from 'path';
import { query } from '../db.js';

const execFileAsync = promisify(execFile);

const BACKUP_DIR = path.resolve(process.cwd(), 'backups');

/* Ensure backup directory exists */
function ensureBackupDir() {
  if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

/* ── Database backup via mysqldump ───────────────────────────── */
export async function backupDatabase() {
  ensureBackupDir();
  const ts       = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `db-${ts}.sql`;
  const filepath = path.join(BACKUP_DIR, filename);
  const start    = Date.now();

  const args = [
    `-h${process.env.DB_HOST || 'localhost'}`,
    `-u${process.env.DB_USER}`,
    process.env.DB_PASS ? `-p${process.env.DB_PASS}` : '',
    process.env.DB_NAME,
    '--single-transaction',
    '--routines',
    `--result-file=${filepath}`,
  ].filter(Boolean);

  try {
    await execFileAsync('mysqldump', args, { timeout: 120_000 });
    const stat     = fs.statSync(filepath);
    const duration = Date.now() - start;

    await _logBackup({ type: 'database', filename, fileSize: stat.size, duration, status: 'success' });
    return { success: true, filename, path: filepath, size: stat.size, duration };
  } catch (err) {
    await _logBackup({ type: 'database', filename, fileSize: 0, duration: Date.now() - start, status: 'failed', error: err.message });
    return { success: false, error: err.message };
  }
}

/* ── Uploads/files backup (tar.gz copy) ─────────────────────── */
export async function backupUploads() {
  ensureBackupDir();
  const ts         = new Date().toISOString().replace(/[:.]/g, '-');
  const filename   = `uploads-${ts}.tar.gz`;
  const filepath   = path.join(BACKUP_DIR, filename);
  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  const start      = Date.now();

  if (!fs.existsSync(uploadsDir)) {
    await _logBackup({ type: 'files', filename, fileSize: 0, duration: 0, status: 'success', error: 'uploads dir empty' });
    return { success: true, note: 'No uploads directory found.' };
  }

  try {
    await execFileAsync('tar', ['-czf', filepath, '-C', path.dirname(uploadsDir), path.basename(uploadsDir)], { timeout: 60_000 });
    const stat     = fs.statSync(filepath);
    const duration = Date.now() - start;
    await _logBackup({ type: 'files', filename, fileSize: stat.size, duration, status: 'success' });
    return { success: true, filename, path: filepath, size: stat.size, duration };
  } catch (err) {
    await _logBackup({ type: 'files', filename, fileSize: 0, duration: Date.now() - start, status: 'failed', error: err.message });
    return { success: false, error: err.message };
  }
}

/* ── Config backup (copy .env with secrets redacted) ─────────── */
export async function backupConfig() {
  ensureBackupDir();
  const ts       = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `config-${ts}.json`;
  const filepath = path.join(BACKUP_DIR, filename);
  const start    = Date.now();

  const safeConfig = {
    NODE_ENV:      process.env.NODE_ENV,
    DB_HOST:       process.env.DB_HOST,
    DB_NAME:       process.env.DB_NAME,
    FRONTEND_URL:  process.env.FRONTEND_URL,
    captured_at:   new Date().toISOString(),
    /* Secrets omitted intentionally */
  };

  try {
    fs.writeFileSync(filepath, JSON.stringify(safeConfig, null, 2));
    const stat     = fs.statSync(filepath);
    const duration = Date.now() - start;
    await _logBackup({ type: 'config', filename, fileSize: stat.size, duration, status: 'success' });
    return { success: true, filename, path: filepath, size: stat.size, duration };
  } catch (err) {
    await _logBackup({ type: 'config', filename, fileSize: 0, duration: Date.now() - start, status: 'failed', error: err.message });
    return { success: false, error: err.message };
  }
}

/* ── Run all backups ─────────────────────────────────────────── */
export async function runFullBackup() {
  const [db, uploads, config] = await Promise.allSettled([
    backupDatabase(),
    backupUploads(),
    backupConfig(),
  ]);
  return {
    database: db.status === 'fulfilled' ? db.value : { success: false, error: db.reason?.message },
    uploads:  uploads.status === 'fulfilled' ? uploads.value : { success: false, error: uploads.reason?.message },
    config:   config.status === 'fulfilled' ? config.value : { success: false, error: config.reason?.message },
  };
}

/* ── Cleanup old backups (keep last N) ───────────────────────── */
export async function cleanOldBackups(keepCount = 10) {
  ensureBackupDir();
  const files = fs.readdirSync(BACKUP_DIR)
    .map(f => ({ name: f, mtime: fs.statSync(path.join(BACKUP_DIR, f)).mtime }))
    .sort((a, b) => b.mtime - a.mtime);

  const toDelete = files.slice(keepCount);
  for (const f of toDelete) {
    try { fs.unlinkSync(path.join(BACKUP_DIR, f.name)); } catch {}
  }
  return { deleted: toDelete.length };
}

/* ── List backup files ───────────────────────────────────────── */
export function listBackups() {
  ensureBackupDir();
  return fs.readdirSync(BACKUP_DIR)
    .map(f => {
      const stat = fs.statSync(path.join(BACKUP_DIR, f));
      return { name: f, size: stat.size, created_at: stat.mtime };
    })
    .sort((a, b) => b.created_at - a.created_at)
    .slice(0, 50);
}

async function _logBackup({ type, filename, fileSize, duration, status, error = null }) {
  try {
    await query(
      `INSERT INTO backup_logs (backup_type, filename, file_size, duration_ms, status, error_message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [type, filename, fileSize, duration, status, error]
    );
  } catch (_e) { /* silent */ }
}
