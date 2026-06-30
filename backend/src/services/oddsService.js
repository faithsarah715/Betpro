import {
  getAllMatches,
  findMatchById,
  updateMatchOdds,
  insertOddsLog,
  getOddsLog,
} from '../models/oddsModel.js';

function parseOdds(raw) {
  if (Array.isArray(raw)) return raw.map(Number);
  try { return JSON.parse(raw).map(Number); } catch (_) { return []; }
}

export async function listAllOdds() {
  const rows = await getAllMatches();
  return rows.map((row) => ({
    id:     row.id,
    sport:  row.sport,
    league: row.league,
    home:   row.home,
    away:   row.away,
    date:   row.date_label,
    time:   row.time_label,
    odds:   parseOdds(row.odds),
    live:   Boolean(row.live),
    result: row.result || null,
  }));
}

export function validateOdds(oddsArr) {
  const labels = ['Home', 'Draw', 'Away'];
  const errors = [];
  oddsArr.forEach((v, i) => {
    const n = Number(v);
    if (!Number.isFinite(n) || isNaN(n)) {
      errors.push(`${labels[i] || 'Odd ' + (i + 1)} must be a valid number.`);
    } else if (n <= 1.00) {
      errors.push(`${labels[i] || 'Odd ' + (i + 1)} must be greater than 1.00 (got ${n}).`);
    }
  });
  return errors;
}

export async function applyOddsUpdate(matchId, body, changedBy) {
  const match = await findMatchById(matchId);
  if (!match) return { success: false, code: 404, message: 'Match not found.' };

  const oldOdds = parseOdds(match.odds);

  /* Build new odds array preserving the sport's odds length (2=no draw, 3=has draw) */
  let newOdds;
  if (oldOdds.length === 2) {
    newOdds = [Number(body.home), Number(body.away)];
  } else {
    newOdds = [Number(body.home), Number(body.draw), Number(body.away)];
  }

  const errors = validateOdds(newOdds);
  if (errors.length) return { success: false, code: 400, message: errors.join(' ') };

  await updateMatchOdds(matchId, newOdds);
  await insertOddsLog({ matchId, oldOdds, newOdds, changedBy });

  return {
    success: true,
    match: {
      id:      match.id,
      league:  match.league,
      home:    match.home,
      away:    match.away,
      date:    match.date_label,
      time:    match.time_label,
      odds:    newOdds,
      oldOdds,
    },
  };
}

export async function getChangeLog({ matchId = null, limit = 50 } = {}) {
  const rows = await getOddsLog({ matchId, limit });
  return rows.map((row) => ({
    id:        row.id,
    matchId:   row.match_id,
    league:    row.league,
    home:      row.home,
    away:      row.away,
    oldOdds:   parseOdds(row.old_odds),
    newOdds:   parseOdds(row.new_odds),
    changedBy: row.changed_by,
    changedAt: row.changed_at,
  }));
}
