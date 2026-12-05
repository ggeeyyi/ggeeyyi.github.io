/* r3 on screen: the page itself. The white-box match as the page plays it (in a real run: the run's own
   web/index.html in a frame), what the player sees or everything, and the events the page exports as they happen. */
(function () {
  'use strict';
  const NG = window.NG, PO = window.PO, h = NG.h, gv = NG.gv;
  function opts(v, st) { const o = NG.frameOpts(v, 'r3') || NG.screenOpts(v); return Object.assign(o, { at: 240, seed: 5, next: true, seeds: 8, hud: true, hp: true, pins: null, stamp: null, spy: false, view: o.look === 'white' ? st.side : null, speed: st.speed }); }
  NG.gameView('r3', { render(root, v, ctx) { const st = ctx.state;
    if (ctx.first) { st.side = 0; st.speed = 60; st.key = ''; st.last = -99;
      st.fig = gv.fig(Object.assign(opts(v, st), { ratio: 1.5 }), ''); st.feed = h('ol.gv-r3-feed'); st.facts = h('p.gv-r3-facts');
      st.fig.reel.o.on = r => { const S = r.S; if (!S || Math.abs(S.tick - st.last) < 8) return; st.last = S.tick;
        st.facts.textContent = 'tick ' + S.tick + ' · seed ' + S.seed + ' · ' + S.units.filter(u => !u.side).length + ' against ' + S.units.filter(u => u.side).length + ' units';
        st.feed.innerHTML = S.log.slice(-9).map(l => '<li><span>' + l.tick + '</span>' + NG.esc(l.text) + (l.el ? '<i>' + l.el + '</i>' : '') + '</li>').join(''); };
      const set = () => { st.key = ''; ctx.redraw(); };
      st.seg = gv.seg([['0', 'What the player sees'], ['all', 'Everything']], '0', k => { st.side = k === '0' ? 0 : null; set(); }, 'Whose view');
      st.sp = gv.seg([['30', '1×'], ['60', '2×'], ['180', '6×']], '60', k => { st.speed = +k; set(); }, 'Speed');
      root.append(h('div.ng-sub', [h('span.ng-label', 'On screen · the page itself'), h('div.gv-r3-ctl', [st.sp, st.seg])]),
        h('div.gv-r3-grid', [st.fig.el, h('div.gv-r3-side', [h('span.ng-label', 'Events, as the page exports them'), st.feed, st.facts])])); }
    const o = opts(v, st), key = JSON.stringify(o); if (key === st.key) return; st.key = key; st.fig.reel.set(o); st.seg.hidden = o.look !== 'white';
    st.fig.cap.textContent = !v.build ? 'no page yet · the kernel as it runs without one' : 'the white-box page · one file, ' + NG.num(v.build.bytes) + ' bytes' + (v.build.external ? ' · ' + v.build.external + ' request to outside' : '') + ' · in a real run, the run’s own page in a frame';
  } });
})();
