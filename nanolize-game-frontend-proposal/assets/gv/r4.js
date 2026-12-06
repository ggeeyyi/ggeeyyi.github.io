/* r4 on screen: what the sessions met. The issues of the verification rounds that the run can replay, each as one
   clip: the run's page as it was built before the fix beside the page as it is now, the same situation on one clock.
   The list (who found it, how it stands) is read from the rounds of the view; which issues carry a replay, and how
   to ask for it, is the run's manifest (NG.run.issues); what happens in each half is the page's own report. An
   issue without a replay stays in the records below. No game here. Built once and patched: the list is redrawn when
   a round changes it, the clip only when another issue is chosen or its fix arrives. */
(function () {
  'use strict';
  const NG = window.NG, RUN = window.NG_RUN, h = NG.h, gv = NG.gv, RATIO = 1.6;
  const NEEDS = 'a replay entry per issue (issues in the manifest, interface 1 of the run package): the situation to load (seed, levels, tick) and the page as it was built before the fix';
  const put = (node, text) => { if (node.textContent !== text) node.textContent = text; };

  /* the issues with a replay as the rounds of the view leave them, in the order they were found; and how many issues there are in all */
  function issues(v) { const m = {}, order = []; let all = 0;
    v.rounds.forEach(r => r.issues.forEach(i => { if (i.new) all++; if (!RUN.issues[i.id]) return;
      if (i.new) { if (!m[i.id]) order.push(i.id); m[i.id] = { id: i.id, priority: i.priority, title: i.title || i.id, rule: i.rule, element: i.element, from: i.from, found: r.round, status: i.status, at: r.round }; }
      else if (m[i.id]) { m[i.id].status = i.status; m[i.id].at = r.round; } }));
    return { list: order.map(id => m[id]), all }; }
  const fixed = x => x.status === 'fixed' || x.status === 'verified';
  function stateOf(x) { return x.status === 'verified' ? ['.s-done', 'verified · round ' + x.at] : x.status === 'fixed' ? ['', 'fixed'] :
    x.status === 'reopened' ? ['.s-failed', 'reopened · round ' + x.at] : x.status === 'open' ? ['.s-failed', 'open'] : ['', x.status]; }
  const capFix = x => x.status === 'verified' ? 'after the fix · verified in round ' + x.at : 'after the fix · not re-tested yet';
  const capOpen = x => x.status === 'reopened' ? 'reopened in round ' + x.at + ' · no fix that holds yet' : 'not fixed yet';

  function build(root, st, can) {
    const d = st.dom = { reel: null }; st.listKey = st.clipKey = null; st.cur = null;
    root.append(h('div.ng-sub.gv-r4-sub', [h('span.ng-label', 'On screen · what the sessions met'), h('span.ng-proposed', { title: NEEDS }, 'needs a new record')]));
    if (!can) { d.grid = gv.lack(NG.has('issues') && NG.has('page') ? 'The page is not built yet.'
      : 'To show an issue as the session met it, the run would need a replay for it: the seed, the levels, the tick, and the page as it was built before the fix. The issues themselves are in the rounds below.', null); root.append(d.grid); return; }
    d.list = h('ol.gv-r4-list'); d.none = h('p.ng-note.gv-r4-none', 'No round yet.'); d.more = h('p.ng-note.gv-r4-more'); d.clip = h('div.gv-r4-clip'); d.side = h('div.gv-r4-side', [d.none, d.list, d.more]);
    d.grid = h('div.gv-r4-grid', [d.side, d.clip]); root.append(d.grid); }
  /* before the first round there is no issue to show: the run's page as a player session plays it, and who plays now */
  function reel(d, v, empty) {
    if (!empty) { if (d.reel) { d.reel.el.remove(); d.reel = null; } return; }
    if (!d.reel) { let seed = RUN.match.seed; const fig = d.reel = gv.page({ style: { hud: true, view: 0 }, seed, ratio: 1.5 }, '', { speed: RUN.tps * 4, hold: 2200, next: () => { seed = seed % (RUN.match.seeds || 1) + 1; fig.frame.set({ seed }); } });
      fig.el.classList.add('gv-r4-reel'); d.side.append(fig.el); }
    const at = v.running.filter(s => s.role === 'player').map(s => s.id);
    put(d.reel.cap, 'what a player session plays' + (at.length ? ' · ' + at.join(', ') + ' at work' : '')); }

  function item(x, v, picked, pick) { const s = stateOf(x), by = v.sessions.find(q => q.id === x.from);
    return h('li', h('button.ng-chip.gv-r4-item' + (picked ? '.is-picked' : ''), { type: 'button', 'data-id': x.id, 'aria-pressed': String(picked), onclick: () => pick(x.id) }, [
      h('span.gv-r4-top', [h('span.gv-r4-pr', x.priority), h('b', x.id), h('span.ng-pill.is-small.ng-end' + s[0], s[1])]),
      h('span.gv-r4-title', x.title), h('span.gv-r4-by', (by ? by.role + ' ' : '') + x.from + ' · round ' + x.found)])); }

  /* the clip of one issue: the page as built before the fix, and beside it the page now (a dashed place until there is a fix).
     How each half ends is what its page reports: asked once aside at the start, and again whenever the clip reaches its end */
  function clip(x, st) { const I = RUN.issues[x.id], cur = st.cur = { id: x.id, fixed: fixed(x) };
    const cap = () => { const a = h('span', ''), b = h('b.gv-r4-out', ''); return { a, b, kids: [a, b] }; };
    cur.capA = cap(); cur.capB = cap();
    const seed = I.seed || RUN.match.seed, box = h('div.gv-r4-run'), rate = RUN.tps || RUN.rate || 30;
    /* the page as built before the fix against the page now, one seed: shown around the first step they differ. The
       manifest names that step: a page that can start a replay in the middle starts a few seconds before it (up to
       there both builds play the same match, so nothing of it need be played to find where they part) */
    if (cur.fixed) { const c = gv.compare([{ label: 'before the fix', opts: { seed, src: I.before } }, { label: 'after the fix', opts: { seed } }], { from: Math.max(0, (I.step || 0) - rate * 6) }); c.cells[0].foot.append(cur.capA.a); c.cells[1].foot.append(cur.capB.a); box.append(c.el); }
    else { const at = I.step || 0, lead = Math.max(0, at - rate * 2), fa = gv.page({ seed, src: I.before, from: lead, ratio: RATIO }, cur.capA.kids, { from: lead, to: at + rate * 4, speed: rate * .75, hold: 1500 });
      box.append(h('div.gv-pair', [fa.el, h('figure.gv-fig', [h('div.gv-r4-ph', { style: 'aspect-ratio:' + RATIO }, 'after the fix'), h('figcaption.gv-cap', cur.capB.kids)])])); }
    const rule = x.rule && NG.RULE[x.rule], el = x.element && NG.EL[x.element];
    cur.el = h('div', [box, h('p.gv-r4-names', [x.rule ? h('span', [h('span.ng-label', 'rule'), h('code', x.rule), rule ? rule.category : '']) : null,
      el ? h('span', [h('span.ng-label', 'element'), h('code', x.element), el.name]) : null])]);
    return cur.el; }

  NG.gameView('r4', { render(root, v, ctx) {
    const st = ctx.state, can = NG.has('issues') && NG.has('page') && !!RUN.issues && !!v.build;
    if (ctx.first || st.can !== can || !st.dom || !root.contains(st.dom.grid)) { root.innerHTML = ''; st.can = can; build(root, st, can); }
    if (!can) return;
    const d = st.dom, got = issues(v), list = got.list, ids = list.map(x => x.id);
    const sel = st.pick && ids.indexOf(st.pick) >= 0 ? st.pick : ids.length ? list.reduce((a, b) => b.found >= a.found ? b : a).id : null;   // the latest one found
    const empty = !list.length, rounds = v.rounds.length > 0; d.grid.classList.toggle('gv-r4-empty', empty); d.none.hidden = rounds; d.list.hidden = empty; reel(d, v, empty);
    put(d.more, !rounds ? '' : empty ? 'None of the ' + got.all + ' issues so far carries a replay.' : list.length + ' of ' + got.all + ' issues carry a replay'); d.more.hidden = !rounds;
    const lk = list.map(x => x.id + x.status + x.at).join('|') + '>' + sel;
    if (lk !== st.listKey) { st.listKey = lk; const act = document.activeElement, keep = act && d.list.contains(act) ? act.getAttribute('data-id') : null;
      d.list.innerHTML = ''; list.forEach(x => d.list.append(item(x, v, x.id === sel, id => { st.pick = id; ctx.redraw(); })));
      if (keep) { const b = d.list.querySelector('[data-id="' + keep + '"]'); if (b) b.focus({ preventScroll: true }); } }
    const x = list.find(q => q.id === sel) || null, ck = x ? x.id + (fixed(x) ? '+' : '-') : '';
    if (ck !== st.clipKey) { st.clipKey = ck; d.clip.innerHTML = ''; st.cur = null; if (x) d.clip.append(clip(x, st)); }
    if (x && st.cur) { const c = st.cur; put(c.capA.a, 'as session ' + x.from + ' met it · round ' + x.found); put(c.capB.a, c.fixed ? capFix(x) : capOpen(x)); }
  } });
})();
