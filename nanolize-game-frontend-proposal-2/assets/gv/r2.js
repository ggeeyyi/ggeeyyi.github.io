/* r2 on screen: the kernel comes alive. Before there is a page, a game can still be seen as what happens in it: at
   each snapshot of its tests the kernel plays one match and writes down every event (a trace). Laid out as a score,
   the snapshots show the game filling in: new kinds of events appear as more rules run. Once the page exists, any
   element can be played at every one of its levels. No game here. */
(function () {
  'use strict';
  const NG = window.NG, RUN = window.NG_RUN, h = NG.h, gv = NG.gv, rec = NG.rec;
  const inK = (v, ids) => ids.filter(id => v.rules[id] >= 2).length;
  NG.gameView('r2', { render(root, v, ctx) { const st = ctx.state, traces = NG.has('traces') ? RUN.traces : null;
    if (ctx.first) { st.groups = h('ul.gv-r2-groups'); st.els = h('div.gv-r2-els'); st.stripBox = h('div.gv-r2-strip'); st.pick = null; const left = h('div');
      if (traces) { st.sc = gv.score(null); st.cap = h('p.gv-cap'); st.seg = gv.seg(traces.map((k, i) => [i, NG.clock(k.t, false)]), 0, k => { st.pick = +k; ctx.redraw(); }, 'The kernel at'); left.append(st.sc.el, st.cap); }
      else left.append(gv.lack('Before the page exists a game can only be seen as what happens in it. If the kernel wrote down the events of one match at each test snapshot, their score would stand here.', 3));
      root.append(h('div.ng-sub', [h('span.ng-label', 'On screen · the kernel comes alive'), h('span.ng-proposed', { title: 'a trace: the events of one match (step, kind, who, text), written by the kernel at each unit-test snapshot' }, 'needs a new record'), st.seg || null]),
        h('div.gv-r2-top', [left, h('div', [h('div.ng-sub', [h('span.ng-label', 'Rules that run, by group')]), st.groups])]),
        h('div.ng-sub', [h('span.ng-label', 'Any element at every level')]), st.els, st.stripBox);
      st.els.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.el = b.dataset.id; ctx.redraw(); } }); }
    if (traces) { const end = v.msSpan.r2 && v.msSpan.r2.t1 ? Math.min(v.t, v.msSpan.r2.t1) : v.t; let auto = 0; traces.forEach((k, i) => { if (k.t <= end) auto = i; }); const i = st.pick === null ? auto : st.pick;
      if (i !== st.shown) { st.shown = i; st.seg.pick(i); const k = traces[i]; NG.trace(k.file).then(t => { if (st.shown !== i) return; st.sc.score.set([t], {}); const kinds = new Set(t.events.map(e => e.kind)).size;
        st.cap.textContent = 'one match as the kernel of ' + NG.clock(k.t) + ' played it · ' + k.says + ' · ' + t.events.length + ' events of ' + kinds + ' kind' + (kinds === 1 ? '' : 's') + ' in ' + NG.num(t.ticks) + ' steps'; }); }
      st.seg.querySelectorAll('button').forEach((b, k) => { b.disabled = traces[k].t > v.t; }); }
    st.groups.innerHTML = rec.categories.map(g => { const ids = rec.rules.filter(r => r.category === g).map(r => r.id), n = inK(v, ids), s = n === ids.length ? 'done' : n ? 'active' : 'pending'; return '<li class="ng-pill s-' + s + '">' + g + ' <b>' + n + ' / ' + ids.length + '</b></li>'; }).join('');
    const worst = id => { const e = v.elements[id], ls = Object.values(e.levels); return !e.listed ? 'pending' : ls.includes('failing') ? 'failed' : ls.includes('listed') ? 'pending' : 'done'; };
    const failing = rec.elements.find(e => worst(e.id) === 'failed'), el = st.el || (failing ? failing.id : rec.elements[0].id), can = NG.has('page') && !!v.build;
    st.els.innerHTML = rec.elements.map(e => '<button type="button" class="ng-chip gv-r2-el" data-id="' + e.id + '" aria-pressed="' + (e.id === el) + '"><i class="ng-sq s-' + worst(e.id) + '"></i>' + e.id + ' <span>' + e.name + '</span></button>').join('');
    const key = el + '|' + can; if (key !== st.key) { st.key = key; st.stripBox.innerHTML = ''; st.strip = null;
      if (!can) st.stripBox.append(gv.lack(NG.has('page') ? 'The levels can be played side by side once the run has its page (R3). Until then the switches are tested, not seen: the table below.' : 'Playing a level needs the run’s page, and the page must take a seed, levels and a number of steps.', null));
      else { st.strip = gv.strip(el); st.stripBox.append(h('p.gv-r2-line', 'One seed at every level of ' + NG.EL[el].name + ', around the first step a lowered level’s rule state differs from the reference.'), st.strip.el); } }
    if (st.strip) st.strip.cells.forEach(c => { const s = v.elements[el].levels[c.id], ref = c.l === NG.EL[el].levels.length - 1; c.foot.innerHTML = ref ? '' : s === 'listed' || s === 'none' ? '<span class="ng-pill s-pending">no switch yet</span>' : s === 'failing' ? '<span class="ng-pill s-failed">its test fails</span>' : '<span class="ng-pill s-done">switch tested</span>'; });
  } });
})();
