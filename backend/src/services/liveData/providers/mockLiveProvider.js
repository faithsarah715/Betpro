/**
 * Mock Live Data Provider — multi-sport simulation
 * Sports: Football, Basketball, Tennis, eSports
 * Markets: Match Winner, Double Chance, Over/Under, BTTS, Next Goal/Score, Correct Score
 */

const rnd    = ()           => Math.random();
const pick   = arr          => arr[Math.floor(rnd() * arr.length)];
const clamp  = (v, lo, hi)  => Math.min(hi, Math.max(lo, v));
const round2 = v            => Math.round(v * 100) / 100;

function jitter(odd, pct = 0.07) {
  return round2(clamp(odd * (1 + (rnd() - 0.5) * 2 * pct), 1.01, 99.0));
}

/* ══════════════════════════════════════════════════════════
 *  FOOTBALL MARKETS
 * ══════════════════════════════════════════════════════════ */
function fmw(home, away, h, a, min) {
  const diff = h - a;
  const tl = Math.max(1, 90 - min) / 90;
  return {
    id: 'mw', name: 'Match Winner', suspended: false, _susp: 0,
    selections: [
      { key: 'home', label: home, odd: round2(clamp(2.20 * Math.pow(0.72, diff) * (1 + tl * 0.3), 1.05, 20)) },
      { key: 'draw', label: 'Draw', odd: round2(clamp(3.0 + diff * 0.4, 2.5, 8)) },
      { key: 'away', label: away, odd: round2(clamp(3.40 * Math.pow(0.72, -diff) * (1 + tl * 0.3), 1.05, 20)) },
    ],
  };
}

function fdc(h, a) {
  const diff = h - a;
  return {
    id: 'dc', name: 'Double Chance', suspended: false, _susp: 0,
    selections: [
      { key: 'dc_1x', label: '1X', odd: round2(clamp(1.15 - diff * 0.06 + rnd() * 0.1, 1.02, 2.5)) },
      { key: 'dc_12', label: '12', odd: round2(clamp(1.20 + rnd() * 0.15, 1.02, 2.0)) },
      { key: 'dc_x2', label: 'X2', odd: round2(clamp(1.80 + diff * 0.06 + rnd() * 0.2, 1.05, 4.0)) },
    ],
  };
}

function fou(h, a) {
  const tot = h + a;
  return {
    id: 'ou', name: 'Over / Under 2.5', suspended: false, _susp: 0,
    selections: [
      { key: 'over25',  label: 'Over 2.5',  odd: round2(clamp(1.35 + (tot >= 2 ? -0.10 : 0.15) + rnd() * 0.3, 1.05, 6)) },
      { key: 'under25', label: 'Under 2.5', odd: round2(clamp(3.00 - (tot >= 2 ? 0.30 : -0.10) + rnd() * 0.5, 1.05, 8)) },
    ],
  };
}

function fbtts(h, a) {
  const both = h > 0 && a > 0;
  return {
    id: 'btts', name: 'Both Teams To Score', suspended: false, _susp: 0,
    selections: [
      { key: 'btts_yes', label: 'Yes', odd: round2(clamp((both ? 1.20 : 1.65) + rnd() * 0.4, 1.05, 4)) },
      { key: 'btts_no',  label: 'No',  odd: round2(clamp((both ? 4.00 : 2.20) + rnd() * 0.5, 1.10, 9)) },
    ],
  };
}

function fng(home, away) {
  return {
    id: 'ng', name: 'Next Goal', suspended: false, _susp: 0,
    selections: [
      { key: 'home_next', label: home,      odd: round2(1.5 + rnd() * 1.2) },
      { key: 'no_goal',   label: 'No Goal', odd: round2(3.0 + rnd() * 1.5) },
      { key: 'away_next', label: away,      odd: round2(2.2 + rnd() * 2.0) },
    ],
  };
}

function fcs() {
  const base = [
    { key: 'cs_1_0', label: '1–0', odd: 5.50 },
    { key: 'cs_2_0', label: '2–0', odd: 7.00 },
    { key: 'cs_2_1', label: '2–1', odd: 8.00 },
    { key: 'cs_3_0', label: '3–0', odd: 12.0 },
    { key: 'cs_3_1', label: '3–1', odd: 13.0 },
    { key: 'cs_0_0', label: '0–0', odd: 9.00 },
    { key: 'cs_1_1', label: '1–1', odd: 6.50 },
    { key: 'cs_2_2', label: '2–2', odd: 13.0 },
    { key: 'cs_0_1', label: '0–1', odd: 6.00 },
    { key: 'cs_0_2', label: '0–2', odd: 9.50 },
    { key: 'cs_1_2', label: '1–2', odd: 9.00 },
    { key: 'cs_other', label: 'Other', odd: 15.0 },
  ];
  return {
    id: 'cs', name: 'Correct Score', suspended: false, _susp: 0,
    selections: base.map(s => ({ ...s, odd: round2(s.odd * (0.9 + rnd() * 0.2)) })),
  };
}

function footballMarkets(home, away, h, a, min) {
  return [fmw(home, away, h, a, min), fdc(h, a), fou(h, a), fbtts(h, a), fng(home, away), fcs()];
}

/* ══════════════════════════════════════════════════════════
 *  BASKETBALL MARKETS
 * ══════════════════════════════════════════════════════════ */
function bMW(home, away, h, a) {
  const diff = h - a;
  return {
    id: 'mw', name: 'Match Winner', suspended: false, _susp: 0,
    selections: [
      { key: 'home', label: home, odd: round2(clamp(1.80 - diff * 0.01 + rnd() * 0.3, 1.05, 10)) },
      { key: 'away', label: away, odd: round2(clamp(2.10 + diff * 0.01 + rnd() * 0.3, 1.05, 10)) },
    ],
  };
}

function bOU(h, a) {
  const line = 215.5;
  return {
    id: 'ou', name: `Over / Under ${line}`, suspended: false, _susp: 0,
    selections: [
      { key: 'over',  label: `Over ${line}`,  odd: round2(clamp(1.85 + rnd() * 0.2, 1.05, 4)) },
      { key: 'under', label: `Under ${line}`, odd: round2(clamp(1.95 + rnd() * 0.2, 1.05, 4)) },
    ],
  };
}

function bDC(home, away) {
  return {
    id: 'dc', name: 'Handicap', suspended: false, _susp: 0,
    selections: [
      { key: 'home_h', label: `${home} -3.5`, odd: round2(1.60 + rnd() * 0.4) },
      { key: 'away_h', label: `${away} +3.5`, odd: round2(2.20 + rnd() * 0.5) },
    ],
  };
}

function bCS(h, a) {
  const margin = Math.abs(h - a);
  return {
    id: 'cs', name: 'Winning Margin', suspended: false, _susp: 0,
    selections: [
      { key: 'cs_1_9',  label: '1–9 pts',  odd: round2(clamp(5.0 - margin * 0.1, 1.5, 15)) },
      { key: 'cs_10_19', label: '10–19 pts', odd: round2(clamp(2.5 + rnd() * 0.5, 1.3, 6)) },
      { key: 'cs_20_29', label: '20–29 pts', odd: round2(clamp(3.0 + rnd() * 0.5, 1.5, 7)) },
      { key: 'cs_30p',  label: '30+ pts',   odd: round2(clamp(5.0 + rnd() * 2.0, 2.0, 12)) },
    ],
  };
}

function bNG(home, away) {
  return {
    id: 'ng', name: 'Next Score', suspended: false, _susp: 0,
    selections: [
      { key: 'home_3', label: `${home} 3-ptr`, odd: round2(2.0 + rnd() * 0.8) },
      { key: 'home_2', label: `${home} 2-ptr`, odd: round2(1.6 + rnd() * 0.5) },
      { key: 'away_3', label: `${away} 3-ptr`, odd: round2(2.2 + rnd() * 0.8) },
      { key: 'away_2', label: `${away} 2-ptr`, odd: round2(1.7 + rnd() * 0.5) },
    ],
  };
}

function bBTTS(h, a) {
  return {
    id: 'btts', name: 'Both Score 80+', suspended: false, _susp: 0,
    selections: [
      { key: 'yes', label: 'Yes', odd: round2(clamp((h > 75 && a > 75 ? 1.30 : 1.80) + rnd() * 0.4, 1.05, 5)) },
      { key: 'no',  label: 'No',  odd: round2(clamp((h > 75 && a > 75 ? 3.50 : 2.00) + rnd() * 0.5, 1.10, 8)) },
    ],
  };
}

function basketballMarkets(home, away, h, a) {
  return [bMW(home, away, h, a), bOU(h, a), bDC(home, away), bNG(home, away), bBTTS(h, a), bCS(h, a)];
}

/* ══════════════════════════════════════════════════════════
 *  TENNIS MARKETS
 * ══════════════════════════════════════════════════════════ */
function tMW(home, away, sH, sA) {
  const diff = sH - sA;
  return {
    id: 'mw', name: 'Match Winner', suspended: false, _susp: 0,
    selections: [
      { key: 'home', label: home, odd: round2(clamp(1.75 - diff * 0.15 + rnd() * 0.3, 1.05, 10)) },
      { key: 'away', label: away, odd: round2(clamp(2.10 + diff * 0.15 + rnd() * 0.3, 1.05, 10)) },
    ],
  };
}

function tOU(gH, gA) {
  return {
    id: 'ou', name: 'Over / Under Games', suspended: false, _susp: 0,
    selections: [
      { key: 'over',  label: 'Over 22.5',  odd: round2(clamp(1.85 + rnd() * 0.3, 1.05, 5)) },
      { key: 'under', label: 'Under 22.5', odd: round2(clamp(1.95 + rnd() * 0.3, 1.05, 5)) },
    ],
  };
}

function tSW(home, away, sH, sA) {
  const diff = sH - sA;
  return {
    id: 'dc', name: 'Next Set Winner', suspended: false, _susp: 0,
    selections: [
      { key: 'home', label: home, odd: round2(clamp(1.70 - diff * 0.1 + rnd() * 0.3, 1.05, 8)) },
      { key: 'away', label: away, odd: round2(clamp(2.20 + diff * 0.1 + rnd() * 0.3, 1.05, 8)) },
    ],
  };
}

function tCS(home, away) {
  return {
    id: 'cs', name: 'Correct Score (Sets)', suspended: false, _susp: 0,
    selections: [
      { key: 'cs_2_0', label: '2–0', odd: round2(2.80 + rnd() * 0.6) },
      { key: 'cs_2_1', label: '2–1', odd: round2(3.20 + rnd() * 0.8) },
      { key: 'cs_0_2', label: '0–2', odd: round2(3.00 + rnd() * 0.7) },
      { key: 'cs_1_2', label: '1–2', odd: round2(3.50 + rnd() * 0.9) },
    ],
  };
}

function tNG(home, away) {
  return {
    id: 'ng', name: 'Next Game Winner', suspended: false, _susp: 0,
    selections: [
      { key: 'home', label: home, odd: round2(1.60 + rnd() * 0.5) },
      { key: 'away', label: away, odd: round2(2.20 + rnd() * 0.5) },
    ],
  };
}

function tBTTS(home, away) {
  return {
    id: 'btts', name: 'Both Win a Set', suspended: false, _susp: 0,
    selections: [
      { key: 'yes', label: 'Yes', odd: round2(1.50 + rnd() * 0.4) },
      { key: 'no',  label: 'No',  odd: round2(2.50 + rnd() * 0.5) },
    ],
  };
}

function tennisMarkets(home, away, sH, sA, gH, gA) {
  return [tMW(home, away, sH, sA), tSW(home, away, sH, sA), tOU(gH, gA), tNG(home, away), tBTTS(home, away), tCS(home, away)];
}

/* ══════════════════════════════════════════════════════════
 *  ESPORTS MARKETS
 * ══════════════════════════════════════════════════════════ */
function eMW(home, away, mH, mA) {
  const diff = mH - mA;
  return {
    id: 'mw', name: 'Match Winner', suspended: false, _susp: 0,
    selections: [
      { key: 'home', label: home, odd: round2(clamp(1.80 - diff * 0.15 + rnd() * 0.3, 1.05, 10)) },
      { key: 'away', label: away, odd: round2(clamp(2.00 + diff * 0.15 + rnd() * 0.3, 1.05, 10)) },
    ],
  };
}

function eMapWinner(home, away, mH, mA) {
  const diff = mH - mA;
  return {
    id: 'dc', name: 'Next Map Winner', suspended: false, _susp: 0,
    selections: [
      { key: 'home', label: home, odd: round2(clamp(1.75 - diff * 0.1 + rnd() * 0.3, 1.05, 8)) },
      { key: 'away', label: away, odd: round2(clamp(2.10 + diff * 0.1 + rnd() * 0.3, 1.05, 8)) },
    ],
  };
}

function eCS(home, away) {
  return {
    id: 'cs', name: 'Correct Score (Maps)', suspended: false, _susp: 0,
    selections: [
      { key: 'cs_2_0', label: '2–0', odd: round2(2.50 + rnd() * 0.5) },
      { key: 'cs_2_1', label: '2–1', odd: round2(3.00 + rnd() * 0.7) },
      { key: 'cs_0_2', label: '0–2', odd: round2(2.70 + rnd() * 0.5) },
      { key: 'cs_1_2', label: '1–2', odd: round2(3.20 + rnd() * 0.7) },
    ],
  };
}

function eOU(mH, mA) {
  return {
    id: 'ou', name: 'Total Maps', suspended: false, _susp: 0,
    selections: [
      { key: 'over',  label: 'Over 2.5',  odd: round2(2.10 + rnd() * 0.5) },
      { key: 'under', label: 'Under 2.5', odd: round2(1.75 + rnd() * 0.3) },
    ],
  };
}

function eNG(home, away) {
  return {
    id: 'ng', name: 'First Kill', suspended: false, _susp: 0,
    selections: [
      { key: 'home', label: home, odd: round2(1.70 + rnd() * 0.5) },
      { key: 'away', label: away, odd: round2(2.10 + rnd() * 0.5) },
    ],
  };
}

function eBTTS(home, away) {
  return {
    id: 'btts', name: 'Both Score 15+ Kills', suspended: false, _susp: 0,
    selections: [
      { key: 'yes', label: 'Yes', odd: round2(1.65 + rnd() * 0.4) },
      { key: 'no',  label: 'No',  odd: round2(2.20 + rnd() * 0.5) },
    ],
  };
}

function esportsMarkets(home, away, mH, mA) {
  return [eMW(home, away, mH, mA), eMapWinner(home, away, mH, mA), eOU(mH, mA), eNG(home, away), eBTTS(home, away), eCS(home, away)];
}

/* ══════════════════════════════════════════════════════════
 *  MATCH FACTORIES
 * ══════════════════════════════════════════════════════════ */
function makeFootball(id, league, home, away, h, a, min, period) {
  const p = period || (min <= 45 ? '1H' : '2H');
  return {
    id, sport: 'Football', league, home, away,
    score: { home: h, away: a }, minute: min, period: p,
    status: 'live', _goalCooldown: 0,
    markets: footballMarkets(home, away, h, a, min),
    stats: {
      possession: [Math.round(45 + (rnd() - 0.5) * 30), 0],
      shots: [Math.floor(rnd() * 10), Math.floor(rnd() * 8)],
      corners: [Math.floor(rnd() * 6), Math.floor(rnd() * 5)],
      yellows: [Math.floor(rnd() * 3), Math.floor(rnd() * 3)],
    },
  };
}

function makeBasketball(id, league, home, away, h, a, quarter, timeLeft) {
  return {
    id, sport: 'Basketball', league, home, away,
    score: { home: h, away: a }, minute: (4 - quarter) * 12 + timeLeft, period: `Q${quarter}`,
    status: 'live', _quarter: quarter, _timeLeft: timeLeft, _cooldown: 0,
    markets: basketballMarkets(home, away, h, a),
    stats: { possession: [50, 50], shots: [0, 0], corners: [0, 0], yellows: [0, 0] },
  };
}

function makeTennis(id, league, home, away, sH, sA, gH, gA, currentSet) {
  return {
    id, sport: 'Tennis', league, home, away,
    score: { home: sH, away: sA },
    minute: currentSet, period: `Set ${currentSet}`,
    status: 'live', _sets: [sH, sA], _games: [gH, gA], _points: [0, 0],
    markets: tennisMarkets(home, away, sH, sA, gH, gA),
    stats: { possession: [gH, gA], shots: [0, 0], corners: [0, 0], yellows: [0, 0] },
  };
}

function makeEsports(id, league, home, away, mH, mA, round) {
  return {
    id, sport: 'eSports', league, home, away,
    score: { home: mH, away: mA }, minute: round, period: `Map ${mH + mA + 1}`,
    status: 'live', _cooldown: 0,
    markets: esportsMarkets(home, away, mH, mA),
    stats: { possession: [50, 50], shots: [0, 0], corners: [0, 0], yellows: [0, 0] },
  };
}

/* ── Initial state ───────────────────────────────────────────────── */
let _state = [
  /* Football */
  makeFootball('f001', '🏴󠁧󠁢󠁥󠁮󠁧󠁿 Premier League',    'Manchester City', 'Arsenal',      2, 1, 67),
  makeFootball('f002', '🇪🇸 La Liga',              'Real Madrid',    'Barcelona',    1, 0, 38),
  makeFootball('f003', '🇩🇪 Bundesliga',            'Bayern Munich',  'Dortmund',     1, 1, 55),
  makeFootball('f004', '🇮🇹 Serie A',               'Juventus',       'Inter Milan',  0, 0, 43),
  makeFootball('f005', '🏴󠁧󠁢󠁥󠁮󠁧󠁿 Premier League',    'Liverpool',      'Chelsea',      3, 1, 82),
  makeFootball('f006', '🌍 UEFA Champions League', 'PSG',            'Napoli',       2, 0, 61),
  /* Basketball */
  makeBasketball('b001', '🏀 NBA',            'LA Lakers',      'Golden State',   87, 79, 3, 8),
  makeBasketball('b002', '🏀 NBA',            'Chicago Bulls',  'Miami Heat',     62, 68, 2, 5),
  makeBasketball('b003', '🏀 EuroLeague',     'Real Madrid BC', 'CSKA Moscow',    55, 51, 2, 11),
  /* Tennis */
  makeTennis('t001', '🎾 Wimbledon',       'Djokovic N.', 'Alcaraz C.', 1, 0, 3, 4, 2),
  makeTennis('t002', '🎾 Roland Garros',   'Nadal R.',    'Sinner J.',  0, 1, 5, 6, 2),
  /* eSports */
  makeEsports('e001', '🎮 CS2 – ESL Pro',  'Natus Vincere', 'FaZe Clan', 1, 1, 28),
  makeEsports('e002', '🎮 LoL – Worlds',   'T1',            'Gen.G',     0, 0, 12),
  makeEsports('e003', '🎮 Valorant – VCT', 'Loud',          'Fnatic',    1, 0, 20),
];

/* ── Tick functions ──────────────────────────────────────────────── */
function tickFootball(m) {
  if (m.status === 'finished') return;
  m.minute += rnd() < 0.35 ? 2 : 1;

  if (m.period === '1H' && m.minute >= 46) {
    m.period = 'HT'; m.minute = 45; m.status = 'halftime';
    m.markets.forEach(mk => { mk.suspended = true; }); return;
  }
  if (m.period === 'HT') {
    m.period = '2H'; m.minute = 46; m.status = 'live';
    m.markets.forEach(mk => { mk.suspended = false; });
  }
  if (m.period === '2H' && m.minute >= 93) { m.status = 'finished'; return; }

  if (m._goalCooldown > 0) {
    m._goalCooldown--;
    m.markets.forEach(mk => { mk.suspended = true; }); return;
  }
  m.markets.forEach(mk => { if (!mk._susp) mk.suspended = false; });

  let scored = false;
  if (rnd() < 0.035) { m.score.home++; scored = true; }
  if (rnd() < 0.025) { m.score.away++; scored = true; }
  if (scored) {
    m._goalCooldown = 2;
    m.markets = m.markets.map(mk => {
      if (mk.id === 'mw')   return fmw(m.home, m.away, m.score.home, m.score.away, m.minute);
      if (mk.id === 'ou')   return fou(m.score.home, m.score.away);
      if (mk.id === 'btts') return fbtts(m.score.home, m.score.away);
      return mk;
    });
    return;
  }

  m.markets.forEach(mk => {
    if (mk._susp > 0) { mk._susp--; mk.suspended = mk._susp > 0; }
    else if (rnd() < 0.03) { mk._susp = 1 + Math.floor(rnd() * 3); mk.suspended = true; }
  });
  m.markets.forEach(mk => {
    if (mk.suspended) return;
    mk.selections.forEach(s => { if (rnd() < 0.35) s.odd = jitter(s.odd, 0.07); });
  });

  if (rnd() < 0.2)  m.stats.shots[0]++;
  if (rnd() < 0.15) m.stats.shots[1]++;
  if (rnd() < 0.08) m.stats.corners[0]++;
  if (rnd() < 0.06) m.stats.corners[1]++;
  m.stats.possession[0] = clamp(m.stats.possession[0] + Math.floor((rnd() - 0.5) * 4), 30, 70);
  m.stats.possession[1] = 100 - m.stats.possession[0];
}

function tickBasketball(m) {
  if (m.status === 'finished') return;
  if (m._cooldown > 0) { m._cooldown--; return; }

  if (rnd() < 0.4) m.score.home += pick([2, 2, 2, 3]);
  if (rnd() < 0.35) m.score.away += pick([2, 2, 2, 3]);

  m._timeLeft--;
  if (m._timeLeft <= 0) {
    if (m._quarter >= 4) { m.status = 'finished'; return; }
    m._quarter++;
    m._timeLeft = 12;
    m.period = `Q${m._quarter}`;
  }
  m.minute = (4 - m._quarter) * 12 + m._timeLeft;

  if (rnd() < 0.4) {
    m.markets = m.markets.map(mk => {
      if (mk.id === 'mw') return bMW(m.home, m.away, m.score.home, m.score.away);
      if (mk.id === 'ou') return bOU(m.score.home, m.score.away);
      return mk;
    });
  }
  m.markets.forEach(mk => {
    if (!mk.suspended) mk.selections.forEach(s => { if (rnd() < 0.3) s.odd = jitter(s.odd, 0.06); });
  });
}

function tickTennis(m) {
  if (m.status === 'finished') return;
  if (rnd() < 0.15) {
    const winner = rnd() < 0.52 ? 0 : 1;
    m._games[winner]++;
    if (m._games[winner] >= 6 && (m._games[winner] - m._games[1 - winner]) >= 2) {
      m._sets[winner]++;
      m._games = [0, 0];
      m.score = { home: m._sets[0], away: m._sets[1] };
      if (m._sets[winner] >= 2) { m.status = 'finished'; return; }
      m.period = `Set ${m._sets[0] + m._sets[1] + 1}`;
      m.minute = m._sets[0] + m._sets[1] + 1;
    }
  }
  m.stats.possession = [m._games[0], m._games[1]];
  m.markets = m.markets.map(mk => {
    if (mk.id === 'mw') return tMW(m.home, m.away, m._sets[0], m._sets[1]);
    if (mk.id === 'dc') return tSW(m.home, m.away, m._sets[0], m._sets[1]);
    return mk;
  });
  m.markets.forEach(mk => {
    if (!mk.suspended) mk.selections.forEach(s => { if (rnd() < 0.3) s.odd = jitter(s.odd, 0.08); });
  });
}

function tickEsports(m) {
  if (m.status === 'finished') return;
  m.minute++;
  if (m._cooldown > 0) { m._cooldown--; return; }

  if (rnd() < 0.04) {
    const winner = rnd() < 0.5 ? 'home' : 'away';
    m.score[winner]++;
    m._cooldown = 3;
    if (m.score.home >= 2 || m.score.away >= 2) { m.status = 'finished'; return; }
    m.period = `Map ${m.score.home + m.score.away + 1}`;
    m.markets = m.markets.map(mk => {
      if (mk.id === 'mw') return eMW(m.home, m.away, m.score.home, m.score.away);
      return mk;
    });
  }
  m.markets.forEach(mk => {
    if (!mk.suspended) mk.selections.forEach(s => { if (rnd() < 0.3) s.odd = jitter(s.odd, 0.06); });
  });
}

/* ── Public API ──────────────────────────────────────────────────── */
export async function getLiveMatches() {
  _state.forEach(m => {
    if      (m.sport === 'Football')   tickFootball(m);
    else if (m.sport === 'Basketball') tickBasketball(m);
    else if (m.sport === 'Tennis')     tickTennis(m);
    else if (m.sport === 'eSports')    tickEsports(m);
  });

  _state = _state.filter(m => m.status !== 'finished');

  return _state.map(m => ({
    id:        m.id,
    sport:     m.sport,
    league:    m.league,
    home:      m.home,
    away:      m.away,
    home_logo: m.home_logo || null,
    away_logo: m.away_logo || null,
    score:     { ...m.score },
    minute:    m.minute,
    period:    m.period,
    status:    m.status,
    markets:   m.markets.map(mk => ({
      id:         mk.id,
      name:       mk.name,
      suspended:  mk.suspended,
      selections: mk.selections.map(s => ({ ...s })),
    })),
    stats: {
      possession: [...(m.stats?.possession || [50, 50])],
      shots:      [...(m.stats?.shots      || [0, 0])],
      corners:    [...(m.stats?.corners    || [0, 0])],
      yellows:    [...(m.stats?.yellows    || [0, 0])],
    },
    source: 'mock',
  }));
}
