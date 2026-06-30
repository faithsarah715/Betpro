/**
 * BETPRO Live Odds Engine  v2.0
 *
 * Architecture
 * ─────────────
 *  LiveOdds (singleton)
 *    .init({ matchId, adapter:'mock'|'api', adapterOptions:{} })
 *    .start()            → begin polling
 *    .stop()             → stop polling
 *    .on(event, fn)      → subscribe
 *    .off(event, fn)     → unsubscribe
 *    .getState()         → current match state snapshot
 *
 * Events emitted
 * ─────────────
 *  'odds:changed'    { matchId, marketId, selection, oldOdd, newOdd, direction:'up'|'down' }
 *  'odds:batch'      [ ...OddsChanged ]
 *  'score:updated'   { home:number, away:number }
 *  'clock:tick'      { minute:number, addedTime:number, phase:string }
 *  'event:added'     { type, minute, team, player, assist?, addedTime? }
 *  'market:status'   { marketId:'all'|string, status:'OPEN'|'LOCKED'|'SUSPENDED', reason? }
 *  'stats:updated'   { home:{...}, away:{...} }
 *  'match:phase'     { phase:string }
 *  'popular:updated' [ ...PopularBet ]
 *
 * Switch to real API
 * ─────────────
 *   LiveOdds.init({ matchId:'xxx', adapter:'api',
 *                   adapterOptions:{ apiUrl:'https://your-api.com/v1', apiKey:'...' } });
 */

/* ══ Tiny EventEmitter ══════════════════════════════════════════════ */
class _LOEmitter {
  constructor() { this._h = {}; }
  on(ev, fn)  { (this._h[ev] ??= []).push(fn); return this; }
  off(ev, fn) { if (this._h[ev]) this._h[ev] = this._h[ev].filter(f => f !== fn); }
  emit(ev, d) { (this._h[ev] || []).forEach(fn => { try { fn(d); } catch(e) { console.warn('[LiveOdds]', e); } }); }
  once(ev, fn) {
    const wrap = (d) => { fn(d); this.off(ev, wrap); };
    this.on(ev, wrap);
  }
}

/* ══ Mock Adapter ═══════════════════════════════════════════════════
 *  Simulates a realistic live football match.
 *  Replace with ApiAdapter when your real odds feed is ready.
 * ══════════════════════════════════════════════════════════════════ */
class _LOMockAdapter extends _LOEmitter {
  constructor(matchId) {
    super();
    this.matchId = matchId;
    this._timer  = null;
    this._state  = this._seed();
    this._tickMs = 0; /* set in start() */
  }

  /* ── Initial state ──────────────────────────────────────────────── */
  _seed() {
    return {
      phase: 'LIVE',          /* UPCOMING | LIVE | HT | SECOND_HALF | ET | PENALTY | FT */
      minute: 67,
      addedTime: 0,
      score: { home: 2, away: 1 },
      stats: {
        possession:       { home: 54, away: 46 },
        shots:            { home: 14, away: 11 },
        shotsOnTarget:    { home: 6,  away: 5  },
        corners:          { home: 7,  away: 4  },
        yellowCards:      { home: 1,  away: 2  },
        redCards:         { home: 0,  away: 0  },
        fouls:            { home: 10, away: 13 },
        dangerousAttacks: { home: 48, away: 38 },
        xg:               { home: 1.8, away: 1.4 },
      },
      markets: {
        '1x2':     { status:'OPEN', odds:{ '1':1.72,  'X':3.85, '2':4.40 } },
        'dc':      { status:'OPEN', odds:{ '1X':1.20, '12':1.17,'X2':2.05 } },
        'btts':    { status:'OPEN', odds:{ 'Yes':1.65,'No':2.10 } },
        'ou25':    { status:'OPEN', odds:{ 'Over':1.50,'Under':2.55 } },
        'ou35':    { status:'OPEN', odds:{ 'Over':2.10,'Under':1.70 } },
        'ou15':    { status:'OPEN', odds:{ 'Over':1.18,'Under':4.80 } },
        'ah':      { status:'OPEN', odds:{ 'MCI -1':2.15,'ARS +1':1.75,'MCI -2':3.90,'ARS +2':1.30 } },
        'ht':      { status:'OPEN', odds:{ 'HT 1':2.00,'HT X':2.80,'HT 2':4.80 } },
        'cs':      { status:'OPEN', odds:{ '2-1':6.00,'1-0':7.50,'0-0':22.00,'1-1':6.50 } },
        'fgs':     { status:'OPEN', odds:{ 'Haaland':2.80,'Foden':4.50,'De Bruyne':5.00,'Saka':4.20,'Martinelli':5.50,'Odegaard':6.00,'Grealish':5.00 } },
        'corners': { status:'OPEN', odds:{ 'Over 9.5':1.75,'Under 9.5':2.00,'Over 11.5':2.40,'Under 11.5':1.55 } },
        'oddeven': { status:'OPEN', odds:{ 'Odd':1.90,'Even':1.85 } },
      },
      events: [],
      /* Will be checked each tick */
      _pending: [
        { at:70, type:'corner',       team:'home', player:'Foden'  },
        { at:72, type:'yellowCard',   team:'away', player:'Gabriel' },
        { at:75, type:'substitution', team:'home', player:'Doku', playerOff:'Grealish' },
        { at:78, type:'varReview',    team:null,   player:'VAR',   note:'Potential handball check' },
        { at:80, type:'corner',       team:'away', player:'Saka'   },
        { at:82, type:'goal',         team:'away', player:'Havertz', assist:'Saka' },
        { at:84, type:'substitution', team:'away', player:'Havertz', playerOff:'Martinelli' },
        { at:87, type:'corner',       team:'home', player:'De Bruyne' },
        { at:89, type:'yellowCard',   team:'home', player:'Rodri' },
        { at:90, type:'injuryTime',   addedTime:5 },
        { at:93, type:'goal',         team:'home', player:'Haaland', assist:'Foden' },
        { at:95, type:'fullTime' },
      ],
      _popularOdds: {
        mostBet:  { label:'Man City to Win', marketLabel:'Match Winner', odd:1.72, bets:14820 },
        trending: { label:'Over 2.5 Goals',  marketLabel:'O/U 2.5',     odd:1.50, bets:9340  },
        acca:     { label:'MCI Win + BTTS',  marketLabel:'Double',       odd:2.83, bets:6210  },
        value:    { label:'Haaland Scorer',  marketLabel:'First Scorer', odd:2.80, bets:5670  },
      },
    };
  }

  /* ── Lifecycle ──────────────────────────────────────────────────── */
  start() {
    this._schedule();
  }

  stop() {
    clearTimeout(this._timer);
    this._timer = null;
  }

  _schedule() {
    /* Stagger: 5–9 s */
    const delay = 5000 + Math.random() * 4000;
    this._timer = setTimeout(() => {
      this._tick();
      if (this._timer !== null) this._schedule();
    }, delay);
  }

  /* ── Main tick ──────────────────────────────────────────────────── */
  _tick() {
    const s = this._state;

    /* Advance clock */
    if (s.phase === 'LIVE' || s.phase === 'SECOND_HALF' || s.phase === 'ET') {
      s.minute++;
      this._firePending(s.minute);
      this.emit('clock:tick', { minute: s.minute, addedTime: s.addedTime, phase: s.phase });
    }

    /* Odds drift */
    const batch = this._driftOdds();
    if (batch.length) this.emit('odds:batch', batch);

    /* Stats nudge */
    this._nudgeStats();
    this.emit('stats:updated', this._statsSnapshot());

    /* Popular bets update (~every 3rd tick) */
    if (Math.random() < 0.35) {
      this._nudgePopular();
      this.emit('popular:updated', Object.values(s._popularOdds));
    }
  }

  /* ── Pending events ─────────────────────────────────────────────── */
  _firePending(minute) {
    const s = this._state;
    const due = s._pending.filter(e => e.at <= minute);
    s._pending   = s._pending.filter(e => e.at > minute);
    due.forEach(e => {
      s.events.push({ ...e, minute });
      this._applyEvent(e, minute);
    });
  }

  _applyEvent(ev, minute) {
    const s = this._state;
    switch (ev.type) {
      case 'goal': {
        if (ev.team === 'home') s.score.home++;
        else s.score.away++;
        this.emit('score:updated', { ...s.score });
        this.emit('event:added', { ...ev, minute });
        this._onGoal(ev.team);
        break;
      }
      case 'yellowCard':
        s.stats.yellowCards[ev.team]++;
        this.emit('stats:updated', this._statsSnapshot());
        this.emit('event:added', { ...ev, minute });
        break;
      case 'redCard':
        s.stats.redCards[ev.team]++;
        this.emit('stats:updated', this._statsSnapshot());
        this.emit('event:added', { ...ev, minute });
        break;
      case 'corner':
        s.stats.corners[ev.team]++;
        this.emit('stats:updated', this._statsSnapshot());
        this.emit('event:added', { ...ev, minute });
        break;
      case 'varReview':
        this._suspendAll(6000, 'VAR Review in progress');
        this.emit('event:added', { ...ev, minute });
        break;
      case 'substitution':
        this.emit('event:added', { ...ev, minute });
        break;
      case 'injuryTime':
        s.addedTime = ev.addedTime ?? 4;
        this.emit('clock:tick', { minute: s.minute, addedTime: s.addedTime, phase: s.phase });
        this.emit('event:added', { ...ev, minute });
        break;
      case 'fullTime':
        s.phase = 'FT';
        this._suspendAll(0);
        this.emit('match:phase', { phase: 'FT' });
        this.emit('event:added', { ...ev, minute });
        this.stop();
        break;
    }
  }

  /* ── Goal: big odds shift + temporary suspension ────────────────── */
  _onGoal(scoringTeam) {
    const s = this._state;
    /* 10-second suspension while market recalculates */
    this._suspendAll(10000, 'Goal — recalculating odds');

    setTimeout(() => {
      const m = s.markets['1x2'];
      if (!m) return;
      const prev = { ...m.odds };

      if (scoringTeam === 'home') {
        /* Home now more dominant → 1 shortens */
        m.odds['1'] = +(Math.max(1.01, m.odds['1'] - 0.25)).toFixed(2);
        m.odds['X'] = +(m.odds['X'] + 0.45).toFixed(2);
        m.odds['2'] = +(m.odds['2'] + 0.80).toFixed(2);
      } else {
        /* Away equalise / take lead */
        m.odds['2'] = +(Math.max(1.01, m.odds['2'] - 0.35)).toFixed(2);
        m.odds['X'] = +(Math.max(1.01, m.odds['X'] - 0.15)).toFixed(2);
        m.odds['1'] = +(m.odds['1'] + 0.55).toFixed(2);
      }

      /* Emit individual changes */
      const changes = Object.entries(m.odds).map(([sel, newOdd]) => ({
        matchId: this.matchId,
        marketId: '1x2',
        selection: sel,
        oldOdd: prev[sel],
        newOdd,
        direction: newOdd > prev[sel] ? 'up' : 'down',
      }));
      this.emit('odds:batch', changes);

      /* Also shift ou markets */
      ['ou25','ou35'].forEach(id => {
        const mo = s.markets[id];
        if (!mo) return;
        const prevOU = { ...mo.odds };
        /* After a goal, under odds shorten, over lengthen */
        Object.keys(mo.odds).forEach(sel => {
          const delta = sel.startsWith('Over') ? 0.15 : -0.12;
          mo.odds[sel] = +(Math.max(1.01, mo.odds[sel] + delta)).toFixed(2);
        });
        const ouChanges = Object.entries(mo.odds).map(([sel, newOdd]) => ({
          matchId: this.matchId, marketId: id, selection: sel,
          oldOdd: prevOU[sel], newOdd,
          direction: newOdd > prevOU[sel] ? 'up' : 'down',
        }));
        this.emit('odds:batch', ouChanges);
      });
    }, 10500);
  }

  /* ── Suspend all markets ────────────────────────────────────────── */
  _suspendAll(durationMs, reason = '') {
    const markets = this._state.markets;
    Object.keys(markets).forEach(id => {
      markets[id].status = 'SUSPENDED';
      this.emit('market:status', { marketId: id, status: 'SUSPENDED', reason });
    });
    if (durationMs > 0) {
      setTimeout(() => {
        Object.keys(markets).forEach(id => {
          markets[id].status = 'OPEN';
          this.emit('market:status', { marketId: id, status: 'OPEN' });
        });
      }, durationMs);
    }
  }

  /* ── Odds drift (normal, between events) ────────────────────────── */
  _driftOdds() {
    const changes = [];
    const markets = this._state.markets;
    const VOLATILITY = {
      '1x2': .06, 'dc': .03, 'btts': .04,
      'ou25': .05, 'ou35': .06, 'ou15': .03,
      'ah': .05, 'ht': .05, 'cs': .10,
      'fgs': .12, 'corners': .04, 'oddeven': .03,
    };

    Object.entries(markets).forEach(([marketId, mkt]) => {
      if (mkt.status !== 'OPEN') return;
      /* Each market has ~35% chance to update per tick */
      if (Math.random() > 0.35) return;

      const vol = VOLATILITY[marketId] ?? 0.05;
      const prevOdds = { ...mkt.odds };

      Object.entries(mkt.odds).forEach(([sel, cur]) => {
        if (Math.random() > 0.55) return; /* not every selection changes */
        const delta = +(((Math.random() - 0.5) * 2) * vol).toFixed(2);
        const newOdd = +Math.max(1.01, cur + delta).toFixed(2);
        if (newOdd === cur) return;

        mkt.odds[sel] = newOdd;
        changes.push({
          matchId: this.matchId,
          marketId,
          selection: sel,
          oldOdd: cur,
          newOdd,
          direction: newOdd > cur ? 'up' : 'down',
        });
      });
    });

    return changes;
  }

  /* ── Stats nudge ────────────────────────────────────────────────── */
  _nudgeStats() {
    const st = this._state.stats;
    if (Math.random() < 0.5) {
      const t = Math.random() < 0.55 ? 'home' : 'away';
      st.dangerousAttacks[t] += Math.floor(Math.random() * 2) + 1;
    }
    if (Math.random() < 0.15) {
      /* Possession drift */
      const delta = Math.floor(Math.random() * 2);
      if (st.possession.home + delta <= 65 && st.possession.home + delta >= 35) {
        st.possession.home += delta;
        st.possession.away -= delta;
      }
    }
  }

  _statsSnapshot() {
    const st = this._state.stats;
    return {
      home: Object.fromEntries(Object.entries(st).map(([k,v]) => [k, v.home])),
      away: Object.fromEntries(Object.entries(st).map(([k,v]) => [k, v.away])),
    };
  }

  /* ── Popular bets nudge ─────────────────────────────────────────── */
  _nudgePopular() {
    const p = this._state._popularOdds;
    /* Slightly vary bet counts and odds to look live */
    p.mostBet.bets  += Math.floor(Math.random() * 35);
    p.trending.bets += Math.floor(Math.random() * 28);
    p.acca.bets     += Math.floor(Math.random() * 20);
    p.value.bets    += Math.floor(Math.random() * 15);

    /* Mirror the 1x2 home odds into mostBet */
    const live1x2 = this._state.markets['1x2']?.odds['1'];
    if (live1x2) {
      const prev = p.mostBet.odd;
      p.mostBet.odd = +live1x2.toFixed(2);
      p.mostBet.direction = p.mostBet.odd > prev ? 'up' : p.mostBet.odd < prev ? 'down' : null;
    }
  }

  /* ── Public ─────────────────────────────────────────────────────── */
  getState() {
    return JSON.parse(JSON.stringify(this._state));
  }
}

/* ══ API Adapter (stub) ═════════════════════════════════════════════
 *  Fill in _processResponse() to match your actual API schema.
 * ══════════════════════════════════════════════════════════════════ */
class _LOApiAdapter extends _LOEmitter {
  constructor(matchId, opts = {}) {
    super();
    this.matchId  = matchId;
    this._apiUrl  = opts.apiUrl  || 'https://api.example.com/v1';
    this._apiKey  = opts.apiKey  || localStorage.getItem('loApiKey') || '';
    this._pollMs  = opts.pollMs  || 6000;
    this._wsUrl   = opts.wsUrl;   /* Optional WebSocket endpoint */
    this._timer   = null;
    this._ws      = null;
    this._lastState = {};
  }

  start() {
    if (this._wsUrl) {
      this._connectWS();
    } else {
      this._poll();
      this._timer = setInterval(() => this._poll(), this._pollMs);
    }
  }

  stop() {
    clearInterval(this._timer);
    this._timer = null;
    this._ws?.close();
    this._ws = null;
  }

  async _poll() {
    try {
      const r = await fetch(`${this._apiUrl}/matches/${this.matchId}/live`, {
        headers: { 'Authorization': `Bearer ${this._apiKey}` },
        signal: AbortSignal.timeout(5000),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.json();
      this._processResponse(data);
    } catch (err) {
      console.warn('[LiveOdds:ApiAdapter]', err.message);
    }
  }

  _connectWS() {
    this._ws = new WebSocket(this._wsUrl);
    this._ws.onmessage = (e) => {
      try { this._processResponse(JSON.parse(e.data)); } catch (_) {}
    };
    this._ws.onclose = () => {
      /* Reconnect after 3 s */
      setTimeout(() => this._connectWS(), 3000);
    };
  }

  /* ── Transform your API response into LiveOdds events ────────────
   *  Adapt this to your odds provider's schema.
   * ────────────────────────────────────────────────────────────────*/
  _processResponse(data) {
    /* Odds changes */
    if (data.markets) {
      const changes = [];
      Object.entries(data.markets).forEach(([marketId, mkt]) => {
        const prevMkt = this._lastState[marketId]?.odds || {};
        Object.entries(mkt.odds || {}).forEach(([sel, newOdd]) => {
          const oldOdd = prevMkt[sel];
          if (oldOdd !== undefined && oldOdd !== newOdd) {
            changes.push({ matchId:this.matchId, marketId, selection:sel,
                           oldOdd, newOdd, direction: newOdd > oldOdd ? 'up':'down' });
          }
        });
        if (mkt.status && mkt.status !== this._lastState[marketId]?.status) {
          this.emit('market:status', { marketId, status: mkt.status });
        }
      });
      if (changes.length) this.emit('odds:batch', changes);
      this._lastState = data.markets;
    }

    if (data.score)   this.emit('score:updated', data.score);
    if (data.phase)   this.emit('match:phase',   { phase: data.phase });
    if (data.minute !== undefined) this.emit('clock:tick', { minute: data.minute, addedTime: data.addedTime || 0, phase: data.phase });
    if (Array.isArray(data.newEvents)) data.newEvents.forEach(e => this.emit('event:added', e));
    if (data.stats)   this.emit('stats:updated', data.stats);
  }

  getState() { return {}; }
}

/* ══ LiveOddsEngine — main orchestrator ═════════════════════════════
 *  This is what pages interact with.
 * ══════════════════════════════════════════════════════════════════ */
class _LiveOddsEngine extends _LOEmitter {
  constructor() {
    super();
    this._adapter      = null;
    this._running      = false;
    this._flashTimers  = new Map();
    this._slipChanges  = new Map(); /* matchId|market → change */
  }

  /* ── Init ─────────────────────────────────────────────────────── */
  init({ matchId, adapter = 'mock', adapterOptions = {} } = {}) {
    this.stop();
    this.matchId  = matchId;
    this._adapter = adapter === 'api'
      ? new _LOApiAdapter(matchId, adapterOptions)
      : new _LOMockAdapter(matchId);

    /* Forward all adapter events to this engine's listeners */
    ['odds:batch','score:updated','clock:tick','event:added',
     'market:status','match:phase','stats:updated','popular:updated']
      .forEach(ev => this._adapter.on(ev, d => this.emit(ev, d)));

    return this;
  }

  start() {
    if (!this._adapter) throw new Error('[LiveOdds] Call init() first');
    this._adapter.start();
    this._running = true;
    return this;
  }

  stop() {
    this._adapter?.stop();
    this._running = false;
    this._flashTimers.forEach(t => clearTimeout(t));
    this._flashTimers.clear();
    return this;
  }

  isRunning() { return this._running; }
  getState()  { return this._adapter?.getState() ?? {}; }

  /* ── DOM helpers (call these from your page integration) ─────── */

  /**
   * Flash a specific odds button and update its displayed value.
   * @param {Element} btn   — the .odd-btn element
   * @param {number}  newOdd
   * @param {string}  direction — 'up' | 'down'
   */
  flashButton(btn, newOdd, direction) {
    if (!btn) return;
    const key = btn.dataset.matchId + '||' + btn.dataset.market;

    /* Cancel any in-flight flash */
    if (this._flashTimers.has(key)) {
      clearTimeout(this._flashTimers.get(key));
      btn.classList.remove('lo-flash-up', 'lo-flash-down');
      btn.querySelector('.lo-arrow')?.remove();
    }

    /* Update data-odd and displayed value */
    const valEl = btn.querySelector('.odd-val');
    if (valEl) valEl.textContent = newOdd.toFixed(2);
    btn.dataset.odd = newOdd.toFixed(2);

    /* Arrow */
    const arr = document.createElement('span');
    arr.className = `lo-arrow ${direction}`;
    arr.textContent = direction === 'up' ? '▲' : '▼';
    btn.appendChild(arr);

    /* Flash class */
    btn.classList.add(direction === 'up' ? 'lo-flash-up' : 'lo-flash-down');

    const t = setTimeout(() => {
      btn.classList.remove('lo-flash-up', 'lo-flash-down');
      btn.querySelector('.lo-arrow')?.remove();
      this._flashTimers.delete(key);
    }, 1400);
    this._flashTimers.set(key, t);
  }

  /**
   * Apply a market status class to its block element.
   * @param {Element} block   — the .market-block element
   * @param {string}  status  — 'OPEN' | 'LOCKED' | 'SUSPENDED'
   */
  applyMarketStatus(block, status) {
    if (!block) return;
    block.classList.remove('lo-locked', 'lo-suspended');
    const tag = block.querySelector('.lo-market-status-tag');
    if (status === 'LOCKED') {
      block.classList.add('lo-locked');
      if (tag) { tag.className = 'lo-market-status-tag locked'; tag.textContent = '🔒 Locked'; }
    } else if (status === 'SUSPENDED') {
      block.classList.add('lo-suspended');
      if (tag) { tag.className = 'lo-market-status-tag suspended'; tag.textContent = '⚠ Suspended'; }
    } else {
      if (tag) { tag.className = 'lo-market-status-tag open'; tag.textContent = ''; }
    }
  }

  /* ── Bet slip change tracking ────────────────────────────────── */
  trackSlipChange(matchId, market, oldOdd, newOdd, direction) {
    const key = matchId + '||' + market;
    const existing = this._slipChanges.get(key);
    this._slipChanges.set(key, {
      matchId, market,
      oldOdd: existing?.oldOdd ?? oldOdd,
      newOdd, direction,
    });
  }

  getSlipChanges()    { return Array.from(this._slipChanges.values()); }
  clearSlipChanges()  { this._slipChanges.clear(); }
  hasSlipChanges()    { return this._slipChanges.size > 0; }
}

/* ══ Singleton ══════════════════════════════════════════════════════ */
window.LiveOdds = new _LiveOddsEngine();
