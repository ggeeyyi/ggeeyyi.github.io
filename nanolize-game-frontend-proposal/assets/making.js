/* Making of: the game as it stood at the end of each milestone, one frame each. The frame of the milestone at work
   follows the run; a frame plays while the pointer is on it. Each frame is whatever the run had by then (screen.js):
   words, then events, then its own picture. */
(function () {
  'use strict';
  const NG = window.NG, h = NG.h;
  NG.mountMaking = function (box) {
    const ids = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'], tiles = {};
    ids.forEach(id => { const m = NG.msOf(id), pic = h('div.mk-pic'), cap = h('span.mk-what'), t = h('button.mk-tile', { type: 'button', 'data-ms': id }, [h('span.mk-n', m.name + ' · ' + m.title), pic, cap]);
      const T = tiles[id] = { el: t, pic, cap, scr: NG.mountScreen(pic, true), over: false, live: false }; box.append(t);
      t.addEventListener('pointerenter', () => { T.over = true; T.scr.pause(false); });
      t.addEventListener('pointerleave', () => { T.over = false; T.scr.pause(!T.live); }); });
    box.addEventListener('click', e => { const t = e.target.closest('[data-ms]'); if (t) window.postMessage({ ng_m: t.dataset.ms }, '*'); });
    const words = (v, id) => { const c = v.counts, st = v.msState[id];
      if (id === 'r1') return c.rules.written + ' rules on cards · ' + c.elements.listed + ' elements';
      if (id === 'r2') return c.rules.kernel + ' rules run · ' + c.levels.switched + ' of ' + c.levels.total + ' level switches';
      if (id === 'r3') return v.build ? 'one page · ' + NG.num(v.build.bytes) + ' bytes' : 'no page yet';
      if (id === 'r4') return c.rounds + ' round' + (c.rounds === 1 ? '' : 's') + (v.freeze ? ' · frozen ' + String(v.freeze.hash).slice(0, 7) : ' · not frozen');
      if (id === 'r5') return st === 'done' || v.r5.declared ? c.classes.K + ' in the kernel · ' + c.classes.D + ' to the renderer · ' + c.classes.U + ' uncovered' : c.cells.decided + ' of ' + c.cells.total + ' cells decided';
      return v.done ? 'delivered · ' + (v.build ? NG.num(v.build.bytes) + ' bytes' : '') : 'building the delivery'; };
    return function show(v) {
      ids.forEach(id => { const T = tiles[id], st = v.msState[id], o = NG.frameOpts(v, id); T.el.className = 'mk-tile s-' + st; T.live = st === 'active' || st === 'warn';
        if (!o || o.kind === 'none') { T.cap.textContent = 'not reached'; T.pic.hidden = true; return; } T.pic.hidden = false; T.cap.textContent = words(v, id); T.scr.show(o); T.scr.pause(!(T.live || T.over)); }); };
  };
})();
