/* r2 · Reference kernel: the Switch board. One row per element, one cell per level (a level is one switch with one
   unit test); the same rows under the strategies are the pairing matrix. Reads view.elements, view.unit, view.usage,
   the unit snapshots among the events, and the recording's policies and pairs. */
(function () {
  'use strict';
  const NG = window.NG, h = NG.h, rec = NG.rec, D = (NG.data && NG.data.r2) || { ladder: {}, failing: {} };
  const POL = rec.policies, BASE = POL.filter(p => p.kind === 'baseline'), EXP = POL.filter(p => p.kind === 'exploit');
  /* the baseline the counts are measured against: the one the recording pairs with the elements (else the last) */
  const BH = BASE.find(p => rec.elements.some(e => rec.pairs[e.id].includes(p.id))) || BASE[BASE.length - 1];
  const MAXL = Math.max.apply(null, rec.elements.map(e => e.levels.length));                     // the level columns of the board
  const THRESH = 1.3;
  const ownOf = id => EXP.find(p => p.exploits === id);
  const short = p => (p.exploits && p.id.indexOf('exploit-' + p.exploits + '-') === 0 ? p.id.slice(9 + p.exploits.length) : p.id).replace(/^(exploit|baseline)-/, '');
  const nice = s => s.replace(/ deg\b/g, '°');
  const ratio = (p, id) => p.ratio[id] !== undefined ? p.ratio[id] : p.counts[id] / BH.counts[id];
  const MAXC = Math.max.apply(null, Object.values(BH.counts));
  const barOf = c => Math.max(4, Math.round(100 * Math.log(c * 10) / Math.log(MAXC * 10)));      // log scale: counts run from 0.3 to 66
  const lowered = el => el.levels.findIndex(l => l.id === el.reference);
  const PAIRS = (() => { let total = 0, base = 0, own = 0, cells = 0;
    rec.elements.forEach(el => { const p = rec.pairs[el.id]; total += p.length; cells += p.length * lowered(el); if (p.includes(BH.id)) base++; const o = ownOf(el.id); if (o && p.includes(o.id)) own++; });
    return { total, base, own, found: total - base - own, cells }; })();

  /* what a level's cell looks like: the state of its switch */
  function look(s) {
    if (s === 'failing') return { cls: '.s-failed', sq: '.s-failed', word: 'test failing', key: 'failing' };
    if (s === 'none' || s === 'listed') return { cls: '.s-pending', sq: '.s-pending', word: 'not in the kernel yet', key: 'pending' };
    if (s === 'switched') return { cls: '.is-run', sq: '.s-ink', word: 'the kernel runs it: its switch is tested', key: 'tested' };      // ink: green is kept for what a check accepted
    return { cls: '.s-done.is-frozen', sq: '.s-done', word: 'frozen with the kernel', key: 'frozen' };
  }
  /* what the unit snapshots say of one switch, in a few words */
  function when(view, key, s) {
    const hist = NG.events('unit', -1, view.t).filter(u => key in u.switches).map(u => ({ t: u.t, ok: u.switches[key] === 'pass' }));
    if (!hist.length) return 'not in the kernel yet';
    const last = hist[hist.length - 1], fails = hist.filter(x => !x.ok), passes = hist.filter(x => x.ok);
    if (!last.ok) return 'test failing since ' + NG.clock(last.t, false) + (passes.length ? ' · passed at ' + NG.clock(passes[passes.length - 1].t, false) : '');
    return 'tested ' + NG.clock(last.t, false) + (fails.length ? ' · failed at ' + NG.clock(fails[fails.length - 1].t, false) : '') + (look(s).key === 'frozen' ? ' · frozen' : '');
  }

  function counts(view, failing, openIt) {
    const c = view.counts, u = view.unit, done = view.msState.r2 === 'done';
    const tested = Object.values(view.elements).reduce((a, e) => a + Object.values(e.levels).filter(s => s !== 'none' && s !== 'listed').length, 0);
    const item = (label, n, of, tip) => h('span.p-r2-count', { title: tip || null }, [h('span.ng-label', label), h('b', { html: n + '<span> / ' + of + '</span>' }),
      h('span.p-r2-meter' + (done ? '.s-done' : ''), {}, h('i', { style: '--value:' + Math.round(100 * n / of) + '%' }))]);
    const box = h('div.p-r2-counts', [item('Rules in the kernel', c.rules.kernel, c.rules.total), item('Levels the kernel runs', tested, c.levels.total, 'the kernel has a switch, with a unit test of its own, for every level of every part: these are the switches tested')]);
    const tests = h('span.p-r2-count', [h('span.ng-label', 'Unit tests')]);
    if (!u) tests.append(h('span.p-r2-quiet', 'no snapshot yet'));
    else {
      tests.append(h('b', { html: NG.num(u.passed) + '<span> passed</span>' }));
      if (u.failed) tests.append(h('button.ng-pill.is-small.s-failed.p-r2-failpill', { type: 'button', title: 'Open the ladder of ' + failing[0][0], onclick: () => openIt(failing[0][0]) },
        u.failed + ' failing · ' + failing.map(f => f[0] + ' ' + f[1]).join(', ')));
      else tests.append(h('span.p-r2-quiet', '0 failing'));
    }
    box.append(tests);
    const use = NG.events('usage', -1, view.t)[0];
    if (u) box.append(h('span.p-r2-asof', { title: use ? 'Usage batch: ' + use.games + ' matches for each strategy, at the reference level' : 'The latest unit snapshot' },
      'snapshot ' + NG.clock(u.t, false) + (use ? ' · usage batch ' + NG.clock(use.t, false) : '')));
    return box;
  }

  /* the first cell of a row: a real button, so the row opens from the keyboard too */
  function nameCell(el, isOpen) {
    return h('th', { scope: 'row' }, h('button.p-r2-name', { type: 'button', 'aria-expanded': String(isOpen) }, [h('i.p-r2-chev'), h('span.p-r2-id', el.id), h('span.p-r2-nm', el.name)]));
  }

  /* an element's ladder: for each level, what the kernel stores, how it settles, what the white-box draws, what diffusion fills */
  function ladder(view, el) {
    const ve = view.elements[el.id], L = D.ladder[el.id] || {};
    const g = h('div.p-r2-ladder', { style: '--n:' + el.levels.length });
    g.append(h('span.p-r2-lk.is-corner'));
    el.levels.forEach(l => { const s = ve.levels[l.id], lk = look(s), key = el.id + ':' + l.id;
      const head = h('div.p-r2-lh', [h('div.p-r2-lh-n', [h('b', l.id), h('span', nice(l.name)), l.id === el.reference ? h('span.p-r2-reftag', { title: 'the reference level' }, 'full detail') : '']),
        h('div.p-r2-lh-s' + lk.sq, [h('i.ng-sq' + lk.sq), when(view, key, s)])]);
      if (s === 'failing' && D.failing[key]) head.append(h('div.p-r2-says', D.failing[key]));
      g.append(head); });
    [['stores', 'Kernel stores'], ['settles', 'Settles'], ['draws', 'Plain picture draws · white-box'], ['fills', 'Renderer fills in · diffusion']].forEach(([k, label]) => {
      g.append(h('span.p-r2-lk.ng-label', label));
      el.levels.forEach(l => g.append(h('p.p-r2-lc', [h('b', l.id), (L[l.id] || {})[k] || '']))); });
    return g;
  }
  const openRow = (view, el, span) => h('tr.p-r2-open', h('td', { colspan: span }, h('div.p-r2-open-in', ladder(view, el))));

  /* Levels: element | one cell per level, coarse to fine | used per match | its own exploit strategy */
  function boardLevels(view, open, toggle) {
    const t = h('table.ng-table.p-r2-board'), SPAN = 3 + MAXL, body = h('tbody');
    const lvCol = () => h('col.p-r2-c-lv', MAXL === 3 ? {} : { style: 'width:' + (48 / MAXL).toFixed(2) + '%' });      // the style sheet shares the room among three
    t.append(h('colgroup', [h('col.p-r2-c-el')].concat(Array.from({ length: MAXL }, lvCol), [h('col.p-r2-c-use'), h('col.p-r2-c-own')])));
    t.append(h('thead', h('tr', [h('th', 'Part · element'), h('th', { colspan: MAXL, html: 'Levels, simplest → full detail' }),
      h('th', { title: 'Mean count per match at full detail (the reference level): +1 whenever the part decided a settlement or a decision. Log scale. Each part counts in its own way: compare along a row, not between rows.', html: 'Used per match <span>' + BH.id + '</span>' }),
      h('th', { title: 'A strategy written to make this part matter (an exploit strategy): its count over the count under ' + BH.id + '. The check passes at ' + THRESH + ' or more.', html: 'Own exploit strategy <span>count over ' + BH.id + '</span>' })])));
    rec.dimensions.forEach(dim => {
      body.append(h('tr.p-r2-dim', h('th', { colspan: SPAN }, dim)));
      rec.elements.filter(e => e.dimension === dim).forEach(el => {
        const ve = view.elements[el.id], isOpen = open === el.id;
        const tr = h('tr.p-r2-row' + (isOpen ? '.is-open' : ''), { 'data-el': el.id, onclick: () => toggle(el.id) }, nameCell(el, isOpen));
        el.levels.forEach(l => { const lk = look(ve.levels[l.id]), ref = l.id === el.reference;
          tr.append(h('td.p-r2-lvc', h('span.p-r2-lv' + lk.cls + (ref ? '.is-ref' : ''), { title: l.id + ' · ' + nice(l.name) + ' · ' + lk.word + (ref ? ' · full detail (the reference level)' : '') }, [h('b', l.id), h('span', nice(l.name))]))); });
        for (let k = el.levels.length; k < MAXL; k++) tr.append(h('td.p-r2-nolv'));
        if (!view.usage) { tr.append(h('td.p-r2-usec.is-not', h('span.p-r2-use.is-not')), h('td.p-r2-own.is-not')); }
        else {
          const n = BH.counts[el.id], o = ownOf(el.id), r = o ? ratio(o, el.id) : 0, ok = !!o && o.check === 'pass';
          tr.append(h('td.p-r2-usec', [h('span.p-r2-use', {}, h('i', { style: '--value:' + barOf(n) + '%' })), h('span.p-r2-usen', n.toFixed(1))]));
          if (!o) tr.append(h('td.p-r2-own', { title: 'No strategy was written to make this part matter' }, h('span.p-r2-nobody', 'no strategy of its own')));
          else tr.append(h('td.p-r2-own', { title: o.id + ': ×' + r.toFixed(2) + ' of the ' + n + ' a match under ' + BH.id },
            [h('span.p-r2-pn', short(o)), h('b' + (ok ? '' : '.s-warn'), '×' + r.toFixed(2)), h('i.ng-sq' + (ok ? '.s-done' : '.s-warn')), ok ? '' : h('span.p-r2-nobody', 'nobody uses it')]));
        }
        body.append(tr);
        if (isOpen) body.append(openRow(view, el, SPAN));
      });
    });
    t.append(body); return t;
  }

  /* Strategies: the same rows under the the strategies. A mark where a strategy uses an element at least 1.3 times as
     much as the strongest baseline does: such a pair goes into R5's grid. */
  function boardMatrix(view, open, toggle) {
    const t = h('table.ng-table.p-r2-mx'), SPAN = 2 + BASE.length + EXP.length, body = h('tbody');
    t.append(h('colgroup', [h('col.p-r2-c-el')].concat(BASE.map(() => h('col.p-r2-c-b')), EXP.map(() => h('col.p-r2-c-x')), [h('col.p-r2-c-p')])));
    t.append(h('thead', [h('tr', [h('th', { rowspan: 2 }, 'Part · element'), h('th.p-r2-grp', { colspan: BASE.length, title: 'Mean count per match under the ' + (BASE.length === 2 ? 'two ' : '') + 'baselines' }, 'Baselines'), h('th.p-r2-grp', { colspan: EXP.length }, 'Exploit strategies · count over ' + BH.id), h('th', { rowspan: 2, title: 'Pairs of this part with a strategy, and the comparisons (cells) they make in ' + NG.stepName('r5') + ' (R5): pairs × simpler levels', html: 'Pairs → comparisons' })]),
      h('tr', BASE.map(p => h('th.is-num', { title: p.id }, short(p))).concat(EXP.map(p => h('th.p-r2-pol', { title: p.id }, [h('b', p.exploits), h('span', short(p))]))))]));
    rec.dimensions.forEach(dim => {
      body.append(h('tr.p-r2-dim', h('th', { colspan: SPAN }, dim)));
      rec.elements.filter(e => e.dimension === dim).forEach(el => {
        const isOpen = open === el.id, pairs = rec.pairs[el.id];
        const tr = h('tr.p-r2-row' + (isOpen ? '.is-open' : ''), { 'data-el': el.id, onclick: () => toggle(el.id) }, nameCell(el, isOpen));
        BASE.forEach(p => tr.append(h('td.is-num' + (p === BH ? '.p-r2-hard' : ''), p.counts[el.id].toFixed(1))));
        EXP.forEach(p => { const r = ratio(p, el.id), isOwn = p.exploits === el.id, tip = short(p) + ' on ' + el.id + ' ' + el.name + ': ×' + r.toFixed(2);
          if (isOwn && r >= THRESH) tr.append(h('td.p-r2-x.is-own', { title: tip + ' (its own strategy)' }, [h('i.p-r2-m.is-own'), r.toFixed(2)]));
          else if (isOwn) tr.append(h('td.p-r2-x.is-under', { title: tip + ' (its own strategy, under ' + THRESH + ')' }, [h('i.p-r2-m.is-under'), r.toFixed(2)]));
          else if (pairs.includes(p.id)) tr.append(h('td.p-r2-x.is-found', { title: tip + ' (found by the counts)' }, [h('i.p-r2-m.is-found'), r.toFixed(2)]));
          else tr.append(h('td.p-r2-x.is-none', { title: tip }, '·')); });
        tr.append(pairs.length ? h('td.p-r2-pairs', { html: '<b>' + pairs.length + '</b> → ' + pairs.length * lowered(el) }) : h('td.p-r2-pairs.s-warn', 'nobody uses it'));
        body.append(tr);
        if (isOpen) body.append(openRow(view, el, SPAN));
      });
    });
    t.append(body);
    t.append(h('tfoot', h('tr', [h('th', 'Exploit check')].concat(BASE.map(() => h('td')), EXP.map(p => h('td.p-r2-chk' + (p.check === 'pass' ? '.s-done' : '.s-warn'), { title: p.id + ': its own element ×' + ratio(p, p.exploits).toFixed(2) }, p.check)),
      [h('td.p-r2-pairs', { html: '<b>' + PAIRS.total + '</b> → ' + PAIRS.cells })]))));
    return t;
  }

  NG.panel('r2', {
    render(root, view, ctx) {
      const st = ctx.state; if (!st.tab) st.tab = 'levels';
      const failing = []; rec.elements.forEach(e => e.levels.forEach(l => { if (view.elements[e.id].levels[l.id] === 'failing') failing.push([e.id, l.id]); }));
      const open = st.touched ? st.open : (failing.length ? failing[0][0] : null);         // a failing switch opens its row until the viewer chooses
      const keep = sel => { st.focus = root.contains(document.activeElement) ? sel : null; };                              // a rebuild must not take the keyboard's place away
      const toggle = id => { st.touched = true; st.open = open === id ? null : id; keep('.p-r2-row[data-el="' + id + '"] .p-r2-name'); ctx.redraw(); };
      const openIt = id => { st.touched = true; st.open = id; keep('.p-r2-row[data-el="' + id + '"] .p-r2-name'); ctx.redraw(); };
      const old = root.querySelector('.p-r2-wrap'); if (old) st.left = old.scrollLeft;
      root.innerHTML = '';
      root.append(counts(view, failing, openIt));
      const seg = h('div.ng-seg', { role: 'group', 'aria-label': 'Columns of the board' }, [['levels', 'Levels'], ['strategies', 'Strategies']].map(([k, label]) =>
        h('button', { type: 'button', 'aria-pressed': String(st.tab === k), 'data-tab': k, onclick: () => { if (st.tab !== k) { st.tab = k; st.left = 0; keep('.ng-seg button[data-tab="' + k + '"]'); ctx.redraw(); } } }, label)));
      root.append(h('div.ng-sub.p-r2-sub', [h('span.ng-label', 'Every level of every part · the switch board'),
        h('span.ng-proposed', { tabindex: '0', title: 'This block reads records nanogame does not write yet: verify/unit.json (the state of every switch’s unit test, written by commands.test) and boundary/policies/usage.json (the usage counts of every strategy, the machine form of MATRIX.md)' }, 'needs a new record'), seg]));
      const key = h('ul.ng-key');
      if (st.tab === 'levels') {
        root.append(h('div.ng-table-wrap.p-r2-wrap', { 'data-scrolls': '' }, boardLevels(view, open, toggle)));
        const seen = {}; Object.values(view.elements).forEach(e => Object.values(e.levels).forEach(s => { seen[look(s).key] = look(s); }));
        ['pending', 'tested', 'failing', 'frozen'].forEach(k => { if (seen[k]) key.append(h('li', [h('i.p-r2-sw' + seen[k].cls), seen[k].word])); });
        key.append(h('li', [h('i.p-r2-sw.is-ref'), 'full detail (the reference level)']));
        if (view.usage) key.append(h('li', [h('i.ng-sq.s-done'), 'its own strategy uses the part ×' + THRESH.toFixed(1) + ' or more: the exploit check passes']), h('li', 'bars: log scale, each row its own measure'));
        else key.append(h('li', 'how often a match uses each part: not counted yet'));
      } else if (!view.usage) {
        root.append(h('p.p-r2-empty', 'No counts yet. The strategies and the pairing matrix come from the usage batch, after the last switch is tested.'));
      } else {
        root.append(h('div.ng-table-wrap.p-r2-wrap', { 'data-scrolls': '' }, boardMatrix(view, open, toggle)));
        key.append(h('li', [h('i.p-r2-m.is-own'), 'its own strategy, ×' + THRESH.toFixed(1) + ' or more · ' + PAIRS.own]), h('li', [h('i.p-r2-m.is-found'), 'found by the counts · ' + PAIRS.found]),
          h('li', [h('i.p-r2-m.is-under'), 'its own strategy, under ×' + THRESH.toFixed(1)]), h('li', BH.id + ' pairs with every element a strategy uses · ' + PAIRS.base));
      }
      if (key.firstChild) root.append(key);
      const wrap = root.querySelector('.p-r2-wrap'); if (wrap && st.left) wrap.scrollLeft = st.left;
      const f = st.focus && root.querySelector(st.focus); st.focus = null; if (f) f.focus({ preventScroll: true });
    }
  });
})();
