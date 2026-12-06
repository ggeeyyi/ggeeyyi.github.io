/* The simple page (second round). Most of the window is the game being made: before there is a page, its rulebook
   and its engine; then the run's own page playing, and on a click all the levels of one part side by side on one
   clock. A panel at the right says in plain words where the run is, how detailed each part runs and what has been
   checked; the eight steps stand at the foot. No game here: names, levels and outcomes are the run's.
   The DOM is built once. A view (several a second while the replay plays) only patches what changed: a frame that
   is rebuilt starts again and would never be seen moving. */
(function () {
  'use strict';
  const NG = window.NG, rec = NG.rec, RUN = NG.run, MS = rec.milestones, h = NG.h, esc = NG.esc, $ = id => document.getElementById(id);
  const ASP = RUN.aspect || 1.5, EFFECT = NG.gv.effect(), WINS = EFFECT.replace(/^changes /, ''), LOOKS = ((rec.stats && rec.stats.looks) || []).length;
  /* the eight steps in plain words: [name, what the step is for] */
  const STEP = {
    s01: ['Choose', 'choosing which game to rebuild, and from what'],
    r0: ['Set up', 'setting up tools to build and test'],
    r1: ['Rules', 'reading the source and writing every rule of the game on cards'],
    r2: ['Engine', 'building a small rule engine that plays by the cards, with no picture yet'],
    r3: ['Playable', 'giving the engine a plain picture you can play: the white-box'],
    r4: ['Verify', 'independent testers play and check it until two rounds find nothing serious'],
    r5: ['Simplify', 'finding how simple each part can be made before it changes ' + WINS],
    r6: ['Deliver', 'packing the game and the list of what stays in the engine'] };
  const stepOf = id => STEP[id] || [NG.msOf(id).title, NG.msOf(id).title];
  /* patching: nothing is written that did not change */
  const put = (el, s) => { if (el._s !== s) { el._s = s; el.innerHTML = s; } };
  const txt = (el, s) => { if (el._s !== s) { el._s = s; el.textContent = s; } };
  const cls = (el, c) => { if (el.className !== c) el.className = c; };
  const vis = (el, on) => { if (el.hidden === !!on) el.hidden = !on; };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const phone = () => matchMedia('(max-width: 760px)').matches;
  const ui = { pick: null, part: null, hover: null };          // the view the reader chose (null: follow the run), the part whose levels are open
  let V = null, lastKey = '';
  /* a link to the detailed page that keeps the moment and the run (from inside the proposal page: ask it to go) */
  const open = extra => { const page = NG.player.href('detail.html', extra || ''); if (window.top !== window) window.top.postMessage({ ng_open: page }, '*'); else location.href = page; };
  $('title').textContent = rec.run.game;

  /* ------------------------------ how a part stands, in plain words ------------------------------ */
  /* {fill: segments filled, tone: none|ink|ok|soft|warn|bad, test: [levels under test], live, level: the level in use, words, wcls, why: the same in a sentence} */
  function rowState(v, E) {
    const el = v.elements[E.id], n = E.levels.length, ref = n - 1, k = el.lineIndex;
    if (k === null || k === undefined) return { fill: 0, tone: 'none', test: [], level: '', words: plural(n, 'level'), wcls: '', why: 'Its levels are listed. The engine that will run them is not built yet.' };
    const level = E.levels[k].name, plan = !!v.r5.plan, below = ref > 0 ? el.status[E.levels[ref - 1].id] : null, out = (o, w, c, why) => Object.assign({ fill: k + 1, tone: 'ink', test: [], level, words: w, wcls: c || '', why }, o);
    if (el.flag === 'refused') return out({ tone: 'bad' }, 'refused by the check', 's-failed', 'The step’s final check did not accept how this part was settled. It is being put right.');
    const test = !plan ? [] : E.levels.map((l, j) => j < ref && (el.levels[l.id] === 'measuring' || (el.measuring && (el.status[l.id] === 'norun' || el.status[l.id] === 'void'))) ? j : -1).filter(j => j >= 0);
    if (test.length) return out({ test, live: el.measuring }, 'testing ' + (test.length === 1 ? '“' + E.levels[test[0]].name + '”' : test.length + ' simpler levels'), 's-active', 'The run is playing test matches with this part at a simpler level, to see whether that ' + EFFECT + '.');
    if (k < ref) return el.cls === 'D' && k === 0 ? out({ fill: 1, tone: 'soft' }, 'left to the renderer', 's-done', 'The engine does not need this part to decide ' + WINS + '. It is left to the program that draws the finished look.')
      : out({ tone: 'ok' }, 'simpler · same result' + (el.raisedBy ? ' · raised back' : ''), 's-done', 'The run’s tests found that “' + level + '” does not change ' + WINS + ', so the engine runs this simpler level.' + (el.raisedBy ? ' A later check raised it back by one level.' : ''));
    if (!plan) return out({}, 'full detail', '', 'The engine runs it at full detail. The simpler levels are tested in the step “' + stepOf('r5')[0] + '”.');
    if (el.raisedBy) return out({}, 'full detail needed · raised back', 'is-ink', 'A simpler level passed its own test, but ' + (el.raisedBy === 'combined' ? 'with all the simpler levels together the result changed' : 'an independent tester found a way to play that it gets wrong') + '. It was raised back to full detail.');
    if (below === 'effect') return out({}, 'full detail needed', 'is-ink', 'The run’s tests found that a simpler level ' + EFFECT + ', so full detail is needed.');
    if (below === 'void') return out({}, 'full detail · test to redo', 's-failed', 'Its test was set aside after a fault was fixed in the engine. It will be run again.');
    if (below === 'uncovered' || el.basis === 'uncovered' || el.cls === 'U') return out({ tone: 'warn' }, 'kept detailed · never used', 's-warn', 'No test match made use of this part, so a simpler level could not be tested. It stays at full detail.');
    if (below === 'uncertain' || el.basis === 'conservative') return out({ tone: 'warn' }, 'kept detailed · not sure', 's-warn', 'The tests could not tell whether a simpler level ' + EFFECT + '. It stays at full detail, to be safe.');
    return out({}, 'full detail · not tested yet', '', 'Not tested yet. The engine runs it at full detail.');
  }
  /* a label and what it says, under a level */
  const kv = (k, val, t) => h('div.sp-kv' + (t ? '.sp-t' : ''), [h('dt', k), h('dd', val)]);
  /* what the records say of one level of a part: [state class, words]; nothing for the last level */
  function levelRecord(v, E, j) {
    if (j === E.levels.length - 1) return ['', ''];
    const s = v.elements[E.id].levels[E.levels[j].id];
    if (!v.r5.plan) return s === 'failing' ? ['s-failed', 'a test of this level fails'] : ['s-pending', 'not tested yet'];
    return { equivalent: ['s-done', 'same result'], effect: ['is-ink', EFFECT], uncertain: ['s-warn', 'not sure'], measuring: ['s-active', 'being tested'],
      void: ['s-failed', 'set aside · to redo'], uncovered: ['s-warn', 'never used in a match'] }[s] || ['s-pending', 'not tested yet'];
  }
  const recHtml = r => r[1] ? '<i class="ng-sq ' + r[0] + '"></i><span class="' + r[0] + '">' + esc(r[1]) + '</span>' : '';
  const tagsHtml = (E, j, use) => (j === use ? '<span class="sp-tag is-use">in use</span>' : '') + (j === E.levels.length - 1 ? '<span class="sp-tag">full detail</span>' : '');

  /* ------------------------------ the canvas ------------------------------ */
  const cbody = $('cbody'), capEl = $('cap'), tabs = $('tabs'), tabBtns = [...tabs.querySelectorAll('button')];
  let cur = { kind: null };
  const exists = v => ({ rules: v.counts.rules.written > 0, engine: v.counts.rules.kernel > 0, game: !!v.build });
  function kindOf(v) {
    const has = exists(v); if (!has.rules) return 'start';
    const drive = has.game && NG.has('page'), auto = drive ? 'game' : has.engine ? 'engine' : 'rules';
    if (ui.part && !v.elements[ui.part].listed) ui.part = null;
    if (ui.part) return (drive ? 'levels:' : 'cards:') + ui.part;
    const tab = ui.pick && has[ui.pick] ? ui.pick : auto;
    return tab === 'game' && !drive ? 'lack' : tab;
  }
  /* a component of the other builder, or a quiet word in its place while it is not there */
  function slot(box, name, opts, label) {
    if (typeof NG[name] === 'function') { const c = NG[name](box, opts); if (c && c.show) return c; }
    box.append(h('div.sp-wait', [h('span.ng-label', label), h('p', 'This view is not built yet.')])); return null;
  }
  const MAKE = {
    /* before any rule is written: the eight steps, large */
    start() {
      const lis = MS.map(m => h('li', [h('i.ng-dot'), h('b', stepOf(m.id)[0]), h('small', m.name), h('span', stepOf(m.id)[1])]));
      return { el: h('div.sp-view.sp-start', h('ol', lis)), cap: () => 'a run rebuilds a game in ' + MS.length + ' steps',
        show(v) { lis.forEach((li, i) => cls(li, 's-' + v.msState[MS[i].id])); } };
    },
    rules() {
      const box = h('div.sp-slot'); let book = null;
      return { el: h('div.sp-view.sp-rules', box), cap: v => 'the rulebook · every rule of the game, written from its source · ' + v.counts.rules.written + ' of ' + v.counts.rules.total,
        after() { book = slot(box, 'book', {}, 'the rulebook'); }, show(v) { if (book) book.show(v); } };
    },
    engine() {
      const a = h('div.sp-slot'), b = h('div.sp-slot'); let book = null, bench = null;
      return { el: h('div.sp-view.sp-engine', [a, b]), cap: v => 'the engine by itself · ' + (!v.build ? 'it plays by the written rules, with no picture yet' : !NG.has('page') ? 'the run’s page cannot be played here' : 'the rules it plays by, and a match as it records it') + ' · ' + v.counts.rules.kernel + ' of ' + v.counts.rules.total + ' rules',
        after() { book = slot(a, 'book', { compact: true }, 'the rulebook, in short'); bench = slot(b, 'bench', {}, 'the engine bench'); },
        show(v) { if (book) book.show(v); if (bench) bench.show(v); } };
    },
    /* the run's own page, playing at the levels the engine runs at now */
    game() {
      const box = h('div.sp-gbox', { title: 'Open this step in the detailed page', onclick: () => open('&m=' + V.ms.id) }), key = h('ul.ng-key.sp-gkey'); let fr = null, was = '', seed = RUN.match.seed;
      const KEY = [['ok', 's-done', 'runs simpler · same result'], ['haze', 's-done is-soft', 'left to the renderer'], ['info', 's-active', 'being tested'], ['warn', 's-warn', 'kept detailed, to be safe'], ['ink', 'is-ink', 'full detail needed · raised back'], ['bad', 's-failed', 'refused by the check']];
      return { el: h('div.sp-view.sp-game', [box, key]),
        cap: v => v.done || (v.build && v.build.levels === 'boundary') ? 'the game as delivered · played live by the run’s own page' : v.r5.plan ? 'the game · played live, each part at the level the engine runs it at now' : 'the game · played live by the run’s own page, every part at full detail',
        show(v) {
          const o = NG.screenOpts(v, { hover: ui.hover }), k = JSON.stringify([o.levels, o.marks]);
          if (!fr) { was = k; fr = NG.host.frame(box, { levels: o.levels, marks: o.marks, seed }); NG.host.group([fr], { hold: 2200, next: () => { seed = seed % (RUN.match.seeds || 1) + 1; fr.set({ seed }); } }); }
          else if (k !== was) { was = k; fr.set({ levels: o.levels, marks: o.marks }, true); }      // true: stay at the step it was at
          const on = new Set(Object.values(NG.screenOpts(v).marks || {}));
          const items = KEY.filter(x => on.has(x[0])).map(x => '<li><i class="ng-sq ' + x[1] + '"></i>' + x[2] + '</li>').join('');
          put(key, items ? '<li class="sp-gkey-h">the parts in the picture:</li>' + items : '');
        },
        hover() { this.show(V); },
        fit(W, H, ph) { const kh = key.offsetHeight ? key.offsetHeight + 10 : 0, w = Math.floor(ph ? W : Math.max(120, Math.min(W, (H - kh) * ASP))); box.style.width = w + 'px'; box.style.height = Math.floor(w / ASP) + 'px'; } };
    },
    lack() {
      const el = h('div.sp-view.sp-lack'); let was = null;
      return { el, cap: () => 'the game · not in this run', show(v) { const t = NG.screenOpts(v).text || ''; if (t !== was) { was = t; el.innerHTML = ''; el.append(NG.gv.lack(t, null)); } } };
    },
    /* all the levels of one part: one pane a level, the simplest first, the same match on one clock */
    levels(id, v) {
      const E = NG.EL[id], n = E.levels.length, wrap = h('div.sp-panes'), stepEl = h('b', '0'), seedEl = h('b', String(RUN.match.seed)), why = h('p.sp-why');
      const note = h('p.sp-note', ['one match (seed ', seedEl, '), played live by the run’s page at every level · step ', stepEl, h('span', ' · the run’s tests compare many matches')]);
      let base = NG.screenOpts(v).levels, baseKey = JSON.stringify(base), seed = RUN.match.seed, grp = null, sig = 0;
      const T = RUN.match.poster || Math.round((RUN.rate || 30) * 40);
      const panes = E.levels.map((l, j) => { const p = { j, box: h('div.sp-pbox'), tags: h('span.sp-ptags'), badge: h('span.sp-badge'), out: h('span.sp-out'), recd: h('span.sp-prec'), hs: [], rid: '', seen: 0, parted: null, end: null, frame: null };
        p.el = h('div.sp-pane' + (j === n - 1 ? '.is-last' : ''), [h('div.sp-phead', [h('b.sp-pname', l.name), p.tags]), p.box,
          h('dl.sp-pfoot', [kv('this match', [p.badge, p.out]), kv('the run’s tests', p.recd, true)])]); wrap.append(p.el); return p; });
      const R = panes[n - 1], at = j => Object.assign({}, base, { [id]: j });
      /* the live badge: each pane's rule state against the full-detail pane's at the same step */
      function judge() {
        panes.forEach(p => {
          if (p === R) { txt(p.badge, 'what the others are compared with'); cls(p.badge, 'sp-badge is-base'); txt(p.out, p.end ? 'ended: ' + p.end.text : ''); return; }
          const live = p.rid && p.rid === R.rid;
          if (live && p.parted === null) { const m = Math.min(p.hs.length, R.hs.length);
            for (let s = p.seen; s < m; s++) if (p.hs[s] !== undefined && R.hs[s] !== undefined && p.hs[s] !== R.hs[s]) { p.parted = s; break; }
            p.seen = m;
            if (p.parted === null && ((R.end && p.hs.length > R.hs.length) || (p.end && R.hs.length > p.hs.length))) p.parted = m; }        // one ended, the other went on
          const over = p.end && R.end;
          txt(p.badge, !live ? 'starting' : p.parted === null ? (over ? 'same to the end' : 'same so far') : p.parted === 0 ? 'differs from the start' : 'differs since step ' + NG.num(p.parted));
          cls(p.badge, 'sp-badge ' + (!live ? '' : p.parted === null ? 'is-same' : 'is-diff'));
          const other = live && over && p.end.key !== R.end.key;
          txt(p.out, !p.end ? '' : (!live || !R.end ? 'ended: ' : other ? 'ends differently: ' : 'ends the same: ') + p.end.text); cls(p.out, 'sp-out' + (other ? ' is-other' : ''));
        });
      }
      function got(p, m) {
        const f = p.frame;
        if (m.step === 0) { p.hs = []; p.seen = 0; p.parted = null; p.end = null; p.rid = f.o.seed + '|' + sig; }     // a new replay
        const hs = m.hashes && m.hashes.length ? m.hashes : [m.hash], s0 = m.step - hs.length + 1; for (let i = 0; i < hs.length; i++) p.hs[s0 + i] = hs[i];
        if (m.done) p.end = m.outcome || f.outcome || { key: '', text: 'over' };
        txt(stepEl, NG.num(Math.max(...panes.map(x => x.frame ? x.frame.step : 0))));
        if (p === R) { txt(seedEl, String(f.o.seed));
          if (m.step === 0 && grp) grp.o.speed = Math.max(f.rate * 2, 120, (f.of || 0) / 90); }          // brisk enough to reach the end: the longest match the page allows takes a minute and a half
        judge();
      }
      /* reduced motion: the clock shows one still step; ask for it here, so that the pages' answers are heard */
      const still = () => { if (NG.host.calm()) panes.forEach(p => p.frame.seek(T).then(m => { if (m && m.step !== undefined) got(p, m); })); };
      return { el: h('div.sp-view.sp-levels', [h('i.sp-air'), why, wrap, h('i.sp-air'), note]), cap: () => E.name + ' · all ' + n + ' levels, the simplest first → full detail',
        after() {
          panes.forEach(p => { p.frame = NG.host.frame(p.box, { levels: at(p.j), marks: { [id]: 'info' }, seed }); p.frame.onStep = (f, m) => got(p, m); });
          const fs = panes.map(p => p.frame);
          grp = NG.host.group(fs, { hold: 2600, still: T, next: () => { seed = seed % (RUN.match.seeds || 1) + 1; fs.forEach(f => f.set({ seed })); } });
          judge(); still();
        },
        show(v) {
          const o = NG.screenOpts(v), k = JSON.stringify(o.levels);
          if (k !== baseKey) { baseKey = k; base = o.levels; sig++; panes.forEach(p => p.frame.set({ levels: at(p.j) })); grp.restart(); still(); }     // the levels in use moved: the match starts again
          txt(why, rowState(v, E).why);
          panes.forEach(p => { put(p.tags, tagsHtml(E, p.j, o.levels[id])); const r = levelRecord(v, E, p.j); put(p.recd, recHtml(r)); cls(p.el, 'sp-pane' + (p.j === n - 1 ? ' is-last' : '') + (p.j === o.levels[id] ? ' is-use' : '')); });
        },
        /* a row, or a column for a wide game: whichever gives the larger pane */
        fit(W, H, ph) {
          const gap = 14, hh = H - note.offsetHeight - why.offsetHeight - 52; let mode = 'stack', w = W;      // 52: the gaps between the reason, the panes and the note
          if (!ph) { const rw = Math.min((W - gap * (n - 1)) / n, (hh - 104) * ASP), ch = Math.min((hh - gap * (n - 1)) / n, (W - 270) / ASP), cw = ch * ASP;
            const colFits = ch >= 112 || n * 112 + gap * (n - 1) <= hh;          // beside its picture a pane's words need about 112 px
            if (rw >= cw * .95 || !colFits) { mode = 'row'; w = rw; } else { mode = 'col'; w = cw; } }
          w = Math.max(80, Math.floor(w)); cls(wrap, 'sp-panes is-' + mode); wrap.style.setProperty('--bw', w + 'px'); wrap.style.setProperty('--bh', Math.floor(w / ASP) + 'px');
        } };
    },
    /* a part's levels before the game has a page that can play them: the names, the simplest first */
    cards(id) {
      const E = NG.EL[id], cards = E.levels.map((l, j) => { const c = { j, tags: h('span.sp-ptags'), recd: h('span.sp-prec') }; c.el = h('li.sp-card' + (j === E.levels.length - 1 ? '.is-last' : ''), [h('b.sp-pname', l.name), c.tags, h('dl.sp-pfoot', [kv('the run’s tests', c.recd, true)])]); return c; }), why = h('p.sp-why'), wait = h('p.sp-note');
      return { el: h('div.sp-view.sp-cards', [why, h('ol', cards.map(c => c.el)), wait]), cap: () => E.name + ' · all ' + E.levels.length + ' levels, the simplest first → full detail',
        show(v) { const k = v.elements[id].lineIndex;
          cards.forEach(c => { put(c.tags, tagsHtml(E, c.j, k)); put(c.recd, recHtml(levelRecord(v, E, c.j))); });
          txt(why, rowState(v, E).why);
          txt(wait, v.build ? 'this run’s page cannot be told what to play, so its levels cannot be played here' : 'the levels can be played once the game has its page'); } };
    } };

  const fit = () => { if (cur.fit) cur.fit(cbody.clientWidth, cbody.clientHeight, phone()); };
  function canvas(v) {
    const k = kindOf(v), part = k.indexOf(':') > 0;
    if (k !== cur.kind) { const [name, id] = k.split(':'); cbody.innerHTML = ''; cur = MAKE[name](id, v); cur.kind = k; cbody.append(cur.el); if (cur.after) cur.after(v); }
    cur.show(v); fit();
    txt(capEl, cur.cap(v));
    const has = exists(v), on = k === 'lack' || k.startsWith('levels') ? 'game' : k;
    vis(tabs, has.rules); tabBtns.forEach(b => { vis(b, has[b.dataset.k]); if (b.getAttribute('aria-pressed') !== String(b.dataset.k === on)) b.setAttribute('aria-pressed', String(b.dataset.k === on)); });
    vis($('close'), part); vis($('follow'), !part && !!ui.pick && has.rules);
  }
  function redraw() { if (!V) return; lastKey = ''; heavy(V); }
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ui.part = null; ui.pick = b.dataset.k; redraw(); });
  $('follow').onclick = () => { ui.pick = null; redraw(); };
  $('close').onclick = () => { ui.part = null; redraw(); };
  $('book').onclick = () => { ui.part = null; ui.pick = 'rules'; redraw(); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && ui.part) { ui.part = null; redraw(); } });
  new ResizeObserver(fit).observe(cbody);

  /* ------------------------------ the panel: Now ------------------------------ */
  const sayText = h('span'), sayAge = h('span.ng-since'); $('say').append(sayText, sayAge);
  let SAY = { since: 0 };
  const roleList = rs => { const by = {}; rs.forEach(r => { by[r] = (by[r] || 0) + 1; }); return Object.keys(by).map(r => by[r] > 1 ? by[r] + ' ' + r + 's' : (/^[aeiou]/.test(r) ? 'an ' : 'a ') + r).join(', '); };
  /* what the step at work is doing, from the records */
  function working(v) {
    const c = v.counts, r = c.rules, s = v.r5, lap = v.laps[v.laps.length - 1], waits = v.status && v.status.word === 'WAITING';
    if (lap.kind === 'refreeze' && v.freezes.length && v.freezes[v.freezes.length - 1].t < lap.t) return 'A fault was found in the engine: it is being repaired, then verified again.';
    switch (v.ms.id) {
      case 's01': return 'Choosing the game to rebuild.';
      case 'r0': return 'Setting up the tools to build and test.';
      case 'r1': return r.written ? 'Writing the rules of the game on cards: ' + r.written + ' of ' + r.total + ' so far' + (c.elements.listed ? ', ' + plural(c.elements.listed, 'part') + ' found' : '') + '.' : 'Reading the source of the game.';
      case 'r2': return r.kernel ? 'Building the engine: it plays by ' + r.kernel + ' of ' + r.total + ' rules.' : 'Starting to build the engine.';
      case 'r3': return v.build ? 'The engine has its plain picture: the game can be played.' : 'Giving the engine a plain picture you can play.';
      case 'r4': return c.rounds ? 'Checking the game: ' + plural(c.rounds, 'round') + ' done, ' + (c.clean > 1 ? 'the last ' + c.clean + ' found nothing serious' : c.clean ? 'the last one found nothing serious' : 'the last one still found something serious') + '.'
        : 'Preparing the checks' + (c.expectations ? ': ' + NG.num(c.expectations) + ' expected results are written down' : '') + '.';
      case 'r5': { const cells = c.cells.total ? ': ' + c.cells.decided + ' of ' + c.cells.total + ' comparisons decided' : '', comb = s.combined[s.combined.length - 1], adv = s.adv[s.adv.length - 1];
        if (!s.plan) return 'Planning which simpler levels to test.';
        if (s.stage === 'plan') return 'The test plan is written: ' + c.cells.total + ' comparisons of a simpler level with full detail.';
        if (s.stage === 'pilot') return 'A small trial of the tests, before the real ones.';
        if (s.stage === 'judge') return 'All the tests are in: deciding the level of each part.';
        if (s.stage === 'combined' && comb) return comb.verdict === 'equivalent' ? 'All the simpler levels together, in one game: the same result.' : 'All the simpler levels together: that ' + EFFECT + '. Finding the part to raise back.';
        if (s.stage === 'adversary' && adv) return adv.found && adv.found.length ? 'An attack found a way to play that the simplified game gets wrong: the part is raised back.' : 'An attack on the simplified game found nothing.';
        if (s.stage === 'visibility' || s.stage === 'appearance') return 'Recording how each part shows on screen.';
        return (waits ? 'Test matches are running' : 'Testing the simpler levels') + cells + '.'; }
      case 'r6': return 'Packing the game and the list of what stays in the engine.';
    }
    return 'Working on ' + v.ms.title + '.';
  }
  /* one sentence, the first rule that holds (the order of the first simple page): {text, cls, since, log: the run's own line} */
  function sentence(v) {
    const c = v.counts, n = v.now, lead = n.actor === 'lead' && n.by === 'lead' && !!v.status, g = v.gates[v.ms.id] || [], last = g[g.length - 1];
    if (v.done) { const ps = rec.elements.map(e => [v.elements[e.id], e.levels.length - 1]), rend = ps.filter(p => p[0].cls === 'D' && p[0].lineIndex === 0).length, simp = ps.filter(p => p[0].lineIndex < p[1]).length - rend, full = ps.length - simp - rend;
      return { text: 'Delivered. ' + cap([simp ? plural(simp, 'part') + (simp === 1 ? ' runs' : ' run') + ' simpler than full detail' : '', rend ? rend + (rend === 1 ? ' is' : ' are') + ' left to the renderer' : '', full ? full + (full === 1 ? ' stays' : ' stay') + ' at full detail' : ''].filter(Boolean).join(', ')) + '.', cls: 's-done', since: n.since, log: '' }; }
    if (v.blocked) return { text: 'Waiting for you: the run cannot go on by itself.', cls: 's-warn', since: n.since, log: '' };
    const live = rec.elements.filter(e => v.elements[e.id].measuring);
    if (live.length && n.actor === 'lead') { const E = live[0], m = NG.events('measure', -1, v.t).filter(x => x.element === E.id).pop();
      if (m) { const names = (m.levels || []).map(id => '“' + (E.levels.find(l => l.id === id) || { name: id }).name + '”');
        return { text: 'Testing ' + E.name + (names.length ? ' at ' + names.join(' and ') : '') + (live.length > 1 ? ', and ' + plural(live.length - 1, 'more part') : '') + ': pass ' + m.look + (LOOKS ? ' of ' + LOOKS : '') + ', ' + c.cells.decided + ' of ' + c.cells.total + ' comparisons decided.', cls: '', since: m.t, log: lead ? v.status.text : '' }; } }
    if (n.actor === 'roles' && v.running.length) { const rs = v.running, k = rs.length, rd = rs[0].round, who = ' (' + roleList(rs.map(s => s.role)) + ').';
      if (rs[0].role === 'adversary') return { text: 'Attack' + (rd ? ' ' + rd : '') + ': an independent tester looks for a way to play that the simplified game gets wrong.', cls: '', since: n.since, log: '' };
      const body = (k > 1 ? k + ' independent testers ' : 'an independent tester ') + (rs.every(s => s.role === 'verifier') ? (k > 1 ? 'write' : 'writes') + ' down what must happen in the game' : (k > 1 ? 'play and check' : 'plays and checks') + ' the game') + who;
      return { text: v.ms.id === 'r4' && rd ? 'Round ' + rd + ' of checks: ' + body : cap(body), cls: '', since: n.since, log: '' }; }
    if (n.by === 'gate' && last) { const k = last.fails.length; return { text: 'The check at the end of this step said no: ' + plural(k, 'thing') + (k === 1 ? ' is' : ' are') + ' missing. ' + (k === 1 ? 'It is' : 'They are') + ' being fixed.', cls: 's-failed', since: n.since, log: '' }; }
    return { text: working(v), cls: '', since: lead ? v.status.t : n.since, log: lead ? v.status.text : '' };
  }
  /* under the step: the rounds of the checks so far, or how far the tests of the simpler levels are */
  const SUB = [['plan', 'plan'], ['pilot', 'trial'], ['formal', 'tests'], ['judge', 'verdicts'], ['combined', 'all together'], ['adversary', 'attack'], ['visibility', 'on screen'], ['appearance', 'on screen']];
  function under(v) {
    const c = v.counts, at = SUB.findIndex(x => x[0] === v.r5.stage); let html = '';
    if (v.ms.id === 'r4' && !v.done && c.rounds) html = '<span class="sp-u-l">rounds</span>' + c.newByRound.map((n, i) => '<i class="ng-sq ' + (n ? 's-failed' : 's-done') + '" title="round ' + (i + 1) + ': ' + (n ? plural(n, 'serious issue') + ' found' : 'nothing serious found') + '"></i>').join('')
      + '<i class="ng-sq s-pending" title="the next round"></i><span class="sp-u-r">two clean rounds in a row pass · ' + c.clean + ' so far</span>';
    else if (v.ms.id === 'r5' && !v.done && at >= 0) { const names = [...new Set(SUB.map(x => x[1]))], k = names.indexOf(SUB[at][1]);
      html = names.map((nm, i) => '<span class="sp-sub ' + (i < k ? 'is-done' : i === k ? 'is-now' : '') + '">' + nm + (i === k && SUB[at][0] === 'formal' && LOOKS ? ' · pass ' + Math.min(LOOKS, v.r5.look + 1) + ' of ' + LOOKS : '') + '</span>').join(''); }
    put($('under'), html); vis($('under'), !!html);
  }
  function now(v) {
    SAY = sentence(v); cls($('say'), 'sp-say ' + SAY.cls); txt(sayText, SAY.text);
    vis($('log'), !!SAY.log); if (SAY.log) { txt($('log'), 'the run’s own note: “' + SAY.log + '”'); $('log').title = SAY.log; }
    vis($('notice'), !!v.blocked); if (v.blocked) txt($('notice-text'), cap(v.blocked.text) + '.');
    put($('step'), 'Step ' + v.ms.n + ' of ' + MS.length + ' · ' + esc(stepOf(v.ms.id)[0]) + (v.done ? ' · done' : '') + '<small>' + esc(v.ms.name) + '</small>');
    txt($('for'), cap(stepOf(v.ms.id)[1]) + '.'); under(v);
  }

  /* ------------------------------ the panel: Parts of the game ------------------------------ */
  const rowsEl = $('rows'), maxLevels = Math.max(1, ...rec.elements.map(e => e.levels.length));
  rowsEl.style.setProperty('--max', maxLevels);
  const none = h('p.sp-none', 'No part is known yet: they are found while the rules are written.'); rowsEl.append(none);
  const rows = rec.elements.map(E => { const segs = E.levels.map((l, j) => { const s = h('i'); s.style.setProperty('--j', j); return s; }), lv = h('span.sp-r-lv'), words = h('span.sp-r-w');
    const el = h('button.sp-row', { type: 'button', 'data-id': E.id, 'aria-pressed': 'false', onclick: () => { ui.part = ui.part === E.id ? null : E.id; redraw(); if (ui.part && phone()) cbody.parentNode.scrollIntoView({ block: 'start', behavior: NG.host.calm() ? 'auto' : 'smooth' }); } }, [h('span.sp-r-name', E.name), h('span.sp-meter', { 'aria-hidden': 'true' }, segs), h('span.sp-r-say', [lv, words])]);
    el.hidden = true; rowsEl.append(el); return { E, el, segs, lv, words }; });
  function parts(v) {
    txt($('parts-lead'), 'Each part can run at several levels of detail. The run tests the simpler ones and keeps a simpler level only if it does not change ' + WINS + '.');
    vis(none, !v.counts.elements.listed); vis($('parts-key'), !!v.counts.elements.listed);
    txt($('parts-key'), 'bars: how detailed it runs · fewer bars = simpler · click a part to see all its levels' + (v.build && NG.has('page') ? ' play' : ''));
    rows.forEach(r => { const el = v.elements[r.E.id]; vis(r.el, el.listed); if (!el.listed) return;
      const s = rowState(v, r.E), isOpen = ui.part === r.E.id;
      cls(r.el, 'sp-row t-' + s.tone + (isOpen ? ' is-open' : '')); if (r.el.getAttribute('aria-pressed') !== String(isOpen)) r.el.setAttribute('aria-pressed', String(isOpen));
      r.segs.forEach((seg, j) => cls(seg, (j < s.fill ? 'on' : '') + (s.test.includes(j) ? ' is-test' + (s.live ? ' is-live' : '') : '')));
      txt(r.lv, s.level); txt(r.words, s.words); cls(r.words, 'sp-r-w ' + s.wcls);
      const t = s.why + ' Click to see all its levels.'; if (r.el.title !== t) r.el.title = t; });
  }
  /* pointing at a part lights it in the game's picture */
  const point = id => { if (id === ui.hover) return; ui.hover = id; if (cur.hover && V) cur.hover(); };
  rowsEl.addEventListener('pointerover', e => { const r = e.target.closest('.sp-row'); point(r ? r.dataset.id : null); });
  rowsEl.addEventListener('pointerleave', () => point(null));

  /* ------------------------------ the panel: Rules, Checks ------------------------------ */
  const fig = (n, label, sw) => '<div class="sp-fig"><b>' + n + '</b><span>' + (sw ? '<i class="' + sw + '"></i>' : '') + label + '</span></div>';
  function rules(v) {
    const c = v.counts.rules, any = c.written > 0, seg = [c.verified, c.cited - c.verified, c.kernel - c.cited, c.written - c.kernel, c.total - c.written], bar = $('rbar');
    vis(bar, any); vis($('rnums'), any); vis($('book'), any); vis($('rflags'), true);
    if (!any) { txt($('rflags'), 'No rule is written yet.'); return; }
    [...bar.children].forEach((i, k) => { if (i.style.flexGrow !== String(seg[k])) i.style.flexGrow = seg[k]; });
    bar.setAttribute('aria-label', c.verified + ' verified, ' + c.cited + ' tested, ' + c.kernel + ' in the engine, ' + c.written + ' written, of ' + c.total + ' rules');
    put($('rnums'), fig(c.written, 'written', 'r-wri') + fig(c.kernel, 'in the engine', 'r-eng') + fig(c.cited, 'tested', 'r-tst') + fig(c.verified, 'verified', 'r-ver'));
    const flags = Object.values(v.ruleFlag), waived = flags.filter(f => f === 'waived').length, issue = flags.filter(f => f === 'issue').length;
    put($('rflags'), 'of ' + plural(c.total, 'rule') + (waived ? ' · <span class="s-warn" title="left untested, with a written reason">' + waived + ' waived</span>' : '') + (issue ? ' · <span class="s-failed">' + issue + ' named by an open issue</span>' : ''));
  }
  function checks(v) {
    const c = v.counts, seen = {}; v.rounds.forEach(r => r.issues.forEach(i => { seen[i.id] = i; }));
    const all = Object.values(seen), open = all.filter(i => !/^(fixed|verified|closed)$/.test(i.status)), bad = open.filter(i => /P[01]/.test(i.priority)).length;
    put($('checks'), (c.twins || !c.expectations ? fig(NG.num(c.twins), 'test matches played') : fig(NG.num(c.expectations), 'expected results written down'))
      + fig(all.length, 'issues found' + (all.length ? ' · <span class="' + (bad ? 's-failed' : open.length ? 's-warn' : 's-done') + '">' + (bad ? bad + ' serious still open' : open.length ? open.length + ' minor still open' : 'none open') + '</span>' : ''))
      + fig(c.gateRefused, 'times a step’s final check said no'));
  }

  /* ------------------------------ the foot: the eight steps, the bar ------------------------------ */
  const bar = $('bar'), total = MS.reduce((a, m) => a + m.weight, 0); let acc = 0; const ends = MS.map(m => (acc += m.weight) / total * 100); let disp = ends.slice(), notchKey = '';
  const steps = MS.map(m => { const s = h('span', [h('b', stepOf(m.id)[0]), h('small', m.id === 's01' ? '01' : m.name)]); $('steps').append(s); return s; });
  const ticks = ends.slice(0, -1).map(() => { const t = h('i.ng-bar-tick'); bar.append(t); return t; });
  /* a step's share of the bar is its weight, but never narrower than its name: the bar and the names keep one scale */
  function scale() {
    const W = bar.clientWidth, shown = $('steps').offsetParent !== null; let wd = MS.map(m => m.weight / total * W);
    if (W && shown) { const min = Math.min(92, W / MS.length);
      for (let pass = 0; pass < 3; pass++) { const small = wd.map(w => w <= min + .01), fixed = small.filter(Boolean).length * min, free = wd.reduce((a, w, i) => a + (small[i] ? 0 : w), 0); wd = wd.map((w, i) => small[i] ? min : w * (W - fixed) / (free || 1)); } }
    let a = 0; disp = wd.map(w => W ? (a += w) / W * 100 : 0); if (!W) disp = ends.slice();
    steps.forEach((s, i) => { s.style.flexBasis = (disp[i] - (i ? disp[i - 1] : 0)) + '%'; }); ticks.forEach((t, i) => t.style.setProperty('--at', disp[i] + '%')); notchKey = '';
  }
  const toDisp = p => { for (let i = 0; i < ends.length; i++) { const a = i ? ends[i - 1] : 0, b = ends[i]; if (p <= b || i === ends.length - 1) { const da = i ? disp[i - 1] : 0; return da + Math.min(1, b > a ? (p - a) / (b - a) : 1) * (disp[i] - da); } } return 100; };
  function foot(v) {
    txt($('stage'), 'Step ' + v.ms.n + ' of ' + MS.length + ' · ' + stepOf(v.ms.id)[0]); txt($('percent'), v.percent + '%');
    cls(bar, 'ng-bar ' + (v.done ? 's-done' : v.blocked ? 's-warn' : '')); bar.style.setProperty('--value', toDisp(v.percent) + '%'); bar.setAttribute('aria-valuenow', v.percent);
    const i = v.ms.n - 1, a = i ? disp[i - 1] : 0; bar.style.setProperty('--now-left', a + '%'); bar.style.setProperty('--now-width', (disp[i] - a) + '%');
    /* a red notch for every time a step's check said no, before the tick where the step ends */
    const key = NG.GATES.map(g => v.gates[g].filter(x => !x.ok).length).join();
    if (key !== notchKey) { notchKey = key; bar.querySelectorAll('.sp-notch').forEach(n => n.remove());
      NG.GATES.forEach(g => { const k0 = MS.findIndex(m => m.id === g); let k = 0; v.gates[g].forEach(x => { if (x.ok) return; const n = h('i.sp-notch', { title: 'the check at the end of “' + stepOf(g)[0] + '” said no · ' + NG.clock(x.t) }); n.style.left = 'calc(' + disp[k0] + '% - ' + (5 + k++ * 5) + 'px)'; bar.append(n); }); }); }
    ticks.forEach((t, k) => t.classList.toggle('is-passed', v.msState[MS[k].id] === 'done'));
    steps.forEach((s, k) => { const st = v.msState[MS[k].id]; cls(s, st === 'done' ? 'is-done' : st === 'pending' ? '' : 'is-now'); });
  }
  addEventListener('resize', () => { scale(); if (V) foot(V); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { scale(); if (V) foot(V); fit(); });

  /* ------------------------------ a view ------------------------------ */
  function heavy(v) {
    const st = v.state === 'delivered' ? 's-done' : v.state === 'needs_you' ? 's-warn' : 's-active';
    cls($('pill'), 'ng-pill ' + st); put($('pill'), v.state === 'running' ? '<i class="ng-spin" aria-hidden="true"></i>Running' : v.state === 'needs_you' ? 'Needs you' : 'Delivered');
    vis($('play'), v.msState.r3 === 'done'); $('play').title = 'In the product this opens the game itself; here, the step that built it';
    now(v); canvas(v); parts(v); rules(v); checks(v); foot(v);
  }
  function light(v) {
    txt($('time'), NG.dur(v.elapsed) + ' in'); txt(sayAge, v.done || v.t - SAY.since < 60 ? '' : ' · for ' + NG.dur(v.t - SAY.since));
    const d = NG.player.href('detail.html'); if ($('detail').getAttribute('href') !== d) { $('detail').href = d; $('notice-go').href = d; $('play').href = NG.player.href('detail.html', '&m=r3'); }
  }
  scale();
  NG.player.on(v => {
    V = v; const key = v.seq + '|' + ui.pick + '|' + ui.part;
    if (key !== lastKey) { lastKey = key; heavy(v); } else if (cur.show && (cur.kind === 'rules' || cur.kind === 'engine')) cur.show(v);       // the other builder's components are shown every view
    light(v);
  });
})();
