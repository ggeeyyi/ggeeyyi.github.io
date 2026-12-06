/* r6 on screen: what is delivered. The run's page at the boundary levels, each element's own part of the picture
   in the state of its class; beside it who draws what (kernel, renderer, uncovered). A finished look would lie on
   top if the run had one. No game here. */
(function () {
  'use strict';
  const NG = window.NG, RUN = window.NG_RUN, h = NG.h, gv = NG.gv, rec = NG.rec;
  const opts = v => NG.frameOpts(v, 'r6') || NG.screenOpts(v);
  NG.gameView('r6', { render(root, v, ctx) { const st = ctx.state;
    if (ctx.first) { const o = opts(v), can = o.kind === 'page'; st.key = ''; st.who = h('div.gv-r6-who'); const left = h('div'); let seed = RUN.match.seed;
      if (can) { st.fig = gv.page({ levels: o.levels, marks: o.marks, seed }, '', { hold: 2200, next: () => { seed = seed % (RUN.match.seeds || 1) + 1; st.fig.frame.set({ seed }); } }); left.append(st.fig.el);
        if (!NG.has('look')) left.append(gv.lack('No finished look in this run. Where the rendering was run, its frames of a recorded match would lie on top of this picture, with a line to drag between the two.', null)); }
      else left.append(gv.lack(o.text || 'The run’s page would play the delivered game here.'));
      root.append(h('div.ng-sub', [h('span.ng-label', 'On screen · what is delivered')]), h('div.gv-r6-grid', [left, h('div.gv-r6-side', [h('span.ng-label', 'Who draws what'), st.who])])); }
    const o = opts(v), key = JSON.stringify([o.levels, o.marks]); if (st.fig && key !== st.key) { st.key = key; st.fig.frame.set({ levels: o.levels, marks: o.marks }, true); st.fig.cap.textContent = o.fin ? 'the run’s page at the boundary levels · what is delivered' : 'the delivery is being built: the page at the levels found'; }
    const row = (e, el) => '<li><b>' + e.id + '</b><span>' + e.name + '</span><i>' + (el.line ? el.line + ' ' + (e.levels.find(l => l.id === el.line) || {}).name : '') + '</i></li>';
    const grp = (cls, name, state, note) => { const list = rec.elements.filter(e => v.elements[e.id].cls === cls); return list.length ? '<div class="gv-r6-grp"><p><span class="ng-pill s-' + state + '">' + cls + ' · ' + list.length + '</span> ' + name + '</p><ul>' + list.map(e => row(e, v.elements[e.id])).join('') + '</ul>' + (note ? '<p class="gv-r6-note">' + note + '</p>' : '') + '</div>' : ''; };
    st.who.innerHTML = grp('K', 'the kernel decides it', 'done') + grp('D', 'left to the renderer', 'done', 'the kernel runs them at the coarsest level; how they look is the renderer’s') + grp('U', 'uncovered', 'warn', 'no strategy exercises it: kept at the reference') || '<p class="ng-stage-empty">The classes are not declared yet.</p>';
  } });
})();
