/* r4 on screen: what the sessions met. The issues of the verification rounds that have a playable scene, each as
   one clip: the fault as the session met it beside the same seed after the fix, in step. The list (who found it,
   how it stands) is read from the rounds of the view; the two runs are this prototype's kernel playing the scene.
   Built once and patched: the list is redrawn when a round changes it, the clip only when another issue is chosen
   or its fix arrives. */
(function () {
  'use strict';
  const NG = window.NG, PO = window.PO, h = NG.h, gv = NG.gv;
  const IDS = ['P1-1', 'P1-3', 'P2-1', 'P4-1'];                                   // the issues that have a scene in PO.SCENES
  const STILL = { 'P1-1': 17, 'P1-3': 52, 'P2-1': 66, 'P4-1': 17 };               // the tick a still frame shows (reduced motion)
  const PIN = { 'P1-1': [42.4, 15.9], 'P1-3': [8.6, 27], 'P2-1': [12, 27], 'P4-1': [19, 15.2] };   // where in the arena the issue shows
  const RATIO = 1.6, OUT = {};
  const out = id => OUT[id] || (OUT[id] = { fault: gv.outcome(id, null, true).text, fixed: gv.outcome(id, null, false).text });
  /* a scene's focus widened to the figure's shape, so that every clip has the same size */
  function fit(f) { let x0 = f[0], y0 = f[1], x1 = f[2], y1 = f[3]; const w = x1 - x0, hh = y1 - y0;
    if (w / hh < RATIO) { const d = (hh * RATIO - w) / 2; x0 -= d; x1 += d; if (x0 < 0) { x1 -= x0; x0 = 0; } if (x1 > PO.W) { x0 -= x1 - PO.W; x1 = PO.W; } }
    else { const d = (w / RATIO - hh) / 2; y0 -= d; y1 += d; if (y0 < 0) { y1 -= y0; y0 = 0; } if (y1 > PO.H) { y0 -= y1 - PO.H; y1 = PO.H; } }
    return [x0, y0, x1, y1]; }

  /* the four issues as the rounds of the view leave them: an issue is there once its round file is */
  function issues(v) { const m = {};
    v.rounds.forEach(r => r.issues.forEach(i => { if (IDS.indexOf(i.id) < 0) return;
      if (i.new) m[i.id] = { id: i.id, priority: i.priority, title: i.title || PO.SCENES[i.id].name, rule: i.rule, element: i.element, from: i.from, found: r.round, status: i.status, at: r.round, by: null };
      else if (m[i.id]) { m[i.id].status = i.status; m[i.id].at = r.round; m[i.id].by = i.from; } }));
    return IDS.map(id => m[id]).filter(Boolean); }
  const fixed = x => x.status === 'fixed' || x.status === 'verified';
  function stateOf(x) { return x.status === 'verified' ? ['.s-done', 'verified · round ' + x.at] : x.status === 'fixed' ? ['', 'fixed'] :
    x.status === 'reopened' ? ['.s-failed', 'reopened · round ' + x.at] : x.status === 'open' ? ['.s-failed', 'open'] : ['', x.status]; }
  const capFix = x => x.status === 'verified' ? 'after the fix · verified in round ' + x.at : 'after the fix · not re-tested yet';
  const capOpen = x => x.status === 'reopened' ? 'reopened in round ' + x.at + ' · no fix that holds yet' : 'not fixed yet';

  function build(root, st) {
    const d = st.dom = { reel: null };
    d.list = h('ol.gv-r4-list'); d.none = h('p.ng-note.gv-r4-none', 'No round yet.'); d.clip = h('div.gv-r4-clip'); d.side = h('div.gv-r4-side', [d.none, d.list]);
    d.grid = h('div.gv-r4-grid', [d.side, d.clip]);
    root.append(h('div.ng-sub.gv-r4-sub', [h('span.ng-label', 'On screen · what the sessions met'),
      h('span.ng-proposed', { title: 'a replay entry per issue: seed, levels, tick, in verify/rounds/N.json' }, 'needs a new record')]), d.grid);
    st.listKey = st.clipKey = null; st.cur = null; }
  /* before the first round there is no issue to show: a white-box match as a player session plays it, and who plays now */
  function reel(d, v, empty) {
    if (!empty) { if (d.reel) { d.reel.el.remove(); d.reel = null; } return; }
    if (!d.reel) { d.reel = gv.fig({ look: 'white', hud: true, view: 0, speed: 120, seed: 3, next: true, seeds: 12, ratio: 1.5 }, '', 'gv-r4-reel'); d.side.append(d.reel.el); }
    const at = v.running.filter(s => s.role === 'player').map(s => s.id);
    put(d.reel.cap, 'what a player session plays' + (at.length ? ' · ' + at.join(', ') + ' at work' : '')); }

  function item(x, v, picked, pick) { const s = stateOf(x), by = v.sessions.find(q => q.id === x.from);
    return h('li', h('button.ng-chip.gv-r4-item' + (picked ? '.is-picked' : ''), { type: 'button', 'data-id': x.id, 'aria-pressed': String(picked), onclick: () => pick(x.id) }, [
      h('span.gv-r4-top', [h('span.gv-r4-pr', x.priority), h('b', x.id), h('span.ng-pill.is-small.ng-end' + s[0], s[1])]),
      h('span.gv-r4-title', x.title), h('span.gv-r4-by', (by ? by.role + ' ' : '') + x.from + ' · round ' + x.found)])); }

  /* the clip of one issue: the fault, and beside it the same seed after the fix (a dashed place until there is one) */
  function clip(x, st) { const id = x.id, sc = PO.SCENES[id], p = PIN[id], o = out(id), cur = st.cur = { id, fixed: fixed(x) };
    const base = { scene: id, focus: fit(sc.focus), ratio: RATIO, look: 'white', ids: true, speed: 24, hold: 1700, still: STILL[id] };
    const cap = (t, res) => { const a = h('span', t), b = h('b.gv-r4-out', res); return { a, b, kids: [a, b] }; };
    cur.capA = cap('', o.fault); cur.capB = cap('', cur.fixed ? o.fixed : '');
    const A = Object.assign({}, base, { fault: true, pins: [{ x: p[0], y: p[1], state: 'bad' }] }), box = h('div.gv-r4-run');
    if (cur.fixed) { const pr = gv.pair(A, Object.assign({}, base, { pins: [{ x: p[0], y: p[1], state: 'ink2' }] }), cur.capA.kids, cur.capB.kids); cur.B = pr.B; box.append(pr.el); }
    else { const fa = gv.fig(A, cur.capA.kids); box.append(h('div.gv-pair', [fa.el, h('figure.gv-fig', [h('div.gv-r4-ph', { style: 'aspect-ratio:' + RATIO }, 'after the fix'), h('figcaption.gv-cap', cur.capB.kids)])])); }
    const rule = x.rule && NG.RULE[x.rule], el = x.element && NG.EL[x.element];
    cur.el = h('div', [box, h('p.gv-r4-names', [x.rule ? h('span', [h('span.ng-label', 'rule'), h('code', x.rule), rule ? rule.category : '']) : null,
      el ? h('span', [h('span.ng-label', 'element'), h('code', x.element), el.name]) : null])]);
    return cur.el; }
  const put = (node, text) => { if (node.textContent !== text) node.textContent = text; };

  NG.gameView('r4', { render(root, v, ctx) {
    const st = ctx.state;
    if (ctx.first || !st.dom || !root.contains(st.dom.grid)) { root.innerHTML = ''; build(root, st); }
    const d = st.dom, list = issues(v), ids = list.map(x => x.id);
    const sel = st.pick && ids.indexOf(st.pick) >= 0 ? st.pick : ids.length ? list.reduce((a, b) => b.found >= a.found ? b : a).id : null;   // the latest one found
    const empty = !list.length; d.grid.classList.toggle('gv-r4-empty', empty); d.none.hidden = !empty; d.list.hidden = empty; reel(d, v, empty);
    const lk = list.map(x => x.id + x.status + x.at).join('|') + '>' + sel;
    if (lk !== st.listKey) { st.listKey = lk; const act = document.activeElement, keep = act && d.list.contains(act) ? act.getAttribute('data-id') : null;
      d.list.innerHTML = ''; list.forEach(x => d.list.append(item(x, v, x.id === sel, id => { st.pick = id; ctx.redraw(); })));
      if (keep) { const b = d.list.querySelector('[data-id="' + keep + '"]'); if (b) b.focus({ preventScroll: true }); } }
    const x = list.find(q => q.id === sel) || null, ck = x ? x.id + (fixed(x) ? '+' : '-') : '';
    if (ck !== st.clipKey) { st.clipKey = ck; d.clip.innerHTML = ''; st.cur = null; if (x) d.clip.append(clip(x, st)); }
    if (x && st.cur) { const c = st.cur;
      put(c.capA.a, 'as session ' + x.from + ' met it · round ' + x.found); put(c.capB.a, c.fixed ? capFix(x) : capOpen(x));
      if (c.B) { const s = x.status === 'verified' ? 'ok' : 'ink2', pin = c.B.reel.o.pins[0]; if (pin.state !== s) c.B.reel.set({ pins: [{ x: pin.x, y: pin.y, state: s }] }); } }
  } });
})();
