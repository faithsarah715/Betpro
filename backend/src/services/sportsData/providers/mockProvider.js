/**
 * Mock Sports Data Provider
 *
 * Reads matches from the local database (matches table).
 * This is the default provider when no live sports API is configured.
 * Admin-created matches in the dashboard are served through this provider.
 *
 * To add a real provider, see liveProvider.js and sportsData/index.js.
 */

import { query } from '../../../db.js';

function parseOdds(raw) {
  if (Array.isArray(raw)) return raw.map(Number);
  try { return JSON.parse(raw).map(Number); } catch (_) { return []; }
}

/**
 * Returns all matches from the database, normalized to the standard Match shape.
 * Ordered: live matches first, then newest-created.
 *
 * @returns {Promise<Match[]>}
 */
export async function getMatches() {
  const result = await query(
    `SELECT id, sport, league, home, away, date_label, time_label, odds, live, result
     FROM matches
     ORDER BY live DESC, created_at DESC`
  );

  return result.rows.map((row) => ({
    id:     row.id,
    sport:  row.sport,
    league: row.league,
    home:   row.home,
    away:   row.away,
    date:   row.date_label,
    time:   row.time_label,
    odds:   parseOdds(row.odds),
    live:   row.live === 1 || row.live === true,
    result: row.result || null,
    source: 'mock',
  }));
}
