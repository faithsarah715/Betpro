/**
 * Operations Dashboard API
 * Base: /api/admin/ops
 *
 * All routes require JWT admin auth.
 */

import express from 'express';
import { query } from '../db.js';
import { requireAdmin } from '../middleware/adminAuth.js';

const router = express.Router();
router.use(requireAdmin);   /* every ops route is admin-only */

const safe = p => p.catch(() => ({ rows: [{}], rowCount: 0 }));
const num  = v => Number(v || 0);
const fmt2 = v => parseFloat(Number(v || 0).toFixed(2));

/* ═══════════════════════════════════════════════════════════════════
 *  GET /api/admin/ops/overview
 *  Business metrics: today + all-time + 7-day trend
 * ═══════════════════════════════════════════════════════════════════ */
router.get('/overview', async (_req, res) => {
  try {
    const [
      todayUsers, totalUsers,
      activeToday, activeWeek,
      betsToday, betsYesterday,
      depositToday, depositTotal,
      withdrawToday, withdrawTotal,
      ggrToday, ggrTotal,
      pendingBets,
      trend7,
      betResults,
    ] = await Promise.all([
      safe(query("SELECT COUNT(*) AS cnt FROM users WHERE DATE(created_at) = CURDATE()")),
      safe(query("SELECT COUNT(*) AS cnt FROM users")),
      safe(query("SELECT COUNT(*) AS cnt FROM users WHERE DATE(last_active) = CURDATE()")),
      safe(query("SELECT COUNT(*) AS cnt FROM users WHERE last_active >= DATE_SUB(NOW(), INTERVAL 7 DAY)")),

      safe(query("SELECT COUNT(*) AS cnt, COALESCE(SUM(stake),0) AS vol FROM bets WHERE DATE(created_at) = CURDATE()")),
      safe(query("SELECT COUNT(*) AS cnt FROM bets WHERE DATE(created_at) = DATE_SUB(CURDATE(),INTERVAL 1 DAY)")),

      safe(query("SELECT COALESCE(SUM(amount),0) AS tot FROM deposits WHERE status='approved' AND DATE(created_at)=CURDATE()")),
      safe(query("SELECT COALESCE(SUM(amount),0) AS tot FROM deposits WHERE status='approved'")),

      safe(query("SELECT COALESCE(SUM(amount),0) AS tot FROM withdrawals WHERE status='approved' AND DATE(created_at)=CURDATE()")),
      safe(query("SELECT COALESCE(SUM(amount),0) AS tot FROM withdrawals WHERE status='approved'")),

      /* GGR today = stakes settled today - payouts today */
      safe(query(`SELECT
        COALESCE(SUM(CASE WHEN result IN ('Won','Lost','CashedOut') THEN stake ELSE 0 END),0) AS staked,
        COALESCE(SUM(CASE WHEN result='Won' THEN potential_win
                          WHEN result='CashedOut' THEN COALESCE(cashout_amount,0)
                          ELSE 0 END),0) AS paid
        FROM bets WHERE DATE(created_at)=CURDATE()`)),
      safe(query(`SELECT
        COALESCE(SUM(CASE WHEN result IN ('Won','Lost','CashedOut') THEN stake ELSE 0 END),0) AS staked,
        COALESCE(SUM(CASE WHEN result='Won' THEN potential_win
                          WHEN result='CashedOut' THEN COALESCE(cashout_amount,0)
                          ELSE 0 END),0) AS paid
        FROM bets`)),

      safe(query("SELECT COUNT(*) AS cnt FROM bets WHERE result='Pending'")),

      /* 7-day daily trend */
      safe(query(`
        SELECT DATE(created_at) AS day,
               COUNT(*) AS bets,
               COALESCE(SUM(stake),0) AS stake_vol,
               COALESCE(SUM(CASE WHEN result='Won' THEN potential_win ELSE 0 END),0) AS payout
        FROM bets
        WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
        GROUP BY DATE(created_at)
        ORDER BY day ASC`)),

      /* Bet result distribution today */
      safe(query(`
        SELECT result, COUNT(*) AS cnt
        FROM bets WHERE DATE(created_at)=CURDATE()
        GROUP BY result`)),
    ]);

    const ggrTodayVal  = fmt2(num(ggrToday.rows[0]?.staked)  - num(ggrToday.rows[0]?.paid));
    const ggrTotalVal  = fmt2(num(ggrTotal.rows[0]?.staked)   - num(ggrTotal.rows[0]?.paid));
    const ngrTodayVal  = fmt2(ggrTodayVal * 0.92); /* ~8% operational costs */
    const ngrTotalVal  = fmt2(ggrTotalVal * 0.92);

    const betsTodayCnt  = num(betsToday.rows[0]?.cnt);
    const betsYestCnt   = num(betsYesterday.rows[0]?.cnt);
    const betsDeltaPct  = betsYestCnt > 0
      ? fmt2(((betsTodayCnt - betsYestCnt) / betsYestCnt) * 100) : null;

    /* Build 7-day arrays */
    const trend = trend7.rows.map(r => ({
      day:       r.day,
      bets:      num(r.bets),
      stake_vol: fmt2(r.stake_vol),
      payout:    fmt2(r.payout),
      ggr:       fmt2(num(r.stake_vol) - num(r.payout)),
    }));

    const resultMap = {};
    for (const r of (betResults.rows || [])) resultMap[r.result] = num(r.cnt);

    return res.json({
      success: true,
      today: {
        registered_users: num(todayUsers.rows[0]?.cnt),
        active_users:     num(activeToday.rows[0]?.cnt),
        bets_count:       betsTodayCnt,
        bets_volume:      fmt2(betsToday.rows[0]?.vol),
        deposits:         fmt2(depositToday.rows[0]?.tot),
        withdrawals:      fmt2(withdrawToday.rows[0]?.tot),
        ggr:              ggrTodayVal,
        ngr:              ngrTodayVal,
        bets_delta_pct:   betsDeltaPct,
      },
      totals: {
        users:       num(totalUsers.rows[0]?.cnt),
        active_week: num(activeWeek.rows[0]?.cnt),
        deposits:    fmt2(depositTotal.rows[0]?.tot),
        withdrawals: fmt2(withdrawTotal.rows[0]?.tot),
        ggr:         ggrTotalVal,
        ngr:         ngrTotalVal,
        pending_bets: num(pendingBets.rows[0]?.cnt),
      },
      trend7: trend,
      bet_results: resultMap,
    });
  } catch (err) {
    console.error('[ops/overview]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ═══════════════════════════════════════════════════════════════════
 *  GET /api/admin/ops/risk
 *  Risk monitoring: large wins, suspicious activity, failed logins
 * ═══════════════════════════════════════════════════════════════════ */
router.get('/risk', async (req, res) => {
  try {
    const winThreshold = num(req.query.win_threshold) || 50000;
    const betFreqLimit = num(req.query.bet_freq)      || 10;

    const [
      largeBets, highFreq, failedLogins, regBursts, bigOdds,
    ] = await Promise.all([
      /* Large winning bets — last 7 days */
      safe(query(`
        SELECT b.id, b.ref, b.stake, b.potential_win, b.total_odds, b.created_at,
               u.full_name, u.email, u.id AS user_id
        FROM bets b
        JOIN users u ON u.id = b.user_id
        WHERE b.result = 'Won'
          AND b.potential_win >= ?
          AND b.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        ORDER BY b.potential_win DESC
        LIMIT 30`, [winThreshold])),

      /* High-frequency bettors — last 24 h */
      safe(query(`
        SELECT u.id, u.full_name, u.email,
               COUNT(b.id) AS bet_count,
               COALESCE(SUM(b.stake),0) AS total_stake,
               MAX(b.created_at) AS last_bet
        FROM bets b
        JOIN users u ON u.id = b.user_id
        WHERE b.created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
        GROUP BY u.id
        HAVING bet_count >= ?
        ORDER BY bet_count DESC
        LIMIT 25`, [betFreqLimit])),

      /* Accounts with failed logins */
      safe(query(`
        SELECT id, full_name, email, failed_logins, last_active, status, created_at
        FROM users
        WHERE failed_logins >= 3
        ORDER BY failed_logins DESC
        LIMIT 30`)),

      /* Registration bursts — groups of 3+ users registered in same 30-min window */
      safe(query(`
        SELECT
          DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS window_start,
          COUNT(*) AS user_count,
          GROUP_CONCAT(email ORDER BY created_at SEPARATOR ', ') AS emails
        FROM (
          SELECT id, email,
                 FROM_UNIXTIME(FLOOR(UNIX_TIMESTAMP(created_at)/1800)*1800) AS created_at
          FROM users
          WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        ) t
        GROUP BY window_start
        HAVING user_count >= 3
        ORDER BY user_count DESC
        LIMIT 15`)),

      /* Bets with suspiciously high odds (> 100x) */
      safe(query(`
        SELECT b.id, b.ref, b.stake, b.potential_win, b.total_odds,
               b.result, b.created_at,
               u.full_name, u.email, u.id AS user_id
        FROM bets b
        JOIN users u ON u.id = b.user_id
        WHERE b.total_odds >= 100
          AND b.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        ORDER BY b.total_odds DESC
        LIMIT 20`)),
    ]);

    /* Risk summary counts */
    const summary = {
      large_wins:        largeBets.rows.length,
      high_freq_bettors: highFreq.rows.length,
      failed_logins:     failedLogins.rows.length,
      reg_bursts:        regBursts.rows.length,
      high_odds_bets:    bigOdds.rows.length,
      total_alerts: 0,
    };
    summary.total_alerts = summary.large_wins + summary.high_freq_bettors +
                           summary.failed_logins + summary.reg_bursts;

    return res.json({
      success: true,
      summary,
      large_winning_bets:   largeBets.rows,
      high_freq_bettors:    highFreq.rows,
      failed_logins:        failedLogins.rows,
      registration_bursts:  regBursts.rows,
      high_odds_bets:       bigOdds.rows,
    });
  } catch (err) {
    console.error('[ops/risk]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ═══════════════════════════════════════════════════════════════════
 *  GET /api/admin/ops/support
 *  Support queue snapshot + recent pending items
 * ═══════════════════════════════════════════════════════════════════ */
router.get('/support', async (_req, res) => {
  try {
    const [
      kycPending, kycTotal,
      wdPending, wdTotal,
      depPending, depTotal,
      recentWd, recentDep, recentKyc,
      unreadNotif,
      suspendedUsers,
    ] = await Promise.all([
      safe(query("SELECT COUNT(*) AS cnt FROM kyc_submissions WHERE status='pending'")),
      safe(query("SELECT COUNT(*) AS cnt FROM kyc_submissions")),

      safe(query("SELECT COUNT(*) AS cnt, COALESCE(SUM(amount),0) AS vol FROM withdrawals WHERE status='pending'")),
      safe(query("SELECT COUNT(*) AS cnt FROM withdrawals")),

      safe(query("SELECT COUNT(*) AS cnt, COALESCE(SUM(amount),0) AS vol FROM deposits WHERE status='pending'")),
      safe(query("SELECT COUNT(*) AS cnt FROM deposits")),

      /* Recent pending withdrawals */
      safe(query(`
        SELECT w.id, w.amount, w.bank_name, w.account_number, w.created_at,
               u.full_name, u.email
        FROM withdrawals w
        JOIN users u ON u.id = w.user_id
        WHERE w.status='pending'
        ORDER BY w.created_at ASC LIMIT 10`)),

      /* Recent pending deposits */
      safe(query(`
        SELECT d.id, d.amount, d.reference, d.created_at,
               u.full_name, u.email
        FROM deposits d
        JOIN users u ON u.id = d.user_id
        WHERE d.status='pending'
        ORDER BY d.created_at ASC LIMIT 10`)),

      /* Recent pending KYC */
      safe(query(`
        SELECT k.id, k.id_type, k.submitted_at,
               u.full_name, u.email
        FROM kyc_submissions k
        JOIN users u ON u.id = k.user_id
        WHERE k.status='pending'
        ORDER BY k.submitted_at ASC LIMIT 10`)),

      /* Unread notifications count */
      safe(query("SELECT COUNT(*) AS cnt FROM notifications WHERE is_read=0")),

      /* Recently suspended users */
      safe(query(`
        SELECT id, full_name, email, status, created_at
        FROM users WHERE status='suspended' ORDER BY created_at DESC LIMIT 10`)),
    ]);

    return res.json({
      success: true,
      queue: {
        kyc_pending:        num(kycPending.rows[0]?.cnt),
        kyc_total:          num(kycTotal.rows[0]?.cnt),
        withdrawals_pending:     num(wdPending.rows[0]?.cnt),
        withdrawals_pending_vol: fmt2(wdPending.rows[0]?.vol),
        withdrawals_total:  num(wdTotal.rows[0]?.cnt),
        deposits_pending:        num(depPending.rows[0]?.cnt),
        deposits_pending_vol:    fmt2(depPending.rows[0]?.vol),
        deposits_total:     num(depTotal.rows[0]?.cnt),
        unread_notifications:num(unreadNotif.rows[0]?.cnt),
        suspended_users:    num(suspendedUsers.rowCount),
      },
      recent_withdrawals: recentWd.rows,
      recent_deposits:    recentDep.rows,
      recent_kyc:         recentKyc.rows,
      suspended_users:    suspendedUsers.rows,
    });
  } catch (err) {
    console.error('[ops/support]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ═══════════════════════════════════════════════════════════════════
 *  GET /api/admin/ops/report?period=daily|weekly|monthly
 *  Aggregated report data
 * ═══════════════════════════════════════════════════════════════════ */
router.get('/report', async (req, res) => {
  try {
    const period = ['daily','weekly','monthly'].includes(req.query.period)
      ? req.query.period : 'daily';

    let dateGroup, dateRange;
    if (period === 'daily') {
      dateGroup = "DATE(b.created_at)";
      dateRange = "DATE_SUB(CURDATE(), INTERVAL 30 DAY)";
    } else if (period === 'weekly') {
      dateGroup = "YEARWEEK(b.created_at, 1)";
      dateRange = "DATE_SUB(CURDATE(), INTERVAL 12 WEEK)";
    } else {
      dateGroup = "DATE_FORMAT(b.created_at, '%Y-%m')";
      dateRange = "DATE_SUB(CURDATE(), INTERVAL 12 MONTH)";
    }

    const [betsReport, depositsReport, withdrawalsReport, usersReport] = await Promise.all([
      safe(query(`
        SELECT ${dateGroup} AS period,
               COUNT(*) AS total_bets,
               COALESCE(SUM(stake),0) AS total_stake,
               COALESCE(SUM(CASE WHEN result='Won' THEN potential_win ELSE 0 END),0) AS total_payout,
               COALESCE(SUM(CASE WHEN result='Won' THEN 1 ELSE 0 END),0) AS won_bets,
               COALESCE(SUM(CASE WHEN result='Lost' THEN 1 ELSE 0 END),0) AS lost_bets,
               COALESCE(SUM(CASE WHEN result='Pending' THEN 1 ELSE 0 END),0) AS pending_bets,
               COALESCE(SUM(CASE WHEN result='CashedOut' THEN 1 ELSE 0 END),0) AS cashedout_bets
        FROM bets b
        WHERE b.created_at >= ${dateRange}
        GROUP BY ${dateGroup}
        ORDER BY period DESC
        LIMIT 90`)),

      safe(query(`
        SELECT DATE(created_at) AS period,
               COUNT(*) AS count, COALESCE(SUM(amount),0) AS amount
        FROM deposits WHERE status='approved' AND created_at >= ${dateRange}
        GROUP BY DATE(created_at) ORDER BY period DESC LIMIT 90`)),

      safe(query(`
        SELECT DATE(created_at) AS period,
               COUNT(*) AS count, COALESCE(SUM(amount),0) AS amount
        FROM withdrawals WHERE status='approved' AND created_at >= ${dateRange}
        GROUP BY DATE(created_at) ORDER BY period DESC LIMIT 90`)),

      safe(query(`
        SELECT DATE(created_at) AS period, COUNT(*) AS new_users
        FROM users WHERE created_at >= ${dateRange}
        GROUP BY DATE(created_at) ORDER BY period DESC LIMIT 90`)),
    ]);

    /* Merge into unified rows */
    const rowMap = {};
    for (const r of betsReport.rows) {
      const key = String(r.period);
      rowMap[key] = {
        period: key,
        total_bets:    num(r.total_bets),
        total_stake:   fmt2(r.total_stake),
        total_payout:  fmt2(r.total_payout),
        ggr:           fmt2(num(r.total_stake) - num(r.total_payout)),
        won_bets:      num(r.won_bets),
        lost_bets:     num(r.lost_bets),
        pending_bets:  num(r.pending_bets),
        cashedout_bets: num(r.cashedout_bets),
        deposits:      0, deposit_count: 0,
        withdrawals:   0, withdrawal_count: 0,
        new_users:     0,
      };
    }
    for (const r of depositsReport.rows) {
      const key = String(r.period);
      if (rowMap[key]) { rowMap[key].deposits = fmt2(r.amount); rowMap[key].deposit_count = num(r.count); }
    }
    for (const r of withdrawalsReport.rows) {
      const key = String(r.period);
      if (rowMap[key]) { rowMap[key].withdrawals = fmt2(r.amount); rowMap[key].withdrawal_count = num(r.count); }
    }
    for (const r of usersReport.rows) {
      const key = String(r.period);
      if (rowMap[key]) rowMap[key].new_users = num(r.new_users);
    }

    const rows = Object.values(rowMap).sort((a,b) => b.period.localeCompare(a.period));

    /* Summary totals */
    const totals = rows.reduce((acc, r) => ({
      total_bets:    acc.total_bets    + r.total_bets,
      total_stake:   acc.total_stake   + r.total_stake,
      total_payout:  acc.total_payout  + r.total_payout,
      ggr:           acc.ggr           + r.ggr,
      deposits:      acc.deposits      + r.deposits,
      withdrawals:   acc.withdrawals   + r.withdrawals,
      new_users:     acc.new_users     + r.new_users,
    }), { total_bets:0, total_stake:0, total_payout:0, ggr:0, deposits:0, withdrawals:0, new_users:0 });

    return res.json({ success: true, period, rows, totals });
  } catch (err) {
    console.error('[ops/report]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ═══════════════════════════════════════════════════════════════════
 *  GET /api/admin/ops/export?period=daily|weekly|monthly&format=csv|xlsx
 *  File download
 * ═══════════════════════════════════════════════════════════════════ */
router.get('/export', async (req, res) => {
  try {
    const period = ['daily','weekly','monthly'].includes(req.query.period)
      ? req.query.period : 'daily';
    const format = req.query.format === 'xlsx' ? 'xlsx' : 'csv';

    /* Re-use report logic */
    let dateGroup, dateRange;
    if (period === 'daily')        { dateGroup = "DATE(b.created_at)";                          dateRange = "DATE_SUB(CURDATE(), INTERVAL 30 DAY)"; }
    else if (period === 'weekly')  { dateGroup = "YEARWEEK(b.created_at, 1)";                   dateRange = "DATE_SUB(CURDATE(), INTERVAL 12 WEEK)"; }
    else                           { dateGroup = "DATE_FORMAT(b.created_at, '%Y-%m')";           dateRange = "DATE_SUB(CURDATE(), INTERVAL 12 MONTH)"; }

    const r = await query(`
      SELECT ${dateGroup} AS period,
             COUNT(*) AS total_bets,
             COALESCE(SUM(stake),0) AS total_stake,
             COALESCE(SUM(CASE WHEN result='Won' THEN potential_win ELSE 0 END),0) AS total_payout,
             COALESCE(SUM(CASE WHEN result='Won'  THEN 1 ELSE 0 END),0) AS won_bets,
             COALESCE(SUM(CASE WHEN result='Lost' THEN 1 ELSE 0 END),0) AS lost_bets
      FROM bets b
      WHERE b.created_at >= ${dateRange}
      GROUP BY ${dateGroup}
      ORDER BY period DESC LIMIT 366`);

    const rows = r.rows.map(row => ({
      Period:        row.period,
      'Total Bets':  num(row.total_bets),
      'Total Stake': fmt2(row.total_stake),
      'Total Payout':fmt2(row.total_payout),
      'GGR':         fmt2(num(row.total_stake) - num(row.total_payout)),
      'Won Bets':    num(row.won_bets),
      'Lost Bets':   num(row.lost_bets),
    }));

    const filename = `betpro-${period}-report-${new Date().toISOString().slice(0,10)}`;

    if (format === 'csv') {
      const headers = Object.keys(rows[0] || { Period:'',Bets:'',Stake:'',Payout:'',GGR:'',Won:'',Lost:'' });
      const csv = [
        '﻿' + headers.join(','),
        ...rows.map(row => headers.map(h => `"${String(row[h]??'').replace(/"/g,'""')}"`).join(',')),
      ].join('\r\n');

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
      return res.send(csv);
    }

    /* XLSX: generate as HTML table with .xlsx extension — Excel opens it natively */
    if (rows.length === 0)
      return res.status(404).json({ success: false, message: 'No data for this period.' });

    const headers = Object.keys(rows[0]);
    const htmlRows = rows.map(row =>
      `<tr>${headers.map(h => `<td>${row[h] ?? ''}</td>`).join('')}</tr>`
    ).join('\n');

    const xlsHtml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Worksheet ss:Name="${period.charAt(0).toUpperCase()+period.slice(1)} Report">
<Table>
<Row>${headers.map(h=>`<Cell><Data ss:Type="String">${h}</Data></Cell>`).join('')}</Row>
${rows.map(row=>`<Row>${headers.map(h=>{
  const v = row[h] ?? '';
  const type = typeof v === 'number' ? 'Number' : 'String';
  return `<Cell><Data ss:Type="${type}">${v}</Data></Cell>`;
}).join('')}</Row>`).join('\n')}
</Table>
</Worksheet>
</Workbook>`;

    res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
    return res.send(xlsHtml);

  } catch (err) {
    console.error('[ops/export]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ═══════════════════════════════════════════════════════════════════
 *  GET /api/admin/ops/audit-log?page=1&action=&entity=
 *  Admin action log with filters (ops-specific view)
 * ═══════════════════════════════════════════════════════════════════ */
router.get('/audit-log', async (req, res) => {
  try {
    const page   = Math.max(1, Number(req.query.page || 1));
    const limit  = 50;
    const off    = (page - 1) * limit;
    const action = req.query.action ? String(req.query.action).trim() : '';
    const entity = req.query.entity ? String(req.query.entity).trim() : '';

    const wheres = [];
    const params = [];
    if (action) { wheres.push('action = ?'); params.push(action); }
    if (entity) { wheres.push('entity = ?'); params.push(entity); }
    const where = wheres.length ? 'WHERE ' + wheres.join(' AND ') : '';

    const [rows, total] = await Promise.all([
      query(`SELECT id, admin_email, action, entity, entity_id, details,
                    ip_address, user_agent, created_at
             FROM admin_logs ${where}
             ORDER BY created_at DESC LIMIT ? OFFSET ?`,
            [...params, limit, off]),
      query(`SELECT COUNT(*) AS cnt FROM admin_logs ${where}`, params),
    ]);

    return res.json({
      success: true,
      logs:  rows.rows,
      total: num(total.rows[0]?.cnt),
      page, limit,
    });
  } catch (err) {
    console.error('[ops/audit-log]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

export default router;
