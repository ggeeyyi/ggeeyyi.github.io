/* r5 on screen: the same seed, one level lower. What lowering a level of one element does to the game.
   A row of the run's elements (state and where the line stands, from the view), then one of two pictures of the
   chosen element, both played by the run's own page on the frontend's clock: one situation at every level in step
   (a situation the run wrote for the element, or the moment the frontend finds itself: the first tick a lowered
   level's rule state differs from the reference), or two whole matches of one seed (reference | lowered).
   The pictures are ONE instance; every verdict, the line and who raised it are the run's records (the view).
   No game here. Built once and patched: the pictures are rebuilt only when the element, the tab or the level changes. */
(function () {
  'use strict';
  const NG = window.NG, RUN = window.NG_RUN, h = NG.h, gv = NG.gv, rec = NG.rec;
  const IDS = rec.elements.map(e => e.id), DWELL = 4000;                         // ms a followed element stays before the next one takes its place
  const REF = {}; rec.elements.forEach(e => { const k = e.levels.findIndex(l => l.id === e.reference); REF[e.id] = k < 0 ? e.levels.length - 1 : k; });
  const WORD = { active: 'being measured', done: 'settled', warn: 'conservative or flagged', failed: 'cells voided', open: 'open', pending: 'not started' };
  const NEEDS = 'a replay entry on the run’s page (asked for a seed, levels, a policy and a tick: interface 2 of the run package); and the seed list of each cell in boundary/results';
  const FOUND = 'one seed at every level, around the first tick a lowered level’s rule state differs from the reference';
  const put = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const pairsOf = id => rec.pairs[id] || [], levelIndex = (id, lid) => NG.EL[id].levels.findIndex(l => l.id === lid);

  /* ---------- what the records say ---------- */
  /* where the paired cells alone put the line (before a raise): boundary.json is not flagged while it only lags a raise */
  function ownLine(e, id) { const def = NG.EL[id], ps = pairsOf(id); let k = REF[id];
    while (k > 0 && ps.length && ps.every(p => { const c = e.cells[def.levels[k - 1].id + '|' + p]; return !!c && c.verdict === 'equivalent'; })) k--;
    return def.levels[k].id; }
  const flagged = (e, id) => e.flag === 'refused' || (e.disagrees && !!e.declared && !(e.raisedBy && e.declared === ownLine(e, id)));
  function chipState(v, e, id) {
    if (e.measuring) return 'active'; if (!v.r5.plan) return 'pending';
    const s = Object.values(e.status);
    if (s.indexOf('void') >= 0) return 'failed';
    if (flagged(e, id) || e.basis === 'conservative' || e.basis === 'uncovered' || s.indexOf('uncertain') >= 0 || s.indexOf('uncovered') >= 0) return 'warn';
    if (e.settled && v.r5.look) return 'done';
    return Object.keys(e.cells).length ? 'open' : 'pending'; }
  /* the levels of an element the run is measuring at this moment (its latest `measure` record), or null */
  function liveLevels(v, id) { if (!v.elements[id].measuring) return null; let m = null;
    for (const e of rec.events) { if (e.t > v.t) break; if (e.type === 'measure' && e.element === id) m = e; } return m ? m.levels : null; }
  /* the record's verdict of one lowered level: [state, word] */
  function verdict(v, id, lid, live) { const s = v.elements[id].levels[lid];
    if (s === 'equivalent') return ['done', 'equivalent']; if (s === 'effect') return ['effect', gv.effect()];
    if (s === 'measuring' || (live && live.indexOf(lid) >= 0)) return ['active', 'measuring'];
    return s === 'uncertain' ? ['warn', 'uncertain'] : s === 'void' ? ['failed', 'voided'] : s === 'uncovered' ? ['warn', 'no cell'] : ['pending', 'not run']; }
  /* the state colour the page lays on the element's own geometry at a lowered level */
  const TINT = { done: 'ok', effect: 'ink', active: 'info', warn: 'warn', failed: 'bad' };
  const pill = (k, w) => k === 'effect' ? h('span.gv-effect', w) : h('span.ng-pill.is-small.s-' + k, w);
  /* fill a small box only when what it says changed */
  function fill(node, key, kids) { if (node._k === key) return; node._k = key; node.innerHTML = ''; kids().forEach(k => { if (k) node.append(k); }); }
  const lineWord = () => h('span.gv-r5-linew', 'the line');
  /* lay a state colour on a cell's page (the helper's other style options stay) */
  function tint(c, id, state) { const t = TINT[state] || null; if (c._tint === t) return; c._tint = t; const f = c.fig.frame; f.set({ style: Object.assign({}, f.o.style, { tint: t ? { [id]: t } : null }) }); }
  function stateLines(v, id) { const e = v.elements[id], out = [];
    if (e.raisedBy && e.line) { const f = e.raisedBy === 'adversary' ? v.r5.adv.reduce((a, r) => a.concat(r.found), []).find(x => x.element === id) : null;
      out.push(['', 'raised to ' + e.line + (e.raisedBy === 'combined' ? ' by the combined check' : ' by the adversary' + (f ? ' · ' + f.policy : ''))]); }
    if (flagged(e, id)) out.push(['.gv-r5-flag', (e.flag === 'refused' ? 'refused by gate r5 · ' : '') + (e.disagrees && e.declared ? 'boundary.json says ' + e.declared + ', the cells give ' + e.line : 'boundary.json now says ' + e.declared)]);
    if (v.r5.plan && !pairsOf(id).length) out.push(['', 'no strategy pair exercises it: no cell, kept at the reference' + (e.cls ? ' · class ' + e.cls : '')]);
    return out; }
  /* an element raised by the combined check: the try that failed and the try that held, and the other elements that
     failed try screened, each at the level the boundary gave it then. null when the records do not say */
  function combinedOf(v, id) { if (v.elements[id].raisedBy !== 'combined') return null;
    const cs = v.r5.combined, k = cs.findIndex(c => c.verdict === 'equivalent' && (c.raised || []).indexOf(id) >= 0); let bad = null;
    for (let i = k - 1; i >= 0 && !bad; i--) if (cs[i].verdict !== 'equivalent' && cs[i].screen) bad = cs[i];
    if (!bad) return null; const decl = NG.events('boundary', undefined, bad.t).pop(), levels = {}, names = [];
    bad.screen.forEach(s => { const o = s.element; if (o === id || !NG.EL[o]) return; const lid = decl && decl.elements[o] ? decl.elements[o].boundary : v.elements[o].derived, l = levelIndex(o, lid);
      if (l >= 0 && l < REF[o]) { levels[o] = l; names.push(o + ' at ' + lid); } });
    return names.length ? { levels, names, bad, held: cs[k], at: levelIndex(id, v.elements[id].raisedTo) } : null; }

  /* ---------- which element to show when nobody chose: the one being measured, else the last whose line moved ---------- */
  let MOVES = null;
  function moves() { if (MOVES) return MOVES; MOVES = []; const prev = {}, ts = []; IDS.forEach(id => { prev[id] = NG.EL[id].reference; });
    rec.events.forEach(e => { if ((e.type === 'look' || e.type === 'combined' || e.type === 'adv' || e.type === 'amend') && ts[ts.length - 1] !== e.t) ts.push(e.t); });
    ts.forEach(t => { const w = NG.fold(t); IDS.forEach(id => { const l = w.elements[id].line; if (l && l !== prev[id]) { MOVES.push({ t, id }); prev[id] = l; } }); });
    return MOVES; }
  function auto(v) { for (const id of IDS) if (v.elements[id].measuring) return id;
    let last = null; for (const m of moves()) { if (m.t > v.t) break; last = m.id; } return last || IDS[0]; }

  /* ---------- one situation: the element at every level, in step ---------- */
  /* st.start: the step the pictures start from (0: the start of the match; else a starting point the run names) */
  function buildOne(id, comb, v, st, ctx) {
    const E = NG.EL[id], ref = REF[id], ps = pairsOf(id), el = h('div.gv-r5-one'), scene = h('span.gv-r5-scene'), from = st.start || 0;
    const where = ref < 1 ? null : gv.starts(from, k => { st.start = k; ctx.redraw(); });
    el.append(h('div.gv-r5-what', [h('b', id), h('span.gv-r5-name', E.name), scene, where,
      ps.length ? h('span.gv-r5-strat', { title: ps.join(' · ') }, [h('span.ng-label', 'strategy pairs'), h('code', String(ps.length))]) : null]));
    if (ref < 1) { el.append(gv.lack('This element has one level only: there is no lowered level to play.', null)); return { el, patch() {} }; }
    /* each lowered level's own geometry in the state the records give that level (the combined check: its two tries) */
    const state1 = (w, l) => l < ref ? verdict(w, id, E.levels[l].id, liveLevels(w, id))[0] : null, state2 = l => l < comb.at ? 'effect' : l === comb.at ? 'done' : null, coat = s => TINT[s] ? { [id]: TINT[s] } : null;
    const s1 = gv.strip(id, { style: { ghost: true }, tint: l => coat(state1(v, l)), from }), s2 = comb ? gv.strip(id, { levels: comb.levels, style: { ghost: true }, tint: l => coat(state2(l)), from }) : null;
    s1.cells.forEach(c => { c._tint = TINT[state1(v, c.l)] || null; });
    [s1, s2].forEach(s => { if (!s) return; s.el.classList.add('gv-r5-strip'); if (s.cells.length < 3) s.el.classList.add('gv-r5-two'); });
    if (where) where.offer(s1.cells[0].fig.frame);
    if (s1.probe) scene.append(h('i', s1.probe.title || ''), s1.probe.line || ''); else { scene.append(h('i', 'seed ' + RUN.match.seed), FOUND);
      s1.done.then(r => { if (r && r.since) scene.append(', looked for from step ' + NG.num(r.since) + ' on'); }); }
    if (s2) el.append(h('div.gv-r5-lab', h('span.ng-label', 'alone')), s1.el, h('div.gv-r5-lab', h('span.ng-label', 'with ' + comb.names.join(', ') + ' (the combined check)')), s2.el);
    else el.append(s1.el);
    return { el, patch(v) { const e = v.elements[id], live = liveLevels(v, id);
      s1.cells.forEach(c => { const on = e.line === c.id, vd = c.l < ref ? verdict(v, id, c.id, live) : null; c.el.classList.toggle('gv-r5-line', on); tint(c, id, vd ? vd[0] : null);
        fill(c.foot, (vd ? vd.join() : '') + on, () => [vd ? pill(vd[0], vd[1]) : null, on ? lineWord() : null]); });
      if (s2) s2.cells.forEach(c => { const t = c.l < comb.at ? comb.bad : c.l === comb.at ? comb.held : null, low = t === comb.bad;
        fill(c.foot, t ? 'try' + t.try : '', () => t ? [low ? pill('effect', gv.effect()) : pill('done', 'equivalent'), h('span.gv-r5-try', 'try ' + t.try + ' · ' + NG.num(t.n) + ' pairs')] : []); });
    } };
  }

  /* ---------- whole match: two matches of one seed on one clock, the reference and one lowered level ---------- */
  /* st.start: the step both matches start from (0: the start; else a starting point the run names): both are then the
     reference match up to that step, and what is compared, said and scored is what comes after it */
  function buildWhole(id, l, st, ctx) {
    const E = NG.EL[id], ref = REF[id], seed = RUN.match.seed, lid = E.levels[l].id, tps = RUN.tps || RUN.rate || 30, from = st.start || 0;
    const outA = h('b.gv-r5-out'), outB = h('b.gv-r5-out'), bar = h('i.gv-r5-bar-f'), past = h('i.gv-r5-bar-s', { hidden: '' }), at = h('i.gv-r5-bar-m', { hidden: '' }), say = h('span', 'finding where the two part …'), endN = h('span.gv-r5-part-e');
    const pair = gv.pair({ seed, from, style: { hud: true } }, { seed, from, levels: { [id]: l }, style: { hud: true, ghost: true, tint: { [id]: 'info' } } },
      [h('span', 'reference'), outA], [h('span', lid + ' ' + E.levels[l].name), outB], { speed: tps * 10, hold: 2600 });
    const A = pair.A.frame, B = pair.B.frame, part = { el: null, patch: null, gone: false }; let total = 0;
    const move = () => { const lim = total || Math.max(A.limit || 0, B.limit || 0), w = lim ? (Math.min(1, Math.max(A.tick, B.tick) / lim) * 100).toFixed(1) + '%' : '0'; if (bar.style.width !== w) bar.style.width = w; };
    A.onTick = B.onTick = move;
    /* both matches played aside to their ends: where their rule states part, and how each ends */
    NG.host.parting(A, B).then(p => { if (part.gone || !part.el.isConnected) return; total = Math.max(p.a.ticks || 0, p.b.ticks || 0, 1); const S = p.since || 0;
      say.innerHTML = ''; if (p.tick === null) say.append(p.failed ? 'the page stopped answering: ' + p.failed : p.whole ? 'on this seed the rule states stay the same ' + (S ? 'from step ' + NG.num(S) + ' ' : '') + 'to the end' : S ? 'no difference from step ' + NG.num(S) + ' to step ' + NG.num(S + (p.upto || 0)) + ' of this seed' : 'no difference in the first ' + NG.num(p.upto || 0) + ' steps of this seed');
      else { say.append('the rule states part at tick ', h('b', NG.num(p.tick)), S ? ' · both are the reference match up to tick ' + NG.num(S) : ''); at.style.left = (Math.min(1, p.tick / total) * 100).toFixed(2) + '%'; at.hidden = false; }
      if (S) { past.style.width = (Math.min(1, S / total) * 100).toFixed(2) + '%'; past.hidden = false; }
      endN.textContent = NG.num(total) + ' ticks'; if (p.a.outcome) outA.textContent = p.a.outcome.text; if (p.b.outcome) outB.textContent = p.b.outcome.text;
      if (p.a.outcome && p.b.outcome && p.a.outcome.key !== p.b.outcome.key) pair.B.cap.classList.add('is-other');
      if (NG.host.calm()) pair.group.set({ still: total }); else pair.group.o.speed = Math.max(tps * 2, Math.min(tps * 12, (total - S) / 30)); move(); const sc = gv.score('The two matches as scores'); part.el.append(sc.el); sc.score.set([p.a, p.b], { from: S, part: p.tick, pick: id, names: ['reference', lid] }); const mv = A.onTick; A.onTick = B.onTick = f => { mv(f); sc.score.head(f.step); }; });
    const lows = []; for (let k = 0; k < ref; k++) lows.push(k);
    const pick = lows.length > 1 ? gv.seg(lows.map(k => [String(k), E.levels[k].id]), String(l), k => { st.lv[id] = +k; ctx.redraw(); }, 'Lowered level') : h('span.gv-r5-lv1', lid);
    const pv = h('span.gv-r5-pv'), where = gv.starts(from, k => { st.start = k; ctx.redraw(); }); if (where) where.offer(A);
    part.el = h('div.gv-r5-whole', [
      h('div.gv-r5-what', [h('b', id), h('span.gv-r5-name', E.name), pick, pv, where, h('span.gv-r5-seed', 'one seed · seed ' + seed)]), pair.el,
      h('div.gv-r5-part', [say, h('span.gv-r5-bar', { title: 'the match, from tick 0 to its end' }, [bar, past, at]), endN])]);
    part.patch = v => { const vd = verdict(v, id, lid, liveLevels(v, id)); fill(pv, vd.join(), () => [pill(vd[0], vd[1])]); };
    return part;
  }

  /* ---------- the frame of the block: built once ---------- */
  function build(root, st, ctx, can) {
    const d = { chips: {} }, sub = h('div.ng-sub.gv-r5-sub', [h('span.ng-label', 'On screen · the same seed, one level lower'), h('span.ng-proposed', { title: NEEDS }, 'needs a new record')]);
    d.top = sub; root.append(sub);
    if (!can) { root.append(gv.lack(NG.has('page') ? 'The page is not built yet.'
      : 'To play the same seed one level lower, the run would need its page with a replay entry: asked for a seed and levels, it plays that match, and two of them can be compared tick by tick. The ladders and the verdicts are in the records below.', null)); return d; }
    d.follow = h('button.ng-text-button.gv-r5-follow', { type: 'button', hidden: '', title: 'show the element the run is measuring', onclick: () => { st.pick = null; st.force = true; ctx.redraw(); } }, 'follow the run');
    d.seg = gv.seg([['one', 'One situation'], ['whole', 'Whole match']], st.tab, k => { st.tab = k; ctx.redraw(); }, 'What plays');
    sub.append(h('div.gv-r5-ctl', [d.follow, d.seg]));
    const chips = h('div.gv-r5-chips', { role: 'group', 'aria-label': 'Elements' }); chips.style.setProperty('--n', IDS.length); chips.style.setProperty('--n2', Math.ceil(IDS.length / 2));
    IDS.forEach(id => { const line = h('span.gv-r5-chip-l'), el = h('button.ng-chip.gv-r5-chip', { type: 'button', 'data-el': id, onclick: () => { st.pick = st.pick === id ? null : id; st.force = true; ctx.redraw(); } },
      [h('i.ng-dot'), h('b', id), line, h('span.gv-r5-chip-n', NG.EL[id].name)]); d.chips[id] = { el, line }; chips.append(el); });
    d.body = h('div.gv-r5-body'); d.state = h('p.gv-r5-state'); d.note = h('p.gv-r5-note');
    root.append(chips, d.body, h('div.gv-r5-foot', [d.state, d.note]));
    return d;
  }
  function patchChips(d, v, sel) {
    IDS.forEach(id => { const c = d.chips[id], e = v.elements[id], s = chipState(v, e, id), line = e.line || NG.EL[id].reference;
      const cls = 'ng-chip gv-r5-chip' + (s === 'open' ? '' : ' s-' + s) + (id === sel ? ' is-picked' : ''), tip = id + ' ' + NG.EL[id].name + ' · ' + WORD[s] + ' · the line at ' + line;
      if (c.el.className !== cls) { c.el.className = cls; c.el.setAttribute('aria-pressed', String(id === sel)); }
      if (c.el.title !== tip) c.el.title = tip; put(c.line, line); });
  }

  NG.gameView('r5', { render(root, v, ctx) {
    const st = ctx.state, can = NG.has('page') && !!v.build; if (!st.tab) { st.tab = 'one'; st.pick = null; st.lv = {}; }
    if (ctx.first || st.can !== can || !st.dom || !root.contains(st.dom.top)) { root.innerHTML = ''; st.can = can; st.dom = build(root, st, ctx, can); st.sig = null; st.part = null; st.sel = null; }
    if (!can) return;
    const d = st.dom, want = st.pick || auto(v), now = performance.now();
    /* a followed element changes with the run; while the replay plays that is several times a second, so it stays a while */
    if (!st.sel || st.pick || st.force || now - st.selAt >= DWELL) { if (st.sel !== want) { st.sel = want; st.selAt = now; } }
    else if (want !== st.sel && !st.timer) st.timer = setTimeout(() => { st.timer = 0; if (root.isConnected) ctx.redraw(); }, DWELL - (now - st.selAt) + 40);
    st.force = false;
    const id = st.sel, e = v.elements[id], ref = REF[id], one = st.tab === 'one' || ref < 1, comb = one ? combinedOf(v, id) : null;
    d.follow.hidden = !st.pick; patchChips(d, v, id);
    let sig, l = null;
    if (one) sig = 'one|' + id + '|' + (comb ? comb.names.join() + comb.at : '') + '|' + (st.start || 0);
    else { l = st.lv[id] !== undefined && st.lv[id] < ref ? st.lv[id] : ref - 1; sig = 'whole|' + id + '|' + l + '|' + (st.start || 0); }
    if (sig !== st.sig) { st.sig = sig; if (st.part) st.part.gone = true; d.body.innerHTML = ''; st.part = one ? buildOne(id, comb, v, st, ctx) : buildWhole(id, l, st, ctx); d.body.append(st.part.el); }
    st.part.patch(v);
    const lines = stateLines(v, id); fill(d.state, lines.map(x => x[1]).join('|'), () => lines.map(x => h('span' + x[0], x[1])));
    const cells = Object.values(e.cells), n = (one ? cells : cells.filter(c => c.level === NG.EL[id].levels[l].id)).reduce((a, c) => a + (c.n || 0), 0);
    put(d.note, ref < 1 ? '' : (one ? 'one situation' : 'one seed') + ', played by the run’s page · the verdict' + (one ? 's are' : ' is') + ' the records’' + (n ? ' over ' + NG.num(n) + ' pairs' : ''));
  } });
})();
