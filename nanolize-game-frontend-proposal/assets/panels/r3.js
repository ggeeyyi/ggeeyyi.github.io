/* r3 · Playable (the web white-box). "One tick, two readers": ONE tick of the render contract drawn as the game's
   plane (in metres, through the tick's camera) and read as a tree whose fields are split into rule and look; then
   the "One file" strip: the built file against its limit, what a program checked and what is only stated.
   The plane is drawn only when the run's manifest says how its world lies (`projection` and `world`): without them
   this page does not guess a map, and the tick is shown as its tree, its events and its hints.
   Reads view.build, view.gates.r3, view.elements (the Elements tint), the commits and builds among the events,
   and the tick in data/r3.js. */
(function () {
  'use strict';
  const NG = window.NG, h = NG.h, rec = NG.rec, D = (NG.data && NG.data.r3) || {}, TICK = D.tick, MB = 1048576, LIMIT = 12 * MB;
  /* the canvas's inks: the page's state colours (game-theme.css, read when it paints), a dim white for a shape with
     no state, a grey for a part that is not in the kernel yet, the ink for what the pointer is on */
  const INK = { pending: '206,214,232', none: '120,126,136', bright: '242,244,247', done: '139,226,52', failed: '255,107,87', active: '92,200,255', warn: '255,181,71' };
  const TAU = Math.PI * 2, RAD = Math.PI / 180, rgba = (c, a) => 'rgba(' + c + ',' + a + ')';
  const hexRgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)).join(',');
  const themed = cs => { [['done', '--ok'], ['failed', '--bad'], ['active', '--info'], ['warn', '--warn'], ['bright', '--ink']].forEach(([k, name]) => { const x = cs.getPropertyValue(name).trim(); if (/^#[0-9a-f]{6}$/i.test(x)) INK[k] = hexRgb(x); }); };
  /* what this run's tick holds. A fog only if the tick has one. Every side that owns something has a mark of its
     own (the side the tick is seen from, `view`, comes first), named in the legend: no "mine and the others". */
  const ENT = (TICK && TICK.entities) || [], FOGB = TICK && TICK.fog && (TICK.fog.geometry || []).length ? TICK.fog : null, FOGC = FOGB ? FOGB.geometry : [];
  const FOG = { id: 'fog', class: 'fog', owner: null, geometry: FOGC, hints: [] }, IDS = new Set(ENT.map(e => e.id));
  const NAMED = Array.from(new Set(ENT.map(e => e.owner).filter(Boolean))), MINE = TICK && NAMED.includes(TICK.view) ? TICK.view : NAMED[0], OWNERS = MINE ? [MINE].concat(NAMED.filter(o => o !== MINE)) : [];
  const MARKS = [{ fill: .8, dash: null, word: 'filled' }, { fill: .1, dash: null, word: 'outlined' }, { fill: .1, dash: [4, 3], word: 'dashed outline' }, { fill: .4, dash: null, word: 'half filled' }, { fill: .4, dash: [4, 3], word: 'half filled, dashed' }];
  const markOf = owner => { const k = OWNERS.indexOf(owner); return k < 0 ? null : MARKS[Math.min(k, MARKS.length - 1)]; };
  /* the plane as the run's manifest lays it (`projection`: top, or side with y upward; `world`: its size). Without
     both, no map is drawn: nothing about the game's space is assumed. */
  const RUN = window.NG_RUN || {}, WORLD = Array.isArray(RUN.world) && RUN.world.length === 2 && RUN.world.every(x => x > 0) ? RUN.world : null;
  const PLANE = (RUN.projection === 'top' || RUN.projection === 'side') && !!WORLD, UP = RUN.projection === 'side', CAM = (TICK && TICK.camera) || {};
  const VIEW = CAM.viewM || WORLD || [1, 1], AT = CAM.positionM || [VIEW[0] / 2, VIEW[1] / 2];         // the view: the tick's camera, else the manifest's world
  const UNIT = [1, 2, 4, 8, 16, 32, 64, 128].filter(u => u <= VIEW[0] / 6).pop() || 1;                 // the scale bar: about a sixth of the width; a grid line every half of it
  const T0 = Date.parse(rec.run.t0), dayOf = t => Math.floor((T0 + t * 1000) / 86400000);
  const HINTS = []; ENT.forEach(e => (e.hints || []).forEach(x => HINTS.push(Object.assign({ on: e.id }, x))));
  const n2 = x => String(Math.round(x * 100) / 100), pt = q => n2(q[0]) + ', ' + n2(q[1]);

  /* ---------- how an element stands at this moment (the Elements tint): one state, one short word ---------- */
  function elState(v, id) {
    const e = v.elements[id]; if (!e) return null;
    const lv = Object.values(e.levels), st = Object.values(e.status || {});
    if (lv.includes('failing')) return { s: 'failed', word: 'test failing' };
    if (e.flag === 'refused') return { s: 'failed', word: 'named when the check said no' };
    if (st.includes('void')) return { s: 'failed', word: 'tests set aside, to run again' };
    if (e.measuring) return { s: 'active', word: 'being tested' };
    if (v.r5.plan && v.r5.look) {
      if (e.settled) return st.includes('uncovered') ? { s: 'warn', word: 'could not be tested' } : st.includes('uncertain') ? { s: 'warn', word: 'not sure' } : { s: 'done', word: 'level in use settled' };
      if (st.includes('partial')) return { s: 'warn', word: 'partly tested' };
    }
    if (lv.some(x => x === 'none' || x === 'listed')) return { s: 'pending', word: 'not in the kernel yet' };
    return v.msState.r4 === 'done' ? { s: 'done', word: 'frozen with the kernel' } : { s: 'ink', word: 'the kernel runs every level' };      // ink until a check has accepted it
  }
  /* the canvas's ink of a state: no switch yet is grey, "runs" is the plain white, the others are the state's colour */
  const inkOfState = s => s === 'pending' ? INK.none : s === 'ink' ? INK.pending : INK[s];

  /* ---------- geometry, in metres ---------- */
  function bbox(parts) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const add = (q, r) => { r = r || 0; x0 = Math.min(x0, q[0] - r); y0 = Math.min(y0, q[1] - r); x1 = Math.max(x1, q[0] + r); y1 = Math.max(y1, q[1] + r); };
    parts.forEach(p => {
      if (p.shape === 'circle') add(p.centerM, p.radiusM);
      else if (p.shape === 'capsule') { add(p.aM, p.radiusM); add(p.bM, p.radiusM); }
      else if (p.shape === 'segment') { add(p.aM, p.thicknessM / 2); add(p.bM, p.thicknessM / 2); }
      else if (p.shape === 'arc') { for (let k = 0; k <= 8; k++) { const a = (p.facingDeg - p.spanDeg / 2 + p.spanDeg * k / 8) * RAD; add([p.centerM[0] + p.radiusM * Math.cos(a), p.centerM[1] + p.radiusM * Math.sin(a)]); } }
      else p.pointsM.forEach(q => add(q, (p.widthM || 0) / 2)); });
    return [x0, y0, x1, y1];
  }
  const sizeOf = parts => { const b = bbox(parts); return Math.hypot(b[2] - b[0], b[3] - b[1]) / 2; };
  function segDist(x, y, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy; let t = l2 ? ((x - a[0]) * dx + (y - a[1]) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); }
  function inPoly(x, y, pts) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  /* how far a point is from a part (0 inside it); `line`: only the outline counts */
  function partDist(p, x, y, line) {
    if (p.shape === 'circle') { const d = Math.hypot(x - p.centerM[0], y - p.centerM[1]) - p.radiusM; return line ? Math.abs(d) : Math.max(0, d); }
    if (p.shape === 'capsule') return Math.max(0, segDist(x, y, p.aM, p.bM) - p.radiusM);
    if (p.shape === 'segment') return Math.max(0, segDist(x, y, p.aM, p.bM) - p.thicknessM / 2);
    if (p.shape === 'arc') { let a = Math.atan2(y - p.centerM[1], x - p.centerM[0]) / RAD - p.facingDeg; a = ((a + 540) % 360) - 180;
      if (Math.abs(a) <= p.spanDeg / 2) return Math.abs(Math.hypot(x - p.centerM[0], y - p.centerM[1]) - p.radiusM);
      return Math.min.apply(null, [-1, 1].map(k => { const e = (p.facingDeg + k * p.spanDeg / 2) * RAD; return Math.hypot(x - p.centerM[0] - p.radiusM * Math.cos(e), y - p.centerM[1] - p.radiusM * Math.sin(e)); })); }
    let d = 1e9; const pts = p.pointsM, closed = p.shape === 'polygon';
    for (let i = closed ? 0 : 1; i < pts.length; i++) d = Math.min(d, segDist(x, y, pts[(i + pts.length - 1) % pts.length], pts[i]));
    return closed ? (inPoly(x, y, pts) ? 0 : d) : Math.max(0, d - (p.widthM || 0) / 2);
  }
  const thin = p => p.shape === 'arc' || p.shape === 'polyline';
  /* the entity under the pointer: the smallest shape that is hit; a thin line only when the pointer is on it */
  function pick(geo, mx, my) {
    if (!geo.S) return null; const x = (mx - geo.ox) / geo.S, y = geo.yOf(my); let best = null, rank = 1e9;
    ENT.forEach(e => e.geometry.forEach(p => { const d = partDist(p, x, y) * geo.S, r = thin(p) ? 0.3 : sizeOf([p]);
      if (d <= (thin(p) ? 4 : 6) && r < rank) { rank = r; best = e.id; } }));
    if (!best && FOGC.some(p => partDist(p, x, y, true) * geo.S <= 5)) best = 'fog';
    return best;
  }
  /* what a unit sees: its radius, cut by the walls (the tick says which class occludes) */
  const WALLS = (() => { const out = [];
    ENT.filter(e => FOGB && e.class === FOGB.occluders).forEach(e => e.geometry.forEach(p => { if (p.shape !== 'segment') return;
      const a = Math.atan2(p.bM[1] - p.aM[1], p.bM[0] - p.aM[0]), nx = -Math.sin(a) * p.thicknessM / 2, ny = Math.cos(a) * p.thicknessM / 2;
      const c = [[p.aM[0] + nx, p.aM[1] + ny], [p.bM[0] + nx, p.bM[1] + ny], [p.bM[0] - nx, p.bM[1] - ny], [p.aM[0] - nx, p.aM[1] - ny]];
      for (let i = 0; i < 4; i++) out.push([c[i][0], c[i][1], c[(i + 1) % 4][0], c[(i + 1) % 4][1]]); }));
    return out; })();
  function sight(src, R) {
    const angs = []; for (let i = 0; i < 180; i++) angs.push(i / 180 * TAU);
    WALLS.forEach(w => [[w[0], w[1]], [w[2], w[3]]].forEach(q => { const a = Math.atan2(q[1] - src[1], q[0] - src[0]); angs.push(a - 0.002, a, a + 0.002); }));
    return angs.map(a => (a % TAU + TAU) % TAU).sort((p, q) => p - q).map(a => { const dx = Math.cos(a), dy = Math.sin(a); let t = R;
      for (const w of WALLS) { const ex = w[2] - w[0], ey = w[3] - w[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
        const u = ((w[0] - src[0]) * ey - (w[1] - src[1]) * ex) / den, s = ((w[0] - src[0]) * dy - (w[1] - src[1]) * dx) / den;
        if (u > 0 && u < t && s >= 0 && s <= 1) t = u; }
      return [src[0] + dx * t, src[1] + dy * t]; });
  }
  const VIS = FOGC.map(c => sight(c.centerM, c.radiusM));
  const ORDER = ENT.slice().sort((a, b) => sizeOf(b.geometry) - sizeOf(a.geometry));          // large shapes first, small ones over them

  /* ---------- the game's plane ---------- */
  function paint(cv, mode, tint, lit, geo) {
    const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), pw = Math.round(W * dpr), ph = Math.round(H * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const g = cv.getContext('2d'), cs = getComputedStyle(cv), ground = cs.getPropertyValue('--panel').trim() || 'black', lift = cs.getPropertyValue('--panel-2').trim() || 'black', dark = cs.getPropertyValue('--bg').trim() || 'black';
    themed(cs);
    const vw = VIEW[0], vh = VIEW[1], x0 = AT[0] - vw / 2, y0 = AT[1] - vh / 2;
    const S = Math.min(W / vw, H / vh), ox = (W - vw * S) / 2 - x0 * S, oy = (H - vh * S) / 2 - y0 * S, X = x => ox + x * S;
    const Y = UP ? y => (H + vh * S) / 2 - (y - y0) * S : y => oy + y * S, top = Math.min(Y(y0), Y(y0 + vh));        // a side view: y grows upward
    const turn = deg => (UP ? -deg : deg) * RAD, angle = (dy, dx) => Math.atan2(UP ? -dy : dy, dx);                    // a direction of the plane, on the screen
    geo.S = S; geo.ox = ox; geo.oy = oy; geo.yOf = UP ? my => y0 + ((H + vh * S) / 2 - my) / S : my => (my - oy) / S;
    const small = W < 560, elements = mode === 'elements';
    const inkOf = p => elements && p.el && tint[p.el] ? inkOfState(tint[p.el].s) : INK.pending;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = ground; g.fillRect(0, 0, W, H); g.globalAlpha = .5; g.fillStyle = lift; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    /* a grid line every half scale bar (4 m on a plane 48 m wide) */
    const G = UNIT / 2; g.lineWidth = 1; g.strokeStyle = rgba(INK.pending, .04); g.beginPath();
    for (let x = G; x < vw; x += G) { const px = Math.round(X(x0 + x)) + .5; g.moveTo(px, Y(y0)); g.lineTo(px, Y(y0 + vh)); }
    for (let y = G; y < vh; y += G) { const py = Math.round(Y(y0 + y)) + .5; g.moveTo(X(x0), py); g.lineTo(X(x0 + vw), py); }
    g.stroke();

    /* one entity's rule geometry. hi: under the pointer; only: draw just the parts this function accepts */
    function shape(e, hi, only) {
      const mk = markOf(e.owner), solid = !!mk && mk.fill > .5, bands = [];
      e.geometry.forEach(p => { if (only && !only(p)) return;
        const c = hi ? INK.bright : inkOf(p);
        if (p.shape === 'segment') { const last = bands[bands.length - 1];                    // segments that meet are one wall
          if (last && last.seg && last.c === c && last.pts[last.pts.length - 1][0] === p.aM[0] && last.pts[last.pts.length - 1][1] === p.aM[1]) last.pts.push(p.bM);
          else bands.push({ seg: true, c, pts: [p.aM, p.bM], w: p.thicknessM }); return; }
        if (p.shape === 'polyline') { bands.push({ c, pts: p.pointsM, w: p.widthM }); return; }
        if (p.shape === 'arc') { const a0 = turn(p.facingDeg - p.spanDeg / 2), a1 = turn(p.facingDeg + p.spanDeg / 2);
          g.beginPath(); g.arc(X(p.centerM[0]), Y(p.centerM[1]), p.radiusM * S, Math.min(a0, a1), Math.max(a0, a1));
          g.strokeStyle = rgba(c, hi ? 1 : .85); g.lineWidth = small ? 1 : 1.5; g.stroke(); return; }
        const big = sizeOf([p]) > 1.2, r = (p.radiusM || 0) * S;
        g.beginPath();
        if (p.shape === 'circle') g.arc(X(p.centerM[0]), Y(p.centerM[1]), Math.max(1.8, r), 0, TAU);
        else if (p.shape === 'capsule') { const a = angle(p.bM[1] - p.aM[1], p.bM[0] - p.aM[0]);
          g.arc(X(p.bM[0]), Y(p.bM[1]), r, a - Math.PI / 2, a + Math.PI / 2); g.arc(X(p.aM[0]), Y(p.aM[1]), r, a + Math.PI / 2, a + 3 * Math.PI / 2); g.closePath(); }
        else { p.pointsM.forEach((q, k) => k ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath(); }
        if (p.shape === 'circle' && r < 4) { g.fillStyle = rgba(c, .95); g.fill(); return; }                 // a shell: a dot
        g.fillStyle = rgba(c, p.role ? .05 : big ? .035 : mk ? mk.fill : .1); g.fill();
        if (big && p.shape === 'polygon' && !hi) {                                                           // a large area: a faint hatch
          g.save(); g.clip(); const b = bbox([p]), lo = Math.max(Y(b[1]), Y(b[3])), hi2 = Math.min(Y(b[1]), Y(b[3])); g.beginPath();
          for (let k = X(b[0]) - (lo - hi2); k < X(b[2]); k += 7) { g.moveTo(k, lo); g.lineTo(k + (lo - hi2), hi2); }
          g.strokeStyle = rgba(c, .09); g.lineWidth = 1; g.stroke(); g.restore();
          g.beginPath(); p.pointsM.forEach((q, k) => k ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath(); }
        if (p.role) g.setLineDash([3, 4]); else if (mk && mk.dash && !big) g.setLineDash(mk.dash);
        g.strokeStyle = rgba(c, hi ? 1 : big ? .38 : e.owner ? .9 : .62); g.lineWidth = big || small ? 1 : 1.25; g.stroke(); g.setLineDash([]);
        if (big && p.shape === 'circle' && !p.role) { g.beginPath(); g.arc(X(p.centerM[0]), Y(p.centerM[1]), 2.4, 0, TAU);          // a held place: its owner's mark at the centre
          if (solid) { g.fillStyle = rgba(c, .8); g.fill(); } else { g.strokeStyle = rgba(c, .7); g.lineWidth = 1; g.stroke(); } }
        if (p.shape === 'capsule') { const a = Math.atan2(p.bM[1] - p.aM[1], p.bM[0] - p.aM[0]), fx = Math.cos(a), fy = Math.sin(a);  // which way it faces
          g.beginPath(); g.moveTo(X(p.bM[0] + fx * p.radiusM), Y(p.bM[1] + fy * p.radiusM)); g.lineTo(X(p.bM[0] + fx * (p.radiusM + .42)), Y(p.bM[1] + fy * (p.radiusM + .42)));
          g.strokeStyle = rgba(c, hi ? 1 : .9); g.lineWidth = 1; g.stroke(); }
      });
      bands.forEach(b => { g.beginPath(); b.pts.forEach((q, k) => k ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.lineJoin = 'miter'; g.lineCap = 'butt';
        g.strokeStyle = rgba(b.c, hi ? .4 : b.seg ? .22 : .15); g.lineWidth = Math.max(2, b.w * S); g.stroke();
        g.strokeStyle = rgba(b.c, hi ? 1 : b.seg ? .7 : .55); g.lineWidth = 1; g.stroke(); });
    }
    /* the fog, where the tick has one, on the ground only: dark beyond what the sources see; a dashed line at the radius */
    let fogLit = false, fogInk = INK.pending;
    if (FOGC.length) {
    const off = paint.off || (paint.off = document.createElement('canvas')); off.width = pw; off.height = ph;
    const o = off.getContext('2d'); o.setTransform(dpr, 0, 0, dpr, 0, 0); o.globalAlpha = .74; o.fillStyle = dark; o.fillRect(X(x0), top, vw * S, vh * S); o.globalAlpha = 1; o.globalCompositeOperation = 'destination-out';
    VIS.forEach((poly, i) => { const c = FOGC[i], cx = X(c.centerM[0]), cy = Y(c.centerM[1]), R = c.radiusM * S, grad = o.createRadialGradient(cx, cy, R * .7, cx, cy, R);
      grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = grad;
      o.beginPath(); poly.forEach((q, k) => k ? o.lineTo(X(q[0]), Y(q[1])) : o.moveTo(X(q[0]), Y(q[1]))); o.closePath(); o.fill(); });
    g.drawImage(off, 0, 0, W, H);
    fogLit = lit.ids.includes('fog') || !!(lit.el && FOGC.some(p => p.el === lit.el)); fogInk = fogLit ? INK.bright : inkOf(FOGC[0]);
    FOGC.forEach((c, i) => { g.save(); g.beginPath(); g.rect(X(x0), top, vw * S, vh * S); g.clip(); g.beginPath(); g.rect(0, 0, W, H);
      FOGC.forEach((d, j) => { if (j !== i) { g.moveTo(X(d.centerM[0]) + d.radiusM * S, Y(d.centerM[1])); g.arc(X(d.centerM[0]), Y(d.centerM[1]), d.radiusM * S, 0, TAU); } });
      g.clip('evenodd'); g.beginPath(); g.arc(X(c.centerM[0]), Y(c.centerM[1]), c.radiusM * S, 0, TAU); g.setLineDash([2, 5]);
      g.strokeStyle = rgba(fogInk, fogLit ? .95 : elements ? .7 : .42); g.lineWidth = 1; g.stroke(); g.restore(); });
    }
    ORDER.forEach(e => shape(e, false));

    /* Frame: the render hints, in the game's own colours, as a renderer is given them */
    if (!elements) { g.save(); g.globalCompositeOperation = 'lighter';
      HINTS.forEach(x => { const c = hexRgb(x.color), fade = 1 - .5 * x.ageTicks / x.holdTicks;
        if (x.shape === 'circle') { const cx = X(x.centerM[0]), cy = Y(x.centerM[1]), r = Math.max(2.5, x.radiusM * S) * 3, grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
          grad.addColorStop(0, rgba(c, .95 * fade)); grad.addColorStop(.28, rgba(c, .5 * fade)); grad.addColorStop(1, rgba(c, 0)); g.fillStyle = grad; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); }
        else if (x.shape === 'polyline') { g.beginPath(); x.pointsM.forEach((q, k) => k ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.lineJoin = 'round'; g.lineCap = 'round';
          g.shadowColor = rgba(c, .9); g.shadowBlur = 14; g.strokeStyle = rgba(c, .22 * fade); g.lineWidth = Math.max(2, x.widthM * S); g.stroke();
          g.shadowBlur = 5; g.strokeStyle = rgba(c, .95 * fade); g.lineWidth = small ? 1.2 : 1.6; g.stroke(); g.shadowBlur = 0; } });
      g.restore(); }

    /* what the pointer is on, in the ink, with a ring round a small shape */
    const isLit = e => lit.ids.includes(e.id), litPart = lit.el ? (p => p.el === lit.el) : null;
    ENT.forEach(e => { if (isLit(e)) { shape(e, true); if (sizeOf(e.geometry) < 1.2) { const b = bbox(e.geometry); g.beginPath(); g.arc(X((b[0] + b[2]) / 2), Y((b[1] + b[3]) / 2), sizeOf(e.geometry) * S + 7, 0, TAU); g.strokeStyle = rgba(INK.bright, .5); g.lineWidth = 1; g.stroke(); } }
      else if (litPart && e.geometry.some(litPart)) shape(e, true, litPart); });

    /* names: an entity's id; in Elements, the elements its parts belong to */
    g.font = '11px "Geist Mono", ui-monospace, monospace'; g.textBaseline = 'middle';
    const say = (text, x, y, align, hi) => { g.textAlign = align; g.fillStyle = rgba(hi ? INK.bright : INK.pending, hi ? 1 : .5); g.fillText(text, x, y); };
    ENT.forEach(e => { const hi = isLit(e) || !!(litPart && e.geometry.some(litPart)); if (small && !hi) return;
      const text = elements ? Array.from(new Set(e.geometry.map(p => p.el).filter(Boolean))).join(' ') : e.id; if (!text) return;
      const b = bbox(e.geometry), p0 = e.geometry[0], my = Y((b[1] + b[3]) / 2);
      if (p0.shape === 'polyline') say(text, X((p0.pointsM[0][0] + p0.pointsM[1][0]) / 2), Y((p0.pointsM[0][1] + p0.pointsM[1][1]) / 2) - 13, 'center', hi);
      else if (MINE && e.owner === MINE && e.geometry.every(p => sizeOf([p]) < 1.2)) say(text, X(b[0]) - 7, my, 'right', hi);      // the viewer's own small things: named at their left
      else say(text, X(b[2]) + 7, my, 'left', hi); });
    if (elements && !small && FOGC.length && FOGC[0].el) say(FOGC[0].el, X(FOGC[0].centerM[0] - FOGC[0].radiusM) - 6, Y(FOGC[0].centerM[1]), 'right', fogLit);
    /* the scale */
    if (!small) { const m = vw / 32, bx = X(x0 + m), by = UP ? Y(y0 + m) : Y(y0 + vh - m), len = UNIT * S; g.strokeStyle = rgba(INK.pending, .45); g.lineWidth = 1; g.beginPath();
      g.moveTo(bx + .5, by - 3); g.lineTo(bx + .5, by + .5); g.lineTo(bx + len + .5, by + .5); g.lineTo(bx + len + .5, by - 3); g.stroke(); say(UNIT + ' m', bx + len / 2, by - 9, 'center', false);
      say(vw + ' × ' + vh + ' m', X(x0 + m), UP ? Y(y0 + vh - vw / 30) : Y(y0 + vw / 30), 'left', false); }
  }

  /* ---------- the tick as a tree: rule and look ---------- */
  /* fields a part carries beyond its shape (whatever the game put there), said as they are */
  const KNOWN = { el: 1, level: 1, shape: 1, centerM: 1, radiusM: 1, aM: 1, bM: 1, thicknessM: 1, pointsM: 1, widthM: 1, spanDeg: 1, facingDeg: 1, role: 1, impactTick: 1 };
  const more = p => Object.keys(p).filter(k => !KNOWN[k] && (typeof p[k] === 'number' || typeof p[k] === 'string')).map(k => ' · ' + k + ' ' + p[k]).join('');
  function partText(p) { return shapeText(p) + (p.role && p.shape !== 'circle' ? ' · ' + p.role : '') + more(p); }
  function shapeText(p) {
    switch (p.shape) {
      case 'circle': return 'circle · centre ' + pt(p.centerM) + ' · r ' + n2(p.radiusM) + ' m' + (p.role ? ' · ' + p.role : '') + (p.impactTick ? ' · impact at tick ' + p.impactTick : '');
      case 'capsule': return 'capsule · ' + pt(p.aM) + ' → ' + pt(p.bM) + ' · r ' + n2(p.radiusM) + ' m';
      case 'segment': return 'segment · ' + pt(p.aM) + ' → ' + pt(p.bM) + ' · ' + n2(p.thicknessM) + ' m thick';
      case 'polygon': return 'polygon · ' + p.pointsM.length + ' points';
      case 'polyline': return 'polyline · ' + p.pointsM.map(pt).join(' → ') + ' · ' + n2(p.widthM) + ' m wide';
      case 'arc': return 'arc · centre ' + pt(p.centerM) + ' · r ' + n2(p.radiusM) + ' m · ' + p.spanDeg + '° about ' + n2(p.facingDeg) + '°';
    }
    return p.shape;
  }
  function stateText(s) {
    const out = []; for (const k in s) { if (k === 'hpMax' && 'hp' in s) continue; out.push(k === 'hp' && 'hpMax' in s ? 'hp ' + s.hp + ' / ' + s.hpMax : k + ' ' + s[k]); }
    return out.length ? out.join(' · ') : 'none';
  }
  const eventText = ev => Object.keys(ev).filter(k => k !== 'type' && !Array.isArray(ev[k])).map(k => k + ' ' + ev[k]).join(' · ');
  const dl = rows => h('dl', rows.reduce((a, r) => a.concat([h('dt', String(r[0])), h('dd' + (r[2] || ''), Array.isArray(r[1]) ? r[1] : String(r[1]))]), []));

  NG.panel('r3', {
    render(root, view, ctx) {
      const st = ctx.state; if (!st.mode) { st.mode = 'frame'; st.open = ENT.length ? { [ENT[0].id]: true } : {}; st.lit = []; st.litEl = null; }
      if (!PLANE) st.mode = 'frame';                               // the Elements tint is a tint of the map
      if (st.ro) { st.ro.disconnect(); st.ro = null; }
      const was = root.querySelector('.p-r3-nodes'); if (was) st.top = was.scrollTop;
      root.innerHTML = '';
      const exported = !!view.build || NG.events('commit', -1, view.t).some(c => /render-contract/.test(c.subject));
      const keep = sel => { st.focus = root.contains(document.activeElement) ? sel : null; };                              // a rebuild must not take the keyboard's place away
      const elements = st.mode === 'elements', tint = {}; rec.elements.forEach(e => { tint[e.id] = elState(view, e.id); });
      const seg = h('div.ng-seg', { role: 'group', 'aria-label': 'How the tick is drawn' }, [['frame', 'Frame'], ['elements', 'Elements']].map(([k, label]) =>
        h('button', { type: 'button', 'aria-pressed': String(st.mode === k), 'data-mode': k, onclick: () => { if (st.mode !== k) { st.mode = k; keep('.ng-seg button[data-mode="' + k + '"]'); ctx.redraw(); } } }, label)));
      root.append(h('div.ng-sub.p-r3-sub', [h('span.ng-label', 'One step of the game (a tick), two readers: the kernel’s rules and the look'),
        h('span.ng-proposed', { tabindex: '0', title: 'This block reads records nanogame does not write yet: the el and level tags on every geometry part of the render contract, a closed set of shapes, and verify/play-kit/sample.jsonl: the contract ticks of one seeded match, so that a page can draw the game without running it' }, 'needs a new record'),
        exported && TICK && PLANE ? seg : '']));

      if (!exported || !TICK) root.append(h('div.p-r3-none', h('p', exported ? 'This run gave no tick of its render contract.' : 'No tick yet: the page that exports the render contract is not committed.')));
      else {
        /* --- left: the game's plane --- */
        const cv = h('canvas.p-r3-canvas', { role: 'img', 'aria-label': 'The game at tick ' + TICK.tick + ', drawn from the render contract: ' + ENT.length + ' entities' });
        const lit = { ids: st.lit || [], el: st.litEl || null }, geo = {}, nodeEls = {};
        const draw = () => paint(cv, st.mode, tint, lit, geo);
        const nodes = h('ul.p-r3-nodes');
        const reveal = n => { const top = n.offsetTop; if (top < nodes.scrollTop) nodes.scrollTop = top; else if (top + 30 > nodes.scrollTop + nodes.clientHeight) nodes.scrollTop = top + 30 - nodes.clientHeight; };
        const mark = show => { root.querySelectorAll('.p-r3-node.is-lit').forEach(n => n.classList.remove('is-lit'));
          const ids = lit.el ? [FOG].concat(ENT).filter(e => e.geometry.some(p => p.el === lit.el)).map(e => e.id) : lit.ids;
          ids.forEach((id, k) => { const n = nodeEls[id]; if (n) { n.classList.add('is-lit'); if (show && !k) reveal(n); } }); };
        const light = (ids, el, show) => { ids = ids || []; el = el || null; if (ids.join() === lit.ids.join() && el === lit.el) return;
          lit.ids = st.lit = ids; lit.el = st.litEl = el; draw(); mark(show); };
        const under = e => { const r = cv.getBoundingClientRect(); return pick(geo, e.clientX - r.left, e.clientY - r.top); };
        cv.onpointermove = e => { const id = under(e); cv.style.cursor = id ? 'pointer' : ''; light(id ? [id] : [], null, true); };
        cv.onpointerleave = () => light([], null);
        cv.onclick = e => { const id = under(e); if (!id) return; st.open[id] = true; st.lit = [id]; st.litEl = null; st.show = id; ctx.redraw(); };
        const hov = (el, ids, elId) => { el.onmouseenter = () => light(ids, elId); el.onmouseleave = () => light([], null); return el; };

        const key = h('ul.ng-key.p-r3-key');
        if (!elements) { OWNERS.forEach((o, k) => key.append(h('li', [h('i.p-r3-ki.is-own.is-m' + Math.min(k, MARKS.length - 1)), o + ': ' + markOf(o).word])));        // a mark a side, however many there are
          if (FOGB) key.append(h('li', [h('i.p-r3-ki.is-fog'), 'fog radius ' + FOGB.radiusM + ' m' + (FOGB.occluders ? ', cut by ' + FOGB.occluders + 's' : '')]));
          if (HINTS.length) key.append(h('li', [h('i.p-r3-ki.is-hint', { style: 'background:' + HINTS[0].color }), 'render hints, in the game’s own colours'])); }
        else {
          const drawn = new Set(); [FOG].concat(ENT).forEach(e => e.geometry.forEach(p => { if (p.el) drawn.add(p.el); }));
          ['failed', 'active', 'warn', 'done', 'ink', 'pending'].forEach(s => { const words = {};
            rec.elements.forEach(e => { if (tint[e.id].s === s) (words[tint[e.id].word] = words[tint[e.id].word] || []).push(e); });
            Object.keys(words).forEach(w => key.append(h('li', [h('i.ng-sq.s-' + s), w].concat(words[w].map(e => drawn.has(e.id) ? hov(h('span.p-r3-eid', { title: e.id + ' ' + e.name + ': ' + w }, e.id), [], e.id)
              : h('span.p-r3-eid.is-noshape', { title: e.id + ' ' + e.name + ': ' + w + '; no shape in this tick' }, e.id)))))); });
          key.append(h('li.p-r3-nos', 'greyed: no shape in this tick'));
        }

        /* --- under it: the tick's events, and the render hints against the line --- */
        const evs = h('ul.p-r3-events'), EVS = TICK.events || []; EVS.forEach(ev => { const hs = HINTS.filter(x => x.event === ev.type);
          evs.append(hov(h('li.p-r3-ev' + (hs.length ? '' : '.s-warn'), [h('b', ev.type), h('span', eventText(ev)), h('em', hs.length ? 'hints: ' + hs.map(x => x.kind).join(', ') : 'no hint')]), Object.keys(ev).map(k => ev[k]).filter(x => typeof x === 'string' && IDS.has(x)))); });      // the entities an event names, whatever it calls them
        const line = D.holdLine || { ticks: 0, says: '' }, longest = Math.max.apply(null, HINTS.map(x => x.holdTicks).concat(0));
        /* a tick is 13 px wide (the style sheet's); a run whose hints are held longer than 8 ticks gets narrower ticks, so the strip keeps its room */
        const hints = h('div.p-r3-hints', { style: '--at:' + line.ticks + (longest > 8 ? ';--u:' + Math.max(6, Math.floor(104 / longest)) + 'px' : '') });
        HINTS.forEach(x => { const short = x.holdTicks < line.ticks, cells = []; for (let k = 0; k < x.holdTicks; k++) cells.push(h('i' + (k < x.ageTicks ? '.is-past' : '')));
          hints.append(hov(h('div.p-r3-hint' + (short ? '.s-warn' : ''), [h('span.p-r3-hk', [h('i.p-r3-hc', { style: 'background:' + x.color }), x.kind]), h('span.p-r3-ho', x.on),
            h('span.p-r3-ht', [h('span.p-r3-hold', cells), h('b', String(x.holdTicks)), short ? h('em', 'under the line') : (x.ageTicks ? h('em.is-quiet', 'since tick ' + (TICK.tick - x.ageTicks)) : '')])]), [x.on])); });
        const rails = h('div.p-r3-rails', [h('div.p-r3-rail', [h('span.ng-label', 'Events of this tick'), evs]),
          h('div.p-r3-rail', [h('span.ng-label', 'Render hints · ticks held'), hints, h('p.p-r3-hnote', [h('i'), line.says])])]);
        const meta = h('p.p-r3-meta', { html: 'tick <b>' + TICK.tick + '</b> · ' + TICK.timeSec + ' s · seed ' + TICK.seed + ' · view ' + TICK.view + ' · ' + TICK.levels + ' levels · ' + ENT.length + ' entities' });

        /* --- right: the same tick as a tree --- */
        const tag = (el, level) => { if (!el) return h('span.p-r3-tag', { title: 'this shape belongs to no part with levels' }, 'no levels'); const t = tint[el];
          return h('span.p-r3-tag' + (elements ? '.s-' + t.s : ''), { title: el + ' ' + NG.EL[el].name + (elements ? ': ' + t.word : '') }, [elements ? h('i.ng-sq.s-' + t.s) : '', el + (level ? ' ' + level : '')]); };
        const node = (id, sum, els, body) => { const open = !!st.open[id];
          const li = h('li.p-r3-node' + (open ? '.is-open' : ''), { 'data-id': id }, hov(h('button.p-r3-nh', { type: 'button', 'aria-expanded': String(open), onclick: () => { st.open[id] = !open; keep('.p-r3-node[data-id="' + id + '"] .p-r3-nh'); ctx.redraw(); } },
            [h('i.p-r3-chev'), h('b', id), h('span.p-r3-ns', sum), h('span.p-r3-tags', els.map(e => tag(e)))]), [id]));
          if (open) li.append(h('div.p-r3-nb', body())); nodeEls[id] = li; return li; };
        const geoRows = parts => parts.map((p, i) => [i ? '' : 'geometry', [partText(p), ' ', tag(p.el, p.level)]]);
        const elsOf = parts => Array.from(new Set(parts.map(p => p.el).filter(Boolean)));
        nodes.append(node('camera', PLANE ? (UP ? 'side view' : 'top-down') + ' · ' + VIEW.join(' × ') + ' m' : 'as the tick gives it', [], () => [h('div.p-r3-grp', [h('span.ng-label', ''),
          dl(['positionM', 'pitchDeg', 'fovDeg', 'viewM'].filter(k => CAM[k] !== undefined).map(k => [k, Array.isArray(CAM[k]) ? CAM[k].join(', ') : CAM[k]]))])]));
        if (FOGB) nodes.append(node('fog', FOGB.radiusM + ' m' + (FOGB.occluders ? ' · ' + FOGB.occluders + 's occlude' : ''), elsOf(FOGC), () => [h('div.p-r3-grp.is-rule', [h('span.ng-label', 'rule'),
          dl(geoRows(FOGC).concat([['radiusM', FOGB.radiusM], ['occluders', FOGB.occluders], ['sources', (FOGB.sources || []).join(', ')]]))])]));
        ENT.forEach(e => nodes.append(node(e.id, e.class + (e.owner ? ' · ' + e.owner : ''), elsOf(e.geometry), () => [
          h('div.p-r3-grp.is-rule', [h('span.ng-label', 'rule'), dl(geoRows(e.geometry).concat([['state', stateText(e.state || {})]]))]),
          h('div.p-r3-grp.is-look', [h('span.ng-label', 'look'), dl([['action', e.action], ['appearance', e.appearance, '.is-text'],
            ['hints', (e.hints || []).length ? e.hints.map(x => x.kind + ' · ' + x.shape + ' · held ' + x.holdTicks + ' ticks').join('; ') : 'none']])])])));
        nodes.append(node('events', String(EVS.length), [], () => [h('div.p-r3-grp', [h('span.ng-label', ''), dl(EVS.map(ev => [ev.type, eventText(ev)]))])]));
        const head = h('div.p-r3-th', [h('span.ng-label', 'What the page hands a renderer at this tick · the render contract'), h('ul.ng-key.p-r3-rk', [h('li', [h('i.p-r3-k.is-rule'), 'rule: what the kernel computes']), h('li', [h('i.p-r3-k.is-look'), 'look: the kernel never reads it'])])]);

        if (PLANE) {
          root.append(h('div.p-r3-two', [h('div.p-r3-left', [meta, h('div.p-r3-arena', { style: 'aspect-ratio:' + Math.max(1, Math.min(3.2, VIEW[0] / VIEW[1])) }, cv), key, rails]), h('div.p-r3-right', [head, nodes])]));
          if (st.top) nodes.scrollTop = st.top;
          mark(false); if (st.show && nodeEls[st.show]) reveal(nodeEls[st.show]); st.show = null;
          draw();
          if (window.ResizeObserver) { st.ro = new ResizeObserver(draw); st.ro.observe(cv); }
          if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (cv.isConnected) draw(); });
        } else {
          /* no map: the manifest does not say how the world lies. The tick is read as its tree, its events, its hints */
          const lacks = [RUN.projection === 'top' || RUN.projection === 'side' ? '' : 'how the game is looked at (projection)', WORLD ? '' : 'how large its world is (world)'].filter(Boolean);
          root.append(h('div.p-r3-two', [h('div.p-r3-left', [meta, h('p.p-r3-nomap', 'No map of this tick is drawn here: the run’s manifest does not say ' + lacks.join(' or ') + ', and this page does not guess. The tick’s things are listed beside this, with their shapes as the contract gives them.'), rails]),
            h('div.p-r3-right', [head, nodes])]));
          if (st.top) nodes.scrollTop = st.top;
          mark(false);
        }
      }

      /* ---------- One file ---------- */
      const b = view.build, gate = view.gates.r3 || [], verified = gate.some(a => a.notes.includes('verify ok')), builds = NG.events('build', -1, view.t);
      const checked = [
        ['build', b ? 'done' : 'pending', b ? 'build ok' : 'build', 'commands.build exits 0'],
        ['size', b ? (b.bytes <= LIMIT ? 'done' : 'failed') : 'pending', b ? (b.bytes <= LIMIT ? 'under 12 MB' : 'over 12 MB') : 'size', 'dist/game.html is at most 12 MB'],
        ['external', b ? (b.external ? 'failed' : 'done') : 'pending', b ? (b.external ? b.external + ' outside request' + (b.external > 1 ? 's' : '') : 'no outside request') : 'outside requests', 'the file matches no external-request pattern'],
        ['manifest', b ? (b.manifest ? 'done' : 'failed') : 'pending', b ? (b.manifest ? 'manifest written' : 'no manifest') : 'manifest', 'dist/game.manifest.json lists every library with its sha256'],
        ['verify', verified ? 'done' : 'pending', verified ? 'verify ok' : 'verify', 'commands.verify exits 0']];
      const size = h('div.p-r3-size');
      if (b) size.append(h('div.p-r3-big', { html: '<b>' + (b.bytes / MB).toFixed(2) + '</b> MB <span>of 12 MB · ' + NG.num(b.bytes) + ' bytes</span>' }), h('div.p-r3-gauge', {}, h('i', { style: '--value:' + Math.max(.5, 100 * b.bytes / LIMIT).toFixed(2) + '%' })),
        h('div.p-r3-builds', builds.map((x, i) => h('span.p-r3-build' + (i === builds.length - 1 ? '.is-now' : ''), { title: (x.external ? x.external + ' outside request; ' : '') + (x.manifest ? '' : 'no manifest; ') + 'built ' + NG.clock(x.t) },
          [h('i.ng-sq.s-' + (x.external || !x.manifest ? 'failed' : 'done')), (dayOf(x.t) === dayOf(0) ? NG.clock(x.t, false) : NG.clock(x.t)) + ' · ' + NG.num(x.bytes) + ' B' + (x.levels ? ' · ' + x.levels + ' levels' : '')]))));
      else size.append(h('div.p-r3-big.is-not', 'not built yet'), h('div.p-r3-gauge.s-pending'));
      const chips = h('div.p-r3-checks', [
        h('div.p-r3-chips', [h('span.ng-label', { title: 'the check at the end of this step: gate r3' }, 'The check looked'), h('div.p-r3-chipset', checked.map(c => h('span.p-r3-chip.is-checked.s-' + c[1], { 'data-check': c[0], title: 'The check at the end of this step (gate r3): ' + c[3] }, [h('i.ng-sq.s-' + c[1]), c[2]])))]),
        h('div.p-r3-chips', [h('span.ng-label', 'Only stated'), h('div.p-r3-chipset', (D.stated || []).map(c => h('span.p-r3-chip' + (exported ? '.is-stated' : '.s-pending'), { title: c.says + ' The records say so; no program checks it.' }, [h('i.p-r3-hollow'), c.label])))])]);
      root.append(h('div.ng-sub.p-r3-sub', [h('span.ng-label', 'One file'), h('span.p-r3-fname', 'dist/game.html')]), h('div.p-r3-file', [size, chips]));
      const f = st.focus && root.querySelector(st.focus); st.focus = null; if (f) f.focus({ preventScroll: true });
    }
  });
})();
