/**
 * BETPRO Bet Builder  v1.0
 *
 * Architecture
 * ─────────────
 *  BetBuilder (singleton, window.BetBuilder)
 *    .init(matchId?)   → load match + markets
 *    .toggle(mktId, selId, odd, label, icon) → add/remove selection
 *    .getSelections()  → current selections
 *    .calcOdds()       → combined odds
 *    .reset()          → clear all
 */

'use strict';
(function () {

/* ══ MOCK DATA ══════════════════════════════════════════════════════════ */

const MOCK_MATCHES = [
  {
    id: 'mci-ars', status: 'LIVE', minute: 67, score: '2-1',
    league: 'Premier League', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    kickoff: '15:00', date: 'Sat 28 Jun 2026',
    home: { name: 'Manchester City', short: 'MCI', color: '#6CABDD' },
    away: { name: 'Arsenal',         short: 'ARS', color: '#EF0107' },
  },
  {
    id: 'tot-che', status: 'UPCOMING', minute: null, score: null,
    league: 'Premier League', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    kickoff: '17:30', date: 'Sat 28 Jun 2026',
    home: { name: 'Tottenham', short: 'TOT', color: '#132257' },
    away: { name: 'Chelsea',   short: 'CHE', color: '#034694' },
  },
  {
    id: 'lfc-mun', status: 'UPCOMING', minute: null, score: null,
    league: 'Premier League', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    kickoff: '20:00', date: 'Sat 28 Jun 2026',
    home: { name: 'Liverpool',   short: 'LFC', color: '#C8102E' },
    away: { name: 'Man United',  short: 'MUN', color: '#DA291C' },
  },
  {
    id: 'rma-bar', status: 'LIVE', minute: 33, score: '1-0',
    league: 'La Liga', flag: '🇪🇸',
    kickoff: '20:45', date: 'Sat 28 Jun 2026',
    home: { name: 'Real Madrid', short: 'RMA', color: '#FEBE10' },
    away: { name: 'Barcelona',   short: 'BAR', color: '#A50044' },
  },
  {
    id: 'bvb-bay', status: 'UPCOMING', minute: null, score: null,
    league: 'Bundesliga', flag: '🇩🇪',
    kickoff: '18:30', date: 'Sat 28 Jun 2026',
    home: { name: 'Dortmund', short: 'BVB', color: '#FDE100' },
    away: { name: 'Bayern',   short: 'BAY', color: '#DC052D' },
  },
];

function buildMarkets(match) {
  const H = match.home.name, A = match.away.name;
  return [
    /* RESULT */
    { id:'match-winner', name:'Match Winner', icon:'🏆', cat:'result', cols:'c3',
      odds:[{ id:'home', label:H, sub:'1', odd:1.72 },{ id:'draw', label:'Draw', sub:'X', odd:3.85 },{ id:'away', label:A, sub:'2', odd:4.40 }] },
    { id:'double-chance', name:'Double Chance', icon:'🎯', cat:'result', cols:'c3',
      odds:[{ id:'1x', label:'1X', sub:'', odd:1.20 },{ id:'12', label:'12', sub:'', odd:1.17 },{ id:'x2', label:'X2', sub:'', odd:2.05 }] },
    { id:'dnb', name:'Draw No Bet', icon:'🔒', cat:'result', cols:'c2',
      odds:[{ id:'home', label:H, sub:'Home', odd:1.42 },{ id:'away', label:A, sub:'Away', odd:2.75 }] },
    /* GOALS */
    { id:'btts', name:'Both Teams To Score', icon:'⚽', cat:'goals', cols:'c2',
      odds:[{ id:'yes', label:'Yes', sub:'', odd:1.65 },{ id:'no', label:'No', sub:'', odd:2.10 }] },
    { id:'ou-15', name:'Over/Under 1.5 Goals', icon:'📊', cat:'goals', cols:'c2',
      odds:[{ id:'over', label:'Over 1.5', sub:'', odd:1.20 },{ id:'under', label:'Under 1.5', sub:'', odd:4.50 }] },
    { id:'ou-25', name:'Over/Under 2.5 Goals', icon:'📊', cat:'goals', cols:'c2',
      odds:[{ id:'over', label:'Over 2.5', sub:'', odd:1.50 },{ id:'under', label:'Under 2.5', sub:'', odd:2.55 }] },
    { id:'ou-35', name:'Over/Under 3.5 Goals', icon:'📊', cat:'goals', cols:'c2',
      odds:[{ id:'over', label:'Over 3.5', sub:'', odd:2.10 },{ id:'under', label:'Under 3.5', sub:'', odd:1.70 }] },
    { id:'odd-even', name:'Odd/Even Goals', icon:'🔢', cat:'goals', cols:'c2',
      odds:[{ id:'odd', label:'Odd', sub:'', odd:1.90 },{ id:'even', label:'Even', sub:'', odd:1.85 }] },
    /* HT/FT */
    { id:'ht-result', name:'Half Time Result', icon:'⏱', cat:'htft', cols:'c3',
      odds:[{ id:'home', label:H, sub:'HT 1', odd:2.00 },{ id:'draw', label:'Draw', sub:'HT X', odd:2.80 },{ id:'away', label:A, sub:'HT 2', odd:4.80 }] },
    { id:'ht-ft', name:'Half Time / Full Time', icon:'🔄', cat:'htft', cols:'c3',
      odds:[
        { id:'h-h', label:'H/H', sub:`${H[0]}/${H[0]}`, odd:2.60 },{ id:'h-d', label:'H/D', sub:'', odd:9.00 },{ id:'h-a', label:'H/A', sub:'', odd:18.00 },
        { id:'d-h', label:'D/H', sub:'', odd:3.80 },{ id:'d-d', label:'D/D', sub:'', odd:5.00 },{ id:'d-a', label:'D/A', sub:'', odd:9.00 },
        { id:'a-h', label:'A/H', sub:'', odd:22.00 },{ id:'a-d', label:'A/D', sub:'', odd:19.00 },{ id:'a-a', label:'A/A', sub:`${A[0]}/${A[0]}`, odd:10.00 },
      ] },
    /* HANDICAP */
    { id:'asian-handicap', name:'Asian Handicap', icon:'🎭', cat:'handicap', cols:'c2',
      odds:[
        { id:'home-05', label:`${H} -0.5`, sub:'', odd:2.15 },{ id:'away-05', label:`${A} +0.5`, sub:'', odd:1.75 },
        { id:'home-10', label:`${H} -1.0`, sub:'', odd:3.20 },{ id:'away-10', label:`${A} +1.0`, sub:'', odd:1.42 },
        { id:'home-15', label:`${H} -1.5`, sub:'', odd:4.80 },{ id:'away-15', label:`${A} +1.5`, sub:'', odd:1.22 },
      ] },
    /* CORRECT SCORE */
    { id:'correct-score', name:'Correct Score', icon:'🎯', cat:'result', cols:'ca',
      open: false,
      odds:[
        { id:'cs-1-0', label:'1–0', sub:'', odd:7.50 },{ id:'cs-2-0', label:'2–0', sub:'', odd:8.50 },
        { id:'cs-2-1', label:'2–1', sub:'', odd:6.00 },{ id:'cs-3-0', label:'3–0', sub:'', odd:12.00 },
        { id:'cs-3-1', label:'3–1', sub:'', odd:10.00 },{ id:'cs-3-2', label:'3–2', sub:'', odd:15.00 },
        { id:'cs-0-1', label:'0–1', sub:'', odd:9.00 },{ id:'cs-0-2', label:'0–2', sub:'', odd:15.00 },
        { id:'cs-1-2', label:'1–2', sub:'', odd:9.50 },{ id:'cs-0-3', label:'0–3', sub:'', odd:20.00 },
        { id:'cs-1-3', label:'1–3', sub:'', odd:18.00 },{ id:'cs-2-3', label:'2–3', sub:'', odd:22.00 },
        { id:'cs-0-0', label:'0–0', sub:'', odd:22.00 },{ id:'cs-1-1', label:'1–1', sub:'', odd:6.50 },
        { id:'cs-2-2', label:'2–2', sub:'', odd:11.00 },{ id:'cs-aos', label:'AOS', sub:'Any Other', odd:18.00 },
      ] },
    /* CORNERS */
    { id:'ou-corners', name:'Total Corners', icon:'🚩', cat:'corners', cols:'c2',
      odds:[
        { id:'over-85',  label:'Over 8.5',   sub:'', odd:1.85 },{ id:'under-85',  label:'Under 8.5',   sub:'', odd:1.95 },
        { id:'over-95',  label:'Over 9.5',   sub:'', odd:2.10 },{ id:'under-95',  label:'Under 9.5',   sub:'', odd:1.70 },
        { id:'over-105', label:'Over 10.5',  sub:'', odd:2.55 },{ id:'under-105', label:'Under 10.5',  sub:'', odd:1.50 },
        { id:'over-115', label:'Over 11.5',  sub:'', odd:3.20 },{ id:'under-115', label:'Under 11.5',  sub:'', odd:1.32 },
      ] },
    /* CARDS */
    { id:'ou-cards', name:'Total Cards', icon:'🃏', cat:'cards', cols:'c2',
      odds:[
        { id:'over-25',  label:'Over 2.5',  sub:'', odd:1.65 },{ id:'under-25',  label:'Under 2.5',  sub:'', odd:2.20 },
        { id:'over-35',  label:'Over 3.5',  sub:'', odd:2.30 },{ id:'under-35',  label:'Under 3.5',  sub:'', odd:1.58 },
        { id:'over-45',  label:'Over 4.5',  sub:'', odd:3.20 },{ id:'under-45',  label:'Under 4.5',  sub:'', odd:1.35 },
      ] },
    /* PLAYERS */
    { id:'fgs', name:'First Goal Scorer', icon:'⚡', cat:'players', cols:'ca', playerStyle:true,
      odds:[
        { id:'haaland',    label:'E. Haaland',    sub:'', odd:2.80 },{ id:'foden',      label:'P. Foden',      sub:'', odd:4.50 },
        { id:'de-bruyne',  label:'K. De Bruyne',  sub:'', odd:5.00 },{ id:'saka',       label:'B. Saka',       sub:'', odd:4.20 },
        { id:'martinelli', label:'G. Martinelli', sub:'', odd:5.50 },{ id:'odegaard',   label:'M. Odegaard',   sub:'', odd:6.00 },
        { id:'grealish',   label:'J. Grealish',   sub:'', odd:5.00 },{ id:'trossard',   label:'L. Trossard',   sub:'', odd:7.00 },
        { id:'rice',       label:'D. Rice',        sub:'', odd:9.00 },{ id:'rodri',      label:'Rodri',         sub:'', odd:8.00 },
        { id:'no-goal',    label:'No Goal',        sub:'', odd:12.00 },
      ] },
    { id:'ags', name:'Anytime Goal Scorer', icon:'🏃', cat:'players', cols:'ca', playerStyle:true,
      odds:[
        { id:'haaland',    label:'E. Haaland',    sub:'', odd:1.55 },{ id:'foden',      label:'P. Foden',      sub:'', odd:2.40 },
        { id:'de-bruyne',  label:'K. De Bruyne',  sub:'', odd:2.75 },{ id:'saka',       label:'B. Saka',       sub:'', odd:2.20 },
        { id:'martinelli', label:'G. Martinelli', sub:'', odd:2.80 },{ id:'odegaard',   label:'M. Odegaard',   sub:'', odd:3.20 },
        { id:'grealish',   label:'J. Grealish',   sub:'', odd:2.75 },{ id:'gabriel',    label:'M. Gabriel',    sub:'', odd:6.50 },
        { id:'rodri',      label:'Rodri',          sub:'', odd:5.00 },
      ] },
    { id:'lgs', name:'Last Goal Scorer', icon:'🎯', cat:'players', cols:'ca', playerStyle:true, open:false,
      odds:[
        { id:'haaland',    label:'E. Haaland',    sub:'', odd:4.00 },{ id:'foden',      label:'P. Foden',      sub:'', odd:6.00 },
        { id:'saka',       label:'B. Saka',        sub:'', odd:5.50 },{ id:'martinelli', label:'G. Martinelli', sub:'', odd:6.50 },
        { id:'de-bruyne',  label:'K. De Bruyne',  sub:'', odd:7.00 },
      ] },
    { id:'player-shots', name:'Player Shots on Target', icon:'🥅', cat:'players', cols:'ca', playerStyle:true, open:false,
      odds:[
        { id:'haaland-1',   label:'Haaland 1+',    sub:'shots', odd:1.45 },{ id:'haaland-2',   label:'Haaland 2+',    sub:'shots', odd:2.40 },
        { id:'saka-1',      label:'Saka 1+',        sub:'shots', odd:1.65 },{ id:'foden-1',     label:'Foden 1+',      sub:'shots', odd:1.80 },
        { id:'de-bruyne-1', label:'De Bruyne 1+',  sub:'shots', odd:1.75 },{ id:'martinelli-1', label:'Martinelli 1+', sub:'shots', odd:1.90 },
      ] },
    { id:'player-assists', name:'Player to Assist', icon:'🅰', cat:'players', cols:'ca', playerStyle:true, open:false,
      odds:[
        { id:'de-bruyne', label:'K. De Bruyne', sub:'', odd:2.50 },{ id:'saka',      label:'B. Saka',      sub:'', odd:3.00 },
        { id:'foden',     label:'P. Foden',     sub:'', odd:3.20 },{ id:'odegaard',  label:'M. Odegaard',  sub:'', odd:3.50 },
        { id:'grealish',  label:'J. Grealish',  sub:'', odd:3.75 },{ id:'rice',      label:'D. Rice',       sub:'', odd:4.50 },
      ] },
    /* SPECIAL */
    { id:'clean-sheet', name:'Clean Sheet', icon:'🛡', cat:'special', cols:'c2',
      odds:[
        { id:'home-yes', label:`${H} Yes`, sub:'', odd:2.20 },{ id:'home-no',  label:`${H} No`,  sub:'', odd:1.68 },
        { id:'away-yes', label:`${A} Yes`, sub:'', odd:3.50 },{ id:'away-no',  label:`${A} No`,  sub:'', odd:1.32 },
      ] },
    { id:'to-qualify', name:'To Qualify / Win', icon:'🏅', cat:'special', cols:'c2',
      odds:[{ id:'home', label:H, sub:'', odd:1.45 },{ id:'away', label:A, sub:'', odd:2.60 }] },
  ];
}

const POPULAR_BUILDERS = [
  { icon:'🔥', picks:['Man City Win','Over 2.5 Goals','BTTS Yes'],       odds:4.24, bets:14820 },
  { icon:'⚡', picks:['Haaland Anytime','Man City Win'],                  odds:2.68, bets:9340  },
  { icon:'🎯', picks:['Man City Win','CS 2-1','BTTS Yes'],               odds:11.52, bets:5210 },
  { icon:'📊', picks:['Over 2.5','Over 9.5 Corners','Man City Win'],     odds:6.14, bets:7830  },
];

/* ══ CONFLICT RULES ═════════════════════════════════════════════════════ */

function parseCS(selId) {
  /* 'cs-2-1' → [2, 1];  'cs-aos' → null */
  const m = selId.match(/^cs-(\d+)-(\d+)$/);
  return m ? [+m[1], +m[2]] : null;
}

const CONFLICT_RULES = [
  {
    id: 'btts-no-vs-both-score',
    check(sels) {
      const bttsNo = sels.find(s => s.marketId === 'btts' && s.selId === 'no');
      if (!bttsNo) return null;
      const bad = sels.filter(s => {
        const g = parseCS(s.selId);
        return s.marketId === 'correct-score' && g && g[0] > 0 && g[1] > 0;
      });
      return bad.length ? { msg: 'BTTS: No conflicts — the chosen score has both teams scoring', ids: [bttsNo.id, ...bad.map(s => s.id)] } : null;
    },
  },
  {
    id: 'btts-yes-vs-one-score',
    check(sels) {
      const bttsYes = sels.find(s => s.marketId === 'btts' && s.selId === 'yes');
      if (!bttsYes) return null;
      const bad = sels.filter(s => {
        const g = parseCS(s.selId);
        return s.marketId === 'correct-score' && g && (g[0] === 0 || g[1] === 0);
      });
      return bad.length ? { msg: 'BTTS: Yes conflicts — both teams must score in the chosen scoreline', ids: [bttsYes.id, ...bad.map(s => s.id)] } : null;
    },
  },
  {
    id: 'over25-vs-low-cs',
    check(sels) {
      const o25 = sels.find(s => s.marketId === 'ou-25' && s.selId === 'over');
      if (!o25) return null;
      const bad = sels.filter(s => {
        const g = parseCS(s.selId);
        return s.marketId === 'correct-score' && g && (g[0] + g[1]) <= 2;
      });
      return bad.length ? { msg: 'Over 2.5 Goals conflicts — Correct Score has 2 or fewer goals', ids: [o25.id, ...bad.map(s => s.id)] } : null;
    },
  },
  {
    id: 'under25-vs-high-cs',
    check(sels) {
      const u25 = sels.find(s => s.marketId === 'ou-25' && s.selId === 'under');
      if (!u25) return null;
      const bad = sels.filter(s => {
        const g = parseCS(s.selId);
        return s.marketId === 'correct-score' && g && (g[0] + g[1]) >= 3;
      });
      return bad.length ? { msg: 'Under 2.5 Goals conflicts — Correct Score has 3 or more goals', ids: [u25.id, ...bad.map(s => s.id)] } : null;
    },
  },
  {
    id: 'over15-vs-0-0',
    check(sels) {
      const o15 = sels.find(s => s.marketId === 'ou-15' && s.selId === 'over');
      const zeroZero = sels.find(s => s.marketId === 'correct-score' && s.selId === 'cs-0-0');
      return (o15 && zeroZero) ? { msg: 'Over 1.5 Goals conflicts with 0–0 Correct Score', ids: [o15.id, zeroZero.id] } : null;
    },
  },
  {
    id: 'away-win-vs-home-clean',
    check(sels) {
      const awayWin   = sels.find(s => s.marketId === 'match-winner' && s.selId === 'away');
      const homeClean = sels.find(s => s.marketId === 'clean-sheet'  && s.selId === 'home-yes');
      return (awayWin && homeClean) ? { msg: 'Away Win conflicts with Home Clean Sheet — if away wins, home conceded', ids: [awayWin.id, homeClean.id] } : null;
    },
  },
  {
    id: 'home-win-vs-away-clean',
    check(sels) {
      const homeWin   = sels.find(s => s.marketId === 'match-winner' && s.selId === 'home');
      const awayClean = sels.find(s => s.marketId === 'clean-sheet'  && s.selId === 'away-yes');
      return (homeWin && awayClean) ? { msg: 'Home Win conflicts with Away Clean Sheet', ids: [homeWin.id, awayClean.id] } : null;
    },
  },
  {
    id: 'btts-yes-vs-any-clean',
    check(sels) {
      const bttsYes  = sels.find(s => s.marketId === 'btts' && s.selId === 'yes');
      const cleanAny = sels.find(s => s.marketId === 'clean-sheet' && (s.selId === 'home-yes' || s.selId === 'away-yes'));
      return (bttsYes && cleanAny) ? { msg: 'BTTS: Yes conflicts with Clean Sheet — if both teams score, no clean sheet', ids: [bttsYes.id, cleanAny.id] } : null;
    },
  },
  {
    id: 'ht-result-vs-ht-ft',
    check(sels) {
      const htHome = sels.find(s => s.marketId === 'ht-result' && s.selId === 'home');
      const htFtMismatches = sels.filter(s => s.marketId === 'ht-ft' && !s.selId.startsWith('h-'));
      if (htHome && htFtMismatches.length) {
        return { msg: 'HT Result: Home conflicts with selected HT/FT result (HT portion must match)', ids: [htHome.id, ...htFtMismatches.map(s => s.id)] };
      }
      const htDraw = sels.find(s => s.marketId === 'ht-result' && s.selId === 'draw');
      const htFtNonDraw = sels.filter(s => s.marketId === 'ht-ft' && !s.selId.startsWith('d-'));
      if (htDraw && htFtNonDraw.length) {
        return { msg: 'HT Result: Draw conflicts — HT/FT result must show Draw at half time', ids: [htDraw.id, ...htFtNonDraw.map(s => s.id)] };
      }
      return null;
    },
  },
];

function checkConflicts(selections) {
  return CONFLICT_RULES.map(r => r.check(selections)).filter(Boolean);
}

/* ══ ODDS CALCULATION ════════════════════════════════════════════════════ */

/* SGP-style: multiply odds then apply correlation discount */
function calcSGPOdds(selections) {
  if (!selections.length) return 1.00;
  const raw = selections.reduce((acc, s) => acc * s.odd, 1.0);
  const n   = selections.length;
  /* Apply 3% correlation discount per leg beyond the 2nd */
  const factor = n > 2 ? Math.pow(0.97, n - 2) : 1;
  return parseFloat(Math.max(1.01, raw * factor).toFixed(2));
}

/* Bonus: 5% for 4 sel, 10% for 5+, applied after SGP discount */
function calcBonus(baseOdds, count) {
  if (count < 4) return { odds: baseOdds, bonusPct: 0 };
  const pct = count >= 5 ? 10 : 5;
  return { odds: parseFloat((baseOdds * (1 + pct / 100)).toFixed(2)), bonusPct: pct };
}

/* ══ BETBUILDER STATE ════════════════════════════════════════════════════ */

const STATE = {
  match: null,
  markets: [],
  selections: [],       /* { id, marketId, selId, label, icon, odd } */
  combinedOdds: 1.00,
  bonusPct: 0,
  stake: 0,
  conflicts: [],
  shareCode: null,
};

let _idSeq = 0;
function uid() { return 'bb-' + (++_idSeq); }

/* ══ RENDERER ════════════════════════════════════════════════════════════ */

function esc(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function $(id) { return document.getElementById(id); }

/* ── Match header ───────────────────────────────────────────────────── */
function renderMatchHeader(match) {
  const el = $('bbMatchHeader');
  if (!el) return;
  const liveBadge = match.status === 'LIVE'
    ? `<span class="bb-live-badge"><span class="bb-live-dot"></span>LIVE ${match.minute}'</span>`
    : '';
  const score = match.score ? `<span style="font-size:11px;font-weight:900;color:var(--brand);padding:2px 8px;background:rgba(184,243,29,.1);border-radius:5px;">${match.score}</span>` : '';

  el.innerHTML = `
    <div class="bb-match-hdr">
      <a class="bb-match-back" href="sports.html">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m15 18-6-6 6-6"/></svg>
        Back
      </a>
      <div class="bb-match-teams">
        <div class="bb-match-team">
          <span class="bb-match-team-logo" style="background:${match.home.color}">${esc(match.home.short)}</span>
          <span>${esc(match.home.name)}</span>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:3px;">
          <span class="bb-match-vs">VS</span>
          ${score}
        </div>
        <div class="bb-match-team" style="flex-direction:row-reverse;">
          <span class="bb-match-team-logo" style="background:${match.away.color}">${esc(match.away.short)}</span>
          <span>${esc(match.away.name)}</span>
        </div>
      </div>
      <div class="bb-match-meta">
        ${liveBadge}
        <span class="bb-match-time">${esc(match.kickoff)}</span>
        <span class="bb-match-league">${match.flag} ${esc(match.league)}</span>
      </div>
    </div>`;
}

/* ── Match selector ─────────────────────────────────────────────────── */
function renderMatchSelector() {
  const el = $('bbMarketsCol');
  if (!el) return;

  const rows = MOCK_MATCHES.map(m => {
    const live = m.status === 'LIVE'
      ? `<span class="bb-live-badge" style="font-size:9px;padding:1px 6px"><span class="bb-live-dot"></span>LIVE</span>`
      : `<span class="bb-match-time">${m.kickoff}</span>`;
    return `
      <div class="bb-match-list-item" data-match-id="${esc(m.id)}">
        <div class="bb-mli-home">
          <span class="bb-mli-logo" style="background:${m.home.color}">${esc(m.home.short)}</span>
          <span>${esc(m.home.name)}</span>
        </div>
        <div class="bb-mli-center">
          ${live}
          <div class="bb-mli-league">${m.flag} ${esc(m.league)}</div>
        </div>
        <div class="bb-mli-away">
          <span>${esc(m.away.name)}</span>
          <span class="bb-mli-logo" style="background:${m.away.color}">${esc(m.away.short)}</span>
        </div>
        <button class="bb-mli-action" data-match-id="${esc(m.id)}">Build ▸</button>
      </div>`;
  }).join('');

  el.innerHTML = `
    <div class="bb-match-selector">
      <div class="bb-selector-hdr">
        <div class="bb-selector-title">🏗 Bet Builder</div>
        <div class="bb-selector-sub">Select a match to start building your custom bet</div>
      </div>
      <div class="bb-match-list">${rows}</div>
    </div>`;

  el.querySelectorAll('[data-match-id]').forEach(btn => {
    btn.addEventListener('click', function () {
      const id = this.dataset.matchId;
      history.replaceState(null, '', `?id=${id}`);
      BetBuilder.init(id);
    });
  });
}

/* ── Category tabs ──────────────────────────────────────────────────── */
function renderCategories(markets) {
  const el = $('bbCategories');
  if (!el) return;
  const cats = [
    { id:'all',      label:'All' },
    { id:'result',   label:'Result' },
    { id:'goals',    label:'Goals' },
    { id:'htft',     label:'HT/FT' },
    { id:'handicap', label:'Handicap' },
    { id:'corners',  label:'Corners' },
    { id:'cards',    label:'Cards' },
    { id:'players',  label:'Players' },
    { id:'special',  label:'Special' },
  ];
  /* Only show cats that have markets */
  const available = new Set(markets.map(m => m.cat));
  const visible   = cats.filter(c => c.id === 'all' || available.has(c.id));

  el.innerHTML = visible.map(c =>
    `<button class="bb-cat${c.id === 'all' ? ' active' : ''}" data-cat="${c.id}">${esc(c.label)}</button>`
  ).join('');

  el.addEventListener('click', function (e) {
    const btn = e.target.closest('.bb-cat');
    if (!btn) return;
    el.querySelectorAll('.bb-cat').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderMarkets(btn.dataset.cat);
  });
}

/* ── Markets list ───────────────────────────────────────────────────── */
function renderMarkets(cat = 'all') {
  const container = $('bbMarketsList');
  if (!container) return;
  const markets = cat === 'all' ? STATE.markets : STATE.markets.filter(m => m.cat === cat);
  const conflictSelIds = new Set(STATE.conflicts.flatMap(c => c.ids));

  container.innerHTML = markets.map((mkt, mktIdx) => {
    const hasSel    = STATE.selections.some(s => s.marketId === mkt.id);
    const selInMkt  = STATE.selections.find(s => s.marketId === mkt.id);
    const isOpen    = mkt.open !== false;
    const colClass  = mkt.playerStyle ? 'ca players' : (mkt.cols || 'c3');

    const opts = mkt.odds.map(o => {
      const isSelected = selInMkt && selInMkt.selId === o.id;
      const isConflict = conflictSelIds.has(/* find bb-id */ (STATE.selections.find(s => s.marketId === mkt.id && s.selId === o.id) || {}).id);
      return `
        <button class="bb-opt${isSelected ? ' selected' : ''}${isConflict ? ' conflict' : ''}"
          data-mkt="${esc(mkt.id)}" data-sel="${esc(o.id)}" data-odd="${o.odd}"
          data-label="${esc(o.label)}" data-icon="${esc(mkt.icon)}"
          title="${isConflict ? 'Conflicts with another selection' : ''}"
        >
          <span class="bb-opt-check">✓</span>
          <span class="bb-opt-label">${esc(o.label)}</span>
          ${o.sub ? `<span class="bb-opt-sublabel">${esc(o.sub)}</span>` : ''}
          <span class="bb-opt-odd">${Number(o.odd).toFixed(2)}</span>
        </button>`;
    }).join('');

    return `
      <div class="bb-market${hasSel ? ' has-selection' : ''}${isOpen ? '' : ' collapsed'}" id="mkt-${esc(mkt.id)}">
        <div class="bb-mkt-hdr" data-mkt-toggle="${esc(mkt.id)}">
          <div class="bb-mkt-left">
            <span class="bb-mkt-icon">${mkt.icon}</span>
            <span class="bb-mkt-name">${esc(mkt.name)}</span>
          </div>
          <div class="bb-mkt-right">
            <span class="bb-mkt-sel-tag">${selInMkt ? '✓ ' + esc(selInMkt.label) : ''}</span>
            <span class="bb-mkt-suspended-tag">⚠ Suspended</span>
            <svg class="bb-mkt-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="m6 9 6 6 6-6"/>
            </svg>
          </div>
        </div>
        <div class="bb-mkt-body">
          <div class="bb-opts ${colClass}">${opts}</div>
        </div>
      </div>`;
  }).join('');

  /* Market collapse toggle */
  container.querySelectorAll('[data-mkt-toggle]').forEach(hdr => {
    hdr.addEventListener('click', function () {
      const card = hdr.closest('.bb-market');
      if (card) card.classList.toggle('collapsed');
    });
  });

  /* Option click → toggle selection */
  container.querySelectorAll('.bb-opt').forEach(btn => {
    btn.addEventListener('click', function (e) {
      if (this.classList.contains('conflict')) return;
      BetBuilder.toggle(
        this.dataset.mkt, this.dataset.sel,
        parseFloat(this.dataset.odd),
        this.dataset.label, this.dataset.icon
      );
    });
  });
}

/* ── Summary sidebar ────────────────────────────────────────────────── */
function renderSummary() {
  /* Sel badge */
  const badge = $('bbSelBadge');
  if (badge) {
    const n = STATE.selections.length;
    badge.textContent = n + ' Selection' + (n !== 1 ? 's' : '');
    badge.classList.toggle('empty', n === 0);
  }

  /* Selections list */
  const list = $('bbSelsList');
  if (list) {
    if (!STATE.selections.length) {
      list.innerHTML = `
        <div class="bb-empty-sels">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
            <rect x="9" y="3" width="6" height="4" rx="2"/><path d="M9 12h6M9 16h4"/>
          </svg>
          <p>Select markets from the left to build your custom bet</p>
        </div>`;
    } else {
      list.innerHTML = STATE.selections.map(s => `
        <div class="bb-sel-item" id="${esc(s.id)}">
          <span class="bb-sel-icon">${esc(s.icon)}</span>
          <div class="bb-sel-info">
            <div class="bb-sel-market">${esc(STATE.markets.find(m => m.id === s.marketId)?.name || s.marketId)}</div>
            <div class="bb-sel-pick">${esc(s.label)}</div>
          </div>
          <span class="bb-sel-odd">${Number(s.odd).toFixed(2)}</span>
          <button class="bb-sel-remove" data-sel-id="${esc(s.id)}" title="Remove">✕</button>
        </div>`).join('');

      list.querySelectorAll('.bb-sel-remove').forEach(btn => {
        btn.addEventListener('click', function () {
          BetBuilder.remove(this.dataset.selId);
        });
      });
    }
  }

  /* Conflict banners */
  const conflictsEl = $('bbConflicts');
  if (conflictsEl) {
    conflictsEl.innerHTML = STATE.conflicts.map(c => `
      <div class="bb-conflict-banner">
        <div class="bb-conflict-banner-hdr">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          Conflict Detected
        </div>
        <div class="bb-conflict-msg">${esc(c.msg)}</div>
      </div>`).join('');
  }

  /* Odds panel */
  const hasSelections   = STATE.selections.length >= 1;
  const oddsPanel       = $('bbOddsPanel');
  const stakePanel      = $('bbStakePanel');
  const returnsPanel    = $('bbReturns');
  const actionsPanel    = $('bbActions');
  const bonusRow        = $('bbBonusRow');

  if (oddsPanel)    oddsPanel.hidden    = !hasSelections;
  if (stakePanel)   stakePanel.hidden   = !hasSelections;
  if (returnsPanel) returnsPanel.hidden = !hasSelections;
  if (actionsPanel) actionsPanel.hidden = !hasSelections;

  if (hasSelections) {
    const oddsEl = $('bbOddsVal');
    if (oddsEl) {
      oddsEl.textContent = STATE.combinedOdds.toFixed(2);
      oddsEl.classList.add('pop');
      setTimeout(() => oddsEl.classList.remove('pop'), 400);
    }
    if (bonusRow) {
      bonusRow.hidden = STATE.bonusPct === 0;
      const bv = $('bbBonusVal');
      if (bv) bv.textContent = `+${STATE.bonusPct}% Builder Bonus`;
    }
    updateReturns();
  }

  /* Place button */
  const placeBtn = $('bbPlaceBtn');
  if (placeBtn) {
    const hasConflicts = STATE.conflicts.length > 0;
    placeBtn.disabled = !hasSelections || hasConflicts;
    placeBtn.textContent = hasConflicts ? '⚠ Fix Conflicts First' :
      (STATE.selections.length < 2 ? 'Add at least 2 selections' : 'Place Bet');
  }

  /* Mobile bar */
  updateMobileBar();

  /* Broadcast for drawer sync */
  document.dispatchEvent(new CustomEvent('bb-summary-update', { detail: {
    count:        STATE.selections.length,
    selections:   STATE.selections,
    combinedOdds: STATE.combinedOdds,
    stake:        STATE.stake,
    hasConflicts: STATE.conflicts.length > 0,
  }}));
}

function updateReturns() {
  const stake = STATE.stake;
  const win   = parseFloat((stake * STATE.combinedOdds).toFixed(2));
  const tax   = parseFloat((win * 0.075).toFixed(2)); /* 7.5% tax */
  const ret   = parseFloat((win - tax).toFixed(2));

  const set = (id, val) => { const e = $(id); if (e) e.textContent = val; };
  set('bbPotWin',     '₦' + win.toLocaleString('en-NG', { minimumFractionDigits: 2 }));
  set('bbTaxAmt',     '-₦' + tax.toLocaleString('en-NG', { minimumFractionDigits: 2 }));
  set('bbFinalReturn','₦' + Math.max(0, ret).toLocaleString('en-NG', { minimumFractionDigits: 2 }));
}

/* ── Popular builders ───────────────────────────────────────────────── */
function renderPopular() {
  const el = $('bbPopularList');
  if (!el) return;
  el.innerHTML = POPULAR_BUILDERS.map((b, i) => `
    <div class="bb-pop-item" data-pop-idx="${i}">
      <span class="bb-pop-icon">${b.icon}</span>
      <div class="bb-pop-body">
        <div class="bb-pop-picks">${b.picks.map(p => esc(p)).join(' + ')}</div>
        <div class="bb-pop-meta">${b.bets.toLocaleString()} bettors</div>
      </div>
      <div class="bb-pop-right">
        <div class="bb-pop-odds">${b.odds.toFixed(2)}</div>
        <div class="bb-pop-bets">odds</div>
      </div>
    </div>`).join('');
}

/* ── Mobile bar ─────────────────────────────────────────────────────── */
function updateMobileBar() {
  const bar = $('bbMobileBar');
  if (!bar) return;
  const n    = STATE.selections.length;
  const sels = $('bbMobileSels');
  const odds = $('bbMobileOdds');
  if (sels) sels.textContent = n + ' selection' + (n !== 1 ? 's' : '');
  if (odds) odds.textContent = STATE.combinedOdds.toFixed(2);
  bar.hidden = n === 0;
}

/* ══ CORE API ════════════════════════════════════════════════════════════ */

const BetBuilder = {
  init(matchId) {
    STATE.match      = MOCK_MATCHES.find(m => m.id === matchId) || MOCK_MATCHES[0];
    STATE.markets    = buildMarkets(STATE.match);
    STATE.selections = [];
    STATE.conflicts  = [];
    STATE.combinedOdds = 1.00;
    STATE.bonusPct   = 0;
    STATE.stake      = 0;
    STATE.shareCode  = null;

    renderMatchHeader(STATE.match);
    renderCategories(STATE.markets);
    renderMarkets('all');
    renderSummary();
    renderPopular();

    /* If live match, start live odds updates */
    if (STATE.match.status === 'LIVE' && typeof LiveOdds !== 'undefined') {
      LiveOdds.init({ matchId: STATE.match.id, adapter: 'mock' }).start();
      LiveOdds.on('odds:batch', function (changes) {
        changes.forEach(function (c) {
          /* Update mock market odds */
          const mkt = STATE.markets.find(m => m.id === c.marketId);
          if (mkt) {
            const opt = mkt.odds.find(o => o.id === c.selection);
            if (opt) opt.odd = c.newOdd;
          }
          /* Update any selected item's odds */
          const sel = STATE.selections.find(s => s.marketId === c.marketId && s.selId === c.selection);
          if (sel) {
            sel.odd = c.newOdd;
            BetBuilder._recalc();
          }
        });
        /* Re-render visible market if odds changed */
        const activeCat = (document.querySelector('.bb-cat.active') || {}).dataset?.cat || 'all';
        renderMarkets(activeCat);
      });
    }
  },

  toggle(marketId, selId, odd, label, icon) {
    const existing = STATE.selections.findIndex(s => s.marketId === marketId);
    if (existing !== -1) {
      if (STATE.selections[existing].selId === selId) {
        /* Same selection → remove */
        STATE.selections.splice(existing, 1);
      } else {
        /* Different selection in same market → replace */
        STATE.selections[existing] = { id: uid(), marketId, selId, odd, label, icon };
      }
    } else {
      if (STATE.selections.length >= 8) {
        showToast('Maximum 8 selections per Bet Builder', 'warning');
        return;
      }
      STATE.selections.push({ id: uid(), marketId, selId, odd, label, icon });
    }
    this._recalc();
    this._update();
  },

  remove(selectionId) {
    STATE.selections = STATE.selections.filter(s => s.id !== selectionId);
    this._recalc();
    this._update();
  },

  reset() {
    STATE.selections = [];
    STATE.conflicts  = [];
    this._recalc();
    this._update();
  },

  _recalc() {
    STATE.conflicts    = checkConflicts(STATE.selections);
    const base         = calcSGPOdds(STATE.selections);
    const { odds, bonusPct } = calcBonus(base, STATE.selections.length);
    STATE.combinedOdds = odds;
    STATE.bonusPct     = bonusPct;
  },

  _update() {
    renderMarkets((document.querySelector('.bb-cat.active') || {}).dataset?.cat || 'all');
    renderSummary();
  },

  getSelections() { return [...STATE.selections]; },
  getState()      { return { ...STATE }; },

  /* ── Add to regular bet slip ─────────────────────────────────────── */
  addToSlip() {
    if (!STATE.selections.length) return;
    const match = STATE.match;
    const item = {
      matchId: match.id,
      league:  match.league,
      home:    match.home.name,
      away:    match.away.name,
      market:  `Bet Builder · ${STATE.selections.length} sel`,
      odd:     STATE.combinedOdds,
      type:    'builder',
      builderSelections: STATE.selections.map(s => ({
        market: STATE.markets.find(m => m.id === s.marketId)?.name || s.marketId,
        pick:   s.label,
        odd:    s.odd,
      })),
    };
    try {
      const slip = JSON.parse(localStorage.getItem('betproSlip') || '[]');
      /* Remove any existing builder item for this match */
      const filtered = slip.filter(x => !(x.type === 'builder' && x.matchId === match.id));
      filtered.push(item);
      localStorage.setItem('betproSlip', JSON.stringify(filtered));
      showToast('Bet Builder added to Bet Slip!', 'success');
    } catch (_) {}
  },

  /* ── Place bet ───────────────────────────────────────────────────── */
  async placeBet() {
    if (STATE.selections.length < 2) { showToast('Add at least 2 selections', 'warning'); return; }
    if (STATE.conflicts.length)      { showToast('Resolve conflicts first', 'warning'); return; }
    if (!STATE.stake || STATE.stake < 100) { showToast('Minimum stake is ₦100', 'warning'); return; }

    const placeBtn = $('bbPlaceBtn');
    if (placeBtn) { placeBtn.disabled = true; placeBtn.textContent = 'Placing…'; }

    const token = localStorage.getItem('token') || localStorage.getItem('authToken');
    const payload = {
      matchId:    STATE.match.id,
      home:       STATE.match.home.name,
      away:       STATE.match.away.name,
      league:     STATE.match.league,
      selections: STATE.selections.map(s => ({
        marketId: s.marketId, selId: s.selId, label: s.label, odd: s.odd,
      })),
      combinedOdds: STATE.combinedOdds,
      stake:        STATE.stake,
      betType:      'builder',
    };

    try {
      const res = await fetch('http://127.0.0.1:3000/api/betbuilder/place', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        showSuccessScreen(data);
      } else {
        showToast(data.message || 'Bet placement failed', 'danger');
        if (placeBtn) { placeBtn.disabled = false; placeBtn.textContent = 'Place Bet'; }
      }
    } catch (_) {
      showToast('Network error — please try again', 'danger');
      if (placeBtn) { placeBtn.disabled = false; placeBtn.textContent = 'Place Bet'; }
    }
  },

  /* ── Save builder ────────────────────────────────────────────────── */
  async saveBuilder() {
    if (!STATE.selections.length) { showToast('Nothing to save', 'warning'); return; }
    const token = localStorage.getItem('token') || localStorage.getItem('authToken');
    if (!token) { showToast('Log in to save builders', 'warning'); return; }
    try {
      const res = await fetch('http://127.0.0.1:3000/api/betbuilder/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          matchId: STATE.match.id,
          matchData: { home: STATE.match.home.name, away: STATE.match.away.name, league: STATE.match.league, kickoff: STATE.match.kickoff },
          selections: STATE.selections,
          combinedOdds: STATE.combinedOdds,
          isPublic: true,
        }),
      });
      const data = await res.json();
      if (data.success && data.shareCode) {
        STATE.shareCode = data.shareCode;
        showToast('Builder saved!', 'success');
      } else {
        showToast(data.message || 'Save failed', 'danger');
      }
    } catch (_) {
      showToast('Network error', 'danger');
    }
  },

  /* ── Share builder ───────────────────────────────────────────────── */
  share() {
    if (!STATE.selections.length) { showToast('Build something first', 'warning'); return; }
    showShareModal();
  },
};

/* ══ UI HELPERS ══════════════════════════════════════════════════════════ */

function showToast(msg, type = 'info') {
  const existing = document.getElementById('bbToast');
  if (existing) existing.remove();
  const colors = { success: 'var(--success)', danger: '#ff5b70', warning: 'var(--warning)', info: 'var(--brand)' };
  const t = document.createElement('div');
  t.id = 'bbToast';
  t.style.cssText = `position:fixed;bottom:90px;left:50%;transform:translateX(-50%);
    padding:10px 18px;border-radius:9px;font:700 13px/1 Inter,sans-serif;
    color:#000;background:${colors[type]||colors.info};z-index:9999;
    animation:bb-card-in .25s ease;white-space:nowrap;`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2800);
}

function showSuccessScreen(data) {
  const win = (STATE.stake * STATE.combinedOdds).toFixed(2);
  const overlay = document.createElement('div');
  overlay.className = 'bb-success-overlay';
  overlay.innerHTML = `
    <div class="bb-success-card">
      <div class="bb-success-icon">🎉</div>
      <div class="bb-success-title">Bet Builder Placed!</div>
      <div class="bb-success-sub">
        Your ${STATE.selections.length}-selection builder is in. Good luck!
      </div>
      <div class="bb-success-ticket">
        <div class="bb-success-row"><span>Bet Builder</span><span>${STATE.selections.length} selections</span></div>
        <div class="bb-success-row"><span>Combined Odds</span><span>${STATE.combinedOdds.toFixed(2)}</span></div>
        <div class="bb-success-row"><span>Stake</span><span>₦${Number(STATE.stake).toLocaleString()}</span></div>
        <div class="bb-success-row"><span>Potential Win</span><span>₦${Number(win).toLocaleString('en-NG', { minimumFractionDigits: 2 })}</span></div>
        ${data.betId ? `<div class="bb-success-row"><span>Bet ID</span><span>#${data.betId}</span></div>` : ''}
      </div>
      <div class="bb-success-actions">
        <button class="bb-success-btn primary" id="bbSuccessView">View Bet History</button>
        <button class="bb-success-btn secondary" id="bbSuccessNew">Build Another</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('#bbSuccessView').onclick = () => location.href = 'history.html';
  overlay.querySelector('#bbSuccessNew').onclick  = () => { overlay.remove(); BetBuilder.reset(); };
}

function showShareModal() {
  const existing = document.getElementById('bbShareModalWrap');
  if (existing) existing.remove();

  const code = STATE.shareCode || 'BB' + Math.random().toString(36).slice(2,8).toUpperCase();
  const url  = `${location.origin}/betbuilder.html?code=${code}`;
  const sels = STATE.selections.map(s => `${STATE.markets.find(m=>m.id===s.marketId)?.name||''}: ${s.label}`).join('\n');
  const text = `Check out my Bet Builder on BETPRO!\n${sels}\nCombined Odds: ${STATE.combinedOdds.toFixed(2)}\n${url}`;

  const wrap = document.createElement('div');
  wrap.id = 'bbShareModalWrap';
  wrap.innerHTML = `
    <div class="bb-share-modal-overlay" id="bbShareOverlay">
      <div class="bb-share-modal">
        <div class="bb-share-modal-hdr">
          <span class="bb-share-modal-title">Share Bet Builder</span>
          <button class="bb-share-modal-close" id="bbShareClose">✕</button>
        </div>
        <div class="bb-share-link-box">
          <span class="bb-share-link" id="bbShareLinkText">${esc(url)}</span>
          <button class="bb-share-copy" id="bbShareCopy">Copy</button>
        </div>
        <div class="bb-share-options">
          <button class="bb-share-opt" id="bbShareWhatsapp">📱 WhatsApp</button>
          <button class="bb-share-opt" id="bbShareTelegram">✈️ Telegram</button>
          <button class="bb-share-opt" id="bbShareTwitter">🐦 Twitter</button>
          <button class="bb-share-opt" id="bbShareClipboard">📋 Copy Text</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(wrap);

  const close = () => wrap.remove();
  wrap.querySelector('#bbShareClose').onclick   = close;
  wrap.querySelector('#bbShareOverlay').onclick = (e) => { if (e.target === wrap.querySelector('#bbShareOverlay')) close(); };
  wrap.querySelector('#bbShareCopy').onclick    = () => { navigator.clipboard?.writeText(url); showToast('Link copied!', 'success'); };
  wrap.querySelector('#bbShareWhatsapp').onclick  = () => open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  wrap.querySelector('#bbShareTelegram').onclick  = () => open(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`, '_blank');
  wrap.querySelector('#bbShareTwitter').onclick   = () => open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank');
  wrap.querySelector('#bbShareClipboard').onclick = () => { navigator.clipboard?.writeText(text); showToast('Copied!', 'success'); };
}

/* ══ INIT ════════════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', function () {
  const params   = new URLSearchParams(location.search);
  const matchId  = params.get('id');
  const shareCode = params.get('code');

  /* Stake input */
  document.addEventListener('input', function (e) {
    if (e.target.id === 'bbStakeInput') {
      STATE.stake = parseFloat(e.target.value) || 0;
      updateReturns();
    }
  });

  /* Preset buttons */
  document.addEventListener('click', function (e) {
    const preset = e.target.closest('.bb-preset');
    if (preset) {
      const val = parseFloat(preset.dataset.val);
      const inp = $('bbStakeInput');
      if (inp) { inp.value = val; STATE.stake = val; updateReturns(); }
    }
    if (e.target.id === 'bbPlaceBtn')   BetBuilder.placeBet();
    if (e.target.id === 'bbSaveBtn')    BetBuilder.saveBuilder();
    if (e.target.id === 'bbShareBtn')   BetBuilder.share();
    if (e.target.id === 'bbAddSlipBtn') { BetBuilder.addToSlip(); }
    /* Mobile drawer */
    if (e.target.id === 'bbMobileOpen')    openMobileDrawer();
    if (e.target.id === 'bbDrawerClose')   closeMobileDrawer();
    if (e.target.id === 'bbDrawerOverlay') closeMobileDrawer();
    /* Duplicate summary in drawer */
    if (e.target.id === 'bbDrawerPlaceBtn') BetBuilder.placeBet();
    if (e.target.id === 'bbDrawerAddSlip')  BetBuilder.addToSlip();
  });

  function openMobileDrawer() {
    const overlay = $('bbDrawerOverlay');
    const drawer  = $('bbDrawer');
    if (overlay) overlay.classList.add('open');
    if (drawer)  drawer.classList.add('open');
  }
  function closeMobileDrawer() {
    const overlay = $('bbDrawerOverlay');
    const drawer  = $('bbDrawer');
    if (overlay) overlay.classList.remove('open');
    if (drawer)  drawer.classList.remove('open');
  }

  /* Load shared builder via code */
  if (shareCode) {
    fetch(`http://127.0.0.1:3000/api/betbuilder/load/${shareCode}`)
      .then(r => r.json())
      .then(data => {
        if (data.success && data.builder) {
          BetBuilder.init(data.builder.matchId);
          /* Re-apply saved selections */
          (data.builder.selections || []).forEach(s => {
            BetBuilder.toggle(s.marketId, s.selId, s.odd, s.label, s.icon || '🎯');
          });
        } else {
          BetBuilder.init(matchId || MOCK_MATCHES[0].id);
        }
      })
      .catch(() => BetBuilder.init(matchId || MOCK_MATCHES[0].id));
    return;
  }

  if (matchId) {
    BetBuilder.init(matchId);
  } else {
    /* No match selected — show match selector */
    const hdrEl = $('bbMatchHeader');
    if (hdrEl) hdrEl.innerHTML = '';
    const catEl = $('bbCategories');
    if (catEl)  catEl.innerHTML = '';
    renderMatchSelector();
    renderPopular();
  }

  /* Remove loading shield */
  const shield = $('loadingShield');
  if (shield) { shield.style.opacity = '0'; setTimeout(() => shield.remove(), 300); }
});

window.BetBuilder = BetBuilder;

})();
