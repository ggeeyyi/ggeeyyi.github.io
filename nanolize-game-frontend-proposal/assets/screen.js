/* What the game's screen shows at a moment of the run: the options of the canvas that plays it (paint.js).
   R1: a sketch of what the rule cards describe (nothing runs). R2: the kernel's own state, with the rule groups that
   are in. From R3: the white-box page. R4: open issues pinned where they were met, the freeze stamped. R5: the page
   at the levels the kernel runs at now, each element's own geometry in the state of its row. Delivered: the look.
   In a real run each of these is the run's own artifact played back (see the implementation plan); here game.js. */
(function () {
  'use strict';
  const NG = window.NG, PO = window.PO, rec = NG.rec;
  const ISSUE_AT = { 'P1-1': [37, 15.5], 'P1-2': [28.4, 13.8], 'P1-3': [12, 27], 'P2-1': [12, 25.6], 'P2-2': [6, 27], 'P2-3': [7.6, 16], 'P3-1': [24, 3], 'P4-1': [19, 15.2] };
  NG.ISSUE_AT = ISSUE_AT;
  NG.screenOpts = function (view, p) { p = p || {}; const c = view.counts, known = {}, o = { speed: 60, next: true, seeds: 12, keep: true, hold: 2200, spy: true, tint: {}, pins: null, stamp: null, ghost: false, none: false, labels: false, hud: false, view: null, features: null, levels: null, fin: false };
    PO.ASSETS.forEach(a => { let k = 0; a.rules.forEach(r => { k = Math.max(k, view.rules[r] >= 2 ? 2 : view.rules[r] ? 1 : 0); }); known[a.id] = k; }); o.known = known;
    if (!c.rules.kernel) return Object.assign(o, { none: true, look: 'sketch', labels: !p.phone, stage: 'sketch', caption: 'what the rule cards describe · nothing runs yet' });
    const cats = {}, feats = {}; rec.rules.forEach(r => { const k = r.category === 'win condition' ? 'win' : r.category; cats[k] = cats[k] || [0, 0]; cats[k][1]++; if (view.rules[r.id] >= 2) cats[k][0]++; });
    let on = 0; PO.FEATURES.forEach(f => { feats[f] = cats[f][0] / cats[f][1] >= .5; if (feats[f]) on++; }); o.features = feats; o.hud = feats.economy;
    const levels = {}; let low = 0;
    rec.elements.forEach(e => { const el = view.elements[e.id], ref = e.levels.length - 1, k = el.lineIndex === null || el.lineIndex === undefined ? ref : el.lineIndex; levels[e.id] = k; if (k < ref) low++; if (!view.r5.plan) return;
      const unsure = el.basis === 'conservative' || el.basis === 'uncovered' || Object.values(el.status).some(x => x === 'uncertain' || x === 'uncovered');
      const t = el.flag === 'refused' ? 'bad' : el.measuring ? 'info' : unsure && el.settled ? 'warn' : k < ref ? (k === 0 && el.cls === 'D' ? 'haze' : 'ok') : el.raisedBy ? 'ink' : null; if (t) o.tint[e.id] = t; });
    if (p.hover) o.tint[p.hover] = 'info'; o.levels = levels; o.ghost = low > 0; o.lowered = low;
    if (view.done || (view.build && view.build.levels === 'boundary')) { const look = p.look || 'final';
      return Object.assign(o, { look, view: look === 'white' ? 0 : null, fin: true, stage: 'final', caption: look === 'final' ? 'delivered at the boundary · the finished look (a stand-in)' : 'delivered at the boundary · the white-box page' }); }
    if (!view.build) return Object.assign(o, { look: 'kernel', stage: 'kernel', caption: c.rules.kernel < c.rules.total ? 'the kernel’s own state · ' + c.rules.kernel + ' of ' + c.rules.total + ' rules run' : 'the reference kernel · every level at the reference' });
    const open = Object.values(view.issues || {}).filter(i => i.open && ISSUE_AT[i.id]).map(i => ({ x: ISSUE_AT[i.id][0], y: ISSUE_AT[i.id][1], text: i.id, state: 'bad' }));
    return Object.assign(o, { look: 'white', view: 0, stage: view.r5.plan ? 'boundary' : 'white', pins: open.length ? open : null, stamp: view.freeze ? 'frozen ' + String(view.freeze.hash).slice(0, 7) : null,
      caption: view.r5.plan ? 'the white-box page · at the levels the kernel runs at now' : 'the white-box page · reference levels' + (open.length ? ' · ' + open.length + ' open issue' + (open.length > 1 ? 's' : '') : '') }); };

  /* the frame of one milestone for the making-of strip: the game as it stood when that milestone ended (or stands
     now, for the one at work); null while the milestone is not reached. One seed and one moment for all frames. */
  const ended = {};
  NG.frameOpts = function (view, id) { const st = view.msState[id]; if (st === 'pending' || id === 's01' || id === 'r0') return null;
    const t1 = view.msSpan[id] && view.msSpan[id].t1; let at = view; if (st === 'done' && t1) at = ended[id] && ended[id].t === t1 ? ended[id].v : (ended[id] = { t: t1, v: NG.fold(t1 - 1) }).v;
    const o = NG.screenOpts(at, { phone: true }); Object.assign(o, { seed: 3, at: 1500, next: false, hud: false, hp: false, labels: false, hold: 1200 });
    if (id === 'r4') { const pins = []; at.rounds.forEach(r => r.issues.forEach(i => { if (i.new && ISSUE_AT[i.id]) pins.push({ x: ISSUE_AT[i.id][0], y: ISSUE_AT[i.id][1], text: '', state: (at.issues[i.id] && at.issues[i.id].open) ? 'bad' : 'ok' }); })); o.pins = pins.length ? pins : null; }
    return o; };
})();
