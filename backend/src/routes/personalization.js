import express from 'express';
import jwt     from 'jsonwebtoken';
import { query } from '../../config/db.js';

const router = express.Router();

/* ── Auth helpers ─────────────────────────────────────────────────── */
function optionalAuth(req, _res, next) {
  const raw   = req.headers.authorization || '';
  const token = raw.startsWith('Bearer ') ? raw.slice(7) : '';
  if (!token) return next();
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: 'betpro', audience: 'betpro-client',
    });
  } catch { /* ignore */ }
  next();
}

function requireUser(req, res, next) {
  optionalAuth(req, res, () => {
    if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required.' });
    next();
  });
}

/* ── Idempotent schema ────────────────────────────────────────────── */
let _schemaReady = false;
async function ensureSchema() {
  if (_schemaReady) return;

  await query(`CREATE TABLE IF NOT EXISTS user_preferences (
    user_id          BIGINT NOT NULL PRIMARY KEY,
    favorite_sports  JSON NOT NULL DEFAULT ('[]'),
    favorite_leagues JSON NOT NULL DEFAULT ('[]'),
    favorite_teams   JSON NOT NULL DEFAULT ('[]'),
    favorite_markets JSON NOT NULL DEFAULT ('[]'),
    notif_settings   JSON NOT NULL DEFAULT ('{}'),
    updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await query(`CREATE TABLE IF NOT EXISTS user_favorites (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT NOT NULL,
    type       ENUM('team','league','player','competition') NOT NULL,
    item_id    VARCHAR(120) NOT NULL,
    item_name  VARCHAR(250) NOT NULL,
    item_sport VARCHAR(50)  NOT NULL DEFAULT 'football',
    item_meta  JSON,
    notify     TINYINT(1)   NOT NULL DEFAULT 1,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_fav (user_id, type, item_id),
    INDEX idx_uf_user (user_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await query(`CREATE TABLE IF NOT EXISTS user_viewed (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT NOT NULL,
    match_id   VARCHAR(120) NOT NULL,
    match_data JSON,
    viewed_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_uv_user (user_id, viewed_at),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await query(`CREATE TABLE IF NOT EXISTS sports_news (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    sport        VARCHAR(50) NOT NULL,
    title        VARCHAR(500) NOT NULL,
    summary      TEXT,
    source       VARCHAR(120),
    source_url   VARCHAR(500),
    image_url    VARCHAR(500),
    is_featured  TINYINT(1)  NOT NULL DEFAULT 0,
    published_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_sn_sport (sport),
    INDEX idx_sn_pub   (published_at DESC)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  /* Seed news if empty */
  const { rows } = await query('SELECT COUNT(*) AS cnt FROM sports_news');
  if (rows[0].cnt === 0) {
    await _seedNews();
  }

  _schemaReady = true;
}

async function _seedNews() {
  const articles = [
    /* Football */
    ['football','Man City Eye Third Straight Title','Pep Guardiola\'s side lead the Premier League by 4 points heading into the final stretch.','BBC Sport','https://bbc.com/sport',1],
    ['football','Haaland Breaks Another Record','Erling Haaland nets his 36th league goal — surpassing the all-time PL single-season record.','Sky Sports','https://skysports.com',0],
    ['football','El Clasico Preview: Everything You Need to Know','Real Madrid host Barcelona this weekend in a title-defining clash. Here is our full preview.','ESPN FC','https://espn.com',0],
    ['football','Champions League Draw: Quarter-Final Confirmed','Eight clubs discover their fate as UCL quarter-final draw takes place in Nyon.','UEFA.com','https://uefa.com',1],
    ['football','Premier League VAR Controversy: Clubs Vote on Future','Top-flight clubs meet to decide whether VAR remains in the Premier League next season.','The Guardian','https://theguardian.com',0],
    /* Basketball */
    ['basketball','LeBron James Reaches 40,000 Career Points','LeBron becomes the first NBA player to score 40,000 career points in a win over Denver.','ESPN','https://espn.com',1],
    ['basketball','NBA Play-offs Preview 2026','All you need to know about this year\'s NBA play-off matchups, form and key players.','NBA.com','https://nba.com',0],
    ['basketball','Jayson Tatum Named MVP Favourite','Celtics star Tatum leads the league in scoring and is the bookmakers\' favourite for the regular season MVP.','The Athletic','https://theathletic.com',0],
    /* Tennis */
    ['tennis','Djokovic Withdraws from Roland Garros','Novak Djokovic pulls out of the French Open citing a knee injury, opening the draw for rivals.','ATP Tour','https://atptour.com',1],
    ['tennis','Alcaraz Eyes World No.1 Return','Carlos Alcaraz says he is firing on all cylinders ahead of the clay-court season finale.','Tennis.com','https://tennis.com',0],
    /* Cricket */
    ['cricket','India Win Test Series 3-1','A dominant Indian side wrap up a famous Test series victory over England at Edgbaston.','ESPNcricinfo','https://espncricinfo.com',1],
    ['cricket','IPL 2026: Auction Record Breakers','An all-time high auction purse and global stars set for the biggest IPL season yet.','Cricbuzz','https://cricbuzz.com',0],
    /* UFC */
    ['ufc','Jones vs Miocic 2: The Rematch is Set','Jon Jones and Stipe Miocic are confirmed for a heavyweight championship rematch at UFC 320.','UFC','https://ufc.com',1],
    ['ufc','McGregor Returns: Fight Camp Update','Conor McGregor\'s team confirms he is in full training ahead of his long-awaited return.','MMA Fighting','https://mmafighting.com',0],
    /* F1 */
    ['f1','Verstappen Takes Monaco Pole','Max Verstappen edges out the competition in dramatic Monaco qualifying to claim pole.','Formula1.com','https://formula1.com',1],
    ['f1','Hamilton\'s Ferrari Era Begins','Lewis Hamilton is set to race for Ferrari for the first time — here is everything you need to know.','Autosport','https://autosport.com',0],
    /* eSports */
    ['esports','Team Liquid Win CS2 Major','Team Liquid claim the CS2 Major title defeating NAVI in a thrilling grand final.','HLTV','https://hltv.org',1],
    ['esports','Valorant Champions 2026: Dates Confirmed','Riot Games announce the host city and schedule for this year\'s Valorant Champions tournament.','Dot Esports','https://dotesports.com',0],
  ];

  for (const [sport, title, summary, source, source_url, is_featured] of articles) {
    await query(
      `INSERT INTO sports_news (sport,title,summary,source,source_url,is_featured) VALUES (?,?,?,?,?,?)`,
      [sport, title, summary, source, source_url, is_featured]
    );
  }
}

router.use(async (_req, _res, next) => {
  try { await ensureSchema(); next(); }
  catch (e) { next(e); }
});

/* ════════════════════════════════════════════════════════════════════
 *  PREFERENCES
 * ════════════════════════════════════════════════════════════════════*/
router.get('/preferences', requireUser, async (req, res) => {
  const { rows } = await query(
    'SELECT * FROM user_preferences WHERE user_id = ?', [req.user.id]
  );
  if (!rows.length) {
    return res.json({ success: true, data: {
      favorite_sports:  [],
      favorite_leagues: [],
      favorite_teams:   [],
      favorite_markets: [],
      notif_settings:   {},
    }});
  }
  const p = rows[0];
  res.json({ success: true, data: {
    favorite_sports:  JSON.parse(p.favorite_sports  || '[]'),
    favorite_leagues: JSON.parse(p.favorite_leagues || '[]'),
    favorite_teams:   JSON.parse(p.favorite_teams   || '[]'),
    favorite_markets: JSON.parse(p.favorite_markets || '[]'),
    notif_settings:   JSON.parse(p.notif_settings   || '{}'),
  }});
});

router.put('/preferences', requireUser, async (req, res) => {
  const { favorite_sports, favorite_leagues, favorite_teams, favorite_markets, notif_settings } = req.body;
  await query(`
    INSERT INTO user_preferences (user_id, favorite_sports, favorite_leagues, favorite_teams, favorite_markets, notif_settings)
    VALUES (?,?,?,?,?,?)
    ON DUPLICATE KEY UPDATE
      favorite_sports  = VALUES(favorite_sports),
      favorite_leagues = VALUES(favorite_leagues),
      favorite_teams   = VALUES(favorite_teams),
      favorite_markets = VALUES(favorite_markets),
      notif_settings   = VALUES(notif_settings)
  `, [
    req.user.id,
    JSON.stringify(favorite_sports  || []),
    JSON.stringify(favorite_leagues || []),
    JSON.stringify(favorite_teams   || []),
    JSON.stringify(favorite_markets || []),
    JSON.stringify(notif_settings   || {}),
  ]);
  res.json({ success: true, message: 'Preferences saved.' });
});

/* ════════════════════════════════════════════════════════════════════
 *  FAVORITES
 * ════════════════════════════════════════════════════════════════════*/
router.get('/favorites', requireUser, async (req, res) => {
  const { type } = req.query;
  let sql = 'SELECT * FROM user_favorites WHERE user_id = ?';
  const params = [req.user.id];
  if (type) { sql += ' AND type = ?'; params.push(type); }
  sql += ' ORDER BY created_at DESC';
  const { rows } = await query(sql, params);
  res.json({ success: true, data: rows.map(r => ({
    ...r,
    item_meta: r.item_meta ? JSON.parse(r.item_meta) : null,
  }))});
});

router.post('/favorites', requireUser, async (req, res) => {
  const { type, item_id, item_name, item_sport = 'football', item_meta, notify = true } = req.body;
  if (!type || !item_id || !item_name) {
    return res.status(400).json({ success: false, message: 'type, item_id, item_name required.' });
  }
  await query(
    `INSERT INTO user_favorites (user_id,type,item_id,item_name,item_sport,item_meta,notify)
     VALUES (?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE item_name=VALUES(item_name), notify=VALUES(notify)`,
    [req.user.id, type, item_id, item_name, item_sport, JSON.stringify(item_meta || null), notify ? 1 : 0]
  );
  res.json({ success: true, message: 'Added to favorites.' });
});

router.delete('/favorites/:id', requireUser, async (req, res) => {
  await query('DELETE FROM user_favorites WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  res.json({ success: true, message: 'Removed from favorites.' });
});

router.delete('/favorites/by-item/:itemId', requireUser, async (req, res) => {
  await query(
    'DELETE FROM user_favorites WHERE item_id = ? AND user_id = ?',
    [req.params.itemId, req.user.id]
  );
  res.json({ success: true, message: 'Removed from favorites.' });
});

/* ════════════════════════════════════════════════════════════════════
 *  RECENTLY VIEWED
 * ════════════════════════════════════════════════════════════════════*/
router.post('/viewed', requireUser, async (req, res) => {
  const { match_id, match_data } = req.body;
  if (!match_id) return res.status(400).json({ success: false, message: 'match_id required.' });
  /* Upsert: update timestamp if already viewed */
  await query(
    `INSERT INTO user_viewed (user_id, match_id, match_data) VALUES (?,?,?)
     ON DUPLICATE KEY UPDATE match_data=VALUES(match_data), viewed_at=NOW()`,
    [req.user.id, match_id, JSON.stringify(match_data || {})]
  );
  /* Keep only last 20 */
  await query(`
    DELETE FROM user_viewed WHERE user_id = ? AND id NOT IN (
      SELECT id FROM (
        SELECT id FROM user_viewed WHERE user_id = ? ORDER BY viewed_at DESC LIMIT 20
      ) t
    )`, [req.user.id, req.user.id]);
  res.json({ success: true });
});

router.get('/viewed', requireUser, async (req, res) => {
  const { rows } = await query(
    'SELECT * FROM user_viewed WHERE user_id = ? ORDER BY viewed_at DESC LIMIT 10',
    [req.user.id]
  );
  res.json({ success: true, data: rows.map(r => ({
    ...r,
    match_data: r.match_data ? JSON.parse(r.match_data) : {},
  }))});
});

/* ════════════════════════════════════════════════════════════════════
 *  RECOMMENDATIONS  (server-side simple engine)
 * ════════════════════════════════════════════════════════════════════*/
router.get('/recommendations', optionalAuth, async (req, res) => {
  /* Returns a small set of mock recommended matches.
     Real integration: join user_viewed + user_favorites + bets to rank matches */
  const recommendations = _getMockRecommendations(req.user?.id);
  res.json({ success: true, data: recommendations });
});

function _getMockRecommendations(userId) {
  /* Deterministic pseudo-personalisation using userId mod */
  const seed = (userId || 0) % 5;
  const ALL = [
    { id:'rec-1', home:'Manchester City',  away:'Arsenal',     league:'Premier League',   flag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', status:'LIVE', minute:67, home_score:2, away_score:1, reason:'Trending match', odds:{ h:1.65, d:3.60, a:5.20 } },
    { id:'rec-2', home:'Real Madrid',      away:'Barcelona',   league:'La Liga',          flag:'🇪🇸', status:'LIVE', minute:34, home_score:1, away_score:1, reason:'El Clásico',    odds:{ h:1.90, d:3.40, a:4.10 } },
    { id:'rec-3', home:'PSG',              away:'Inter Milan', league:'Champions League', flag:'🏆', status:'Upcoming', kickoff:'20:00', reason:'UCL tonight',  odds:{ h:2.10, d:3.30, a:3.60 } },
    { id:'rec-4', home:'Bayern Munich',    away:'Dortmund',    league:'Bundesliga',       flag:'🇩🇪', status:'Upcoming', kickoff:'18:30', reason:'Der Klassiker', odds:{ h:1.75, d:3.70, a:4.50 } },
    { id:'rec-5', home:'LA Lakers',        away:'Celtics',     league:'NBA',              flag:'🏀', status:'LIVE', minute:null, period:'Q3', home_score:78, away_score:82, reason:'Trending', odds:{ h:1.95, a:1.85 } },
    { id:'rec-6', home:'Djokovic',         away:'Alcaraz',     league:'Roland Garros',    flag:'🎾', status:'Upcoming', kickoff:'14:00', reason:'Top seeds clash', odds:{ h:1.55, a:2.50 } },
    { id:'rec-7', home:'Juventus',         away:'AC Milan',    league:'Serie A',          flag:'🇮🇹', status:'Upcoming', kickoff:'19:45', reason:'Serie A top pick', odds:{ h:2.20, d:3.25, a:3.10 } },
    { id:'rec-8', home:'Leverkusen',       away:'RB Leipzig',  league:'Bundesliga',       flag:'🇩🇪', status:'LIVE', minute:55, home_score:2, away_score:1, reason:'High-scoring', odds:{ h:1.60, d:4.00, a:5.00 } },
  ];
  /* Rotate starting point based on user */
  const rotated = [...ALL.slice(seed), ...ALL.slice(0, seed)];
  return rotated.slice(0, 6);
}

/* ════════════════════════════════════════════════════════════════════
 *  TRENDING
 * ════════════════════════════════════════════════════════════════════*/
router.get('/trending', async (_req, res) => {
  res.json({ success: true, data: {
    most_bet: _getMostBet(),
    trending_leagues: _getTrendingLeagues(),
    popular_accas: _getPopularAccas(),
    hot_odds: _getHotOdds(),
    most_watched: _getMostWatched(),
  }});
});

function _getMostBet() {
  return [
    { id:'mb-1', home:'Manchester City', away:'Arsenal',   league:'Premier League', flag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', bet_count:14820, status:'LIVE', minute:67 },
    { id:'mb-2', home:'Real Madrid',     away:'Barcelona', league:'La Liga',        flag:'🇪🇸', bet_count:12310, status:'LIVE', minute:34 },
    { id:'mb-3', home:'Bayern Munich',   away:'Dortmund',  league:'Bundesliga',     flag:'🇩🇪', bet_count:9840,  status:'Upcoming' },
    { id:'mb-4', home:'PSG',             away:'Inter',     league:'Champions League',flag:'🏆', bet_count:8720,  status:'Upcoming' },
    { id:'mb-5', home:'Juventus',        away:'Milan',     league:'Serie A',        flag:'🇮🇹', bet_count:7650,  status:'Upcoming' },
  ];
}

function _getTrendingLeagues() {
  return [
    { id:'pl',  name:'Premier League',   flag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', sport:'football',    live_count:8, match_count:10, trend:'up' },
    { id:'ucl', name:'Champions League', flag:'🏆',  sport:'football',    live_count:6, match_count:8,  trend:'up' },
    { id:'ll',  name:'La Liga',          flag:'🇪🇸', sport:'football',    live_count:5, match_count:10, trend:'up' },
    { id:'nba', name:'NBA',              flag:'🏀',  sport:'basketball',  live_count:4, match_count:6,  trend:'stable' },
    { id:'atp', name:'ATP Tennis',       flag:'🎾',  sport:'tennis',      live_count:3, match_count:8,  trend:'up' },
    { id:'bl',  name:'Bundesliga',       flag:'🇩🇪', sport:'football',    live_count:3, match_count:9,  trend:'stable' },
  ];
}

function _getPopularAccas() {
  return [
    { id:'ac-1', name:'Premier League 5-fold', legs:5, odds:18.50, bets:3240, selections:[
      { home:'Man City',   away:'Arsenal',  market:'1X2', pick:'1', odd:1.65 },
      { home:'Liverpool',  away:'Chelsea',  market:'1X2', pick:'1', odd:1.80 },
      { home:'Tottenham',  away:'Man Utd',  market:'1X2', pick:'1', odd:1.75 },
      { home:'Everton',    away:'Brighton', market:'BTTS',pick:'Y', odd:1.90 },
      { home:'Newcastle',  away:'Wolves',   market:'O2.5',pick:'Y', odd:1.75 },
    ]},
    { id:'ac-2', name:'UCL Big Night', legs:3, odds:8.40, bets:2880, selections:[
      { home:'Real Madrid',away:'PSG',      market:'1X2', pick:'1', odd:1.85 },
      { home:'Bayern',     away:'Arsenal',  market:'O2.5',pick:'Y', odd:1.80 },
      { home:'Man City',   away:'Inter',    market:'BTTS',pick:'Y', odd:1.90 },
    ]},
    { id:'ac-3', name:'Saturday Super 6', legs:6, odds:34.20, bets:1920, selections:[
      { home:'Barcelona',  away:'Sevilla',  market:'1X2', pick:'1', odd:1.60 },
      { home:'Juventus',   away:'Napoli',   market:'1X2', pick:'1', odd:2.10 },
      { home:'PSG',        away:'Lyon',     market:'1X2', pick:'1', odd:1.55 },
      { home:'Ajax',       away:'Utrecht',  market:'O2.5',pick:'Y', odd:1.70 },
      { home:'Celtic',     away:'Rangers',  market:'1X2', pick:'1', odd:2.20 },
      { home:'Dortmund',   away:'Leipzig',  market:'BTTS',pick:'Y', odd:1.80 },
    ]},
  ];
}

function _getHotOdds() {
  return [
    { home:'Brentford', away:'Wolves', league:'Premier League', flag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', market:'Match Winner', pick:'Brentford', odd:2.80, prev_odd:3.40, shift_pct:-18, direction:'down' },
    { home:'Napoli', away:'Lazio', league:'Serie A', flag:'🇮🇹', market:'Over 3.5', pick:'Yes', odd:2.10, prev_odd:1.65, shift_pct:27, direction:'up' },
    { home:'Atletico', away:'Villarreal', league:'La Liga', flag:'🇪🇸', market:'Draw', pick:'X', odd:3.10, prev_odd:2.40, shift_pct:29, direction:'up' },
    { home:'Leverkusen', away:'Frankfurt', league:'Bundesliga', flag:'🇩🇪', market:'BTTS', pick:'Yes', odd:1.75, prev_odd:2.30, shift_pct:-24, direction:'down' },
  ];
}

function _getMostWatched() {
  return [
    { id:'mw-1', home:'Manchester City', away:'Arsenal',   league:'Premier League', flag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', status:'LIVE', minute:67, watchers:28400, home_score:2, away_score:1 },
    { id:'mw-2', home:'Real Madrid',     away:'Barcelona', league:'La Liga',        flag:'🇪🇸', status:'LIVE', minute:34, watchers:24100, home_score:1, away_score:1 },
    { id:'mw-3', home:'LA Lakers',       away:'Celtics',   league:'NBA',            flag:'🏀', status:'LIVE', minute:null, watchers:18600, home_score:78, away_score:82 },
  ];
}

/* ════════════════════════════════════════════════════════════════════
 *  SEARCH
 * ════════════════════════════════════════════════════════════════════*/
router.get('/search', async (req, res) => {
  const q = (req.query.q || '').trim().toLowerCase();
  if (q.length < 2) return res.json({ success: true, data: { teams:[], leagues:[], players:[], matches:[] } });

  const results = _searchMock(q);
  res.json({ success: true, data: results });
});

const SEARCH_DB = {
  teams: [
    { id:'mci', name:'Manchester City',  sport:'football',  league:'Premier League',   flag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', color:'#6CABDD' },
    { id:'ars', name:'Arsenal',          sport:'football',  league:'Premier League',   flag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', color:'#EF0107' },
    { id:'lfc', name:'Liverpool',        sport:'football',  league:'Premier League',   flag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', color:'#C8102E' },
    { id:'che', name:'Chelsea',          sport:'football',  league:'Premier League',   flag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', color:'#034694' },
    { id:'mun', name:'Manchester United',sport:'football',  league:'Premier League',   flag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', color:'#DA291C' },
    { id:'tot', name:'Tottenham Hotspur',sport:'football',  league:'Premier League',   flag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', color:'#132257' },
    { id:'rma', name:'Real Madrid',      sport:'football',  league:'La Liga',          flag:'🇪🇸', color:'#FEBE10' },
    { id:'bar', name:'Barcelona',        sport:'football',  league:'La Liga',          flag:'🇪🇸', color:'#A50044' },
    { id:'bay', name:'Bayern Munich',    sport:'football',  league:'Bundesliga',       flag:'🇩🇪', color:'#DC052D' },
    { id:'juve',name:'Juventus',         sport:'football',  league:'Serie A',          flag:'🇮🇹', color:'#000000' },
    { id:'psg', name:'PSG',              sport:'football',  league:'Ligue 1',          flag:'🇫🇷', color:'#004170' },
    { id:'lak', name:'LA Lakers',        sport:'basketball',league:'NBA',              flag:'🏀', color:'#552583' },
    { id:'cel', name:'Boston Celtics',   sport:'basketball',league:'NBA',              flag:'🏀', color:'#007A33' },
    { id:'gsw', name:'Golden State Warriors',sport:'basketball',league:'NBA',          flag:'🏀', color:'#1D428A' },
  ],
  leagues: [
    { id:'pl',    name:'Premier League',       sport:'football',   flag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', country:'England' },
    { id:'ll',    name:'La Liga',              sport:'football',   flag:'🇪🇸', country:'Spain' },
    { id:'bl',    name:'Bundesliga',           sport:'football',   flag:'🇩🇪', country:'Germany' },
    { id:'sa',    name:'Serie A',              sport:'football',   flag:'🇮🇹', country:'Italy' },
    { id:'l1',    name:'Ligue 1',              sport:'football',   flag:'🇫🇷', country:'France' },
    { id:'ucl',   name:'Champions League',     sport:'football',   flag:'🏆', country:'Europe' },
    { id:'uel',   name:'Europa League',        sport:'football',   flag:'🌍', country:'Europe' },
    { id:'nba',   name:'NBA',                  sport:'basketball', flag:'🏀', country:'USA' },
    { id:'atp',   name:'ATP Tour',             sport:'tennis',     flag:'🎾', country:'International' },
    { id:'wta',   name:'WTA Tour',             sport:'tennis',     flag:'🎾', country:'International' },
    { id:'ipl',   name:'IPL',                  sport:'cricket',    flag:'🏏', country:'India' },
    { id:'f1',    name:'Formula 1',            sport:'f1',         flag:'🏎', country:'International' },
    { id:'ufc',   name:'UFC',                  sport:'ufc',        flag:'🥊', country:'USA' },
  ],
  players: [
    { id:'haa', name:'Erling Haaland',  team:'Manchester City', sport:'football',   flag:'🇳🇴' },
    { id:'sal', name:'Mohamed Salah',   team:'Liverpool',       sport:'football',   flag:'🇪🇬' },
    { id:'mba', name:'Kylian Mbappé',   team:'Real Madrid',     sport:'football',   flag:'🇫🇷' },
    { id:'bel', name:'Jude Bellingham', team:'Real Madrid',     sport:'football',   flag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
    { id:'vvi', name:'Vinícius Jr',     team:'Real Madrid',     sport:'football',   flag:'🇧🇷' },
    { id:'djk', name:'Novak Djokovic',  team:null,              sport:'tennis',     flag:'🇷🇸' },
    { id:'alc', name:'Carlos Alcaraz',  team:null,              sport:'tennis',     flag:'🇪🇸' },
    { id:'sin', name:'Jannik Sinner',   team:null,              sport:'tennis',     flag:'🇮🇹' },
    { id:'lbj', name:'LeBron James',    team:'LA Lakers',       sport:'basketball', flag:'🇺🇸' },
    { id:'tat', name:'Jayson Tatum',    team:'Boston Celtics',  sport:'basketball', flag:'🇺🇸' },
    { id:'ver', name:'Max Verstappen',  team:'Red Bull Racing', sport:'f1',         flag:'🇳🇱' },
    { id:'ham', name:'Lewis Hamilton',  team:'Ferrari',         sport:'f1',         flag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
    { id:'jon', name:'Jon Jones',       team:null,              sport:'ufc',        flag:'🇺🇸' },
    { id:'poi', name:'Dustin Poirier',  team:null,              sport:'ufc',        flag:'🇺🇸' },
  ],
};

function _searchMock(q) {
  const match = (s) => s.toLowerCase().includes(q);
  return {
    teams:   SEARCH_DB.teams.filter  (t => match(t.name) || match(t.league)).slice(0, 5),
    leagues: SEARCH_DB.leagues.filter(l => match(l.name) || match(l.country)).slice(0, 4),
    players: SEARCH_DB.players.filter(p => match(p.name) || match(p.team || '')).slice(0, 5),
    matches: _getMostBet().filter(m => match(m.home) || match(m.away) || match(m.league)).slice(0, 4),
  };
}

/* ════════════════════════════════════════════════════════════════════
 *  NEWS
 * ════════════════════════════════════════════════════════════════════*/
router.get('/news', async (req, res) => {
  const { sport, limit = 10, offset = 0 } = req.query;
  let sql    = 'SELECT * FROM sports_news';
  const params = [];
  if (sport && sport !== 'all') { sql += ' WHERE sport = ?'; params.push(sport); }
  sql += ' ORDER BY is_featured DESC, published_at DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), Number(offset));

  const { rows } = await query(sql, params);
  res.json({ success: true, data: rows });
});

/* ════════════════════════════════════════════════════════════════════
 *  BETTING STATS (for profile page)
 * ════════════════════════════════════════════════════════════════════*/
router.get('/stats', requireUser, async (req, res) => {
  const uid = req.user.id;
  const { rows: bets } = await query(
    `SELECT status, bet_type, stake, potential_win FROM bets WHERE user_id = ? ORDER BY created_at DESC LIMIT 200`,
    [uid]
  );
  const total    = bets.length;
  const won      = bets.filter(b => b.status === 'Won').length;
  const lost     = bets.filter(b => b.status === 'Lost').length;
  const pending  = bets.filter(b => b.status === 'Pending').length;
  const winPct   = total > 0 ? ((won / (won + lost)) * 100).toFixed(1) : 0;
  const totalStake    = bets.reduce((s, b) => s + Number(b.stake), 0);
  const totalWinnings = bets.filter(b => b.status === 'Won').reduce((s, b) => s + Number(b.potential_win), 0);
  const roi           = totalStake > 0 ? (((totalWinnings - totalStake) / totalStake) * 100).toFixed(1) : 0;

  /* Most bet markets from bet_selections */
  const { rows: markets } = await query(
    `SELECT market, COUNT(*) AS cnt FROM bet_selections bs
     JOIN bets b ON b.id = bs.bet_id WHERE b.user_id = ?
     GROUP BY market ORDER BY cnt DESC LIMIT 5`,
    [uid]
  );

  /* Monthly summary — last 6 months */
  const { rows: monthly } = await query(
    `SELECT DATE_FORMAT(created_at,'%Y-%m') AS month,
            COUNT(*) AS bets, SUM(stake) AS stake,
            SUM(CASE WHEN status='Won' THEN potential_win ELSE 0 END) AS winnings
     FROM bets WHERE user_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
     GROUP BY month ORDER BY month ASC`,
    [uid]
  );

  res.json({ success: true, data: {
    total, won, lost, pending, win_pct: Number(winPct),
    total_stake: totalStake, total_winnings: totalWinnings,
    roi: Number(roi), top_markets: markets, monthly,
  }});
});

export default router;
