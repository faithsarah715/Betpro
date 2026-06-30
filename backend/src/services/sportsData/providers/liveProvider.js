/**
 * Live Sports Data Provider — STUB
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * HOW TO CONNECT A REAL SPORTS API
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * 1. Choose a provider (popular options for Nigeria/Africa markets):
 *    • API-Football  — https://www.api-football.com/         (env: APIFOOTBALL_KEY)
 *    • SportMonks    — https://www.sportmonks.com/           (env: SPORTMONKS_KEY)
 *    • TheOddsAPI    — https://the-odds-api.com/             (env: THEODDS_KEY)
 *    • BetAPI        — https://www.betapi.win/               (env: BETAPI_KEY)
 *
 * 2. Add your API key to backend/.env:
 *    SPORTS_DATA_PROVIDER=live
 *    LIVE_SPORTS_API_KEY=your_key_here
 *    LIVE_SPORTS_API_URL=https://api.provider.com/v3   (if applicable)
 *
 * 3. Fill in the getMatches() function below.
 *    The function must return an array of Match objects (same shape as mockProvider).
 *
 * 4. Map the provider's fields to the standard Match shape:
 *    { id, sport, league, home, away, date, time, odds, live, result, source }
 *
 * 5. Set SPORTS_DATA_PROVIDER=live in .env and restart the server.
 *    The mock provider is NOT called — all data comes from the live API.
 *
 * 6. (Optional) Cache API responses in Redis or memory to avoid hitting
 *    rate limits on every request to GET /api/matches.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * STANDARD MATCH SHAPE (must be returned by getMatches)
 * ─────────────────────────────────────────────────────────────────────────────
 * {
 *   id:     string | number   — unique match identifier
 *   sport:  string            — e.g. 'Football', 'Basketball'
 *   league: string            — e.g. 'NPFL', 'Premier League'
 *   home:   string            — home team name
 *   away:   string            — away team name
 *   date:   string            — human-readable date, e.g. 'Today'
 *   time:   string            — kick-off time, e.g. '15:00'
 *   odds:   number[]          — [home_win, draw, away_win] or [home_win, away_win]
 *   live:   boolean           — true if the match is currently live
 *   result: string | null     — 'home_win' | 'draw' | 'away_win' | null
 *   source: string            — set to 'live' for traceability
 * }
 * ─────────────────────────────────────────────────────────────────────────────
 */

/* ── STEP 1: Import your HTTP client here ────────────────────────────────────
   Example with the built-in fetch (Node 18+):
     const BASE_URL = process.env.LIVE_SPORTS_API_URL;
     const API_KEY  = process.env.LIVE_SPORTS_API_KEY;
   ─────────────────────────────────────────────────────────────────────────── */

const API_KEY = process.env.LIVE_SPORTS_API_KEY || '';
const API_URL = process.env.LIVE_SPORTS_API_URL || '';

/**
 * Fetch upcoming and live matches from the external sports API.
 *
 * ── STUB: replace the body of this function with real API calls ──
 *
 * @returns {Promise<Match[]>}
 */
export async function getMatches() {
  /* ── STEP 2: Make your API request here ───────────────────────────────────
     Example (API-Football):

     const today = new Date().toISOString().slice(0, 10);
     const res   = await fetch(`${API_URL}/fixtures?date=${today}&league=332`, {
       headers: { 'x-apisports-key': API_KEY },
     });
     const json = await res.json();

     return json.response.map((item) => ({
       id:     String(item.fixture.id),
       sport:  'Football',
       league: item.league.name,
       home:   item.teams.home.name,
       away:   item.teams.away.name,
       date:   new Date(item.fixture.date).toLocaleDateString('en-NG'),
       time:   new Date(item.fixture.date).toLocaleTimeString('en-NG', { hour:'2-digit', minute:'2-digit' }),
       odds:   await fetchOdds(item.fixture.id),  // fetch odds separately if needed
       live:   item.fixture.status.short === 'LIVE',
       result: mapResult(item.goals),
       source: 'live',
     }));
  ─────────────────────────────────────────────────────────────────────────── */

  /* Until implemented, throw so the factory falls back to mock */
  throw new Error(
    'Live sports provider not implemented. ' +
    'Fill in liveProvider.js and set SPORTS_DATA_PROVIDER=live in .env.'
  );
}
