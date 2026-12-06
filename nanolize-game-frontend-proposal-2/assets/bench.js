/* The kernel bench: the kernel playing a match by itself, with no picture, which is what R2 makes. It replays a trace
   the kernel wrote at a test snapshot (the events of one match in the game's own words, and where things were), seen
   three ways on one clock: dots (where things are), a feed (what happens), the score (when). Under it every part of
   the game with a switch for each of its levels, and, once the run has counted it, how often each part matters.
   Nothing here knows a game: the trace is the run's, the parts and their states are the recording's and the view's;
   a thing's side is a number, and every side number has its own mark.
   NG.bench(box, {mini, stage}) → {show(view), pause(bool)}   build once, patch on every view; the box may have any size
     stage: the match alone, large (the simple page's KERNEL layer: its list of parts already says the levels); the
            switches and the counts stand in its place only when the run recorded no match */
(function () {
  'use strict';
  const NG = window.NG, RUN = window.NG_RUN, h = NG.h, esc = NG.esc, rec = NG.rec;
  const SPEED = 2, STILL = .62, HOLD = 1400, TAIL = 6;      /* twice the game's speed; the still of reduced motion; ms the end is held; frames of a thing's tail */
  const calm = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]calm=1/.test(location.search);
  let INK = null; const inks = () => { if (INK) return INK; const cs = getComputedStyle(document.documentElement), v = (n, d) => cs.getPropertyValue(n).trim() || d;
    return INK = { ink: v('--ink', '#ECEEF0'), ink3: v('--ink-3', '#7F8386'), line: v('--line', '#222'), ground: v('--gray-a2', '#0C0E10'), bg: v('--bg', '#050607'), mono: v('--mono', 'monospace') }; };
  const hasDots = t => !!(t && t.dots && t.dots.world && t.dots.frames && t.dots.frames.length), len = t => t.ticks || 1;
  const nobody = s => s === null || s === undefined || s < 0;

  /* a mark per side, in the order of the side numbers the trace holds: a filled and a hollow circle, square, triangle,
     diamond; past eight sides the same marks again with a dot in them. Nothing here assumes two sides. */
  const sidesOf = t => { if (t._sides) return t._sides; const set = new Set(); t.dots.frames.forEach(f => f.forEach(p => { if (!nobody(p[2])) set.add(p[2]); })); return t._sides = [...set].sort((a, b) => a - b); };
  function mark(g, x, y, r, k, c) { const shape = Math.floor(k / 2) % 4, hollow = k % 2 === 1; g.beginPath();
    if (shape === 0) g.arc(x, y, hollow ? r - .75 : r, 0, 6.2832);
    else if (shape === 1) g.rect(x - r * .88, y - r * .88, r * 1.76, r * 1.76);
    else if (shape === 2) { g.moveTo(x, y - r * 1.15); g.lineTo(x + r * 1.08, y + r * .82); g.lineTo(x - r * 1.08, y + r * .82); g.closePath(); }
    else { g.moveTo(x, y - r * 1.2); g.lineTo(x + r * 1.2, y); g.lineTo(x, y + r * 1.2); g.lineTo(x - r * 1.2, y); g.closePath(); }
    if (hollow) { g.fillStyle = c.bg; g.fill(); g.strokeStyle = c.ink; g.lineWidth = 1.5; g.stroke(); } else { g.fillStyle = c.ink; g.fill(); }
    if (k >= 8) { g.beginPath(); g.arc(x, y, Math.max(1, r * .28), 0, 6.2832); g.fillStyle = hollow ? c.ink : c.bg; g.fill(); } }
  /* the same mark for the legend */
  const markSvg = k => { const shape = Math.floor(k / 2) % 4, hollow = k % 2 === 1, a = hollow ? 'fill="none" stroke="currentColor" stroke-width="1.5"' : 'fill="currentColor"';
    return '<svg class="bn-mk" viewBox="-6 -6 12 12" aria-hidden="true">' + (shape === 0 ? '<circle r="' + (hollow ? 3.6 : 4.3) + '" ' + a + '/>' : shape === 1 ? '<rect x="-3.8" y="-3.8" width="7.6" height="7.6" ' + a + '/>'
      : shape === 2 ? '<path d="M0 -4.8L4.6 3.5H-4.6Z" ' + a + '/>' : '<path d="M0 -5L5 0L0 5L-5 0Z" ' + a + '/>') + (k >= 8 ? '<circle r="1.2" fill="currentColor"/>' : '') + '</svg>'; };

  /* where things are at a step: the kernel's own positions on a plain ground with the world's proportions (y up when
     the trace says so). One mark per thing, by its side; a small dot for nobody's. The frames carry no ids: a thing is
     followed from frame to frame while it keeps its place in the list, its side, and stays near */
  function paintDots(cv, tr, step, small, bare) { const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; const c = inks(), dpr = Math.min(2, window.devicePixelRatio || 1), pw = Math.round(W * dpr), ph = Math.round(H * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; } const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const d = tr.dots, ww = d.world[0], wh = d.world[1], pad = 7, s = Math.min((W - 2 * pad) / ww, (H - 2 * pad) / wh), gw = ww * s, gh = wh * s, x0 = (W - gw) / 2, y0 = (H - gh) / 2;
    g.beginPath(); if (g.roundRect) g.roundRect(x0 + .5, y0 + .5, gw - 1, gh - 1, 5); else g.rect(x0 + .5, y0 + .5, gw - 1, gh - 1); g.fillStyle = c.ground; g.fill(); g.strokeStyle = c.line; g.lineWidth = 1; g.stroke();
    const X = x => x0 + x * s, Y = y => y0 + (d.up ? wh - y : y) * s, F = d.frames, f = Math.max(0, Math.min(F.length - 1, step / (d.every || 1))), i0 = Math.floor(f), a = f - i0, A = F[i0] || [], B = F[Math.min(F.length - 1, i0 + 1)] || A;
    const far = Math.hypot(ww, wh) * .15, same = (p, q) => !!q && q[2] === p[2] && Math.hypot(q[0] - p[0], q[1] - p[1]) < far;
    const r = small ? Math.max(2.6, Math.min(3.4, Math.min(gw, gh) * .035)) : Math.max(3.6, Math.min(5.5, Math.min(gw, gh) * .03));
    const at = A.map((p, k) => { const q = B[k]; return a && same(p, q) ? [p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a] : [p[0], p[1]]; });
    if (!small) { g.strokeStyle = c.ink3; g.lineWidth = 1; g.globalAlpha = .5; A.forEach((p, k) => { let cur = p, n = 0; g.beginPath(); g.moveTo(X(at[k][0]), Y(at[k][1])); g.lineTo(X(p[0]), Y(p[1]));
      for (let j = i0 - 1; j >= 0 && n < TAIL; j--, n++) { const b = F[j][k]; if (!same(cur, b)) break; g.lineTo(X(b[0]), Y(b[1])); cur = b; } g.stroke(); }); g.globalAlpha = 1; }
    const sides = sidesOf(tr);
    A.forEach((p, k) => { const x = X(at[k][0]), y = Y(at[k][1]);
      if (nobody(p[2])) { g.beginPath(); g.arc(x, y, r * .55, 0, 6.2832); g.fillStyle = c.ink3; g.fill(); }
      else mark(g, x, y, r, sides.indexOf(p[2]), c); });
    if (small) { g.fillStyle = c.ink3; g.fillRect(x0, y0 + gh + 2.5, gw * Math.min(1, step / len(tr)), 1.5); }
    else if (gw > 150 && !bare) { g.fillStyle = c.ink3; g.font = '500 11px ' + c.mono; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.globalAlpha = .8; g.fillText(ww + ' × ' + wh, x0 + gw - 7, d.up ? y0 + 15 : y0 + gh - 7); g.globalAlpha = 1; } }

  /* the bench's own clock: it plays the trace in a loop while its box is on the page and in sight; with reduced
     motion (or held before it ever played) it shows one still, at 62 % of the trace */
  function player(root, paint) { let tr = null, step = 0, raf = 0, last = 0, hold = 0, vis = true, paused = false, played = false;
    const alive = () => !!tr && vis && !paused && root.isConnected && !calm();
    function tick(now) { raf = 0; if (!alive()) return; raf = requestAnimationFrame(tick); const dt = now - last; if (dt < 31) return; last = now;       /* about 30 frames a second */
      if (hold > 0) { hold -= dt; if (hold > 0) return; step = 0; } else { step += Math.min(120, dt) / 1000 * (tr.rate || 30) * SPEED; if (step >= len(tr)) { step = len(tr); hold = HOLD; } }
      played = true; paint(step); }
    const kick = () => { if (!raf && alive()) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const still = () => { if (!tr) return; if (calm() || (paused && !played)) step = Math.round(len(tr) * STILL); paint(step); };
    if (window.IntersectionObserver) new IntersectionObserver(es => { vis = es[es.length - 1].isIntersecting; kick(); }, { rootMargin: '80px' }).observe(root);
    return { load(t) { tr = t; step = 0; hold = 0; played = false; still(); kick(); }, pause(b) { paused = !!b; if (paused) still(); else kick(); }, kick, redraw() { if (tr) paint(step); } }; }

  const head = (label, note, more) => h('div.bn-h', [h('span.ng-label', label), note ? h('span.bn-note', note) : null, more || null]);

  /* ---- full: the match, the switches, the counts ---- */
  function full(box, o) {
    const stage = !!(o && o.stage);
    const traces = NG.has('traces') && RUN.traces && RUN.traces.length ? RUN.traces : null, BASE = (rec.policies || []).filter(p => p.kind === 'baseline').pop() || null;
    const line = h('p.bn-line'), cv = h('canvas.bn-cv'), sides = h('p.bn-sides'), stepEl = h('span.bn-step'), feed = h('ol.bn-feed'), scBox = h('div.bn-score'), top = h('div.bn-top', [line]);
    const match = h('div.bn-match', [h('div.bn-pane.bn-where', [head('Where', 'the kernel’s own state · no picture', stage ? stepEl : null), h('div.bn-ground', [cv]), sides]),
      h('div.bn-pane.bn-what', [head('What happens', 'in the game’s own words'), feed]), h('div.bn-pane.bn-when', [head('When', 'a mark per event · a row per kind', stage ? null : stepEl), scBox])]);
    const plist = h('ol.bn-plist'), pkey = h('ul.ng-key.bn-key');
    const parts = h('div.bn-parts', [head('Level switches', 'every part at each of its levels, the simplest first → full detail'), pkey, plist]);
    const root = h('div.bn.bn-full' + (stage ? '.bn-stage' : ''), [top,
      traces ? match : stage ? h('p.bn-lack', 'This run recorded no match of the kernel playing by itself, so there is none to replay here. Below: the levels the kernel can run, and how often each part mattered in a match.')
        : NG.gv.lack('The kernel runs, but this run holds no trace of a match. With one line per event (step, kind, who, text) written at each test snapshot, the match would play here.', null),
      traces ? h('p.bn-none', stage ? 'The kernel has not played a match by itself yet.' : 'The kernel has not played yet: its first test snapshot writes the first match.') : null,
      stage && traces ? null : parts]);
    const sc = traces ? NG.score(scBox) : null;
    let view = null, seq = null, pick = null, auto = -1, shown = -2, segK = '', tr = null, ev = [], ei = 0, lastStep = 0, lines = [], fed = -1, pickEl = null, wasUsage = null, laid = '';
    const seg = traces && !stage ? NG.gv.seg(traces.map((k, i) => [i, NG.clock(k.t, false)]), -1, k => { pick = +k === auto ? null : +k; sync(); }, 'The kernel at') : null;
    if (seg) top.append(h('span.bn-snap', [h('span.ng-label', 'kernel at'), seg]));

    /* the parts: a switch per level, and how often the part matters under the strongest baseline strategy */
    const byId = {}, P = rec.elements.map(e => { const use = h('span.bn-use', { hidden: '' }, [h('i.bn-ubar'), h('b')]), lvs = e.levels.map(l => h('span.bn-lv', { title: l.name }, l.name));
      const el = h('li.bn-part', { 'data-el': e.id }, [h('div.bn-p1', [h('span.bn-pname', [e.name, ' ', h('code', e.id)]), use]), h('div.bn-lvs', lvs)]);
      return byId[e.id] = { e, el, use, lvs, k: null, n: BASE && BASE.counts && BASE.counts[e.id] !== undefined ? +BASE.counts[e.id] : null }; });
    const MAXU = Math.max.apply(null, P.map(p => p.n || 0).concat(1e-9));
    function patchParts(v) { const usage = !!v.usage && !!BASE;
      P.forEach(p => { const st = v.elements && v.elements[p.e.id], k = (st ? (st.listed ? 1 : 0) + '|' + p.e.levels.map(l => st.levels[l.id]).join(',') : 'x') + '|' + usage; if (k === p.k) return; p.k = k; p.el.hidden = !st || !st.listed;
        p.e.levels.forEach((l, i) => { const s = st ? st.levels[l.id] : 'none'; p.lvs[i].dataset.s = s === 'none' || s === 'listed' ? 'pending' : s === 'failing' ? 'failed' : 'done'; });
        const on = usage && p.n !== null; p.use.hidden = !on; if (on) { p.use.firstChild.style.setProperty('--w', Math.max(3, Math.round(100 * Math.log1p(p.n) / Math.log1p(MAXU))) + '%'); p.use.lastChild.textContent = p.n >= 10 ? Math.round(p.n) : p.n.toFixed(1); } });
      if (usage === wasUsage) return; wasUsage = usage; (usage ? P.slice().sort((a, b) => (b.n || 0) - (a.n || 0)) : P).forEach(p => plist.append(p.el));
      pkey.innerHTML = '<li><i class="bn-lv" data-s="done"></i>switch tested: the kernel can run this level</li><li><i class="bn-lv" data-s="pending"></i>no switch yet</li><li><i class="bn-lv" data-s="failed"></i>its test fails</li>' + (traces ? '<li><i class="bn-hit"></i>the match just used this part</li>' : '')
        + (usage ? '<li title="the mean count per match under ' + esc(BASE.id) + '"><i class="bn-ubar" style="--w:62%"></i>how often each part decided something in a match · log scale, largest first</li>' : ''); }
    /* pointing at a part: its events in the score and the feed */
    const picked = id => { if (id === pickEl) return; pickEl = id; P.forEach(p => p.el.classList.toggle('is-picked', p.e.id === id)); if (tr) { sc.set([tr], id ? { pick: id } : {}); sc.head(lastStep); } fed = -1; feedTo(ei); };
    plist.addEventListener('pointerover', e => { const li = e.target.closest('.bn-part'); picked(li ? li.dataset.el : null); });
    plist.addEventListener('pointerleave', () => picked(null));
    const hit = {}, flash = id => { const p = byId[id]; if (!p) return; p.el.classList.add('is-hit'); clearTimeout(hit[id]); hit[id] = setTimeout(() => p.el.classList.remove('is-hit'), 420); };

    /* the feed: the last events up to the playhead, the newest at the bottom */
    function sizeFeed() { const n = Math.max(3, Math.min(stage ? 30 : 14, Math.floor(feed.clientHeight / 19))); if (n === lines.length) return; feed.innerHTML = ''; lines = []; for (let i = 0; i < n; i++) { const li = h('li', [h('i'), h('span')]); lines.push(li); feed.append(li); } fed = -1; }
    /* a match that has said less than the feed holds fills it from the top; the newest line is the bright one */
    function feedTo(i) { if (i === fed) return; fed = i; const n = lines.length, off = Math.max(0, i - n), last = Math.min(i, n) - 1; feed.classList.toggle('is-full', i > n);
      lines.forEach((li, k) => { const e = k <= last ? ev[off + k] : null; li.style.visibility = e ? '' : 'hidden'; li.className = (k === last ? 'is-new' : k === last - 1 ? 'is-prev' : '') + (e && pickEl && e.element === pickEl ? ' is-pick' : '');
        if (!e) return; li.firstChild.textContent = NG.num(e.step); li.lastChild.textContent = e.text; }); }
    function paint(step) { if (!tr) return; if (hasDots(tr)) paintDots(cv, tr, step, false, stage);
      if (step < lastStep) ei = 0; lastStep = step; const from = ei; while (ei < ev.length && ev[ei].step <= step) ei++;
      if (ei !== fed) { feedTo(ei); if (ei > from && ei - from < 8 && !calm()) for (let k = from; k < ei; k++) if (ev[k].element) flash(ev[k].element); }
      sc.head(step); stepEl.textContent = 'step ' + NG.num(Math.round(step)) + ' of ' + NG.num(len(tr)); }
    const Pl = player(root, paint);

    /* the room each way of seeing gets, from the box's width and the world's proportions */
    function layout() { const W = root.clientWidth; if (!W) return; const mode = W >= 860 ? 'wide' : W >= 470 ? 'mid' : 'narrow', ar = hasDots(tr) ? tr.dots.world[0] / tr.dots.world[1] : 0;
      const dw = !ar || mode === 'narrow' ? 0 : mode === 'wide' ? Math.round(Math.max(200, Math.min(W * (ar > 2 ? .36 : .3), 215 * ar))) : Math.round(Math.max(180, Math.min(W - 250, 230 * ar))), k = mode + '|' + ar + '|' + dw;
      if (k !== laid) { laid = k; root.classList.toggle('is-wide', mode === 'wide'); root.classList.toggle('is-mid', mode === 'mid'); root.classList.toggle('is-narrow', mode === 'narrow');
        if (ar) root.style.setProperty('--bn-ar', String(ar)); if (dw) root.style.setProperty('--bn-dw', dw + 'px'); else root.style.removeProperty('--bn-dw'); }
      if (traces) { sizeFeed(); Pl.redraw(); } more(); }
    /* more below than the box shows: the last lines fade */
    function more() { root.classList.toggle('is-more', root.scrollHeight - root.scrollTop - root.clientHeight > 6); }
    root.addEventListener('scroll', more, { passive: true });
    new ResizeObserver(layout).observe(root);

    function setTrace(t, k) { tr = t; ev = t.events || []; ei = 0; lastStep = 0; fed = -1; const kinds = new Set(ev.map(e => e.kind)).size, dots = hasDots(t);
      root.classList.toggle('no-dots', !dots);
      /* which recorded match this is: the kernel changes later, the match shown is the one it wrote then */
      line.textContent = (stage ? 'One match the kernel played by itself, as it recorded it on ' + NG.clock(k.t) + (k.says ? ' (' + k.says + ')' : '') + ': ' : 'the kernel as it stood at ' + NG.clock(k.t) + (k.says ? ' · ' + k.says : '') + ' · ')
        + NG.num(ev.length) + (ev.length === 1 ? ' event of ' : ' events of ') + kinds + (kinds === 1 ? ' kind in ' : ' kinds in ') + NG.num(len(t)) + ' steps' + (stage ? '.' : '');
      if (dots) sides.innerHTML = 'a mark per thing: ' + sidesOf(t).map((s, i) => '<span class="bn-side">' + markSvg(i) + 'side ' + (i + 1) + '</span>').join('') + (t.dots.frames.some(f => f.some(p => nobody(p[2]))) ? '<span class="bn-side"><i class="bn-d is-n"></i>nobody’s</span>' : '');
      sc.set([t], pickEl ? { pick: pickEl } : {}); Pl.load(t); layout(); }
    /* which snapshot: the latest the run has at this moment, until the reader picks an earlier one */
    function sync() { auto = -1; traces.forEach((k, i) => { if (k.t <= view.t) auto = i; }); if (pick !== null && pick > auto) pick = null; const i = pick === null ? auto : pick, sk = auto + '|' + i;
      if (seg && sk !== segK) { segK = sk; seg.querySelectorAll('button').forEach((b, k) => { b.disabled = k > auto; b.setAttribute('aria-pressed', String(k === i)); }); }
      if (i === shown) return; shown = i; root.classList.toggle('is-none', i < 0); if (i < 0) { tr = null; Pl.load(null); line.textContent = 'no match yet'; return; }
      const k = traces[i]; NG.trace(k.file).then(t => { if (shown === i) setTrace(t, k); }, () => { if (shown === i) line.textContent = 'the trace of this snapshot could not be read'; }); }

    box.append(root); layout();
    return { el: root, pause: Pl.pause, show(v) { view = v; if (traces) sync(); if (v.seq === undefined || v.seq !== seq) { seq = v.seq; patchParts(v); more(); } Pl.kick(); } };
  }

  /* ---- mini: only the dots (the score when the trace has none), no words ---- */
  function mini(box) { const cv = h('canvas.bn-cv'), scBox = h('div.bn-mini-sc', { hidden: '' }), root = h('div.bn.bn-mini', [cv, scBox]); box.append(root); let tr = null, shown = null, sc = null;
    const Pl = player(root, step => { if (!tr) return; if (hasDots(tr)) paintDots(cv, tr, step, true); else if (sc) sc.head(step); });
    new ResizeObserver(() => Pl.redraw()).observe(root);
    return { el: root, pause: Pl.pause, show(v) { if (!NG.has('traces') || !RUN.traces) return; let k = null; RUN.traces.forEach(x => { if (x.t <= v.t) k = x; });
      if (!k) { if (shown) { shown = null; tr = null; Pl.load(null); cv.width = cv.width; scBox.hidden = true; } return; } if (k.file === shown) { Pl.kick(); return; } shown = k.file;
      NG.trace(k.file).then(t => { if (shown !== k.file) return; tr = t; const d = hasDots(t); cv.hidden = !d; scBox.hidden = d; if (!d) { if (!sc) sc = NG.score(scBox, true); sc.set([t], {}); } Pl.load(t); }, () => {}); } }; }

  NG.bench = function (box, o) { return o && o.mini ? mini(box) : full(box, o); };
})();
