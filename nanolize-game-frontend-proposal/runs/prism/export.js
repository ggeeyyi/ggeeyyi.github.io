/* Prism Outpost's render contract: the kernel's state as plain geometry, the way the page exports it every tick
   (the frontend's painter and the renderer read this; neither knows the game). Parts carry the element they belong
   to (`el`) and its level (`lv`). No DOM: the page uses it, and so does the clip export under node. */
(function (root) {
  'use strict';
  const PO = root.PO, M = PO.MAP, R = PO.R, rd = v => Math.round(v * 100) / 100, P = (x, y) => [rd(x), rd(y)];
  const sq = (x, y, h) => [P(x - h, y - h), P(x + h, y - h), P(x + h, y + h), P(x - h, y + h)];
  /* what does not move, at the levels the kernel runs at */
  PO.statics = function (L) { const out = [{ id: 'arena', c: 'arena', o: null, g: [{ s: 'polygon', p: [[0, 0], [PO.W, 0], [PO.W, PO.H], [0, PO.H]] }] }];
    M.high.forEach(h => out.push({ id: h.id, c: 'high', o: null, g: [{ s: 'polygon', p: h.pts.map(p => P(p[0], p[1])), el: 'E11', lv: L.E11, dash: !L.E11, hatch: !!L.E11 }] }));
    M.nodes.forEach(n => out.push({ id: n.id, c: 'node', o: null, g: [{ s: 'circle', c: P(n.x, n.y), r: n.r }] }));
    M.pads.forEach(p => out.push({ id: p.id, c: 'pad', o: null, g: [{ s: 'polygon', p: sq(p.x, p.y, .7), el: 'E06', lv: L.E06 }] }));
    M.walls.forEach(w => { const g = []; for (let i = 0; i + 1 < w.pts.length; i++) g.push({ s: 'segment', a: P(w.pts[i][0], w.pts[i][1]), b: P(w.pts[i + 1][0], w.pts[i + 1][1]), w: L.E10 === 2 ? .5 : .04, el: 'E10', lv: L.E10, dash: L.E10 !== 2 });
      out.push({ id: w.id, c: 'wall', o: null, g }); });
    if (L.E10 === 1) { const g = []; for (let j = 0; j < PO.H; j++) for (let i = 0; i < PO.W; i++) if (PO.CELL[j * PO.W + i]) g.push({ s: 'polygon', p: [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], el: 'E10', lv: 1, fill: true }); out.push({ id: 'wall-cells', c: 'wall', o: null, g }); }
    M.prisms.forEach(p => out.push({ id: p.id, c: 'prism', o: null, g: [{ s: 'polygon', p: p.pts.map(q => P(q[0], q[1])), el: 'E12', lv: L.E12, dash: !L.E12 }] }));
    return out; };
  function unit(L, u) { const f = u.f, cx = Math.cos(f), cy = Math.sin(f), g = [];
    if (L.E01 === 0) { g.push({ s: 'circle', c: P(u.x, u.y), r: .12, el: 'E01', lv: 0, fill: true }); g.push({ s: 'circle', c: P(u.x, u.y), r: R, dash: true }); }
    else if (L.E01 === 1) g.push({ s: 'circle', c: P(u.x, u.y), r: R, el: 'E01', lv: 1 });
    else g.push({ s: 'capsule', a: P(u.x - cx * .3, u.y - cy * .3), b: P(u.x + cx * .3, u.y + cy * .3), r: .35, el: 'E01', lv: 2 });
    if (u.cls === 'lancer') g.push({ s: 'segment', a: P(u.x + cx * .5, u.y + cy * .5), b: P(u.x + cx * 1.25, u.y + cy * 1.25), w: .06, el: 'E09', lv: L.E09 });
    else if (u.cls === 'mortar') g.push({ s: 'segment', a: P(u.x + cx * .45, u.y + cy * .45), b: P(u.x + cx * .85, u.y + cy * .85), w: .28, el: 'E09', lv: L.E09 });
    else if (u.shield !== false) g.push({ s: 'arc', c: P(u.x, u.y), r: .9, f: rd(f * 180 / Math.PI), span: [360, 180, 120][L.E02], el: 'E02', lv: L.E02 });
    return g; }
  /* one tick: what moves or changes */
  PO.frame = function (S) { const L = S.L, T = S.tick, ents = [];
    M.cores.forEach((c, i) => ents.push({ id: c.id, c: 'core', o: i, hp: [Math.max(0, S.cores[i]), 600], g: [{ s: 'circle', c: P(c.x, c.y), r: c.r }] }));
    S.nodes.forEach((n, i) => { if (n.holder >= 0) ents.push({ id: M.nodes[i].id + '-held', c: 'node', o: n.holder, g: [{ s: 'circle', c: P(M.nodes[i].x, M.nodes[i].y), r: .55 }] }); });
    for (const u of S.units) ents.push({ id: u.id, c: u.cls, o: u.side, hp: [u.hp, PO.CLS[u.cls].hp], a: u.st || u.order.a, g: unit(L, u) });
    for (const k of S.corpses) ents.push({ id: 'corpse-' + k.t0 + '-' + Math.round(k.x * 10), c: 'crowd', o: k.side, g: [{ s: 'circle', c: P(k.x, k.y), r: R, el: 'E14', lv: 1, dash: true }] });
    for (const q of S.shells) { const p = q.t1 > q.t0 ? Math.min(1, (T - q.t0) / (q.t1 - q.t0)) : 1; ents.push({ id: q.id, c: 'shell', o: q.side, g: [{ s: 'circle', c: P(q.x0 + (q.x - q.x0) * p, q.y0 + (q.y - q.y0) * p), r: .16, el: 'E04', lv: L.E04, fill: true }, { s: 'circle', c: P(q.x, q.y), r: 2, el: 'E04', lv: L.E04, dash: true }] }); }
    for (const e of S.fx) { if (e.k === 'beam' && T - e.t0 <= 6) ents.push({ id: 'beam-' + e.by + '-' + e.t0, c: 'beam', o: e.side, g: [{ s: 'polyline', p: e.pts.map(p => P(p[0], p[1])), w: e.wide ? .4 : .05, el: 'E03', lv: L.E03, fx: true }] });
      else if (e.k === 'blast' && T - e.t0 <= 8) ents.push({ id: 'blast-' + e.t0 + '-' + Math.round(e.x * 10), c: 'shell', o: e.side, g: [{ s: 'circle', c: P(e.x, e.y), r: rd(.4 + 1.6 * Math.min(1, (T - e.t0) / 5)), fx: true }] });
      else if (e.k === 'kb' && T - e.t0 <= 20) ents.push({ id: 'kb-' + e.t0 + '-' + Math.round(e.x0 * 10), c: 'shell', o: null, g: [{ s: 'segment', a: P(e.x0, e.y0), b: P(e.x1, e.y1), w: .04, el: 'E07', lv: L.E07, dash: true, fx: true }] }); }
    return { t: T, ents, note: 'tick ' + T + ' · state ' + ('0000000' + PO.hash(S).toString(16)).slice(-8) }; };
  /* a thing alone, around the origin: what a card of the codex draws */
  PO.shapeOf = function (id) { const L = PO.REF, u = cls => unit(L, { x: 0, y: 0, f: 0, cls, shield: true });
    return { arena: [{ s: 'polygon', p: [[0, 0], [48, 0], [48, 32], [0, 32]] }], core: [{ s: 'circle', c: [0, 0], r: 1.6 }, { s: 'circle', c: [0, 0], r: .55, fill: true }], node: [{ s: 'circle', c: [0, 0], r: 2.5 }, { s: 'circle', c: [0, 0], r: .55 }],
      pad: [{ s: 'polygon', p: sq(0, 0, .7) }], lancer: u('lancer'), mortar: u('mortar'), warden: u('warden'), beam: [{ s: 'polyline', p: [[0, 0], [3.2, 0], [5.6, 1.4]], w: .4 }, { s: 'polygon', p: [[3.2, -.75], [3.85, .38], [2.55, .38]] }],
      shell: [{ s: 'circle', c: [0, 0], r: .16, fill: true }, { s: 'circle', c: [3, 0], r: 2, dash: true }, { s: 'polyline', p: [[.3, 0], [1, 0]], w: .03, dash: true }], wall: [{ s: 'segment', a: [0, 0], b: [3, 0], w: .5 }, { s: 'segment', a: [3, 0], b: [3, 1.6], w: .5 }],
      prism: [{ s: 'polygon', p: [[0, -.75], [.65, .38], [-.65, .38]] }], high: [{ s: 'polygon', p: [[0, 0], [6, 0], [6, 4.4], [1.6, 4.4], [0, 2.8]], hatch: true }], fog: [{ s: 'circle', c: [0, 0], r: 3, dash: true }, { s: 'circle', c: [0, 0], r: .45 }, { s: 'segment', a: [1.2, -2], b: [1.2, -.4], w: .5 }],
      crowd: [{ s: 'circle', c: [-.45, 0], r: .45 }, { s: 'circle', c: [.45, 0], r: .45 }, { s: 'circle', c: [1.8, 0], r: .45, dash: true }] }[id] || []; };
})(typeof window !== 'undefined' ? window : globalThis);
