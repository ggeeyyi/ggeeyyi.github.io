/* r2 on screen: the kernel plays by itself. Before there is a page, a game can still be watched as what happens in
   it: at each snapshot of its tests the kernel plays one match and writes down every event and where things are (a
   trace). The bench replays it (bench.js) beside the rulebook, card by card, as its rules enter the kernel (book.js).
   Once the page exists, any element can be played at every one of its levels. No game here. */
(function () {
  'use strict';
  const NG = window.NG, h = NG.h, gv = NG.gv, rec = NG.rec;
  NG.gameView('r2', { render(root, v, ctx) { const st = ctx.state;
    if (ctx.first) { st.els = h('div.gv-r2-els'); st.stripBox = h('div.gv-r2-strip'); const book = h('div.gv-r2-book'), bench = h('div.gv-r2-bench');
      root.append(h('div.ng-sub', [h('span.ng-label', 'On screen · the kernel plays by itself'), h('span.ng-proposed', { title: 'a trace: the events of one match (step, kind, who, text) and where things are, written by the kernel at each unit-test snapshot' }, 'needs a new record')]),
        h('div.gv-r2-top', [book, bench]), h('div.ng-sub', [h('span.ng-label', 'Any element at every level')]), st.els, st.stripBox);
      st.book = NG.book(book, { compact: true }); st.bench = NG.bench(bench);
      st.els.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.el = b.dataset.id; ctx.redraw(); } }); }
    st.book.show(v); st.bench.show(v);
    const worst = id => { const e = v.elements[id], ls = Object.values(e.levels); return !e.listed ? 'pending' : ls.includes('failing') ? 'failed' : ls.includes('listed') ? 'pending' : 'done'; };
    const failing = rec.elements.find(e => worst(e.id) === 'failed'), el = st.el || (failing ? failing.id : rec.elements[0].id), can = NG.has('page') && !!v.build;
    st.els.innerHTML = rec.elements.map(e => '<button type="button" class="ng-chip gv-r2-el" data-id="' + e.id + '" aria-pressed="' + (e.id === el) + '"><i class="ng-sq s-' + worst(e.id) + '"></i>' + e.id + ' <span>' + e.name + '</span></button>').join('');
    const key = el + '|' + can; if (key !== st.key) { st.key = key; st.stripBox.innerHTML = ''; st.strip = null;
      if (!can) st.stripBox.append(gv.lack(NG.has('page') ? 'The levels can be played side by side once the run has its page (R3). Until then the switches are tested, not seen: the table below.' : 'Playing a level needs the run’s page, and the page must take a seed, levels and a number of steps.', null));
      else { st.strip = gv.strip(el); st.stripBox.append(h('p.gv-r2-line', 'One seed at every level of ' + NG.EL[el].name + ', around the first step a lowered level’s rule state differs from the reference.'), st.strip.el); } }
    if (st.strip) st.strip.cells.forEach(c => { const s = v.elements[el].levels[c.id], ref = c.l === NG.EL[el].levels.length - 1; c.foot.innerHTML = ref ? '' : s === 'listed' || s === 'none' ? '<span class="ng-pill s-pending">no switch yet</span>' : s === 'failing' ? '<span class="ng-pill s-failed">its test fails</span>' : '<span class="ng-pill s-done">switch tested</span>'; });
  } });
})();
