/* ============================================================
   BetSlip — orchestrator (wires Store + UI, handles API call)
   Depends on: betslip-store.js, betslip-ui.js
   Exposes:    window.BetSlip
   ============================================================ */
(function (window) {
  'use strict';

  var API_BASE = 'http://127.0.0.1:3000/api';

  function _getUser() {
    try {
      var raw = localStorage.getItem('betproUser') || sessionStorage.getItem('betproUser');
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  }

  function _money(v) {
    return new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(v) || 0);
  }

  function _updateStoredBalance(newBalance) {
    try {
      var u = _getUser();
      if (!u) return;
      u.balance = newBalance;
      localStorage.setItem('betproUser', JSON.stringify(u));
      localStorage.setItem('user',       JSON.stringify(u));
      localStorage.setItem('balance',    String(newBalance));
      var el = document.getElementById('topbarBalance');
      if (el) el.textContent = '₦' + _money(newBalance);
    } catch (_) {}
  }

  function _saveBetToHistory(data) {
    try {
      var existing = JSON.parse(localStorage.getItem('betHistory') || '[]');
      var now   = new Date();
      var betId = data.ref || ('BP' + Date.now());
      existing.unshift({
        /* unified schema (read by bet-history.html) */
        betId:        betId,
        ref:          data.ref || '',
        selections:   data.selections || [],
        totalOdds:    data.totalOdds,
        stake:        data.stake,
        potentialWin: data.potentialWin,
        status:       'Pending',
        date:         now.toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' }),
        time:         now.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        created_at:   now.toISOString(),
        /* legacy compat – keeps old pages from breaking */
        id:           betId,
        total_odds:   data.totalOdds,
        potential_win: data.potentialWin,
        actual_win:   0,
        result:       'Pending',
      });
      if (existing.length > 200) existing = existing.slice(0, 200);
      localStorage.setItem('betHistory', JSON.stringify(existing));
    } catch (_) {}
  }

  window.BetSlip = {
    init: function () {
      BetSlipStore.init();

      BetSlipUI.init({
        onRemove: function (id) { BetSlip.remove(id); },
        onClear:  function ()   { BetSlip.clear(); },
        onPlace:  function ()   { BetSlip.placeBet(); },
        onNewBet: function ()   { BetSlip._afterSuccess(); },
        onStake:  function (v)  { BetSlip._onStake(v); },
      });

      BetSlipUI.render(BetSlipStore);
      this._bindOddClicks();
    },

    _bindOddClicks: function () {
      document.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-odd]');
        if (!btn) return;
        BetSlip._handleOddClick(btn);
      });
    },

    _handleOddClick: function (btn) {
      var matchId = btn.dataset.matchId;
      if (!matchId) return;
      var existing = BetSlipStore.getByMatch(matchId);
      if (existing && existing.market === btn.dataset.market) {
        BetSlip.remove(matchId);
        return;
      }
      BetSlip.add({
        matchId: matchId,
        league:  btn.dataset.league  || '',
        home:    btn.dataset.home    || '',
        away:    btn.dataset.away    || '',
        market:  btn.dataset.market  || '',
        odd:     parseFloat(btn.dataset.odd) || 1,
      });
    },

    add: function (sel) {
      BetSlipStore.add(sel);
      BetSlipUI.render(BetSlipStore);
      if (!BetSlipUI.isOpen()) BetSlipUI.open();
    },

    remove: function (matchId) {
      var selEl = document.getElementById('bsp-sel-' + matchId);
      if (selEl) {
        selEl.classList.add('removing');
        var self = this;
        setTimeout(function () {
          BetSlipStore.remove(matchId);
          BetSlipUI.render(BetSlipStore);
          if (!BetSlipStore.count() && BetSlipUI.isOpen()) BetSlipUI.close();
        }, 220);
      } else {
        BetSlipStore.remove(matchId);
        BetSlipUI.render(BetSlipStore);
        if (!BetSlipStore.count() && BetSlipUI.isOpen()) BetSlipUI.close();
      }
    },

    clear: function () {
      BetSlipStore.clear();
      BetSlipUI.render(BetSlipStore);
      BetSlipUI.close();
    },

    _onStake: function (v) {
      BetSlipStore.setStake(v);
      BetSlipUI.updatePotentialWin(BetSlipStore);
    },

    _afterSuccess: function () {
      BetSlipUI.render(BetSlipStore);
    },

    placeBet: function () {
      BetSlipUI.hideError();

      /* ── Auth check ── */
      var user = _getUser();
      if (!user || !user.id) {
        BetSlipUI.showError('You must be logged in to place a bet.');
        return;
      }

      /* ── Stake validation ── */
      var stakeEl = document.getElementById('bsp-stake');
      var stake   = Number(stakeEl ? stakeEl.value : 0);
      if (!stake || stake < 100) {
        BetSlipUI.showError('Minimum stake is ₦100.');
        if (stakeEl) stakeEl.focus();
        return;
      }

      /* ── Selections check ── */
      var selections = BetSlipStore.getAll();
      var totalOdds  = BetSlipStore.getTotalOdds();
      if (!selections.length) {
        BetSlipUI.showError('Bet slip is empty.');
        return;
      }

      /* ── Balance check ── */
      var balance = typeof user.balance === 'number'
        ? user.balance
        : (parseFloat(localStorage.getItem('balance')) || 0);
      if (stake > balance) {
        BetSlipUI.showError('Insufficient balance. Available: ₦' + _money(balance) + '.');
        return;
      }

      BetSlipUI.setLoading(true);

      var token = localStorage.getItem('token') || localStorage.getItem('authToken') || '';

      var formattedSelections = selections.map(function (s) {
        return { match_id: s.matchId, league: s.league, home: s.home, away: s.away, market: s.market, odd: s.odd };
      });

      fetch(API_BASE + '/bets/place', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
        body:    JSON.stringify({ stake: stake, total_odds: totalOdds, selections: formattedSelections }),
      })
      .then(function (res) {
        if (res.status === 401) { window.location.href = 'login.html'; return { ok: false, data: {} }; }
        return res.json().then(function (d) { return { ok: res.ok, data: d }; });
      })
      .then(function (r) {
        BetSlipUI.setLoading(false);

        if (r.ok && r.data.success) {
          var newBal = typeof r.data.balance === 'number' ? r.data.balance : Math.max(0, balance - stake);
          var potWin = parseFloat((stake * totalOdds).toFixed(2));

          /* 1. Update wallet balance everywhere */
          _updateStoredBalance(newBal);

          /* 2. Persist to localStorage so bet-history.html shows it immediately */
          _saveBetToHistory({
            ref:          r.data.ref || r.data.betId || '',
            selections:   formattedSelections,
            totalOdds:    totalOdds,
            stake:        stake,
            potentialWin: potWin,
          });

          /* 3. Clear slip, close panel, reset odd highlights */
          BetSlipStore.clear();
          BetSlipUI.render(BetSlipStore);
          BetSlipUI.close();
          document.querySelectorAll('[data-odd]').forEach(function (b) {
            b.classList.remove('odd-selected');
          });

          /* 4. Notify other open tabs */
          try {
            var bc = new BroadcastChannel('betpro_channel');
            bc.postMessage({ type: 'BET_PLACED', ref: r.data.ref });
            bc.close();
          } catch (_) {}

          /* 5. Show success toast */
          BetSlipUI.showToast(r.data.ref, newBal);

          /* 6. Redirect to Bet History after 2 seconds */
          setTimeout(function () { window.location.href = 'bet-history.html'; }, 2000);

        } else {
          BetSlipUI.showError(r.data.message || r.data.error || 'Bet failed. Please try again.');
        }
      })
      .catch(function () {
        BetSlipUI.setLoading(false);
        BetSlipUI.showError('Cannot reach server. Check your connection.');
      });
    },
  };

}(window));
