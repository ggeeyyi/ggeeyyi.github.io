/* Ember Duel's render contract: the kernel's state as plain geometry, the way the page exports it every tick (the
   frontend's painter and the renderer read this; neither knows the game). Side view: x right, y up, metres, the
   ground at y = 0. Parts carry the element they belong to (`el`) and its level (`lv`); the elements of time have a
   geometry too (a bar over the fighter's head). No DOM: the page uses it, and so does the clip export under node. */
(function (root) {
  'use strict';
  const DU = root.DU, W = DU.W, H = DU.H, M = DU.MOVES, rd = v => Math.round(v * 100) / 100, P = (x, y) => [rd(x), rd(y)];
  const box = (b, more) => Object.assign({ s: 'polygon', p: [P(b[0], b[1]), P(b[2], b[1]), P(b[2], b[3]), P(b[0], b[3])] }, more);
  const arc = (x0, dir, n) => { const p = []; for (let k = 0; k <= n; k++) { const q = k / n; p.push(P(x0 + dir * DU.FWD * q, 4 * DU.APEX * q * (1 - q))); } return p; };
  /* what does not move, at the levels the kernel runs at: the ground with a mark every 2 m, the two edges (F08) */
  DU.statics = function (L) { L = L || DU.REF; const e = L.F08, edge = x => ({ s: 'segment', a: [x, 0], b: [x, H], w: e === 2 ? .16 : .04, el: 'F08', lv: e, dash: e === 0 }), g = [{ s: 'segment', a: [0, 0], b: [W, 0], w: .06 }];
    for (let x = 2; x < W; x += 2) g.push({ s: 'segment', a: [x, 0], b: [x, .14], w: .03 });
    return [{ id: 'ground', c: 'stage', o: null, g }, { id: 'edge-1', c: 'stage', o: null, g: [edge(0)] }, { id: 'edge-2', c: 'stage', o: null, g: [edge(W)] }]; };
  /* a fighter: where it can be hit (F02), which way it faces (F09), its guard (F12), the box its attack hits with on
     this tick (F01) and when the move can hit (F03), its stun (F04), slide (F05), hop (F06), wake-up (F10), a kept command (F11) */
  function parts(S, f) { const L = S.L, g = [], x = f.x, y = f.y, d = f.face, hb = DU.hurt(S, f), top = hb.reduce((m, b) => Math.max(m, b[3]), 0), inv = f.st === 'down' || f.st === 'wake';
    hb.forEach(b => g.push(box(b, inv ? { el: 'F02', lv: L.F02, dash: true } : { el: 'F02', lv: L.F02 })));
    if (f.st !== 'down') g.push({ s: 'polygon', p: [P(x + d * .4, top - .4), P(x + d * .62, top - .28), P(x + d * .4, top - .16)], el: 'F09', lv: L.F09 });
    if (f.st === 'guard' || f.st === 'block') { const one = L.F12 === 0; g.push({ s: 'segment', a: P(x + d * .56, y + (one || f.gh === 'low' ? 0 : .9)), b: P(x + d * .56, y + (one || f.gh === 'high' ? 1.8 : .9)), w: .08, el: 'F12', lv: L.F12 }); }
    if (f.box) g.push(box(f.box, { el: 'F01', lv: L.F01, fx: true }));
    if (f.st === 'move' && DU.STRIKE[f.mv]) { const m = M[f.mv], n = m.su + m.ac + m.rc, yb = rd(top + .28), at = k => rd(x - .4 + .8 * k / n), e = L.F03;
      g.push({ s: 'segment', a: [at(0), yb], b: [at(f.mt), yb], w: .03 });
      g.push({ s: 'segment', a: [at(e ? m.su : 0), yb], b: [at(e === 0 ? n : e === 1 ? m.su + 1 : m.su + m.ac), yb], w: .1, el: 'F03', lv: e }); }
    if ((f.st === 'hit' || f.st === 'block') && f.t > 0) g.push({ s: 'segment', a: P(x - .4, top + .28), b: P(x - .4 + .8 * Math.min(1, f.t / 20), top + .28), w: .06, el: 'F04', lv: L.F04 });
    if (f.st === 'wake') g.push({ s: 'circle', c: P(x, .9), r: 1.1, el: 'F10', lv: L.F10, dash: true });
    if (f.pv) g.push({ s: 'segment', a: P(f.px, .06), b: P(x, .06), w: .03, el: 'F05', lv: L.F05, dash: true, fx: true });
    if (f.air) g.push({ s: 'polyline', p: arc(f.air.lx, f.air.dir, 8), w: .03, el: 'F06', lv: L.F06, dash: true, fx: true });
    if (f.buf) g.push({ s: 'circle', c: P(x, top + .5), r: .07, el: 'F11', lv: L.F11, fill: true });
    return g; }
  /* one tick: what moves or changes */
  DU.frame = function (S) { const L = S.L, T = S.tick, ents = [];
    for (const f of S.f) ents.push({ id: f.id, c: 'fighter', o: f.side, hp: [f.hp, DU.HP], a: DU.stateOf(f), g: parts(S, f) });
    for (const e of S.embers) ents.push({ id: e.id, c: 'ember', o: e.o, g: [{ s: 'circle', c: P(e.x, e.y), r: M.ember.r, el: 'F07', lv: L.F07, fill: true }] });
    for (const e of S.fx) { const age = T - e.t0;
      if (e.k === 'hit' && age <= 8) ents.push({ id: 'hit-' + e.t0 + '-' + Math.round(e.x * 10), c: e.mv, o: null, g: [{ s: 'circle', c: P(e.x, e.y), r: rd(.12 + .04 * age), fx: true }] });
      else if (e.k === 'block' && age <= 8) ents.push({ id: 'block-' + e.t0 + '-' + Math.round(e.x * 10), c: 'guard', o: null, g: [{ s: 'arc', c: P(e.x, e.y), r: .62, f: e.dir > 0 ? 180 : 0, span: 70, el: 'F12', lv: L.F12, fx: true }] });
      else if (e.k === 'streak' && age <= 6) ents.push({ id: 'streak-' + e.t0 + '-' + e.side, c: 'ember', o: e.side, g: [{ s: 'polyline', p: [P(e.x0, e.y), P(e.x1, e.y)], w: .05, el: 'F07', lv: L.F07, fx: true }] });
      else if (e.k === 'puff' && age <= 8) ents.push({ id: 'puff-' + e.t0, c: 'ember', o: null, g: [{ s: 'circle', c: P(e.x, e.y), r: rd(.15 + .05 * age), el: 'F07', lv: L.F07, fx: true }] });
      else if ((e.k === 'push' || e.k === 'blink') && age <= 10) ents.push({ id: e.k + '-' + e.t0 + '-' + e.id, c: e.k === 'push' ? 'stun' : 'hop', o: null, g: [{ s: 'segment', a: P(e.x0, .06), b: P(e.x1, .06), w: .03, el: e.k === 'push' ? 'F05' : 'F06', lv: e.k === 'push' ? L.F05 : L.F06, dash: true, fx: true }] }); }
    return { t: T, ents, note: 'tick ' + T + ' · state ' + ('0000000' + DU.hash(S).toString(16)).slice(-8) }; };
  /* a thing alone, around the origin (it stands on y = 0 and faces right): what a card of the codex draws. A move is
     the fighter and the boxes of its active frames; dashed: where it began, or what nothing hits */
  DU.shapeOf = function (id) { const L = DU.REF, S = { L }, man = (x, st, mv, mt) => ({ x, y: 0, face: 1, st: st || 'stand', mv: mv || null, mt: mt || 0 }), body = (f, more) => DU.hurt(S, f).map(b => box(b, more)),
      nose = (x, top) => ({ s: 'polygon', p: [P(x + .4, top - .4), P(x + .62, top - .28), P(x + .4, top - .16)], el: 'F09', lv: L.F09 }),
      move = (mv, at, frames) => { const m = M[mv], g = body(man(at, 'move', mv, m.su + 1), { el: 'F02', lv: L.F02 }); frames.forEach(r => g.push(box([at, m.y[0], at + r, m.y[1]], { el: 'F01', lv: L.F01 }))); return g; };
    return { stage: DU.statics(L).reduce((g, e) => g.concat(e.g), []),
      round: [{ s: 'circle', c: [0, 1.3], r: .9 }, { s: 'segment', a: [0, 1.3], b: [0, 1.95], w: .06 }, { s: 'segment', a: [0, 1.3], b: [.45, 1.3], w: .06 }, { s: 'segment', a: [-3.2, 2.7], b: [-.5, 2.7], w: .2 }, { s: 'segment', a: [.5, 2.7], b: [2.1, 2.7], w: .2 }, { s: 'segment', a: [2.1, 2.7], b: [3.2, 2.7], w: .04 }],
      fighter: body(man(0), { el: 'F02', lv: L.F02 }).concat([nose(0, 1.8)]),
      jab: move('jab', 0, M.jab.fr), sweep: move('sweep', 0, M.sweep.fr),
      lunge: body(man(0), { dash: true }).concat(move('lunge', M.lunge.carry, [M.lunge.max]), [{ s: 'segment', a: [0, .06], b: [M.lunge.carry, .06], w: .04 }]),
      hop: body(man(0), { dash: true }).concat(body({ x: 1.2, y: 1.6, face: 1, st: 'air' }, { el: 'F02', lv: L.F02 }), [{ s: 'polyline', p: arc(0, 1, 12), w: .03, el: 'F06', lv: L.F06, dash: true }, { s: 'segment', a: [-.6, 0], b: [3.2, 0], w: .04 }]),
      ember: body(man(0, 'move', 'ember', 17), { el: 'F02', lv: L.F02 }).concat([{ s: 'circle', c: [2.4, M.ember.y], r: M.ember.r, el: 'F07', lv: L.F07, fill: true }, { s: 'polyline', p: [[.6, M.ember.y], [2.1, M.ember.y]], w: .03, dash: true }]),
      guard: body(man(0), { el: 'F02', lv: L.F02 }).concat([nose(0, 1.8), { s: 'segment', a: [.56, .9], b: [.56, 1.8], w: .08, el: 'F12', lv: L.F12 }, { s: 'segment', a: [.7, 0], b: [.7, .9], w: .08, el: 'F12', lv: L.F12, dash: true }]),
      stun: body(man(0, 'down'), { el: 'F02', lv: L.F02, dash: true }).concat([{ s: 'circle', c: [0, .9], r: 1.1, el: 'F10', lv: L.F10, dash: true }, { s: 'segment', a: [-1.6, .06], b: [-.8, .06], w: .03, el: 'F05', lv: L.F05, dash: true }, { s: 'segment', a: [-.4, 1.5], b: [.4, 1.5], w: .06, el: 'F04', lv: L.F04 }])
    }[id] || []; };
})(typeof window !== 'undefined' ? window : globalThis);
