/* r1 on screen: what the cards describe. In R1 there is no kernel and no page: the game is what the rule cards say.
   Left, the arena sketch: a thing is drawn once one of its rules is on a card. Right, the codex: one card for each
   of the 14 things the game is made of, with the thing drawn alone, its figures (each with the rule it comes from),
   the ladders of its elements as pictures and the sentence a renderer is later told. A card that is kept is drawn
   solid in the sketch and opens its rules. A switch shows the same specimens as the white-box page (once R3 has
   passed) and the finished look (once R6 has passed) draw them. Built once; a new event only patches it. */
(function () {
  'use strict';
  const NG = window.NG, PO = window.PO, h = NG.h, gv = NG.gv;
  const GROUPS = [['unit', 'Units'], ['structure', 'Structures'], ['terrain', 'Terrain'], ['shot', 'Shots'], ['state', 'States and the arena']];
  const groupOf = a => a.kind === 'arena' ? 'state' : a.kind;
  const LOOKS = [['described', 'as described'], ['built', 'as built'], ['rendered', 'as rendered']], PAINT = { described: 'sketch', built: 'white', rendered: 'final' };
  const MADE = { built: ['r3', 'as the white-box page draws it', 'the white-box page is made in'], rendered: ['r6', 'as the finished game looks (a stand-in painted by this page)', 'the finished look is delivered in'] };
  const NEEDS = 'An index of what the cards describe, e.g. rules/assets.json, a line for each thing: id, kind, name, the rules that describe it, '
    + 'its figures (label, value, rule), its elements, one sentence of appearance.';
  /* where a specimen is taken: a rectangle of the map (3 : 2) around one instance; for a class p1's specimen (CAST in
     paint.js); for a shot or a state the scene that shows it, and the tick its still is taken at */
  const SPEC = {
    lancer: { cast: true, focus: [9.55, 11.5, 12.55, 13.5] }, mortar: { cast: true, focus: [8.85, 18.5, 11.55, 20.3] }, warden: { cast: true, focus: [11.25, 13.3, 13.95, 15.1] },
    core: { focus: [0.3, 13.9, 6.6, 18.1] }, node: { focus: [12.2, 2.25, 21.8, 8.65] }, pad: { focus: [5.95, 14.8, 9.55, 17.2] },
    wall: { focus: [26.3, 16.4, 33.5, 21.2] }, prism: { focus: [20.7, 9.75, 24.3, 12.15] }, high: { focus: [16.1, 15.8, 23.3, 20.6] },
    beam: { scene: 'E12', still: 14, focus: [4.4, 13.85, 16.1, 21.65] }, shell: { scene: 'E04', still: 34, focus: [1.3, 18.9, 16.6, 29.1] },
    fog: { scene: 'E13', still: 63, view: 0, focus: [1.2, 0, 20.7, 13] }, crowd: { scene: 'E08', still: 40, focus: [3.4, 3.9, 8.2, 7.1] },
    arena: {}
  };
  const ON_MAP = { lancer: 1, mortar: 1, warden: 1, core: 1, node: 1, pad: 1, wall: 1, prism: 1, high: 1 };
  const NARROW = window.matchMedia('(max-width: 999px)');
  const none = () => { const k = {}; PO.ASSETS.forEach(a => { k[a.id] = 0; }); return k; };
  const only = (id, n) => { const k = none(); k[id] = n; return k; };
  const ruleOf = id => (NG.data.r1 && NG.data.r1.rules[id]) || { text: '', doc: [] };
  /* a thing is known once one of its rules is on a card */
  const knownAt = v => { const k = {}; PO.ASSETS.forEach(a => { k[a.id] = a.rules.some(r => v.rules[r] >= 1) ? 1 : 0; }); return k; };

  /* what a specimen's canvas is given in one of the three looks. Described: dashed, and nothing a card has not said
     (a scene shows the map as far as the cards go; a beam turns at a prism only once the prism is on a card) */
  function optsOf(a, look, known) {
    const sp = SPEC[a.id], sk = look === 'described', o = { look: PAINT[look], hp: !sk };
    if (!sp.scene) { o.known = only(a.id, sk ? 1 : 2); return o; }
    o.known = sk ? known : null; o.levels = sk && a.id === 'beam' && !known.prism ? { E12: 0 } : null;
    if (sk && a.id === 'fog') o.look = 'white';                          // the sketch has no fog: the white-box draws it, dashed
    return o;
  }
  /* a scene holds still at its telling tick, and plays from the start under the pointer or while its card is kept */
  function rest(c) { const r = c.fig.reel; r.o.at = c.sp.still; r.start(); r.o.at = 0; r.paused = true; }
  function motion(st, c) { if (!c.sp.scene) return; const r = c.fig.reel, want = c.on && (c.hover || st.sel === c.a.id);
    if (want) { if (r.paused) { r.paused = false; r.start(); } } else if (!r.paused) rest(c); }

  /* paint.js sizes a dash by the scale, so a thing drawn large falls into a few long strokes: on a specimen's canvas
     a dash keeps about the length it has in the arena sketch */
  function fine(cv) { const g = cv.getContext('2d'), set = g.setLineDash.bind(g); g.setLineDash = a => set(a.map((x, i) => Math.min(x, i % 2 ? 4 : 5))); }
  /* over the sketch: the kept thing drawn solid, in the colour of "selected" */
  let INFO = null;
  function kept(r) { const cv = r.cv, g = cv.getContext('2d'); INFO = INFO || getComputedStyle(document.documentElement).getPropertyValue('--info').trim() || '#248FFF';
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = INFO; g.fillRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 3; i++) g.drawImage(cv, 0, 0); g.restore(); }

  function card(st, a) {
    const sp = SPEC[a.id], c = { a, sp, on: false, hover: false, key: '', figs: [], els: [] };
    const o = Object.assign({ ratio: 1.5, focus: sp.focus, pad: sp.focus ? 0 : 6, labels: !!sp.focus && !sp.scene },
      sp.scene ? { scene: sp.scene, view: sp.view, speed: 30, hold: 1200, at: sp.still, still: sp.still } : { none: true, cast: !!sp.cast }, optsOf(a, 'described', none()));
    c.fig = gv.fig(o, ''); c.fig.cap.remove(); fine(c.fig.cv); if (sp.scene) { c.fig.reel.o.at = 0; c.fig.reel.paused = true; }
    c.count = h('span.gv-r1-count');
    c.head = h('button.gv-r1-head', { type: 'button' }, [h('span.gv-r1-name', a.name), h('span.gv-r1-kind', a.kind), c.count]);
    const figs = h('div.gv-r1-figs.gv-r1-more');
    a.stats.forEach(([label, value, src]) => { const val = h('span.gv-r1-fv'), tag = src === 'data' ? h('span.gv-r1-data', 'data file') : h('span.gv-r1-rule', src);
      figs.append(h('span.gv-r1-fl', label), val, tag); c.figs.push({ value, src, val, tag }); });
    c.elsBox = h('div.gv-r1-els.gv-r1-more');
    a.els.forEach(id => { const E = NG.EL[id], ref = E.levels.findIndex(l => l.id === E.reference);
      const box = h('div.gv-r1-el', [h('div.gv-r1-el-h', [h('b', id), h('span', E.name)]),
        h('ol.gv-r1-ladder', E.levels.map((l, k) => h('li' + (k === ref ? '.is-ref' : ''), [h('span.gv-r1-rung', gv.glyph(id, k)), h('b', l.id), h('span', l.name), k === ref ? h('span.gv-ref', { title: 'the reference level' }, 'ref') : null])))]);
      c.elsBox.append(box); c.els.push({ id, box }); });
    const look = h('p.gv-r1-look.gv-r1-more', { title: 'What a renderer is later told about its look' }, [h('span.ng-label', 'Look'), a.look]);
    c.el = h('div.gv-r1-card', { 'data-id': a.id }, [c.fig.el, c.head, figs, c.elsBox, look]);
    c.el.onclick = e => { if (!c.on || e.target.closest('.gv-r1-rules')) return; st.sel = st.sel === a.id ? null : a.id; update(st, st.v); };
    if (sp.scene) { c.el.onmouseenter = () => { c.hover = true; motion(st, c); }; c.el.onmouseleave = () => { c.hover = false; motion(st, c); }; }
    return c;
  }

  let live = null;
  window.addEventListener('resize', () => { if (live && live.side.isConnected) place(live); });
  /* the kept thing's rules stand under the sketch; where the sketch is far above (one column), inside the card */
  function place(st) { const c = st.sel && st.cards[st.sel], host = c && NARROW.matches ? c.el : st.side; if (st.rules.parentNode !== host) host.append(st.rules);
    const lab = st.arena.cv.clientWidth >= 348; if (lab !== st.lab) { st.lab = lab; st.arena.reel.set({ labels: lab }); } }   // under 7 px a metre paint.js drops the names but keeps "32 m"

  function build(root, st) {
    st.cards = {}; st.groups = {}; st.key = ''; st.lab = true; st.look = st.look || 'described'; live = st;
    st.seg = gv.seg(LOOKS, st.look, k => { st.look = k; update(st, st.v); }, 'Look of the specimens'); st.seg.classList.add('gv-r1-seg');
    st.arena = gv.fig({ none: true, look: 'sketch', ratio: 1.5, known: none() }, '', 'gv-r1-arena');
    const over = h('canvas.gv-cv.gv-r1-over', { 'aria-hidden': 'true' }); over.style.aspectRatio = '1.5'; st.arena.el.insertBefore(over, st.arena.cap);
    st.over = PO.reel(over, { none: true, look: 'white', cast: true, known: none(), on: kept });
    st.hint = h('p.ng-note.gv-r1-hint', 'Select a card: where it stands here, and its rules.');
    st.rules = h('div.gv-r1-rules', { hidden: '' });
    st.side = h('div.gv-r1-stage', [st.arena.el, h('ul.ng-key', [h('li', [h('i.ng-sq.s-pending'), 'on a card, nothing built']), h('li', [h('i.ng-sq.s-active'), 'selected'])]), st.hint, st.rules]);
    st.codex = h('div.gv-r1-codex');
    GROUPS.forEach(([k, name]) => { const n = h('b'), list = PO.ASSETS.filter(a => groupOf(a) === k).sort((x, y) => (x.kind === 'arena') - (y.kind === 'arena'));
      st.groups[k] = { n, list }; st.codex.append(h('div.gv-r1-group', [h('span.ng-label', name), n]));
      list.forEach(a => { const c = card(st, a); st.cards[a.id] = c; st.codex.append(c.el); }); });
    root.append(h('div.ng-sub', [h('span.ng-label', 'On screen · what the cards describe'), h('span.ng-proposed', { title: NEEDS }, 'needs a new record'), st.seg]),
      h('div.gv-r1-split', [st.side, st.codex]));
  }

  function update(st, v) {
    st.v = v; const known = knownAt(v), can = { described: true, built: v.msState.r3 === 'done', rendered: v.msState.r6 === 'done' };
    if (!can[st.look]) st.look = 'described';
    if (st.sel && !known[st.sel]) st.sel = null;
    const data = v.msState.r2 === 'done' || !!v.unit, sel = st.sel;                   // the kernel's data file exists from R2
    const key = [v.counts.rules.written, v.counts.elements.listed, +data, +can.built, +can.rendered, st.look, sel].join('|');
    if (key === st.key) return; st.key = key;
    /* the switch */
    st.seg.pick(st.look);
    st.seg.querySelectorAll('button').forEach(b => { const k = b.dataset.k, m = MADE[k], ms = m && NG.msOf(m[0]); b.disabled = !can[k];
      b.title = !m ? 'as the rule cards say it' : can[k] ? m[1] + ' · ' + ms.name + ' ' + ms.title : 'not yet: ' + m[2] + ' ' + ms.name + ' · ' + ms.title; });
    /* the sketch */
    const ak = Object.assign({}, known); if (sel) ak[sel] = 2;
    st.arena.reel.set({ known: ak }); st.over.set({ known: sel && ON_MAP[sel] ? only(sel, 2) : none() }); st.arena.cv.classList.toggle('is-sel', sel === 'arena');
    st.arena.cap.textContent = NG.events('card', undefined, v.t).length + ' of ' + NG.rec.cards.length + ' cards · ' + PO.ASSETS.filter(a => known[a.id]).length + ' of ' + PO.ASSETS.length + ' things described';
    /* the codex */
    for (const k in st.groups) { const g = st.groups[k], n = g.list.filter(a => known[a.id]).length; g.n.textContent = n === g.list.length ? String(n) : n + ' / ' + g.list.length; }
    for (const id in st.cards) {
      const c = st.cards[id], a = c.a, on = !!known[id], n = a.rules.filter(r => v.rules[r] >= 1).length;
      c.on = on; c.el.classList.toggle('is-none', !on); c.el.classList.toggle('is-sel', sel === id); c.head.disabled = !on; c.head.setAttribute('aria-expanded', String(sel === id));
      c.count.textContent = on ? n + ' / ' + a.rules.length + ' rules' : 'no card yet';
      if (on) {
        c.figs.forEach(f => { const ok = f.src === 'data' ? data : v.rules[f.src] >= 1; f.val.textContent = ok ? f.value : '—'; f.val.classList.toggle('is-none', !ok);
          if (f.src === 'data') f.tag.classList.toggle('is-none', !ok); else { f.tag.className = 'gv-r1-rule ' + (ok ? 's-done' : 's-pending'); f.tag.title = ok ? ruleOf(f.src).text : 'not written yet'; } });
        let listed = 0; c.els.forEach(e => { const l = v.elements[e.id].listed; e.box.hidden = !l; if (l) listed++; }); c.elsBox.hidden = !listed;
        const o = optsOf(a, st.look, known), ok = JSON.stringify(o); if (ok !== c.key) { c.key = ok; c.fig.reel.set(o); if (c.sp.scene && c.fig.reel.paused) rest(c); }
      }
      motion(st, c);
    }
    /* the kept thing's rules */
    st.hint.hidden = !!sel; st.rules.hidden = !sel;
    if (sel) { const a = st.cards[sel].a, n = a.rules.filter(r => v.rules[r] >= 1).length; st.rules.innerHTML = '';
      st.rules.append(h('div.gv-r1-rules-h', [h('span.ng-label', a.name + ' · ' + n + ' of ' + a.rules.length + ' rules on a card'),
          h('button.gv-r1-x', { type: 'button', 'aria-label': 'Close', title: 'Close', onclick: () => { st.sel = null; update(st, st.v); } }, '×')]),
        h('ul', a.rules.map(id => { const on = v.rules[id] >= 1, d = ruleOf(id);
          return h('li', [h('span.gv-r1-rule.' + (on ? 's-done' : 's-pending'), id), h('span' + (on ? '' : '.is-none'), on ? d.text : 'not written yet'), h('span.gv-r1-sec', on ? d.doc.map(x => '§' + x).join(' ') : '')]); }))); }
    place(st);
  }

  NG.gameView('r1', { render(root, v, ctx) { const st = ctx.state; if (ctx.first) build(root, st); update(st, v); } });
})();
