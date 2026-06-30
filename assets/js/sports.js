/**
 * sports.js — BETPRO Sports Betting Page
 *
 * Bet slip features:
 *   • Accumulator mode: one stake, combined odds, one bet placed
 *   • Single mode: per-selection stakes, one API call per selection
 *   • LocalStorage persistence: slip survives page refresh
 *   • Duplicate prevention: same match/market toggles off; different market
 *     on same match replaces the existing selection
 *
 * Data strategy:
 *   1. Try live API (/api/matches) first.
 *   2. On failure, silently fall back to assets/data/matches.json.
 */

(() => {
  'use strict';

  /* ─────────────────────────────────────────────────────────────
   * Constants
   * ───────────────────────────────────────────────────────────── */
  const API_MATCHES   = 'http://127.0.0.1:3000/api/matches';
  const API_BETS      = 'http://127.0.0.1:3000/api/bets/place';
  const API_USER      = 'http://127.0.0.1:3000/api/user';
  const MOCK_DATA_URL = 'assets/data/matches.json';
  const SLIP_STORAGE  = 'betproSlip';

  /* ─────────────────────────────────────────────────────────────
   * App state
   * ───────────────────────────────────────────────────────────── */
  let allMatches    = [];
  let selections    = [];   // {matchId,league,home,away,market,odd,stake?}
  let favourites    = new Set();
  let betMode       = 'acca';   // 'acca' | 'single'
  let activeSport   = 'All';
  let activeTab     = 'all';
  let user          = null;
  let placing       = false;
  let redirectTimer = null;

  /* ─────────────────────────────────────────────────────────────
   * Utility helpers
   * ───────────────────────────────────────────────────────────── */
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const money = (v) =>
    new Intl.NumberFormat('en-NG', {
      minimumFractionDigits: 2, maximumFractionDigits: 2,
    }).format(Number(v) || 0);

  const cleanLeague = (str) =>
    String(str ?? '')
      .replace(/[\\uFFFD\u{FFFD}]+/gu, ' ').replace(/\?\?+/g, '')
      .replace(/\s*[-–]\s*/g, ' · ').replace(/\s+/g, ' ')
      .replace(/^[^\wÀ-ɏ]+/, '').trim();

  const teamInit = (name) =>
    String(name ?? '?')
      .replace(/^(FC|AC|AS|SC|RC|SV|VfL|TSV|SSC|AFC|CF|CD)\s+/i, '')
      .split(/[\s.]+/).filter(Boolean).slice(0, 2)
      .map((w) => w[0]).join('').toUpperCase() || '?';

  /* ─────────────────────────────────────────────────────────────
   * Auth helpers
   * ───────────────────────────────────────────────────────────── */
  const getUser = () => {
    try {
      return (
        JSON.parse(localStorage.getItem('user')       || 'null') ||
        JSON.parse(localStorage.getItem('betproUser') || 'null')
      );
    } catch (_) { return null; }
  };

  const saveUser = (u) => {
    localStorage.setItem('user',       JSON.stringify(u));
    localStorage.setItem('betproUser', JSON.stringify(u));
    localStorage.setItem('balance',    String(u.balance));
    localStorage.setItem('username',   u.full_name);
  };

  const logout = () => {
    ['user','betproUser','betproLoggedIn','loggedIn','token','username','balance',
     'authToken','betHistory','transactions']
      .forEach((k) => localStorage.removeItem(k));
    window.location.href = 'login.html';
  };

  /* ─────────────────────────────────────────────────────────────
   * Auth guard
   * ───────────────────────────────────────────────────────────── */
  user = getUser();
  if (!user || !user.id) { window.location.href = 'login.html'; return; }

  /* ─────────────────────────────────────────────────────────────
   * Favourites — persisted in localStorage
   * ───────────────────────────────────────────────────────────── */
  const loadFavourites = () => {
    try {
      favourites = new Set(
        JSON.parse(localStorage.getItem('betproFavMatches') || '[]').map(String)
      );
    } catch (_) { favourites = new Set(); }
  };

  const saveFavourites = () =>
    localStorage.setItem('betproFavMatches', JSON.stringify([...favourites]));

  const toggleFavourite = (matchId) => {
    const id = String(matchId);
    favourites.has(id) ? favourites.delete(id) : favourites.add(id);
    saveFavourites();
    document.querySelectorAll(`.mc-fav-btn[data-match-id="${id}"]`).forEach((btn) => {
      const isFaved = favourites.has(id);
      btn.classList.toggle('faved', isFaved);
      const svg = btn.querySelector('svg');
      if (svg) svg.setAttribute('fill', isFaved ? 'currentColor' : 'none');
      btn.setAttribute('aria-label', isFaved ? 'Remove from favourites' : 'Add to favourites');
    });
  };

  loadFavourites();

  /* ─────────────────────────────────────────────────────────────
   * Bet slip — localStorage persistence
   * ───────────────────────────────────────────────────────────── */
  const saveSlip = () => {
    try {
      localStorage.setItem(SLIP_STORAGE, JSON.stringify({
        mode: betMode,
        stake: document.getElementById('stakeInput')?.value || '',
        selections,
      }));
    } catch (_) {}
  };

  const loadSlip = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(SLIP_STORAGE) || 'null');
      if (!raw || !Array.isArray(raw.selections)) return;

      betMode = (raw.mode === 'single') ? 'single' : 'acca';

      selections = raw.selections
        .map((s) => ({
          matchId: String(s.matchId || s.match_id || ''),
          league:  String(s.league  || ''),
          home:    String(s.home    || ''),
          away:    String(s.away    || ''),
          market:  String(s.market  || ''),
          odd:     parseFloat(s.odd) || 1,
          stake:   s.stake           || '',
        }))
        .filter((s) => s.matchId && s.odd > 0);

      applyModeToDOM();
      renderSlip();

      // Restore acca stake after DOM populated
      if (raw.stake) {
        const si = document.getElementById('stakeInput');
        const ds = document.getElementById('drawerStake');
        if (si) si.value = raw.stake;
        if (ds) ds.value = raw.stake;
        updateAccaWinDisplay();
      }
    } catch (_) {}
  };

  /* ─────────────────────────────────────────────────────────────
   * DOM references
   * ───────────────────────────────────────────────────────────── */
  const loadingShield    = document.getElementById('loadingShield');
  const apiErrorBar      = document.getElementById('apiErrorBar');
  const apiErrorMsg      = document.getElementById('apiErrorMsg');
  const matchesContainer = document.getElementById('matchesContainer');
  const sportNavEl       = document.getElementById('sportNav');
  const sportMobileEl    = document.getElementById('sportMobile');
  const matchCountEl     = document.getElementById('matchCount');
  const liveCountEl      = document.getElementById('liveCount');
  const upcomingCountEl  = document.getElementById('upcomingCount');
  const refreshBtn       = document.getElementById('refreshBtn');

  const topbarBalance = document.getElementById('topbarBalance');
  const topbarAvatar  = document.getElementById('topbarAvatar');
  const topbarName    = document.getElementById('topbarName');
  const topbarEmail   = document.getElementById('topbarEmail');

  // Desktop slip refs
  const slipCount      = document.getElementById('slipCount');
  const slipSelections = document.getElementById('slipSelections');
  const slipFooter     = document.getElementById('slipFooter');
  const slipClearBtn   = document.getElementById('slipClearBtn');
  const stakeInput     = document.getElementById('stakeInput');
  const totalOddsEl    = document.getElementById('totalOddsVal');
  const potentialWinEl = document.getElementById('potentialWinVal');
  const selCountEl     = document.getElementById('selCount');

  // Mobile drawer refs
  const slipTrigger        = document.getElementById('slipTrigger');
  const slipTriggerCount   = document.getElementById('slipTriggerCount');
  const slipDrawer         = document.getElementById('slipDrawer');
  const slipDrawerOverlay  = document.getElementById('slipDrawerOverlay');
  const drawerSelections   = document.getElementById('drawerSelections');
  const drawerFooter       = document.getElementById('drawerFooter');
  const drawerTotalOdds    = document.getElementById('drawerTotalOdds');
  const drawerStake        = document.getElementById('drawerStake');
  const drawerPotWin       = document.getElementById('drawerPotWin');

  /* ─────────────────────────────────────────────────────────────
   * Loading shield
   * ───────────────────────────────────────────────────────────── */
  const hideShield = () => {
    if (loadingShield) {
      loadingShield.style.display = 'none';
      loadingShield.classList.add('hidden');
    }
  };

  /* ─────────────────────────────────────────────────────────────
   * Topbar
   * ───────────────────────────────────────────────────────────── */
  const populateTopbar = (u) => {
    const ini = (u.full_name || u.email || '?')
      .trim().split(/\s+/).map((w) => w[0]).join('').toUpperCase().slice(0, 2);
    if (topbarAvatar)  topbarAvatar.textContent  = ini;
    if (topbarName)    topbarName.textContent    = u.full_name || u.email;
    if (topbarEmail)   topbarEmail.textContent   = u.email || '';
    if (topbarBalance) topbarBalance.textContent = `₦${money(u.balance)}`;
  };

  populateTopbar(user);

  const refreshBalance = async () => {
    try {
      const res  = await fetch(`${API_USER}/${user.id}`);
      const data = await res.json();
      if (data.success && data.user) {
        user = { ...user, ...data.user };
        saveUser(user);
        populateTopbar(user);
      }
    } catch (_) {}
  };

  refreshBalance();

  /* ─────────────────────────────────────────────────────────────
   * Bet mode: Single vs Accumulator
   * ───────────────────────────────────────────────────────────── */
  const applyModeToDOM = () => {
    const isAcca = betMode === 'acca';

    // Sync all mode tab buttons
    document.querySelectorAll('.slip-mode-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.mode === betMode);
    });

    // Desktop sections
    const sa = document.getElementById('slipAccaSection');
    const ss = document.getElementById('slipSingleSection');
    const so = document.getElementById('slipAccaOddsRow');
    if (sa) sa.hidden = !isAcca;
    if (ss) ss.hidden =  isAcca;
    if (so) so.hidden = !isAcca;

    // Drawer sections
    const da = document.getElementById('drawerAccaSection');
    const ds = document.getElementById('drawerSingleSection');
    const dor = document.getElementById('drawerAccaOddsRow');
    if (da)  da.hidden  = !isAcca;
    if (ds)  ds.hidden  =  isAcca;
    if (dor) dor.hidden = !isAcca;

    // Place Bet button labels
    const label = isAcca ? 'Place Bet' : 'Place All Bets';
    const pb  = document.getElementById('placeBetBtn');
    const dpb = document.getElementById('drawerPlaceBtn');
    if (pb  && !placing) pb.textContent  = label;
    if (dpb && !placing) dpb.textContent = label;
  };

  const switchBetMode = (mode) => {
    if (betMode === mode) return;
    betMode = mode;
    applyModeToDOM();

    // Clear acca stake when switching to single (and vice versa)
    if (mode === 'single') {
      if (stakeInput)  stakeInput.value  = '';
      if (drawerStake) drawerStake.value = '';
    }

    saveSlip();
    renderSlip();
  };

  /* ─────────────────────────────────────────────────────────────
   * Sport navigation
   * ───────────────────────────────────────────────────────────── */
  const SPORTS = [
    { key: 'All',        label: 'All Sports', icon: '🏟️' },
    { key: 'Football',   label: 'Football',   icon: '⚽' },
    { key: 'Basketball', label: 'Basketball', icon: '🏀' },
    { key: 'Tennis',     label: 'Tennis',     icon: '🎾' },
    { key: 'Cricket',    label: 'Cricket',    icon: '🏏' },
    { key: 'Volleyball', label: 'Volleyball', icon: '🏐' },
    { key: 'UFC',        label: 'UFC / MMA',  icon: '🥊' },
    { key: 'Formula 1',  label: 'Formula 1',  icon: '🏎️' },
    { key: 'eSports',    label: 'eSports',    icon: '🎮' },
    { key: 'Ice Hockey', label: 'Ice Hockey', icon: '🏒' },
    { key: 'Baseball',   label: 'Baseball',   icon: '⚾' },
  ];

  const buildSportNav = (counts = {}) => {
    if (!sportNavEl) return;
    sportNavEl.innerHTML =
      `<div class="sport-nav-head">Sports</div>` +
      SPORTS.map(({ key, label, icon }) => {
        const count = key === 'All' ? allMatches.length : (counts[key] || 0);
        return `
          <div class="sport-nav-item${key === activeSport ? ' active' : ''}" data-sport="${esc(key)}">
            <span class="sport-nav-icon">${icon}</span>
            <span>${esc(label)}</span>
            ${count ? `<span class="sport-nav-count">${count}</span>` : ''}
          </div>`;
      }).join('');

    if (sportMobileEl) {
      sportMobileEl.innerHTML = SPORTS.map(({ key, label, icon }) => {
        const count = key === 'All' ? allMatches.length : (counts[key] || 0);
        return `
          <button class="sport-pill-mobile${key === activeSport ? ' active' : ''}" data-sport="${esc(key)}">
            ${icon} ${esc(label)}
            ${count ? `<span style="opacity:.5;font-size:10px">(${count})</span>` : ''}
          </button>`;
      }).join('');
    }
  };

  const setSport = (sport) => {
    activeSport = sport;
    document.querySelectorAll('.sport-nav-item')
      .forEach((el) => el.classList.toggle('active', el.dataset.sport === sport));
    document.querySelectorAll('.sport-pill-mobile')
      .forEach((el) => el.classList.toggle('active', el.dataset.sport === sport));
    renderMatches();
  };

  /* ─────────────────────────────────────────────────────────────
   * Match tabs
   * ───────────────────────────────────────────────────────────── */
  const setTab = (tab) => {
    activeTab = tab;
    document.querySelectorAll('.match-tab')
      .forEach((el) => el.classList.toggle('active', el.dataset.tab === tab));
    renderMatches();
  };

  /* ─────────────────────────────────────────────────────────────
   * Skeleton placeholder
   * ───────────────────────────────────────────────────────────── */
  const showSkeleton = () => {
    if (!matchesContainer) return;
    matchesContainer.innerHTML = [1, 2, 3, 4, 5].map(() => `
      <div class="skel-card">
        <div class="skel-line" style="width:42%;height:10px;margin-bottom:13px"></div>
        <div style="display:flex;gap:12px;margin-bottom:12px">
          <div class="skel-line" style="flex:1;height:13px"></div>
          <div class="skel-line" style="width:24px;height:13px"></div>
          <div class="skel-line" style="flex:1;height:13px"></div>
        </div>
        <div style="display:flex;gap:6px">
          <div class="skel-line" style="flex:1;height:48px;border-radius:10px"></div>
          <div class="skel-line" style="flex:1;height:48px;border-radius:10px"></div>
          <div class="skel-line" style="flex:1;height:48px;border-radius:10px"></div>
        </div>
      </div>`).join('');
  };

  /* ─────────────────────────────────────────────────────────────
   * Match loading — API first, silent mock fallback
   * ───────────────────────────────────────────────────────────── */
  const processMatches = (matches) => {
    allMatches = matches;
    const live     = allMatches.filter((m) =>  m.live).length;
    const upcoming = allMatches.filter((m) => !m.live).length;
    if (liveCountEl)     liveCountEl.textContent     = live;
    if (upcomingCountEl) upcomingCountEl.textContent = upcoming;

    const counts = {};
    allMatches.forEach((m) => {
      const s = m.sport || 'Other';
      counts[s] = (counts[s] || 0) + 1;
    });

    try { buildSportNav(counts); } catch (e) { console.error('[buildSportNav]', e); }
    try { renderMatches();       } catch (e) { console.error('[renderMatches]', e); }
    if (apiErrorBar) apiErrorBar.classList.remove('visible');
  };

  const loadMockData = () =>
    fetch(MOCK_DATA_URL)
      .then((r) => { if (!r.ok) throw new Error(`Mock ${r.status}`); return r.json(); })
      .then((d) => {
        const matches = Array.isArray(d) ? d : (Array.isArray(d.matches) ? d.matches : []);
        processMatches(matches);
      });

  const loadMatches = (withSkeleton = false) => {
    if (withSkeleton) showSkeleton();
    if (refreshBtn) { refreshBtn.disabled = true; refreshBtn.classList.add('spinning'); }

    fetch(API_MATCHES)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => {
        const matches = Array.isArray(d.matches) ? d.matches
                      : Array.isArray(d.data)    ? d.data : [];
        if (!matches.length) throw new Error('empty');
        processMatches(matches);
      })
      .catch(() => {
        loadMockData().catch((err) => {
          console.error('[loadMatches] mock also failed:', err.message);
          if (apiErrorMsg) apiErrorMsg.textContent = 'Could not load matches. Please refresh.';
          if (apiErrorBar) apiErrorBar.classList.add('visible');
          if (matchesContainer) {
            matchesContainer.innerHTML = `
              <div class="no-matches">
                <div class="no-matches-icon">📡</div>
                <p>Could not load match data. Check your connection and try again.</p>
              </div>`;
          }
        });
      })
      .finally(() => {
        hideShield();
        if (refreshBtn) { refreshBtn.disabled = false; refreshBtn.classList.remove('spinning'); }
        if (matchCountEl) {
          matchCountEl.textContent =
            `${allMatches.length} match${allMatches.length !== 1 ? 'es' : ''} available`;
        }
      });
  };

  /* ─────────────────────────────────────────────────────────────
   * Match card helpers
   * ───────────────────────────────────────────────────────────── */
  const getOdds = (match) => {
    try {
      const raw = match.odds;
      if (Array.isArray(raw)) return raw;
      if (raw && typeof raw === 'object') {
        const h = Number(raw.home || raw.home_win || 0);
        const d = Number(raw.draw || 0);
        const a = Number(raw.away || raw.away_win || 0);
        return h ? (d ? [h, d, a] : [h, a]) : [];
      }
      if (typeof raw === 'string') {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }
      return [];
    } catch (_) { return []; }
  };

  const buildMatchOdds = (match, markets) => {
    const id = String(match.id);
    return markets
      .filter((m) => Number(m.odd) > 0)
      .map((m) => {
        const isSelected = selections.some(
          (s) => s.matchId === id && s.market === m.title
        );
        return `
          <button
            class="odd-btn${isSelected ? ' odd-selected' : ''}"
            data-match-id="${esc(id)}"
            data-league="${esc(cleanLeague(match.league))}"
            data-home="${esc(match.home)}"
            data-away="${esc(match.away)}"
            data-market="${esc(m.title)}"
            data-odd="${Number(m.odd).toFixed(2)}"
          >
            <span class="odd-label">${esc(m.label)}</span>
            <span class="odd-val">${Number(m.odd).toFixed(2)}</span>
          </button>`;
      }).join('');
  };

  const buildMatchCard = (match) => {
    const league   = cleanLeague(match.league);
    let   timeStr  = String(match.date_label || match.date || '');
    if (match.time_label || match.time)
      timeStr += (timeStr ? ' · ' : '') + (match.time_label || match.time);

    const odds    = getOdds(match);
    const sport   = (match.sport || '').toLowerCase();
    const isFoot  = sport === 'football' || sport === 'soccer';
    const id      = String(match.id);
    const isFaved = favourites.has(id);

    const scoreParts = (match.live && match.score) ? String(match.score).split(':') : [];
    const homeScore  = scoreParts[0] ?? '';
    const awayScore  = scoreParts[1] ?? '';
    const minute     = match.minute ? String(match.minute) : '';

    let markets;
    if (isFoot && odds.length >= 3) {
      markets = [
        { label: '1', title: 'Home Win', odd: odds[0] },
        { label: 'X', title: 'Draw',     odd: odds[1] },
        { label: '2', title: 'Away Win', odd: odds[2] },
      ];
    } else if (odds.length >= 2) {
      markets = [
        { label: '1', title: 'Home Win', odd: odds[0] },
        { label: '2', title: 'Away Win', odd: odds[1] },
      ];
    } else {
      markets = odds.map((o, i) => ({
        label: String(i + 1),
        title: i === 0 ? 'Home Win' : 'Away Win',
        odd: o,
      }));
    }

    return `
      <div class="match-card">
        <div class="mc-head">
          <span class="mc-league">${esc(league)}</span>
          <div class="mc-head-right">
            ${match.live
              ? `<span class="mc-live-badge"><span class="mc-live-dot"></span>LIVE${minute ? ` · <span class="mc-minute">${esc(minute)}</span>` : ''}</span>`
              : `<span class="mc-time">${esc(timeStr)}</span>`}
            <button
              class="mc-fav-btn${isFaved ? ' faved' : ''}"
              data-match-id="${esc(id)}"
              aria-label="${isFaved ? 'Remove from favourites' : 'Add to favourites'}"
              title="Favourite"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="${isFaved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="mc-teams">
          <div class="mc-team-row">
            <span class="mc-team-init">${teamInit(match.home)}</span>
            <span class="mc-team-name">${esc(match.home)}</span>
            ${homeScore !== '' ? `<span class="mc-live-score">${esc(homeScore)}</span>` : ''}
          </div>
          <div class="mc-team-row">
            <span class="mc-team-init">${teamInit(match.away)}</span>
            <span class="mc-team-name">${esc(match.away)}</span>
            ${awayScore !== '' ? `<span class="mc-live-score">${esc(awayScore)}</span>` : ''}
          </div>
        </div>

        ${buildMatchOdds(match, markets) ? `<div class="mc-odds">${buildMatchOdds(match, markets)}</div>` : ''}
      </div>`;
  };

  /* ─────────────────────────────────────────────────────────────
   * Match list renderer
   * ───────────────────────────────────────────────────────────── */
  const renderMatches = () => {
    if (!matchesContainer) return;

    let filtered = activeSport === 'All'
      ? [...allMatches]
      : allMatches.filter((m) => m.sport === activeSport);

    if      (activeTab === 'live')     filtered = filtered.filter((m) =>  m.live);
    else if (activeTab === 'upcoming') filtered = filtered.filter((m) => !m.live);

    if (!filtered.length) {
      matchesContainer.innerHTML = `
        <div class="no-matches">
          <div class="no-matches-icon">${activeSport === 'All' ? '📡' : SPORTS.find((s) => s.key === activeSport)?.icon || '🎯'}</div>
          <p>No${activeSport !== 'All' ? ` ${activeSport}` : ''} matches available right now.</p>
        </div>`;
      return;
    }

    const groups = {};
    filtered.forEach((m) => {
      const s  = m.sport || 'Other';
      const lg = String(m.league || '').replace(/^[^\wÀ-ɏ]+/, '').trim() || 'Other';
      if (!groups[s])     groups[s]     = {};
      if (!groups[s][lg]) groups[s][lg] = [];
      groups[s][lg].push(m);
    });

    const sportOrder   = SPORTS.map((s) => s.key);
    const sortedSports = Object.keys(groups).sort((a, b) => {
      const ai = sportOrder.indexOf(a);
      const bi = sportOrder.indexOf(b);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });

    let html = '';
    sortedSports.forEach((sport) => {
      const sportMeta = SPORTS.find((s) => s.key === sport);
      html += `
        <div class="sport-group">
          <div class="sport-group-header">
            <span class="sport-group-icon">${sportMeta?.icon || '🏆'}</span>
            <span class="sport-group-name">${esc(sport)}</span>
            <span class="sport-group-count">${Object.values(groups[sport]).flat().length} matches</span>
          </div>`;

      Object.keys(groups[sport]).forEach((lg) => {
        const liveInLeague = groups[sport][lg].filter((m) => m.live).length;
        html += `
          <div class="league-divider">
            ${esc(lg)}
            ${liveInLeague ? `<span class="league-live-count">${liveInLeague} LIVE</span>` : ''}
          </div>
          <div class="matches-grid">`;
        groups[sport][lg].forEach((m) => { html += buildMatchCard(m); });
        html += `</div>`;
      });

      html += `</div>`;
    });

    matchesContainer.innerHTML = html;
  };

  /* ─────────────────────────────────────────────────────────────
   * BET SLIP — Core calculations
   * ───────────────────────────────────────────────────────────── */
  const calcAccaOdds = () => selections.reduce((acc, s) => acc * s.odd, 1);

  const calcSingleTotals = () => {
    let staked = 0;
    let win    = 0;
    selections.forEach((s) => {
      const st = parseFloat(s.stake || 0);
      if (st > 0) { staked += st; win += st * s.odd; }
    });
    return { staked, win };
  };

  /* ─────────────────────────────────────────────────────────────
   * BET SLIP — Slot state
   * ───────────────────────────────────────────────────────────── */
  const syncPlaceBtnState = () => {
    let enabled;
    if (betMode === 'acca') {
      const stake = parseFloat(stakeInput?.value ?? '') || 0;
      enabled = selections.length > 0 && stake > 0;
    } else {
      enabled = selections.some((s) => parseFloat(s.stake || 0) >= 100);
    }
    const pb  = document.getElementById('placeBetBtn');
    const dpb = document.getElementById('drawerPlaceBtn');
    if (pb)  pb.disabled  = !enabled;
    if (dpb) dpb.disabled = !enabled;
  };

  const setPlacingState = (isPlacing) => {
    const label = isPlacing
      ? '<span class="btn-spinner"></span>Placing…'
      : (betMode === 'single' ? 'Place All Bets' : 'Place Bet');
    const pb  = document.getElementById('placeBetBtn');
    const dpb = document.getElementById('drawerPlaceBtn');
    if (pb)  { pb.disabled  = isPlacing; pb.innerHTML  = label; }
    if (dpb) { dpb.disabled = isPlacing; dpb.innerHTML = label; }
  };

  /* ─────────────────────────────────────────────────────────────
   * BET SLIP — Accumulator win display update
   * ───────────────────────────────────────────────────────────── */
  const updateAccaWinDisplay = () => {
    const totalOdds = calcAccaOdds();
    const stake     = parseFloat(stakeInput?.value ?? '') || 0;
    const potWin    = stake > 0 ? stake * totalOdds : 0;

    if (totalOddsEl)     totalOddsEl.textContent     = totalOdds.toFixed(2);
    if (drawerTotalOdds) drawerTotalOdds.textContent = totalOdds.toFixed(2);

    const flash = (el) => {
      if (!el) return;
      el.textContent = `₦${money(potWin)}`;
      el.classList.remove('win-updated');
      void el.offsetWidth;
      el.classList.add('win-updated');
    };
    flash(potentialWinEl);
    flash(drawerPotWin);
    syncPlaceBtnState();
  };

  /* ─────────────────────────────────────────────────────────────
   * BET SLIP — Single mode totals update (no re-render)
   * ───────────────────────────────────────────────────────────── */
  const updateSingleTotals = () => {
    const { staked, win } = calcSingleTotals();

    const els = [
      ['singleTotalStaked', `₦${money(staked)}`],
      ['drawerSingleTotalStaked', `₦${money(staked)}`],
      ['singleTotalWin', `₦${money(win)}`],
      ['drawerSingleTotalWin', `₦${money(win)}`],
    ];
    els.forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    });

    syncPlaceBtnState();
  };

  /* ─────────────────────────────────────────────────────────────
   * BET SLIP — Renderer
   * ───────────────────────────────────────────────────────────── */
  const renderSlip = () => {
    const count = selections.length;

    // Counters
    if (slipCount)        slipCount.textContent        = count;
    if (slipTriggerCount) slipTriggerCount.textContent = count;
    if (slipClearBtn)     slipClearBtn.hidden           = count === 0;
    if (selCountEl)       selCountEl.textContent        = count;
    if (slipTrigger)      slipTrigger.classList.toggle('has-bets', count > 0);

    if (count === 0) {
      const emptyHtml = `
        <div class="slip-empty">
          <div class="slip-empty-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
              <rect x="9" y="3" width="6" height="4" rx="2"/>
              <path d="M9 12h6M9 16h4"/>
            </svg>
          </div>
          <p>Bet slip is empty</p>
          <small>Click any odds to add a selection</small>
        </div>`;
      if (slipSelections)   slipSelections.innerHTML   = emptyHtml;
      if (drawerSelections) drawerSelections.innerHTML = emptyHtml;
      if (slipFooter)       slipFooter.hidden          = true;
      if (drawerFooter)     drawerFooter.hidden        = true;
      return;
    }

    // Build selection cards
    const selHtml = selections.map((s, idx) => {
      const singleStake = parseFloat(s.stake || 0);
      const singleWin   = singleStake > 0 ? singleStake * s.odd : 0;

      return `
        <div class="slip-sel" id="sel-${idx}">
          <div class="slip-sel-top">
            <span class="slip-sel-league">${esc(s.league)}</span>
            <button class="slip-sel-remove" data-idx="${idx}" aria-label="Remove selection">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="M18 6 6 18M6 6l12 12"/>
              </svg>
            </button>
          </div>
          <div class="slip-sel-match">${esc(s.home)} <span>vs</span> ${esc(s.away)}</div>
          <div class="slip-sel-foot">
            <span class="slip-sel-market">${esc(s.market)}</span>
            <span class="slip-sel-odd">${s.odd.toFixed(2)}</span>
          </div>
          ${betMode === 'single' ? `
          <div class="slip-sel-stake-row">
            <div class="slip-mini-wrap">
              <span class="slip-mini-sym">₦</span>
              <input
                class="slip-mini-stake"
                type="number"
                data-idx="${idx}"
                placeholder="Enter stake"
                value="${esc(s.stake || '')}"
                min="100"
                step="100"
                autocomplete="off"
              >
            </div>
            <span class="slip-mini-win" data-idx="${idx}">${singleWin > 0 ? `Win: <strong>₦${money(singleWin)}</strong>` : ''}</span>
          </div>` : ''}
        </div>`;
    }).join('');

    if (slipSelections)   slipSelections.innerHTML   = selHtml;
    if (drawerSelections) drawerSelections.innerHTML = selHtml;

    if (slipFooter)   slipFooter.hidden   = false;
    if (drawerFooter) drawerFooter.hidden = false;

    if (betMode === 'acca') {
      updateAccaWinDisplay();
    } else {
      updateSingleTotals();
    }

    applyModeToDOM();
    syncPlaceBtnState();
  };

  /* ─────────────────────────────────────────────────────────────
   * BET SLIP — Handle odd button click (add / toggle / replace)
   * ───────────────────────────────────────────────────────────── */
  const handleOddClick = (e) => {
    const btn = e.target.closest('.odd-btn');
    if (!btn) return;

    const matchId = btn.dataset.matchId;
    const league  = btn.dataset.league;
    const home    = btn.dataset.home;
    const away    = btn.dataset.away;
    const market  = btn.dataset.market;
    const odd     = parseFloat(btn.dataset.odd);

    const existIdx = selections.findIndex((s) => s.matchId === matchId);

    if (existIdx !== -1) {
      if (selections[existIdx].market === market) {
        // Same market clicked again — remove (toggle off)
        selections.splice(existIdx, 1);
      } else {
        // Different market on same match — replace, preserve Single stake
        selections[existIdx] = {
          ...selections[existIdx],
          market, odd,
        };
      }
    } else {
      selections.push({ matchId, league, home, away, market, odd, stake: '' });
    }

    // Sync odd-selected class across all visible odd buttons
    document.querySelectorAll('.odd-btn').forEach((b) => {
      const active = selections.some(
        (s) => s.matchId === b.dataset.matchId && s.market === b.dataset.market
      );
      b.classList.toggle('odd-selected', active);
    });

    saveSlip();
    renderSlip();
  };

  /* ─────────────────────────────────────────────────────────────
   * BET SLIP — Remove single selection
   * ───────────────────────────────────────────────────────────── */
  const removeSelection = (idx) => {
    document.querySelectorAll(`#sel-${idx}`)
      .forEach((card) => card.classList.add('removing'));

    setTimeout(() => {
      selections.splice(idx, 1);
      document.querySelectorAll('.odd-btn').forEach((b) => {
        const active = selections.some(
          (s) => s.matchId === b.dataset.matchId && s.market === b.dataset.market
        );
        b.classList.toggle('odd-selected', active);
      });
      saveSlip();
      renderSlip();
    }, 200);
  };

  /* ─────────────────────────────────────────────────────────────
   * BET SLIP — Clear all
   * ───────────────────────────────────────────────────────────── */
  const clearSlip = () => {
    selections = [];
    document.querySelectorAll('.odd-btn.odd-selected')
      .forEach((b) => b.classList.remove('odd-selected'));
    if (stakeInput)  stakeInput.value  = '';
    if (drawerStake) drawerStake.value = '';
    const se = document.getElementById('slipError');
    const de = document.getElementById('drawerError');
    if (se) se.textContent = '';
    if (de) de.textContent = '';
    localStorage.removeItem(SLIP_STORAGE);
    renderSlip();
  };

  /* ─────────────────────────────────────────────────────────────
   * BET SLIP — Save bet to history
   * ───────────────────────────────────────────────────────────── */
  const saveBetToHistory = ({ ref, stakeVal, totalOdds, potWin, betSelections }) => {
    try {
      const key      = 'betHistory';
      const now      = new Date();
      const betId    = ref || ('BP' + Date.now());
      const existing = JSON.parse(localStorage.getItem(key) || '[]');
      existing.unshift({
        betId, ref, stake: stakeVal, totalOdds, potentialWin: potWin,
        status: 'Pending',
        date:   now.toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' }),
        time:   now.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        created_at: now.toISOString(),
        selections: betSelections,
        id: betId, total_odds: totalOdds, potential_win: potWin, actual_win: 0, result: 'Pending',
      });
      localStorage.setItem(key, JSON.stringify(existing.slice(0, 200)));
    } catch (_) {}
  };

  /* ─────────────────────────────────────────────────────────────
   * BET SLIP — Place bet: Accumulator
   * ───────────────────────────────────────────────────────────── */
  const placeAccaBet = async () => {
    user = getUser();
    if (!user?.id) { window.location.href = 'login.html'; return; }

    const stakeVal  = parseFloat(stakeInput?.value ?? '') || 0;
    const totalOdds = calcAccaOdds();
    const potWin    = parseFloat((stakeVal * totalOdds).toFixed(2));

    let errMsg = '';
    if      (!selections.length)      errMsg = 'Add at least one selection first.';
    else if (stakeVal <= 0)           errMsg = 'Enter a valid stake amount.';
    else if (stakeVal < 100)          errMsg = 'Minimum stake is ₦100.';
    else if (stakeVal > user.balance) errMsg = `Insufficient balance. Available: ₦${money(user.balance)}.`;

    const se = document.getElementById('slipError');
    const de = document.getElementById('drawerError');
    if (errMsg) {
      if (se) se.textContent = errMsg;
      if (de) de.textContent = errMsg;
      return;
    }
    if (se) se.textContent = '';
    if (de) de.textContent = '';

    placing = true;
    setPlacingState(true);

    const token        = localStorage.getItem('token') || localStorage.getItem('authToken') || '';
    const betSels      = selections.map(({ matchId, home, away, league, market, odd }) => ({
      match_id: matchId, home, away, league, market, odd,
    }));

    try {
      const res = await fetch(API_BETS, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          userId: user.id, stake: stakeVal, totalOdds, potentialWin: potWin,
          betType: 'acca', selections: betSels,
        }),
      });

      if (res.status === 401) { window.location.href = 'login.html'; return; }
      const data = await res.json();

      if (data.success) {
        user.balance = typeof data.balance === 'number'
          ? data.balance : Math.max(0, user.balance - stakeVal);
        saveUser(user);
        populateTopbar(user);
        refreshBalance();
        saveBetToHistory({ ref: data.ref, stakeVal, totalOdds, potWin, betSelections: betSels });
        showSlipSuccess(data.ref, stakeVal, potWin);
        showToast('Bet placed!', `Ref: ${data.ref} · Win: ₦${money(potWin)}`);
        selections = [];
        localStorage.removeItem(SLIP_STORAGE);
        document.querySelectorAll('.odd-btn.odd-selected')
          .forEach((b) => b.classList.remove('odd-selected'));
        if (stakeInput)  stakeInput.value  = '';
        if (drawerStake) drawerStake.value = '';
        clearTimeout(redirectTimer);
        redirectTimer = setTimeout(() => { window.location.href = 'history.html'; }, 2000);
        try {
          const bc = new BroadcastChannel('betpro_channel');
          bc.postMessage({ type: 'BET_PLACED', ref: data.ref });
          bc.close();
        } catch (_) {}
      } else {
        const msg = data.message || data.error || 'Could not place bet. Please try again.';
        if (se) se.textContent = msg;
        if (de) de.textContent = msg;
      }
    } catch (err) {
      const msg = err.message?.toLowerCase().includes('failed to fetch')
        ? 'Cannot reach the server. Make sure the backend is running.'
        : 'Something went wrong. Please try again.';
      if (se) se.textContent = msg;
      if (de) de.textContent = msg;
    } finally {
      placing = false;
      setPlacingState(false);
      syncPlaceBtnState();
    }
  };

  /* ─────────────────────────────────────────────────────────────
   * BET SLIP — Place bet: Single (one API call per selection)
   * ───────────────────────────────────────────────────────────── */
  const placeSingleBets = async () => {
    user = getUser();
    if (!user?.id) { window.location.href = 'login.html'; return; }

    const se = document.getElementById('slipError');
    const de = document.getElementById('drawerError');
    if (se) se.textContent = '';
    if (de) de.textContent = '';

    const validSels = selections.filter((s) => parseFloat(s.stake || 0) >= 100);

    if (!validSels.length) {
      const msg = 'Enter a stake (min ₦100) on at least one selection.';
      if (se) se.textContent = msg;
      if (de) de.textContent = msg;
      return;
    }

    const totalRequired = validSels.reduce((acc, s) => acc + parseFloat(s.stake), 0);
    if (totalRequired > user.balance) {
      const msg = `Insufficient balance. You need ₦${money(totalRequired)} but have ₦${money(user.balance)}.`;
      if (se) se.textContent = msg;
      if (de) de.textContent = msg;
      return;
    }

    placing = true;
    setPlacingState(true);

    const token      = localStorage.getItem('token') || localStorage.getItem('authToken') || '';
    let   succeeded  = 0;
    let   totalStaked = 0;
    let   totalPotWin = 0;
    const errors     = [];

    for (const s of validSels) {
      const stakeVal = parseFloat(s.stake);
      const potWin   = parseFloat((stakeVal * s.odd).toFixed(2));
      const betSel   = [{ match_id: s.matchId, home: s.home, away: s.away, league: s.league, market: s.market, odd: s.odd }];

      try {
        const res = await fetch(API_BETS, {
          method:  'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            userId: user.id, stake: stakeVal, totalOdds: s.odd,
            potentialWin: potWin, betType: 'single', selections: betSel,
          }),
        });

        if (res.status === 401) { window.location.href = 'login.html'; return; }
        const data = await res.json();

        if (data.success) {
          succeeded++;
          totalStaked += stakeVal;
          totalPotWin += potWin;
          user.balance = typeof data.balance === 'number'
            ? data.balance : Math.max(0, user.balance - stakeVal);
          saveBetToHistory({ ref: data.ref, stakeVal, totalOdds: s.odd, potWin, betSelections: betSel });
        } else {
          errors.push(data.message || `Bet on ${s.home} vs ${s.away} failed`);
        }
      } catch (err) {
        const msg = err.message?.toLowerCase().includes('failed to fetch')
          ? 'Server unreachable' : `Error on ${s.home} vs ${s.away}`;
        errors.push(msg);
      }
    }

    placing = false;
    setPlacingState(false);

    if (succeeded > 0) {
      saveUser(user);
      populateTopbar(user);
      refreshBalance();
      const label = `${succeeded} single bet${succeeded > 1 ? 's' : ''} placed`;
      showToast(label, `Staked: ₦${money(totalStaked)} · Potential win: ₦${money(totalPotWin)}`);
      showSlipSuccess(label, totalStaked, totalPotWin);
      selections = [];
      localStorage.removeItem(SLIP_STORAGE);
      document.querySelectorAll('.odd-btn.odd-selected')
        .forEach((b) => b.classList.remove('odd-selected'));
      clearTimeout(redirectTimer);
      redirectTimer = setTimeout(() => { window.location.href = 'history.html'; }, 2000);
      try {
        const bc = new BroadcastChannel('betpro_channel');
        bc.postMessage({ type: 'BET_PLACED' });
        bc.close();
      } catch (_) {}
    } else if (errors.length) {
      if (se) se.textContent = errors[0];
      if (de) de.textContent = errors[0];
      syncPlaceBtnState();
    }
  };

  /* ─────────────────────────────────────────────────────────────
   * BET SLIP — Entry point for Place Bet button
   * ───────────────────────────────────────────────────────────── */
  const placeBet = () => {
    if (placing) return;
    if (betMode === 'single') placeSingleBets();
    else                      placeAccaBet();
  };

  /* ─────────────────────────────────────────────────────────────
   * BET SLIP — Success state
   * ───────────────────────────────────────────────────────────── */
  const showSlipSuccess = (ref, stake, potWin) => {
    const html = `
      <div class="slip-success">
        <div class="slip-success-icon">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2">
            <path d="M20 6 9 17l-5-5"/>
          </svg>
        </div>
        <h3>Bet Placed!</h3>
        <p>Staked: <strong>₦${money(stake)}</strong><br>
           Potential win: <strong>₦${money(potWin)}</strong></p>
        <p class="ref">${esc(String(ref))}</p>
        <div class="slip-success-actions">
          <a class="slip-history-btn" href="history.html">View History</a>
          <button class="slip-new-btn" id="newBetBtn">+ New Bet</button>
        </div>
        <p class="slip-redirect-hint">Redirecting in 2s…</p>
      </div>`;

    if (slipSelections)   slipSelections.innerHTML   = html;
    if (drawerSelections) drawerSelections.innerHTML = html;
    if (slipFooter)       slipFooter.hidden          = true;
    if (drawerFooter)     drawerFooter.hidden        = true;
    if (slipClearBtn)     slipClearBtn.hidden        = true;
    if (slipCount)        slipCount.textContent      = '0';
    if (slipTrigger)      slipTrigger.classList.remove('has-bets');

    document.querySelectorAll('#newBetBtn').forEach((btn) => {
      btn.addEventListener('click', () => {
        clearTimeout(redirectTimer);
        renderSlip();
        closeMobileDrawer();
      });
    });
  };

  /* ─────────────────────────────────────────────────────────────
   * Toast notification
   * ───────────────────────────────────────────────────────────── */
  const showToast = (title, sub) => {
    const toast = document.createElement('div');
    toast.className = 'sp-toast';
    toast.innerHTML = `
      <div class="sp-toast-icon">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2.2">
          <path d="M20 6 9 17l-5-5"/>
        </svg>
      </div>
      <div class="sp-toast-body">
        <span class="sp-toast-title">${esc(title)}</span>
        <span class="sp-toast-sub">${esc(sub)}</span>
      </div>
      <div class="sp-toast-progress"></div>`;
    document.body.appendChild(toast);
    const dismiss = () => {
      toast.classList.add('toast-out');
      setTimeout(() => toast.parentNode && toast.remove(), 280);
    };
    toast.addEventListener('click', dismiss);
    setTimeout(dismiss, 4200);
  };

  /* ─────────────────────────────────────────────────────────────
   * Mobile drawer
   * ───────────────────────────────────────────────────────────── */
  const openMobileDrawer = () => {
    slipDrawer?.classList.add('open');
    slipDrawerOverlay?.classList.add('visible');
    document.body.style.overflow = 'hidden';
  };

  const closeMobileDrawer = () => {
    slipDrawer?.classList.remove('open');
    slipDrawerOverlay?.classList.remove('visible');
    document.body.style.overflow = '';
  };

  /* ─────────────────────────────────────────────────────────────
   * Single-mode: per-selection stake input handler
   * Shared by desktop and mobile — updates selections[idx].stake
   * and syncs the same idx across both containers without re-render.
   * ───────────────────────────────────────────────────────────── */
  const handleMiniStakeInput = (e) => {
    const input = e.target.closest('.slip-mini-stake');
    if (!input) return;

    const idx = Number(input.dataset.idx);
    if (!selections[idx]) return;

    const val = input.value;
    selections[idx].stake = val;

    // Sync value to all other .slip-mini-stake[data-idx="N"] (desktop ↔ mobile)
    document.querySelectorAll(`.slip-mini-stake[data-idx="${idx}"]`).forEach((el) => {
      if (el !== input) el.value = val;
    });

    // Update per-card win display without full re-render (preserves focus)
    const singleWin = parseFloat(val || 0) * selections[idx].odd;
    document.querySelectorAll(`.slip-mini-win[data-idx="${idx}"]`).forEach((el) => {
      el.innerHTML = singleWin > 0 ? `Win: <strong>₦${money(singleWin)}</strong>` : '';
    });

    updateSingleTotals();
    saveSlip();
  };

  /* ─────────────────────────────────────────────────────────────
   * Event listeners
   * ───────────────────────────────────────────────────────────── */
  const setupEvents = () => {

    // ── Match cards: odd buttons ──
    matchesContainer?.addEventListener('click', handleOddClick);

    // ── Match cards: favourite buttons ──
    matchesContainer?.addEventListener('click', (e) => {
      const btn = e.target.closest('.mc-fav-btn');
      if (btn) toggleFavourite(btn.dataset.matchId);
    });

    // ── Bet mode tabs (desktop + mobile drawer) ──
    document.addEventListener('click', (e) => {
      const tab = e.target.closest('.slip-mode-tab');
      if (tab && tab.dataset.mode) switchBetMode(tab.dataset.mode);
    });

    // ── Desktop slip: remove selection ──
    slipSelections?.addEventListener('click', (e) => {
      const btn = e.target.closest('.slip-sel-remove');
      if (btn) removeSelection(Number(btn.dataset.idx));
    });

    // ── Desktop slip: single-mode mini stake input ──
    slipSelections?.addEventListener('input', handleMiniStakeInput);

    // ── Desktop acca stake input ──
    stakeInput?.addEventListener('input', function () {
      if (parseFloat(this.value) < 0) this.value = '';
      if (drawerStake) drawerStake.value = this.value;
      document.querySelectorAll('.slip-preset').forEach((b) => b.classList.remove('preset-active'));
      updateAccaWinDisplay();
      const se = document.getElementById('slipError');
      if (se) se.textContent = '';
    });

    // ── Desktop: Place Bet & Clear ──
    document.getElementById('placeBetBtn')?.addEventListener('click', placeBet);
    document.getElementById('slipBtnClear')?.addEventListener('click', clearSlip);
    document.getElementById('slipClearBtn')?.addEventListener('click', clearSlip);

    // ── Stake presets (both containers) ──
    document.querySelectorAll('.slip-preset').forEach((btn) => {
      btn.addEventListener('click', function () {
        const val = this.dataset.val;
        if (stakeInput)  stakeInput.value  = val;
        if (drawerStake) drawerStake.value = val;
        document.querySelectorAll('.slip-preset').forEach((b) => b.classList.remove('preset-active'));
        this.classList.add('preset-active');
        const se = document.getElementById('slipError');
        const de = document.getElementById('drawerError');
        if (se) se.textContent = '';
        if (de) de.textContent = '';
        updateAccaWinDisplay();
        saveSlip();
      });
    });

    // ── Mobile trigger + overlay ──
    slipTrigger?.addEventListener('click', openMobileDrawer);
    slipDrawerOverlay?.addEventListener('click', closeMobileDrawer);

    // ── Mobile drawer: remove selection ──
    drawerSelections?.addEventListener('click', (e) => {
      const btn = e.target.closest('.slip-sel-remove');
      if (btn) removeSelection(Number(btn.dataset.idx));
    });

    // ── Mobile drawer: single-mode mini stake input ──
    drawerSelections?.addEventListener('input', handleMiniStakeInput);

    // ── Mobile acca stake input ──
    drawerStake?.addEventListener('input', function () {
      if (parseFloat(this.value) < 0) this.value = '';
      if (stakeInput) stakeInput.value = this.value;
      updateAccaWinDisplay();
      const de = document.getElementById('drawerError');
      if (de) de.textContent = '';
    });

    // ── Mobile: Place Bet & Clear ──
    document.getElementById('drawerPlaceBtn')?.addEventListener('click', placeBet);
    document.getElementById('drawerClearBtn')?.addEventListener('click', () => {
      clearSlip(); closeMobileDrawer();
    });

    // ── Sport nav (desktop sidebar) ──
    sportNavEl?.addEventListener('click', (e) => {
      const item = e.target.closest('.sport-nav-item');
      if (item) setSport(item.dataset.sport);
    });

    // ── Sport nav (mobile pill strip) ──
    sportMobileEl?.addEventListener('click', (e) => {
      const pill = e.target.closest('.sport-pill-mobile');
      if (pill) setSport(pill.dataset.sport);
    });

    // ── Match tabs ──
    document.querySelectorAll('.match-tab')
      .forEach((tab) => tab.addEventListener('click', function () { setTab(this.dataset.tab); }));

    // ── Refresh ──
    refreshBtn?.addEventListener('click', () => loadMatches(false));

    // ── Sidebar logout ──
    document.getElementById('sidebarLogout')?.addEventListener('click', logout);

    // ── Mobile hamburger ──
    document.getElementById('menuToggle')?.addEventListener('click', () => {
      const sb = document.querySelector('.sidebar');
      if (sb) sb.style.display = sb.style.display === 'flex' ? '' : 'flex';
    });
  };

  /* ─────────────────────────────────────────────────────────────
   * Initialise
   * ───────────────────────────────────────────────────────────── */
  setupEvents();
  loadSlip();      // Restore saved bet slip (sets betMode + selections + renders)
  loadMatches(true);

})();
