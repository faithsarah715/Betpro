/* ============================================================
   BetSlipUI — DOM creation and rendering for the bet slip
   Depends on: betslip-store.js (window.BetSlipStore)
   Exposes:    window.BetSlipUI
   ============================================================ */
(function (window) {
  'use strict';

  var _panel   = null;
  var _trigger = null;
  var _overlay = null;
  var _isOpen  = false;
  var _cb      = {};

  /* ── SVG icons ── */
  var ICO_TICKET = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 5v2M15 11v2M15 17v2M5 5h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 1 0 0-4V7a2 2 0 0 1 2-2z"/></svg>';
  var ICO_X      = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  var ICO_TRASH  = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6M9 6V4h6v2"/></svg>';
  var ICO_ARROW  = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>';
  var ICO_CHECK  = '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2.5"><path d="M5 13l4 4L19 7"/></svg>';

  function _esc(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function _money(v) {
    return new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(v) || 0);
  }

  function _fmtOdd(v) { return Number(v).toFixed(2); }

  /* ── DOM builders ── */
  function _buildPanel() {
    var el = document.createElement('div');
    el.id = 'betslip-panel';
    el.className = 'betslip-panel';
    el.setAttribute('role', 'complementary');
    el.setAttribute('aria-label', 'Bet Slip');
    el.innerHTML =
      '<div class="bsp-header">' +
        '<div class="bsp-title">' + ICO_TICKET + '<span>Bet Slip</span><span class="bsp-badge" id="bsp-badge">0</span></div>' +
        '<button class="bsp-close-btn" id="bsp-close" aria-label="Close bet slip">' + ICO_X + '</button>' +
      '</div>' +
      '<div class="bsp-body" id="bsp-body"></div>' +
      '<div class="bsp-footer" id="bsp-footer"></div>';
    document.body.appendChild(el);
    _panel = el;
  }

  function _buildTrigger() {
    var el = document.createElement('button');
    el.id = 'betslip-trigger';
    el.className = 'betslip-trigger';
    el.setAttribute('aria-label', 'Open Bet Slip');
    el.innerHTML =
      ICO_TICKET +
      '<span class="bst-text">Bet Slip</span>' +
      '<span class="bst-count" id="bst-count">0</span>' +
      '<span class="bst-win" id="bst-win"></span>';
    document.body.appendChild(el);
    _trigger = el;
  }

  function _buildOverlay() {
    var el = document.createElement('div');
    el.id = 'betslip-overlay';
    el.className = 'betslip-overlay';
    document.body.appendChild(el);
    _overlay = el;
  }

  /* ── Render helpers ── */
  function _renderBody(selections) {
    var body = document.getElementById('bsp-body');
    if (!body) return;
    if (!selections.length) {
      body.innerHTML =
        '<div class="bsp-empty">' +
          '<div class="bsp-empty-icon">' + ICO_TICKET + '</div>' +
          '<p>Bet slip is empty</p>' +
          '<small>Click any odds to add a selection</small>' +
        '</div>';
      return;
    }
    body.innerHTML = selections.map(function (s) {
      return (
        '<div class="bsp-sel" id="bsp-sel-' + _esc(s.matchId) + '">' +
          '<div class="bsp-sel-head">' +
            '<span class="bsp-sel-league">' + _esc(s.league) + '</span>' +
            '<button class="bsp-sel-remove" data-remove="' + _esc(s.matchId) + '" aria-label="Remove">' + ICO_X + '</button>' +
          '</div>' +
          '<div class="bsp-sel-match">' + _esc(s.home) + ' <span>vs</span> ' + _esc(s.away) + '</div>' +
          '<div class="bsp-sel-foot">' +
            '<span class="bsp-sel-market">' + _esc(s.market) + '</span>' +
            '<span class="bsp-sel-odd">&times;&nbsp;' + _fmtOdd(s.odd) + '</span>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function _renderFooter(store) {
    var footer = document.getElementById('bsp-footer');
    if (!footer) return;
    if (!store.count()) { footer.innerHTML = ''; return; }

    var total  = store.getTotalOdds();
    var stake  = store.getStake();
    var potWin = store.getPotentialWin();

    footer.innerHTML =
      '<div class="bsp-summary">' +
        '<div class="bsp-sum-row"><span>Total Selections</span><strong>' + store.count() + '</strong></div>' +
        '<div class="bsp-sum-row"><span>Total Odds</span><strong class="bsp-total-odds">' + _fmtOdd(total) + '</strong></div>' +
      '</div>' +
      '<div class="bsp-stake-group">' +
        '<label class="bsp-stake-label">Stake</label>' +
        '<div class="bsp-stake-wrap">' +
          '<span class="bsp-stake-sym">&#8358;</span>' +
          '<input type="number" id="bsp-stake" class="bsp-stake-input" placeholder="Enter amount" min="100" step="100" value="' + _esc(stake) + '" autocomplete="off">' +
        '</div>' +
      '</div>' +
      '<div class="bsp-presets">' +
        '<button class="bsp-preset" data-val="100">&#8358;100</button>' +
        '<button class="bsp-preset" data-val="500">&#8358;500</button>' +
        '<button class="bsp-preset" data-val="1000">&#8358;1K</button>' +
        '<button class="bsp-preset" data-val="2000">&#8358;2K</button>' +
        '<button class="bsp-preset" data-val="5000">&#8358;5K</button>' +
      '</div>' +
      '<div class="bsp-potential">' +
        '<span>Potential Win</span>' +
        '<strong class="bsp-potential-val" id="bsp-potential-val">&#8358;' + _money(potWin) + '</strong>' +
      '</div>' +
      '<div class="bsp-actions">' +
        '<button class="bsp-btn-clear" id="bsp-clear">' + ICO_TRASH + ' Clear</button>' +
        '<button class="bsp-btn-place" id="bsp-place">Place Bet ' + ICO_ARROW + '</button>' +
      '</div>' +
      '<div class="bsp-error" id="bsp-error" style="display:none"></div>';
  }

  function _syncBadge(count) {
    var el = document.getElementById('bsp-badge');
    if (el) el.textContent = count;
  }

  function _syncTrigger(count, potWin) {
    if (!_trigger) return;
    var cEl = document.getElementById('bst-count');
    var wEl = document.getElementById('bst-win');
    if (cEl) cEl.textContent = count;
    if (wEl) wEl.textContent = potWin > 0 ? '₦' + _money(potWin) : '';
    _trigger.classList.toggle('visible', count > 0);
  }

  function _syncOddButtons(selections) {
    document.querySelectorAll('[data-odd]').forEach(function (btn) {
      btn.classList.remove('odd-selected');
    });
    selections.forEach(function (s) {
      var q = '[data-match-id="' + s.matchId + '"][data-market="' + s.market + '"]';
      var btn = document.querySelector(q);
      if (btn) btn.classList.add('odd-selected');
    });
  }

  /* ── Internal event binding ── */
  function _bindEvents() {
    document.addEventListener('click', function (e) {
      if (e.target.closest('#bsp-close'))          { BetSlipUI.close(); return; }
      if (e.target.closest('#betslip-overlay'))     { BetSlipUI.close(); return; }
      if (e.target.closest('#betslip-trigger'))     { BetSlipUI.toggle(); return; }
      if (e.target.closest('#bsp-clear'))           { _cb.onClear && _cb.onClear(); return; }
      if (e.target.closest('#bsp-place'))           { _cb.onPlace && _cb.onPlace(); return; }
      if (e.target.closest('#bsp-new-bet'))         { _cb.onNewBet && _cb.onNewBet(); return; }
      var preset = e.target.closest('.bsp-preset');
      if (preset) {
        var val = preset.dataset.val;
        var stakeEl = document.getElementById('bsp-stake');
        if (stakeEl) stakeEl.value = val;
        document.querySelectorAll('.bsp-preset').forEach(function (b) { b.classList.remove('preset-active'); });
        preset.classList.add('preset-active');
        _cb.onStake && _cb.onStake(val);
        return;
      }
      var rm = e.target.closest('[data-remove]');
      if (rm) { _cb.onRemove && _cb.onRemove(rm.dataset.remove); }
    });

    document.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'bsp-stake') {
        _cb.onStake && _cb.onStake(e.target.value);
      }
    });
  }

  /* ── Public API ── */
  window.BetSlipUI = {
    init: function (callbacks) {
      _cb = callbacks || {};
      _buildPanel();
      _buildTrigger();
      _buildOverlay();
      _bindEvents();
    },

    render: function (store) {
      var sels   = store.getAll();
      var count  = store.count();
      var potWin = store.getPotentialWin();
      _renderBody(sels);
      _renderFooter(store);
      _syncBadge(count);
      _syncTrigger(count, potWin);
      _syncOddButtons(sels);
    },

    updatePotentialWin: function (store) {
      var potWin = store.getPotentialWin();
      var el = document.getElementById('bsp-potential-val');
      if (el) {
        el.textContent = '₦' + _money(potWin);
        el.classList.remove('win-updated');
        void el.offsetWidth;
        el.classList.add('win-updated');
      }
      _syncTrigger(store.count(), potWin);
    },

    showError: function (msg) {
      var el = document.getElementById('bsp-error');
      if (el) { el.textContent = msg; el.style.display = 'block'; }
    },

    hideError: function () {
      var el = document.getElementById('bsp-error');
      if (el) el.style.display = 'none';
    },

    setLoading: function (on) {
      var btn = document.getElementById('bsp-place');
      if (!btn) return;
      btn.disabled = on;
      if (on) {
        btn.innerHTML = 'Placing…';
      } else {
        btn.innerHTML = 'Place Bet ' + ICO_ARROW;
      }
    },

    showSuccess: function (ref) {
      var body   = document.getElementById('bsp-body');
      var footer = document.getElementById('bsp-footer');
      if (body) body.innerHTML =
        '<div class="bsp-success">' +
          '<div class="bsp-success-icon">' + ICO_CHECK + '</div>' +
          '<h3>Bet Placed!</h3>' +
          '<p>Reference: <strong>' + _esc(ref) + '</strong></p>' +
          '<p style="color:rgba(255,255,255,.4);font-size:12px">Good luck!</p>' +
        '</div>';
      if (footer) footer.innerHTML =
        '<div class="bsp-actions" style="padding:4px 0 0">' +
          '<button class="bsp-btn-place" id="bsp-new-bet" style="width:100%">New Bet ' + ICO_ARROW + '</button>' +
        '</div>';
    },

    open: function () {
      if (!_panel) return;
      _isOpen = true;
      _panel.classList.add('open');
      if (_overlay) _overlay.classList.add('visible');
      document.body.classList.add('betslip-is-open');
    },

    close: function () {
      if (!_panel) return;
      _isOpen = false;
      _panel.classList.remove('open');
      if (_overlay) _overlay.classList.remove('visible');
      document.body.classList.remove('betslip-is-open');
    },

    toggle: function () {
      if (_isOpen) this.close(); else this.open();
    },

    isOpen: function () { return _isOpen; },

    showToast: function (ref, balance) {
      var ICO_OK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2.5"><path d="M5 13l4 4L19 7"/></svg>';
      var ICO_X2 = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6 6 18M6 6l12 12"/></svg>';

      var balText = typeof balance === 'number'
        ? 'New balance: &#8358;' + new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2 }).format(balance)
        : '';

      var toast = document.createElement('div');
      toast.className = 'bsp-toast';
      toast.innerHTML =
        '<div class="bsp-toast-icon">' + ICO_OK + '</div>' +
        '<div class="bsp-toast-body">' +
          '<span class="bsp-toast-title">Bet Placed!</span>' +
          '<span class="bsp-toast-ref">Ref: ' + _esc(String(ref || '')) + '</span>' +
          (balText ? '<span class="bsp-toast-balance">' + balText + '</span>' : '') +
        '</div>' +
        '<button class="bsp-toast-close" aria-label="Dismiss">' + ICO_X2 + '</button>' +
        '<div class="bsp-toast-progress"></div>';

      document.body.appendChild(toast);

      function dismiss() {
        toast.classList.add('toast-out');
        setTimeout(function () { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 300);
      }

      toast.querySelector('.bsp-toast-close').addEventListener('click', dismiss);
      toast.addEventListener('click', dismiss);

      var timer = setTimeout(dismiss, 4000);
      toast.addEventListener('mouseenter', function () { clearTimeout(timer); });
      toast.addEventListener('mouseleave', function () { timer = setTimeout(dismiss, 2000); });
    }
  };

}(window));
