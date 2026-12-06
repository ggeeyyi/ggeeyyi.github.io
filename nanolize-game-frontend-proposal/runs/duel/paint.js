/* Painting Ember Duel: one state of the kernel (kernel.js) drawn as the white-box page shows it. Side view, y up.
   Plain shapes: a fighter is the boxes it can be hit in (p1 filled, p2 outlined), with a mark for its facing, a bar for
   its guard, the box its attack hits with while that box is live, embers, and the game's own heads-up line.
   DU.paint(canvas, S, opts)   opts: focus (a world rectangle [x0, y0, x1, y1]; else the whole stage, letterboxed),
     hud, ids, ghost (the reference shape dashed under a lowered level), tint {F01: 'ok'|'info'|'warn'|'bad'|'ink'|'haze'}
     (that element's own geometry in a state colour of the interface).
   DU.reel(canvas, opts) plays rounds on its own clock (the page opened by itself). */
(function () {
  'use strict';
  const DU = window.DU, TAU = Math.PI * 2, W = DU.W, H = DU.H, HW = DU.HW, M = DU.MOVES;
  const HINT = { flash: '#FF9F1C', hit: '#FF4D6D', block: '#3FD0FF' };
  let INK = null;
  function inks() { if (INK) return INK; const cs = getComputedStyle(document.documentElement), v = (n, d) => cs.getPropertyValue(n).trim() || d;
    INK = { bg: v('--bg', '#050607'), panel: v('--panel', '#0C0E10'), panel2: v('--panel-2', '#15181B'), ink: v('--ink', '#F2F4F5'), ink2: v('--ink-2', '#B5BBC1'), ink3: v('--ink-3', '#7C848B'), line: v('--line', '#2B3036'), line2: v('--line-2', '#1D2125'),
      ok: v('--ok', '#76B900'), info: v('--info', '#248FFF'), warn: v('--warn', '#FDD506'), bad: v('--bad', '#E6364E'), mono: v('--mono', 'monospace') }; return INK; }

  DU.paint = function (cv, S, o) {
    o = o || {}; const c = inks(), dpr = Math.min(2, window.devicePixelRatio || 1), cw = cv.clientWidth || 300, ch = cv.clientHeight || 200;
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cw, ch); g.lineCap = 'round'; g.lineJoin = 'round';
    /* the view: a camera's rectangle (a little floor is kept under a rectangle that ends at the ground), or the stage */
    const cam = o.focus, f = cam ? [cam[0], cam[1] - (cam[1] < .3 ? .5 : 0), cam[2], cam[3]] : [-.5, -.8, W + .5, H + .1], pad = o.pad === undefined ? 6 : o.pad;
    const band = o.hud ? (cw < 420 ? 24 : 30) : 0;                                                    // the heads-up line has its own band over the picture
    const s = Math.min((cw - 2 * pad) / (f[2] - f[0]), (ch - 2 * pad - band) / (f[3] - f[1])), ox = (cw - (f[2] - f[0]) * s) / 2 - f[0] * s, top = band + (ch - band - (f[3] - f[1]) * s) / 2, oy = top + f[3] * s, X = x => ox + x * s, Y = y => oy - y * s;
    const L = S ? S.L : DU.levels(o.levels), T = S ? S.tick : 0, open = L.F08 === 0, xa = open ? -80 : 0, xb = open ? W + 80 : W;
    const tint = el => { const t = o.tint && o.tint[el]; return !t ? null : t === 'haze' ? c.ok : c[t] || t; }   /* a colour the frontend sends is used as it is */, hazy = el => !!(o.tint && o.tint[el] === 'haze');
    const glow = el => { if (hazy(el)) { g.shadowColor = c.ok; g.shadowBlur = 10; g.globalAlpha = .55; } }, unglow = () => { g.shadowBlur = 0; g.globalAlpha = 1; };
    const dash = on => g.setLineDash(on ? [Math.max(2, s * .12), Math.max(2, s * .1)] : []);
    const line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(X(x0), Y(y0)); g.lineTo(X(x1), Y(y1)); g.stroke(); };
    const rect = b => { g.beginPath(); g.rect(X(b[0]), Y(b[3]), (b[2] - b[0]) * s, (b[3] - b[1]) * s); };
    const circ = (x, y, r, min) => { g.beginPath(); g.arc(X(x), Y(y), Math.max(min || .5, r * s), 0, TAU); };
    const label = (text, x, py, col, align) => { g.font = '500 ' + (s < 22 ? 9 : 10) + 'px ' + c.mono; g.fillStyle = col || c.ink3; g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.fillText(text, X(x), py); };

    /* the stage: floor, a mark every 2 m, the two edges at the level of F08 (thick: a wall that pushes out; thin: a hard wall; dashed: not in the kernel) */
    g.fillStyle = c.panel; g.fillRect(X(xa), Y(H), (xb - xa) * s, H * s);
    g.fillStyle = c.panel2; g.fillRect(X(xa), Y(0), (xb - xa) * s, .8 * s);
    g.strokeStyle = c.line2; g.lineWidth = 1; g.beginPath(); for (let x = 2; x < W; x += 2) { g.moveTo(X(x), Y(0)); g.lineTo(X(x), Y(H)); } for (let y = 2; y < H; y += 2) { g.moveTo(X(xa), Y(y)); g.lineTo(X(xb), Y(y)); } g.stroke();
    g.strokeStyle = c.line; g.beginPath(); g.moveTo(X(xa), Y(0)); g.lineTo(X(xb), Y(0)); for (let x = 0; x <= W; x += 1) { g.moveTo(X(x), Y(0)); g.lineTo(X(x), Y(0) + (x % 2 ? 3 : 5)); } g.stroke();
    [0, W].forEach(x => { glow('F08'); g.strokeStyle = tint('F08') || (L.F08 ? c.ink2 : c.ink3); g.lineWidth = L.F08 === 2 ? Math.max(2.5, .16 * s) : 1.2; g.lineCap = 'butt'; dash(open); line(x, 0, x, H); dash(false); g.lineCap = 'round'; unglow();
      if (o.ghost && L.F08 < 2) { g.strokeStyle = c.ink; g.lineWidth = 1; g.globalAlpha = .6; g.setLineDash([2, 3]); g.strokeRect(X(x - .08), Y(H), .16 * s, H * s); g.setLineDash([]); g.globalAlpha = 1; } });
    if (!S) return;

    for (const p of S.f) { const hb = DU.hurt(S, p), top = hb.reduce((m, b) => Math.max(m, b[3]), 0), d = p.face, x = p.x, y = p.y, inv = p.st === 'down' || p.st === 'wake', mine = p.side === 0;
      /* under the body: the slide of a pushback (F05), the arc of a hop (F06) */
      if (p.pv) { glow('F05'); g.strokeStyle = tint('F05') || c.ink3; g.lineWidth = 1.2; dash(true); line(p.px, .06, x, .06); dash(false); unglow(); }
      if (p.air) { const a = p.air; glow('F06'); g.strokeStyle = tint('F06') || c.ink3; g.lineWidth = 1.2; dash(true); g.beginPath(); for (let k = 0; k <= 16; k++) { const q = k / 16, px = X(a.lx + a.dir * DU.FWD * q), py = Y(4 * DU.APEX * q * (1 - q)); if (k) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); dash(false); unglow(); }
      /* the body: where it can be hit, at the level of F02 (dashed while nothing hits it: down, waking up) */
      glow('F02'); const col = tint('F02'), base = hazy('F02') ? .55 : 1;
      hb.forEach(b => { rect(b); if (mine) { g.fillStyle = col || c.ink; g.globalAlpha = base * (inv ? .38 : .92); g.fill(); } else { g.fillStyle = c.panel; g.globalAlpha = base; g.fill(); g.strokeStyle = col || c.ink; g.lineWidth = 1.5; g.globalAlpha = base * (inv ? .6 : 1); dash(inv); g.stroke(); dash(false); } });
      unglow();
      if (o.ghost && L.F02 < 2) { g.save(); g.globalCompositeOperation = 'difference'; g.strokeStyle = '#fff'; g.lineWidth = 1; g.globalAlpha = .75; g.setLineDash([2, 3]); DU.hurt(S, p, 2).forEach(b => { rect(b); g.stroke(); }); g.restore(); }
      /* which way it faces (F09) */
      if (p.st !== 'down') { glow('F09'); g.beginPath(); g.moveTo(X(x + d * .4), Y(top - .4)); g.lineTo(X(x + d * .62), Y(top - .28)); g.lineTo(X(x + d * .4), Y(top - .16)); g.closePath(); const fc = tint('F09') || c.ink; if (mine) { g.fillStyle = fc; g.fill(); } else { g.strokeStyle = fc; g.lineWidth = 1.5; g.stroke(); } unglow(); }
      /* the limb of a move (the page's own drawing: it reaches out over the start-up and comes back), an ember being lit */
      if (p.st === 'move' && DU.STRIKE[p.mv]) { const m = M[p.mv], k = p.mt, ext = k <= m.su ? k / m.su : k <= m.su + m.ac ? 1 : Math.max(0, 1 - (k - m.su - m.ac) / (m.rc * .6)), yy = y + (m.y[0] + m.y[1]) / 2;
        g.strokeStyle = c.ink2; g.lineWidth = Math.max(1.5, .09 * s); line(x + d * HW, yy, x + d * (HW + (m.max - HW) * ext), yy); }
      if (p.st === 'move' && p.mv === 'ember' && p.mt <= M.ember.su) { circ(x + d * .56, y + M.ember.y, .04 + .1 * p.mt / M.ember.su, 1.5); g.fillStyle = HINT.flash; g.fill(); }
      /* the guard (F12): a bar in front, over the upper half (high), the lower half (low), or all of it (one guard) */
      if (p.st === 'guard' || p.st === 'block') { const one = L.F12 === 0; glow('F12'); g.strokeStyle = tint('F12') || c.ink; g.lineWidth = Math.max(2.5, .09 * s); g.lineCap = 'butt'; line(x + d * .56, y + (one || p.gh === 'low' ? 0 : .9), x + d * .56, y + (one || p.gh === 'high' ? 1.8 : .9)); unglow();
        if (o.ghost && one) { g.strokeStyle = c.ink; g.lineWidth = 1; g.globalAlpha = .7; g.setLineDash([2, 3]); line(x + d * .7, y + (p.gh === 'low' ? 0 : .9), x + d * .7, y + (p.gh === 'high' ? 1.8 : .9)); g.setLineDash([]); g.globalAlpha = 1; } g.lineCap = 'round'; }
      /* the box the attack hits with on this tick (F01; F03 says on which ticks there is one) */
      if (p.box) { glow('F01'); const hc = tint('F01') || HINT.flash; rect(p.box); g.fillStyle = hc; g.globalAlpha *= .32; g.fill(); g.globalAlpha = hazy('F01') ? .55 : 1; g.strokeStyle = hc; g.lineWidth = 1.5; g.stroke(); unglow(); }
      if (o.ghost && (L.F01 < 2 || L.F03 < 2)) { const rb = DU.hitbox(S, p, 2, 2); if (rb) { rect(rb); g.strokeStyle = c.ink; g.lineWidth = 1; g.globalAlpha = .75; g.setLineDash([2, 3]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; } }
      /* over the head: health; the frames of a move with the window it can hit in (F03); stun left (F04); a kept command (F11) */
      const bw = .8 * s, bx = X(x - .4), by = Y(top + .16); g.fillStyle = c.line; g.fillRect(bx, by, bw, 2); g.fillStyle = c.ink2; g.fillRect(bx, by, bw * p.hp / DU.HP, 2);
      if (p.st === 'move' && DU.STRIKE[p.mv]) { const m = M[p.mv], n = m.su + m.ac + m.rc, e = L.F03, ty = Y(top + .34), at = k => bx + bw * k / n; g.fillStyle = c.line; g.fillRect(bx, ty, bw, 1);
        glow('F03'); g.fillStyle = tint('F03') || c.ink3; g.fillRect(at(e ? m.su : 0), ty - 1, Math.max(2, at(e === 0 ? n : e === 1 ? m.su + 1 : m.su + m.ac) - at(e ? m.su : 0)), 3); unglow(); g.fillStyle = c.ink; g.fillRect(at(p.mt) - 1, ty - 2, 2, 5); }
      if ((p.st === 'hit' || p.st === 'block') && p.t > 0) { glow('F04'); g.fillStyle = tint('F04') || c.ink3; g.fillRect(bx, Y(top + .34) - 1, bw * Math.min(1, p.t / 20), 3); unglow(); }
      if (p.buf) { glow('F11'); circ(x, top + .52, .05, 2); g.fillStyle = tint('F11') || c.ink3; g.fill(); unglow(); }
      /* waking up (F10): nothing hits inside the ring */
      if (p.st === 'wake') { glow('F10'); g.strokeStyle = tint('F10') || c.ink3; g.lineWidth = 1; g.setLineDash([2, 4]); circ(x, .9, 1.1); g.stroke(); g.setLineDash([]); unglow(); }
      if (o.ids) label(p.id, x, Y(0) + 12, c.ink3); }

    /* embers (F07), and what happened in the last ticks in the game's own colours */
    for (const e of S.embers) { const col = tint('F07') || HINT.flash; glow('F07'); g.strokeStyle = col; g.lineWidth = Math.max(1, .07 * s); g.globalAlpha *= .45; line(e.x - e.dir * .55, e.y, e.x, e.y); g.globalAlpha = hazy('F07') ? .55 : 1; circ(e.x, e.y, M.ember.r, 2.5); g.fillStyle = col; g.fill(); unglow(); if (o.ids) label(e.id, e.x, Y(e.y + .4), c.ink3); }
    for (const e of S.fx) { const age = T - e.t0, a = Math.max(0, 1 - age / 12); g.globalAlpha = a;
      if (e.k === 'hit') { g.strokeStyle = HINT.hit; g.lineWidth = 1.5; for (let k = 0; k < 6; k++) { const an = k * 1.05 + .4, r0 = .1 + age * .03, r1 = r0 + .24; line(e.x + Math.cos(an) * r0, e.y + Math.sin(an) * r0, e.x + Math.cos(an) * r1, e.y + Math.sin(an) * r1); } }
      else if (e.k === 'block') { const an = e.dir > 0 ? Math.PI : 0; g.strokeStyle = HINT.block; g.lineWidth = 2; g.beginPath(); g.arc(X(e.x), Y(e.y), (.62 + age * .015) * s, an - .6, an + .6); g.stroke(); }
      else if (e.k === 'puff') { circ(e.x, e.y, .15 + age * .05); g.strokeStyle = HINT.flash; g.lineWidth = 1.5; g.stroke(); }
      else if (e.k === 'streak') { g.globalAlpha = Math.max(0, 1 - age / 7); g.strokeStyle = tint('F07') || HINT.flash; g.lineWidth = 2; line(e.x0, e.y, e.x1, e.y); }
      else if (e.k === 'push' || e.k === 'blink') { g.strokeStyle = tint(e.k === 'push' ? 'F05' : 'F06') || c.ink3; g.lineWidth = 1.2; dash(true); line(e.x0, .06, e.x1, .06); dash(false); }
      else if (e.k === 'ko') { circ(e.x, .5, .5 + age * .09); g.strokeStyle = HINT.hit; g.lineWidth = 1.5; g.stroke(); }
      g.globalAlpha = 1; }
    if (o.hud) hud(g, c, S, cw, Math.max(3, top - band));
  };

  /* the game's own heads-up line: the two healths, the clock, the result */
  function hud(g, c, S, cw, y0) { const small = cw < 420, m = small ? 8 : 12, bw = Math.max(40, cw * .36), y = y0 + (small ? 3 : 5), h = small ? 5 : 6, left = Math.max(0, Math.ceil((S.limit - S.tick) / DU.TPS)), a = S.f[0].hp / DU.HP, b = S.f[1].hp / DU.HP;
    g.font = '500 ' + (small ? 9 : 11) + 'px ' + c.mono; g.textBaseline = 'middle'; g.lineWidth = 1;
    g.fillStyle = c.line; g.fillRect(m, y, bw, h); g.fillStyle = c.ink; g.fillRect(m, y, bw * a, h);
    g.fillStyle = c.line; g.fillRect(cw - m - bw, y, bw, h); g.fillStyle = c.panel; g.fillRect(cw - m - bw * b, y, bw * b, h); g.strokeStyle = c.ink; g.strokeRect(cw - m - bw * b + .5, y + .5, Math.max(0, bw * b - 1), h - 1);
    const put = (t, x, al, col) => { g.textAlign = al; g.lineWidth = 3; g.strokeStyle = c.bg; g.strokeText(t, x, y + h + 9); g.fillStyle = col; g.fillText(t, x, y + h + 9); };
    put('p1  ' + S.f[0].hp, m, 'left', c.ink2); put(S.f[1].hp + '  p2', cw - m, 'right', c.ink2);
    put(S.scene ? 'tick ' + S.tick : S.done && S.winner !== null ? (S.winner < 0 ? 'draw' : 'p' + (S.winner + 1) + ' wins') : '0:' + ('0' + left).slice(-2), cw / 2, 'center', S.done ? c.ink : c.ink3); }

  /* the page by itself: rounds on their own clock, one seed after the other */
  const calm = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]calm=1/.test(location.search);
  DU.reel = function (cv, opts) { const r = { cv, o: Object.assign({ speed: DU.TPS, hold: 1600, seed: 1, seeds: 8, hud: true }, opts), S: null, acc: 0, wait: 0, still: false }; let last = 0;
    r.start = () => { r.S = DU.match({ seed: r.o.seed, levels: r.o.levels, policy: r.o.policy, fault: r.o.fault }); r.acc = 0; r.wait = 0; };
    r.draw = () => DU.paint(cv, r.S, r.o);
    function loop(now) { requestAnimationFrame(loop); if (now - last < 15) return; const dt = Math.min(80, now - last); last = now; if (document.hidden) return;
      if (calm()) { if (!r.still) { r.still = true; if (r.S.tick < 600) r.S.step(600 - r.S.tick); r.draw(); } return; }
      r.acc += dt * r.o.speed / 1000; const k = Math.floor(r.acc); if (k < 1) return; r.acc -= k;
      if (!r.S.done) r.S.step(k); else { r.wait += dt; if (r.wait > r.o.hold) { r.o.seed = r.o.seed % r.o.seeds + 1; r.start(); } }
      r.draw(); }
    r.start(); r.draw(); requestAnimationFrame(t => { last = t; loop(t); }); addEventListener('resize', r.draw); return r; };
  DU.HINT = HINT; DU.calm = calm;
})();
