/* R5 · Boundary experiments and validation.
   The boundary ladders (a row per element, rungs coarse → reference, one bar per paired strategy, the line joined
   down the rows), the δ band of a chosen rung (the gate's own arithmetic, drawn), the eight steps with the
   amendment, and the four locks after the line. Everything is read from the view of the moment; nothing ticks. */
(function () {
  'use strict';
  const NG = window.NG, h = NG.h, esc = NG.esc, S = NG.rec.stats, NMAX = S.looks[S.looks.length - 1], PAIRS = NG.rec.pairs;
  const D = Object.assign({ plays: {}, proposed: {} }, NG.data.r5);
  const LOOKS = S.looks.length, SLOTS = Math.max.apply(null, NG.rec.elements.map(e => e.levels.length));      // the last look; the columns of the ladder: the most levels an element has
  const STEPS = ['plan', 'pilot', 'formal', 'judge', 'combined', 'adversary', 'visibility', 'appearance'];
  const STEP_NAME = { formal: 'formal run' };
  const VIS = { A: 'anchored: drawn from the kernel’s geometry', O: 'overlay: a value the interface shows', H: 'hidden: the rules use it, the player does not see it' };
  const CLS = { K: 'K: stays in the kernel', D: 'D: given to diffusion', U: 'U: uncovered, kept at the reference level' };
  const EFFECT = () => NG.gv && NG.gv.effect ? NG.gv.effect() : 'changes the result';   /* in the words of the run's own measure */
  const WORD = { eq: 'equivalent', get effect() { return EFFECT(); }, unc: 'uncertain', open: 'uncertain so far', measuring: 'measuring', void: 'voided', norun: 'not run' };
  const RUNG = { norun: 'norun', partial: 'partial', equivalent: 'eq', effect: 'effect', uncertain: 'unc', void: 'void', uncovered: 'uncovered', measuring: 'measuring' };

  const fx = (x, d) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(d === undefined ? 3 : d);
  const half = c => S.z * c.sd / Math.sqrt(c.n);                                              // half of the interval the gate rechecks
  const need = c => Math.abs(c.mean) >= S.delta ? Infinity : Math.pow(S.z * c.sd / (S.delta - Math.abs(c.mean)), 2);   // matches equivalence would need
  const isDecided = c => !!c && (c.verdict === 'equivalent' || c.verdict === 'effect' || (c.verdict === 'uncertain' && c.look === LOOKS));
  const idx = (def, lv) => def.levels.findIndex(l => l.id === lv);
  const slotOf = (def, k) => (k >= idx(def, def.reference) ? SLOTS - 1 : k);                  // the reference rung always stands in the last column
  const last = a => a[a.length - 1];

  /* the paired strategies of a rung, then whoever else has a cell there (an adversary's play) */
  function policies(id, lv, el) {
    const out = PAIRS[id].slice();
    Object.values(el.cells).forEach(c => { if (c.level === lv && out.indexOf(c.policy) < 0) out.push(c.policy); });
    return out;
  }
  /* which levels of an element the run is measuring right now (the latest `measure` record of each element) */
  function measuredLevels(v) { const m = {}; NG.events('measure', -1, v.t).forEach(e => { m[e.element] = e.levels; }); return m; }
  /* a cell's rows look by look, as far as the replay has come */
  function looksOf(v, id, lv, pol) {
    const by = {};
    NG.events('look', -1, v.t).forEach(e => { if (e.element === id) e.rows.forEach(r => { if (r.level === lv && r.policy === pol) by[r.look] = r; }); });
    return Object.keys(by).sort().map(k => by[k]);
  }
  /* what a bar says: eq · effect · unc (at the registered maximum) · open (uncertain so far) · measuring · void · norun */
  function cellState(c, live, rerun) {
    if (!c) return live && !rerun ? 'measuring' : 'norun';
    if (c.verdict === 'void') return live ? 'measuring' : 'void';
    if (c.verdict === 'equivalent') return 'eq';
    if (c.verdict === 'effect') return 'effect';
    if (c.look === LOOKS) return 'unc';
    return live && !rerun ? 'measuring' : 'open';
  }
  function rowModel(v, id, mlev) {
    const el = v.elements[id], def = NG.EL[id], ref = idx(def, def.reference);
    const rerun = Object.values(el.cells).some(c => c.verdict === 'void');
    const lineK = el.lineIndex === null || el.lineIndex === undefined ? ref : el.lineIndex;
    let own = ref;                                                                            // where the paired cells alone put the line (before a raise)
    while (own > 0) {
      const lv = def.levels[own - 1].id, ps = PAIRS[id];
      if (ps.length && ps.every(p => { const c = el.cells[lv + '|' + p]; return !!c && c.verdict === 'equivalent'; })) own--; else break;
    }
    const rungs = def.levels.map((l, k) => {
      if (k >= ref) return { k, l, ref: true };
      const live = el.measuring && (mlev[id] || []).indexOf(l.id) >= 0;
      const cells = policies(id, l.id, el).map(p => { const c = el.cells[l.id + '|' + p] || null; return { p, c, s: cellState(c, live, rerun), paired: PAIRS[id].indexOf(p) >= 0 }; });
      return { k, l, ref: false, cells, st: cells.some(x => x.s === 'measuring') ? 'measuring' : el.status[l.id] };
    });
    return { el, def, ref, lineK, own, rungs, slot: slotOf(def, lineK) };
  }

  /* ------------------------------ the eight steps, the amendment, the counts ------------------------------ */
  /* the four validation steps: pending until asked, at work while a session runs or its last result asks for more, then done */
  function lockStates(v) {
    const r = v.r5, lc = last(r.combined), la = last(r.adv), A = r.appearance;
    const advRun = v.running.find(s => s.role === 'adversary') || null, visRun = v.running.find(s => /visibility/.test(s.task || '')) || null;
    return { advRun, visRun,
      combined: lc ? (lc.verdict === 'equivalent' ? 'done' : 'active') : r.declared ? 'active' : 'pending',
      adversary: advRun ? 'active' : !la ? 'pending' : la.found.length ? 'active' : 'done',
      visibility: r.visibility ? 'done' : visRun ? 'active' : 'pending',
      appearance: !A ? 'pending' : A.identical === A.twins ? 'done' : 'failed' };
  }
  function steps(v) {
    const r = v.r5, passed = v.msState.r5 === 'done', L = lockStates(v);
    const open = (have, before) => have ? 'done' : before ? 'active' : 'pending';             // a step is at work once the one before it left its record
    const state = { plan: open(r.plan, true), pilot: open(r.pilot, r.plan), formal: open(r.noise, r.pilot), judge: open(r.declared, r.noise),
      combined: L.combined, adversary: L.adversary, visibility: L.visibility, appearance: L.appearance };
    const ol = h('ol.ng-miles.p-r5-steps', { 'aria-label': 'The steps of R5' });
    STEPS.forEach(s => {
      const st = passed ? 'done' : state[s] === 'active' && v.blocked ? 'warn' : state[s];
      ol.append(h('li.ng-mile.s-' + st, [h('i.ng-dot'), STEP_NAME[s] || s]));
    });
    return ol;
  }
  function amend(v) {
    const a = v.r5.amend; if (!a) return null;
    let left = 0; for (const id in v.elements) for (const k in v.elements[id].cells) if (v.elements[id].cells[k].verdict === 'void') left++;
    return h('p.p-r5-amend', [h('b', '↩ Amendment ' + a.id), h('span', NG.clock(a.t) + ' · kernel fault: ' + a.what),
      h('span.p-r5-amend-n', a.kept + ' cells kept · ' + a.rerun + (left ? ' voided, ' + left + ' still to rerun' : ' rerun on the new freeze') + ' · replay: ' + a.groups.identical + ' of ' + a.groups.of + ' strategy groups identical')]);
  }
  function counts(v) {
    let dec = 0, tot = 0;
    for (const id in v.elements) { const el = v.elements[id], def = NG.EL[id], ref = idx(def, def.reference);
      def.levels.forEach((l, k) => { if (k < ref) PAIRS[id].forEach(p => { tot++; if (isDecided(el.cells[l.id + '|' + p])) dec++; }); }); }
    const ms = NG.events('measure', -1, v.t), running = Object.values(v.elements).filter(e => e.measuring);
    const rerun = running.some(e => Object.values(e.cells).some(c => c.verdict === 'void'));
    const k = running.length && ms.length ? last(ms).look : v.r5.look, c = v.counts.classes, dcl = !!v.r5.declared;
    const item = (label, kids, title) => h('div.p-r5-count', title ? { title } : null, [h('span.ng-label', label), h('b', kids)]);
    return h('div.p-r5-counts', [
      item('Cells decided', [String(dec), h('i', ' / ' + tot)]),
      item('Twin matches', NG.num(v.counts.twins)),
      item('Look', k ? [String(k), h('i', ' of ' + S.looks.length + (running.length ? rerun ? ' · rerun' : ' · running' : ''))] : [h('i', '– of ' + S.looks.length)],
        'looks at ' + S.looks.map(NG.num).join(', ') + ' twin matches a cell'),
      item('Elements settled', [String(v.counts.elements.settled), h('i', ' / ' + v.counts.elements.total)]),
      item('Classes', dcl ? ['K ' + c.K, h('i', ' · '), 'D ' + c.D, h('i', ' · '), 'U ' + c.U] : [h('i', 'not declared yet')], 'the classes boundary.json gives: K kernel · D diffusion · U uncovered')]);
  }

  /* ------------------------------ the ladders ------------------------------ */
  function refusedLines(v, id) {
    const at = v.gates.r5, a = last(at); if (!a || a.ok) return [];
    return a.fails.filter(f => f.what.indexOf('element ' + id) >= 0 || f.what.indexOf('(' + id + ' ') >= 0).map(f => f.what);
  }
  function rung(m, r, ctx, seen) {
    const el = m.el, def = m.def, id = el.id, st = ctx.state, col = 'grid-column:' + (3 + 2 * slotOf(def, r.k));
    const lv = h('span.p-r5-lv', [h('i', r.l.id), r.l.name]);
    if (r.ref) {
      const kept = m.lineK === r.k; if (!kept) seen.soft = 1;
      return h('div.p-r5-rung.is-ref' + (kept ? '.is-kept' : '.is-soft'), { style: col, title: kept ? 'the reference level: the kernel keeps it' : 'finer than needed: painted by diffusion' },
        h('span.p-r5-rung-t', [lv, h('span.p-r5-word', kept ? 'reference' : 'finer than needed')]));
    }
    const cls = RUNG[r.st] || 'norun', soft = r.k > m.lineK, kept = r.k === m.lineK, between = def.levels.slice(r.k + 1, m.ref).map(l => el.status[l.id]);
    const unreach = r.st === 'equivalent' && between.some(s => s === 'effect' || s === 'uncertain');          // equivalent, behind a rung that is not
    const passed = r.st === 'equivalent' && r.k < m.lineK && between.every(s => s === 'equivalent');           // equivalent on its own; the line was raised past it
    if (cls === 'uncovered') return h('div.p-r5-rung.is-uncovered', { style: col, title: 'no registered strategy makes this element matter, so no cell was planned for it' },
      h('span.p-r5-rung-t', [lv, h('span.p-r5-word', 'no strategy uses it: no cell')]));
    const paired = r.cells.filter(x => x.paired), nd = paired.filter(x => isDecided(x.c)).length, nv = r.cells.filter(x => x.s === 'void').length;
    const word = soft ? 'finer than needed' : unreach ? 'not reachable' : passed ? 'equivalent alone' : cls === 'partial' ? nd + ' of ' + paired.length + ' decided' : cls === 'void' ? nv + ' of ' + paired.length + ' voided' : WORD[cls];
    if (soft) seen.soft = 1; if (unreach) seen.unreach = 1;
    const bars = h('span.p-r5-bars');
    r.cells.forEach(x => {
      seen[x.s] = 1;
      const f = x.c && x.c.n ? Math.min(100, x.c.n / NMAX * 100) : 0;
      bars.append(h('span.p-r5-barw' + (x.paired ? '' : '.is-adv'), { 'data-cell': id + '|' + r.l.id + '|' + x.p, 'data-s': x.s }, h('i.p-r5-bar.v-' + x.s, { style: '--f:' + f.toFixed(1) + '%' }, h('b'))));
    });
    const open = !!st.open && st.open.el === id && st.open.lv === r.l.id;
    return h('button.p-r5-rung.is-' + cls + (soft ? '.is-soft' : '') + (kept ? '.is-kept' : '') + (unreach ? '.is-unreach' : '') + (passed ? '.is-passed' : ''), { type: 'button', style: col, 'aria-pressed': open ? 'true' : 'false',
      'aria-label': id + ' ' + def.name + ', ' + r.l.id + ' ' + r.l.name + ': ' + word + '. Open its δ band.',
      onclick: () => { st.open = open ? null : { el: id, lv: r.l.id }; st.reveal = !open; ctx.redraw(); } }, [h('span.p-r5-rung-t', [lv, h('span.p-r5-word', word)]), bars]);
  }
  function row(v, m, prev, ctx, seen) {
    const el = m.el, def = m.def, id = el.id;
    // boundary.json says another level than the cells give; not flagged while it merely has not caught up with a raise
    const flagged = el.disagrees && !!el.declared && !(el.raisedBy && idx(def, el.declared) === m.own);
    const node = h('div.p-r5-row' + (flagged ? '.is-flagged' : '') + (el.flag === 'refused' ? '.is-refused' : ''), { 'data-el': id });
    const name = h('div.p-r5-name', [h('span.p-r5-id', id), h('span.p-r5-el', def.name)]), flags = h('div.p-r5-flags');
    if (flagged) flags.append(h('span.p-r5-flag.is-decl', { title: 'boundary.json as the lead wrote it; the cells give ' + el.line + ' under the monotone rule' }, 'boundary.json: ' + el.declared + ' · ' + el.cls));
    if (el.flag === 'refused') flags.append(h('span.p-r5-flag.is-refused', { title: refusedLines(v, id).join('\n') }, [h('i.ng-diamond.s-failed'), 'refused by gate r5']));
    if (flags.childNodes.length) name.append(flags);
    node.append(name);
    m.rungs.forEach(r => node.append(rung(m, r, ctx, seen)));
    if (def.levels.length < SLOTS) node.append(h('i.p-r5-gap', { style: 'grid-column:' + (2 + 2 * m.ref) + '/' + 2 * SLOTS }));      // the columns this element has no level for
    // the line: a jog from where it stood in the row above, then down this row
    if (prev !== null && prev !== m.slot) node.append(h('i.p-r5-jog', { style: 'grid-column:' + (2 + 2 * Math.min(prev, m.slot)) + '/' + (3 + 2 * Math.max(prev, m.slot)) }));
    node.append(h('i.p-r5-mark', { style: 'grid-column:' + (2 + 2 * m.slot) }));
    if (flagged) { seen.decl = 1;
      node.append(h('i.p-r5-decl', { style: 'grid-column:' + (2 + 2 * slotOf(def, idx(def, el.declared))), title: 'boundary.json says ' + el.declared })); }
    if (el.raisedBy && m.own < m.lineK) { seen.raise = 1;
      node.append(h('div.p-r5-raise', { style: 'grid-column:' + (2 + 2 * slotOf(def, m.own)) + '/' + (3 + 2 * m.slot) },
        [h('i'), h('span', el.raisedBy === 'combined' ? 'raised by the combined check' : 'raised by the adversary'), h('i')])); }
    // class and basis, visibility
    const ring = el.basis === 'conservative' || el.basis === 'uncovered', tail = h('div.p-r5-tail' + (ring ? '.is-ring' : ''));
    if (el.cls) tail.append(h('span.p-r5-cls' + (ring ? '.is-ring' : el.cls === 'D' ? '.is-d' : ''), { title: CLS[el.cls] }, el.cls),
      h('span.p-r5-basis', el.basis + (el.raisedBy === 'combined' ? ', in combination' : el.raisedBy === 'adversary' ? ', adversary' : '')));
    else tail.append(h('span'), h('span'));
    tail.append(h('span.p-r5-vis', { title: el.vis ? VIS[el.vis] : v.r5.visibility ? 'not in the kernel: nothing to anchor' : '' }, el.vis || (v.r5.visibility ? '–' : '')));
    node.append(tail);
    return node;
  }
  function ladders(v, ctx, seen) {
    const mlev = measuredLevels(v), box = h('div.p-r5-ladder', { style: '--slots:' + SLOTS });
    box.append(h('div.p-r5-axis', [h('span.p-r5-axis-a', [h('span.ng-label', 'coarse'), h('i'), h('span.ng-label', 'reference')]),
      h('span.p-r5-axis-t', [h('span.ng-label', 'class · basis'), h('span.ng-label', { title: 'visibility: A anchored · O overlay · H hidden' }, 'vis')])]));
    const groups = NG.rec.dimensions.map(dim => ({ dim, ms: NG.rec.elements.filter(e => e.dimension === dim).map(e => rowModel(v, e.id, mlev)) })).filter(g => g.ms.length);
    let prev = null;
    groups.forEach(g => {
      const d = h('div.p-r5-dim', [h('i.p-r5-rule'), h('span.ng-label', g.dim)]);
      if (prev !== null) d.append(h('i.p-r5-mark' + (g.ms[0].slot === prev ? '' : '.is-thin'), { style: 'grid-column:' + (2 + 2 * prev) }));   // the line passes the label
      box.append(d);
      g.ms.forEach(m => { box.append(row(v, m, prev, ctx, seen)); prev = m.slot; });
    });
    return box;
  }
  function key(seen) {
    const bar = (s, text) => h('li', [h('i.p-r5-bar.is-key.v-' + s, { style: '--f:' + (s === 'effect' ? 34 : 100) + '%' }, h('b')), text]);
    const ul = h('ul.ng-key.p-r5-key');
    if (seen.eq) ul.append(bar('eq', 'equivalent'));
    if (seen.effect) ul.append(bar('effect', EFFECT() + ' (an effect)'));
    if (seen.unc || seen.open) ul.append(bar('unc', 'uncertain'));
    if (seen.measuring) ul.append(bar('measuring', 'being measured'));
    if (seen.void) ul.append(bar('void', 'voided by the kernel fix'));
    if (seen.norun) ul.append(bar('norun', 'not run'));
    if (seen.unreach) ul.append(h('li', [h('i.p-r5-keybox.is-unreach'), 'not reachable: equivalent behind a rung that is not']));
    ul.append(h('li', [h('i.p-r5-keyline'), 'the boundary line: the kernel keeps the rung at its right']));
    if (seen.soft) ul.append(h('li', [h('i.p-r5-keybox.is-soft'), 'finer than needed: painted by diffusion']));
    if (seen.decl) ul.append(h('li', [h('i.p-r5-keyline.is-decl'), 'what boundary.json says, where the cells give another level']));
    ul.append(h('li', 'a bar = one paired strategy, filled by its twin matches of ' + NG.num(NMAX)));
    return ul;
  }

  /* ------------------------------ the δ band of one rung ------------------------------ */
  function band(v, ctx) {
    const st = ctx.state, id = st.open.el, lv = st.open.lv, def = NG.EL[id], m = rowModel(v, id, measuredLevels(v));
    const r = m.rungs.find(x => x.l.id === lv), noise = v.r5.noise || [], rows = [];
    r.cells.forEach(x => { if (!x.paired) return; const n = noise.find(q => q.policy === x.p);
      rows.push({ noise: true, p: x.p, c: n || null, s: n ? (n.verdict === 'equivalent' ? 'eq' : 'unc') : 'norun', looks: n ? [n] : [] }); });
    r.cells.forEach(x => { let lk = x.c && x.c.verdict === 'void' ? [] : looksOf(v, id, lv, x.p); if (!lk.length && x.c && x.c.n) lk = [x.c];
      rows.push({ noise: false, p: x.p, c: x.c, s: x.s, looks: lk, adv: !x.paired }); });
    let ext = 1.2; rows.forEach(x => x.looks.forEach(q => { ext = Math.max(ext, (Math.abs(q.mean) + half(q)) / S.delta); }));
    const R = Math.max(2, Math.min(8, Math.ceil(ext * 1.08)));                                // the axis runs from −Rδ to +Rδ
    const pos = x => Math.max(0, Math.min(100, (x / S.delta + R) / (2 * R) * 100));
    const zone = () => [h('i.p-r5-zone', { style: 'left:' + pos(-S.delta).toFixed(2) + '%;right:' + (100 - pos(S.delta)).toFixed(2) + '%' }), h('i.p-r5-zero')];

    const box = h('div.p-r5-band');
    box.append(h('div.p-r5-band-h', [h('span.ng-label.p-r5-keep', 'δ BAND'), h('b', id + ' ' + def.name + ' · ' + lv + ' ' + r.l.name),
      h('span.p-r5-band-meta', S.metric + ' · δ ' + S.delta + ' · z ' + S.z + ' for ' + S.looks.length + ' looks · α ' + S.alpha + ' · at most ' + NG.num(NMAX) + ' twin matches a cell'),
      h('button.ng-text-button', { type: 'button', onclick: () => { st.open = null; ctx.redraw(); } }, 'close')]));
    const ticks = h('div.p-r5-ticks', [h('span.is-edge', '−' + R + 'δ'), h('span.is-d', { style: 'left:' + pos(-S.delta) + '%' }, '−δ'), h('span', { style: 'left:50%' }, '0'),
      h('span.is-d', { style: 'left:' + pos(S.delta) + '%' }, '+δ'), h('span.is-edge.is-end', '+' + R + 'δ')]);
    box.append(h('div.p-r5-brow.is-head', [h('span.ng-label.p-r5-bname', 'strategy'), h('span.p-r5-lls'), ticks, h('span.ng-label.p-r5-bverdict', 'read off the band'), h('span.ng-label.p-r5-bfig', 'twin matches run · needed')]));
    const group = text => h('div.p-r5-brow.is-group', [h('span.ng-label.p-r5-bname', text), h('span.p-r5-lls'), h('div.p-r5-tracks', zone())]);
    const pill = s => h('span.ng-pill.is-small' + ({ eq: '.s-done', effect: '.p-r5-effect', unc: '.s-warn', open: '.s-warn', measuring: '.s-active', void: '.s-failed', norun: '.s-pending' }[s]), WORD[s]);

    const line = x => {
      const labels = h('div.p-r5-lls'), tracks = h('div.p-r5-tracks', zone());
      x.looks.forEach((q, i) => {
        const lastOne = i === x.looks.length - 1, s = x.noise ? x.s : q.verdict === 'equivalent' ? 'eq' : q.verdict === 'effect' ? 'effect' : 'unc';
        const a = pos(q.mean - half(q)), b = pos(q.mean + half(q));
        labels.append(h('span' + (lastOne ? '.is-last' : ''), x.noise || !q.look ? '' : 'look ' + q.look));
        tracks.append(h('span.p-r5-lane.v-' + s + (lastOne ? '.is-last' : ''), { title: 'n ' + NG.num(q.n) + ' · ' + fx(q.mean) + ' ± ' + half(q).toFixed(3) },
          [h('i.p-r5-wh', { style: 'left:' + a.toFixed(2) + '%;width:' + (b - a).toFixed(2) + '%' }), h('i.p-r5-pt', { style: 'left:' + pos(q.mean).toFixed(2) + '%' })]));
      });
      if (x.s === 'measuring') { labels.append(h('span.is-live', 'look ' + (x.looks.length + 1))); tracks.append(h('span.p-r5-lane.is-live')); }
      else if (!x.looks.length) { labels.append(h('span', '')); tracks.append(h('span.p-r5-lane.is-none')); }
      const c = x.looks.length ? last(x.looks) : null, fig = h('div.p-r5-bfig'), verdict = h('div.p-r5-bverdict', pill(x.s));
      if (c) {
        const nd = need(c), dom = Math.max(NMAX, isFinite(nd) ? Math.min(nd, 3 * NMAX) : NMAX);
        const mb = h('span.p-r5-mbar.v-' + (x.s === 'measuring' ? 'open' : x.s), { style: '--f:' + Math.min(100, c.n / dom * 100).toFixed(1) + '%' }, h('b'));
        if (isFinite(nd) && x.s !== 'effect') mb.append(h('i.p-r5-mtick', { style: 'left:' + Math.min(100, nd / dom * 100).toFixed(1) + '%' }));
        if (x.noise) fig.append(h('span', fx(c.mean) + ' ± ' + half(c).toFixed(3) + ' · ' + NG.num(c.n) + ' run'));      // the floor: one line
        else fig.append(h('span', fx(c.mean) + ' ± ' + half(c).toFixed(3)), mb);
        if (x.noise) fig.title = 'the same strategy against itself at the reference level: what chance alone gives';
        else if (x.s === 'effect') fig.append(h('span', NG.num(c.n) + ' run · p ' + c.p_adj + ' < α ' + S.alpha + (c.look ? ' · stopped at look ' + c.look : '')));
        else if (isFinite(nd)) fig.append(h('span' + (x.s === 'unc' ? '.is-over' : ''), NG.num(c.n) + ' run · about ' + NG.num(Math.ceil(nd)) + ' needed' + (x.s === 'unc' ? ' · the plan stops at ' + NG.num(NMAX) : '')));
        else fig.append(h('span', NG.num(c.n) + ' run · the mean lies outside ±δ, not yet significant'));
      } else fig.append(h('span.is-none', x.s === 'void' ? 'voided' + (v.r5.amend ? ' by amendment ' + v.r5.amend.id : '') + ' · reruns on the fixed kernel' : x.noise ? 'run with the last look' : x.s === 'measuring' ? 'first look running' : 'not run yet'));
      const name = h('div.p-r5-bname', x.p); if (x.adv) name.append(h('span.p-r5-btag', 'adversary’s play'));
      return h('div.p-r5-brow' + (x.noise ? '.is-noise' : ''), [name, labels, tracks, verdict, fig]);
    };
    box.append(group('noise floor'));
    rows.filter(x => x.noise).forEach(x => box.append(line(x)));
    box.append(group(lv + ' ' + r.l.name + ' against the reference'));
    rows.filter(x => !x.noise).forEach(x => box.append(line(x)));
    box.append(h('ul.ng-key.p-r5-key', [h('li', 'point = mean paired difference · whisker = ± z·sd/√n · inside the band: equivalent · point outside and p < α: an effect · else uncertain'),
      h('li', [h('i.p-r5-mtick.is-key'), 'matches equivalence would need at this mean'])]));
    return box;
  }

  /* ------------------------------ the four locks after the line ------------------------------ */
  function lock(n, name, what, state, word, body) {
    return h('section.p-r5-lock.s-' + state, [h('header', [h('span.p-r5-lock-n', String(n)), h('b', name), h('span.ng-pill.is-small.s-' + state, word)]), h('p.p-r5-lock-what', what)].concat(body));
  }
  function locks(v) {
    const r = v.r5, box = h('div.p-r5-locks'), L = lockStates(v);
    // 1 · the combined check
    const lc = last(r.combined), tries = h('ol.p-r5-list');
    r.combined.forEach(c => {
      const eq = c.verdict === 'equivalent';
      const li = h('li', [h('span.p-r5-li-n', 'try ' + c.try), h('span.ng-pill.is-small' + (eq ? '.s-done' : '.p-r5-effect'), eq ? 'equivalent' : 'not equivalent'), h('span.p-r5-li-d', fx(c.mean) + ' · n ' + NG.num(c.n)),
        h('span.p-r5-li-p', { title: 'the strategy with the largest difference' }, c.policy)]);
      if (c.sumOfSingles !== undefined) li.append(h('span.p-r5-li-x', 'the single effects sum to ' + fx(c.sumOfSingles)));
      if (c.screen) {
        const mx = Math.max.apply(null, c.screen.map(s => s.pulledBack)), sc = h('span.p-r5-screen', [h('span.p-r5-li-x', 'screening · raising one element pulls the difference back by')]);
        c.screen.forEach(s => sc.append(h('span.p-r5-screen-row', [h('code', s.element), h('i', { style: '--f:' + Math.max(1, s.pulledBack / mx * 100).toFixed(0) + '%' }, h('b')), h('span', s.pulledBack.toFixed(3))])));
        li.append(sc);
      }
      if (c.raised && c.raised.length) li.append(h('span.p-r5-li-r', c.raised.join(', ') + ' raised'));
      tries.append(li);
    });
    box.append(lock(1, 'Combined', 'every element at its boundary level at once', L.combined,
      !lc ? 'at work' : lc.verdict === 'equivalent' ? 'equivalent' : 'raising', r.combined.length ? [tries] : []));
    // 2 · the adversary
    const advRun = L.advRun, la = last(r.adv), rounds = h('ol.p-r5-list');
    r.adv.forEach(a => {
      const hit = a.found.length > 0;
      const li = h('li', [h('span.p-r5-li-n', 'round ' + a.round), h('span.ng-pill.is-small' + (hit ? '.p-r5-effect' : '.s-done'), hit ? 'found a play' : 'found nothing'), h('span.p-r5-li-d', a.role + ' · ' + a.plays.length + ' plays')]);
      const plays = h('span.p-r5-plays'); a.plays.forEach(p => plays.append(h('code' + (a.found.some(f => f.policy === p) ? '.is-hit' : ''), { title: D.plays[p] || '' }, p)));
      li.append(plays);
      a.found.forEach(f => li.append(h('span.p-r5-li-x', f.policy + ' against ' + f.element + ' ' + f.level + ' ' + NG.EL[f.element].levels[idx(NG.EL[f.element], f.level)].name + ': ' + fx(f.mean) + ' · n ' + NG.num(f.n))));
      if (a.raised.length) li.append(h('span.p-r5-li-r', a.raised.join(', ') + ' raised'));
      rounds.append(li);
    });
    if (advRun) rounds.append(h('li', [h('span.p-r5-li-n', 'round ' + advRun.round), h('span.ng-pill.is-small.s-active', 'at work'), h('span.p-r5-li-d', advRun.id)]));
    box.append(lock(2, 'Adversary', 'rounds until one finds nothing', L.adversary,
      advRun ? 'round ' + advRun.round : !la ? 'not run' : la.found.length ? 'another round' : 'closed', r.adv.length || advRun ? [rounds] : []));
    // 3 · visibility
    const V = r.visibility, visRun = L.visRun, visBy = v.sessions.find(s => /visibility/.test(s.task || ''));
    const vb = []; if (V) { vb.push(h('div.p-r5-aoh', ['A', 'O', 'H'].map(k => h('span', { title: VIS[k] }, [h('code', k), VIS[k].split(':')[0], h('b', String(V[k].length))]))));
      vb.push(h('p.p-r5-lock-line', [h('b', (V.agreement * 100).toFixed(1) + '%'), ' of what the player saw is what the kernel resolved' + (visBy ? ' · play-test ' + visBy.id : '')])); }
    box.append(lock(3, 'Visibility', 'what the white-box must show', L.visibility, V ? 'agrees' : visRun ? 'play-test' : 'not run', vb));
    // 4 · appearance independence
    const A = r.appearance, ab = [];
    if (A) { ab.push(h('p.p-r5-lock-big', [h('b', NG.num(A.identical)), ' of ' + NG.num(A.twins) + ' twins identical, tick by tick']));
      ab.push(h('p.p-r5-lock-line', 'shuffled: ' + A.shuffled.join(', '))); }
    box.append(lock(4, 'Appearance', 'what only the picture reads cannot change a match', L.appearance, !A ? 'not run' : A.identical === A.twins ? 'independent' : 'differs', ab));
    return box;
  }

  /* ------------------------------ the tip of a bar ------------------------------ */
  let tip = null;
  function hideTip() { if (tip) tip.hidden = true; }
  function showTip(html, x, y) {
    if (!tip) { tip = h('div.ng-tip.p-r5-tip'); document.body.append(tip); }
    tip.innerHTML = html; tip.hidden = false;
    const w = tip.offsetWidth, hh = tip.offsetHeight, vw = document.documentElement.clientWidth, vh = window.innerHeight;
    tip.style.left = Math.max(8, Math.min(vw - w - 8, x + 14)) + 'px';
    tip.style.top = (y + 20 + hh > vh ? Math.max(8, y - hh - 12) : y + 20) + 'px';
  }
  function tipHtml(v, key, s) {
    const p = key.split('|'), id = p[0], lv = p[1], pol = p[2], def = NG.EL[id], c = v.elements[id].cells[lv + '|' + pol];
    const say = { eq: 'equivalent: the interval lies inside ±δ', effect: 'an effect: this level ' + EFFECT() + (c ? ' (p ' + c.p_adj + ' < α ' + S.alpha + ')' : ''),
      unc: 'uncertain at the registered maximum of ' + NG.num(NMAX), open: 'uncertain so far' + (c && c.look ? ' (look ' + c.look + ' of ' + S.looks.length + ')' : ''),
      measuring: 'being measured', void: 'voided' + (v.r5.amend ? ' by amendment ' + v.r5.amend.id : '') + ': reruns on the fixed kernel', norun: 'not run yet' }[s];
    const L = [esc(pol) + (PAIRS[id].indexOf(pol) < 0 ? ' · an adversary’s play' : ''), esc(say)];
    if (c && c.n) {
      L.push('mean ' + fx(c.mean) + ' · sd ' + c.sd.toFixed(2) + ' · n ' + NG.num(c.n) + (c.look ? ' · look ' + c.look : ''));
      L.push('interval ' + fx(c.mean - half(c)) + ' … ' + fx(c.mean + half(c)) + ' against δ ±' + S.delta);
      const nd = need(c); if (s !== 'effect' && isFinite(nd)) L.push('equivalence needs about ' + NG.num(Math.ceil(nd)) + ' twin matches');
    }
    return '<b>' + esc(id + ' ' + def.name + ' · ' + lv + ' ' + def.levels[idx(def, lv)].name) + '</b>' + L.join('<br>');
  }

  NG.panel('r5', {
    render(root, v, ctx) {
      const st = ctx.state, seen = {}, old = root.querySelector('.p-r5-scroll'), left = old ? old.scrollLeft : 0;
      st.v = v; hideTip();
      root.style.minHeight = root.offsetHeight + 'px';                                      // the page does not jump while the body is rebuilt
      root.innerHTML = '';
      root.append(h('div.p-r5-head', [steps(v), h('span.ng-proposed', { title: D.proposed.plan }, 'needs a new record')]));
      const a = amend(v); if (a) root.append(a);
      root.append(h('div.ng-sub', [h('span.ng-label', 'Boundary ladders'), h('span.ng-proposed', { title: D.proposed.looks }, 'needs a new record'), h('span.p-r5-hint', 'click a rung for its δ band')]));
      root.append(counts(v));
      const wrap = h('div.ng-table-wrap.p-r5-scroll', { 'data-scrolls': '' }, ladders(v, ctx, seen));
      root.append(wrap, key(seen));
      let opened = null;
      if (st.open) { opened = band(v, ctx); root.append(opened); }
      if (v.r5.noise) {
        root.append(h('div.ng-sub', [h('span.ng-label', 'Four locks after the line'), h('span.ng-proposed', { title: D.proposed.locks }, 'needs a new record')]));
        root.append(locks(v));
      }
      wrap.scrollLeft = left; root.style.minHeight = '';
      if (opened && st.reveal) opened.scrollIntoView({ block: 'nearest' });
      st.reveal = false;
      root.onmousemove = e => {
        const b = e.target && e.target.closest ? e.target.closest('[data-cell]') : null;
        if (!b) { hideTip(); return; }
        showTip(tipHtml(st.v, b.getAttribute('data-cell'), b.getAttribute('data-s')), e.clientX, e.clientY);
      };
      root.onmouseleave = hideTip;
    }
  });
})();
