/* r3 on screen: the page itself. The run's own page in a frame, on the frontend's clock, and beside it what the
   page says is happening: the score of the match so far and the last events in its own words. If the page can show
   its things one at a time, they are listed under it. */
(function () {
  'use strict';
  const NG = window.NG, RUN = window.NG_RUN, h = NG.h, gv = NG.gv;
  NG.gameView('r3', { render(root, v, ctx) { const st = ctx.state, kind = !v.build ? 'none' : NG.has('page') ? 'page' : 'lack';
    if (kind !== st.kind) { st.kind = kind; root.innerHTML = '';
      if (kind === 'page') { let seed = RUN.match.seed; st.ev = []; st.last = -1; st.n = 0;
        st.fig = gv.page({ seed }, '', { hold: 2200, next: () => { seed = seed % (RUN.match.seeds || 1) + 1; st.fig.frame.set({ seed }); } });
        st.sc = gv.score(null); st.feed = h('ol.gv-r3-feed'); st.facts = h('p.gv-r3-facts'); st.things = h('div.gv-r3-things'); const f = st.fig.frame;
        f.onStep = (fr, m) => { if (m.step < st.last) st.ev = []; st.last = m.step; const add = m.events || []; add.forEach(e => st.ev.push(e));
          if (add.length || st.n++ % 12 === 0) st.sc.score.set([{ events: st.ev, ticks: fr.of || m.step }], {}); st.sc.score.head(m.step);
          if (add.length) st.feed.innerHTML = st.ev.slice(-8).map(l => '<li><span>' + l.step + '</span>' + NG.esc(l.text) + (l.element ? '<i>' + l.element + '</i>' : '') + '</li>').join('');
          st.facts.textContent = 'step ' + fr.step + ' · seed ' + fr.o.seed + (fr.hash === null || fr.hash === undefined ? '' : ' · state ' + ('0000000' + (fr.hash >>> 0).toString(16)).slice(-8)) + (fr.outcome ? ' · ' + fr.outcome.text : '');       /* a page says no state before the first step */
          if (!st.listed) { st.listed = true; if (fr.things.length) { let one = null; const pic = h('div.gv-r3-thing'), say = h('p.gv-cap');
              st.things.append(h('div.ng-sub', [h('span.ng-label', 'What the page can show alone')]), h('div.gv-r3-tgrid', [h('div.gv-r3-tlist', fr.things.map(t => h('button.ng-chip', { type: 'button', onclick: e => { st.things.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
                say.textContent = t.name + (t.kind ? ' · ' + t.kind : '') + (t.about ? ' · ' + t.about : ''); if (!one) { one = NG.host.frame(pic, { thing: t.id }); } else one.set({ thing: t.id }); } }, t.name))), h('div', [pic, say])])); } } };
        /* reduced motion: the clock shows one still step; it is asked for here too, so that what the page says of the steps up to it is heard */
        if (NG.host.calm()) f.seek(RUN.match.poster || Math.round(f.rate * 40)).then(m => { if (m && m.step !== undefined && f.onStep) f.onStep(f, m); });
        const sp = gv.seg([['1', '1×'], ['2', '2×'], ['6', '6×']], '2', k => { st.fig.group.o.speed = f.rate * +k; }, 'Speed');
        root.append(h('div.ng-sub', [h('span.ng-label', 'On screen · the page itself'), h('div.gv-r3-ctl', [sp])]), h('div.gv-r3-grid', [st.fig.el, h('div.gv-r3-side', [h('span.ng-label', 'What the page says is happening'), st.sc.el, st.feed, st.facts])]), st.things); }
      else root.append(h('div.ng-sub', [h('span.ng-label', 'On screen · the page itself')]), gv.lack(kind === 'none' ? 'The page is not built yet.' : 'The run has its page, but the page cannot be told what to play. It could only be shown as it is, playing by itself: no events, no levels to pick, nothing to compare.', 3)); }
    if (kind === 'page') { const k = v.build.bytes + '|' + v.build.external; if (k !== st.k) { st.k = k; st.fig.cap.textContent = 'the run’s own page in a frame · one file, ' + NG.num(v.build.bytes) + ' bytes' + (v.build.external ? ' · ' + v.build.external + ' request to outside' : ''); } }
  } });
})();
