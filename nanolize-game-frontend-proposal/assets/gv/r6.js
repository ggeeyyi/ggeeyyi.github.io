/* r6 on screen: what is delivered. One match at the boundary levels in two forms, in step: the white-box the kernel
   plays and the finished look on top of it (a stand-in here; in a real run, the renderer's frames of that recording).
   Beside it: who draws what (kernel, renderer, uncovered), and what the renderer is told of each thing's look. */
(function () {
  'use strict';
  const NG = window.NG, PO = window.PO, h = NG.h, gv = NG.gv, rec = NG.rec;
  const TOLD = [['lancer', [8.9, 11.7, 11.6, 13.5]], ['warden', [11.25, 13.3, 13.95, 15.1]], ['mortar', [8.9, 18.5, 11.6, 20.3]], ['prism', [20.65, 10.1, 23.35, 11.9]], ['node', [13.55, 2.7, 20.45, 7.3]], ['core', [1.3, 14.2, 6.7, 17.8]]];
  function opts(v) { const o = NG.frameOpts(v, 'r6') || NG.screenOpts(v); return Object.assign(o, { at: 420, seed: 2, next: true, seeds: 8, hud: true, hp: true, look: 'white', view: null, pins: null, stamp: null }); }
  NG.gameView('r6', { render(root, v, ctx) { const st = ctx.state;
    if (ctx.first) { st.key = ''; const a = h('canvas.gv-r6-cv'), b = h('canvas.gv-r6-cv.gv-r6-top'), bar = h('i.gv-r6-bar'), o = opts(v);
      st.A = PO.reel(a, o); st.B = PO.reel(b, Object.assign({}, o, { look: 'final', loop: false, tint: {}, ghost: false })).follow(st.A); st.b = b; st.bar = bar;
      st.range = h('input.gv-r6-range', { type: 'range', min: 0, max: 100, value: 50, 'aria-label': 'Where the finished look begins' });
      const cut = () => { const p = st.range.value; b.style.clipPath = 'inset(0 0 0 ' + p + '%)'; bar.style.left = p + '%'; }; st.range.oninput = cut;
      st.cap = h('p.gv-cap'); st.who = h('div.gv-r6-who'); st.none = h('span.gv-r6-none', 'no frames yet');
      const told = h('ul.gv-r6-told'); TOLD.forEach(([id, focus]) => { const as = PO.ASSETS.find(x => x.id === id), f = gv.fig({ none: true, look: 'final', cast: true, focus, ratio: 1.5, pad: 0 }, ''); told.append(h('li', [f.el, h('div', [h('b', as.name), h('span', as.look)])])); });
      root.append(h('div.ng-sub', [h('span.ng-label', 'On screen · what is delivered'), h('span.ng-proposed', { title: 'the renderer’s frames of a recorded match, kept beside the white-box recording (the rendering segment, when it was run)' }, 'needs a new record')]),
        h('div.gv-r6-grid', [h('div', [h('div.gv-r6-wipe', [a, b, bar, h('span.gv-r6-tag.is-l', 'white-box · boundary levels'), h('span.gv-r6-tag.is-r', 'finished look'), st.none]), st.range, st.cap]),
          h('div.gv-r6-side', [h('span.ng-label', 'Who draws what'), st.who, h('span.ng-label.gv-r6-l2', 'What the renderer is told'), told])])); cut(); }
    const o = opts(v), key = JSON.stringify(o); if (key !== st.key) { st.key = key; st.A.set(o); st.B.set(Object.assign({}, o, { look: 'final', loop: false, tint: {}, ghost: false })); }
    const fin = !!o.fin; st.b.hidden = !fin; st.bar.hidden = !fin; st.range.hidden = !fin; st.none.hidden = fin;
    st.cap.textContent = fin ? 'one match, one seed, two forms in step · the look is a stand-in painted by this page' : 'the delivery is being built: the white-box at the levels found';
    const row = (e, el) => '<li>' + gv.glyph(e.id, el.lineIndex === null || el.lineIndex === undefined ? e.levels.length - 1 : el.lineIndex).outerHTML + '<b>' + e.id + '</b><span>' + e.name + '</span><i>' + (el.line || '') + '</i></li>';
    const grp = (cls, name, state, note) => { const list = rec.elements.filter(e => v.elements[e.id].cls === cls); return list.length ? '<div class="gv-r6-grp"><p><span class="ng-pill s-' + state + '">' + cls + ' · ' + list.length + '</span> ' + name + '</p><ul>' + list.map(e => row(e, v.elements[e.id])).join('') + '</ul>' + (note ? '<p class="gv-r6-note">' + note + '</p>' : '') + '</div>' : ''; };
    const html = grp('K', 'the kernel decides it', 'done') + grp('D', 'left to the renderer', 'done', 'the kernel runs them at L0; how they look is the renderer’s') + grp('U', 'uncovered', 'warn', 'no strategy exercises it: kept at the reference');
    st.who.innerHTML = html || '<p class="ng-stage-empty">The classes are not declared yet.</p>';
  } });
})();
