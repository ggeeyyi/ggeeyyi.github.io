/* The device: the canvas of the simple page (third round). One flat device with five layers, made one after another
   as the run advances, that stay on screen from the first step to delivery:
     CARTRIDGE    the game chosen                         (from the first second)
     01 RULES     the rulebook (book.js)                  (from the first rule card)
     02 KERNEL    the kernel playing by itself (bench.js) (from the first rule the kernel plays by)
     03 SCREEN    the run's own page in a frame           (from the run's first build of its page)
     04 RENDERER  what is left to the renderer            (from the first part left to it)
   A layer not made yet is a dashed slot; a made one is lit in its colour and carries one live number; one is at the
   front and fills the stage. Before the first rule and at delivery the device is open: every layer side by side.
   The device is a function of the view and of what the reader chose (a slot, a part): nothing here remembers a
   moment, so scrubbing the replay plays it backwards. Layers stay mounted: bringing another one to the front only
   changes classes, and no frame is ever built twice.
   No game here: names, levels, numbers and the picture are the run's.
   NG.device(root, api) → {show(view, ui), tick(view), fit(), open, front}
     ui:  {pick: a layer the reader brought to the front | null, part: the part whose levels are open | null, hover}
     api: {W, states(view), levelVerdict(view, E, j), dial(state), sentence(view), eyebrow(view), purpose,
           onSlot(k), onPart(id | null), onFollow()}  (simple.js) */
(function () {
  'use strict';
  const NG = window.NG, rec = NG.rec, RUN = NG.run, h = NG.h, esc = NG.esc;
  let ASP = RUN.aspect || 1.5;                    // the picture's width ÷ height: the manifest's, else what the page says in `hello`
  const put = (el, s) => { if (el._s !== s) { el._s = s; el.innerHTML = s; } };
  const txt = (el, s) => { if (el._s !== s) { el._s = s; el.textContent = s; } };
  const cls = (el, c) => { if (el.className !== c) el.className = c; };
  const vis = (el, on) => { if (el.hidden === !!on) el.hidden = !on; };
  const sty = (el, k, val) => { if (el.style.getPropertyValue(k) !== val) el.style.setProperty(k, val); };
  const phone = () => matchMedia('(max-width: 760px)').matches;
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const share = (a, b) => (b ? Math.max(0, Math.min(100, a / b * 100)) : 0).toFixed(1) + '%';
  const an = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;

  /* the five layers: [key, number, name on the slot, the line over its title, title, colour, what it is in one line] */
  const DEF = [
    { k: 'cart', n: '', name: 'Cartridge', over: 'Cartridge', title: '', c: '--white', says: '' },
    { k: 'rules', n: '01', name: 'Rules', over: 'Layer 01', title: 'Game rules', c: '--ok', says: 'Every rule of the game on a card, written from its source.' },
    { k: 'kernel', n: '02', name: 'Kernel', over: 'Layer 02', title: 'Kernel', c: '--ok', says: 'The small program that plays the game by its rules, with no picture.' },
    { k: 'screen', n: '03', name: 'Screen', over: 'Layer 03', title: 'Screen', c: '--white', says: 'The white-box: a plain picture of the kernel’s state, playable.' },
    { k: 'render', n: '04', name: 'Renderer', over: 'Layer 04', title: 'Renderer', c: '--render', says: 'The program that draws the finished look.' }];
  /* which layer a step is making */
  const WORK = { s01: 'cart', r0: 'cart', r1: 'rules', r2: 'kernel', r3: 'screen', r5: 'kernel', r6: 'cart' };

  NG.device = function (root, api) {
    const W = api.W, ui = { pick: null, part: null, hover: null }, L = {};
    let V = null, front = null, open = false, sheetFor = null, tight = false;

    /* ------------------------------ the frame: slots, layers, the shelf, the band ------------------------------ */
    function make(d) {
      const l = Object.assign({ made: false, lack: false, wait: false }, d);
      l.num = h('span'); l.slot = h('button.dv-slot', { type: 'button', 'data-k': d.k }, [h('i'), d.n ? h('small', d.n) : null, h('b', d.name), l.num]);
      l.h3 = h('h3', d.title || rec.run.game); l.p = h('p', d.says); l.tag = h('span.dv-tagbox'); l.fill = h('i');
      l.full = h('div.dv-full'); l.mini = h('div.dv-mini');
      l.card = h('div.dv-card', [h('div.dv-lh', [h('small', d.over), l.h3, l.p, l.tag]), h('div.dv-size', l.fill), l.full, l.mini]);
      l.coText = h('span'); l.co = h('div.dv-co', { hidden: '' }, [h('b', d.title || d.name), l.coText]);
      l.inner = h('div.dv-in', [l.card]);
      l.el = h('div.dv-layer', { 'data-k': d.k }, [l.co, h('div.dv-plate', h('div.dv-cut', l.inner))]);
      l.slot.onclick = () => { if (l.slot.getAttribute('aria-disabled') !== 'true') api.onSlot(l.k); };
      l.el.addEventListener('click', e => { if (open && !e.target.closest('button, a') && (l.made || l.lack || l.wait)) api.onSlot(l.k); });
      return l;
    }
    const order = DEF.map(d => (L[d.k] = make(d)));
    const tone = (l, c) => { const val = 'var(' + c + ')'; sty(l.el, '--c', val); sty(l.slot, '--c', val); };
    const tag = (l, word, t) => { txt(l.tag, word); cls(l.tag, 'dv-tagbox t-' + t); };

    const roundsEl = h('span.dv-rounds', { hidden: '' }), frozenEl = h('span.dv-tagbox.t-ok.dv-frozen', { hidden: '' }, 'Kernel frozen'),
      following = h('span.dv-following', 'following the run'), followBtn = h('button.dv-follow', { type: 'button', hidden: '', onclick: () => api.onFollow() }, 'follow the run');
    const slots = h('nav.dv-slots', { 'aria-label': 'The layers of the game, in the order they are made', 'data-scrolls': '' }, order.map(l => l.slot).concat(h('span.dv-aside', [roundsEl, frozenEl, following, followBtn])));
    const lights = ['test', 'verify', 'build'].map(w => ({ w, el: h('span.dv-light', [h('i'), w]) }));
    const lightsEl = h('div.dv-lights', { hidden: '' }, [h('small', 'Tools')].concat(lights.map(x => x.el)));
    /* a part's levels as plain cards, over the layer at the front: for a run whose page cannot be played here */
    const shName = h('h3'), shWhy = h('p'), shList = h('ol.dv-lcards'), shNote = h('p.dv-note');
    const sheet = h('div.dv-sheet', { hidden: '' }, [h('header.cm-head', [shName, shWhy, h('button.dv-x', { type: 'button', onclick: () => api.onPart(null) }, '× close')]), shList, shNote]);
    const stage = h('div.dv-stage', order.map(l => l.el).concat([sheet, lightsEl]));
    const shelf = h('div.dv-shelf', [h('i.dv-floor'), stage]);
    const bandEye = h('p.sp-eyebrow'), bandSay = h('h2'), bandRight = h('div.dv-band-r');
    const band = h('div.dv-band', { hidden: '' }, [h('div', [bandEye, bandSay]), bandRight]);
    root.append(slots, shelf, band);

    const repairing = v => { const lap = v.laps[v.laps.length - 1]; return lap.kind === 'refreeze' && !!v.freezes.length && v.freezes[v.freezes.length - 1].t < lap.t; };
    const frozen = v => !!v.freeze && !repairing(v);
    const tagsHtml = (E, j, use) => (j === use ? '<span class="dv-tag is-use">in use</span>' : '') + (j === E.levels.length - 1 ? '<span class="dv-tag">full detail</span>' : '');
    /* the tests' word on one level, with what the records measured: [words, numbers] */
    const RATE = /rate$/i.test((rec.stats && rec.stats.metric) || ''), MARGIN = rec.stats && typeof rec.stats.delta === 'number' ? rec.stats.delta : null;
    const amount = x => RATE ? (Math.abs(x) * 100).toFixed(1) : String(+Math.abs(x).toFixed(3));
    function verdictHtml(vd) {
      const word = '<span class="cm-v t-' + (vd.tone || 'none') + '"><i></i>' + esc(vd.word) + '</span>';
      if (!vd.n) return [word, ''];
      let nums = NG.num(vd.n) + ' matches', glyph = '';
      if (vd.worst !== null && MARGIN) { const x = Math.max(4, Math.min(96, 50 + vd.worst / MARGIN * 25));
        glyph = '<i class="cm-band t-' + (vd.tone || 'none') + '" style="--x:' + x.toFixed(1) + '%" title="the largest change the tests measured, in a band of the margin on either side"></i>';
        nums += ' · moved ' + W.what + ' by ' + amount(vd.worst) + (RATE ? ' points' : '') + ', margin ' + amount(MARGIN); }
      return [word, glyph + '<span>' + esc(nums) + '</span>'];
    }

    /* ------------------------------ CARTRIDGE: the game chosen; at delivery, sealed, with the result ------------------------------ */
    (function (l) {
      const D = (NG.data && NG.data.s01) || {}, run = rec.run, klass = (D.classes || []).find(c => c.id === (D.chosen || run.source_class));
      const src = klass ? klass.name : (run.source || ''), kind = run.mode || RUN.genre || '';
      l.kind = [kind, src ? 'from ' + an(src) : ''].filter(Boolean).join(' · '); txt(l.p, l.kind);
      const fact = (k, val) => val ? h('div', [h('dt', k), h('dd', val)]) : null;
      const asked = (D.scope || []).map(g => h('div.dv-ask' + (g.out ? '.is-out' : ''), [h('b', g.k), h('span', (g.items || []).map(i => i[0]).join(' · '))]));
      l.asked = (D.scope || []).filter(g => !g.out).map(g => g.k);          // what the run was asked to rebuild, in the run's own headings
      l.result = h('div.dv-result', { hidden: '' }); l.chips = h('div.dv-chips');
      l.full.append(h('div.dv-cart', [h('div', [h('p.dv-sub', 'The game chosen'), h('dl.dv-facts', [fact('Game', run.game), fact('Kind', kind), fact('Rebuilt from', src ? an(src) : ''), fact('Why', D.reason), fact('Run started', NG.clock(0))])]),
        asked.length ? h('div', [h('p.dv-sub', 'What the run was asked to rebuild')].concat(asked)) : null]), l.result);
      l.mini.append(l.chips);
    })(L.cart);
    function showCart(l, v) {
      const passed = NG.GATES.filter(g => v.gates[g].some(a => a.ok)).length, bytes = v.deliver ? v.deliver.bytes : v.build ? v.build.bytes : 0;
      tone(l, v.done ? '--ok' : '--white');
      if (v.done) tag(l, 'Sealed', 'ok'); else if (v.ms.id === 's01') tag(l, 'Choosing', 'info'); else tag(l, 'Chosen', 'white');
      sty(l.fill, '--v', v.percent + '%'); txt(l.num, v.done ? 'sealed' : v.percent + '%');
      const chips = v.done ? ['one page', bytes ? NG.num(bytes) + ' bytes' : '', plural(passed, 'check') + ' passed'] : l.asked;
      const chipsHtml = chips.filter(Boolean).map(c => '<span>' + esc(c) + '</span>').join('');
      put(l.chips, (!v.done && chipsHtml ? '<small>asked to rebuild its</small>' : '') + chipsHtml);
      vis(l.result, v.done); if (v.done) put(l.result, '<p class="dv-sub">The result</p><p class="dv-lede">' + api.sentence(v).html + '</p><div class="dv-chips">' + chipsHtml + '</div>');
      txt(l.coText, v.done ? 'sealed: the game as one page' + (bytes ? ', ' + NG.num(bytes) + ' bytes' : '') : 'the game chosen: its label is written first');
    }

    /* ------------------------------ 01 RULES: the rulebook ------------------------------ */
    function showRules(l, v) {
      const c = v.counts.rules, waived = Object.values(v.ruleFlag).filter(f => f === 'waived').length;
      if (l.made && !l.book) l.book = NG.book(l.full, { plain: true });
      if (l.book) l.book.show(v);
      if (open && l.made && !l.bookMini) l.bookMini = NG.book(l.mini, { mini: true });
      if (open && l.bookMini) l.bookMini.show(v);
      if (v.msState.r1 !== 'done') tag(l, 'Being written', 'info'); else if (c.verified) tag(l, 'Verified', 'ok'); else tag(l, 'Written', 'white');
      sty(l.fill, '--v', share(c.written, c.total)); txt(l.num, l.made ? c.written + ' / ' + c.total : '');
      txt(l.coText, c.verified ? c.verified + ' of ' + c.total + ' verified' + (waived ? ', ' + waived + ' not tested, with a written reason' : '') : c.written + ' of ' + c.total + ' written, on ' + plural(rec.cards.length, 'card'));
    }

    /* ------------------------------ 02 KERNEL: the kernel playing by itself ------------------------------ */
    L.kernel.rows = h('div.dv-mrows'); L.kernel.mini.append(L.kernel.rows);
    const miniRow = (S, E) => { const s = S.by[E.id]; return '<button type="button" class="dv-mrow t-' + s.tone + '" data-id="' + esc(E.id) + '" title="' + esc(s.why) + '"><span>' + esc(E.name) + '</span>' + api.dial(s) + '</button>'; };
    function showKernel(l, v, S) {
      const c = v.counts.rules, t = S.tally;
      if (l.made && !l.bench) l.bench = NG.bench(l.full, { stage: true });
      if (l.bench) { l.bench.show(v); if (l.bench.pause) l.bench.pause(open || front !== 'kernel'); }
      if (v.msState.r2 !== 'done') tag(l, 'Being built', 'info'); else if (frozen(v)) tag(l, 'Frozen', 'ok'); else tag(l, 'Built', 'white');
      sty(l.fill, '--v', share(c.kernel, c.total));
      txt(l.num, !l.made ? '' : v.r5.plan ? t.simp + ' simpler' : c.kernel + ' / ' + c.total);
      txt(l.coText, v.r5.plan ? plural(t.simp, 'part') + (t.simp === 1 ? ' runs' : ' run') + ' simpler than full detail, ' + (t.n - t.simp - t.rend) + ' need it or keep it' : 'plays by ' + c.kernel + ' of ' + c.total + ' rules');
      if (open) { const RANK = { simp: 0, need: 1, keep: 2 };
        put(l.rows, rec.elements.filter(E => S.by[E.id] && S.by[E.id].group !== 'rend').sort((a, b) => (RANK[S.by[a.id].group] === undefined ? 3 : RANK[S.by[a.id].group]) - (RANK[S.by[b.id].group] === undefined ? 3 : RANK[S.by[b.id].group])).map(E => miniRow(S, E)).join('')); }
    }

    /* ------------------------------ 04 RENDERER: what is left to it ------------------------------ */
    (function (l) {
      const look = NG.has('look') ? (RUN.look && RUN.look.file) || (typeof RUN.look === 'string' ? RUN.look : '') : '';
      l.list = h('div.dv-mrows'); l.none = h('p.dv-note'); l.listH = h('p.dv-sub'); l.chips = h('div.dv-chips');
      l.full.append(h('div.dv-rend', [
        h('p.dv-lede', 'The renderer is the program that draws the finished look of the game from the kernel’s state.'),
        h('p.dv-lede', NG.has('look') ? 'This run was given a finished look for a recorded match.' : 'This run does not call it: what it delivers is the kernel and its plain picture.'),
        look ? h('video.dv-look', { src: RUN.base + look, controls: '', muted: '', loop: '', playsinline: '' }) : null,
        l.listH, l.list, l.none]));
      l.mini.append(l.chips);
    })(L.render);
    function showRender(l, v, S) {
      const parts = rec.elements.filter(E => S.by[E.id] && S.by[E.id].group === 'rend'), n = parts.length;
      txt(l.num, n ? plural(n, 'part') : l.wait ? 'none yet' : '');
      if (n) tag(l, plural(n, 'part'), 'render'); else tag(l, 'None yet', 'render');
      sty(l.fill, '--v', share(n, S.tally.n));
      txt(l.listH, n ? (n === 1 ? 'The part left to it' : 'The ' + n + ' parts left to it') : '');
      put(l.list, parts.map(E => { const s = S.by[E.id]; return '<button type="button" class="dv-mrow is-wide t-' + s.tone + '" data-id="' + esc(E.id) + '" title="' + esc(s.why) + '"><span>' + esc(E.name) + '</span>' + api.dial(s) + '<em>' + esc(s.level) + '</em></button>'; }).join(''));
      txt(l.none, n ? 'The kernel does not need ' + (n === 1 ? 'it' : 'them') + ' to decide ' + W.what + ': how ' + (n === 1 ? 'it looks' : 'they look') + ' is the renderer’s to draw.'
        : 'No part is left to it yet. The step “Simplify” finds the parts the kernel does not need to decide ' + W.what + '.');
      put(l.chips, n ? parts.map(E => '<button type="button" class="dv-chip" data-id="' + esc(E.id) + '">' + esc(E.name) + '</button>').join('') : '');
      txt(l.coText, n ? plural(n, 'part') + (n === 1 ? ' is' : ' are') + ' left to it: ' + (n === 1 ? 'it does' : 'they do') + ' not decide ' + W.what : '');
    }
    /* a part named on a layer opens its levels */
    root.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b && root.contains(b)) { e.stopPropagation(); api.onPart(b.dataset.id); } });

    /* ------------------------------ 03 SCREEN: the run's own page in a frame; a part's levels compared ------------------------------ */
    const Scr = (function (l) {
      const boxA = h('div.dv-pbox', { title: 'Click to pause or play' }), boxB = h('div.dv-pbox', { title: 'Click to pause or play' });
      const nameA = h('b'), tagsA = h('span.dv-tags'), nameB = h('b'), tagsB = h('span.dv-tags');
      const paneA = h('div.dv-pane.is-a', [h('div.dv-phead', [nameA, tagsA]), boxA]), paneB = h('div.dv-pane.is-b', [h('div.dv-phead', [nameB, tagsB]), boxB]);
      const rowsEl = h('div.cm-rows'), body = h('div.dv-scr-body', [paneA, paneB, rowsEl]);
      const cmName = h('h3'), cmWhy = h('p'), cmStep = h('span.cm-step');
      /* where the comparison starts: the step the game was showing, the start of the match, or a starting point the run names */
      const cmFrom = h('select.cm-from', { hidden: '', 'aria-label': 'Where the comparison starts', title: 'Where the comparison starts. Both pictures begin as the match stood at that step with every part at full detail; from there each runs this part at its own level.' });
      const head = h('header.cm-head', [cmName, cmWhy, h('span.cm-match', [cmFrom, cmStep]), h('button.dv-x', { type: 'button', onclick: () => api.onPart(null) }, '× close')]);
      const lnA = h('span.cm-ln'), tickA = h('u.cm-tick', { hidden: '' }), trA = h('i.cm-track', [tickA]), lnB = h('span.cm-ln'), trB = h('i.cm-track.is-ref'), say = h('p.cm-say');
      const lines = h('div.cm-lines', [lnA, trA, lnB, trB, say]);
      const capText = h('span'), capStep = h('span.dv-cap-step'), cap = h('p.dv-cap', [capText, capStep]), log = h('ol.dv-log', { hidden: '' });
      const el = h('div.dv-scr', { hidden: '' }, [head, body, lines, cap, log]);
      const lackP = h('p.dv-lede'); l.full.append(h('div.dv-lackbox', [lackP]));
      l.inner.append(el);

      const T = RUN.match.poster || Math.round((RUN.rate || 30) * 40);       // the step shown when motion is reduced
      const STARTS = NG.host.starts();                                        // the starting points the run names, in its own words
      let A = null, B = null, g1 = null, g2 = null, seed = RUN.match.seed, was = '', cmp = null, held = false, live = false, events = [], logN = 0, asked = false, linesH = 0;
      /* what is known of one of the two replays: the hash after each step it has shown (hs[step]), the step it started from, how far the two were compared, where they part */
      const blank = () => ({ hs: [], since: 0, seen: 0, parted: null, end: null, over: false, rid: '' });
      const levelsAt = j => Object.assign({}, cmp.base, { [cmp.id]: j });
      /* reduced motion: the one step both pictures are shown at. From the start of the match, the run's still; from the middle, 20 seconds of the match after the start */
      const stillAt = () => cmp.start > 0 ? cmp.start + Math.round((A.rate || RUN.rate || 30) * 20) : T;

      function feed() { if (log.hidden) return; const n = Math.max(0, Math.floor(log.clientHeight / 20)); logN = n;
        put(log, events.slice(-n).map(e => '<li><i>' + NG.num(e.step) + '</i><span>' + esc(e.text) + '</span></li>').join('')); }
      function took(m) { if (m.loaded || m.step === 0) events = []; if (m.events && m.events.length) { events = events.concat(m.events).slice(-60); } feed(); }
      function onA(f, m) { if (!RUN.aspect && f.aspect && f.aspect !== ASP) { ASP = f.aspect; api.refit(); }
        if (cmp) { got(cmp.P.a, f, m); return; }
        took(m); txt(capStep, 'match ' + f.o.seed + ' · step ' + NG.num(f.step));
        if (!asked && f.can.events) { asked = true; api.refit(); } }               // the page says what happens: the band under a wide game can take it
      function ensureA(o) { if (A) return;
        A = NG.host.frame(boxA, { levels: o.levels, marks: o.marks, seed }); A.onStep = onA; was = JSON.stringify([o.levels, o.marks]);
        g1 = NG.host.group([A], { hold: 2200, next: () => { seed = NG.host.nextSeed(seed); A.set({ seed }); } });
        if (NG.host.calm()) A.seek(T).then(m => { if (m && m.step !== undefined && !cmp) { took(m); txt(capStep, 'match ' + A.o.seed + ' · step ' + NG.num(m.step)); } }); }
      const two = () => !!cmp && cmp.ref > 0;                                  // two pictures on one clock (a part with one level only has nothing to compare)
      const setLive = on => { live = on; if (g1) g1.paused = !on || two() || held; if (g2) g2.paused = !on || !two() || held; };
      const toggle = () => { if (open) return; held = !held; setLive(live); el.classList.toggle('is-held', held); };
      boxA.onclick = toggle; boxB.onclick = toggle;

      /* ---- the levels of one part: the level picked, large, and full detail beside it, one match on one clock ---- */
      function got(p, f, m) {
        if (!cmp) return;
        /* the page could not start this match at the step asked for (it is over before it at full detail): the frame
           started it at step 0, so the comparison is from the start, and says why */
        if (f.fromRefused && cmp.start > 0) { cmp.note = 'With every part at full detail this match is over before step ' + NG.num(f.fromRefused.step) + ', so it is compared from the start. '; cmp.start = 0; cmp.pick = 'start'; restart(); return; }
        const hs = m.hashes && m.hashes.length ? m.hashes : m.hash !== undefined ? [m.hash] : [], s0 = m.step - hs.length + 1;
        /* a replay begins: with the page's answer to `load`, or with the first steps after its start */
        if (m.loaded || (!p.rid && s0 <= f.since + 1)) { Object.assign(p, blank()); p.since = p.seen = f.since; p.over = !!(m.loaded && m.done); p.rid = f.o.seed + '|' + cmp.sig + '|' + f.since; }
        for (let i = 0; i < hs.length; i++) p.hs[s0 + i] = hs[i];
        if (m.done) p.end = { step: m.step };
        if (p === cmp.P.b && m.loaded && g2) g2.o.speed = Math.max(f.rate * 2, ((f.of || 0) - f.since) / 90);      // brisk enough to reach the end of a long match; never an absolute pace
        judge();
      }
      /* the choice of where the comparison starts: shown only for a page that can start a replay in the middle */
      function choice() {
        const can = !!cmp && cmp.ref > 0 && !!A && !!A.can.from; vis(cmFrom, can); if (head.classList.contains('has-from') !== can) head.classList.toggle('has-from', can); if (!can) return;
        const key = cmp.pick + '|' + cmp.here + '|' + (A.of || 0); if (cmFrom._k === key) return; cmFrom._k = key;
        const opt = (val, text) => '<option value="' + val + '"' + (String(cmp.pick) === String(val) ? ' selected' : '') + '>' + esc(text) + '</option>';
        cmFrom.innerHTML = opt('here', cmp.pick === 'here' ? 'from here (step ' + NG.num(cmp.here) + ')' : 'from here') + opt('start', 'from the start')
          + STARTS.filter(s => !A.of || s.step < A.of).map(s => opt(s.step, 'from ' + s.name)).join('');
      }
      cmFrom.addEventListener('change', () => { if (!cmp) return; const k = cmFrom.value;
        if (k === 'here') cmp.here = A && !A.done ? A.step : 0;                 // "here" is the step the large picture shows when it is chosen
        cmp.pick = k === 'here' && !cmp.here ? 'start' : k; cmp.start = k === 'here' ? cmp.here : k === 'start' ? 0 : +k || 0; cmp.note = '';
        restart(); api.refit(); });
      cmFrom.addEventListener('click', e => e.stopPropagation());
      function judge() {
        if (!cmp) return; const a = cmp.P.a, b = cmp.P.b, E = cmp.E, vd = api.levelVerdict(V, E, cmp.big);
        const step = Math.max(A ? A.step : 0, B ? B.step : 0); txt(cmStep, 'match ' + seed + ' · step ' + NG.num(step)); choice();
        if (cmp.ref === 0) { txt(say, 'This part has one level only: there is nothing simpler to compare it with.'); return; }
        /* both replays are of this match and started from the same step: `s0`, the step they share their past up to */
        const same = !!a.rid && a.rid === b.rid, s0 = same ? a.since : cmp.start;
        if (same && a.parted === null) { const m = Math.min(a.hs.length, b.hs.length);
          for (let s = a.seen; s < m; s++) if (a.hs[s] !== undefined && b.hs[s] !== undefined && a.hs[s] !== b.hs[s]) { a.parted = s; break; }
          a.seen = Math.max(a.seen, m);
          if (a.parted === null && ((b.end && a.hs.length > b.hs.length) || (a.end && b.hs.length > a.hs.length))) a.parted = m; }       // one ended, the other went on
        /* the lines run to the longest a match may be; once both replays are over, to where the longer one ended */
        const len = a.end && b.end ? Math.max(a.end.step, b.end.step, 1) : Math.max(A.of || 0, B.of || 0, step, 1), at = x => share(x, len);
        sty(trA, '--h', at(A.step)); sty(trB, '--h', at(B.step)); sty(trA, '--b', at(s0)); sty(trB, '--b', at(s0));
        if (same && a.parted !== null) { sty(trA, '--p', at(a.parted)); tickA.dataset.s = 'step ' + NG.num(a.parted); vis(tickA, true); } else { sty(trA, '--p', '100%'); vis(tickA, false); }
        const tests = vd.n ? ' · the tests compared ' + NG.num(vd.n) + ' matches' : '', n = Math.max(0, a.seen - 1 - s0), said = say._s;
        txt(say, A.failed || B.failed ? 'This match cannot be played here.'
          : !same ? (cmp.start > 0 ? 'Getting both pictures to step ' + NG.num(cmp.start) + ' …' : 'Starting the match …')
          : cmp.start > 0 && (a.over || b.over) ? 'With every part at full detail this match is over at step ' + NG.num(s0) + ': there is nothing to compare from there.'
          : (cmp.note || '') + (a.parted !== null ? (s0 > 0 ? 'Both pictures start as the match stood at step ' + NG.num(s0) + ' with every part at full detail. ' : '') + 'In this one match it takes another course from step ' + NG.num(a.parted) + ', as any simpler level does the first time it is used' + tests + '.'
          : a.end && b.end ? 'No difference in all ' + NG.num(n) + ' steps ' + (s0 > 0 ? 'after step ' + NG.num(s0) + ' ' : '') + 'of this one match' + tests + '.'
          : 'No difference in the ' + (s0 > 0 ? NG.num(n) + ' steps after step ' + NG.num(s0) : 'first ' + NG.num(n) + ' steps') + ' of this one match' + tests + '.'));
        /* the sentence may now take another line: the pictures give it the room */
        if (say._s !== said) { const hh = lines.offsetHeight; if (hh !== linesH) { linesH = hh; api.refit(); } }
      }
      /* reduced motion: the clock shows one still step; ask for it here, so that the pages' answers are heard */
      function still() { if (!NG.host.calm() || !cmp) return; const sig = cmp.sig, n = Math.max(1, stillAt() - cmp.start);
        [[A, cmp.P.a], [B, cmp.P.b]].forEach(([f, p]) => { if (!f) return; f.rewind(); f.go(n).then(m => { if (m && m.step !== undefined && cmp && cmp.sig === sig) got(p, f, m); }); }); }
      /* both replays start again: the same match, from the same step (`from`: as the match stood there at full detail), each at its own level of the part */
      function restart() { cmp.sig++; cmp.P.a = blank(); cmp.P.b = blank(); const marks = { [cmp.id]: 'ink' }, from = cmp.start > 0 ? cmp.start : null;
        A.set({ levels: levelsAt(cmp.big), marks, seed, from });
        if (cmp.ref > 0) { if (!B) { B = NG.host.frame(boxB, { levels: levelsAt(cmp.ref), marks, seed, from }); B.onStep = (f, m) => { if (cmp) got(cmp.P.b, f, m); };
            g2 = NG.host.group([B, A], { hold: 2600, still: stillAt(), next: () => { seed = NG.host.nextSeed(seed); if (cmp) cmp.note = ''; A.set({ seed }); B.set({ seed }); } }); }
          else { B.set({ levels: levelsAt(cmp.ref), marks, seed, from }); g2.o.speed = null; g2.set({ still: stillAt() }); } }
        setLive(live); still(); judge(); }
      function defaultBig(v, use) { const E = cmp.E; if (use < cmp.ref) return use;
        for (let j = 0; j < cmp.ref; j++) if (api.levelVerdict(v, E, j).tested) return j; return 0; }
      function openCmp(id, v, o) {
        const E = NG.EL[id], ref = E.levels.length - 1; ensureA(o);
        /* the comparison starts from the step the game is showing now, if the page can start a replay there (else, and at a match's first or last step, from the start) */
        const here = ref > 0 && A.can.from && !A.done ? A.step : 0;
        cmp = { id, E, ref, base: o.levels, baseKey: JSON.stringify(o.levels), big: 0, chosen: false, sig: 0, P: { a: blank(), b: blank() }, mode: 'side', here, start: here, pick: here > 0 ? 'here' : 'start' };
        cmp.big = ref > 0 ? defaultBig(v, o.levels[id]) : 0;
        put(rowsEl, '<p class="cm-rows-h" title="what the run’s own tests found for each level, played against full detail over many matches">The run’s tests, level by level</p>' + E.levels.map((lv, j) =>
          '<' + (j < ref ? 'button type="button"' : 'div') + ' class="cm-row' + (j === ref ? ' is-ref' : '') + '" data-j="' + j + '"><span class="cm-r1"><b>' + esc(lv.name) + '</b><span class="dv-tags"></span></span><span class="cm-r2"></span><span class="cm-r3"></span></' + (j < ref ? 'button' : 'div') + '>').join(''));
        rowsEl._s = null; restart();
      }
      rowsEl.addEventListener('click', e => { const r = e.target.closest('button.cm-row'); if (!r || !cmp) return; e.stopPropagation(); const j = +r.dataset.j; if (j === cmp.big) return; cmp.big = j; cmp.chosen = true; restart(); patch(V, NG.screenOpts(V)); api.refit(); });
      function closeCmp() { if (!cmp) return; cmp = null; if (g2) g2.paused = true; was = ''; if (g1) g1.restart(); }
      function patch(v, o) {
        const E = cmp.E, use = o.levels[cmp.id], s = api.states(v).by[cmp.id];
        txt(cmName, E.name); txt(cmWhy, s ? s.why : '');
        [...rowsEl.querySelectorAll('.cm-row')].forEach(r => { const j = +r.dataset.j, vd = api.levelVerdict(v, E, j), html = verdictHtml(vd);
          put(r.querySelector('.dv-tags'), tagsHtml(E, j, use)); put(r.querySelector('.cm-r2'), html[0]); put(r.querySelector('.cm-r3'), html[1]);
          const on = j === cmp.big; if (r.classList.contains('is-big') !== on) r.classList.toggle('is-big', on);
          if (j < cmp.ref) { r.setAttribute('aria-pressed', String(on)); r.title = on ? 'This level is the large picture' : 'Show this level in the large picture'; } });
        txt(nameA, E.levels[cmp.big].name); put(tagsA, tagsHtml(E, cmp.big, use)); txt(nameB, E.levels[cmp.ref].name); put(tagsB, tagsHtml(E, cmp.ref, use));
        put(lnA, '<b>' + esc(E.levels[cmp.big].name) + '</b>' + (cmp.big === use ? ' · in use' : '')); put(lnB, esc(E.levels[cmp.ref].name) + ' · full detail');
        vis(paneB, cmp.ref > 0); lines.classList.toggle('is-one', cmp.ref === 0);
        judge();
      }

      return {
        el, get comparing() { return !!cmp; },
        show(v, st) {
          const made = l.made; vis(el, made); vis(l.card, !made);
          txt(lackP, l.lack ? 'This run recorded no match to replay, so its picture cannot be played here. What it found is in the list of parts and in the rulebook.' : '');
          if (!made) { if (cmp) closeCmp(); setLive(false); return; }
          const o = NG.screenOpts(v, { hover: st.hover }); if (o.kind !== 'page') { setLive(false); return; }
          if (st.part && NG.EL[st.part] && (!cmp || cmp.id !== st.part)) openCmp(st.part, v, o); else if (!st.part && cmp) closeCmp();
          ensureA(o);
          if (cmp) { const k = JSON.stringify(o.levels);
            if (k !== cmp.baseKey) { cmp.baseKey = k; cmp.base = o.levels; if (!cmp.chosen && cmp.ref > 0) cmp.big = defaultBig(v, o.levels[cmp.id]); restart(); }      // the levels in use moved: the match starts again
            patch(v, o); }
          else { const k = JSON.stringify([o.levels, o.marks]);
            if (k !== was) { const first = was === ''; was = k; A.set({ levels: o.levels, marks: o.marks, seed, from: null }, !first);
              if (!first) A.seek(A.step).then(() => { if (!cmp && A) txt(capStep, 'match ' + A.o.seed + ' · step ' + NG.num(A.step)); }); }       // said again once the page is back at its step
            const fin = v.done, tinted = !!v.r5.plan;
            txt(capText, fin ? 'The game as delivered, playing live.' : tinted ? 'The game, playing live: each part at the level the kernel runs it at now, tinted in the colours of the list.' : 'The game, playing live: every part at full detail.'); }
          cls(el, 'dv-scr' + (cmp ? ' is-cmp is-' + cmp.mode : '') + (held ? ' is-held' : ''));
          setLive(st.front || st.open);
        },
        /* the room each picture gets, from the layer's size and the game's own proportions */
        fit(isOpen, ph) {
          if (!l.made || el.hidden) return; const Wl = el.clientWidth, Hl = el.clientHeight; if (!Wl) return;
          const set = (aw, ah, sw, sh) => { sty(el, '--aw', Math.floor(aw) + 'px'); sty(el, '--ah', Math.floor(ah) + 'px'); sty(el, '--sw', Math.floor(sw || aw) + 'px'); sty(el, '--sh', Math.floor(sh || ah) + 'px'); };
          if (!cmp) { const Wb = Wl - 16, capH = isOpen ? 8 : cap.offsetHeight || 30, Hb = Hl - 8 - capH, aw = ph ? Wb : Math.max(120, Math.min(Wb, Hb * ASP)), ah = aw / ASP;
            set(aw, ah); const room = Hl - 8 - ah - capH, showLog = !isOpen && !ph && room >= 84 && !!A && !!A.can.events; vis(log, showLog); if (showLog && Math.floor(log.clientHeight / 20) !== logN) feed(); return; }
          const pad = ph ? 12 : 16, Wc = Wl - 2 * pad, PH = 26, gap = 12;
          if (ph || Wc < 600) { cmp.mode = 'col'; set(Wc, Wc / ASP); }             // too narrow for two pictures side by side: one column (it scrolls inside the layer)
          else { const Hc = Hl - 24 - head.offsetHeight - lines.offsetHeight - 2 * gap;
            /* beside each other (the rows over the small picture), or one above the other (the rows beside): whichever shows more */
            const bw = Math.max(160, Math.min(Wc - 250 - gap, (Hc - PH) * ASP)), bh = bw / ASP, rw = Wc - bw - gap;
            rowsEl.style.width = Math.floor(rw) + 'px'; const need = [...rowsEl.children].reduce((s, c) => s + c.offsetHeight, 10); rowsEl.style.width = '';       // the height the rows' words need at that width
            const sh = Math.min(rw / ASP, bh - need - gap), sw = sh * ASP, bw2 = Math.max(160, Math.min(Wc - 280 - gap, ((Hc - gap) / 2 - PH) * ASP)), bh2 = bw2 / ASP;
            if (cmp.ref === 0 || (sh >= 80 && bw * bh + 2 * sw * sh >= 3 * bw2 * bh2)) { cmp.mode = 'side'; set(bw, bh, sw, sh); } else { cmp.mode = 'stack'; set(bw2, bh2); } }
          cls(el, 'dv-scr is-cmp is-' + cmp.mode + (held ? ' is-held' : ''));
        } };
    })(L.screen);

    /* ------------------------------ a part's levels as cards (no page to play them) ------------------------------ */
    function showSheet(v, id) {
      const E = id && NG.EL[id]; vis(sheet, !!E); if (!E) { sheetFor = null; return; } sheetFor = id;
      const s = api.states(v).by[id], use = v.elements[id].lineIndex;
      txt(shName, E.name); txt(shWhy, s ? s.why : '');
      put(shList, E.levels.map((lv, j) => { const html = verdictHtml(api.levelVerdict(v, E, j));
        return '<li class="dv-lcard' + (j === use ? ' is-use' : '') + '"><b>' + esc(lv.name) + '</b><span class="dv-tags">' + tagsHtml(E, j, use) + '</span><span class="cm-r2">' + html[0] + '</span><span class="cm-r3">' + html[1] + '</span></li>'; }).join(''));
      txt(shNote, v.build ? 'This run recorded no match to replay, so its levels cannot be played here: these are the run’s own test results.' : 'The levels can be played once the game has its picture.');
    }

    /* ------------------------------ a view ------------------------------ */
    function frontOf(v) {          // the layer the run itself puts at the front; null: the device is open
      const c = v.counts.rules; if (!c.written || v.done) return null;
      return L.screen.made ? 'screen' : c.kernel ? 'kernel' : 'rules';
    }
    function fit() {
      if (!V) return; const ph = phone();
      tight = !ph && root.clientWidth < 760; root.classList.toggle('is-tight', tight);          // a narrow device: the slots carry less
      if (open && !ph) { const Ws = shelf.clientWidth, Hs = shelf.clientHeight, ch = Math.max(210, Math.min(350, Hs - 170));
        let sw = Math.max(204, Math.min(540, Ws - 4 * 204 - 4 * 16 - 60)), sh = Math.min(ch, (sw - 16) / ASP + 16); sw = Math.round((sh - 16) * ASP + 16);
        sty(root, '--ch', Math.round(ch) + 'px'); sty(root, '--scw', sw + 'px'); sty(root, '--sch', Math.round(sh) + 'px'); }
      Scr.fit(open, ph);
    }
    api.refit = fit;
    function show(v, u) {
      V = v; if (u) Object.assign(ui, u);
      const c = v.counts, S = api.states(v), page = !!v.build && NG.has('page');
      L.cart.made = true; L.rules.made = c.rules.written > 0; L.kernel.made = c.rules.kernel > 0;
      L.screen.made = page; L.screen.lack = !!v.build && !page;
      L.render.made = S.tally.rend > 0 || NG.has('look'); L.render.wait = !!v.r5.plan && !L.render.made;
      const can = k => !!L[k] && (L[k].made || L[k].lack || L[k].wait), pick = ui.pick && can(ui.pick) ? ui.pick : null;
      const part = ui.part && v.elements[ui.part] && v.elements[ui.part].listed ? ui.part : null, auto = frontOf(v);
      front = part && page ? 'screen' : pick || (part ? auto || (L.kernel.made ? 'kernel' : L.rules.made ? 'rules' : 'cart') : auto);
      open = front === null;
      const before = !c.rules.written, work = v.done ? null : WORK[v.ms.id];
      cls(root, 'dv' + (open ? ' is-open' : '') + (frozen(v) ? ' is-frozen' : '') + (v.done ? ' is-sealed' : '') + (v.ms.id === 's01' && !v.done ? ' is-sketch' : '') + (tight ? ' is-tight' : ''));
      tone(L.screen, '--white'); tone(L.rules, '--ok'); tone(L.kernel, '--ok'); tone(L.render, '--render');
      showCart(L.cart, v); showRules(L.rules, v); showKernel(L.kernel, v, S); showRender(L.render, v, S);
      txt(L.screen.num, L.screen.made ? (part && page ? plural(NG.EL[part].levels.length, 'level') : 'live') : L.screen.lack ? 'no replay' : '');
      tag(L.screen, L.screen.lack ? 'No replay' : 'Not made yet', 'white');
      Scr.show(v, { front: front === 'screen', open, part: part && page ? part : null, hover: ui.hover });
      showSheet(v, part && !page ? part : null);
      order.forEach(l => { const on = l.made || l.lack || l.wait, isFront = l.k === front;
        cls(l.el, 'dv-layer' + (isFront ? ' is-front' : '') + (l.made ? '' : ' is-off') + (l.wait ? ' is-wait' : '') + (l.lack ? ' is-lack' : ''));
        cls(l.slot, 'dv-slot' + (isFront ? ' is-on' : '') + (l.made ? '' : ' is-off') + (l.wait ? ' is-wait' : '') + (l.k === work ? ' is-work' : ''));
        l.slot.setAttribute('aria-disabled', String(!on)); l.slot.setAttribute('aria-pressed', String(isFront));
        const tip = on ? (isFront ? l.name + ': at the front' : 'Bring the ' + l.name.toLowerCase() + ' to the front') : 'Not made yet. ' + (l.says || 'The game chosen.'); if (l.slot.title !== tip) l.slot.title = tip;
        vis(l.co, open && !!l.coText.textContent && (l.made || l.k === 'cart')); });
      /* the slots' own corner: the rounds of the checks as squares, the seam, and who holds the front */
      const r4 = v.ms.id === 'r4' && !v.done && c.rounds > 0;
      vis(roundsEl, r4); if (r4) put(roundsEl, '<small title="independent testers play and check the game, round after round: two rounds in a row that find nothing serious pass this step">Rounds</small>'
        + c.newByRound.map((n, i) => '<i class="dv-sq ' + (n ? 't-bad' : 't-ok') + '" title="round ' + (i + 1) + ': ' + (n ? plural(n, 'serious issue') + ' found' : 'nothing serious found') + '"></i>').join('') + '<i class="dv-sq is-next" title="the next round"></i>');
      vis(frozenEl, frozen(v) && v.msState.r4 !== 'done');
      vis(followBtn, !!(pick || part)); vis(following, !pick && !part && !open && !r4);
      /* open before the first rule: the three tools a run sets up first, as lights */
      vis(lightsEl, open && before);
      if (open && before) { const g = v.gates.r0 || [], last = g[g.length - 1], ok = v.msState.r0 === 'done';
        lights.forEach(x => { const re = new RegExp('\\b' + x.w + '\\b', 'i'), said = g.some(a => (a.notes || []).some(n => re.test(n) && /\bok\b/i.test(n))), no = !!last && !last.ok && last.fails.some(f => re.test(f.what));
          const s = no ? 'bad' : ok || said ? 'ok' : v.ms.id === 'r0' ? 'info' : 'off';
          cls(x.el, 'dv-light t-' + s); x.el.title = x.w + ': ' + (s === 'bad' ? 'the check at the end of the step said no' : s === 'ok' ? 'ready' : s === 'info' ? 'being set up' : 'not set up yet'); }); }
      /* open: the sentence as a band under the layers */
      vis(band, open);
      if (open) { const sn = api.sentence(v), t = S.tally;
        txt(bandEye, api.eyebrow(v)); cls(bandEye, 'sp-eyebrow t-' + sn.tone); put(bandSay, sn.html);
        const stat = (n, tn, words) => n ? '<li class="t-' + tn + '"><b>' + plural(n, 'part') + '</b><span>' + esc(words) + '</span></li>' : '';
        put(bandRight, v.done && t.n ? '<ul class="dv-hstats">' + stat(t.simp, 'ok', (t.simp === 1 ? 'runs' : 'run') + ' simpler than full detail, ' + W.same)
          + stat(t.rend, 'render', (t.rend === 1 ? 'is' : 'are') + ' left to the renderer') + stat(t.n - t.simp - t.rend, 'ink', (t.n - t.simp - t.rend === 1 ? 'stays' : 'stay') + ' at full detail' + (t.keep ? ': ' + t.need + ' need it, ' + t.keep + ' to be safe' : '')) + '</ul>'
          : '<p>' + esc(api.purpose) + '</p>'); }
      fit();
    }
    new ResizeObserver(fit).observe(stage);
    return { show, fit, tick(v) { if (L.rules.book) L.rules.book.show(v); if (L.kernel.bench) L.kernel.bench.show(v); },
      get open() { return open; }, get front() { return front; }, get comparing() { return Scr.comparing; } };
  };
})();
