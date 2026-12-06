/* Painting Prism Outpost: one state of the kernel (game.js) drawn the way the game looked at each point of its making.
   look 'sketch'  what the rule cards say exists, before any kernel (dashed outlines)
        'kernel'  the kernel's own state: shapes, ids, numbers, no look at all
        'white'   the white-box page: plain shapes, rule geometry at the levels the kernel runs at
        'final'   the finished look. In a real run these are the renderer's frames; here the page paints a stand-in.
   PO.paint(canvas, S | null, opts)   PO.reel(canvas, opts) plays a match or a scene in a canvas. */
(function () {
  'use strict';
  const PO = window.PO, M = PO.MAP, RAD = Math.PI / 180, TAU = Math.PI * 2, hyp = Math.hypot;
  const HINT = { flash: '#FF9F1C', hit: '#FF4D6D', block: '#3FD0FF' }, TEAM = ['#FFB454', '#8AA8FF'];
  let INK = null;
  function inks() { if (INK) return INK; const cs = getComputedStyle(document.documentElement), v = (n, d) => cs.getPropertyValue(n).trim() || d;
    INK = { bg: v('--bg', '#050607'), panel: v('--panel', '#0C0E10'), panel2: v('--panel-2', '#15181B'), ink: v('--ink', '#F2F4F5'), ink2: v('--ink-2', '#B5BBC1'), ink3: v('--ink-3', '#7C848B'), line: v('--line', '#2B3036'), line2: v('--line-2', '#1D2125'),
      ok: v('--ok', '#76B900'), info: v('--info', '#248FFF'), warn: v('--warn', '#FDD506'), bad: v('--bad', '#E6364E'), mono: v('--mono', 'monospace') }; return INK; }
  const CAST = [[0, 'lancer', 10.2, 12.6, -30], [0, 'warden', 12.6, 14.2, 0], [0, 'mortar', 10.2, 19.4, 30], [1, 'lancer', 37.8, 19.4, 150], [1, 'warden', 35.4, 17.8, 180], [1, 'mortar', 37.8, 12.6, -150]];
  const SPECK = (() => { let a = 7; const r = () => (a = (a * 16807) % 2147483647) / 2147483647, o = []; for (let i = 0; i < 150; i++) o.push([r() * PO.W, r() * PO.H, .15 + r() * .7, r()]); return o; })();
  let FOG = null;

  PO.paint = function (cv, S, o) {
    o = o || {}; const c = inks(), dpr = Math.min(2, window.devicePixelRatio || 1), cw = cv.clientWidth || 300, ch = cv.clientHeight || 200;
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cw, ch); g.lineCap = 'round'; g.lineJoin = 'round';
    const f = o.focus || [0, 0, PO.W, PO.H], pad = o.pad === undefined ? 6 : o.pad, s = Math.min((cw - 2 * pad) / (f[2] - f[0]), (ch - 2 * pad) / (f[3] - f[1]));
    const ox = (cw - (f[2] - f[0]) * s) / 2 - f[0] * s, oy = (ch - (f[3] - f[1]) * s) / 2 - f[1] * s, X = x => ox + x * s, Y = y => oy + y * s;
    const look = o.look || 'white', L = S ? S.L : PO.levels(o.levels), T = S ? S.tick : 0, known = o.known || {}, kn = id => known[id] === undefined ? 2 : known[id];
    const tint = el => { const t = o.tint && o.tint[el]; return !t ? null : t === 'haze' ? c.ok : c[t] || t; }   /* a colour the frontend sends is used as it is */, hazy = el => o.tint && o.tint[el] === 'haze';
    const D = { g, c, s, X, Y, o, S, L, T, look, cw, ch, kn, tint, hazy, f };
    g.save(); g.beginPath(); g.rect(X(Math.max(0, f[0])) - 1, Y(Math.max(0, f[1])) - 1, (Math.min(PO.W, f[2]) - Math.max(0, f[0])) * s + 2, (Math.min(PO.H, f[3]) - Math.max(0, f[1])) * s + 2); g.clip();
    if (look === 'final') finalLook(D); else plainLook(D);
    g.restore();
    if (o.hud && S && !S.scene && look !== 'sketch') hud(D);
    if (o.pins) pins(D);
  };

  const poly = (D, pts) => { const g = D.g; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(D.X(p[0]), D.Y(p[1])) : g.moveTo(D.X(p[0]), D.Y(p[1]))); g.closePath(); };
  const circ = (D, x, y, r) => { D.g.beginPath(); D.g.arc(D.X(x), D.Y(y), Math.max(.5, r * D.s), 0, TAU); };
  function capsule(D, x, y, f, half, r) { const g = D.g, cx = Math.cos(f) * half, cy = Math.sin(f) * half; g.beginPath(); g.arc(D.X(x + cx), D.Y(y + cy), r * D.s, f - Math.PI / 2, f + Math.PI / 2); g.arc(D.X(x - cx), D.Y(y - cy), r * D.s, f + Math.PI / 2, f + 1.5 * Math.PI); g.closePath(); }
  const dash = (D, on) => D.g.setLineDash(on ? [Math.max(2, D.s * .35), Math.max(2, D.s * .3)] : []);
  function label(D, text, x, y, col, align) { const g = D.g; if (D.s < 7) return; g.font = '500 ' + Math.max(9, Math.min(11, D.s * .9)) + 'px ' + D.c.mono; g.fillStyle = col || D.c.ink3; g.textAlign = align || 'left'; g.textBaseline = 'middle'; g.fillText(text, D.X(x), D.Y(y)); }

  /* ---- sketch, kernel and white-box share one painter: what differs is how solid a thing is ---- */
  function plainLook(D) {
    const { g, c, s, X, Y, o, S, L, T, look, kn, tint, hazy } = D, sk = look === 'sketch', tiny = s < 7, ke = look === 'kernel', wh = look === 'white';
    const soft = id => sk || kn(id) < 2;                                   // drawn as a sketch: known from a card, not in the kernel
    if (kn('arena')) { g.fillStyle = sk ? 'transparent' : c.panel; g.fillRect(X(0), Y(0), PO.W * s, PO.H * s);
      g.strokeStyle = c.line2; g.lineWidth = 1; g.beginPath(); for (let x = 4; x < PO.W; x += 4) { g.moveTo(X(x), Y(0)); g.lineTo(X(x), Y(PO.H)); } for (let y = 4; y < PO.H; y += 4) { g.moveTo(X(0), Y(y)); g.lineTo(X(PO.W), Y(y)); } g.stroke();
      g.strokeStyle = soft('arena') ? c.ink3 : c.line; dash(D, soft('arena')); g.strokeRect(X(0) + .5, Y(0) + .5, PO.W * s - 1, PO.H * s - 1); dash(D, false);
      if (sk && o.labels !== false && !o.focus) { label(D, '48 m', 24, 1.1, c.ink3, 'center'); g.save(); g.translate(X(1.1), Y(16)); g.rotate(-Math.PI / 2); g.font = '500 10px ' + c.mono; g.fillStyle = c.ink3; g.textAlign = 'center'; g.fillText('32 m', 0, 0); g.restore(); } }
    const glow = el => { if (hazy(el)) { g.shadowColor = c.ok; g.shadowBlur = 10; g.globalAlpha = .55; } }, unglow = () => { g.shadowBlur = 0; g.globalAlpha = 1; };
    /* high ground (E11) */
    if (kn('high')) M.high.forEach(h => { const off = !L.E11 || soft('high'), col = tint('E11') || c.ink3; poly(D, h.pts); glow('E11');
      if (!off) { g.save(); g.clip(); g.strokeStyle = col; g.globalAlpha = .28; g.lineWidth = 1; g.beginPath(); for (let k = -40; k < 60; k += .7) { g.moveTo(X(k), Y(0)); g.lineTo(X(k + 32), Y(32)); } g.stroke(); g.restore(); poly(D, h.pts); }
      g.strokeStyle = col; g.lineWidth = 1; dash(D, off); g.globalAlpha = off ? .55 : 1; g.stroke(); dash(D, false); unglow(); if (ke || (sk && o.labels !== false)) label(D, h.id, h.pts[0][0] > 24 ? h.pts[1][0] + .4 : h.pts[1][0] - .4, h.pts[1][1] + .8, c.ink3, h.pts[0][0] > 24 ? 'left' : 'right'); });
    /* nodes, pads, cores */
    if (kn('node')) M.nodes.forEach((n, i) => { const st = S ? S.nodes[i] : null, so = soft('node'); circ(D, n.x, n.y, n.r); g.strokeStyle = so ? c.ink3 : c.line; g.lineWidth = 1; dash(D, so); if (!so) { g.fillStyle = 'rgba(255,255,255,.025)'; g.fill(); } g.stroke(); dash(D, false);
      if (st && st.holder === 0) { circ(D, n.x, n.y, .55); g.fillStyle = c.ink; g.fill(); } else if (st && st.holder === 1) { circ(D, n.x, n.y, .55); g.strokeStyle = c.ink; g.lineWidth = 1.5; g.stroke(); } else { circ(D, n.x, n.y, .12); g.fillStyle = c.ink3; g.fill(); }
      if (st && st.prog > 0) { g.beginPath(); g.arc(X(n.x), Y(n.y), n.r * s, -Math.PI / 2, -Math.PI / 2 + TAU * st.prog / 90); g.strokeStyle = c.ink; g.lineWidth = 2; g.stroke(); }
      if (ke || (sk && o.labels !== false)) label(D, n.id, n.x, n.y + n.r + .8, c.ink3, 'center'); });
    if (kn('pad')) M.pads.forEach((p, i) => { g.strokeStyle = tint('E06') || c.ink3; g.lineWidth = 1; dash(D, soft('pad')); g.strokeRect(X(p.x - .7), Y(p.y - .7), 1.4 * s, 1.4 * s); dash(D, false);
      if (S && wh && !S.scene) { const q = S.sides[i].queue.length; for (let k = 0; k < q; k++) { g.fillStyle = c.ink3; g.fillRect(X(p.x - .6 + k * .45), Y(p.y + 1), .3 * s, .3 * s); } } });
    if (kn('core')) M.cores.forEach((k, i) => { const so = soft('core'), hp = S ? Math.max(0, S.cores[i]) / 600 : 1; circ(D, k.x, k.y, k.r); g.lineWidth = 1.5; g.strokeStyle = so ? c.ink3 : c.ink2; dash(D, so); if (!so && i === 0) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fill(); } g.stroke(); dash(D, false);
      if (!so && S) { g.beginPath(); g.arc(X(k.x), Y(k.y), (k.r + .35) * s, -Math.PI / 2, -Math.PI / 2 + TAU * hp); g.strokeStyle = c.ink; g.lineWidth = 2; g.stroke(); }
      if (ke && S) label(D, k.id + ' ' + S.cores[i], k.x, k.y + k.r + 1, c.ink2, 'center'); else if (sk && o.labels !== false) label(D, k.id, k.x, k.y + k.r + .9, c.ink3, 'center'); });
    /* walls (E10): exact segments, grid cells, or not in the kernel */
    if (kn('wall')) { const col = tint('E10') || (wh ? c.ink2 : c.ink3), so = soft('wall'); glow('E10');
      if (!so && L.E10 === 1) { g.fillStyle = col; g.globalAlpha *= .5; for (let j = 0; j < PO.H; j++) for (let i = 0; i < PO.W; i++) if (PO.CELL[j * PO.W + i]) g.fillRect(X(i) + .5, Y(j) + .5, s - 1, s - 1); g.globalAlpha = hazy('E10') ? .55 : 1; }
      PO.SEGS.forEach(q => { g.beginPath(); g.moveTo(X(q[0]), Y(q[1])); g.lineTo(X(q[2]), Y(q[3])); if (!so && L.E10 === 2) { g.strokeStyle = col; g.lineWidth = Math.max(2, .5 * s); g.lineCap = 'butt'; g.stroke(); g.lineCap = 'round'; }
        else if (so || !L.E10 || o.ghost) { g.strokeStyle = so || !L.E10 ? col : c.ink; g.lineWidth = 1; dash(D, true); g.globalAlpha = .7; g.stroke(); dash(D, false); g.globalAlpha = 1; } });
      unglow(); if (ke || (sk && o.labels !== false)) M.walls.forEach(w => label(D, w.id, w.pts[0][0] + .5, w.pts[0][1] - .6, c.ink3)); }
    /* prisms (E12) */
    if (kn('prism')) M.prisms.forEach(p => { const off = !L.E12 || soft('prism'); poly(D, p.pts); glow('E12'); g.strokeStyle = tint('E12') || (off ? c.ink3 : c.ink); g.lineWidth = 1.2; dash(D, off); g.stroke(); dash(D, false); unglow(); if (ke || (sk && o.labels !== false)) label(D, p.id, p.x + 1, p.y, c.ink3); });
    /* corpses (E14) */
    if (S) S.corpses.forEach(k => { glow('E14'); circ(D, k.x, k.y, PO.R); g.strokeStyle = tint('E14') || c.ink3; g.lineWidth = 1; dash(D, true); g.stroke(); dash(D, false); const r = .25; g.beginPath(); g.moveTo(X(k.x - r), Y(k.y - r)); g.lineTo(X(k.x + r), Y(k.y + r)); g.moveTo(X(k.x + r), Y(k.y - r)); g.lineTo(X(k.x - r), Y(k.y + r)); g.stroke(); unglow(); });
    /* units: the body is the hit shape at the level of E01; the mark in front says the class and the facing */
    const body = (x, y, f, side, cls, st) => { const so = soft(cls), col = tint('E01'), e = so ? 2 : L.E01; glow('E01');
      if (e === 0) { circ(D, x, y, PO.R); g.strokeStyle = c.ink3; g.lineWidth = 1; dash(D, true); g.globalAlpha *= .6; g.stroke(); dash(D, false); g.globalAlpha = hazy('E01') ? .55 : 1; circ(D, x, y, .13); g.fillStyle = col || c.ink; g.fill(); }
      else { if (e === 1) circ(D, x, y, PO.R); else capsule(D, x, y, f, .3, .35);
        if (so) { g.strokeStyle = c.ink3; g.lineWidth = 1; dash(D, true); g.stroke(); dash(D, false); } else if (ke) { g.strokeStyle = col || c.ink2; g.lineWidth = 1; g.stroke(); circ(D, x, y, .06); g.fillStyle = c.ink2; g.fill(); }
        else if (side === 0) { g.fillStyle = col || c.ink; g.globalAlpha *= .92; g.fill(); } else { g.fillStyle = c.panel; g.fill(); g.strokeStyle = col || c.ink; g.lineWidth = 1.5; g.stroke(); }
        if (o.ghost && !so && e === 1) { capsule(D, x, y, f, .3, .35); g.strokeStyle = c.ink; g.lineWidth = 1; g.setLineDash([2, 2]); g.globalAlpha = .6; g.stroke(); g.setLineDash([]); } }
      unglow(); const mc = so ? c.ink3 : tint('E09') || (ke ? c.ink3 : c.ink2); g.strokeStyle = mc; g.lineWidth = so ? 1 : 1.5; if (hazy('E09')) { g.shadowColor = c.ok; g.shadowBlur = 8; }
      if (cls === 'lancer') { g.beginPath(); g.moveTo(X(x + Math.cos(f) * .5), Y(y + Math.sin(f) * .5)); g.lineTo(X(x + Math.cos(f) * 1.25), Y(y + Math.sin(f) * 1.25)); g.stroke(); }
      else if (cls === 'mortar') { g.lineWidth = Math.max(2, .28 * s); g.lineCap = 'butt'; g.beginPath(); g.moveTo(X(x + Math.cos(f) * .45), Y(y + Math.sin(f) * .45)); g.lineTo(X(x + Math.cos(f) * .85), Y(y + Math.sin(f) * .85)); g.stroke(); g.lineCap = 'round'; }
      g.shadowBlur = 0;
      if (cls === 'warden' && (!st || st.shield || so)) { const arc = so ? 120 : [360, 180, 120][L.E02]; glow('E02'); g.beginPath(); g.arc(X(x), Y(y), .9 * s, f - arc / 2 * RAD, f + arc / 2 * RAD); g.strokeStyle = so ? c.ink3 : tint('E02') || c.ink; g.lineWidth = so ? 1 : 2; dash(D, so); g.stroke(); dash(D, false); unglow(); } };
    if (!S && (sk || o.cast)) CAST.forEach(u => { if (kn(u[1])) body(u[2], u[3], u[4] * RAD, u[0], u[1], null); });
    if (S) for (const u of S.units) { if (!kn(u.cls)) continue; if (o.view !== undefined && o.view !== null && !o.spy && u.side !== o.view && !PO.sees(S, o.view, u.x, u.y)) continue;
      body(u.x, u.y, u.f, u.side, u.cls, u);
      if (tint('E08')) { circ(D, u.x, u.y, PO.R + .12); g.strokeStyle = tint('E08'); g.lineWidth = 1; g.stroke(); }
      if (u.st === 'charge') { circ(D, u.x + Math.cos(u.f) * 1.25, u.y + Math.sin(u.f) * 1.25, .08 + .22 * (1 - u.sc / 12)); g.fillStyle = HINT.flash; g.fill(); }
      else if (u.st === 'setup') { circ(D, u.x, u.y, .75); g.strokeStyle = c.ink3; g.lineWidth = 1; g.stroke(); }
      else if (u.st === 'windup' || u.st === 'active') { g.beginPath(); g.moveTo(X(u.x), Y(u.y)); g.arc(X(u.x), Y(u.y), 1.6 * s, u.f - 60 * RAD, u.f + 60 * RAD); g.closePath(); g.fillStyle = tint('E05') || c.ink; g.globalAlpha = u.st === 'active' ? .35 : .1 + .12 * (1 - u.sc / 9); g.fill(); g.globalAlpha = 1; }
      if (ke) label(D, u.id + ' ' + u.hp, u.x + .7, u.y - .8, c.ink2);
      else if (o.hp !== false) { const w = 1.1 * s, h = u.hp / PO.CLS[u.cls].hp; g.fillStyle = c.line; g.fillRect(X(u.x) - w / 2, Y(u.y - .95), w, 2); g.fillStyle = c.ink2; g.fillRect(X(u.x) - w / 2, Y(u.y - .95), w * h, 2); }
      if (o.ids && !ke) label(D, u.id, u.x, u.y + 1.15, c.ink3, 'center'); }
    /* shells (E04) and what happened in the last ticks */
    if (S) { for (const q of S.shells) { const p = q.t1 > q.t0 ? Math.min(1, (T - q.t0) / (q.t1 - q.t0)) : 1, col = tint('E04') || c.ink2; glow('E04'); circ(D, q.x, q.y, 2); g.strokeStyle = col; g.lineWidth = 1; dash(D, true); g.globalAlpha *= .7; g.stroke(); dash(D, false); g.globalAlpha = 1;
        if (T < q.t1) { if (ke) { g.beginPath(); g.moveTo(X(q.x0), Y(q.y0)); g.lineTo(X(q.x), Y(q.y)); g.strokeStyle = c.line; g.stroke(); } circ(D, q.x0 + (q.x - q.x0) * p, q.y0 + (q.y - q.y0) * p, .16); g.fillStyle = col; g.fill(); } unglow(); }
      for (const e of S.fx) { const age = T - e.t0;
        if (e.k === 'beam') { const a = Math.max(0, 1 - age / 8); g.globalAlpha = a; g.strokeStyle = tint('E03') || (ke ? c.ink2 : HINT.flash); g.lineWidth = ke ? 1 : e.wide ? Math.max(1.5, .4 * s) : 1; g.beginPath(); e.pts.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke();
          if (!ke) { circ(D, e.pts[0][0], e.pts[0][1], .3); g.fillStyle = HINT.flash; g.fill(); } g.globalAlpha = 1; }
        else if (e.k === 'spark' && !ke) { g.globalAlpha = Math.max(0, 1 - age / 8); circ(D, e.x, e.y, e.kind === 'block' ? .22 : .28); g.fillStyle = e.kind === 'block' ? HINT.block : HINT.hit; g.fill(); g.globalAlpha = 1; }
        else if (e.k === 'blast') { const p = age / 12; g.globalAlpha = Math.max(0, 1 - p); circ(D, e.x, e.y, .4 + 1.6 * Math.min(1, p * 2.2)); g.strokeStyle = ke ? c.ink2 : HINT.flash; g.lineWidth = ke ? 1 : 2; g.stroke(); if (!ke) { g.fillStyle = HINT.flash; g.globalAlpha *= .18; g.fill(); } g.globalAlpha = 1; }
        else if (e.k === 'strike' && !ke) { g.beginPath(); g.moveTo(X(e.x), Y(e.y)); g.arc(X(e.x), Y(e.y), 1.6 * s, e.f - 60 * RAD, e.f + 60 * RAD); g.closePath(); g.globalAlpha = Math.max(0, .5 - age / 16); g.fillStyle = e.hit ? HINT.hit : c.ink3; g.fill(); g.globalAlpha = 1; }
        else if (e.k === 'kb') { g.globalAlpha = Math.max(0, 1 - age / 24); g.strokeStyle = tint('E07') || c.ink2; g.lineWidth = 1.2; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(e.x0), Y(e.y0)); g.lineTo(X(e.x1), Y(e.y1)); g.stroke(); g.setLineDash([]); circ(D, e.x0, e.y0, .12); g.fillStyle = g.strokeStyle; g.fill(); g.globalAlpha = 1; }
        else if ((e.k === 'spawn' || e.k === 'cap') && !ke) { g.globalAlpha = Math.max(0, 1 - age / 8); circ(D, e.x, e.y, (e.k === 'cap' ? 2.5 : .8) + age * .06); g.strokeStyle = c.ink; g.lineWidth = 1.5; g.stroke(); g.globalAlpha = 1; }
        else if (e.k === 'death' && !ke) { g.globalAlpha = Math.max(0, 1 - age / 8); circ(D, e.x, e.y, .5 + age * .08); g.strokeStyle = HINT.hit; g.lineWidth = 1.5; g.stroke(); g.globalAlpha = 1; } } }
    const fv = !S ? null : o.view !== undefined && o.view !== null ? o.view : S.scene && S.scene.fog ? 0 : null;
    if (wh && fv !== null && L.E13 && S.feat.vision && !S.open) fog(D, o.spy ? .36 : S.scene ? .6 : .72, false, fv);
    if (ke && S && o.readout !== false && !tiny) { g.font = '500 10px ' + c.mono; g.fillStyle = c.ink3; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText('tick ' + S.tick + '  seed ' + S.seed + '  state ' + ('0000000' + PO.hash(S).toString(16)).slice(-8), X(Math.max(0, D.f[0])) + 6, Y(Math.min(PO.H, D.f[3])) - 6); }
    if (o.stamp) { g.font = '500 10px ' + c.mono; g.fillStyle = c.ok; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillText(o.stamp, X(Math.min(PO.W, D.f[2])) - 6, Y(Math.min(PO.H, D.f[3])) - 6); }
  }

  /* what a side sees (E13): a dark sheet with a hole around each of its units; walls cut the hole at level 2 */
  function sight(S, x, y, r) { const pts = []; for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, cx = Math.cos(a), cy = Math.sin(a); let d = 0; while (d < r) { d += .3; if (PO.wallAt(S, x + cx * d, y + cy * d, 0)) break; } pts.push([x + cx * Math.min(d, r), y + cy * Math.min(d, r)]); } return pts; }
  function fog(D, alpha, feather, side) { const { g, S, X, Y, s, cw, ch, o } = D, v = side === undefined ? o.view : side, dpr = D.g.getTransform().a; if (!FOG) FOG = document.createElement('canvas');
    if (FOG.width !== Math.round(cw * dpr) || FOG.height !== Math.round(ch * dpr)) { FOG.width = Math.round(cw * dpr); FOG.height = Math.round(ch * dpr); }
    const q = FOG.getContext('2d'); q.setTransform(dpr, 0, 0, dpr, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, cw, ch); q.fillStyle = 'rgba(2,3,4,' + alpha + ')'; q.fillRect(X(0), Y(0), PO.W * s, PO.H * s); q.globalCompositeOperation = 'destination-out';
    const src = S.units.filter(u => u.side === v).map(u => [u.x, u.y, PO.CLS[u.cls].vision]); if (!S.scene) src.push([M.cores[v].x, M.cores[v].y, 10]);
    if (!S._sight || S._sight.t !== S.tick || S._sight.v !== v) S._sight = { t: S.tick, v, polys: S.L.E13 === 2 && S.L.E10 ? src.map(p => sight(S, p[0], p[1], p[2])) : null };
    src.forEach((p, i) => { if (feather) { const gr = q.createRadialGradient(X(p[0]), Y(p[1]), p[2] * s * .55, X(p[0]), Y(p[1]), p[2] * s); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; } else q.fillStyle = '#000';
      q.beginPath(); if (S._sight.polys) S._sight.polys[i].forEach((a, k) => k ? q.lineTo(X(a[0]), Y(a[1])) : q.moveTo(X(a[0]), Y(a[1]))); else q.arc(X(p[0]), Y(p[1]), p[2] * s, 0, TAU); q.closePath(); q.fill(); });
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(FOG, 0, 0); g.restore();
    if (!feather) { g.strokeStyle = D.tint('E13') || D.c.ink3; g.lineWidth = 1; g.setLineDash([2, 4]); g.globalAlpha = .7; src.forEach((p, i) => { g.beginPath(); if (S._sight.polys) S._sight.polys[i].forEach((a, k) => k ? g.lineTo(X(a[0]), Y(a[1])) : g.moveTo(X(a[0]), Y(a[1]))); else g.arc(X(p[0]), Y(p[1]), p[2] * s, 0, TAU); g.closePath(); g.stroke(); }); g.setLineDash([]); g.globalAlpha = 1; } }

  /* ---- the finished look (a stand-in painted by the page): it reads positions, facings and actions, never a level ---- */
  function finalLook(D) {
    const { g, s, X, Y, S, T, o } = D, sh = .22;
    const gr = g.createLinearGradient(0, Y(0), 0, Y(PO.H)); gr.addColorStop(0, '#1b2a29'); gr.addColorStop(1, '#101a1c'); g.fillStyle = gr; g.fillRect(X(0), Y(0), PO.W * s, PO.H * s);
    g.strokeStyle = 'rgba(255,255,255,.035)'; g.lineWidth = 1; g.beginPath(); for (let x = 2; x < PO.W; x += 2) { g.moveTo(X(x), Y(0)); g.lineTo(X(x), Y(PO.H)); } for (let y = 2; y < PO.H; y += 2) { g.moveTo(X(0), Y(y)); g.lineTo(X(PO.W), Y(y)); } g.stroke();
    SPECK.forEach(p => { g.fillStyle = p[3] > .5 ? 'rgba(255,255,255,.028)' : 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(X(p[0]), Y(p[1]), p[2] * s, p[2] * s * .6, p[3] * 3, 0, TAU); g.fill(); });
    M.high.forEach(h => { g.save(); g.translate(sh * s, sh * s * 1.4); poly(D, h.pts); g.fillStyle = 'rgba(0,0,0,.45)'; g.fill(); g.restore(); poly(D, h.pts); const q = g.createLinearGradient(0, Y(h.pts[0][1]), 0, Y(h.pts[1][1]) + 6 * s); q.addColorStop(0, '#3a4b47'); q.addColorStop(1, '#2a3a39'); g.fillStyle = q; g.fill(); g.strokeStyle = 'rgba(200,230,220,.28)'; g.lineWidth = 1; g.stroke(); });
    M.pads.forEach((p, i) => { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X(p.x - .8), Y(p.y - .8), 1.6 * s, 1.6 * s); g.strokeStyle = TEAM[i]; g.globalAlpha = .55; g.lineWidth = 1.5; g.strokeRect(X(p.x - .7), Y(p.y - .7), 1.4 * s, 1.4 * s); g.globalAlpha = 1; });
    M.nodes.forEach((n, i) => { const st = S ? S.nodes[i] : null, col = st && st.holder >= 0 ? TEAM[st.holder] : '#cfd6d8'; circ(D, n.x, n.y, n.r); g.fillStyle = 'rgba(0,0,0,.28)'; g.fill(); g.strokeStyle = '#59676a'; g.lineWidth = Math.max(1.5, .28 * s); g.stroke(); circ(D, n.x, n.y, n.r - .5); g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; g.stroke();
      g.shadowColor = col; g.shadowBlur = 14; g.fillStyle = col; g.beginPath(); g.moveTo(X(n.x), Y(n.y - .7)); g.lineTo(X(n.x + .45), Y(n.y)); g.lineTo(X(n.x), Y(n.y + .7)); g.lineTo(X(n.x - .45), Y(n.y)); g.closePath(); g.fill(); g.shadowBlur = 0;
      if (st && st.prog > 0) { g.beginPath(); g.arc(X(n.x), Y(n.y), n.r * s, -Math.PI / 2, -Math.PI / 2 + TAU * st.prog / 90); g.strokeStyle = TEAM[st.by]; g.lineWidth = Math.max(2, .28 * s); g.stroke(); } });
    M.cores.forEach((k, i) => { const hp = S ? Math.max(0, S.cores[i]) / 600 : 1; circ(D, k.x + sh, k.y + sh * 1.4, k.r); g.fillStyle = 'rgba(0,0,0,.5)'; g.fill(); circ(D, k.x, k.y, k.r); g.fillStyle = '#39454a'; g.fill(); g.strokeStyle = '#6d7b80'; g.lineWidth = Math.max(1.5, .22 * s); g.stroke(); circ(D, k.x, k.y, k.r * .62); g.fillStyle = '#222b2f'; g.fill();
      g.shadowColor = TEAM[i]; g.shadowBlur = 18; circ(D, k.x, k.y, k.r * .34); g.fillStyle = TEAM[i]; g.fill(); g.shadowBlur = 0; if (S) { g.beginPath(); g.arc(X(k.x), Y(k.y), (k.r + .4) * s, -Math.PI / 2, -Math.PI / 2 + TAU * hp); g.strokeStyle = TEAM[i]; g.lineWidth = 2; g.stroke(); } });
    PO.SEGS.forEach(q => { g.lineCap = 'butt'; g.beginPath(); g.moveTo(X(q[0] + sh), Y(q[1] + sh * 1.4)); g.lineTo(X(q[2] + sh), Y(q[3] + sh * 1.4)); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = Math.max(3, .62 * s); g.stroke(); });
    PO.SEGS.forEach(q => { g.lineCap = 'square'; g.beginPath(); g.moveTo(X(q[0]), Y(q[1])); g.lineTo(X(q[2]), Y(q[3])); g.strokeStyle = '#6b757b'; g.lineWidth = Math.max(3, .58 * s); g.stroke(); g.strokeStyle = '#a3adb2'; g.lineWidth = Math.max(1, .26 * s); g.stroke(); g.lineCap = 'round'; });
    M.prisms.forEach(p => { poly(D, p.pts); const q = g.createLinearGradient(X(p.x - .65), Y(p.y - .7), X(p.x + .65), Y(p.y + .7)); q.addColorStop(0, '#7ff3ff'); q.addColorStop(.55, '#c9a8ff'); q.addColorStop(1, '#ff9ed8'); g.shadowColor = '#9fe8ff'; g.shadowBlur = 16; g.fillStyle = q; g.fill(); g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1; g.stroke(); });
    const trooper = (x, y, f, side, cls, st, a) => { const col = TEAM[side]; g.globalAlpha = a === undefined ? 1 : a; g.fillStyle = 'rgba(0,0,0,.42)'; g.beginPath(); g.ellipse(X(x + sh), Y(y + sh * 1.4), .5 * s, .4 * s, 0, 0, TAU); g.fill(); g.save(); g.translate(X(x), Y(y)); g.rotate(f); g.scale(s, s);
      if (cls === 'lancer') { g.fillStyle = '#2c343b'; g.beginPath(); g.ellipse(0, 0, .3, .4, 0, 0, TAU); g.fill(); g.fillStyle = col; g.fillRect(-.14, -.44, .26, .16); g.fillRect(-.14, .28, .26, .16); g.fillStyle = '#c9d2d6'; g.beginPath(); g.arc(.04, 0, .15, 0, TAU); g.fill();
        g.strokeStyle = '#d7dee2'; g.lineWidth = .07; g.beginPath(); g.moveTo(.1, .22); g.lineTo(1.2, .22); g.stroke(); g.shadowColor = '#bff2ff'; g.shadowBlur = 8; g.fillStyle = '#bff2ff'; g.beginPath(); g.arc(1.24, .22, st && st.st === 'charge' ? .1 + .12 * (1 - st.sc / 12) : .08, 0, TAU); g.fill(); g.shadowBlur = 0; }
      else if (cls === 'mortar') { g.fillStyle = '#353c3f'; g.beginPath(); g.arc(0, 0, .44, 0, TAU); g.fill(); g.strokeStyle = col; g.lineWidth = .08; g.beginPath(); g.arc(0, 0, .4, 0, TAU); g.stroke(); g.fillStyle = '#1b2023'; g.fillRect(-.05, -.17, .72, .34); g.fillStyle = '#8f9a9f'; g.fillRect(.5, -.2, .17, .4); g.fillStyle = '#c9d2d6'; g.beginPath(); g.arc(-.16, 0, .16, 0, TAU); g.fill(); }
      else { g.fillStyle = '#30373c'; g.beginPath(); g.arc(0, 0, .45, 0, TAU); g.fill(); g.fillStyle = col; g.fillRect(-.2, -.5, .32, .18); g.fillRect(-.2, .32, .32, .18); g.fillStyle = '#c9d2d6'; g.beginPath(); g.arc(0, 0, .17, 0, TAU); g.fill();
        if (!st || st.shield) { g.strokeStyle = '#aeb9be'; g.lineWidth = .17; g.beginPath(); g.arc(0, 0, .8, -1.0, 1.0); g.stroke(); g.strokeStyle = col; g.lineWidth = .05; g.beginPath(); g.arc(0, 0, .9, -1.0, 1.0); g.stroke(); }
        else { g.strokeStyle = '#e8eef0'; g.lineWidth = .09; g.beginPath(); g.arc(0, 0, 1.25, -.9 + (st.sc || 0) * .12, -.3 + (st.sc || 0) * .12); g.stroke(); } }
      g.restore(); g.globalAlpha = 1; };
    if (S) S.corpses.forEach(k => trooper(k.x, k.y, k.f + 1.2, k.side, k.cls, { shield: false, sc: 0 }, .45 * (1 - (T - k.t0) / 15) + .2));
    if (!S && o.cast) CAST.forEach(u => trooper(u[2], u[3], u[4] * RAD, u[0], u[1], null));
    if (S) { for (const u of S.units) { if (o.view !== undefined && o.view !== null && !o.spy && u.side !== o.view && !PO.sees(S, o.view, u.x, u.y)) continue; trooper(u.x, u.y, u.f, u.side, u.cls, u);
        if (o.hp !== false) { const w = 1.1 * s, h = u.hp / PO.CLS[u.cls].hp; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(X(u.x) - w / 2 - 1, Y(u.y - 1.0) - 1, w + 2, 5); g.fillStyle = h > .5 ? '#9be37a' : h > .25 ? '#ffd166' : '#ff6b6b'; g.fillRect(X(u.x) - w / 2, Y(u.y - 1.0), w * h, 3); } }
      for (const q of S.shells) { if (T >= q.t1) continue; const p = q.t1 > q.t0 ? (T - q.t0) / (q.t1 - q.t0) : 1, x = q.x0 + (q.x - q.x0) * p, y = q.y0 + (q.y - q.y0) * p, up = Math.sin(p * Math.PI) * 1.6;
        circ(D, q.x, q.y, 2); g.strokeStyle = 'rgba(255,120,80,.35)'; g.lineWidth = 1; g.setLineDash([4, 5]); g.stroke(); g.setLineDash([]); circ(D, x + .1, y + .2, .2); g.fillStyle = 'rgba(0,0,0,.4)'; g.fill();
        for (let k = 1; k < 6; k++) { const pp = Math.max(0, p - k * .035); circ(D, q.x0 + (q.x - q.x0) * pp, q.y0 + (q.y - q.y0) * pp - Math.sin(pp * Math.PI) * 1.6, .1 + k * .035); g.fillStyle = 'rgba(210,215,218,' + (.22 - k * .03) + ')'; g.fill(); }
        circ(D, x, y - up, .2 + up * .05); g.fillStyle = '#20262a'; g.fill(); g.strokeStyle = '#ffb38a'; g.lineWidth = 1; g.stroke(); }
      for (const e of S.fx) { const age = T - e.t0;
        if (e.k === 'beam') { const a = Math.max(0, 1 - age / 8); g.globalAlpha = a; g.shadowColor = TEAM[e.side]; g.shadowBlur = 14; g.beginPath(); e.pts.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.strokeStyle = TEAM[e.side]; g.lineWidth = Math.max(3, .34 * s); g.stroke(); g.shadowBlur = 0; g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, .1 * s); g.stroke(); g.globalAlpha = 1; }
        else if (e.k === 'spark') { g.globalAlpha = Math.max(0, 1 - age / 8); g.strokeStyle = e.kind === 'block' ? '#9fe8ff' : '#ffd1a1'; g.lineWidth = 1.5; for (let k = 0; k < 6; k++) { const a = k * 1.05 + e.x, r0 = .15 + age * .05, r1 = r0 + .35; g.beginPath(); g.moveTo(X(e.x + Math.cos(a) * r0), Y(e.y + Math.sin(a) * r0)); g.lineTo(X(e.x + Math.cos(a) * r1), Y(e.y + Math.sin(a) * r1)); g.stroke(); } g.globalAlpha = 1; }
        else if (e.k === 'blast') { const p = age / 12, r = (.5 + 1.7 * Math.min(1, p * 2)) * s, q = g.createRadialGradient(X(e.x), Y(e.y), 0, X(e.x), Y(e.y), r); q.addColorStop(0, 'rgba(255,244,214,' + (1 - p) + ')'); q.addColorStop(.45, 'rgba(255,150,70,' + .8 * (1 - p) + ')'); q.addColorStop(1, 'rgba(120,40,20,0)'); g.fillStyle = q; g.beginPath(); g.arc(X(e.x), Y(e.y), r, 0, TAU); g.fill(); }
        else if (e.k === 'spawn' || e.k === 'cap') { g.globalAlpha = Math.max(0, 1 - age / 8); circ(D, e.x, e.y, (e.k === 'cap' ? 2.5 : .8) + age * .06); g.strokeStyle = TEAM[e.side]; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; }
        else if (e.k === 'death') { g.globalAlpha = Math.max(0, .8 - age / 10); circ(D, e.x, e.y, .5 + age * .1); g.fillStyle = '#ffcf9e'; g.fill(); g.globalAlpha = 1; } }
      if (((o.view !== undefined && o.view !== null) || (S.scene && S.scene.fog)) && S.L.E13 && S.feat.vision && !S.open) fog(D, o.spy ? .42 : .78, true, o.view === undefined || o.view === null ? 0 : o.view); }
    const vg = g.createRadialGradient(X(24), Y(16), 12 * s, X(24), Y(16), 30 * s); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = vg; g.fillRect(X(0), Y(0), PO.W * s, PO.H * s);
  }

  /* the game's own heads-up line: energy, nodes, clock */
  function hud(D) { const { g, c, S, X, Y, s, look } = D, fin = look === 'final', n0 = S.nodes.filter(n => n.holder === 0).length, n1 = S.nodes.filter(n => n.holder === 1).length, sec = Math.floor(S.tick / 30), y = Y(0) + 13;
    g.font = '500 ' + (s * PO.W < 420 ? 9 : 11) + 'px ' + c.mono; g.textBaseline = 'middle';
    const put = (t, x, al, col) => { g.textAlign = al; g.lineWidth = 3; g.strokeStyle = fin ? 'rgba(0,0,0,.6)' : c.panel; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
    put('p1  ' + (S.feat.economy ? S.sides[0].energy + ' energy  ' : '') + n0 + ' nodes', X(0) + 10, 'left', fin ? TEAM[0] : c.ink2); put((S.feat.economy ? S.sides[1].energy + ' energy  ' : '') + n1 + ' nodes  p2', X(PO.W) - 10, 'right', fin ? TEAM[1] : c.ink2);
    put(Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2) + (S.done && S.winner !== null ? S.winner < 0 ? '  draw' : '  p' + (S.winner + 1) + ' wins' : ''), X(24), 'center', S.done ? c.ink : c.ink3); }
  /* marks the page puts on the picture (an issue where it happened): the interface's state colours */
  function pins(D) { const { g, c, X, Y, o } = D; o.pins.forEach(p => { const col = c[p.state] || c.bad, x = X(p.x), y = Y(p.y); g.strokeStyle = col; g.fillStyle = col; const pr = Math.max(3, Math.min(7, D.s * .55)); g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, pr, 0, TAU); g.stroke(); g.beginPath(); g.arc(x, y, pr * .3, 0, TAU); g.fill();
      if (p.text) { g.font = '500 10px ' + c.mono; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = c.bg; g.strokeText(p.text, x + 11, y); g.fillText(p.text, x + 11, y); } }); }

  /* ---- reels: a canvas that plays a match or a scene. One clock for all of them; only the visible ones run ---- */
  const reels = new Set(), KERNEL = { scene: 1, seed: 1, levels: 1, features: 1, fault: 1, p1: 1, p2: 1 }; let last = 0, on = false;
  const calm = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]calm=1/.test(location.search);
  const io = window.IntersectionObserver ? new IntersectionObserver(es => es.forEach(e => { if (e.target._reel) e.target._reel.vis = e.isIntersecting; }), { rootMargin: '80px' }) : null;
  function loop(now) { requestAnimationFrame(loop); if (now - last < 30) return; const dt = Math.min(80, now - last); last = now; if (document.hidden) return;   /* about 30 frames a second is enough */
    for (const r of reels) { if (!r.cv.isConnected) { if (++r.lost > 120) { reels.delete(r); if (io) io.unobserve(r.cv); } continue; } r.lost = 0; if (r.vis) r.frame(dt); } }
  PO.reel = function (cv, opts) {
    const r = { cv, o: Object.assign({ speed: 60, loop: true, hold: 1300, look: 'white' }, opts), S: null, acc: 0, wait: 0, vis: true, lost: 0, n: 0, clock: 0, paused: false, fol: [], dirty: true };
    cv._reel = r; if (io) io.observe(cv);
    r.start = () => { r.S = r.o.none ? null : PO.match(r.o); r.acc = 0; r.wait = 0; r.clock = 0; r.n++; r.dirty = true; if (r.S && r.o.at) { r.S.step(r.o.at); r.clock = r.S.tick; } if (r.o.onstart) r.o.onstart(r); };
    r.draw = () => { r.dirty = false; PO.paint(cv, r.S, r.o); if (r.o.on) r.o.on(r); };
    r.set = p => { let re = false; for (const k in p) { if (KERNEL[k] && JSON.stringify(p[k]) !== JSON.stringify(r.o[k])) re = true; r.o[k] = p[k]; } if (p.none !== undefined && !!p.none !== !r.S) re = true;
      if (re) { const t = r.o.keep && r.S ? r.S.tick : 0; r.start(); if (t && r.S) { r.S.step(t); r.clock = r.S.tick; } if (calm()) still(); } r.dirty = true; if (calm() || r.paused || !r.vis) r.draw(); };
    const still = () => { if (r.S) { const t = r.o.still || (r.S.scene ? Math.floor(r.S.limit * .62) : 1500); if (r.S.tick < t) r.S.step(t - r.S.tick); } r.draw(); };
    r.frame = dt => { if (cv.clientWidth !== r.w || cv.clientHeight !== r.h) { r.w = cv.clientWidth; r.h = cv.clientHeight; r.dirty = true; } if (!r.w) return; if (calm()) { if (r.dirty) still(); return; }
      if (r.o.lead) { const l = r.o.lead; if (r.ln !== l.n) { r.ln = l.n; r.o.seed = l.o.seed; r.start(); } if (r.S) { const k = l.clock - r.S.tick; if (k > 0 && !r.S.done) { r.S.step(k); r.dirty = true; } } if (r.dirty) r.draw(); return; }
      if (!r.S) { if (r.dirty) r.draw(); return; }
      if (!r.paused) { r.acc += dt * r.o.speed / 1000; const k = Math.floor(r.acc); if (k > 0) { r.acc -= k; r.clock += k; if (!r.S.done) { r.S.step(k); r.dirty = true; }
          if (r.S.done && r.fol.every(x => !x.S || x.S.done)) { r.wait += dt; if (r.o.loop && r.wait > r.o.hold) { if (r.o.next) r.o.seed = (r.o.seed || 1) % (r.o.seeds || 40) + 1; r.start(); } } } }
      if (r.dirty) r.draw(); };
    r.follow = l => { r.o.lead = l; l.fol.push(r); return r; };
    r.start(); reels.add(r); if (!on) { on = true; requestAnimationFrame(t => { last = t; loop(t); }); } if (calm()) still(); else r.draw(); return r;
  };
  PO.HINT = HINT; PO.TEAM = TEAM; PO.calm = calm;
})();
