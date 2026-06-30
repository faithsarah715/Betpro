/**
 * BETPRO Live Centre — Momentum Graph
 * Canvas-based animated momentum/pressure chart.
 *
 * API
 * ────
 *  LCMomentum.init(canvasId, options?)
 *  LCMomentum.setData(minuteDataArray)  → [{ min, home, away }]
 *  LCMomentum.push(minuteEntry)         → add one minute
 *  LCMomentum.resize()
 *  LCMomentum.destroy()
 */
'use strict';

const LCMomentum = (() => {
  let _canvas, _ctx, _data = [], _raf, _drawn = 0;
  let _homeColor = '#b8f31d', _awayColor = '#ff5b70';
  let _SMOOTH = true;

  /* ── Draw helpers ─────────────────────────────────────────────── */
  function _gradient(ctx, x0, y0, x1, y1, color, alpha0, alpha1) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, color.replace(')', `,${alpha0})`).replace('rgb', 'rgba'));
    g.addColorStop(1, color.replace(')', `,${alpha1})`).replace('rgb', 'rgba'));
    return g;
  }

  function hexToRgb(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgb(${r},${g},${b})`;
  }

  function _drawGrid(ctx, W, H, pad) {
    const inner = { x: pad.l, y: pad.t, w: W - pad.l - pad.r, h: H - pad.t - pad.b };
    /* Background */
    ctx.fillStyle = 'rgba(13,19,29,0.0)';
    ctx.fillRect(0, 0, W, H);

    /* Horizontal lines */
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth   = 1;
    for (let pct of [25, 50, 75]) {
      const y = inner.y + inner.h * (1 - pct / 100);
      ctx.beginPath(); ctx.moveTo(inner.x, y); ctx.lineTo(inner.x + inner.w, y); ctx.stroke();
    }

    /* Center baseline */
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth   = 1;
    const cy = inner.y + inner.h / 2;
    ctx.beginPath(); ctx.moveTo(inner.x, cy); ctx.lineTo(inner.x + inner.w, cy); ctx.stroke();

    /* Danger zone fill (top 30%) */
    const dangerH = inner.h * 0.3;
    const dangerGrad = ctx.createLinearGradient(0, inner.y, 0, inner.y + dangerH);
    dangerGrad.addColorStop(0, 'rgba(184,243,29,0.04)');
    dangerGrad.addColorStop(1, 'rgba(184,243,29,0)');
    ctx.fillStyle = dangerGrad;
    ctx.fillRect(inner.x, inner.y, inner.w, dangerH);

    /* Danger zone for away (bottom 30%) */
    const awayDangerGrad = ctx.createLinearGradient(0, inner.y + inner.h - dangerH, 0, inner.y + inner.h);
    awayDangerGrad.addColorStop(0, 'rgba(255,91,112,0)');
    awayDangerGrad.addColorStop(1, 'rgba(255,91,112,0.04)');
    ctx.fillStyle = awayDangerGrad;
    ctx.fillRect(inner.x, inner.y + inner.h - dangerH, inner.w, dangerH);

    /* Axis labels */
    ctx.fillStyle  = 'rgba(141,154,171,0.6)';
    ctx.font       = '10px Inter, sans-serif';
    ctx.textAlign  = 'center';
    /* Minute labels */
    const maxMin = _data.length ? _data[_data.length - 1].min : 90;
    for (let m of [15, 30, 45, 60, 75, 90]) {
      if (m > maxMin + 5) continue;
      const x = inner.x + (m / (maxMin || 90)) * inner.w;
      ctx.fillText(m + "'", x, H - pad.b / 2 + 2);
    }

    /* Y-axis labels */
    ctx.textAlign = 'right';
    ctx.fillStyle = hexToRgb(_homeColor).replace('rgb', 'rgba').replace(')', ',0.5)');
    ctx.fillText('ATT', inner.x - 4, inner.y + 10);
    ctx.fillStyle = hexToRgb(_awayColor).replace('rgb', 'rgba').replace(')', ',0.5)');
    ctx.fillText('DEF', inner.x - 4, inner.y + inner.h - 4);
  }

  function _buildPath(pts) {
    if (!pts.length) return;
    _ctx.moveTo(pts[0].x, pts[0].y);
    if (_SMOOTH && pts.length > 2) {
      for (let i = 1; i < pts.length - 1; i++) {
        const cx = (pts[i].x + pts[i + 1].x) / 2;
        const cy = (pts[i].y + pts[i + 1].y) / 2;
        _ctx.quadraticCurveTo(pts[i].x, pts[i].y, cx, cy);
      }
      _ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    } else {
      pts.slice(1).forEach(p => _ctx.lineTo(p.x, p.y));
    }
  }

  function _draw(visibleCount) {
    if (!_canvas || !_ctx) return;
    const W = _canvas.width, H = _canvas.height;
    const pad = { l: 28, r: 12, t: 14, b: 26 };
    const inner = { x: pad.l, y: pad.t, w: W - pad.l - pad.r, h: H - pad.t - pad.b };

    _ctx.clearRect(0, 0, W, H);
    _drawGrid(_ctx, W, H, pad);

    if (!_data.length) return;

    const slice  = _data.slice(0, visibleCount || _data.length);
    const maxMin = _data[_data.length - 1].min || 90;

    function toXY(d, val) {
      const x = inner.x + (d.min / maxMin) * inner.w;
      /* home: val maps 0→bottom, 100→top half; away: val maps 0→top, 100→bottom half */
      const y = inner.y + inner.h * (1 - val / 200); /* scale 100→0.5 (center) */
      return { x, y };
    }

    /* Home pressure (above center) */
    const homePts  = slice.map(d => toXY(d, d.home));
    const awayPts  = slice.map(d => ({ x: toXY(d, 0).x, y: inner.y + inner.h * (1 - (100 - d.away) / 200) }));

    /* ── Home area ──────────────────────────────────────────────── */
    if (homePts.length > 1) {
      const hGrad = ctx => {
        const g = ctx.createLinearGradient(0, inner.y, 0, inner.y + inner.h / 2);
        g.addColorStop(0, 'rgba(184,243,29,0.35)');
        g.addColorStop(1, 'rgba(184,243,29,0.02)');
        return g;
      };
      _ctx.beginPath();
      _buildPath(homePts);
      _ctx.lineTo(homePts[homePts.length - 1].x, inner.y + inner.h / 2);
      _ctx.lineTo(inner.x, inner.y + inner.h / 2);
      _ctx.closePath();
      _ctx.fillStyle = hGrad(_ctx);
      _ctx.fill();

      _ctx.beginPath();
      _buildPath(homePts);
      _ctx.strokeStyle = _homeColor;
      _ctx.lineWidth   = 2;
      _ctx.stroke();
    }

    /* ── Away area ──────────────────────────────────────────────── */
    if (awayPts.length > 1) {
      const aGrad = ctx => {
        const g = ctx.createLinearGradient(0, inner.y + inner.h / 2, 0, inner.y + inner.h);
        g.addColorStop(0, 'rgba(255,91,112,0.02)');
        g.addColorStop(1, 'rgba(255,91,112,0.35)');
        return g;
      };
      _ctx.beginPath();
      _buildPath(awayPts);
      _ctx.lineTo(awayPts[awayPts.length - 1].x, inner.y + inner.h / 2);
      _ctx.lineTo(inner.x, inner.y + inner.h / 2);
      _ctx.closePath();
      _ctx.fillStyle = aGrad(_ctx);
      _ctx.fill();

      _ctx.beginPath();
      _buildPath(awayPts);
      _ctx.strokeStyle = _awayColor;
      _ctx.lineWidth   = 2;
      _ctx.stroke();
    }

    /* ── Goal event markers ─────────────────────────────────────── */
    slice.forEach(d => {
      if (!d.goal) return;
      const pt = toXY(d, d.home);
      _ctx.beginPath();
      _ctx.arc(pt.x, inner.y + inner.h / 2, 6, 0, Math.PI * 2);
      _ctx.fillStyle = d.goal === 'home' ? _homeColor : _awayColor;
      _ctx.fill();
      _ctx.strokeStyle = '#070b12';
      _ctx.lineWidth = 2;
      _ctx.stroke();
    });

    /* ── Current minute indicator ───────────────────────────────── */
    if (slice.length && slice.length === _data.length) {
      const last = homePts[homePts.length - 1];
      _ctx.beginPath();
      _ctx.setLineDash([3, 3]);
      _ctx.moveTo(last.x, inner.y);
      _ctx.lineTo(last.x, inner.y + inner.h);
      _ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      _ctx.lineWidth = 1;
      _ctx.stroke();
      _ctx.setLineDash([]);
      /* Dot */
      _ctx.beginPath();
      _ctx.arc(last.x, last.y, 4, 0, Math.PI * 2);
      _ctx.fillStyle = _homeColor;
      _ctx.fill();
    }
  }

  /* ── Animated intro draw ────────────────────────────────────────── */
  function _animateDraw() {
    let frame = 0;
    const total = _data.length;
    const step  = Math.ceil(total / 40); /* ~40 frames to draw */
    function tick() {
      frame = Math.min(frame + step, total);
      _draw(frame);
      if (frame < total) _raf = requestAnimationFrame(tick);
    }
    if (_raf) cancelAnimationFrame(_raf);
    _raf = requestAnimationFrame(tick);
  }

  /* ── Public API ─────────────────────────────────────────────────── */
  return {
    init(canvasId, opts = {}) {
      _canvas = document.getElementById(canvasId);
      if (!_canvas) return;
      _ctx       = _canvas.getContext('2d');
      _homeColor = opts.homeColor || '#b8f31d';
      _awayColor = opts.awayColor || '#ff5b70';
      _SMOOTH    = opts.smooth !== false;
      this.resize();
      window.addEventListener('resize', () => this.resize());
    },

    setData(arr) {
      _data = (arr || []).slice();
      _animateDraw();
    },

    push(entry) {
      _data.push(entry);
      _draw(_data.length);
    },

    redraw() { _draw(_data.length); },

    resize() {
      if (!_canvas) return;
      const parent = _canvas.parentElement;
      if (!parent) return;
      const dpr = window.devicePixelRatio || 1;
      const w   = parent.clientWidth  || 340;
      const h   = parent.clientHeight || 130;
      _canvas.width  = w * dpr;
      _canvas.height = h * dpr;
      _canvas.style.width  = w + 'px';
      _canvas.style.height = h + 'px';
      _ctx.scale(dpr, dpr);
      _draw(_data.length);
    },

    destroy() {
      if (_raf) cancelAnimationFrame(_raf);
      window.removeEventListener('resize', () => this.resize());
    },
  };
})();
