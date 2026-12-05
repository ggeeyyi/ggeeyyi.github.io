/* r5 on screen: the same seed, one level lower. What lowering a level of one element does to the game.
   A row of the 14 elements (state and where the line stands, from the view), then one of two pictures of the chosen
   element: its situation played at every level in step, or two whole matches of one seed (reference | lowered).
   The pictures are ONE instance played by this prototype's kernel; every verdict, the line and who raised it are the
   run's records (the view). Built once and patched: the pictures are rebuilt only when the element, the tab, the
   level or the seed to show changes. */
(function () {
  'use strict';
  const NG = window.NG, PO = window.PO, h = NG.h, gv = NG.gv;
  const SHORT = { E01: 'hit shape', E02: 'shield arc', E03: 'beam width', E04: 'shell flight', E05: 'wind-up', E06: 'respawn', E07: 'knockback',
    E08: 'collision', E09: 'turn rate', E10: 'walls', E11: 'high ground', E12: 'refraction', E13: 'fog of war', E14: 'corpse' };
  const IDS = NG.rec.elements.map(e => e.id), DWELL = 4000;                        // ms a followed element stays before the next one takes its place
  const WORD = { active: 'being measured', done: 'settled', warn: 'conservative or flagged', failed: 'cells voided', open: 'open', pending: 'not started' };
  const NEEDS = 'a replay entry on the white-box page: ?seed=&levels=&policy= ; and the seed list of each cell in boundary/results';
  const twins = () => (NG.data && NG.data.twins) || {};
  const WIN = w => w === 0 ? 'p1 wins' : w === 1 ? 'p2 wins' : w === -1 ? 'a draw' : 'no winner';
  const put = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const strategy = id => NG.rec.policies.find(p => p.kind === 'exploit' && p.exploits === id) || null;

  /* ---------- what the records say ---------- */
  /* where the paired cells alone put the line (before a raise): boundary.json is not flagged while it only lags a raise */
  function ownLine(e, id) { const def = NG.EL[id], ps = NG.rec.pairs[id]; let k = PO.REF[id];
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
    for (const e of NG.rec.events) { if (e.t > v.t) break; if (e.type === 'measure' && e.element === id) m = e; } return m ? m.levels : null; }
  /* the record's verdict of one lowered level: [state, word] */
  function verdict(v, id, lid, live) { const s = v.elements[id].levels[lid];
    if (s === 'equivalent') return ['done', 'equivalent']; if (s === 'effect') return ['effect', 'changes who wins'];
    if (s === 'measuring' || (live && live.indexOf(lid) >= 0)) return ['active', 'measuring'];
    return s === 'uncertain' ? ['warn', 'uncertain'] : s === 'void' ? ['failed', 'voided'] : s === 'uncovered' ? ['warn', 'no cell'] : ['pending', 'not run']; }
  /* the tick a still frame of a scene shows (reduced motion): just after the last thing that happens in it */
  function keyTick(scene, levels) { const S = PO.match({ scene, levels }).run(); let t = 0;
    S.log.forEach(x => { if (x.type !== 'node' && x.type !== 'spawn' && x.type !== 'end') t = x.tick; }); return t ? Math.min(S.limit, t + 3) : 0; }
  const pill = (k, w) => k === 'effect' ? h('span.gv-effect', w) : h('span.ng-pill.is-small.s-' + k, w);
  /* fill a small box only when what it says changed */
  function fill(node, key, kids) { if (node._k === key) return; node._k = key; node.innerHTML = ''; kids().forEach(k => { if (k) node.append(k); }); }
  const lineWord = () => h('span.gv-r5-linew', 'the line');
  function reason(v, id) { const e = v.elements[id], pol = strategy(id), r = pol && pol.ratio ? pol.ratio[id] : null;
    return 'No scene and no cell: ' + (pol ? pol.id + (r ? ' uses it only ' + r + ' × as often as the baseline' : ' did not pass its check') : 'no strategy uses it')
      + ', so no strategy pair makes it matter. It stays at the reference level' + (e.cls ? ', class ' + e.cls + (e.basis ? ' (' + e.basis + ')' : '') : '') + '.'; }
  function stateLines(v, id) { const e = v.elements[id], out = [];
    if (e.raisedBy && e.line) { const f = e.raisedBy === 'adversary' ? v.r5.adv.reduce((a, r) => a.concat(r.found), []).find(x => x.element === id) : null;
      out.push(['', 'raised to ' + e.line + (e.raisedBy === 'combined' ? ' by the combined check' : ' by the adversary' + (f ? ' · ' + f.policy : ''))]); }
    if (flagged(e, id)) out.push(['.gv-r5-flag', (e.flag === 'refused' ? 'refused by gate r5 · ' : '') + (e.disagrees && e.declared ? 'boundary.json says ' + e.declared + ', the cells give ' + e.line : 'boundary.json now says ' + e.declared)]);
    return out; }

  /* ---------- which element to show when nobody chose: the one being measured, else the last whose line moved ---------- */
  let MOVES = null;
  function moves() { if (MOVES) return MOVES; MOVES = []; const prev = {}, ts = []; IDS.forEach(id => { prev[id] = NG.EL[id].reference; });
    NG.rec.events.forEach(e => { if ((e.type === 'look' || e.type === 'combined' || e.type === 'adv' || e.type === 'amend') && ts[ts.length - 1] !== e.t) ts.push(e.t); });
    ts.forEach(t => { const w = NG.fold(t); IDS.forEach(id => { const l = w.elements[id].line; if (l && l !== prev[id]) { MOVES.push({ t, id }); prev[id] = l; } }); });
    return MOVES; }
  function auto(v) { for (const id of IDS) if (v.elements[id].measuring) return id;
    let last = null; for (const m of moves()) { if (m.t > v.t) break; last = m.id; } return last || 'E01'; }

  /* ---------- one situation: the element's scene at every level, in step ---------- */
  function buildOne(id, two) {
    const E = NG.EL[id], sc = PO.SCENES[id], ref = PO.REF[id], pol = strategy(id), el = h('div.gv-r5-one');
    el.append(h('div.gv-r5-what', [h('b', id), h('span.gv-r5-name', E.name), sc ? h('span.gv-r5-scene', [h('i', sc.name), sc.line]) : null,
      pol && sc ? h('span.gv-r5-strat', [h('span.ng-label', 'strategy'), h('code', pol.id)]) : null]));
    if (!sc) {                                                                    // uncovered: nothing to play; its levels and the record's reason
      const rows = E.levels.map((l, k) => { const f = h('span.gv-r5-nos-f'); return { k, id: l.id, f, el: h('div.gv-r5-nos-l', [gv.glyph(id, k), h('b', l.id), h('span', l.name), k === ref ? h('span.gv-ref', 'reference') : null, f]) }; });
      const why = h('p.gv-r5-why'); el.append(h('div.gv-r5-nos', rows.map(r => r.el)), why);
      return { el, patch(v) { const e = v.elements[id];
        rows.forEach(r => { const on = e.line === r.id, vd = r.k < ref ? verdict(v, id, r.id, null) : null; r.el.classList.toggle('gv-r5-line', on);
          fill(r.f, (vd ? vd.join() : '') + on, () => [vd ? pill(vd[0], vd[1]) : null, on ? lineWord() : null]); });
        put(why, reason(v, id)); } }; }
    const s1 = gv.strip(id), s2 = two ? gv.strip(id, { levels: { E01: 1 } }) : null;
    [s1, s2].forEach(s => { if (!s) return; s.el.classList.add('gv-r5-strip'); if (s.cells.length < 3) s.el.classList.add('gv-r5-two');
      const still = keyTick(id, s === s2 ? { E01: 1 } : null);
      s.cells.forEach(c => { const o = { ghost: c.l < ref || s === s2 }; if (still) o.still = still; c.fig.reel.set(o); if (still && PO.calm()) c.fig.reel.start(); }); });
    if (s2) el.append(h('div.gv-r5-lab', h('span.ng-label', 'alone')), s1.el, h('div.gv-r5-lab', h('span.ng-label', 'with E01 at L1 (the combined check)')), s2.el);
    else el.append(s1.el);
    return { el, patch(v) { const e = v.elements[id], live = liveLevels(v, id);
      s1.cells.forEach(c => { const on = e.line === c.id, vd = c.l < ref ? verdict(v, id, c.id, live) : null; c.el.classList.toggle('gv-r5-line', on);
        fill(c.foot, (vd ? vd.join() : '') + on, () => [vd ? pill(vd[0], vd[1]) : null, on ? lineWord() : null]); });
      if (s2) { const t1 = v.r5.combined.find(c => c.verdict !== 'equivalent'), t2 = v.r5.combined.find(c => c.verdict === 'equivalent' && (c.raised || []).indexOf(id) >= 0);
        s2.cells.forEach(c => { const t = c.l < ref ? t1 : t2;
          fill(c.foot, t ? 'try' + t.try : '', () => t ? [c.l < ref ? pill('effect', 'changes who wins') : pill('done', 'equivalent'), h('span.gv-r5-try', 'try ' + t.try + ' · ' + NG.num(t.n) + ' pairs')] : []); }); }
    } };
  }

  /* ---------- whole match: two matches of one seed, the reference and one lowered level ---------- */
  function refOf(seed) { const T = twins(); for (const k in T) for (const q of ['same', 'diff']) { const d = T[k] && T[k][q]; if (d && d.seed === seed) return d.ref; } return null; }
  function buildWhole(id, l, kind, st, ctx) {
    const E = NG.EL[id], ref = PO.REF[id], tw = twins()[id + ':L' + l] || {}, d = tw[kind] || tw[kind === 'diff' ? 'same' : 'diff'] || null;
    const seed = d ? d.seed : 1, ro = d ? d.ref : refOf(seed), lo = d ? d.low : ro, total = Math.max(ro ? ro.tick : 0, lo ? lo.tick : 0) || 10800;
    const base = { seed, look: 'white', hud: true, speed: 300, hold: 2600, still: total }; if (id === 'E13') { base.view = 0; base.spy = true; }
    const part = d && d.diverge !== null && d.diverge !== undefined, bar = h('i.gv-r5-bar-f'), at = [0, 0];
    const play = k => r => { at[k] = r.S ? r.S.tick : 0; const w = (Math.min(1, Math.max(at[0], at[1]) / total) * 100).toFixed(1) + '%'; if (bar.style.width !== w) bar.style.width = w; };
    const pair = gv.pair(Object.assign({}, base, { loop: true, on: play(0) }), Object.assign({}, base, { levels: { [id]: l }, tint: { [id]: 'info' }, ghost: true, on: play(1) }),
      'reference' + (ro ? ' · ' + WIN(ro.winner) : ''), 'L' + l + ' ' + E.levels[l].name + (lo ? ' · ' + WIN(lo.winner) : ''));
    if (ro && lo && ro.winner !== lo.winner) pair.B.cap.classList.add('is-other');
    const lows = []; for (let k = 0; k < ref; k++) lows.push(k);
    const pick = lows.length > 1 ? gv.seg(lows.map(k => [String(k), 'L' + k]), String(l), k => { st.lv[id] = +k; ctx.redraw(); }, 'Lowered level') : h('span.gv-r5-lv1', 'L' + l);
    const pv = h('span.gv-r5-pv'), el = h('div.gv-r5-whole', [
      h('div.gv-r5-what', [h('b', id), h('span.gv-r5-name', E.name), pick, pv, h('span.gv-r5-seed', 'seed ' + seed)]), pair.el,
      h('div.gv-r5-part', [h('span', part ? ['the rule states part at tick ', h('b', NG.num(d.diverge))] : 'identical in every pair tried'),
        h('span.gv-r5-bar', { title: 'the match, tick 0 to ' + NG.num(total) }, [bar, part ? h('i.gv-r5-bar-m', { style: 'left:' + (d.diverge / total * 100).toFixed(2) + '%' }) : null]), h('span.gv-r5-part-e', NG.num(total))])]);
    return { el, patch(v) { const vd = verdict(v, id, 'L' + l, liveLevels(v, id)); fill(pv, vd.join(), () => [pill(vd[0], vd[1])]); } };
  }

  /* ---------- the frame of the block: built once ---------- */
  function build(root, st, ctx) {
    const d = { chips: {} };
    d.follow = h('button.ng-text-button.gv-r5-follow', { type: 'button', hidden: '', title: 'show the element the run is measuring', onclick: () => { st.pick = null; st.force = true; ctx.redraw(); } }, 'follow the run');
    d.seg = gv.seg([['one', 'One situation'], ['whole', 'Whole match']], st.tab, k => { st.tab = k; ctx.redraw(); }, 'What plays');
    const chips = h('div.gv-r5-chips', { role: 'group', 'aria-label': 'Elements' });
    IDS.forEach(id => { const line = h('span.gv-r5-chip-l'), el = h('button.ng-chip.gv-r5-chip', { type: 'button', 'data-el': id, onclick: () => { st.pick = st.pick === id ? null : id; st.force = true; ctx.redraw(); } },
      [h('i.ng-dot'), h('b', id), line, h('span.gv-r5-chip-n', SHORT[id])]); d.chips[id] = { el, line }; chips.append(el); });
    d.body = h('div.gv-r5-body'); d.state = h('p.gv-r5-state'); d.note = h('p.gv-r5-note');
    root.append(h('div.ng-sub.gv-r5-sub', [h('span.ng-label', 'On screen · the same seed, one level lower'), h('span.ng-proposed', { title: NEEDS }, 'needs a new record'),
      h('div.gv-r5-ctl', [d.follow, d.seg])]), chips, d.body, h('div.gv-r5-foot', [d.state, d.note]));
    return d;
  }
  function patchChips(d, v, sel) {
    IDS.forEach(id => { const c = d.chips[id], e = v.elements[id], s = chipState(v, e, id), line = e.line || NG.EL[id].reference;
      const cls = 'ng-chip gv-r5-chip' + (s === 'open' ? '' : ' s-' + s) + (id === sel ? ' is-picked' : ''), tip = id + ' ' + NG.EL[id].name + ' · ' + WORD[s] + ' · the line at ' + line;
      if (c.el.className !== cls) { c.el.className = cls; c.el.setAttribute('aria-pressed', String(id === sel)); }
      if (c.el.title !== tip) c.el.title = tip; put(c.line, line); });
  }

  NG.gameView('r5', { render(root, v, ctx) {
    const st = ctx.state; if (!st.tab) { st.tab = 'one'; st.pick = null; st.lv = {}; }
    if (ctx.first || !st.dom || !root.contains(st.dom.body)) { root.innerHTML = ''; st.dom = build(root, st, ctx); st.sig = null; st.part = null; st.sel = null; }
    const d = st.dom, want = st.pick || auto(v), now = performance.now();
    /* a followed element changes with the run; while the replay plays that is several times a second, so it stays a while */
    if (!st.sel || st.pick || st.force || now - st.selAt >= DWELL) { if (st.sel !== want) { st.sel = want; st.selAt = now; } }
    else if (want !== st.sel && !st.timer) st.timer = setTimeout(() => { st.timer = 0; if (root.isConnected) ctx.redraw(); }, DWELL - (now - st.selAt) + 40);
    st.force = false;
    const id = st.sel, e = v.elements[id], ref = PO.REF[id], one = st.tab === 'one';
    d.follow.hidden = !st.pick; patchChips(d, v, id);
    let sig, l = null, kind = null;
    if (one) sig = 'one|' + id + '|' + (id === 'E03' && v.r5.combined.length ? 2 : 1);
    else { l = st.lv[id] !== undefined ? st.lv[id] : ref - 1; kind = e.levels['L' + l] === 'effect' ? 'diff' : 'same'; sig = 'whole|' + id + '|' + l + '|' + kind; }
    if (sig !== st.sig) { st.sig = sig; d.body.innerHTML = ''; st.part = one ? buildOne(id, sig.slice(-1) === '2') : buildWhole(id, l, kind, st, ctx); d.body.append(st.part.el); }
    st.part.patch(v);
    const lines = stateLines(v, id); fill(d.state, lines.map(x => x[1]).join('|'), () => lines.map(x => h('span' + x[0], x[1])));
    const cells = Object.values(e.cells), n = (one ? cells : cells.filter(c => c.level === 'L' + l)).reduce((a, c) => a + (c.n || 0), 0);
    put(d.note, one && !PO.SCENES[id] ? '' : (one ? 'one situation' : 'one pair') + ', played by this prototype’s kernel · the verdict' + (one ? 's are' : ' is') + ' the records’' + (n ? ' over ' + NG.num(n) + ' pairs' : ''));
  } });
})();
