import { query } from '../db.js';

/* ── Date helpers ─────────────────────────────────────────────── */
function periodRange(period, customFrom, customTo) {
  const now = new Date();
  if (period === 'custom' && customFrom && customTo) {
    return { from: customFrom, to: customTo };
  }
  if (period === 'weekly') {
    const d = new Date(now);
    d.setDate(d.getDate() - 7);
    return { from: d.toISOString().slice(0, 10), to: now.toISOString().slice(0, 10) };
  }
  if (period === 'monthly') {
    const d = new Date(now);
    d.setMonth(d.getMonth() - 1);
    return { from: d.toISOString().slice(0, 10), to: now.toISOString().slice(0, 10) };
  }
  /* daily (default) */
  return { from: now.toISOString().slice(0, 10), to: now.toISOString().slice(0, 10) };
}

/* ── Main report generator ────────────────────────────────────── */
export async function generateReport(period = 'daily', customFrom = null, customTo = null) {
  const { from, to } = periodRange(period, customFrom, customTo);
  const fromTs = `${from} 00:00:00`;
  const toTs   = `${to} 23:59:59`;

  const [
    summary,
    topUsers,
    sportBreakdown,
    betResults,
    depositMethods,
    dailyTrend,
    rgStats,
    fraudStats,
  ] = await Promise.all([
    _summary(fromTs, toTs),
    _topUsers(fromTs, toTs),
    _sportBreakdown(fromTs, toTs),
    _betResults(fromTs, toTs),
    _depositMethods(fromTs, toTs),
    _dailyTrend(from, to),
    _rgStats(fromTs, toTs),
    _fraudStats(fromTs, toTs),
  ]);

  return {
    period,
    from,
    to,
    generated_at: new Date().toISOString(),
    summary,
    top_users: topUsers,
    sport_breakdown: sportBreakdown,
    bet_results: betResults,
    deposit_methods: depositMethods,
    daily_trend: dailyTrend,
    rg_stats: rgStats,
    fraud_stats: fraudStats,
  };
}

async function _summary(from, to) {
  const [bets, deps, wdrs, users, newUsers] = await Promise.all([
    query(
      `SELECT COUNT(*) AS cnt,
              COALESCE(SUM(stake), 0) AS total_stake,
              COALESCE(SUM(potential_win), 0) AS total_potential_win,
              COALESCE(SUM(CASE WHEN result='won' THEN potential_win ELSE 0 END), 0) AS paid_out
       FROM bets WHERE created_at BETWEEN ? AND ?`, [from, to]
    ),
    query(
      `SELECT COUNT(*) AS cnt, COALESCE(SUM(amount), 0) AS total
       FROM deposits WHERE status='approved' AND created_at BETWEEN ? AND ?`, [from, to]
    ),
    query(
      `SELECT COUNT(*) AS cnt, COALESCE(SUM(amount), 0) AS total
       FROM withdrawals WHERE status='approved' AND created_at BETWEEN ? AND ?`, [from, to]
    ),
    query(`SELECT COUNT(*) AS cnt FROM users WHERE created_at BETWEEN ? AND ?`, [from, to]),
    query(`SELECT COUNT(*) AS cnt FROM users WHERE created_at BETWEEN ? AND ?`, [from, to]),
  ]);

  const stake    = Number(bets.rows[0].total_stake);
  const paidOut  = Number(bets.rows[0].paid_out);
  const deposits = Number(deps.rows[0].total);
  const withdrawals = Number(wdrs.rows[0].total);
  const ggr = stake - paidOut;

  return {
    bets_count:    Number(bets.rows[0].cnt),
    total_stake:   stake,
    total_paid_out: paidOut,
    ggr,
    margin_pct:    stake > 0 ? ((ggr / stake) * 100).toFixed(2) : '0.00',
    deposits:      deposits,
    deposits_count: Number(deps.rows[0].cnt),
    withdrawals,
    withdrawals_count: Number(wdrs.rows[0].cnt),
    net_revenue:   deposits - withdrawals,
    new_users:     Number(users.rows[0].cnt),
  };
}

async function _topUsers(from, to) {
  const { rows } = await query(
    `SELECT u.id, u.full_name, u.email,
            COUNT(b.id) AS bets,
            COALESCE(SUM(b.stake), 0) AS stake
     FROM bets b
     JOIN users u ON u.id = b.user_id
     WHERE b.created_at BETWEEN ? AND ?
     GROUP BY u.id
     ORDER BY stake DESC
     LIMIT 10`, [from, to]
  );
  return rows;
}

async function _sportBreakdown(from, to) {
  const { rows } = await query(
    `SELECT m.sport,
            COUNT(bs.id) AS selections,
            COUNT(DISTINCT b.id) AS bets,
            COALESCE(SUM(b.stake), 0) AS stake
     FROM bet_selections bs
     JOIN bets b ON b.id = bs.bet_id
     JOIN matches m ON m.id = bs.match_id
     WHERE b.created_at BETWEEN ? AND ?
     GROUP BY m.sport
     ORDER BY stake DESC`, [from, to]
  );
  return rows;
}

async function _betResults(from, to) {
  const { rows } = await query(
    `SELECT result,
            COUNT(*) AS cnt,
            COALESCE(SUM(stake), 0) AS stake
     FROM bets
     WHERE created_at BETWEEN ? AND ?
     GROUP BY result`, [from, to]
  );
  return rows;
}

async function _depositMethods(from, to) {
  const { rows } = await query(
    `SELECT payment_method,
            COUNT(*) AS cnt,
            COALESCE(SUM(amount), 0) AS total
     FROM deposits
     WHERE status = 'approved' AND created_at BETWEEN ? AND ?
     GROUP BY payment_method
     ORDER BY total DESC`, [from, to]
  ).catch(() => ({ rows: [] }));
  return rows;
}

async function _dailyTrend(from, to) {
  const { rows } = await query(
    `SELECT DATE(created_at) AS day,
            COUNT(*) AS bets,
            COALESCE(SUM(stake), 0) AS stake
     FROM bets
     WHERE DATE(created_at) BETWEEN ? AND ?
     GROUP BY day
     ORDER BY day ASC`, [from, to]
  );
  return rows;
}

async function _rgStats(from, to) {
  const { rows } = await query(
    `SELECT COUNT(*) AS exclusions FROM self_exclusions
     WHERE created_at BETWEEN ? AND ?`, [from, to]
  );
  return { self_exclusions: Number(rows[0].exclusions) };
}

async function _fraudStats(from, to) {
  const { rows } = await query(
    `SELECT alert_type, severity, COUNT(*) AS cnt
     FROM fraud_alerts
     WHERE created_at BETWEEN ? AND ?
     GROUP BY alert_type, severity
     ORDER BY cnt DESC`, [from, to]
  ).catch(() => ({ rows: [] }));
  return rows;
}

/* ── CSV export ────────────────────────────────────────────────── */
export function toCSV(rows, cols) {
  if (!rows?.length) return cols.join(',') + '\n';
  const lines = [cols.join(',')];
  for (const row of rows) {
    lines.push(cols.map(c => {
      const v = row[c] ?? '';
      const s = String(v);
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(','));
  }
  return lines.join('\n');
}

export function reportToCSV(report) {
  const sections = [];

  /* Summary */
  sections.push('# BETPRO Report');
  sections.push(`Period,${report.period}`);
  sections.push(`From,${report.from}`);
  sections.push(`To,${report.to}`);
  sections.push(`Generated,${report.generated_at}`);
  sections.push('');
  sections.push('# Summary');
  const s = report.summary;
  sections.push(`Bets,${s.bets_count}`);
  sections.push(`Total Stake,${s.total_stake}`);
  sections.push(`GGR,${s.ggr}`);
  sections.push(`Margin %,${s.margin_pct}`);
  sections.push(`Deposits,${s.deposits}`);
  sections.push(`Withdrawals,${s.withdrawals}`);
  sections.push(`Net Revenue,${s.net_revenue}`);
  sections.push(`New Users,${s.new_users}`);
  sections.push('');

  /* Top users */
  sections.push('# Top Users by Stake');
  sections.push(toCSV(report.top_users, ['id','full_name','email','bets','stake']));
  sections.push('');

  /* Sport breakdown */
  sections.push('# Sport Breakdown');
  sections.push(toCSV(report.sport_breakdown, ['sport','bets','stake','selections']));
  sections.push('');

  /* Bet results */
  sections.push('# Bet Results');
  sections.push(toCSV(report.bet_results, ['result','cnt','stake']));

  return sections.join('\n');
}
