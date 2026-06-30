/**
 * BETPRO Global Search
 * Injects search trigger into topbar, handles overlay + keyboard nav.
 * Depends on: personalization.js (for search API)
 */
'use strict';

window.GlobalSearch = (() => {
  const API = 'http://127.0.0.1:3000/api/personalization/search';
  let _open = false;
  let _debounce;
  let _focusIdx = -1;
  let _results  = [];

  const SPORT_TAGS = {
    football:'football', basketball:'basketball', tennis:'tennis',
    cricket:'cricket', ufc:'ufc', f1:'f1', esports:'esports',
  };

  /* ── Build overlay HTML ──────────────────────────────────────────── */
  function _buildOverlay() {
    const el = document.createElement('div');
    el.id = 'pxSearchOverlay';
    el.innerHTML = `
      <div class="px-search-box" role="dialog" aria-modal="true" aria-label="Search">
        <div class="px-search-input-row">
          <span class="px-search-icon">🔍</span>
          <input id="pxSearchInput" type="search" placeholder="Search teams, leagues, players, matches…"
                 autocomplete="off" spellcheck="false" autocorrect="off">
          <button class="px-search-close" id="pxSearchCloseBtn">ESC</button>
        </div>
        <div class="px-search-results" id="pxSearchResults">
          <div style="padding:12px 16px">
            <div style="font-size:11px;font-weight:700;color:var(--muted,#8d9aab);margin-bottom:8px">RECENT SEARCHES</div>
            <div id="pxRecentSearches"></div>
          </div>
          <div class="px-search-hint">
            <span><kbd class="px-hint-tag">↑↓</kbd> Navigate</span>
            <span><kbd class="px-hint-tag">↵</kbd> Select</span>
            <span><kbd class="px-hint-tag">ESC</kbd> Close</span>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(el);
    return el;
  }

  /* ── Trigger button ──────────────────────────────────────────────── */
  function _buildTrigger() {
    const btn = document.createElement('button');
    btn.id = 'pxSearchTrigger';
    btn.setAttribute('aria-label', 'Search');
    btn.innerHTML = `<span>🔍</span><span class="px-srch-lbl">Search…</span><span class="px-search-kbd">⌘K</span>`;
    btn.addEventListener('click', _openSearch);
    return btn;
  }

  /* ── Inject trigger into topbar ──────────────────────────────────── */
  function _injectTrigger() {
    /* Find topbar-left or topbar-right to inject into */
    const topbarLeft = document.querySelector('.topbar-left');
    if (!topbarLeft) return;
    const existing = document.getElementById('pxSearchTrigger');
    if (existing) return;
    topbarLeft.appendChild(_buildTrigger());
  }

  /* ── Open / Close ────────────────────────────────────────────────── */
  function _openSearch() {
    _open = true;
    const overlay = document.getElementById('pxSearchOverlay') || _buildOverlay();
    overlay.classList.add('open');
    const input = document.getElementById('pxSearchInput');
    if (input) { setTimeout(() => input.focus(), 60); }
    _loadRecentSearches();
    _setupOverlayEvents(overlay);
  }

  function _closeSearch() {
    _open = false;
    const overlay = document.getElementById('pxSearchOverlay');
    if (overlay) overlay.classList.remove('open');
    _focusIdx = -1;
    _results  = [];
  }

  function _setupOverlayEvents(overlay) {
    /* Close on backdrop click */
    overlay.addEventListener('click', e => {
      if (e.target === overlay) _closeSearch();
    }, { once: true });
    /* Prevent re-binding events */
    if (overlay.dataset.bound) return;
    overlay.dataset.bound = '1';

    document.getElementById('pxSearchCloseBtn')?.addEventListener('click', _closeSearch);

    const input = document.getElementById('pxSearchInput');
    input?.addEventListener('input', e => {
      clearTimeout(_debounce);
      const q = e.target.value.trim();
      if (!q) { _resetResults(); return; }
      _showLoading();
      _debounce = setTimeout(() => _doSearch(q), 280);
    });

    /* Keyboard navigation */
    input?.addEventListener('keydown', e => {
      const items = document.querySelectorAll('#pxSearchResults .px-search-item');
      if (!items.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        _focusIdx = Math.min(_focusIdx + 1, items.length - 1);
        _updateFocus(items);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        _focusIdx = Math.max(_focusIdx - 1, 0);
        _updateFocus(items);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (_focusIdx >= 0 && items[_focusIdx]) items[_focusIdx].click();
      } else if (e.key === 'Escape') {
        _closeSearch();
      }
    });
  }

  function _updateFocus(items) {
    items.forEach((item, i) => item.classList.toggle('focused', i === _focusIdx));
    if (items[_focusIdx]) items[_focusIdx].scrollIntoView({ block:'nearest' });
  }

  /* ── Search ──────────────────────────────────────────────────────── */
  async function _doSearch(q) {
    try {
      const res  = await fetch(`${API}?q=${encodeURIComponent(q)}`);
      const { data } = await res.json();
      _results = data;
      _renderResults(q, data);
    } catch {
      _renderResults(q, { teams:[], leagues:[], players:[], matches:[] });
    }
    /* Save to recent */
    _saveRecentSearch(q);
  }

  function _showLoading() {
    const el = document.getElementById('pxSearchResults');
    if (!el) return;
    el.innerHTML = `<div style="padding:20px 16px">${[1,2,3].map(() =>
      `<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px">
        <div class="px-skel" style="width:32px;height:32px;border-radius:9px;flex-shrink:0"></div>
        <div style="flex:1"><div class="px-skel" style="height:13px;width:60%;margin-bottom:5px"></div><div class="px-skel" style="height:11px;width:40%"></div></div>
      </div>`).join('')}</div>`;
  }

  function _renderResults(q, data) {
    const el = document.getElementById('pxSearchResults');
    if (!el) return;
    _focusIdx = -1;

    const total = (data.teams?.length || 0) + (data.leagues?.length || 0) +
                  (data.players?.length || 0) + (data.matches?.length || 0);

    if (!total) {
      el.innerHTML = `
        <div class="px-search-empty">No results for "<strong>${_esc(q)}</strong>"</div>
        <div class="px-search-hint">
          <span>Try: <b>Arsenal</b>, <b>Premier League</b>, <b>Djokovic</b></span>
        </div>`;
      return;
    }

    let html = '';

    if (data.matches?.length) {
      html += _renderGroup('Live & Upcoming', data.matches.map(m => ({
        icon: '⚽', name: `${m.home} vs ${m.away}`,
        sub: `${m.flag || ''} ${m.league} ${m.status==='LIVE' ? `· LIVE ${m.minute}'` : ''}`,
        tag: 'match', tagClass: 'football',
        action: () => { localStorage.setItem('betproCurrentMatch', JSON.stringify({ id: m.id })); window.location.href = `match.html?id=${m.id}`; },
      })));
    }

    if (data.teams?.length) {
      html += _renderGroup('Teams', data.teams.map(t => ({
        icon: '👕', name: t.name,
        sub: `${t.flag || ''} ${t.league}`,
        tag: t.sport, tagClass: SPORT_TAGS[t.sport] || 'football',
        action: () => { Personalization.toggleFav({ type:'team', item_id:t.id, item_name:t.name, item_sport:t.sport }); _closeSearch(); },
        actionLabel: Personalization.isFav(t.id) ? '❤️' : '🤍',
      })));
    }

    if (data.leagues?.length) {
      html += _renderGroup('Leagues', data.leagues.map(l => ({
        icon: l.flag || '🏆', name: l.name,
        sub: `${l.sport} · ${l.country}`,
        tag: l.sport, tagClass: SPORT_TAGS[l.sport] || 'football',
        action: () => { window.location.href = 'sports.html'; _closeSearch(); },
      })));
    }

    if (data.players?.length) {
      html += _renderGroup('Players', data.players.map(p => ({
        icon: p.flag || '👤', name: p.name,
        sub: `${p.team || ''} · ${p.sport}`,
        tag: p.sport, tagClass: SPORT_TAGS[p.sport] || 'football',
        action: () => { Personalization.toggleFav({ type:'player', item_id:p.id, item_name:p.name, item_sport:p.sport }); _closeSearch(); },
      })));
    }

    html += `<div class="px-search-hint">
      <span><kbd class="px-hint-tag">↑↓</kbd> Navigate</span>
      <span><kbd class="px-hint-tag">↵</kbd> Select</span>
      <span><kbd class="px-hint-tag">ESC</kbd> Close</span>
    </div>`;

    el.innerHTML = html;

    /* Bind click handlers */
    el.querySelectorAll('.px-search-item').forEach((item, idx) => {
      item.addEventListener('click', () => {
        const actionIdx = Number(item.dataset.actionIdx);
        _ALL_ACTIONS[actionIdx]?.();
      });
    });
  }

  let _ALL_ACTIONS = [];
  function _renderGroup(label, items) {
    let html = `<div class="px-search-group"><div class="px-search-group-label">${label}</div>`;
    items.forEach(item => {
      const idx = _ALL_ACTIONS.length;
      _ALL_ACTIONS.push(item.action);
      html += `
        <div class="px-search-item" data-action-idx="${idx}" role="option" tabindex="-1">
          <div class="px-search-item-icon">${item.icon}</div>
          <div style="flex:1;min-width:0">
            <div class="px-search-item-name">${_esc(item.name)}</div>
            <div class="px-search-item-sub">${item.sub || ''}</div>
          </div>
          ${item.actionLabel ? `<span style="font-size:16px">${item.actionLabel}</span>` : ''}
          <span class="px-search-item-tag px-tag-${item.tagClass}">${item.tag}</span>
        </div>`;
    });
    html += '</div>';
    return html;
  }

  /* ── Recent searches ─────────────────────────────────────────────── */
  const RECENT_KEY = 'betproSearchRecent';

  function _loadRecentSearches() {
    const el = document.getElementById('pxRecentSearches');
    if (!el) return;
    let recents = [];
    try { recents = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch {}
    if (!recents.length) {
      el.innerHTML = `<span style="font-size:11px;color:var(--muted,#8d9aab)">No recent searches</span>`;
      return;
    }
    el.innerHTML = recents.slice(0, 5).map(q => `
      <span style="display:inline-flex;align-items:center;gap:4px;margin:0 4px 4px 0;
                   padding:4px 10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);
                   border-radius:20px;font-size:11px;color:var(--muted,#8d9aab);cursor:pointer;"
            onclick="document.getElementById('pxSearchInput').value='${_esc(q)}';GlobalSearch.search('${_esc(q)}')">
        🕐 ${_esc(q)}
      </span>`).join('');
  }

  function _saveRecentSearch(q) {
    if (q.length < 2) return;
    let recents = [];
    try { recents = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch {}
    recents = [q, ...recents.filter(r => r !== q)].slice(0, 10);
    localStorage.setItem(RECENT_KEY, JSON.stringify(recents));
  }

  function _resetResults() {
    _focusIdx = -1;
    _results  = [];
    const el = document.getElementById('pxSearchResults');
    if (!el) return;
    el.innerHTML = `<div style="padding:12px 16px">
      <div style="font-size:11px;font-weight:700;color:var(--muted,#8d9aab);margin-bottom:8px">RECENT SEARCHES</div>
      <div id="pxRecentSearches"></div>
    </div>
    <div class="px-search-hint">
      <span><kbd class="px-hint-tag">↑↓</kbd> Navigate</span>
      <span><kbd class="px-hint-tag">↵</kbd> Select</span>
      <span><kbd class="px-hint-tag">ESC</kbd> Close</span>
    </div>`;
    _loadRecentSearches();
  }

  /* ── Utility ─────────────────────────────────────────────────────── */
  function _esc(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  /* ── Keyboard shortcut (Cmd/Ctrl + K) ───────────────────────────── */
  function _bindHotkey() {
    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        _open ? _closeSearch() : _openSearch();
      }
      if (e.key === 'Escape' && _open) _closeSearch();
    });
  }

  /* ── Init ────────────────────────────────────────────────────────── */
  function init() {
    _buildOverlay();
    _injectTrigger();
    _bindHotkey();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    setTimeout(init, 0);
  }

  /* ── Public API ──────────────────────────────────────────────────── */
  return {
    open:  _openSearch,
    close: _closeSearch,
    search(q) {
      _openSearch();
      const input = document.getElementById('pxSearchInput');
      if (input) { input.value = q; _doSearch(q); }
    },
    isOpen: () => _open,
  };
})();
