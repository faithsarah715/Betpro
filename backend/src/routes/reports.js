import express from 'express';
import { requireAdminKey }          from '../middleware/admin.js';
import { generateReport, reportToCSV } from '../services/reportService.js';
import {
  runFullBackup, listBackups, backupDatabase, backupUploads,
} from '../services/backupService.js';
import { query } from '../db.js';

const router = express.Router();

/* ── GET /api/admin/reports/generate — generate JSON report ──── */
router.get('/generate', requireAdminKey, async (req, res) => {
  try {
    const { period = 'daily', from, to } = req.query;
    if (!['daily','weekly','monthly','custom'].includes(period)) {
      return res.status(400).json({ success: false, message: 'Invalid period.' });
    }
    if (period === 'custom' && (!from || !to)) {
      return res.status(400).json({ success: false, message: 'from and to required for custom period.' });
    }

    const report = await generateReport(period, from, to);
    return res.json({ success: true, data: report });
  } catch (err) {
    console.error('[GET /api/admin/reports/generate]', err.message);
    return res.status(500).json({ success: false, message: 'Report generation failed.' });
  }
});

/* Key-in-query pass-through for browser window.open downloads */
const allowQueryKey = (req, _res, next) => {
  if (req.query._key) req.headers['x-admin-key'] = req.query._key;
  next();
};

/* ── GET /api/admin/reports/export/csv — download CSV ───────── */
router.get('/export/csv', allowQueryKey, requireAdminKey, async (req, res) => {
  try {
    const { period = 'daily', from, to } = req.query;
    const report = await generateReport(period, from, to);
    const csv    = reportToCSV(report);

    /* UTF-8 BOM so Excel auto-detects encoding */
    const bom = '﻿';
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="betpro-report-${period}-${Date.now()}.csv"`);
    return res.send(bom + csv);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Export failed.' });
  }
});

/* ── GET /api/admin/reports/export/excel — Excel-compatible CSV ─ */
router.get('/export/excel', allowQueryKey, requireAdminKey, async (req, res) => {
  try {
    const { period = 'daily', from, to } = req.query;
    const report = await generateReport(period, from, to);
    const csv    = reportToCSV(report);
    const bom    = '﻿';
    res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="betpro-report-${period}-${Date.now()}.xls"`);
    return res.send(bom + csv);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Export failed.' });
  }
});

/* ── GET /api/admin/reports/export/pdf — print-ready HTML page ─ */
router.get('/export/pdf', allowQueryKey, requireAdminKey, async (req, res) => {
  try {
    const { period = 'daily', from, to } = req.query;
    const report = await generateReport(period, from, to);
    const html   = _reportToHTML(report);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(html);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'PDF export failed.' });
  }
});

/* ── POST /api/admin/backup/run — trigger backup ─────────────── */
router.post('/backup/run', requireAdminKey, async (req, res) => {
  try {
    const { type = 'all' } = req.body;
    let result;
    if (type === 'database')  result = { database: await backupDatabase() };
    else if (type === 'uploads') result = { uploads: await backupUploads() };
    else result = await runFullBackup();

    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Backup failed: ' + err.message });
  }
});

/* ── GET /api/admin/backup/list — list backup files ────────── */
router.get('/backup/list', requireAdminKey, async (_req, res) => {
  try {
    const files = listBackups();
    return res.json({ success: true, data: files });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Could not list backups.' });
  }
});

/* ── GET /api/admin/backup/logs — backup run history ────────── */
router.get('/backup/logs', requireAdminKey, async (_req, res) => {
  try {
    const { rows } = await query(
      `SELECT id, backup_type, filename, file_size, duration_ms, status, error_message, created_at
       FROM backup_logs ORDER BY created_at DESC LIMIT 100`
    );
    return res.json({ success: true, data: rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── Print-ready HTML report ────────────────────────────────── */
function _reportToHTML(r) {
  const s = r.summary;
  const fmt = (n) => Number(n ?? 0).toLocaleString('en-NG', { minimumFractionDigits: 2 });
  const rowsHTML = (rows, cols, labels) => {
    if (!rows?.length) return '<tr><td colspan="100" style="color:#888;text-align:center">No data</td></tr>';
    return rows.map(row =>
      `<tr>${cols.map(c => `<td>${row[c] ?? '–'}</td>`).join('')}</tr>`
    ).join('');
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>BETPRO Report · ${r.period} · ${r.from}</title>
<style>
  @media print { .no-print { display:none !important; } }
  body { font-family: Arial, sans-serif; color: #111; margin: 0; padding: 24px; }
  h1 { color: #5a9e0f; border-bottom: 3px solid #5a9e0f; padding-bottom: 8px; }
  h2 { color: #333; font-size: 15px; margin-top: 28px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
  th { background: #1a2a40; color: #d4ff00; padding: 8px 12px; text-align: left; }
  td { padding: 7px 12px; border-bottom: 1px solid #e5e7eb; }
  tr:nth-child(even) td { background: #f9fafb; }
  .meta { color: #555; font-size: 12px; margin-bottom: 16px; }
  .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin: 16px 0; }
  .summary-card { background: #f3f4f6; border-radius: 10px; padding: 14px; }
  .summary-card .val { font-size: 22px; font-weight: bold; color: #1a2a40; }
  .summary-card .lbl { font-size: 11px; color: #666; margin-top: 4px; }
  .print-btn { background:#1a2a40; color:#d4ff00; border:0; padding:10px 24px; border-radius:8px;
               cursor:pointer; font-size:14px; margin-bottom:24px; }
</style>
</head>
<body>
<button class="print-btn no-print" onclick="window.print()">🖨️ Print / Save as PDF</button>
<h1>BETPRO · ${r.period.charAt(0).toUpperCase() + r.period.slice(1)} Report</h1>
<p class="meta">Period: <strong>${r.from}</strong> → <strong>${r.to}</strong> &nbsp;|&nbsp; Generated: ${new Date(r.generated_at).toLocaleString()}</p>

<h2>Summary</h2>
<div class="summary-grid">
  <div class="summary-card"><div class="val">${s.bets_count}</div><div class="lbl">Total Bets</div></div>
  <div class="summary-card"><div class="val">₦${fmt(s.total_stake)}</div><div class="lbl">Total Stake</div></div>
  <div class="summary-card"><div class="val">₦${fmt(s.ggr)}</div><div class="lbl">GGR</div></div>
  <div class="summary-card"><div class="val">${s.margin_pct}%</div><div class="lbl">Margin</div></div>
  <div class="summary-card"><div class="val">₦${fmt(s.deposits)}</div><div class="lbl">Deposits</div></div>
  <div class="summary-card"><div class="val">₦${fmt(s.withdrawals)}</div><div class="lbl">Withdrawals</div></div>
  <div class="summary-card"><div class="val">₦${fmt(s.net_revenue)}</div><div class="lbl">Net Revenue</div></div>
  <div class="summary-card"><div class="val">${s.new_users}</div><div class="lbl">New Users</div></div>
</div>

<h2>Top Users by Stake</h2>
<table>
  <tr><th>ID</th><th>Name</th><th>Email</th><th>Bets</th><th>Stake (₦)</th></tr>
  ${rowsHTML(r.top_users, ['id','full_name','email','bets','stake'])}
</table>

<h2>Sport Breakdown</h2>
<table>
  <tr><th>Sport</th><th>Bets</th><th>Stake (₦)</th></tr>
  ${rowsHTML(r.sport_breakdown, ['sport','bets','stake'])}
</table>

<h2>Bet Results</h2>
<table>
  <tr><th>Result</th><th>Count</th><th>Stake (₦)</th></tr>
  ${rowsHTML(r.bet_results, ['result','cnt','stake'])}
</table>

<h2>Deposit Methods</h2>
<table>
  <tr><th>Method</th><th>Count</th><th>Total (₦)</th></tr>
  ${rowsHTML(r.deposit_methods, ['payment_method','cnt','total'])}
</table>
</body>
</html>`;
}

export default router;
