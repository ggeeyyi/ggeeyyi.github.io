/* Making of: the simple page's device, opened along the run. A tile is the layer a step makes, under the device's own
   name and colour for it (01 RULES, 02 KERNEL, 03 SCREEN, the kernel frozen, 04 RENDERER, the CARTRIDGE sealed), with
   the game as it stood when that step ended: one frame each. The frame of the step at work follows the run; a frame
   plays while the pointer is on it. Each frame is whatever the run had by then (screen.js): words, then events, then
   its own picture. A layer not made yet is a dashed slot with no frame. */
(function () {
  'use strict';
  const NG = window.NG, h = NG.h;
  /* step → the layer it makes: [the slot's number, its name, the colour the simple page gives it] */
  const LAYER = { r1: ['01', 'Rules', 'ok'], r2: ['02', 'Kernel', 'ok'], r3: ['03', 'Screen', 'white'], r4: ['02', 'Kernel', 'ok'], r5: ['04', 'Renderer', 'render'], r6: ['', 'Cartridge', 'white'] };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's'), set = (el, s) => { if (el._s !== s) { el._s = s; el.textContent = s; } };
  NG.mountMaking = function (box, note) {
    const ids = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'], tiles = {};
    ids.forEach(id => { const m = NG.msOf(id), L = LAYER[id], pic = h('div.mk-pic'), cap = h('span.mk-what'), num = h('span');
      const t = h('button.mk-tile', { type: 'button', 'data-ms': id, style: '--c: var(--' + L[2] + ')', title: 'Step ' + m.n + ' · ' + NG.stepName(id) + ' (' + m.name + ' · ' + m.title + '): open its detail' },
        [h('span.mk-head', h('span.mk-slot', [h('i'), L[0] ? h('small', L[0]) : null, h('b', L[1]), num])), pic, h('span.mk-step', [h('b', 'Step ' + m.n + ' · ' + NG.stepName(id)), h('small', m.name)]), cap]);
      const T = tiles[id] = { el: t, pic, cap, num, scr: NG.mountScreen(pic, true), over: false, live: false }; box.append(t);
      t.addEventListener('pointerenter', () => { T.over = true; T.scr.pause(false); });
      t.addEventListener('pointerleave', () => { T.over = false; T.scr.pause(!T.live); }); });
    box.addEventListener('click', e => { const t = e.target.closest('[data-ms]'); if (t) window.postMessage({ ng_m: t.dataset.ms }, '*'); });
    /* the live number on the slot, as on the device; then what the step left, in a line */
    const live = (v, id) => { const c = v.counts;
      if (id === 'r1') return c.rules.written + ' / ' + c.rules.total;
      if (id === 'r2') return plural(c.rules.kernel, 'rule');
      if (id === 'r3') return v.build ? 'one page' : 'being built';
      if (id === 'r4') return v.freeze ? 'frozen' : 'in checks';
      if (id === 'r5') { const s = NG.split(v); return s.rend ? plural(s.rend, 'part') : 'none yet'; }
      return v.done ? 'sealed' : 'being packed'; };
    const words = (v, id) => { const c = v.counts, st = v.msState[id];
      if (id === 'r1') return plural(c.rules.written, 'rule') + ' written · ' + plural(c.elements.listed, 'part') + ' found';
      if (id === 'r2') return 'plays by ' + c.rules.kernel + ' of ' + c.rules.total + ' rules · runs ' + c.levels.switched + ' of ' + c.levels.total + ' levels';
      if (id === 'r3') return v.build ? 'the game as one page · ' + NG.num(v.build.bytes) + ' bytes' : 'the page is being built';
      if (id === 'r4') return plural(c.rounds, 'round') + ' of checks' + (v.freeze ? ' · kernel frozen at ' + String(v.freeze.hash).slice(0, 7) : ' · not frozen yet');
      if (id === 'r5') { const s = NG.split(v); return st === 'done' || v.r5.declared ? s.simp + ' run simpler · ' + s.rend + ' left to the renderer · ' + s.full + ' at full detail' : c.cells.decided + ' of ' + c.cells.total + ' comparisons decided'; }
      return v.done ? 'delivered · ' + (v.build ? NG.num(v.build.bytes) + ' bytes' : '') : 'the delivery is being packed'; };
    return function show(v) {
      let off = 0;
      ids.forEach(id => { const T = tiles[id], st = v.msState[id], o = NG.frameOpts(v, id); T.live = st === 'active' || st === 'warn';
        const none = !o || o.kind === 'none'; if (none) off++;
        const c = 'mk-tile s-' + st + (none ? ' is-off' : ''); if (T.el.className !== c) T.el.className = c;
        if (none) { set(T.cap, ''); set(T.num, ''); T.pic.hidden = true; return; }
        T.pic.hidden = false; set(T.num, live(v, id)); set(T.cap, words(v, id)); T.scr.show(o); T.scr.pause(!(T.live || T.over)); });
      if (note) set(note, 'The device of the simple page, opened along the run: each layer as it stood when its step ended, in the order the layers are made. A frame plays under the pointer; a click opens that step’s detail.'
        + (off ? ' ' + (off === ids.length ? 'No layer is made yet' : plural(off, 'layer') + (off === 1 ? ' is' : ' are') + ' not made yet') + ': a dashed slot fills when the run reaches its step.' : ''));
    };
  };
})();
