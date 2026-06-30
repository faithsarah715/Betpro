/**
 * BETPRO Live Centre — Pitch Visualizer
 * Canvas football pitch with animated ball, events, attack zones.
 *
 * API
 * ────
 *  LCPitch.init(canvasId, home, away)
 *  LCPitch.setBall(x, y)         → 0-1 normalized coords
 *  LCPitch.flashGoal(team)       → 'home'|'away'
 *  LCPitch.showCorner(side)      → 'hl'|'hr'|'al'|'ar'
 *  LCPitch.showCard(team, type)  → type: 'yellow'|'red'
 *  LCPitch.showAttack(team)      → attack arrow
 *  LCPitch.resize()
 *  LCPitch.destroy()
 */
'use strict';

const LCPitch = (() => {
  let _c, _ctx;
  let _homeColor = '#6CABDD', _awayColor = '#EF0107';
  let _ball = { x: 0.5, y: 0.5 };
  let _targetBall = { x: 0.5, y: 0.5 };
  let _raf = null;
  let _effects = [];  /* { type, data, born, duration } */
  let _attackZones = []; /* { team, x, y, born } */
  let _cornerFlash = null; /* { side, born } */

  const ATTACK_LIFE = 2500;
  const CORNER_LIFE = 3000;

  /* ── Pitch drawing ───────────────────────────────────────────── */
  function _drawPitch(W, H) {
    const ctx = _ctx;

    /* Grass */
    const grassGrad = ctx.createLinearGradient(0, 0, 0, H);
    grassGrad.addColorStop(0, '#1a3a1a');
    grassGrad.addColorStop(0.5, '#1e421e');
    grassGrad.addColorStop(1, '#1a3a1a');
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, 0, W, H);

    /* Grass stripes */
    ctx.save();
    const stripeW = W / 10;
    for (let i = 0; i < 10; i++) {
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.025)';
        ctx.fillRect(i * stripeW, 0, stripeW, H);
      }
    }
    ctx.restore();

    const lw = 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth   = lw;

    /* Outer boundary */
    const mx = W * 0.04, my = H * 0.06;
    const pw = W - mx * 2, ph = H - my * 2;
    ctx.strokeRect(mx, my, pw, ph);

    /* Centre line */
    ctx.beginPath(); ctx.moveTo(W / 2, my); ctx.lineTo(W / 2, my + ph); ctx.stroke();

    /* Centre circle */
    ctx.beginPath(); ctx.arc(W / 2, H / 2, ph * 0.14, 0, Math.PI * 2); ctx.stroke();

    /* Centre spot */
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fill();

    /* HOME penalty area (left) */
    const pa_w = pw * 0.22, pa_h = ph * 0.52;
    const pa_y = (H - pa_h) / 2;
    ctx.strokeRect(mx, pa_y, pa_w, pa_h);

    /* HOME 6-yard box */
    const sby_w = pw * 0.08, sby_h = ph * 0.26;
    const sby_y = (H - sby_h) / 2;
    ctx.strokeRect(mx, sby_y, sby_w, sby_h);

    /* HOME penalty spot */
    ctx.beginPath(); ctx.arc(mx + pw * 0.12, H / 2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    /* HOME penalty arc */
    ctx.beginPath(); ctx.arc(mx + pw * 0.12, H / 2, ph * 0.14, -Math.PI * 0.35, Math.PI * 0.35); ctx.stroke();

    /* AWAY penalty area (right) */
    ctx.strokeRect(mx + pw - pa_w, pa_y, pa_w, pa_h);

    /* AWAY 6-yard box */
    ctx.strokeRect(mx + pw - sby_w, sby_y, sby_w, sby_h);

    /* AWAY penalty spot */
    ctx.beginPath(); ctx.arc(mx + pw - pw * 0.12, H / 2, 2.5, 0, Math.PI * 2); ctx.fill();

    /* AWAY penalty arc */
    ctx.beginPath(); ctx.arc(mx + pw - pw * 0.12, H / 2, ph * 0.14, Math.PI - Math.PI * 0.35, Math.PI + Math.PI * 0.35); ctx.stroke();

    /* HOME goal */
    const goalH = ph * 0.14, goalD = pw * 0.022;
    ctx.strokeRect(mx - goalD, (H - goalH) / 2, goalD, goalH);
    /* AWAY goal */
    ctx.strokeRect(mx + pw, (H - goalH) / 2, goalD, goalH);

    /* Corner arcs */
    for (const [cx, cy, sa, ea] of [
      [mx, my, 0, Math.PI / 2],
      [mx + pw, my, Math.PI / 2, Math.PI],
      [mx + pw, my + ph, Math.PI, 1.5 * Math.PI],
      [mx, my + ph, 1.5 * Math.PI, 2 * Math.PI],
    ]) {
      ctx.beginPath(); ctx.arc(cx, cy, 7, sa, ea); ctx.stroke();
    }
  }

  /* ── Get pitch inner bounds ─────────────────────────────────── */
  function _inner(W, H) {
    const mx = W * 0.04, my = H * 0.06;
    return { mx, my, pw: W - mx * 2, ph: H - my * 2 };
  }

  /* ── Coordinate mapping ─────────────────────────────────────── */
  function _toCanvas(nx, ny, W, H) {
    const { mx, my, pw, ph } = _inner(W, H);
    return { x: mx + nx * pw, y: my + ny * ph };
  }

  /* ── Ball animation ─────────────────────────────────────────── */
  function _lerpBall() {
    const speed = 0.08;
    _ball.x += (_targetBall.x - _ball.x) * speed;
    _ball.y += (_targetBall.y - _ball.y) * speed;
  }

  /* ── Draw effects ───────────────────────────────────────────── */
  function _drawEffects(W, H, now) {
    const alive = [];
    for (const ef of _effects) {
      const age  = now - ef.born;
      const t    = Math.min(age / ef.duration, 1);
      if (t >= 1) continue;
      alive.push(ef);

      const { x, y } = _toCanvas(ef.x, ef.y, W, H);
      const ctx = _ctx;

      if (ef.type === 'goal') {
        const radius = 12 + t * 40;
        const alpha  = (1 - t) * 0.8;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = ef.team === 'home' ? `rgba(184,243,29,${alpha})` : `rgba(255,91,112,${alpha})`;
        ctx.lineWidth   = 3 * (1 - t);
        ctx.stroke();
        /* Inner pulse */
        ctx.beginPath();
        ctx.arc(x, y, radius / 2, 0, Math.PI * 2);
        ctx.fillStyle = ef.team === 'home' ? `rgba(184,243,29,${alpha * 0.4})` : `rgba(255,91,112,${alpha * 0.4})`;
        ctx.fill();
        /* ⚽ label */
        if (t < 0.5) {
          ctx.fillStyle = `rgba(255,255,255,${(1 - t * 2) * 0.9})`;
          ctx.font       = `bold ${14 + t * 10}px Inter, sans-serif`;
          ctx.textAlign  = 'center';
          ctx.fillText('⚽ GOAL!', x, y - radius - 4);
        }
      } else if (ef.type === 'card') {
        const alpha = t < 0.7 ? 1 : (1 - t) * 3.3;
        const cw = 12, ch = 17;
        ctx.globalAlpha = alpha;
        ctx.fillStyle   = ef.cardType === 'red' ? '#f87171' : '#fbbf24';
        ctx.beginPath();
        ctx.roundRect(x - cw / 2, y - ch / 2 - t * 10, cw, ch, 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (ef.type === 'attack') {
        const alpha = t < 0.6 ? t / 0.6 : (1 - t) / 0.4;
        const arrowLen = 30;
        const dir  = ef.team === 'home' ? 1 : -1;
        ctx.save();
        ctx.globalAlpha = alpha * 0.7;
        ctx.strokeStyle = ef.team === 'home' ? '#b8f31d' : '#ff5b70';
        ctx.lineWidth   = 2;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + dir * arrowLen, y);
        ctx.stroke();
        ctx.setLineDash([]);
        /* Arrowhead */
        ctx.fillStyle = ef.team === 'home' ? '#b8f31d' : '#ff5b70';
        ctx.beginPath();
        ctx.moveTo(x + dir * arrowLen, y);
        ctx.lineTo(x + dir * (arrowLen - 8), y - 5);
        ctx.lineTo(x + dir * (arrowLen - 8), y + 5);
        ctx.fill();
        ctx.restore();
      }
    }
    _effects = alive;
  }

  /* ── Draw ball ──────────────────────────────────────────────── */
  function _drawBall(W, H, now) {
    const { x, y } = _toCanvas(_ball.x, _ball.y, W, H);
    const ctx = _ctx;
    /* Glow */
    const pulse = 0.5 + 0.5 * Math.sin(now / 400);
    const glow  = ctx.createRadialGradient(x, y, 0, x, y, 10 + pulse * 4);
    glow.addColorStop(0, 'rgba(255,255,255,0.5)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 10 + pulse * 4, 0, Math.PI * 2); ctx.fill();
    /* Ball */
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.strokeStyle = '#222'; ctx.lineWidth = 1; ctx.stroke();
  }

  /* ── Draw corner flash ──────────────────────────────────────── */
  function _drawCorner(W, H, now) {
    if (!_cornerFlash) return;
    const age = now - _cornerFlash.born;
    if (age > CORNER_LIFE) { _cornerFlash = null; return; }
    const { mx, my, pw, ph } = _inner(W, H);
    const t    = age / CORNER_LIFE;
    const alpha = t < 0.5 ? 1 : (1 - (t - 0.5) * 2);
    const side = _cornerFlash.side;
    const cx = side.endsWith('l') ? mx : mx + pw;
    const cy = side.startsWith('h') ? my + ph : my;
    _ctx.beginPath();
    _ctx.arc(cx, cy, 9 + Math.sin(age / 200) * 3, 0, Math.PI * 2);
    _ctx.fillStyle = `rgba(251,191,36,${alpha * 0.8})`;
    _ctx.fill();
    _ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
    _ctx.lineWidth = 2;
    _ctx.stroke();
  }

  /* ── Render loop ────────────────────────────────────────────── */
  function _render() {
    if (!_c || !_ctx) return;
    const W = _c.width / (window.devicePixelRatio || 1);
    const H = _c.height / (window.devicePixelRatio || 1);
    const now = performance.now();

    _ctx.clearRect(0, 0, _c.width, _c.height);
    _ctx.save();
    const dpr = window.devicePixelRatio || 1;
    _ctx.scale(dpr, dpr);

    _drawPitch(W, H);
    _lerpBall();
    _drawCorner(W, H, now);
    _drawEffects(W, H, now);
    _drawBall(W, H, now);

    _ctx.restore();
    _raf = requestAnimationFrame(_render);
  }

  /* ── Public API ─────────────────────────────────────────────── */
  return {
    init(canvasId, home = {}, away = {}) {
      _c   = document.getElementById(canvasId);
      if (!_c) return;
      _ctx        = _c.getContext('2d');
      _homeColor  = home.color || '#6CABDD';
      _awayColor  = away.color || '#EF0107';
      _effects    = [];
      this.resize();
      window.addEventListener('resize', () => this.resize());
      _render();
    },

    setBall(nx, ny) {
      /* Clamp to pitch inner area */
      _targetBall = { x: Math.max(0.02, Math.min(0.98, nx)), y: Math.max(0.08, Math.min(0.92, ny)) };
    },

    flashGoal(team) {
      const x = team === 'home' ? 0.03 : 0.97;
      _effects.push({ type:'goal', team, x, y:0.5, born:performance.now(), duration:2200 });
    },

    showCorner(side) {
      /* side: 'hl'=home left, 'hr'=home right, 'al'=away left, 'ar'=away right */
      _cornerFlash = { side, born: performance.now() };
      /* Move ball to corner position */
      const x = side.endsWith('l') ? 0.02 : 0.98;
      const y = side.startsWith('h') ? 0.95 : 0.05;
      this.setBall(x, y);
    },

    showCard(team, type) {
      const x = team === 'home' ? 0.3 : 0.7;
      _effects.push({ type:'card', cardType:type, team, x, y:0.5, born:performance.now(), duration:2000 });
    },

    showAttack(team) {
      const x = team === 'home' ? 0.35 + Math.random() * 0.25 : 0.4 + Math.random() * 0.25;
      const y = 0.25 + Math.random() * 0.5;
      _effects.push({ type:'attack', team, x, y, born:performance.now(), duration:ATTACK_LIFE });
      /* Move ball toward goal */
      this.setBall(team === 'home' ? 0.65 + Math.random() * 0.25 : 0.1 + Math.random() * 0.25, 0.3 + Math.random() * 0.4);
    },

    resize() {
      if (!_c) return;
      const parent = _c.parentElement;
      if (!parent) return;
      const dpr = window.devicePixelRatio || 1;
      const w   = parent.clientWidth  || 400;
      const h   = parent.clientHeight || 240;
      _c.width  = w * dpr;
      _c.height = h * dpr;
      _c.style.width  = w + 'px';
      _c.style.height = h + 'px';
    },

    destroy() {
      if (_raf) cancelAnimationFrame(_raf);
      window.removeEventListener('resize', () => this.resize());
    },
  };
})();
