/**
 * Real Live Data Provider — STUB
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * HOW TO CONNECT A REAL IN-PLAY SPORTS API
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * 1. Choose a provider:
 *    • API-Football  — https://www.api-football.com/
 *      Good for: live scores, events, lineups, odds.
 *      Set: LIVE_SPORTS_API_KEY=<key>  LIVE_SPORTS_API_URL=https://v3.football.api-sports.io
 *
 *    • SportMonks    — https://www.sportmonks.com/
 *      Good for: live scores, markets, Asian handicap.
 *      Set: LIVE_SPORTS_API_KEY=<key>  LIVE_SPORTS_API_URL=https://api.sportmonks.com/v3
 *
 *    • TheOddsAPI    — https://the-odds-api.com/
 *      Good for: live odds aggregation across bookmakers.
 *      Set: LIVE_SPORTS_API_KEY=<key>
 *
 *    • BetAPI / OddsMatrix — for full in-play market feeds (commercial).
 *
 * 2. Add to backend/.env:
 *      LIVE_DATA_PROVIDER=real
 *      LIVE_SPORTS_API_KEY=your_key_here
 *      LIVE_SPORTS_API_URL=https://api.provider.com/v3
 *
 * 3. Fill in getLiveMatches() below.
 *    It MUST return an array of LiveMatch objects (same shape the frontend expects).
 *
 * 4. Implement market normalization — map your provider's market names/IDs to:
 *      id: 'mw'   | 'ng' | 'ou' | 'btts' | 'dc'
 *      name: 'Match Winner' | 'Next Goal' | 'Over / Under 2.5' | ...
 *
 * 5. Set LIVE_DATA_PROVIDER=real in .env and restart. The mock provider is not called.
 *
 * 6. (Recommended) Cache responses in memory for 10-15 seconds to avoid hammering
 *    the API on every frontend poll:
 *
 *      let _cache = null, _cacheAt = 0;
 *      const TTL = 12_000; // 12 s
 *      if (_cache && Date.now() - _cacheAt < TTL) return _cache;
 *      _cache = await fetchFromApi();
 *      _cacheAt = Date.now();
 *      return _cache;
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * REQUIRED RETURN SHAPE  (LiveMatch[])
 * ─────────────────────────────────────────────────────────────────────────────
 * {
 *   id:      string            — unique match ID
 *   sport:   string            — e.g. 'Football'
 *   league:  string            — e.g. 'Premier League'
 *   home:    string            — home team name
 *   away:    string            — away team name
 *   score:   { home: number, away: number }
 *   minute:  number            — current match minute
 *   period:  '1H'|'HT'|'2H'|'ET'|'PEN'
 *   status:  'live'|'halftime'|'suspended'|'finished'
 *   markets: [
 *     {
 *       id:        string      — 'mw' | 'ng' | 'ou' | 'btts' | 'dc'
 *       name:      string      — human readable market name
 *       suspended: boolean     — true = betting paused
 *       selections: [
 *         { key: string, label: string, odd: number }
 *       ]
 *     }
 *   ]
 *   stats: {
 *     possession: [number, number]  — home%, away%
 *     shots:      [number, number]
 *     corners:    [number, number]
 *     yellows:    [number, number]
 *   }
 *   source: 'real'
 * }
 * ─────────────────────────────────────────────────────────────────────────────
 */

const API_KEY = process.env.LIVE_SPORTS_API_KEY || '';
const API_URL = process.env.LIVE_SPORTS_API_URL || '';

/**
 * Fetch current live matches and their in-play markets.
 *
 * ── Replace the body of this function with real API calls ──
 *
 * @returns {Promise<LiveMatch[]>}
 */
export async function getLiveMatches() {
  /*
   * ── EXAMPLE: API-Football v3 ─────────────────────────────────────────────
   *
   * const fixturesRes = await fetch(`${API_URL}/fixtures?live=all`, {
   *   headers: { 'x-apisports-key': API_KEY },
   * });
   * const { response: fixtures } = await fixturesRes.json();
   *
   * const oddsRes = await fetch(`${API_URL}/odds/live`, {
   *   headers: { 'x-apisports-key': API_KEY },
   * });
   * const { response: oddsData } = await oddsRes.json();
   *
   * return fixtures.map(f => {
   *   const fixtureOdds = oddsData.find(o => o.fixture.id === f.fixture.id);
   *   return {
   *     id:      String(f.fixture.id),
   *     sport:   'Football',
   *     league:  f.league.name,
   *     home:    f.teams.home.name,
   *     away:    f.teams.away.name,
   *     score:   { home: f.goals.home ?? 0, away: f.goals.away ?? 0 },
   *     minute:  f.fixture.status.elapsed ?? 0,
   *     period:  mapPeriod(f.fixture.status.short),
   *     status:  mapStatus(f.fixture.status.short),
   *     markets: mapMarkets(fixtureOdds),
   *     stats:   mapStats(f.statistics),
   *     source:  'real',
   *   };
   * });
   *
   * ─────────────────────────────────────────────────────────────────────────
   */

  /* Until implemented, throw so the factory falls back to mock */
  throw new Error(
    'Real live provider is not yet implemented. ' +
    'Fill in realLiveProvider.js and set LIVE_DATA_PROVIDER=real in .env.'
  );
}
