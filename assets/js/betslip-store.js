/* ============================================================
   BetSlipStore — pure data layer for the bet slip
   Exposes: window.BetSlipStore
   ============================================================ */
(function (window) {
  'use strict';

  var KEY = 'betproSlip';
  var _state = { selections: [], stake: '' };

  function _persist() {
    try { localStorage.setItem(KEY, JSON.stringify(_state)); } catch (_) {}
  }

  function _hydrate() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var p = JSON.parse(raw);
      _state = {
        selections: Array.isArray(p.selections) ? p.selections : [],
        stake: typeof p.stake === 'string' ? p.stake : ''
      };
    } catch (_) {
      _state = { selections: [], stake: '' };
    }
  }

  window.BetSlipStore = {
    init: _hydrate,

    getAll:     function () { return _state.selections.slice(); },
    getStake:   function () { return _state.stake; },
    count:      function () { return _state.selections.length; },
    hasMatch:   function (id) { return _state.selections.some(function (s) { return s.matchId === String(id); }); },
    getByMatch: function (id) { return _state.selections.find(function (s) { return s.matchId === String(id); }) || null; },

    getTotalOdds: function () {
      if (!_state.selections.length) return 0;
      return _state.selections.reduce(function (p, s) { return p * Number(s.odd); }, 1);
    },

    getPotentialWin: function () {
      var stake = parseFloat(_state.stake) || 0;
      return stake * this.getTotalOdds();
    },

    add: function (sel) {
      var id  = String(sel.matchId);
      var idx = _state.selections.findIndex(function (s) { return s.matchId === id; });
      var normalized = { matchId: id, league: sel.league, home: sel.home, away: sel.away, market: sel.market, odd: Number(sel.odd) };
      if (idx >= 0) {
        _state.selections[idx] = normalized;
      } else {
        _state.selections.push(normalized);
      }
      _persist();
    },

    remove: function (matchId) {
      _state.selections = _state.selections.filter(function (s) { return s.matchId !== String(matchId); });
      _persist();
    },

    clear: function () {
      _state = { selections: [], stake: '' };
      _persist();
    },

    setStake: function (v) {
      _state.stake = String(v);
      _persist();
    }
  };

}(window));
