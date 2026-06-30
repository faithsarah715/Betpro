/**
 * BETPRO Personalization Engine
 * Manages: preferences, favorites, recommendations, trending, news, notifications
 * Singleton: window.Personalization
 */
'use strict';

window.Personalization = (() => {
  const API   = 'http://127.0.0.1:3000/api/personalization';
  const STORE = 'betproPrefs';    /* localStorage key */
  const FAV_KEY = 'betproFavs';

  /* ── Default prefs ──────────────────────────────────────────────── */
  const DEFAULT_PREFS = {
    favorite_sports:  [],
    favorite_leagues: [],
    favorite_teams:   [],
    favorite_markets: ['1X2', 'Over/Under 2.5', 'BTTS'],
    notif_settings: {
      fav_team_live: true,
      fav_team_goal: true,
      odds_change:   false,
      promotions:    true,
      bet_settled:   true,
    },
  };

  let _prefs   = { ...DEFAULT_PREFS };
  let _favs    = [];       /* { id, type, item_id, item_name, item_sport, notify } */
  let _recs    = [];
  let _trending = {};
  let _news    = [];
  let _listeners = {};
  let _synced  = false;

  /* ── Event bus ──────────────────────────────────────────────────── */
  function _on(event, fn) {
    (_listeners[event] = _listeners[event] || []).push(fn);
  }
  function _emit(event, data) {
    (_listeners[event] || []).forEach(fn => fn(data));
  }

  /* ── Auth helpers ────────────────────────────────────────────────── */
  function _token() {
    return localStorage.getItem('token') || localStorage.getItem('authToken') || '';
  }
  function _user() {
    try { return JSON.parse(localStorage.getItem('betproUser') || localStorage.getItem('user') || 'null'); }
    catch { return null; }
  }
  function _authHeaders() {
    const t = _token();
    return { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) };
  }
  function _isLoggedIn() { return !!_token() && !!_user(); }

  /* ── Local cache ─────────────────────────────────────────────────── */
  function _loadLocal() {
    try {
      const raw  = localStorage.getItem(STORE);
      if (raw) _prefs = { ...DEFAULT_PREFS, ...JSON.parse(raw) };
      const fraw = localStorage.getItem(FAV_KEY);
      if (fraw) _favs = JSON.parse(fraw);
    } catch { /* ignore */ }
  }

  function _saveLocal() {
    try {
      localStorage.setItem(STORE,   JSON.stringify(_prefs));
      localStorage.setItem(FAV_KEY, JSON.stringify(_favs));
    } catch { /* ignore */ }
  }

  /* ── Backend sync ────────────────────────────────────────────────── */
  async function _syncFromBackend() {
    if (!_isLoggedIn()) return;
    try {
      const [prefRes, favRes] = await Promise.all([
        fetch(`${API}/preferences`, { headers: _authHeaders() }),
        fetch(`${API}/favorites`,   { headers: _authHeaders() }),
      ]);
      if (prefRes.ok) {
        const { data } = await prefRes.json();
        _prefs = { ...DEFAULT_PREFS, ...data };
      }
      if (favRes.ok) {
        const { data } = await favRes.json();
        _favs = data;
      }
      _saveLocal();
      _synced = true;
      _emit('prefs:loaded', _prefs);
      _emit('favs:loaded',  _favs);
    } catch { /* offline fallback to localStorage */ }
  }

  async function _syncPrefsToBackend() {
    if (!_isLoggedIn()) return;
    try {
      await fetch(`${API}/preferences`, {
        method:'PUT', headers: _authHeaders(),
        body: JSON.stringify(_prefs),
      });
    } catch { /* offline — already saved locally */ }
  }

  /* ── Recommendations ─────────────────────────────────────────────── */
  async function _loadRecommendations() {
    try {
      const res = await fetch(`${API}/recommendations`, { headers: _authHeaders() });
      if (!res.ok) throw new Error();
      const { data } = await res.json();
      _recs = data;
      _emit('recs:loaded', _recs);
    } catch {
      _recs = _localRecommendations();
      _emit('recs:loaded', _recs);
    }
  }

  function _localRecommendations() {
    /* Personalise locally based on favorite sports/teams */
    const seed = (_favs.length + _prefs.favorite_teams.length) % 3;
    const all = [
      { id:'r1', home:'Manchester City',  away:'Arsenal',    league:'Premier League',   flag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', status:'LIVE', minute:67, home_score:2, away_score:1, reason:'Your teams', odds:{ h:1.65, d:3.60, a:5.20 } },
      { id:'r2', home:'Real Madrid',      away:'Barcelona',  league:'La Liga',          flag:'🇪🇸', status:'LIVE', minute:34, home_score:1, away_score:1, reason:'El Clásico', odds:{ h:1.90, d:3.40, a:4.10 } },
      { id:'r3', home:'PSG',              away:'Inter Milan',league:'Champions League', flag:'🏆', status:'Upcoming', kickoff:'20:00', reason:'UCL tonight', odds:{ h:2.10, d:3.30, a:3.60 } },
      { id:'r4', home:'Bayern Munich',    away:'Dortmund',   league:'Bundesliga',       flag:'🇩🇪', status:'Upcoming', kickoff:'18:30', reason:'Trending',  odds:{ h:1.75, d:3.70, a:4.50 } },
      { id:'r5', home:'LA Lakers',        away:'Celtics',    league:'NBA',              flag:'🏀', status:'LIVE', home_score:78, away_score:82, reason:'Trending', odds:{ h:1.95, a:1.85 } },
      { id:'r6', home:'Djokovic',         away:'Alcaraz',    league:'Roland Garros',    flag:'🎾', status:'Upcoming', kickoff:'14:00', reason:'Top seeds', odds:{ h:1.55, a:2.50 } },
    ];
    return [...all.slice(seed), ...all.slice(0, seed)].slice(0, 5);
  }

  /* ── Trending ────────────────────────────────────────────────────── */
  async function _loadTrending() {
    try {
      const res = await fetch(`${API}/trending`);
      if (!res.ok) throw new Error();
      const { data } = await res.json();
      _trending = data;
      _emit('trending:loaded', _trending);
    } catch {
      _emit('trending:loaded', _trending);
    }
  }

  /* ── News ────────────────────────────────────────────────────────── */
  async function _loadNews(sport = 'all') {
    try {
      const url  = `${API}/news?sport=${sport}&limit=15`;
      const res  = await fetch(url);
      const { data } = await res.json();
      _news = data;
      _emit('news:loaded', { sport, data: _news });
    } catch {
      _emit('news:loaded', { sport, data: [] });
    }
  }

  /* ── Viewed tracking ─────────────────────────────────────────────── */
  function _trackView(matchId, matchData) {
    /* Save to local history */
    let views = [];
    try { views = JSON.parse(localStorage.getItem('betproViewed') || '[]'); } catch {}
    views = views.filter(v => v.match_id !== matchId);
    views.unshift({ match_id: matchId, match_data: matchData, viewed_at: Date.now() });
    if (views.length > 20) views = views.slice(0, 20);
    localStorage.setItem('betproViewed', JSON.stringify(views));
    /* Sync to backend */
    if (_isLoggedIn()) {
      fetch(`${API}/viewed`, {
        method:'POST', headers: _authHeaders(),
        body: JSON.stringify({ match_id: matchId, match_data: matchData }),
      }).catch(() => {});
    }
  }

  function _getRecentlyViewed() {
    try { return JSON.parse(localStorage.getItem('betproViewed') || '[]').slice(0, 5); }
    catch { return []; }
  }

  /* ── Favorites CRUD ──────────────────────────────────────────────── */
  function _isFav(itemId) {
    return _favs.some(f => f.item_id === itemId);
  }

  async function _addFav(item) {
    /* item: { type, item_id, item_name, item_sport, item_meta } */
    if (_isFav(item.item_id)) return;
    const local = { ...item, id: `local-${Date.now()}`, notify: true, created_at: new Date().toISOString() };
    _favs.unshift(local);
    _saveLocal();
    _emit('favs:updated', _favs);
    _emit('fav:added', local);
    _showNotif(`Following ${item.item_name}`, `You\'ll get alerts for ${item.item_name}`, '❤️');
    if (_isLoggedIn()) {
      try {
        const res = await fetch(`${API}/favorites`, {
          method:'POST', headers: _authHeaders(),
          body: JSON.stringify(item),
        });
        if (res.ok) {
          await _syncFromBackend(); /* refresh IDs from server */
        }
      } catch {}
    }
  }

  async function _removeFav(itemId) {
    const prev = _favs.find(f => f.item_id === itemId);
    _favs = _favs.filter(f => f.item_id !== itemId);
    _saveLocal();
    _emit('favs:updated', _favs);
    _emit('fav:removed', itemId);
    if (_isLoggedIn() && prev) {
      fetch(`${API}/favorites/by-item/${encodeURIComponent(itemId)}`, {
        method:'DELETE', headers: _authHeaders(),
      }).catch(() => {});
    }
  }

  function _toggleFav(item) {
    if (_isFav(item.item_id)) return _removeFav(item.item_id);
    return _addFav(item);
  }

  /* ── Browser notifications ───────────────────────────────────────── */
  async function _requestNotifPermission() {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission !== 'denied') {
      const perm = await Notification.requestPermission();
      return perm === 'granted';
    }
    return false;
  }

  function _sendBrowserNotif(title, body, icon = '⚽') {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    new Notification(title, { body, icon: 'assets/img/betpro-icon.png' });
  }

  /* ── In-app toast notifications ──────────────────────────────────── */
  function _ensureNotifContainer() {
    if (!document.getElementById('pxNotifContainer')) {
      const c = document.createElement('div');
      c.id = 'pxNotifContainer';
      document.body.appendChild(c);
    }
    return document.getElementById('pxNotifContainer');
  }

  function _showNotif(title, sub, icon = 'ℹ️', type = '', duration = 4000) {
    const container = _ensureNotifContainer();
    const el = document.createElement('div');
    el.className = `px-notif ${type}`;
    el.innerHTML = `
      <div class="px-notif-icon">${icon}</div>
      <div class="px-notif-body">
        <div class="px-notif-title">${title}</div>
        <div class="px-notif-sub">${sub}</div>
      </div>
      <button class="px-notif-close" aria-label="Close">✕</button>
    `;
    el.querySelector('.px-notif-close').addEventListener('click', () => _dismissNotif(el));
    container.appendChild(el);
    setTimeout(() => _dismissNotif(el), duration);
  }

  function _dismissNotif(el) {
    el.style.transition = 'opacity .3s, transform .3s';
    el.style.opacity = '0';
    el.style.transform = 'translateX(110%)';
    setTimeout(() => el.remove(), 350);
  }

  /* ── Simulate live notifications for favorite teams ──────────────── */
  function _simulateFavNotifications() {
    if (!_favs.length) return;
    /* Demo: fire a notification after 12 seconds for first fav team */
    const teamFav = _favs.find(f => f.type === 'team');
    if (!teamFav) return;
    setTimeout(() => {
      if (!teamFav.notify) return;
      _showNotif(
        `${teamFav.item_name} ⚽ GOAL!`,
        `${teamFav.item_name} scores — match update available`,
        '⚽', 'goal'
      );
      _sendBrowserNotif(`${teamFav.item_name} ⚽ GOAL!`, `${teamFav.item_name} scores in today\'s match`);
    }, 12000);
    /* Odds change notification after 25 seconds */
    setTimeout(() => {
      if (!_prefs.notif_settings?.odds_change) return;
      _showNotif('Odds Changed', `${teamFav.item_name} odds have moved significantly`, '📈', 'odds');
    }, 25000);
  }

  /* ── Prefs helpers ───────────────────────────────────────────────── */
  function _setPref(key, value) {
    _prefs[key] = value;
    _saveLocal();
    _emit('prefs:changed', { key, value });
    _syncPrefsToBackend();
  }

  function _getPref(key) { return _prefs[key]; }

  function _toggleSport(sport) {
    const arr = [...(_prefs.favorite_sports || [])];
    const idx = arr.indexOf(sport);
    if (idx >= 0) arr.splice(idx, 1); else arr.push(sport);
    _setPref('favorite_sports', arr);
  }

  function _toggleLeague(league) {
    const arr = [...(_prefs.favorite_leagues || [])];
    const idx = arr.indexOf(league);
    if (idx >= 0) arr.splice(idx, 1); else arr.push(league);
    _setPref('favorite_leagues', arr);
  }

  /* ── Heart button injection ──────────────────────────────────────── */
  function _injectFavButtons() {
    /* Inject into match cards that have data-match-id */
    document.querySelectorAll('[data-match-id]').forEach(card => {
      const matchId = card.dataset.matchId;
      if (card.querySelector('.px-fav-btn')) return; /* already has one */
      const btn = document.createElement('button');
      btn.className = `px-fav-btn${_isFav(matchId) ? ' active' : ''}`;
      btn.title = _isFav(matchId) ? 'Remove from favorites' : 'Add to favorites';
      btn.setAttribute('aria-label', 'Toggle favorite');
      btn.innerHTML = `<span class="px-fav-icon"></span>`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const home = card.dataset.home || '';
        const away = card.dataset.away || '';
        const league = card.dataset.league || '';
        _toggleFav({
          type: 'team', item_id: matchId,
          item_name: `${home} vs ${away}`,
          item_sport: 'football', item_meta: { home, away, league },
        });
        btn.classList.toggle('active');
        const icon = btn.querySelector('.px-fav-icon');
        icon.classList.add('anim');
        setTimeout(() => icon.classList.remove('anim'), 400);
      });
      card.style.position = 'relative';
      card.appendChild(btn);
    });
  }

  /* ── Render: Recommendations section ────────────────────────────── */
  function renderRecs(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    function _render() {
      if (!_recs.length) {
        el.innerHTML = `<div style="display:flex;gap:10px;padding:12px 16px">${[1,2,3].map(() =>
          `<div class="px-skel" style="width:200px;height:120px;flex-shrink:0"></div>`
        ).join('')}</div>`;
        return;
      }
      const scroll = document.createElement('div');
      scroll.className = 'px-rec-scroll';
      scroll.innerHTML = _recs.map(m => `
        <div class="px-rec-card" data-match-id="${m.id}" onclick="Personalization.openMatch('${m.id}')">
          <div class="px-rec-league">${m.flag || ''} ${m.league}</div>
          <div class="px-rec-teams">${m.home} <span style="color:var(--muted,#8d9aab);font-weight:400">vs</span> ${m.away}</div>
          ${m.status === 'LIVE'
            ? `<div class="px-rec-score">${m.home_score} — ${m.away_score} <span class="px-rec-live-badge">${m.minute || ''}′</span></div>`
            : `<div style="font-size:11px;color:var(--muted,#8d9aab);margin-bottom:4px">Today ${m.kickoff || ''}</div>`
          }
          <div class="px-rec-reason">📌 ${m.reason}</div>
          <div class="px-rec-odds">
            ${m.odds.h ? `<div class="px-rec-odd" onclick="event.stopPropagation()"><div class="px-rec-odd-lbl">1</div><div class="px-rec-odd-val">${m.odds.h}</div></div>` : ''}
            ${m.odds.d ? `<div class="px-rec-odd" onclick="event.stopPropagation()"><div class="px-rec-odd-lbl">X</div><div class="px-rec-odd-val">${m.odds.d}</div></div>` : ''}
            ${m.odds.a ? `<div class="px-rec-odd" onclick="event.stopPropagation()"><div class="px-rec-odd-lbl">2</div><div class="px-rec-odd-val">${m.odds.a}</div></div>` : ''}
          </div>
        </div>
      `).join('');
      el.innerHTML = '';
      el.appendChild(scroll);
    }

    if (_recs.length) _render();
    else { el.innerHTML = `<div style="display:flex;gap:10px;padding:12px 16px">${[1,2,3].map(()=>`<div class="px-skel" style="width:200px;height:130px;flex-shrink:0"></div>`).join('')}</div>`; }
    _on('recs:loaded', _render);
  }

  /* ── Render: Trending section ────────────────────────────────────── */
  function renderTrending(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const TABS = [
      { id:'most_bet',        label:'🔥 Most Bet' },
      { id:'trending_leagues',label:'🏆 Leagues' },
      { id:'popular_accas',   label:'📋 Accas' },
      { id:'hot_odds',        label:'⚡ Hot Odds' },
      { id:'most_watched',    label:'👁 Watched' },
    ];

    let activeTab = 'most_bet';

    function _renderTab() {
      const body = el.querySelector('#trendingBody');
      if (!body) return;
      body.innerHTML = '';
      const data = _trending[activeTab];
      if (!data) { body.innerHTML = `<div class="px-skel" style="height:80px;margin:12px 16px"></div>`; return; }

      if (activeTab === 'most_bet') {
        body.innerHTML = `<div style="padding:8px 0">${data.map((m, i) => `
          <div class="px-bet-row">
            <div class="px-bet-rank ${i < 3 ? 'top' : ''}">#${i+1}</div>
            <div class="px-bet-info">
              <div class="px-bet-match">${m.home} vs ${m.away}</div>
              <div class="px-bet-meta"><span>${m.flag} ${m.league}</span>${m.status==='LIVE'?`<span style="color:#ff5b70;font-weight:700">● LIVE ${m.minute}′</span>`:''}</div>
            </div>
            <div class="px-bet-count">${(m.bet_count/1000).toFixed(1)}K bets</div>
          </div>`).join('')}</div>`;
      } else if (activeTab === 'trending_leagues') {
        body.innerHTML = `<div class="px-league-grid" style="padding:12px 0">${data.map(l => `
          <a class="px-league-card" href="sports.html">
            <span class="px-league-flag">${l.flag}</span>
            <div style="min-width:0">
              <div class="px-league-name">${l.name}</div>
              <div class="px-league-sub">${l.sport} ${l.live_count > 0 ? `· <span class="px-league-live">${l.live_count} LIVE</span>` : ''}</div>
            </div>
            <span class="px-trend-arrow ${l.trend === 'up' ? 'px-trend-up' : ''}">${l.trend === 'up' ? '↑' : '→'}</span>
          </a>`).join('')}</div>`;
      } else if (activeTab === 'popular_accas') {
        body.innerHTML = `<div class="px-acca-list" style="padding:12px 0">${data.map(a => `
          <div class="px-acca-card">
            <div class="px-acca-head">
              <div class="px-acca-name">${a.name}</div>
              <div class="px-acca-odds">${a.odds}</div>
            </div>
            <div class="px-acca-legs">${a.selections.map(s => `<span class="px-acca-leg">${s.home.split(' ').pop()} ${s.pick}</span>`).join('')}</div>
            <div class="px-acca-footer">
              <span class="px-acca-bets">${a.bets.toLocaleString()} bets</span>
              <button class="px-acca-add" onclick="Personalization.addAccaToSlip(${JSON.stringify(a).replace(/"/g,'&quot;')})">+ Add to Slip</button>
            </div>
          </div>`).join('')}</div>`;
      } else if (activeTab === 'hot_odds') {
        body.innerHTML = `<div class="px-hot-list" style="padding:8px 0">${data.map(h => `
          <div class="px-hot-row">
            <div class="px-hot-info">
              <div class="px-hot-match">${h.home} vs ${h.away}</div>
              <div class="px-hot-mkt">${h.flag} ${h.league} · ${h.market} — ${h.pick}</div>
            </div>
            <div class="px-hot-odds">
              <span class="px-hot-val">${h.odd}</span>
              <span class="px-hot-prev">${h.prev_odd}</span>
              <span class="px-hot-badge ${h.direction}">${h.direction==='down'?'▼':'▲'} ${Math.abs(h.shift_pct)}%</span>
            </div>
          </div>`).join('')}</div>`;
      } else if (activeTab === 'most_watched') {
        body.innerHTML = `<div style="padding:8px 0">${data.map(m => `
          <div class="px-bet-row">
            <div class="px-bet-rank top">👁</div>
            <div class="px-bet-info">
              <div class="px-bet-match">${m.home} ${m.home_score} — ${m.away_score} ${m.away}</div>
              <div class="px-bet-meta"><span>${m.flag} ${m.league}</span><span style="color:#ff5b70;font-weight:700">● LIVE ${m.minute||''}′</span></div>
            </div>
            <div class="px-bet-count">${(m.watchers/1000).toFixed(1)}K</div>
          </div>`).join('')}</div>`;
      }
    }

    el.innerHTML = `
      <div class="px-trending-tabs" id="trendingTabsRow">${TABS.map(t =>
        `<button class="px-ttab${t.id===activeTab?' active':''}" data-tab="${t.id}">${t.label}</button>`
      ).join('')}</div>
      <div class="px-trending-body" id="trendingBody"><div class="px-skel" style="height:80px;margin:8px 0"></div></div>
    `;

    el.querySelector('#trendingTabsRow').addEventListener('click', e => {
      const btn = e.target.closest('.px-ttab');
      if (!btn) return;
      activeTab = btn.dataset.tab;
      el.querySelectorAll('.px-ttab').forEach(b => b.classList.toggle('active', b === btn));
      _renderTab();
    });

    if (Object.keys(_trending).length) _renderTab();
    _on('trending:loaded', () => _renderTab());
  }

  /* ── Render: Sports News ─────────────────────────────────────────── */
  const SPORT_ICONS = { football:'⚽', basketball:'🏀', tennis:'🎾', cricket:'🏏', ufc:'🥊', f1:'🏎', esports:'🎮' };
  const NEWS_TABS   = [
    { id:'all',        label:'All News' },
    { id:'football',   label:'⚽ Football' },
    { id:'basketball', label:'🏀 Basketball' },
    { id:'tennis',     label:'🎾 Tennis' },
    { id:'cricket',    label:'🏏 Cricket' },
    { id:'ufc',        label:'🥊 UFC' },
    { id:'f1',         label:'🏎 F1' },
    { id:'esports',    label:'🎮 eSports' },
  ];

  function renderNews(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    let activeSport = 'all';

    function _renderNewsItems(data) {
      if (!data.length) {
        el.querySelector('#newsBody').innerHTML = `<div class="fav-empty"><div class="fav-empty-icon">📰</div><p>No news available</p></div>`;
        return;
      }
      const featured = data.find(n => n.is_featured);
      const rest     = data.filter(n => !n.is_featured || n !== featured);
      let html = '';
      if (featured) {
        html += `
          <div class="px-news-featured">
            <div class="px-news-featured-overlay">
              <div class="px-news-featured-badge">${SPORT_ICONS[featured.sport] || '📰'} ${featured.sport.toUpperCase()} · FEATURED</div>
              <div class="px-news-featured-title">${featured.title}</div>
              <div class="px-news-featured-meta">${featured.source} · Just now</div>
            </div>
          </div>`;
      }
      html += `<div class="px-news-grid">${rest.slice(0, 6).map(n => `
        <div class="px-news-item">
          <div class="px-news-thumb">${SPORT_ICONS[n.sport] || '📰'}</div>
          <div class="px-news-body">
            <div class="px-news-sport">${n.sport.toUpperCase()}</div>
            <div class="px-news-title">${n.title}</div>
            <div class="px-news-source">${n.source} · ${_timeAgo(n.published_at)}</div>
          </div>
        </div>`).join('')}</div>`;
      el.querySelector('#newsBody').innerHTML = html;
    }

    el.innerHTML = `
      <div class="px-news-tabs">${NEWS_TABS.map(t =>
        `<button class="px-ntab${t.id===activeSport?' active':''}" data-sport="${t.id}">${t.label}</button>`
      ).join('')}</div>
      <div id="newsBody"><div class="px-skel" style="height:140px;margin:12px 16px"></div>${[1,2,3].map(()=>`<div class="px-skel" style="height:60px;margin:0 16px 6px"></div>`).join('')}</div>
    `;

    el.querySelector('.px-news-tabs').addEventListener('click', e => {
      const btn = e.target.closest('.px-ntab');
      if (!btn) return;
      activeSport = btn.dataset.sport;
      el.querySelectorAll('.px-ntab').forEach(b => b.classList.toggle('active', b === btn));
      el.querySelector('#newsBody').innerHTML = `<div class="px-skel" style="height:140px;margin:12px 16px"></div>`;
      _loadNews(activeSport);
    });

    if (_news.length) _renderNewsItems(_news);
    _on('news:loaded', ({ data }) => _renderNewsItems(data));
  }

  /* ── Render: Favorites quick-list (for sidebar/dashboard) ────────── */
  function renderFavsSidebar(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;

    function _render() {
      if (!_favs.length) {
        el.innerHTML = `<div style="text-align:center;padding:16px;color:var(--muted,#8d9aab);font-size:12px">
          <div style="font-size:24px;margin-bottom:6px">⭐</div>
          <div>No favorites yet</div>
          <a href="favorites.html" style="color:var(--brand,#b8f31d);font-size:11px;font-weight:700;text-decoration:none">Browse favorites →</a>
        </div>`;
        return;
      }
      el.innerHTML = _favs.slice(0, 4).map(f => `
        <div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.05)">
          <div style="font-size:18px">${SPORT_ICONS[f.item_sport] || '⭐'}</div>
          <div style="flex:1;min-width:0">
            <div style="font-size:12px;font-weight:700;color:#e8edf4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${f.item_name}</div>
            <div style="font-size:10px;color:var(--muted,#8d9aab);text-transform:capitalize">${f.type} · ${f.item_sport}</div>
          </div>
        </div>
      `).join('') + `<a href="favorites.html" style="display:block;text-align:center;color:var(--brand,#b8f31d);font-size:11px;font-weight:700;text-decoration:none;padding:8px 0">View all →</a>`;
    }

    _render();
    _on('favs:loaded',   _render);
    _on('favs:updated',  _render);
  }

  /* ── Utility ─────────────────────────────────────────────────────── */
  function _timeAgo(ts) {
    const diff = Date.now() - new Date(ts).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  }

  function openMatch(matchId) {
    localStorage.setItem('betproCurrentMatch', JSON.stringify({ id: matchId }));
    window.location.href = `match.html?id=${encodeURIComponent(matchId)}`;
  }

  function addAccaToSlip(acca) {
    const slipKey = 'betproSlip';
    let slip = [];
    try { slip = JSON.parse(localStorage.getItem(slipKey) || '[]'); } catch {}
    acca.selections.forEach(s => {
      slip.push({
        matchId: `acca-${acca.id}-${s.home}`,
        league: '', home: s.home, away: s.away,
        market: s.market, odd: s.odd, type: 'single',
      });
    });
    localStorage.setItem(slipKey, JSON.stringify(slip));
    _showNotif('Added to Slip', `${acca.name} (${acca.legs} legs) added to betslip`, '📋');
  }

  /* ── Public API ──────────────────────────────────────────────────── */
  return {
    /* Lifecycle */
    async init() {
      _loadLocal();
      _loadRecommendations();
      _loadTrending();
      _loadNews('all');
      if (_isLoggedIn()) {
        _syncFromBackend();
        _simulateFavNotifications();
        _requestNotifPermission();
      }
      /* Inject heart buttons into match cards after DOM settles */
      setTimeout(_injectFavButtons, 800);
      document.addEventListener('sports:rendered', () => setTimeout(_injectFavButtons, 200));
      return this;
    },

    /* Prefs */
    getPref:      _getPref,
    setPref:      _setPref,
    toggleSport:  _toggleSport,
    toggleLeague: _toggleLeague,
    getAllPrefs:   () => ({ ..._prefs }),

    /* Favorites */
    getFavs:    () => [..._favs],
    isFav:      _isFav,
    addFav:     _addFav,
    removeFav:  _removeFav,
    toggleFav:  _toggleFav,

    /* Data */
    getRecs:    () => [..._recs],
    getTrending:() => ({ ..._trending }),
    getNews:    () => [..._news],
    getViewed:  _getRecentlyViewed,

    /* Renderers */
    renderRecs,
    renderTrending,
    renderNews,
    renderFavsSidebar,

    /* Events */
    on: _on,

    /* Actions */
    openMatch,
    addAccaToSlip,
    notify: _showNotif,

    /* Reload */
    refreshNews: _loadNews,
    refreshRecs: _loadRecommendations,
    refreshTrending: _loadTrending,
  };
})();

/* Auto-init when DOM ready */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => Personalization.init());
} else {
  Personalization.init();
}
