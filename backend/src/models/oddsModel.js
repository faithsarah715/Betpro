import { query } from '../db.js';

export async function getAllMatches() {
  const result = await query(
    `SELECT id, sport, league, home, away, date_label, time_label, odds, live, result
     FROM matches
     ORDER BY created_at DESC`
  );
  return result.rows;
}

export async function findMatchById(id) {
  const result = await query('SELECT * FROM matches WHERE id = ?', [id]);
  return result.rows[0] || null;
}

export async function updateMatchOdds(id, newOddsArr) {
  await query(
    'UPDATE matches SET odds = ? WHERE id = ?',
    [JSON.stringify(newOddsArr), id]
  );
}

export async function insertOddsLog({ matchId, oldOdds, newOdds, changedBy }) {
  await query(
    `INSERT INTO odds_log (match_id, old_odds, new_odds, changed_by)
     VALUES (?, ?, ?, ?)`,
    [matchId, JSON.stringify(oldOdds), JSON.stringify(newOdds), changedBy || 'admin']
  );
}

export async function getOddsLog({ matchId = null, limit = 50 } = {}) {
  if (matchId) {
    const result = await query(
      `SELECT ol.id, ol.match_id, ol.old_odds, ol.new_odds, ol.changed_by, ol.changed_at,
              m.home, m.away, m.league
       FROM odds_log ol
       JOIN matches m ON m.id = ol.match_id
       WHERE ol.match_id = ?
       ORDER BY ol.changed_at DESC
       LIMIT ?`,
      [matchId, limit]
    );
    return result.rows;
  }
  const result = await query(
    `SELECT ol.id, ol.match_id, ol.old_odds, ol.new_odds, ol.changed_by, ol.changed_at,
            m.home, m.away, m.league
     FROM odds_log ol
     JOIN matches m ON m.id = ol.match_id
     ORDER BY ol.changed_at DESC
     LIMIT ?`,
    [limit]
  );
  return result.rows;
}
