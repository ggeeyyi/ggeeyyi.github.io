/* What the game views share. No game here: a view puts the run's own page in a frame and asks it for a seed at some
   levels (host.js), lays out what the page says happened as a score (score.js), and says what is missing when the
   run did not give it. */
(function () {
  'use strict';
  const NG = window.NG, RUN = window.NG_RUN, h = NG.h, gv = NG.gv = {};
  const box = r => { const b = h('div.gv-box'); b.style.aspectRatio = String(r || RUN.aspect || 1.6); return b; };
  /* How the run's measure is said, in one place: what the experiments compare (`what`), a level that leaves it as it
     was (`same`) and one that moves it (`changes`). A run measures who wins (`stats.metric: 'winRate'`), or names its
     own measure in words (`stats.metricName`, e.g. "points per possession"); with neither it is "the result". */
  gv.words = () => { const s = NG.rec.stats || {}, what = s.metric === 'winRate' ? 'who wins' : s.metricName || 'the result';
    return { what, same: what + ': unchanged', changes: 'changes ' + what }; };
  gv.effect = () => gv.words().changes;

  /* what the run would have to give for this picture */
  gv.lack = (text, r) => { const b = h('div.gv-lack', [h('span.ng-label', 'not in this run'), h('p', text)]); if (r !== null) b.style.aspectRatio = String(r || RUN.aspect || 1.6); return b; };
  gv.seg = function (items, cur, onpick, label) { const el = h('div.ng-seg', { role: 'group', 'aria-label': label || 'View' });
    el.pick = k => { el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === String(k)))); };
    items.forEach(([k, text]) => el.append(h('button', { type: 'button', 'data-k': k, 'aria-pressed': String(String(k) === String(cur)), onclick: () => { el.pick(k); onpick(k); } }, text))); return el; };

  /* a small choice of where a comparison starts: the start of the match, or a starting point the run names
     (match.starts, in the run's own words). null when the run names none. It stays hidden until a page it is offered
     for says it can start a replay in the middle (`from` in `can`): el.offer(frame). cur: the step chosen (0: the start) */
  gv.starts = function (cur, onpick) { const S = NG.host.starts(); if (!S.length) return null;
    const el = h('select.gv-from', { hidden: '', 'aria-label': 'Where the comparison starts', title: 'Where the comparison starts: every replay begins as the reference replay stood after that step' },
      [h('option', { value: '0' }, 'from the start')].concat(S.map(s => h('option', { value: String(s.step) }, 'from ' + s.name))));
    el.value = String(S.some(s => s.step === cur) ? cur : 0); el.addEventListener('change', () => onpick(+el.value || 0));
    el.offer = frame => { frame.when().then(f => { el.hidden = !f.can.from; }); return el; }; return el; };

  /* one page playing: {el, frame, group, cap}. opts: host.frame's; grp: host.group's (false: no clock of its own) */
  gv.page = function (opts, cap, grp) { const b = box(opts.ratio), c = h('figcaption.gv-cap', cap || ''), el = h('figure.gv-fig', [b, c]), frame = NG.host.frame(b, opts);
    if (!opts.ratio && !RUN.aspect) frame.when().then(f => { if (f.aspect) b.style.aspectRatio = String(f.aspect); });      /* no proportions in the manifest: those the page says in `hello` */
    return { el, box: b, cap: c, frame, group: grp === false ? null : NG.host.group([frame], grp || {}) }; };
  /* a score under a label: {el, score} */
  gv.score = function (label) { const b = h('div.gv-score'), s = NG.score(b); return { el: h('div', [label ? h('div.ng-sub', [h('span.ng-label', label)]) : null, b]), score: s }; };

  /* The one comparison of the frontend: replays of one seed, side by side on one clock, that differ in one thing
     (a level, a build of the page). Each is first played through unseen; the first step a replay's rule state differs
     from the first one's is where they part. All are then shown around that step, looking at who is in the events
     that differ, with the two scores laid on each other below.
     sides: [{label, sub, opts (host.frame's), foot?}] the first is what the others are compared with.
     o: {from (a step: every replay starts as the reference replay stood after it, if the page can; the comparison
     then counts from there and says so), to (how many steps are compared at most), whole, fast, first, pick}
     Returns {el, cells: [{fig, head, foot, cap, end, parts, since, upto, same}], done: Promise<{tick, since}>, score} */
  gv.compare = function (sides, o) { o = o || {}; const el = h('div.gv-cmp'), row = h('div.gv-strip'), cells = [];
    sides.forEach((s, i) => { const fig = gv.page(Object.assign(o.from > 0 ? { from: o.from } : {}, s.opts), '', false), head = h('div.gv-strip-h', [h('b', s.label), s.sub ? h('span', s.sub) : null, i === 0 && o.first ? h('span.gv-ref', o.first) : null]), foot = h('div.gv-strip-f');
      cells.push({ fig, head, foot, cap: fig.cap, el: h('div.gv-strip-c', [head, fig.el, foot]), end: null, parts: null, same: true }); row.append(cells[i].el); });
    row.style.setProperty('--n', cells.length); const sc = gv.score(null); el.append(row, sc.el); const R = cells[0], rest = cells.slice(1), frames = cells.map(c => c.fig.frame);
    const done = Promise.all(rest.map(c => NG.host.parting(R.fig.frame, c.fig.frame, o.to || null))).then(ps => { let first = null; if (ps.length) { R.end = ps[0].a.outcome; R.run = ps[0].a; }
      let since = 0; ps.forEach((p, i) => { const c = rest[i]; c.parts = p.tick; c.upto = p.upto; c.since = p.since || 0; c.whole = p.whole; c.failed = p.failed; c.end = p.b.outcome; c.run = p.b; c.who = p.who; since = Math.max(since, c.since); if (p.tick !== null && (first === null || p.tick < first.parts)) first = c; });
      /* said of this one replay only: where it leaves the first one's course, or from which step to which step the two were compared */
      const course = c => c.failed ? 'the page stopped answering · ' : c.parts !== null ? 'another course from step ' + NG.num(c.parts) + ' · ' : c.whole ? (c.since ? 'the same course from step ' + NG.num(c.since) + ' to the end · ' : 'the same course to the end · ')
        : c.since ? 'no difference from step ' + NG.num(c.since) + ' to step ' + NG.num(c.since + (c.upto || 0)) + ' · ' : 'no difference in the first ' + NG.num(c.upto || 0) + ' steps · ';
      cells.forEach(c => { c.same = c === R || !c.end || !R.end || c.end.key === R.end.key; c.cap.textContent = (c === R ? '' : course(c)) + (c.end ? c.end.text : 'not over'); c.cap.classList.toggle('is-other', !c.same); });
      const rate = frames[0].rate, T = first ? first.parts : null, whole = !!o.whole, from = whole || T === null ? since : Math.max(since, T - rate * 2), to = whole ? null : T === null ? since + rate * 8 : T + rate * 4;

      const pick = c => { if (!c.run || !R.run) return; sc.score.set(c === R ? [R.run] : [R.run, c.run], { from: whole ? since : Math.max(since, (c.parts || T || since) - rate * 6), to: whole ? null : (c.parts || T || since) + rate * 10, part: c.parts, pick: o.pick, names: [sides[0].label, sides[cells.indexOf(c)].label] }); cells.forEach(x => x.el.classList.toggle('is-picked', x === c)); };
      rest.forEach(c => { c.el.addEventListener('click', () => pick(c)); }); pick(first || rest[0] || R);
      /* at the step they part, ask every page to look at who is in the events that differ; then play around it */
      const start = () => { const grp = NG.host.group(frames, { speed: whole ? rate * (o.fast || 10) : rate * .75, from, to, hold: 1500 }); frames[0].onStep = f => sc.score.head(f.step); return { tick: T, since, first, group: grp }; };
      if (first && first.who.length && !whole) return Promise.all(frames.map(f => f.seek(T))).then(() => { frames.forEach(f => f.set({ who: first.who })); return start(); });
      return start(); });
    return { el, cells, done, score: sc.score }; };
  /* one seed at every level of an element, coarse to the reference. o.from: a step all of them start from (see compare) */
  gv.strip = function (elId, o) { o = o || {}; const E = NG.EL[elId], ref = E.levels.length - 1, sides = [];
    for (let l = ref; l >= 0; l--) sides.push({ label: E.levels[l].id, sub: E.levels[l].name, opts: { levels: Object.assign({}, o.levels, { [elId]: l }), marks: o.tint ? o.tint(l) : null } });
    const c = gv.compare(sides, { first: 'reference', pick: elId, whole: o.whole, to: o.to, from: o.from }); c.cells.forEach((x, i) => { x.l = ref - i; x.id = E.levels[ref - i].id; x.name = E.levels[ref - i].name; });
    /* shown coarse → reference, as the ladders are */
    const rowEl = c.el.firstChild; c.cells.slice().reverse().forEach(x => rowEl.append(x.el)); c.cells = c.cells.slice().reverse(); return c; };
  /* two pages on one clock, nothing compared: {el, A, B, group} */
  gv.pair = function (a, b, capA, capB, grp) { const A = gv.page(a, capA, false), B = gv.page(b, capB, false); return { el: h('div.gv-pair', [A.el, B.el]), A, B, group: NG.host.group([A.frame, B.frame], grp || {}) }; };

  /* how a level stands in the records, as one of the interface's states (an effect is not a failure: 'effect') */
  gv.levelState = (view, elId, lid) => { const e = view.elements[elId], s = e ? e.levels[lid] : 'none';
    return { none: 'pending', listed: 'pending', switched: 'done', frozen: 'done', failing: 'failed', measuring: 'active', equivalent: 'done', effect: 'effect', uncertain: 'warn', void: 'failed', uncovered: 'warn' }[s] || 'pending'; };
})();
