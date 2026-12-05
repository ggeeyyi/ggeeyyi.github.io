/* What the game views share: a figure that plays a match or a scene, a strip that plays one situation at every level
   of an element, a pair that plays two runs of the same seed side by side, the small picture of a level, a switch. */
(function () {
  'use strict';
  const NG = window.NG, PO = window.PO, h = NG.h, gv = NG.gv = {};
  const ratio = f => { const r = (f[2] - f[0]) / (f[3] - f[1]); return Math.max(1.15, Math.min(2.6, r)); };

  /* a canvas that plays, under it one line. opts: what PO.reel takes (scene, seed, levels, fault, look, focus, view, hud, tint ...) */
  gv.fig = function (opts, cap, cls) { const cv = h('canvas.gv-cv'), c = h('figcaption.gv-cap', cap || ''), el = h('figure.gv-fig' + (cls ? '.' + cls : ''), [cv, c]);
    if (opts.scene && !opts.focus) opts.focus = PO.SCENES[opts.scene].focus; cv.style.aspectRatio = String(opts.ratio || (opts.focus ? ratio(opts.focus) : 1.5));
    return { el, cv, cap: c, reel: PO.reel(cv, opts) }; };

  /* two runs of one seed, side by side and in step: a leader and a follower. a, b: reel options; returns {el, A, B} */
  gv.pair = function (a, b, capA, capB) { const A = gv.fig(a, capA), B = gv.fig(Object.assign({ loop: false }, b), capB); B.reel.follow(A.reel); return { el: h('div.gv-pair', [A.el, B.el]), A, B }; };

  /* the outcome of a scene at given levels (scenes are short: this runs them to the end at once) */
  gv.outcome = (scene, levels, fault) => PO.outcome(PO.match({ scene, levels, fault }).run());

  /* one situation at every level of an element, coarse to reference, in step. Returns null for an element that has
     no scene. cells: [{l, id ('L1'), name, fig, out {key, text}, same (as the reference's outcome), head, foot}] */
  gv.strip = function (elId, o) { o = o || {}; const E = NG.EL[elId], sc = PO.SCENES[o.scene || elId]; if (!E || !sc) return null;
    const ref = PO.REF[elId], cells = [], box = h('div.gv-strip'), base = gv.outcome(o.scene || elId, Object.assign({}, o.levels)); let lead = null;
    for (let l = ref; l >= 0; l--) { const lv = Object.assign({}, o.levels, { [elId]: l }), out = l === ref ? base : gv.outcome(o.scene || elId, lv);
      const fig = gv.fig({ scene: o.scene || elId, levels: lv, look: o.look || 'white', speed: o.speed || 30, ids: o.ids !== false, hold: 1500, loop: l === ref, tint: o.tint ? o.tint(l) : null });
      if (l === ref) lead = fig.reel; else fig.reel.follow(lead);
      const head = h('div.gv-strip-h', [gv.glyph(elId, l), h('b', 'L' + l), h('span', E.levels[l].name), l === ref ? h('span.gv-ref', 'reference') : null]);
      fig.cap.textContent = out.text; if (out.key !== base.key) fig.cap.classList.add('is-other');
      const foot = h('div.gv-strip-f'), cell = h('div.gv-strip-c', [head, fig.el, foot]); cells.unshift({ l, id: 'L' + l, name: E.levels[l].name, fig, out, same: out.key === base.key, head, foot, el: cell }); }
    cells.forEach(c => box.append(c.el)); box.style.setProperty('--n', cells.length); return { el: box, cells, scene: sc }; };

  /* a segmented switch: items [[key, label]]; onpick(key). Returns the element; .pick(key) presses a button */
  gv.seg = function (items, cur, onpick, label) { const el = h('div.ng-seg', { role: 'group', 'aria-label': label || 'View' });
    el.pick = k => { el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === k))); };
    items.forEach(([k, text]) => el.append(h('button', { type: 'button', 'data-k': k, 'aria-pressed': String(k === cur), onclick: () => { el.pick(k); onpick(k); } }, text))); return el; };

  /* the small picture of one level of one element (28 x 20) */
  const G = {
    E01: ['<circle cx="14" cy="10" r="1.6" fill="currentColor"/>', '<circle cx="14" cy="10" r="6"/>', '<rect x="5" y="5" width="18" height="10" rx="5"/>'],
    E02: ['<circle cx="14" cy="10" r="1.6" fill="currentColor"/><circle cx="14" cy="10" r="7"/>', '<circle cx="14" cy="10" r="1.6" fill="currentColor"/><path d="M14 3a7 7 0 0 1 0 14"/>', '<circle cx="14" cy="10" r="1.6" fill="currentColor"/><path d="M17.5 3.9a7 7 0 0 1 0 12.2"/>'],
    E03: ['<path d="M3 10h22" stroke-width="1"/>', '<path d="M3 10h22" stroke-width="5" stroke-linecap="butt"/>'],
    E04: ['<circle cx="5" cy="14" r="1.6" fill="currentColor"/><path d="M23 6v8M19 10h8M20.2 7.2l5.6 5.6M25.8 7.2l-5.6 5.6" stroke-width="1"/>', '<circle cx="5" cy="14" r="1.6" fill="currentColor"/><path d="M8 13l15-3" stroke-dasharray="2 2.5"/><circle cx="24" cy="10" r="1.6"/>', '<circle cx="5" cy="14" r="1.6" fill="currentColor"/><path d="M7 12q8-12 16-1"/><circle cx="24" cy="12" r="1.6"/>'],
    E05: ['<path d="M14 4v12" stroke-width="2"/>', '<path d="M4 15h9"/><rect x="14" y="5" width="4" height="10" fill="currentColor"/>', '<path d="M4 15h9"/><rect x="14" y="5" width="2" height="10" fill="currentColor"/><rect x="18" y="5" width="2" height="10" fill="currentColor"/><rect x="22" y="5" width="2" height="10" fill="currentColor"/>'],
    E06: ['<path d="M4 15h20M5 15V8M14 15V8M23 15V8"/>', '<path d="M4 15h20M5 15V8M8 15v-4M11 15v-4M14 15V8M17 15v-4M20 15v-4M23 15V8"/>'],
    E07: ['<circle cx="14" cy="10" r="2.2" fill="currentColor"/>', '<circle cx="6" cy="10" r="2.2" fill="currentColor"/><path d="M10 10h12M19 7l3 3-3 3"/>', '<circle cx="6" cy="10" r="2.2" fill="currentColor"/><path d="M10 10h5M17 10h3M22 10h1.5M24.6 10h.6"/>'],
    E08: ['<circle cx="11" cy="10" r="5"/><circle cx="17" cy="10" r="5"/>', '<circle cx="8.5" cy="10" r="5"/><circle cx="19.5" cy="10" r="5"/><path d="M14 6v8" stroke-width="1"/>'],
    E09: ['<path d="M4 15h12L23 4"/>', '<path d="M4 15h7q6 0 9-6l3-5"/>'],
    E10: ['<path d="M4 10h20" stroke-dasharray="2 3" stroke-width="1"/>', '<rect x="4" y="7" width="6" height="6"/><rect x="11" y="7" width="6" height="6"/><rect x="18" y="7" width="6" height="6"/>', '<path d="M4 10h20" stroke-width="4" stroke-linecap="butt"/>'],
    E11: ['<path d="M3 14h22" stroke-dasharray="2 3" stroke-width="1"/>', '<path d="M3 15h5l2-7h8l2 7h5"/><path d="M14 10v4M12 12h4" stroke-width="1"/>'],
    E12: ['<path d="M14 5l5 9H9z"/><path d="M2 10h24" stroke-width="1"/>', '<path d="M14 5l5 9H9z"/><path d="M2 10h11l12 6" stroke-width="1"/>'],
    E13: ['<rect x="4" y="3" width="20" height="14" rx="2"/>', '<circle cx="14" cy="10" r="7"/><circle cx="14" cy="10" r="1.2" fill="currentColor"/>', '<path d="M14 10L9 5a7 7 0 1 0 10 0z"/><path d="M11 3h6" stroke-width="2.5" stroke-linecap="butt"/><circle cx="14" cy="10" r="1.2" fill="currentColor"/>'],
    E14: ['<circle cx="14" cy="10" r="5.5" stroke-dasharray="2 3" stroke-width="1"/>', '<circle cx="14" cy="10" r="5.5"/><path d="M11.5 7.5l5 5M16.5 7.5l-5 5" stroke-width="1"/>']
  };
  gv.glyph = function (elId, l) { const s = h('span.gv-glyph', { 'aria-hidden': 'true' }); s.innerHTML = '<svg viewBox="0 0 28 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + ((G[elId] || [])[l] || '') + '</svg>'; return s; };

  /* how a level stands in the records, as one of the interface's states (an effect is not a failure: 'effect') */
  gv.levelState = (view, elId, lid) => { const e = view.elements[elId], s = e ? e.levels[lid] : 'none';
    return { none: 'pending', listed: 'pending', switched: 'done', frozen: 'done', failing: 'failed', measuring: 'active', equivalent: 'done', effect: 'effect', uncertain: 'warn', void: 'failed', uncovered: 'warn' }[s] || 'pending'; };
})();
