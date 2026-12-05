/* Making of: the game as it stood at the end of each milestone, one frame each, the same seed and the same moment in
   all of them. The frame of the milestone at work follows the run; a frame plays while the pointer is on it. */
(function () {
  'use strict';
  const NG = window.NG, PO = window.PO, h = NG.h;
  NG.mountMaking = function (box) {
    const ids = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'], tiles = {};
    ids.forEach(id => { const m = NG.msOf(id), cv = h('canvas.mk-cv'), cap = h('span.mk-what'), t = h('button.mk-tile', { type: 'button', 'data-ms': id }, [h('span.mk-n', m.name + ' · ' + m.title), h('div.mk-pic', cv), cap]);
      tiles[id] = { el: t, cv, cap, reel: null, key: '' }; box.append(t);
      t.addEventListener('pointerenter', () => { tiles[id].over = true; if (tiles[id].reel) tiles[id].reel.paused = false; });
      t.addEventListener('pointerleave', () => { tiles[id].over = false; if (tiles[id].reel && !tiles[id].live) tiles[id].reel.paused = true; }); });
    box.addEventListener('click', e => { const t = e.target.closest('[data-ms]'); if (t) window.postMessage({ ng_m: t.dataset.ms }, '*'); });
    const words = (v, id) => { const c = v.counts, st = v.msState[id];
      if (id === 'r1') return c.rules.written + ' rules on cards · ' + c.elements.listed + ' elements';
      if (id === 'r2') return c.rules.kernel + ' rules run · ' + c.levels.switched + ' of ' + c.levels.total + ' level switches';
      if (id === 'r3') return v.build ? 'one page · ' + NG.num(v.build.bytes) + ' bytes' : 'no page yet';
      if (id === 'r4') return c.rounds + ' round' + (c.rounds === 1 ? '' : 's') + (v.freeze ? ' · frozen ' + String(v.freeze.hash).slice(0, 7) : ' · not frozen');
      if (id === 'r5') return st === 'done' || v.r5.declared ? c.classes.K + ' in the kernel · ' + c.classes.D + ' to the renderer · ' + c.classes.U + ' uncovered' : c.cells.decided + ' of ' + c.cells.total + ' cells decided';
      return v.done ? 'delivered · the look on top' : 'building the delivery'; };
    return function show(v) {
      ids.forEach(id => { const T = tiles[id], st = v.msState[id], o = NG.frameOpts(v, id); T.el.className = 'mk-tile s-' + st; T.live = st === 'active' || st === 'warn';
        if (!o) { T.cap.textContent = 'not reached'; T.cv.hidden = true; return; } T.cv.hidden = false; T.cap.textContent = words(v, id);
        const key = JSON.stringify(o); if (key === T.key) return; T.key = key;
        if (!T.reel) T.reel = PO.reel(T.cv, o); else T.reel.set(o); T.reel.paused = !(T.live || T.over); }); };
  };
})();
