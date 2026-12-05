/* Prism Outpost v1, the game of the dry run: a small deterministic kernel written for this prototype.
   It follows the dry run's 60 rules and has a switch for every level of the 14 elements, so the pages can show a
   real match, a same-seed twin pair, one level of one element, or a fault and its fix, instead of a drawing of one.
   In a real run this file does not exist: the frontend plays the run's own kernel (web/index.html of the run).
   No DOM here (it also runs under node for the checks); paint.js draws it. */
(function (root) {
  'use strict';
  const TPS = 30, W = 48, H = 32, RAD = Math.PI / 180, R = 0.45, hyp = Math.hypot;
  const CLS = {
    lancer: { hp: 80, speed: 4.0, vision: 12, cost: 50, range: 14, dmg: 14, period: 36, charge: 12 },
    mortar: { hp: 70, speed: 2.5, vision: 9, cost: 80, range: 16, dmg: 30, splash: 2.0, setup: 18, reload: 96, shell: 12 },
    warden: { hp: 140, speed: 3.2, vision: 8, cost: 60, reach: 1.6, dmg: 22, period: 30, windup: 9, active: 3 }
  };
  const REF = { E01: 2, E02: 2, E03: 1, E04: 2, E05: 2, E06: 1, E07: 2, E08: 1, E09: 1, E10: 2, E11: 1, E12: 1, E13: 2, E14: 1 };
  const tri = (x, y, up) => up ? [[x, y - .75], [x + .65, y + .38], [x - .65, y + .38]] : [[x, y + .75], [x - .65, y - .38], [x + .65, y - .38]];
  const MAP = { w: W, h: H,
    cores: [{ id: 'core-1', side: 0, x: 4, y: 16, r: 1.6 }, { id: 'core-2', side: 1, x: 44, y: 16, r: 1.6 }],
    pads: [{ id: 'pad-1', x: 7.6, y: 16 }, { id: 'pad-2', x: 40.4, y: 16 }],
    nodes: [{ id: 'node-1', x: 17, y: 5, r: 2.5 }, { id: 'node-2', x: 31, y: 5, r: 2.5 }, { id: 'node-3', x: 17, y: 27, r: 2.5 }, { id: 'node-4', x: 31, y: 27, r: 2.5 }],
    prisms: [{ id: 'prism-1', x: 11, y: 16.5, pts: tri(11, 16.5, true) }, { id: 'prism-2', x: 22, y: 11, pts: tri(22, 11, true) },
             { id: 'prism-3', x: 25.2, y: 22.4, pts: tri(25.2, 22.4, false) }, { id: 'prism-4', x: 37, y: 15.5, pts: tri(37, 15.5, false) }],
    walls: [{ id: 'wall-1', pts: [[9, 10], [9, 13.5]] }, { id: 'wall-2', pts: [[12.5, 20], [15.5, 20]] }, { id: 'wall-3', pts: [[23, 14.6], [25, 17.4]] },
            { id: 'wall-4', pts: [[19, 11.2], [19, 15.2], [17.2, 15.2]] }, { id: 'wall-5', pts: [[29, 20.8], [29, 16.8], [30.8, 16.8]] },
            { id: 'wall-6', pts: [[35.5, 12], [32.5, 12]] }, { id: 'wall-7', pts: [[39, 22], [39, 18.5]] }],
    high: [{ id: 'hg-1', pts: [[25.4, 11.6], [31.4, 11.6], [31.4, 16], [27, 16], [25.4, 14.4]] }, { id: 'hg-2', pts: [[22.6, 20.4], [16.6, 20.4], [16.6, 16], [21, 16], [22.6, 17.6]] }] };

  /* ---- geometry ---- */
  function segPt(px, py, s) { const dx = s[2] - s[0], dy = s[3] - s[1], l2 = dx * dx + dy * dy; let t = l2 ? ((px - s[0]) * dx + (py - s[1]) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return [s[0] + t * dx, s[1] + t * dy]; }
  function segDist(px, py, s) { const c = segPt(px, py, s); return hyp(px - c[0], py - c[1]); }
  function inPoly(x, y, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function cross(ax, ay, bx, by, cx, cy) { return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); }
  function segSegDist(a, s) {                      // a = [x0,y0,x1,y1]
    const d1 = cross(a[0], a[1], a[2], a[3], s[0], s[1]), d2 = cross(a[0], a[1], a[2], a[3], s[2], s[3]), d3 = cross(s[0], s[1], s[2], s[3], a[0], a[1]), d4 = cross(s[0], s[1], s[2], s[3], a[2], a[3]);
    if (d1 * d2 < 0 && d3 * d4 < 0) return 0;
    return Math.min(segDist(a[0], a[1], s), segDist(a[2], a[3], s), segDist(s[0], s[1], a), segDist(s[2], s[3], a)); }
  const da = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d <= -Math.PI) d += 2 * Math.PI; return d; };
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* the walls in the three forms of E10: exact segments (0.5 m thick), grid cells of 1 m, and the segments as the
     fault of issue P4-1 left them (a gap where two segments meet) */
  const SEGS = [], SEGS_F = [], CELL = new Uint8Array(W * H);
  MAP.walls.forEach(w => { for (let i = 0; i + 1 < w.pts.length; i++) { const a = w.pts[i], b = w.pts[i + 1], l = hyp(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
    SEGS.push([a[0], a[1], b[0], b[1], w.id]);
    let fa = a, fb = b; if (w.pts.length > 2) { if (i === 0) fb = [b[0] - ux * .8, b[1] - uy * .8]; else fa = [a[0] + ux * .8, a[1] + uy * .8]; }
    SEGS_F.push([fa[0], fa[1], fb[0], fb[1], w.id]);
    for (let t = 0; t <= l + 1e-9; t += .05) { const x = a[0] + ux * t, y = a[1] + uy * t; for (const ox of [-.25, .25]) for (const oy of [-.25, .25]) { const cx = Math.floor(x + ox), cy = Math.floor(y + oy); if (cx >= 0 && cy >= 0 && cx < W && cy < H) CELL[cy * W + cx] = 1; } } } });
  const cellAt = (x, y) => { const cx = Math.floor(x), cy = Math.floor(y); return cx >= 0 && cy >= 0 && cx < W && cy < H && CELL[cy * W + cx] === 1; };

  function wallAt(S, x, y, m) { const e = S.L.E10; if (!e) return false; if (e === 1) return cellAt(x, y);
    const G = S.fault === 'P4-1' ? SEGS_F : SEGS; for (const s of G) if (segDist(x, y, s) <= .25 + m) return true; return false; }
  /* is the straight way from a to b cut by a wall (sight, and a Lancer's own check before it fires) */
  function blocked(S, ax, ay, bx, by) { const e = S.L.E10; if (!e) return false;
    if (e === 2) { const a = [ax, ay, bx, by]; for (const s of SEGS) if (segSegDist(a, s) < .45) return true; return false; }
    const d = hyp(bx - ax, by - ay), n = Math.ceil(d / .25); for (let i = 1; i < n; i++) if (cellAt(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)) return true; return false; }
  const onHigh = (x, y) => MAP.high.some(h => inPoly(x, y, h.pts));

  /* ---- the state ---- */
  const levels = o => { const L = Object.assign({}, REF); for (const k in o || {}) if (k in REF) L[k] = typeof o[k] === 'number' ? o[k] : +String(o[k]).slice(1); return L; };
  const FEATURES = ['economy', 'combat', 'movement', 'vision', 'abilities', 'win'];
  const PLANS = [['lancer', 'warden', 'lancer', 'mortar'], ['lancer', 'lancer', 'warden', 'mortar'], ['warden', 'lancer', 'mortar', 'lancer']];
  const JOBS = [['cap', 'cap', 'push', 'cap', 'push', 'push'], ['cap', 'push', 'cap', 'push', 'cap', 'push'], ['cap', 'cap', 'cap', 'push', 'push', 'push']];
  const START = 200, PAY = 3;

  function match(opts) {
    opts = opts || {};
    const S = { tick: 0, seed: opts.seed || 1, L: levels(opts.levels), feat: {}, fault: opts.fault || null, open: false, units: [], corpses: [], shells: [], fx: [], log: [], n: 0,
      done: false, winner: null, why: null, cores: [600, 600], nodes: MAP.nodes.map(() => ({ holder: -1, by: -1, prog: 0 })), limit: 10800, scene: null,
      sides: [0, 1].map(i => ({ energy: START, queue: [], lost: [], born: 0, bought: 0, k: (i ? opts.p2 : opts.p1) === 'baseline-easy' ? 30 : 6, policy: (i ? opts.p2 : opts.p1) || 'baseline-hard' })) };
    FEATURES.forEach(f => { S.feat[f] = opts.features ? !!opts.features[f] : true; });
    S.rnd = rng(S.seed * 7919 + 17);
    S.sides.forEach(m => { m.plan = PLANS[Math.floor(S.rnd() * 3)]; m.jobs = JOBS[Math.floor(S.rnd() * 3)]; m.off = Math.floor(S.rnd() * m.k); });
    if (opts.scene) { const sc = SCENES[opts.scene]; S.scene = sc; S.sceneId = opts.scene; S.limit = sc.ticks; S.open = !sc.fog; S.feat.economy = !!sc.eco; S.feat.win = !!sc.win; S.fault = opts.fault === true ? sc.fault || null : typeof opts.fault === 'string' ? opts.fault : null;
      if (sc.cores) S.cores = sc.cores.slice();
      sc.units.forEach(d => { const u = add(S, d[0], d[1], d[2], d[3], d[4] || 0); if (d[5]) Object.assign(u, d[5]); if (u.o) { u.order = Object.assign({}, u.o); delete u.o; } }); }
    S.step = n => { for (let i = 0; i < (n || 1) && !S.done; i++) step(S); return S; };
    S.run = () => { while (!S.done) step(S); return S; };
    return S;
  }
  function add(S, side, cls, x, y, fdeg) { S.n++; const u = { id: 'u' + (S.n < 10 ? '0' : '') + S.n, side, cls, x, y, f: fdeg * RAD, hp: CLS[cls].hp, order: { a: 'hold' }, way: null, cd: 0, st: null, sc: 0, tt: null, kb: 0, kvx: 0, kvy: 0, shield: false, mv: false, born: S.tick, px: x, py: y, wayT: 0 }; S.units.push(u); return u; }
  const fx = (S, k, o) => { o.k = k; o.t0 = S.tick; S.fx.push(o); };
  const say = (S, type, text, el) => { S.log.push({ tick: S.tick, type, text, el: el || null }); if (S.log.length > 400) S.log.shift(); };
  const coreObj = side => { const c = MAP.cores[side]; return { core: side, id: c.id, x: c.x, y: c.y, side }; };
  function tgt(S, id) { if (id === null || id === undefined) return null; if (id === 'core-1') return coreObj(0); if (id === 'core-2') return coreObj(1); for (const u of S.units) if (u.id === id && u.hp > 0) return u; return null; }

  /* E01: the distance from a point to a unit's hit shape (negative inside) */
  function shapeDist(S, v, x, y) { const e = S.L.E01; if (e === 0) return hyp(v.x - x, v.y - y) - .1; if (e === 1) return hyp(v.x - x, v.y - y) - R;
    const cx = Math.cos(v.f) * .3, cy = Math.sin(v.f) * .3; return segDist(x, y, [v.x - cx, v.y - cy, v.x + cx, v.y + cy]) - .35; }
  const tdist = (S, T, x, y) => T.core !== undefined ? hyp(T.x - x, T.y - y) - MAP.cores[T.core].r : shapeDist(S, T, x, y);
  const reach = (S, u) => CLS[u.cls].range + (S.feat.abilities && S.L.E11 && onHigh(u.x, u.y) ? 3 : 0);

  /* E13: does a side see a point (R-036, R-037; both Cores see 10 m) */
  function sees(S, side, x, y) { if (S.open || !S.feat.vision || !S.L.E13) return true; const occ = S.L.E13 === 2, c = MAP.cores[side];
    if (hyp(c.x - x, c.y - y) <= 10 && !(occ && blocked(S, c.x, c.y, x, y))) return true;
    for (const u of S.units) if (u.side === side && hyp(u.x - x, u.y - y) <= CLS[u.cls].vision && !(occ && blocked(S, u.x, u.y, x, y))) return true; return false; }

  /* a hit arrives at v from (sx, sy): the shield first (E02, R-021), then the damage. true if it did damage */
  function hurt(S, v, dmg, sx, sy, what) {
    if (v.core !== undefined) { if (S.feat.win) S.cores[v.core] -= dmg; fx(S, 'spark', { x: sx, y: sy, kind: 'hit' }); say(S, 'core', MAP.cores[v.core].id + ' takes ' + dmg + ' (' + what + ')'); return true; }
    if (v.cls === 'warden' && v.shield) { const arc = S.fault === 'P1-3' ? 360 : [360, 180, 120][S.L.E02];
      if (Math.abs(da(Math.atan2(sy - v.y, sx - v.x), v.f)) <= arc / 2 * RAD + 1e-9) { fx(S, 'spark', { x: v.x + Math.cos(v.f) * .9, y: v.y + Math.sin(v.f) * .9, kind: 'block' }); say(S, 'block', v.id + ' blocks a ' + what, 'E02'); return false; } }
    v.hp -= dmg; fx(S, 'spark', { x: v.x, y: v.y, kind: 'hit' }); say(S, 'hit', v.id + ' takes ' + dmg + ' (' + what + ')'); return true; }

  /* a Lancer's beam: resolved along a line, step by step (R-010, R-013, R-043..R-046; E03 its width, E12 the prisms) */
  function beam(S, u) {
    const hw = S.L.E03 ? .2 : 0, st = .05; let dir = u.f, x = u.x + Math.cos(dir) * .6, y = u.y + Math.sin(dir) * .6, left = reach(S, u) - .6, hit = null, bent = null;
    const pts = [[x, y]], used = {}, foes = S.units.filter(v => v.side !== u.side && v.hp > 0), core = MAP.cores[1 - u.side];
    while (left > 0 && !hit) { x += Math.cos(dir) * st; y += Math.sin(dir) * st; left -= st;
      if (x < 0 || y < 0 || x > W || y > H) { hit = { k: 'edge' }; break; }
      if (wallAt(S, x, y, hw)) { hit = { k: 'wall' }; break; }
      if (S.L.E12 && S.feat.abilities) for (const p of MAP.prisms) if (!used[p.id] && inPoly(x, y, p.pts)) { used[p.id] = 1; pts.push([x, y]); dir += 30 * RAD; bent = p.id; say(S, 'refract', 'the beam of ' + u.id + ' turns at ' + p.id, 'E12'); }
      for (const c of S.corpses) if (hyp(c.x - x, c.y - y) <= R + hw) { hit = { k: 'corpse' }; break; }
      if (!hit && hyp(core.x - x, core.y - y) <= core.r + hw) hit = { k: 'core' };
      if (!hit) for (const v of foes) if (shapeDist(S, v, x, y) <= hw) { hit = { k: 'unit', v }; break; } }
    pts.push([x, y]); let did = false;
    if (hit && hit.k === 'unit') did = hurt(S, hit.v, CLS.lancer.dmg, x - Math.cos(dir), y - Math.sin(dir), 'beam');
    else if (hit && hit.k === 'core') { if (bent && S.fault === 'P1-1') say(S, 'core', 'a refracted beam reaches ' + core.id + ' and does nothing'); else did = hurt(S, coreObj(1 - u.side), CLS.lancer.dmg, x, y, 'beam'); }
    fx(S, 'beam', { pts, side: u.side, by: u.id, wide: hw > 0, hit: hit ? hit.k : 'none', did, bent });
    say(S, 'beam', u.id + ' fires: ' + (hit ? hit.k === 'unit' ? 'reaches ' + hit.v.id : 'stopped by ' + (hit.k === 'core' ? core.id : 'a ' + hit.k) : 'spent'), 'E03'); }

  /* a Mortar's shell (R-015: distance / 12 s; E04 its flight time). Two random draws place it inside 0.6 m of the aim */
  function shell(S, u, tx, ty) { const a = S.rnd() * 2 * Math.PI, r = (S.fault === 'P2-2' && !S.L.E04 ? .5 : S.rnd()) * .6, x = tx + Math.cos(a) * r, y = ty + Math.sin(a) * r, d = hyp(x - u.x, y - u.y), e = S.L.E04;
    S.shells.push({ id: 's' + (++S.n), side: u.side, by: u.id, x0: u.x, y0: u.y, x, y, t0: S.tick, t1: S.tick + (e === 0 ? 0 : e === 1 ? 30 : Math.max(1, Math.round(d / CLS.mortar.shell * TPS))), hit: {}, core: false });
    say(S, 'shell', u.id + ' fires a shell', 'E04'); }
  function knock(S, v, s) { const e = S.L.E07; if (!e || !S.feat.movement) return; let dx = v.x - s.x, dy = v.y - s.y; if (S.fault === 'P2-1') { dx = s.x - s.x0; dy = s.y - s.y0; }
    const d = hyp(dx, dy) || 1; dx /= d; dy /= d; v.st = null; v.cd = Math.max(v.cd, 10);                                       // R-051: the attack is lost
    if (e === 1) { fx(S, 'kb', { x0: v.x, y0: v.y, x1: v.x + dx * 1.5, y1: v.y + dy * 1.5 }); v.x += dx * 1.5; v.y += dy * 1.5; }  // a fixed displacement: no sweep, so it can jump a wall
    else { v.kvx = dx * 9; v.kvy = dy * 9; v.kb = 1; v.kx = v.x; v.ky = v.y; }
    say(S, 'knock', v.id + ' is knocked back', 'E07'); }
  function strikeHit(S, u) { const T = tgt(S, u.tt); if (!T || tdist(S, T, u.x, u.y) > CLS.warden.reach) return false; if (Math.abs(da(Math.atan2(T.y - u.y, T.x - u.x), u.f)) > 60 * RAD) return false; hurt(S, T, CLS.warden.dmg, u.x, u.y, 'strike'); return true; }
  function turn(S, u, a) { if (!S.L.E09) { u.f = a; return; } const r = (u.shield ? 6 : 12) * RAD, d = da(a, u.f); u.f = Math.abs(d) <= r ? a : da(u.f + Math.sign(d) * r, 0); }

  /* the nearest enemy a unit could attack from where it stands */
  function pick(S, u) { let best = null, bd = 1e9; const C = CLS[u.cls], c = coreObj(1 - u.side), all = S.units.filter(v => v.side !== u.side && v.hp > 0); all.push(c);
    for (const v of all) { const d = hyp(v.x - u.x, v.y - u.y); if (d >= bd) continue; if (v.core === undefined && !sees(S, u.side, v.x, v.y)) continue;
      if (u.cls === 'warden' ? tdist(S, v, u.x, u.y) > C.reach - .15 : d > reach(S, u) || (u.cls === 'lancer' && blocked(S, u.x, u.y, v.x, v.y))) continue; bd = d; best = v; } return best; }

  function unitAct(S, u) {
    const C = CLS[u.cls]; let o = u.order; u.mv = false; u.shield = u.cls === 'warden' && S.feat.abilities && (!u.st || !S.L.E05);
    if (u.kb) { u.x += u.kvx / TPS; u.y += u.kvy / TPS; u.kvx *= .86; u.kvy *= .86; u.mv = true; if (hyp(u.kvx, u.kvy) < .5) { u.kb = 0; fx(S, 'kb', { x0: u.kx, y0: u.ky, x1: u.x, y1: u.y }); } return; }
    if (u.cd > 0) u.cd--;
    if (u.st) { const T = tgt(S, u.tt);
      if (u.st === 'charge') { if (o.a === 'fire') turn(S, u, Math.atan2(o.y - u.y, o.x - u.x)); else if (T) turn(S, u, Math.atan2(T.y - u.y, T.x - u.x)); if (--u.sc <= 0) { beam(S, u); u.st = null; u.cd = C.period - C.charge; if (o.a === 'fire' && o.once) u.order = { a: 'idle' }; } }
      else if (u.st === 'setup') { if (--u.sc <= 0) { const p = o.a === 'shell' ? o : T; if (p) shell(S, u, p.x, p.y); u.st = null; u.cd = C.reload; if (o.a === 'shell') u.order = { a: 'idle' }; } }
      else if (u.st === 'windup') { if (--u.sc <= 0) { if (S.L.E05 === 1) { fx(S, 'strike', { x: u.x, y: u.y, f: u.f, hit: strikeHit(S, u) }); u.st = null; u.cd = C.period - C.windup; } else { u.st = 'active'; u.sc = C.active; u.done = false; } } }
      else if (u.st === 'active') { if (!u.done && strikeHit(S, u)) { u.done = true; fx(S, 'strike', { x: u.x, y: u.y, f: u.f, hit: true }); } if (--u.sc <= 0) { if (!u.done) fx(S, 'strike', { x: u.x, y: u.y, f: u.f, hit: false }); u.st = null; u.cd = C.period - C.windup - C.active; } }
      return; }
    if (o.a === 'idle') return;
    if (o.a === 'fire') { if (!S.feat.combat) return; const b = Math.atan2(o.y - u.y, o.x - u.x); turn(S, u, b); if (u.cd === 0 && Math.abs(da(b, u.f)) < 3 * RAD) { u.st = 'charge'; u.sc = C.charge; u.tt = null; } return; }
    if (o.a === 'shell') { if (S.feat.combat && u.cd === 0) { u.st = 'setup'; u.sc = C.setup; } return; }
    let T = null, chase = false, gx = null, gy = null;
    if (o.a === 'attack') { T = tgt(S, o.t);
      if (!T) { o = u.order = { a: 'hold' }; } else if (T.core === undefined && !sees(S, u.side, T.x, T.y)) { o = u.order = o.lx === undefined ? { a: 'hold' } : { a: 'move', x: o.lx, y: o.ly, engage: true }; T = null; }   // R-040
      else { o.lx = T.x; o.ly = T.y; chase = true; } }
    if (!T && S.feat.combat && (o.a === 'hold' || (o.a === 'move' && o.engage))) T = pick(S, u);
    if (T && S.feat.combat) { const d = hyp(T.x - u.x, T.y - u.y), b = Math.atan2(T.y - u.y, T.x - u.x);
      const inR = u.cls === 'warden' ? tdist(S, T, u.x, u.y) <= C.reach - .15 : d <= reach(S, u) && !(u.cls === 'lancer' && blocked(S, u.x, u.y, T.x, T.y));
      if (inR) { turn(S, u, b); const al = Math.abs(da(b, u.f));
        if (u.cd === 0) { if (u.cls === 'lancer' && al < 3 * RAD) { u.st = 'charge'; u.sc = C.charge; u.tt = T.id; }
          else if (u.cls === 'mortar' && al < 20 * RAD) { u.st = 'setup'; u.sc = C.setup; u.tt = T.id; }
          else if (u.cls === 'warden' && al < 30 * RAD) { u.tt = T.id; if (!S.L.E05) { fx(S, 'strike', { x: u.x, y: u.y, f: u.f, hit: strikeHit(S, u) }); u.cd = C.period; } else { u.st = 'windup'; u.sc = C.windup; } } }
        return; }
      if (chase) { gx = T.x; gy = T.y; } }
    if (gx === null && o.a === 'move') { gx = o.x; gy = o.y; }
    if (gx === null || !S.feat.movement) return;
    let hx = gx, hy = gy; if (u.way) { if (hyp(u.way[0] - u.x, u.way[1] - u.y) < .7) u.way = null; else { hx = u.way[0]; hy = u.way[1]; } }
    const d = hyp(hx - u.x, hy - u.y); if (d < .25) { if (o.a === 'move' && !u.way) u.order = { a: o.idle ? 'idle' : 'hold' }; return; }
    const b = Math.atan2(hy - u.y, hx - u.x); turn(S, u, b); u.want = true;
    if (Math.abs(da(b, u.f)) < 8 * RAD) { const s = Math.min(d, C.speed / TPS); u.x += Math.cos(u.f) * s; u.y += Math.sin(u.f) * s; u.mv = true; }
  }

  /* walls, the arena's edge and the Cores stop a unit; it slides along them (R-030, R-035) */
  function pushWalls(S, u) { const e = S.L.E10; let moved = false;
    if (e === 2) for (const s of SEGS) { const c = segPt(u.x, u.y, s), dx = u.x - c[0], dy = u.y - c[1], d = hyp(dx, dy), m = R + .25; if (d < m) { moved = true; if (d < 1e-6) u.y -= m; else { u.x = c[0] + dx / d * m; u.y = c[1] + dy / d * m; } } }
    else if (e === 1) { if (cellAt(u.x, u.y)) { u.x = u.ox; u.y = u.oy; moved = true; }
      for (let j = Math.floor(u.y - R); j <= Math.floor(u.y + R); j++) for (let i = Math.floor(u.x - R); i <= Math.floor(u.x + R); i++) { if (i < 0 || j < 0 || i >= W || j >= H || !CELL[j * W + i]) continue;
        const cx = Math.max(i, Math.min(i + 1, u.x)), cy = Math.max(j, Math.min(j + 1, u.y)), dx = u.x - cx, dy = u.y - cy, d = hyp(dx, dy); if (d < R && d > 1e-6) { u.x = cx + dx / d * R; u.y = cy + dy / d * R; moved = true; } } }
    for (const c of MAP.cores) { const dx = u.x - c.x, dy = u.y - c.y, d = hyp(dx, dy), m = c.r + R; if (d < m && d > 1e-6) { u.x = c.x + dx / d * m; u.y = c.y + dy / d * m; moved = true; } }
    if (u.x < R) { u.x = R; moved = true; } if (u.y < R) { u.y = R; moved = true; } if (u.x > W - R) { u.x = W - R; moved = true; } if (u.y > H - R) { u.y = H - R; moved = true; }
    if (moved && u.kb) { u.kb = 0; fx(S, 'kb', { x0: u.kx, y0: u.ky, x1: u.x, y1: u.y }); } }

  /* the computer: every k ticks it buys and gives one order to each unit, from what its side sees (R-042, R-053) */
  function detour(S, ax, ay, gx, gy) { if (!S.L.E10) return null; const a = [ax, ay, gx, gy]; let hit = null, hd = 1e9;
    for (const s of SEGS) if (segSegDist(a, s) < .8) { const c = segPt(ax, ay, s), d = hyp(c[0] - ax, c[1] - ay); if (d < hd) { hd = d; hit = s[4]; } }
    if (!hit) return null; const w = MAP.walls.find(x => x.id === hit), n = w.pts.length; let mx = 0, my = 0; w.pts.forEach(p => { mx += p[0] / n; my += p[1] / n; });
    let best = null, bd = 1e9; for (const p of w.pts) { const dx = p[0] - mx, dy = p[1] - my, l = hyp(dx, dy) || 1, c = [p[0] + dx / l * 1.7, p[1] + dy / l * 1.7]; let clear = true; const b = [ax, ay, c[0], c[1]];
      for (const s of SEGS) if (segSegDist(b, s) < .7) { clear = false; break; } const d = hyp(c[0] - ax, c[1] - ay) + hyp(gx - c[0], gy - c[1]) + (clear ? 0 : 30); if (d < bd) { bd = d; best = c; } }
    return best; }
  function think(S, s) { const me = S.sides[s], mine = S.units.filter(u => u.side === s), foes = S.units.filter(u => u.side !== s && sees(S, s, u.x, u.y));
    if (S.feat.economy && me.queue.length < 3) { const locked = me.lost.filter(t => t > S.tick).length, cls = me.plan[me.bought % me.plan.length]; if (8 - mine.length - me.queue.length - locked > 0 && me.energy >= CLS[cls].cost) { me.energy -= CLS[cls].cost; me.queue.push(cls); me.bought++; } }
    const taken = {};
    for (const u of mine) { if (u.kb) continue; let best = null, bd = u.cls === 'lancer' ? 16 : u.cls === 'mortar' ? 19 : 9; let gx, gy;
      if (S.feat.combat) for (const v of foes) { const d = hyp(v.x - u.x, v.y - u.y); if (d < bd) { bd = d; best = v; } }
      if (best) { if (u.order.a !== 'attack' || u.order.t !== best.id) u.order = { a: 'attack', t: best.id }; gx = best.x; gy = best.y; }
      else { let node = -1, nd = 1e9; if (u.job === 'cap' || mine.length < 4) S.nodes.forEach((n, i) => { if (n.holder === s) return; const m = MAP.nodes[i], d = hyp(m.x - u.x, m.y - u.y) + (taken[i] ? 9 : 0) + u.bias[i]; if (d < nd) { nd = d; node = i; } });
        if (node >= 0) { taken[node] = 1; const m = MAP.nodes[node], k = +u.id.slice(1) % 5; gx = m.x + Math.cos(k * 1.26) * .9; gy = m.y + Math.sin(k * 1.26) * .9; if (u.order.a !== 'move' || hyp(u.order.x - gx, u.order.y - gy) > .1) u.order = { a: 'move', x: gx, y: gy, engage: true }; }
        else { const c = MAP.cores[1 - s]; if (S.feat.combat) { if (u.order.t !== c.id) u.order = { a: 'attack', t: c.id }; } else if (u.order.a !== 'move') u.order = { a: 'move', x: c.x + (s ? 4 : -4), y: c.y + (+u.id.slice(1) % 5 - 2) * 1.2 }; gx = c.x; gy = c.y; } }
      if (S.tick >= u.wayT) u.way = detour(S, u.x, u.y, gx, gy); } }

  function step(S) {
    S.tick++; const T = S.tick; S.fx = S.fx.filter(f => T - f.t0 <= (f.k === 'kb' ? 24 : f.k === 'blast' ? 12 : 8));
    if (S.scene && S.scene.script) for (const e of S.scene.script) if (e[0] === T) { const u = S.units.find(x => x.id === e[1]); if (u) u.order = Object.assign({}, e[2]); }
    if (!S.scene) for (let s = 0; s < 2; s++) if ((T + S.sides[s].off) % S.sides[s].k === 0) think(S, s);
    if (S.feat.economy) { if (T % TPS === 0) S.nodes.forEach(n => { if (n.holder >= 0 && !n.both) S.sides[n.holder].energy += PAY; });
      S.nodes.forEach((n, i) => { const m = MAP.nodes[i]; let a = 0, b = 0; for (const u of S.units) if (hyp(u.x - m.x, u.y - m.y) <= m.r) { if (u.side) b++; else a++; } n.both = a > 0 && b > 0; const s = a && !b ? 0 : b && !a ? 1 : -1;
        if (s < 0 || s === n.holder) { n.prog = 0; n.by = -1; return; } if (n.by !== s) { n.by = s; n.prog = 0; } if (++n.prog >= 90) { n.holder = s; n.prog = 0; n.by = -1; fx(S, 'cap', { x: m.x, y: m.y, side: s }); say(S, 'node', m.id + ' goes to p' + (s + 1)); } });
      if (!S.scene) for (let s = 0; s < 2; s++) { const me = S.sides[s], p = MAP.pads[s]; if (me.queue.length && !S.units.some(u => hyp(u.x - p.x, u.y - p.y) < 1.1)) { const u = add(S, s, me.queue.shift(), p.x, p.y, s ? 180 : 0); u.job = me.jobs[me.born++ % me.jobs.length]; u.bias = MAP.nodes.map(() => S.rnd() * 5); fx(S, 'spawn', { x: p.x, y: p.y, side: s }); say(S, 'spawn', u.id + ' ' + u.cls + ' appears for p' + (s + 1)); } } }
    for (const u of S.units) { u.ox = u.x; u.oy = u.y; u.want = false; unitAct(S, u); }
    if (S.L.E08 && S.feat.movement) for (let i = 0; i < S.units.length; i++) for (let j = i + 1; j < S.units.length; j++) { const a = S.units[i], b = S.units[j]; let dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy); if (d >= 2 * R) continue; if (d < 1e-6) { dx = 1; dy = 0; d = 1; }
      const o = 2 * R - d, wa = a.mv === b.mv ? .5 : a.mv ? 1 : 0; a.x -= dx / d * o * wa; a.y -= dy / d * o * wa; b.x += dx / d * o * (1 - wa); b.y += dy / d * o * (1 - wa); }
    for (const u of S.units) { for (const c of S.corpses) { const dx = u.x - c.x, dy = u.y - c.y, d = hyp(dx, dy); if (d < 2 * R && d > 1e-6) { u.x = c.x + dx / d * 2 * R; u.y = c.y + dy / d * 2 * R; } } pushWalls(S, u);
      if (!S.scene && T % 45 === 0) { if (u.want && hyp(u.x - u.px, u.y - u.py) < .4 && T >= u.wayT) { const a = u.f + (S.rnd() < .5 ? 1 : -1) * 100 * RAD; u.way = [u.x + Math.cos(a) * 2.6, u.y + Math.sin(a) * 2.6]; u.wayT = T + 50; } u.px = u.x; u.py = u.y; } }
    for (const s of S.shells) { if (T < s.t1) continue; if (T === s.t1) fx(S, 'blast', { x: s.x, y: s.y, side: s.side });
      for (const v of S.units) if (v.side !== s.side && v.hp > 0 && !s.hit[v.id] && shapeDist(S, v, s.x, s.y) <= CLS.mortar.splash) { s.hit[v.id] = 1; if (hurt(S, v, CLS.mortar.dmg, s.x, s.y, 'blast')) knock(S, v, s); }
      const c = MAP.cores[1 - s.side]; if (!s.core && hyp(c.x - s.x, c.y - s.y) <= CLS.mortar.splash + c.r) { s.core = true; hurt(S, coreObj(1 - s.side), CLS.mortar.dmg, s.x, s.y, 'blast'); } }
    S.shells = S.shells.filter(s => T < s.t1 + 2);
    for (const u of S.units) if (u.hp <= 0) { say(S, 'death', u.id + ' falls'); fx(S, 'death', { x: u.x, y: u.y, side: u.side }); if (S.L.E14) S.corpses.push({ x: u.x, y: u.y, f: u.f, side: u.side, cls: u.cls, t0: T, t1: T + 15 });
      S.sides[u.side].lost.push(S.L.E06 ? T + 240 : (Math.ceil(T / TPS) + 8) * TPS); }
    S.units = S.units.filter(u => u.hp > 0); S.corpses = S.corpses.filter(c => T < c.t1);
    const a = S.cores[0] <= 0, b = S.cores[1] <= 0;
    if (S.feat.win && (a || b)) { S.done = true; S.winner = a && b ? -1 : a ? 1 : 0; S.why = 'core'; }
    else if (T >= S.limit) { S.done = true; if (!S.scene && S.feat.win) { const n0 = S.nodes.filter(n => n.holder === 0).length, n1 = S.nodes.filter(n => n.holder === 1).length;
      S.winner = n0 !== n1 ? (n0 > n1 ? 0 : 1) : S.fault === 'P3-1' ? 0 : S.cores[0] !== S.cores[1] ? (S.cores[0] > S.cores[1] ? 0 : 1) : -1; S.why = n0 !== n1 ? 'nodes' : 'core hit points'; } }
    if (S.done && !S.scene) say(S, 'end', S.winner === null ? 'the match stops' : S.winner < 0 ? 'a draw' : 'p' + (S.winner + 1) + ' wins by ' + S.why);
  }

  /* the rule state in one number (what a twin pair is compared by), and what an outcome is called */
  function hash(S) { let h = 2166136261 >>> 0; const mix = v => { h ^= v & 0xffff; h = Math.imul(h, 16777619) >>> 0; };
    for (const u of S.units) { mix(Math.round(u.x * 50)); mix(Math.round(u.y * 50)); mix(u.hp); } mix(S.cores[0]); mix(S.cores[1]); mix(S.sides[0].energy); mix(S.sides[1].energy); S.nodes.forEach(n => mix(n.holder + 2)); return h; }
  function outcome(S) { if (S.scene) { const v = S.scene.says(S); return { key: v[0], text: v[1] }; }
    const n0 = S.nodes.filter(n => n.holder === 0).length, n1 = S.nodes.filter(n => n.holder === 1).length;
    return { key: 'w' + S.winner, text: (S.winner === null ? 'not over' : S.winner < 0 ? 'draw' : 'p' + (S.winner + 1) + ' wins') + (S.why ? ' by ' + S.why : ''), winner: S.winner, tick: S.tick, cores: S.cores.slice(), nodes: [n0, n1] }; }
  /* run a pair with the same seed to the end: where the rule states part, and the two outcomes */
  function twin(a, b) { const A = match(a), B = match(b); let at = null; while (!A.done || !B.done) { A.step(); B.step(); if (at === null && hash(A) !== hash(B)) at = Math.min(A.tick, B.tick); }
    const oa = outcome(A), ob = outcome(B); return { a: oa, b: ob, same: oa.key === ob.key, diverge: at, A, B }; }

  /* ---- scenes: one small scripted situation per element (the play its exploit strategy looks for), per issue (a
     fault and its fix) and per rule card. units: [side, class, x, y, facing deg, {hp, o: order}] ---- */
  const alive = (S, id) => S.units.some(u => u.id === id), hpOf = (S, id) => { const u = S.units.find(x => x.id === id); return u ? u.hp : 0; };
  const falls = (id, name) => S => alive(S, id) ? ['stands', name + ' ' + id + ' stands'] : ['falls', name + ' ' + id + ' falls'];
  const SCENES = {
    E01: { name: 'tip shot', el: 'E01', ticks: 44, focus: [1, 25, 14, 31], line: 'A beam aimed past a Mortar: does it clip the Mortar’s side?',
      units: [[0, 'lancer', 3, 28, 0, { o: { a: 'attack', t: 'u03' } }], [1, 'mortar', 8, 28.4, -90, { o: { a: 'idle' } }], [1, 'lancer', 12, 28, 180, { hp: 14, o: { a: 'idle' } }]], says: falls('u03', 'Lancer') },
    E02: { name: 'flank', el: 'E02', ticks: 70, focus: [1, 20, 12, 30.5], line: 'A second Lancer fires from 75° off the shield’s front.',
      units: [[1, 'warden', 8, 23, 180, { hp: 28, o: { a: 'idle' } }], [0, 'lancer', 2.5, 23, 0, { o: { a: 'attack', t: 'u01' } }], [0, 'lancer', 6.45, 28.8, -75, { o: { a: 'attack', t: 'u01' } }]], says: falls('u01', 'Warden') },
    E03: { name: 'graze', el: 'E03', ticks: 44, focus: [1, 25, 14, 31], line: 'A beam that passes 0.55 m from a Mortar’s centre.',
      units: [[0, 'lancer', 3, 28, 0, { o: { a: 'attack', t: 'u03' } }], [1, 'mortar', 8, 28.55, -90, { o: { a: 'idle' } }], [1, 'lancer', 12, 28, 180, { hp: 14, o: { a: 'idle' } }]], says: falls('u03', 'Lancer') },
    E04: { name: 'sidestep', el: 'E04', ticks: 80, focus: [1, 19.5, 16, 30], line: 'A Lancer walks on while the shell is in the air.',
      units: [[0, 'mortar', 2.5, 27, 0, { o: { a: 'attack', t: 'u02' } }], [1, 'lancer', 14, 27, -90, { hp: 30, o: { a: 'move', x: 14, y: 21, idle: true } }]], says: falls('u02', 'Lancer') },
    E05: { name: 'bait', el: 'E05', ticks: 40, focus: [2, 24, 13, 30], line: 'A Lancer steps out of reach during the Warden’s wind-up.',
      units: [[0, 'warden', 5, 27, 0, { o: { a: 'attack', t: 'u02' } }], [1, 'lancer', 6.45, 27, 0, { hp: 20, o: { a: 'move', x: 12, y: 27, idle: true } }]], says: falls('u02', 'Lancer') },
    E07: { name: 'knock-off', el: 'E07', ticks: 110, focus: [4, 17.5, 19, 29], line: 'A shell lands behind a Lancer that stands at a wall.',
      units: [[0, 'lancer', 14, 20.75, 80, { o: { a: 'attack', t: 'u02' } }], [1, 'lancer', 15.2, 26, -100, { hp: 28, o: { a: 'idle' } }], [1, 'mortar', 6, 27, -30, { o: { a: 'shell', x: 14, y: 22.2 } }]], says: falls('u02', 'Lancer') },
    E08: { name: 'body block', el: 'E08', ticks: 90, focus: [1, 2.5, 13, 8.5], line: 'Two Wardens stand in a Lancer’s way.',
      units: [[0, 'lancer', 3, 5.5, 0, { o: { a: 'move', x: 11, y: 5.5, idle: true } }], [1, 'warden', 7, 5.1, 180, { o: { a: 'idle' } }], [1, 'warden', 7, 5.9, 180, { o: { a: 'idle' } }]],
      says: S => { const u = S.units.find(x => x.id === 'u01'); return u && u.x > 10 ? ['through', 'Lancer u01 walks through'] : ['held', 'Lancer u01 is held up']; } },
    E09: { name: 'turn and fire', el: 'E09', ticks: 150, focus: [2, 23.5, 18, 30.5], line: 'Two Lancers start side-on to each other.',
      units: [[0, 'lancer', 5, 27, 90, { o: { a: 'attack', t: 'u02' } }], [1, 'lancer', 15, 27, 90, { hp: 42, o: { a: 'attack', t: 'u01' } }]], says: S => { const h = hpOf(S, 'u01'); return [alive(S, 'u02') ? 'b' : 'a' + h, alive(S, 'u02') ? 'Lancer u02 stands' : 'Lancer u02 falls; u01 keeps ' + h + ' hp']; } },
    E10: { name: 'corner', el: 'E10', ticks: 44, focus: [2, 6.5, 16, 14.5], line: 'A beam that passes a wall’s end by 0.35 m.',
      units: [[0, 'lancer', 4, 9.4, 0, { o: { a: 'fire', x: 14, y: 9.4 } }], [1, 'mortar', 14, 9.4, 180, { hp: 14, o: { a: 'idle' } }]], says: falls('u02', 'Mortar') },
    E11: { name: 'high ground', el: 'E11', ticks: 70, focus: [0, 14.5, 23.5, 22.5], line: 'Two Lancers 16 m apart; one stands on high ground.',
      units: [[0, 'lancer', 18, 18.5, 180, { hp: 28, o: { a: 'hold' } }], [1, 'lancer', 2, 18.5, 0, { hp: 28, o: { a: 'hold' } }]], says: falls('u02', 'Lancer') },
    E12: { name: 'bank shot', el: 'E12', ticks: 44, focus: [4.5, 13.5, 22, 21.5], line: 'A Lancer fires into a prism.',
      units: [[0, 'lancer', 6.5, 16.5, 0, { o: { a: 'fire', x: 11, y: 16.5 } }], [1, 'mortar', 14.9, 19.0, 180, { hp: 14, o: { a: 'idle' } }]], says: falls('u02', 'Mortar') },
    E13: { name: 'ambush', el: 'E13', ticks: 130, fog: true, focus: [0.5, 1, 22, 11], line: 'A Mortar walks toward a Lancer it cannot see yet.',
      units: [[0, 'mortar', 3, 6, 0, { hp: 28, o: { a: 'move', x: 15, y: 6, engage: true } }], [1, 'lancer', 19, 6, 180, { hp: 30, o: { a: 'hold' } }]], says: S => alive(S, 'u01') ? ['m', 'Mortar u01 stands, Lancer u02 falls'] : ['l', 'Mortar u01 falls'] },
    E14: { name: 'corpse screen', el: 'E14', ticks: 100, focus: [1, 26, 14.5, 31.5], line: 'A Lancer falls in front of another one.',
      units: [[0, 'lancer', 3, 29, 0, { o: { a: 'attack', t: 'u02' } }], [1, 'lancer', 9, 29, 180, { hp: 14, o: { a: 'idle' } }], [1, 'lancer', 12, 29, 180, { hp: 28, o: { a: 'idle' } }]], says: falls('u03', 'Lancer') },
    /* issues of R4: the fault as the session met it, and the same seed after the fix */
    'P1-1': { name: 'A refracted beam does no damage to the Core', issue: 'P1-1', fault: 'P1-1', el: 'E12', win: true, ticks: 30, focus: [29, 11.5, 47, 20.5],
      units: [[0, 'lancer', 31.6, 18.1, -26, { o: { a: 'fire', x: 37, y: 15.5 } }]], says: S => ['c' + S.cores[1], 'core-2 ' + S.cores[1] + ' / 600'] },
    'P1-3': { name: 'The Warden shield also blocks hits from behind', issue: 'P1-3', fault: 'P1-3', el: 'E02', ticks: 70, focus: [4, 23.5, 17, 30.5],
      units: [[1, 'warden', 8, 27, 180, { hp: 28, o: { a: 'idle' } }], [0, 'lancer', 14, 27, 180, { o: { a: 'attack', t: 'u01' } }]], says: falls('u01', 'Warden') },
    'P2-1': { name: 'Knockback pushes along the shell’s flight, not away from the impact', issue: 'P2-1', fault: 'P2-1', el: 'E07', ticks: 75, focus: [1, 21.5, 17, 30.5],
      units: [[0, 'mortar', 3, 27, 0, { o: { a: 'shell', x: 12, y: 27 } }], [1, 'lancer', 12, 25.6, 180, { o: { a: 'idle' } }]], says: S => { const u = S.units.find(x => x.id === 'u02'); return u && u.y < 24.8 ? ['away', 'u02 slides away from the impact'] : ['along', 'u02 slides along the shell’s flight']; } },
    'P4-1': { name: 'A Lancer beam passes the corner where two wall segments meet', issue: 'P4-1', fault: 'P4-1', el: 'E10', ticks: 30, focus: [13, 10, 24.5, 19.5],
      units: [[0, 'lancer', 21.5, 17.5, -137, { o: { a: 'fire', x: 16.9, y: 13.27 } }], [1, 'mortar', 16.9, 13.27, 40, { hp: 14, o: { a: 'idle' } }]], says: falls('u02', 'Mortar') },
    /* one for a rule card that has no element of its own */
    'C-eco': { name: 'a node changes hands', eco: true, ticks: 240, focus: [8, 0.5, 24, 10], line: 'A Lancer stands alone on a node for 3 s.',
      units: [[0, 'lancer', 10, 6, 0, { o: { a: 'move', x: 17, y: 5, idle: true } }]], says: S => ['e' + S.sides[0].energy, 'node-1 held by p1 · ' + S.sides[0].energy + ' energy'] },
    'C-win': { name: 'a Core falls', win: true, cores: [600, 42], ticks: 150, focus: [30, 11, 47.5, 21], line: 'Two Lancers reach the enemy Core.',
      units: [[0, 'lancer', 33, 13.6, 0, { o: { a: 'attack', t: 'core-2' } }], [0, 'lancer', 33, 17.5, 0, { o: { a: 'attack', t: 'core-2' } }]], says: S => ['w' + S.winner, S.winner === 0 ? 'p1 wins at tick ' + S.tick : 'no winner'] }
  };
  const CARD_SCENE = { 'rules/economy.md': 'C-eco', 'rules/combat-beam.md': 'E01', 'rules/combat-mortar.md': 'E04', 'rules/combat-melee.md': 'E02', 'rules/movement.md': 'E08', 'rules/vision.md': 'E13', 'rules/abilities.md': 'E12', 'rules/win.md': 'C-win', 'rules/win-timeout.md': null };

  /* what the game is made of, for the pictures that show it: every thing the rule cards describe, the rules that
     describe it, its figures (with the rule each comes from; 'data' = the kernel's data file) and its elements */
  const ASSETS = [
    { id: 'arena', kind: 'arena', name: 'Arena', rules: ['R-035', 'R-055'], els: [], stats: [['size', '48 × 32 m', 'data'], ['step', '30 ticks / s', 'R-055'], ['length', '10,800 ticks', 'R-055']], look: 'a walled stone court seen from straight above' },
    { id: 'core', kind: 'structure', name: 'Core', rules: ['R-025', 'R-041', 'R-054', 'R-057'], els: [], stats: [['hit points', '600', 'R-025'], ['vision', '10 m', 'R-038'], ['lost', 'the match', 'R-054']], look: 'a squat tower with a glowing crystal heart' },
    { id: 'node', kind: 'structure', name: 'Prism Node', rules: ['R-002', 'R-003', 'R-004', 'R-039', 'R-056', 'R-058'], els: [], stats: [['pays', '3 energy / s', 'R-002'], ['taken in', '3 s alone', 'R-004'], ['at time-out', 'more nodes win', 'R-056']], look: 'a round stone platform with a glowing crystal at its centre' },
    { id: 'pad', kind: 'structure', name: 'Spawn pad', rules: ['R-001', 'R-005', 'R-006', 'R-007'], els: ['E06'], stats: [['start', '200 energy', 'R-001'], ['queue', '3 orders', 'R-006'], ['respawn', '240 ticks', 'R-007']], look: 'a flat plate of lit metal in front of the Core' },
    { id: 'lancer', kind: 'unit', name: 'Lancer', rules: ['R-005', 'R-009', 'R-012', 'R-027', 'R-038'], els: ['E01', 'E09'], stats: [['cost', '50', 'R-005'], ['hit points', '80', 'data'], ['beam', '14 damage', 'R-009'], ['range', '14 m', 'R-009'], ['every', '1.2 s', 'R-009'], ['charge', '12 ticks', 'R-012'], ['speed', '4.0 m / s', 'R-027'], ['vision', '12 m', 'R-038']], look: 'a slim armored trooper carrying a long crystal lance' },
    { id: 'mortar', kind: 'unit', name: 'Mortar', rules: ['R-005', 'R-016', 'R-017', 'R-019', 'R-027', 'R-038', 'R-047'], els: ['E01', 'E09'], stats: [['cost', '80', 'R-005'], ['hit points', '70', 'data'], ['splash', '30 within 2.0 m', 'R-016'], ['range', '16 m', 'data'], ['set-up', '0.6 s', 'R-017'], ['reload', '3.2 s', 'R-019'], ['speed', '2.5 m / s', 'R-027'], ['vision', '9 m', 'R-038']], look: 'a squat walker with a short wide mortar tube on its back' },
    { id: 'warden', kind: 'unit', name: 'Warden', rules: ['R-005', 'R-021', 'R-022', 'R-023', 'R-027', 'R-038', 'R-048', 'R-049'], els: ['E01', 'E02', 'E05', 'E09'], stats: [['cost', '60', 'R-005'], ['hit points', '140', 'data'], ['strike', '22 damage', 'R-022'], ['reach', '1.6 m', 'R-022'], ['every', '1.0 s', 'R-022'], ['shield', '120° front', 'R-021'], ['speed', '3.2 m / s', 'R-027'], ['vision', '8 m', 'R-038']], look: 'a heavy trooper holding a broad curved shield in front' },
    { id: 'beam', kind: 'shot', name: 'Beam', rules: ['R-010', 'R-011', 'R-013', 'R-014', 'R-044', 'R-045', 'R-046'], els: ['E03'], stats: [['resolved', 'along a line', 'R-010'], ['pierces', 'no', 'R-013'], ['lands', 'at once', 'R-014']], look: 'a thin bright beam of pale light' },
    { id: 'shell', kind: 'shot', name: 'Shell', rules: ['R-015', 'R-016', 'R-018', 'R-020', 'R-031', 'R-050', 'R-051'], els: ['E04', 'E07'], stats: [['flies', 'distance / 12 s', 'R-015'], ['blast', '3 ticks', 'R-018'], ['over walls', 'yes', 'R-050']], look: 'a dull metal shell trailing thin smoke' },
    { id: 'wall', kind: 'terrain', name: 'Wall', rules: ['R-030', 'R-032', 'R-037', 'R-046'], els: ['E10'], stats: [['stops', 'movement, beams, sight', 'R-030'], ['corner', 'touching counts', 'R-046']], look: 'a low wall of grey stone blocks' },
    { id: 'prism', kind: 'terrain', name: 'Prism', rules: ['R-043', 'R-044', 'R-045'], els: ['E12'], stats: [['turns a beam', '30°', 'R-043'], ['after it', 'still a beam', 'R-045']], look: 'a waist-high crystal prism on a stone base' },
    { id: 'high', kind: 'terrain', name: 'High ground', rules: ['R-011', 'R-047'], els: ['E11'], stats: [['beam', '+3 m', 'R-011'], ['shell', '+3 m', 'R-047']], look: 'a raised stone terrace with a short ramp' },
    { id: 'fog', kind: 'state', name: 'Fog of war', rules: ['R-026', 'R-036', 'R-037', 'R-040', 'R-042'], els: ['E13'], stats: [['seen', 'inside a unit’s radius', 'R-036'], ['walls', 'hide', 'R-037'], ['target lost', 'move to last seen', 'R-040']], look: 'soft darkness over what a side cannot see' },
    { id: 'crowd', kind: 'state', name: 'Bodies', rules: ['R-024', 'R-028', 'R-029', 'R-033', 'R-034'], els: ['E08', 'E14'], stats: [['units', 'push apart', 'R-029'], ['corpse', 'blocks 0.5 s', 'R-024'], ['turn', '360° / s', 'R-028']], look: 'a fallen trooper lying face down' }
  ];

  root.PO = { TPS, W, H, R, CLS, REF, MAP, SEGS, CELL, FEATURES, SCENES, CARD_SCENE, ASSETS, levels, match, twin, hash, outcome, sees, reach, onHigh, blocked, wallAt, cellAt, shapeDist, segDist, inPoly };
})(typeof window !== 'undefined' ? window : globalThis);
