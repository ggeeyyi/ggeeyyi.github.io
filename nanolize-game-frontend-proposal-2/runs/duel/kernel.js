/* Ember Duel v1, the second game of the dry run: a small deterministic kernel written for this prototype.
   A side-view duel: two fighters, moves with frame data, two guards, embers, a walled stage. It follows the dry run's
   44 rules and has a switch for every level of the 12 elements (F01 … F12), so the page can show a whole round, a
   same-seed twin pair, or a fault and its fix, instead of a drawing of one.
   In a real run this file does not exist: the frontend plays the run's own kernel (web/index.html of the run).
   x right, y up, metres; 60 ticks a second. No DOM here (it also runs under node for the checks); paint.js draws it. */
(function (root) {
  'use strict';
  const TPS = 60, W = 16, H = 6, HW = 0.4, TALL = 1.8, LOW = 1.1, FLAT = 0.45, LIMIT = 2700, HP = 100, WALK = 3.0, BACK = 2.2;
  const AIR = 36, APEX = 1.6, FWD = 2.4, G = 8 * APEX * TPS * TPS / (AIR * AIR), TOUCH = 0.12, FR = 0.75, SLIDE = 12, K = (1 - FR) / (1 - Math.pow(FR, SLIDE));
  const TUNE = { idle: .6 };                                  // how often the computer lets a moment pass at close range
  /* frame data (ticks): start-up, active, recovery. y: the band the hit box covers; fr: how far the box reaches from
     the fighter's centre on each active frame (F01 L2), max: the one box of the whole move (F01 L1). A lunge carries
     the fighter 1.2 m over its 5 active frames (R-013) behind a box of 1.2 m: 2.4 m from where it began; as one box
     (F01 L1) it reaches those 2.4 m from its first active frame */
  const MOVES = {
    jab:   { su: 5,  ac: 3, rc: 9,  dmg: 6,  reach: 1.1, cls: 'high', y: [1.42, 1.62], fr: [0.8, 1.1, 0.95], max: 1.1, stun: 14 },
    sweep: { su: 9,  ac: 4, rc: 18, dmg: 10, reach: 1.4, cls: 'low',  y: [0, 0.35],    fr: [0.9, 1.2, 1.4, 1.25], max: 1.4 },
    lunge: { su: 14, ac: 5, rc: 24, dmg: 16, reach: 2.4, cls: 'mid',  y: [0.7, 1.25],  fr: [1.2, 1.2, 1.2, 1.2, 1.2], max: 1.2, stun: 20, carry: 1.2 },
    ember: { su: 16, ac: 0, rc: 22, dmg: 8,  cls: 'mid', speed: 7, y: 1.25, r: 0.12, stun: 20 },
    hop:   { su: 4,  ac: 0, rc: 0 },
    land:  { su: 0,  ac: 0, rc: 6 } };
  const STRIKE = { jab: 1, sweep: 1, lunge: 1 };
  const REF = { F01: 2, F02: 2, F03: 2, F04: 2, F05: 2, F06: 2, F07: 1, F08: 2, F09: 1, F10: 1, F11: 1, F12: 1 };
  /* the rule cards, and the part of the kernel each one switches on (how the kernel stood while it was being written) */
  const CARDS = [{ card: 'rules/round.md', cat: 'round', rules: [1, 6] }, { card: 'rules/moves.md', cat: 'moves', rules: [7, 16] }, { card: 'rules/hits.md', cat: 'hits', rules: [17, 24] }, { card: 'rules/guard.md', cat: 'guard', rules: [25, 29] },
    { card: 'rules/movement.md', cat: 'movement', rules: [30, 36] }, { card: 'rules/ember.md', cat: 'ember', rules: [37, 40] }, { card: 'rules/stage.md', cat: 'stage', rules: [41, 44] }];
  const FEATURES = ['round', 'moves', 'hits', 'stun', 'guard', 'movement', 'ember', 'stage'];
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const levels = o => { const L = Object.assign({}, REF); for (const k in o || {}) if (k in REF) L[k] = typeof o[k] === 'number' ? o[k] : +String(o[k]).slice(1); return L; };
  const over = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

  /* ---- the state ---- */
  const fighter = (side, x) => ({ id: 'p' + (side + 1), side, x, y: 0, face: side ? -1 : 1, hp: HP, st: 'stand', mv: null, mt: 0, t: 0, gh: null, air: null, pv: 0, pn: 0, pb: null, px: x, ox: x, x0: x, buf: null, hit: false, box: null, ai: null,
    in: { dir: 0, crouch: false, guard: null } });
  function match(opts) {
    opts = opts || {};
    const S = { tick: 0, seed: opts.seed || 1, L: levels(opts.levels), feat: {}, fault: null, f: [fighter(0, 2.4), fighter(1, 13.6)], embers: [], fx: [], log: [], count: {}, done: false, winner: null, why: null, limit: LIMIT, scene: null, sceneId: null };
    FEATURES.forEach(k => { S.feat[k] = opts.features ? !!opts.features[k] : true; });
    S.rnd = rng(S.seed * 7919 + 17);
    S.f.forEach((f, i) => { const policy = (i ? opts.p2 : opts.p1) || opts.policy || 'baseline-hard', easy = policy === 'baseline-easy', k = easy ? 24 : 8, r = S.rnd;
      f.ai = { policy, k, off: Math.floor(r() * k), react: easy ? .5 : .8, read: easy ? .6 : .8, punish: easy ? .45 : .85, aggr: .35 + r() * .35, zone: .25 + r() * .4, hop: .12 + r() * .2, cross: .5 + r() * .3, press: true, until: 0 }; });
    if (opts.probe && SCENES[opts.probe]) { const sc = SCENES[opts.probe]; S.scene = sc; S.sceneId = opts.probe; S.limit = sc.ticks; S.f.forEach((f, i) => { f.x = f.ox = f.px = f.x0 = sc.at[i]; f.ai = null; });
      S.fault = opts.fault === true ? sc.fault || null : typeof opts.fault === 'string' ? opts.fault : null; }
    else S.fault = typeof opts.fault === 'string' ? opts.fault : null;
    S.step = n => { for (let i = 0; i < (n || 1) && !S.done; i++) step(S); return S; };
    S.run = () => { while (!S.done) step(S); return S; };
    return S;
  }
  const fx = (S, k, o) => { o.k = k; o.t0 = S.tick; S.fx.push(o); };
  const say = (S, type, text, el) => { S.count[type] = (S.count[type] || 0) + 1; S.log.push({ tick: S.tick, type, text, el: el || null }); if (S.log.length > 400) S.log.shift(); };
  const free = f => !f.air && (f.st === 'stand' || f.st === 'walk' || f.st === 'crouch' || f.st === 'guard');
  const pose = f => f.st === 'down' ? 'flat' : f.st === 'crouch' || f.st === 'wake' || (f.st === 'move' && f.mv === 'sweep') ? 'low' : 'tall';       // a sweep is thrown from a crouch; a fighter gets up through one
  const tall = f => { const p = pose(f); return p === 'flat' ? FLAT : p === 'low' ? LOW : TALL; };
  const walled = S => S.feat.stage && S.L.F08 > 0;
  const stun = (S, n) => S.L.F04 === 2 ? n : S.L.F04 === 1 ? Math.round(n / 6) * 6 : 0;                     // F04: ticks, tenths of a second, none
  const stateOf = f => f.st === 'move' ? f.mv : f.st === 'guard' ? 'guard-' + f.gh : f.st === 'hit' ? 'hit-stun' : f.st === 'block' ? 'block-stun' : f.st === 'wake' ? 'wake-up' : f.st;

  /* F02: where a fighter can be hit. L0 one box whatever it does · L1 a standing and a crouching box · L2 head, torso, legs */
  function hurt(S, f, lv) { const e = lv === undefined ? S.L.F02 : lv, x = f.x, y = f.y, p = pose(f);
    if (e === 0) return [[x - HW, y, x + HW, y + TALL]];
    if (p === 'flat') return [[x - .7, y, x + .7, y + FLAT]];
    if (e === 1) return [[x - HW, y, x + HW, y + (p === 'low' ? LOW : TALL)]];
    if (p === 'low') return [[x - HW, y, x + HW, y + .4], [x - HW, y + .4, x + HW, y + .85], [x - .225, y + .85, x + .225, y + LOW]];
    const lean = f.st === 'move' && f.mv === 'lunge' && f.mt > 12 && f.mt <= 19 ? f.face * .2 : 0;
    return [[x - .3, y, x + .3, y + .75], [x - HW + lean / 2, y + .75, x + HW + lean / 2, y + 1.4], [x - .225 + lean, y + 1.4, x + .225 + lean, y + TALL]]; }
  /* F01, F03: the box an attack hits with on this tick, or null.
     F03 (when): L0 the whole move · L1 one check as the window opens · L2 every active frame.
     F01 (where): L0 the attacker's own body, a touch wider · L1 one box for the move · L2 a box per active frame */
  function hitbox(S, f, l1, l3) { if (f.st !== 'move' || !STRIKE[f.mv] || f.hit) return null;
    const m = MOVES[f.mv], k = f.mt - m.su, e1 = l1 === undefined ? S.L.F01 : l1, e3 = l3 === undefined ? S.L.F03 : l3;
    if (e3 === 0 ? false : e3 === 1 ? k !== 1 : k < 1 || k > m.ac) return null;
    if (e1 === 0) return [f.x - HW - TOUCH, f.y, f.x + HW + TOUCH, f.y + TALL];
    const a = f.x, b = e1 === 2 && e3 === 2 ? a + f.face * m.fr[k - 1] : f.mv === 'lunge' ? f.x0 + f.face * m.reach : a + f.face * m.max;
    return [Math.min(a, b), f.y + m.y[0], Math.max(a, b), f.y + m.y[1]]; }

  /* F08: the stage's edges. shove moves a fighter and returns what a wall kept of the move */
  function shove(S, f, dx) { let x = f.x + dx, rest = 0; if (walled(S)) { if (x < HW) { rest = x - HW; x = HW; } else if (x > W - HW) { rest = x - (W - HW); x = W - HW; } } f.x = x; return rest; }
  /* F05: pushback. L0 none · L1 the whole distance at once · L2 a slide that friction stops within 12 ticks (R-023).
     `by` is the attacker: with the wall's push-out (F08 L2) it takes what the wall kept (R-043) */
  function push(S, def, by, dir, dist) { const e = S.L.F05; if (!e) return; def.px = def.x;
    if (e === 1) { const rest = shove(S, def, dir * dist); if (rest && by && S.L.F08 === 2) { shove(S, by, -rest); say(S, 'wall', def.id + ' is at the wall: ' + by.id + ' is pushed back', 'F08'); } fx(S, 'push', { x0: def.px, x1: def.x, id: def.id }); }
    else { def.pv = dir * dist * K; def.pn = SLIDE; def.pb = by || null; } }
  function slide(S, f) { if (!f.pv) return; const rest = shove(S, f, f.pv); f.pv *= FR; f.pn--;
    if (rest) { const a = f.pb; if (a && S.L.F08 === 2) { shove(S, a, -rest); a.px = a.x; a.pv = -f.pv; a.pn = f.pn; a.pb = null; say(S, 'wall', f.id + ' is at the wall: ' + a.id + ' is pushed back', 'F08'); } f.pv = 0; }
    if (f.pn <= 0) { f.pv = 0; f.pb = null; } }

  /* a hit arrives at def, travelling in `dir`: the guard first (F12, R-026, R-027), then damage, stun (F04) and pushback (F05) */
  function land(S, att, def, name, dir, by) { const m = MOVES[name]; if (def.st === 'down' || def.st === 'wake') return false;         // R-021: nothing hits
    const Y = def.y + (name === 'ember' ? m.y : (m.y[0] + m.y[1]) / 2), what = name === 'ember' ? 'an ember' : 'a ' + name;
    let stop = S.feat.guard && (def.st === 'guard' || def.st === 'block') && def.face === -dir && (S.L.F12 === 0 || m.cls === 'mid' || (def.gh === 'high') === (m.cls === 'high'));
    if (stop && S.fault === 'P2-1' && name === 'ember' && def.gh === 'low') { stop = false; say(S, 'fault', 'an ember passes through ' + def.id + '’s low guard', 'F12'); }
    if (stop) { fx(S, 'block', { x: def.x, y: Y, dir }); say(S, 'block', def.id + ' blocks ' + what, 'F12');
      if (S.feat.stun) { def.st = 'block'; def.t = stun(S, 10); push(S, def, by, dir, .8); }
      if (S.fault === 'P1-1' && name === 'sweep') { def.st = 'down'; def.t = 40; def.gh = null; say(S, 'fault', def.id + ' is knocked down through its guard', 'F12'); }
      return true; }
    if (S.feat.round) def.hp = Math.max(0, def.hp - m.dmg);
    fx(S, 'hit', { x: def.x - dir * .3, y: Y, dir, mv: name }); say(S, 'hit', att.id + ' ' + name + ' hits ' + def.id + ' for ' + m.dmg, name === 'ember' ? 'F07' : 'F01');
    if (!S.feat.stun) return true;
    def.mv = null; def.buf = null; def.gh = null; def.hit = false;
    if (name === 'sweep') { def.st = 'down'; def.t = S.L.F04 === 1 ? 42 : 40; def.air = null; def.y = 0; say(S, 'down', def.id + ' is knocked down', 'F10'); }
    else { def.st = 'hit'; def.t = stun(S, m.stun); }
    push(S, def, by, dir, .5); return true; }

  /* F06: the hop. L0 the fighter is 2.4 m further at once · L1 a fixed parabola that nothing bends · L2 gravity: a body
     in the way stops it, a hit ends its drift. Free of both, L1 and L2 fly the same arc */
  function lift(S, f) { f.hit = false; say(S, 'hop', f.id + ' hops', 'F06');
    if (S.L.F06 === 0) { const op = S.f[1 - f.side], x0 = f.x; let x1 = x0 + f.face * FWD; if ((op.x - x0) * f.face > 0 && (x1 - (op.x - f.face * 2 * HW)) * f.face > 0) x1 = op.x - f.face * 2 * HW; if ((x1 - x0) * f.face < 0) x1 = x0;
      shove(S, f, x1 - x0); fx(S, 'blink', { x0, x1: f.x, id: f.id }); f.mv = 'land'; f.mt = 0; return; }
    f.st = 'air'; f.mv = null; f.air = { n: 0, adv: 0, dir: f.face, x0: f.x, lx: f.x, want: f.x, vy: G * (AIR + 1) / (2 * TPS) }; }
  function fly(S, f) { const a = f.air; a.n++; let down;
    if (S.L.F06 === 1) { const p = a.n / AIR; f.y = 4 * APEX * p * (1 - p); f.x = a.x0 + a.dir * FWD * p; if (walled(S)) f.x = Math.max(HW, Math.min(W - HW, f.x)); down = a.n >= AIR; }
    else { a.vy -= G / TPS; f.y += a.vy / TPS; if (f.st === 'air') a.adv++; a.want = a.x0 + a.dir * FWD * a.adv / AIR; f.x = a.want; shove(S, f, 0); down = a.n > 1 && f.y <= 1e-6; }
    if (down) { f.y = 0; f.air = null; if (f.st === 'air') { f.st = 'move'; f.mv = 'land'; f.mt = 0; } } }

  /* F07: the ember. L0 it arrives the tick it is thrown · L1 it flies 7 m/s and meets what is there when it gets there */
  function throwEmber(S, f) { const m = MOVES.ember, dir = f.face, x0 = f.x + dir * .6; say(S, 'ember', f.id + ' throws an ember', 'F07');
    if (S.L.F07 === 0) { const def = S.f[1 - f.side], end = walled(S) ? (dir > 0 ? W : 0) : x0 + dir * 24, band = [Math.min(x0, end), m.y - m.r, Math.max(x0, end), m.y + m.r]; let x1 = end;
      if (def.x + HW > band[0] && def.x - HW < band[2]) { if (def.st !== 'down' && def.st !== 'wake' && hurt(S, def).some(b => over(band, b))) { if (land(S, f, def, 'ember', dir, null)) x1 = def.x - dir * HW; }
        else say(S, 'over', def.y > 0 ? def.id + ' hops over an ember' : 'an ember passes over ' + def.id, 'F07'); }
      fx(S, 'streak', { x0, x1, y: m.y, side: f.side }); return; }
    S.embers.push({ id: 'ember-' + (f.side + 1), o: f.side, x: x0, ox: x0, y: m.y, dir, over: false, dead: false }); }
  function embers(S) { const m = MOVES.ember, E = S.embers; if (!E.length) return;
    for (const e of E) { e.ox = e.x; e.x += e.dir * m.speed / TPS; }
    if (E.length === 2 && E[0].dir !== E[1].dir) { const a = E[0], b = E[1];                                                  // two embers that meet burn out
      if ((a.ox - b.ox) * (a.x - b.x) <= 0 || Math.abs(a.x - b.x) <= 2 * m.r) { a.dead = b.dead = true; fx(S, 'puff', { x: (a.x + b.x) / 2, y: m.y }); say(S, 'ember', 'the two embers meet and burn out', 'F07'); } }
    for (const e of E) { if (e.dead) continue; const def = S.f[1 - e.o], lo = Math.min(e.ox, e.x) - m.r, hi = Math.max(e.ox, e.x) + m.r;
      if (def.x + HW > lo && def.x - HW < hi && def.st !== 'down' && def.st !== 'wake' && hurt(S, def).some(b => over([lo, e.y - m.r, hi, e.y + m.r], b))) { if (land(S, S.f[e.o], def, 'ember', e.dir, null)) e.dead = true; }
      else if (!e.over && (e.x - def.x) * e.dir >= 0 && (e.ox - def.x) * e.dir < 0) { e.over = true; say(S, 'over', def.y > 0 ? def.id + ' hops over an ember' : 'an ember passes over ' + def.id, 'F07'); }
      if (walled(S) ? e.x < 0 || e.x > W : Math.abs(e.x - W / 2) > 20) e.dead = true; }
    S.embers = E.filter(e => !e.dead); }

  /* the attacks of this tick: both are found before either lands, so two can trade (R-024) */
  function strikes(S) { const hits = [];
    for (let i = 0; i < 2; i++) { const a = S.f[i], d = S.f[1 - i]; a.box = hitbox(S, a); if (!a.box || !S.feat.hits || d.st === 'down' || d.st === 'wake') continue;
      if (hurt(S, d).some(b => over(a.box, b))) hits.push([a, d, a.mv, d.x > a.x ? 1 : d.x < a.x ? -1 : a.face]); }
    for (const h of hits) { h[0].hit = true; land(S, h[0], h[1], h[2], h[3], h[0]); } }

  /* two bodies do not share a place: the one that moved gives way; a hop passes over what is lower than its feet */
  function bodies(S) { const a = S.f[0], b = S.f[1], fixed = f => f.air && S.L.F06 === 1, hit = () => !fixed(a) && !fixed(b) && Math.abs(b.x - a.x) < 2 * HW - 1e-9 && a.y < b.y + tall(b) && b.y < a.y + tall(a);
    const side = () => b.x > a.x ? 1 : b.x < a.x ? -1 : a.ox <= b.ox ? 1 : -1;
    if (hit()) { const s = side(), o = 2 * HW - Math.abs(b.x - a.x), ma = (a.x - a.ox) * s > 1e-9, mb = (b.ox - b.x) * s > 1e-9, wa = a.air && !b.air ? 1 : b.air && !a.air ? 0 : ma === mb ? .5 : ma ? 1 : 0; a.x -= s * o * wa; b.x += s * o * (1 - wa); }
    if (!walled(S)) return;
    for (const f of S.f) f.x = Math.max(HW, Math.min(W - HW, f.x));
    if (hit()) { const s = side(), o = 2 * HW - Math.abs(b.x - a.x), aw = s > 0 ? a.x <= HW + 1e-9 : a.x >= W - HW - 1e-9; if (aw) b.x += s * o; else a.x -= s * o; } }

  /* F09: a fighter turns to face the other. L0 at once, whatever it is doing · L1 when it is free again */
  function turn(S, f) { const o = S.f[1 - f.side]; if (o.x > f.x) f.face = 1; else if (o.x < f.x) f.face = -1; }
  /* the clocks of a fighter: stun, knock-down, wake-up (F10), the frames of its move */
  function clock(S, f) {
    if (f.st === 'hit' || f.st === 'block') { if (f.t > 0) f.t--; else { f.st = f.air ? 'air' : 'stand'; f.gh = null; } }
    else if (f.st === 'down') { if (f.t > 0) f.t--; else if (S.L.F10) { f.st = 'wake'; f.t = 29; } else f.st = 'stand'; }
    else if (f.st === 'wake') { if (f.t > 0) f.t--; else f.st = 'stand'; }
    else if (f.st === 'move') { const m = MOVES[f.mv]; f.mt++;
      if (f.mv === 'hop') { if (f.mt > m.su) lift(S, f); }
      else if (f.mt > m.su + m.ac + m.rc) { f.st = 'stand'; f.mv = null; f.hit = false; }
      else if (f.mv === 'lunge' && f.mt > m.su && f.mt <= m.su + m.ac) { if (S.feat.movement) shove(S, f, f.face * m.carry / m.ac); }
      else if (f.mv === 'ember' && f.mt === m.su) throwEmber(S, f); }
    if (f.air) fly(S, f); }
  /* F11: a command given while the fighter cannot act. L0 it is lost · L1 it waits 6 ticks for the fighter to be free */
  function press(S, f, a) { f.buf = S.L.F11 ? { a, until: S.tick + 6 } : free(f) ? { a, until: S.tick } : null; }
  const can = (S, f, a) => a === 'ember' ? S.feat.ember && !S.embers.some(e => e.o === f.side) : a === 'hop' ? S.feat.movement : S.feat.moves;
  /* what a free fighter does with its commands: a move, or a guard, a crouch, a step */
  function act(S, f) { if (S.L.F09 === 0 || free(f)) turn(S, f);
    if (!free(f)) { if (f.buf && S.tick > f.buf.until) f.buf = null; return; }
    const b = f.buf, i = f.in;
    if (b) { f.buf = null; if (S.tick <= b.until && can(S, f, b.a)) { f.st = 'move'; f.mv = b.a; f.mt = 1; f.x0 = f.x; f.hit = false; f.gh = null; return; } }
    f.gh = null;
    if (i.guard && S.feat.guard) { f.st = 'guard'; f.gh = i.guard; }
    else if (!S.feat.movement) f.st = 'stand';
    else if (i.crouch) f.st = 'crouch';
    else if (i.dir) { f.st = 'walk'; shove(S, f, f.face * (i.dir > 0 ? WALK : -BACK) / TPS); }
    else f.st = 'stand'; }

  /* the computer: every k ticks (8 hard, 24 easy) it reads the stage and gives its fighter commands. It knows the
     rules as the cards state them, not the levels the kernel runs at */
  const pick = (q, list) => { let s = 0; for (const o of list) s += o[0]; let x = q * s; for (const o of list) { x -= o[0]; if (x < 0) return o[1]; } return list[list.length - 1][1]; };
  function think(S, i) { const me = S.f[i], op = S.f[1 - i], A = me.ai, r = S.rnd, d = Math.abs(op.x - me.x), inp = { dir: 0, crouch: false, guard: null }; let cmd = null, done = false;
    const mine = S.embers.some(e => e.o === i), inc = S.embers.find(e => e.o !== i && (me.x - e.x) * e.dir > 0), om = op.st === 'move' ? MOVES[op.mv] : null, hopping = !!op.air || (om && (op.mv === 'hop' || op.mv === 'land'));
    const room = me.face > 0 ? me.x - HW : W - HW - me.x, far = op.face > 0 ? op.x - HW : W - HW - op.x, busy = hopping ? 1 : om ? om.su + om.ac + om.rc - op.mt + 1 : op.st === 'hit' ? op.t + 1 : 0;
    /* an attack is on its way: guard at its height, hop over a sweep, or beat a slow lunge to it */
    if (om && STRIKE[op.mv] && op.mt <= om.su + om.ac && (op.x - me.x) * op.face < 0) { const left = om.su + 1 - op.mt, reach = (op.mv === 'lunge' ? om.reach - Math.abs(op.x - op.x0) : om.max) + HW + .3;
      if (d <= reach && r() < A.react) { done = true;
        if (op.mv === 'sweep') { if (left >= 6 && r() < A.hop + .3) cmd = 'hop'; else inp.guard = r() < A.read ? 'low' : 'high'; }
        else if (op.mv === 'jab') { if (r() < .25) inp.crouch = true; else inp.guard = r() < A.read ? 'high' : 'low'; }
        else if (left >= 8 && d <= 1.3 && r() < .3) cmd = 'jab'; else inp.guard = r() < .5 ? 'high' : 'low'; } }
    /* an ember is on its way: hop over it when the timing is right, else guard or duck as it arrives */
    if (!done && inc) { const gap = Math.abs(me.x - inc.x) - HW - MOVES.ember.r, eta = gap / (MOVES.ember.speed / TPS);
      if (eta <= 44 && r() < A.react) { done = true;
        if (gap >= 2.6 && gap <= 3.6 && d > 3.3 && r() < A.hop + .3) cmd = 'hop';
        else if (eta <= A.k + 4) { const q = r(); if (q < .3) inp.crouch = true; else inp.guard = q < .65 ? 'high' : 'low'; }
        else inp.dir = d > 2.2 ? 1 : 0; } }
    /* the other cannot act: a hop is met with a jab, a move's recovery with the heaviest hit that is in time */
    if (!done && busy > 0 && r() < A.punish) {
      if (hopping) { if (d <= 1.7) { cmd = 'jab'; done = true; } }
      else if (op.st === 'hit' || op.mt > om.su + om.ac) { if (d <= 2.5 && d > 1.1 && busy >= 16) cmd = 'lunge'; else if (d <= 1.65 && busy >= 11) cmd = 'sweep'; else if (d <= 1.3 && busy >= 7) cmd = 'jab'; if (cmd) done = true; } }
    /* the other is down: stand where a hit can meet its first free tick, cross over it, or throw from afar */
    if (!done && (op.st === 'down' || op.st === 'wake')) { done = true; const up = op.st === 'down' ? op.t + 31 : op.t + 1, q = r();
      if (op.st === 'down' && op.t >= 18 && d >= .85 && d <= 2.2 && q < A.cross) cmd = 'hop';
      else if (d <= 1.6 && up >= 9 && up <= 12) cmd = 'sweep';
      else if (d <= 2.5 && d > 1.2 && up >= 14 && up <= 18 && q < .7) cmd = 'lunge';
      else if (d >= 4.5 && !mine && up > 30 && q < .6) cmd = 'ember';
      else inp.dir = d > 1.45 ? 1 : d < 1 ? -1 : 0; }
    /* nothing presses: by distance and by stance. A fighter presses forward or keeps away for a few seconds at a time
       (the one behind on health comes on, the one ahead backs off toward its wall and throws; whoever has the other near a wall stays on it); a guard that is up is opened from the height it does not cover */
    if (!done) { if (S.tick >= A.until) { const lead = (me.hp - op.hp) / HP, late = S.tick > S.limit - 600; A.press = r() < (late && lead ? (lead < 0 ? .95 : .1) : far < 4 ? .95 : lead > .05 ? .15 : lead < -.05 ? .9 : A.aggr); A.until = S.tick + 120 + Math.floor(r() * 180); }
      const q = r(), fwd = () => { inp.dir = 1; }, bk = () => { if (room > .3) inp.dir = -1; else inp.guard = q < .5 ? 'high' : 'low'; }, wait = () => {}, duck = () => { inp.crouch = true; }, P = a => () => { cmd = a; }, Gd = h => () => { inp.guard = h; };
      if (op.st === 'guard' && d <= 1.7 && r() < A.read) { if (op.gh === 'high') cmd = 'sweep'; else if (d <= 1.3) cmd = 'jab'; else inp.dir = 1; }
      else if (room < .6 && d <= 2.2 && r() < .25) cmd = 'hop';                                   // out of the corner
      else if (d <= 2.9 && r() < TUNE.idle) pick(q, A.press ? [[.3, wait], [.3, fwd], [.15, bk], [.12, Gd('high')], [.08, Gd('low')], [.05, duck]] : [[.5, bk], [.2, wait], [.15, Gd('high')], [.1, Gd('low')], [.05, duck]])();
      else if (A.press) {
        if (d > 5.5) pick(q, [[.65, fwd], [.08, P('hop')], [mine ? 0 : .2, P('ember')], [.05, Gd('high')]])();
        else if (d > 2.9) pick(q, [[.65, fwd], [d > 3.4 ? .05 : 0, P('hop')], [mine ? 0 : .15, P('ember')], [.06, Gd('high')]])();
        else if (d > 1.75) pick(q, [[.5, fwd], [.1, P('lunge')], [.1, Gd('high')], [.06, Gd('low')], [.08, bk]])();
        else if (d > 1.3) pick(q, [[.36, P('sweep')], [.24, fwd], [.03, P('lunge')], [.11, Gd('high')], [.11, Gd('low')], [.08, bk]])();
        else pick(q, [[.4, P('jab')], [.2, P('sweep')], [.12, Gd('high')], [.12, Gd('low')], [.08, bk], [.06, duck]])(); }
      else if (d > 5.5) pick(q, [[mine ? 0 : A.zone, P('ember')], [.45, bk], [.05, Gd('high')], [.05, wait]])();
      else if (d > 2.9) pick(q, [[mine ? 0 : A.zone * .5, P('ember')], [.7, bk], [.05, Gd('high')], [.05, duck]])();
      else if (d > 1.75) pick(q, [[.7, bk], [.05, P('lunge')], [.12, Gd('high')], [.08, Gd('low')], [.05, wait]])();
      else if (d > 1.3) pick(q, [[.2, P('sweep')], [.45, bk], [.14, Gd('high')], [.14, Gd('low')], [.05, duck]])();
      else pick(q, [[.26, P('jab')], [.12, P('sweep')], [.14, Gd('high')], [.14, Gd('low')], [.3, bk], [.04, duck]])(); }
    me.in = inp; if (cmd) press(S, me, cmd); }

  function step(S) {
    S.tick++; const T = S.tick, F = S.f; S.fx = S.fx.filter(e => T - e.t0 <= 14);
    for (const f of F) { f.ox = f.x; clock(S, f); }
    if (S.scene) { for (const e of S.scene.script) if (e[0] === T) { if (typeof e[2] === 'string') press(S, F[e[1]], e[2]); else F[e[1]].in = Object.assign({ dir: 0, crouch: false, guard: null }, e[2]); } }
    else for (let i = 0; i < 2; i++) if ((T + F[i].ai.off) % F[i].ai.k === 0) think(S, i);
    for (const f of F) act(S, f);
    for (const f of F) slide(S, f);
    bodies(S);
    for (const f of F) if (f.air && S.L.F06 === 2) f.air.x0 += f.x - f.air.want;                    // what a body, a wall or a slide did to a hop stays done
    embers(S); strikes(S);
    const a = F[0].hp <= 0, b = F[1].hp <= 0;
    if (S.feat.round && !S.scene && (a || b)) { S.done = true; S.winner = a && b ? -1 : a ? 1 : 0; S.why = 'knockout'; F.forEach(f => { if (f.hp <= 0) { f.st = 'down'; f.t = LIMIT; f.mv = null; f.air = null; f.y = 0; f.gh = null; fx(S, 'ko', { x: f.x }); } }); }
    else if (T >= S.limit) { S.done = true; if (!S.scene && S.feat.round) { S.winner = F[0].hp === F[1].hp ? -1 : F[0].hp > F[1].hp ? 0 : 1; S.why = 'time-out'; } }
    if (S.done && !S.scene) say(S, 'end', S.winner === null ? 'the round stops' : S.winner < 0 ? 'a draw' : 'p' + (S.winner + 1) + ' wins by ' + S.why);
  }

  /* the rule state in one number (what a twin pair is compared by), and what an outcome is called */
  const ST = { stand: 1, walk: 2, crouch: 3, guard: 4, move: 5, air: 6, hit: 7, block: 8, down: 9, wake: 10 }, MV = { jab: 1, sweep: 2, lunge: 3, ember: 4, hop: 5, land: 6 };
  function hash(S) { let h = 2166136261 >>> 0; const mix = v => { h ^= v & 0xffff; h = Math.imul(h, 16777619) >>> 0; };
    for (const f of S.f) { mix(Math.round(f.x * 50)); mix(Math.round(f.y * 50)); mix(f.hp); mix(ST[f.st] * 16 + (f.mv ? MV[f.mv] : 0)); mix(f.st === 'move' ? f.mt : f.t); mix(f.face + 2 + (f.gh === 'high' ? 4 : f.gh === 'low' ? 8 : 0)); }
    for (const e of S.embers) { mix(e.o + 1); mix(Math.round(e.x * 50)); } mix(S.embers.length); return h; }
  function outcome(S) { if (S.scene) { const v = S.scene.says(S); return { key: v[0], text: v[1] }; }
    const hp = S.f.map(f => f.hp);
    return { key: 'w' + S.winner, text: S.winner === null ? 'not over' : S.winner < 0 ? 'a draw at ' + hp[0] + ' : ' + hp[1] : 'p' + (S.winner + 1) + ' wins by ' + S.why + (S.why === 'time-out' ? ', ' + hp[0] + ' : ' + hp[1] : ''), winner: S.winner, tick: S.tick, hp }; }
  /* run a pair with the same seed to the end: where the rule states part, and the two outcomes */
  function twin(a, b) { const A = match(a), B = match(b); let at = null; while (!A.done || !B.done) { A.step(); B.step(); if (at === null && hash(A) !== hash(B)) at = Math.max(A.tick, B.tick); }
    const oa = outcome(A), ob = outcome(B); return { a: oa, b: ob, same: oa.key === ob.key, diverge: at, A, B }; }

  /* ---- probes: the scripted situations of this run. It wrote none for its elements; these two replay an issue of
     R4 (the fault as the session met it, and the same commands after the fix).
     at: where the two stand · script: [tick, fighter, a command | what it holds] ---- */
  const SCENES = {
    'P1-1': { name: 'A blocked sweep still knocks down', issue: 'P1-1', fault: 'P1-1', el: 'F12', rule: 'R-027', ticks: 96, focus: [3.2, 0, 11.2, 5], at: [6.5, 7.9],
      script: [[1, 1, { guard: 'low' }], [6, 0, 'sweep'], [30, 1, {}], [30, 1, 'lunge']],
      says: S => S.f[0].hp < HP ? ['blocked', 'p2 blocks the sweep, stays up and answers: p1 ' + S.f[0].hp + ', p2 ' + S.f[1].hp] : ['down', 'p2 is knocked down through its guard: p1 ' + S.f[0].hp + ', p2 ' + S.f[1].hp] },
    'P2-1': { name: 'An ember passes through a low guard', issue: 'P2-1', fault: 'P2-1', el: 'F12', rule: 'R-039', ticks: 110, focus: [2.6, 0, 12.2, 6], at: [4, 10],
      script: [[1, 1, { guard: 'low' }], [4, 0, 'ember']],
      says: S => S.f[1].hp < HP ? ['through', 'the ember goes through p2’s low guard: p2 ' + S.f[1].hp + ' health'] : ['blocked', 'p2 blocks the ember: p2 ' + S.f[1].hp + ' health'] } };

  /* what the game is made of, for the pictures that show it: every thing the rule cards describe, its figures with the
     rule each comes from, and the elements that read it */
  const ASSETS = [
    { id: 'stage', kind: 'stage', name: 'Stage', rules: ['R-041', 'R-042', 'R-043', 'R-044'], els: ['F08'], stats: [['width', '16 m', 'R-041'], ['ground', 'y = 0', 'R-041'], ['edges', 'two walls', 'R-042'], ['pushed into a wall', 'the attacker slides back', 'R-043'], ['an ember at an edge', 'is gone', 'R-044']], look: 'a flat stone floor under a low ember-lit sky, a plain wall at each end' },
    { id: 'round', kind: 'round', name: 'Round', rules: ['R-001', 'R-002', 'R-004', 'R-005', 'R-006'], els: [], stats: [['step', '60 ticks / s', 'R-001'], ['length', '45 s (2,700 ticks)', 'R-002'], ['won', 'the other’s health at 0', 'R-004'], ['at time-out', 'more health wins', 'R-005'], ['equal health', 'a draw', 'R-006']], look: 'a round clock between two health bars' },
    { id: 'fighter', kind: 'fighter', name: 'Fighter', rules: ['R-003', 'R-014', 'R-016', 'R-030', 'R-031', 'R-035', 'R-036'], els: ['F02', 'F09', 'F11'], stats: [['health', '100', 'R-003'], ['body', '0.8 × 1.8 m', 'R-035'], ['crouching', '1.1 m tall', 'R-035'], ['walks', '3.0 m / s', 'R-030'], ['backs off', '2.2 m / s', 'R-031'], ['turns', 'after recovery', 'R-036'], ['a command is kept', '6 ticks', 'R-016']], look: 'a lean duellist in a short cloak, one hand glowing like a coal' },
    { id: 'jab', kind: 'move', name: 'Jab', rules: ['R-007', 'R-008', 'R-015', 'R-017', 'R-018', 'R-024'], els: ['F01', 'F03', 'F04'], stats: [['start-up', '5 ticks', 'R-007'], ['active', '3 ticks', 'R-007'], ['recovery', '9 ticks', 'R-007'], ['damage', '6', 'R-008'], ['reach', '1.1 m', 'R-008'], ['hits', 'high', 'R-008'], ['hit-stun', '14 ticks', 'R-018']], look: 'a short straight punch at head height' },
    { id: 'sweep', kind: 'move', name: 'Sweep', rules: ['R-009', 'R-010', 'R-015', 'R-017', 'R-020', 'R-024'], els: ['F01', 'F03', 'F10'], stats: [['start-up', '9 ticks', 'R-009'], ['active', '4 ticks', 'R-009'], ['recovery', '18 ticks', 'R-009'], ['damage', '10', 'R-010'], ['reach', '1.4 m', 'R-010'], ['hits', 'low', 'R-010'], ['knocks down', '40 ticks', 'R-020']], look: 'a low spinning kick along the floor' },
    { id: 'lunge', kind: 'move', name: 'Lunge', rules: ['R-011', 'R-012', 'R-013', 'R-015', 'R-017', 'R-019', 'R-024'], els: ['F01', 'F03', 'F04'], stats: [['start-up', '14 ticks', 'R-011'], ['active', '5 ticks', 'R-011'], ['recovery', '24 ticks', 'R-011'], ['damage', '16', 'R-012'], ['reach', '2.4 m', 'R-012'], ['hits', 'mid', 'R-012'], ['carries', '1.2 m forward', 'R-013'], ['hit-stun', '20 ticks', 'R-019']], look: 'a long step forward behind a straight thrust' },
    { id: 'hop', kind: 'move', name: 'Hop', rules: ['R-032', 'R-033', 'R-034'], els: ['F06'], stats: [['start-up', '4 ticks', 'R-032'], ['in the air', '0.6 s', 'R-032'], ['apex', '1.6 m', 'R-032'], ['forward', '2.4 m', 'R-032'], ['landing', '6 ticks', 'R-033'], ['passes over', 'low hits and embers', 'R-034']], look: 'a short forward leap with the knees drawn up' },
    { id: 'ember', kind: 'shot', name: 'Ember', rules: ['R-019', 'R-037', 'R-038', 'R-039', 'R-040'], els: ['F07'], stats: [['start-up', '16 ticks', 'R-037'], ['recovery', '22 ticks', 'R-037'], ['damage', '8', 'R-038'], ['flies', '7 m / s at chest height', 'R-038'], ['hits', 'mid', 'R-039'], ['on the stage', 'one per fighter', 'R-040'], ['hit-stun', '20 ticks', 'R-019']], look: 'a fist-sized glowing coal trailing sparks' },
    { id: 'guard', kind: 'state', name: 'Guard', rules: ['R-025', 'R-026', 'R-027', 'R-028', 'R-029'], els: ['F12', 'F04', 'F05'], stats: [['held', 'no damage through it', 'R-025'], ['high guard', 'stops high and mid', 'R-026'], ['low guard', 'stops low and mid', 'R-027'], ['block-stun', '10 ticks', 'R-028'], ['pushback', '0.8 m', 'R-029']], look: 'forearms raised in front of the face, or dropped in front of the knees' },
    { id: 'stun', kind: 'state', name: 'Stun and knock-down', rules: ['R-018', 'R-019', 'R-020', 'R-021', 'R-022', 'R-023'], els: ['F04', 'F05', 'F10'], stats: [['hit-stun', '14 or 20 ticks', 'R-018'], ['knock-down', '40 ticks', 'R-020'], ['wake-up', '30 ticks, nothing hits', 'R-021'], ['pushback', '0.5 m on a hit', 'R-022'], ['slide', 'with friction', 'R-023']], look: 'a fighter flat on the floor, then rising on one knee' }
  ];

  root.DU = { TUNE, TPS, W, H, HW, TALL, LOW, FLAT, AIR, APEX, FWD, LIMIT, HP, MOVES, STRIKE, REF, CARDS, FEATURES, SCENES, ASSETS, levels, match, twin, hash, outcome, hurt, hitbox, pose, free, stateOf };
})(typeof window !== 'undefined' ? window : globalThis);
