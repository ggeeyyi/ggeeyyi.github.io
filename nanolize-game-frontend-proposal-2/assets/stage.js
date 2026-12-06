/* Stage detail: the frame every milestone's panel stands in (number, title, state, one line of what it is for,
   the gate's attempts with their lines word for word) and the registry of panels. A panel draws only its own body. */
(function () {
  'use strict';
  const NG = window.NG; NG.panels = {}; NG.gameViews = {}; NG.data = NG.data || {};
  NG.panel = (id, def) => { NG.panels[id] = def; };
  /* the game itself at this milestone (what is on screen), drawn above the records: same contract as a panel */
  NG.gameView = (id, def) => { NG.gameViews[id] = def; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  NG.esc = esc;
  /* h('div.cls', {attr}, [children | strings]) */
  NG.h = function (sel, attrs, kids) { const [tag, ...cls] = sel.split('.'); const e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
    if (Array.isArray(attrs) || typeof attrs === 'string' || typeof attrs === 'number' || attrs instanceof Node) { kids = attrs; attrs = null; }
    for (const k in attrs || {}) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'html') e.innerHTML = attrs[k]; else if (k.startsWith('on')) e[k] = attrs[k]; else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) e.setAttribute(k, attrs[k]); }
    [].concat(kids === undefined || kids === null ? [] : kids).forEach(c => { if (c === null || c === undefined || c === false) return; e.append(c instanceof Node ? c : document.createTextNode(String(c))); }); return e; };
  const WORD = { done: 'passed', active: 'at work', warn: 'blocked here', pending: 'not reached' };
  const DOES = { s01: 'Fix what is being rebuilt and from what: source class, version, mode, scope, and the clean room.',
    r0: 'A bench that can test, build and run experiments.', r1: 'Every rule on a card with its source; every rule-relevant element with a ladder of levels, coarse to reference.',
    r2: 'All rules in a deterministic kernel at the reference level, with a switch for every level of every element.',
    r3: 'One self-contained page that plays the kernel as a white-box and exports what a renderer would be given.',
    r4: 'Independent sessions test, play and audit until two rounds in a row find nothing that could change the result; then the kernel is frozen.',
    r5: 'Same-seed twin matches decide, level by level, how coarse each element may be; then the boundary is attacked as a whole.',
    r6: 'The game at the boundary levels, the boundary table, and the record of how it was found.' };

  function gateBlock(v, id) {
    const at = v.gates[id]; if (!at || !at.length) return id === 's01' ? null : NG.h('p.ng-gate-none', id === v.ms.id && !v.done ? 'The gate has not been asked yet: it runs when the lead tags ' + id + '.' : 'Gate not asked.');
    const lines = []; at.forEach(a => a.fails.forEach(f => { if (!lines.includes(f.what)) lines.push(f.what); }));
    const t = NG.h('table.ng-table.ng-gate'), head = NG.h('tr', [NG.h('th', 'Gate ' + id + ' · asked ' + at.length + (at.length > 1 ? ' times' : ' time'))].concat(at.map((a, i) =>
      NG.h('th.ng-gate-at', { html: '#' + (i + 1) + ' <span>' + NG.clock(a.t) + '</span>' }))));
    t.append(NG.h('thead', head)); const body = NG.h('tbody');
    lines.forEach(w => {
      const fix = at.map(a => a.fails.find(f => f.what === w)).find(Boolean).fix;
      const cells = at.map(a => NG.h('td.ng-gate-cell', a.fails.some(f => f.what === w) ? NG.h('i.ng-sq.s-failed', { title: 'missing at this attempt' }) : ''));
      const what = NG.h('td.ng-gate-what', { html: esc(w) + '<span class="ng-gate-fix">→ ' + esc(fix) + '</span>' });
      body.append(NG.h('tr', [what].concat(cells)));
    });
    const notes = at[at.length - 1].notes;
    const sums = at.map(a => NG.h('td.ng-gate-cell', a.ok ? NG.h('span.ng-pill.s-done', 'passed') : NG.h('span.ng-pill.s-failed', a.fails.length + (a.fails.length > 1 ? ' lines' : ' line'))));
    body.append(NG.h('tr.ng-gate-sum', [NG.h('td', notes.length ? 'what the gate ran: ' + notes.join(' · ') : '')].concat(sums)));
    t.append(body); return NG.h('div.ng-table-wrap', { 'data-scrolls': '' }, t);
  }

  /* mount(container) -> show(view, id): draws the stage frame for milestone id and lets its panel draw the body */
  NG.mountStage = function (box) {
    const st = { id: null, seq: -1, ctx: {}, gctx: {} };
    return function show(v, id, force) {
      const m = NG.msOf(id), state = v.msState[id];
      if (st.id !== id) { st.id = id; st.seq = -1; st.ctx = { state: {}, redraw: () => show(st.last, st.id, true) }; st.gctx = { state: {}, redraw: () => show(st.last, st.id, true) }; box.innerHTML = '';
        box.className = 'ng-detail s-' + state; st.head = NG.h('div.ng-detail-h'); st.does = NG.h('p.ng-does', DOES[id]); st.game = NG.h('div.ng-stage-game.gv-' + id); st.body = NG.h('div.ng-stage-body.p-' + id); st.gate = NG.h('div.ng-stage-gate');
        box.append(st.head, st.does, st.game, st.body, st.gate); }
      st.last = v; if (!force && st.seq === v.seq) return; st.seq = v.seq;
      box.className = 'ng-detail s-' + state;
      st.head.innerHTML = '<span class="ng-detail-n">' + m.name + '</span><h2>' + m.title + '</h2><span class="ng-pill s-' + state + ' ng-end">' + WORD[state] + '</span>';
      const p = NG.panels[id], gw = NG.gameViews[id];
      if (state === 'pending') { st.game.innerHTML = ''; st.gctx.drawn = false; }
      else if (gw) { st.gctx.first = !st.gctx.drawn; st.gctx.drawn = true; try { gw.render(st.game, v, st.gctx); } catch (err) { st.game.innerHTML = '<p class="ng-stage-empty">This view failed: ' + esc(err.message) + '</p>'; console.error(err); } }
      if (state === 'pending') { st.body.innerHTML = '<p class="ng-stage-empty">Not reached yet at this moment of the run.</p>'; st.ctx.drawn = false; }
      else if (p) { if (!st.ctx.drawn) st.body.innerHTML = ''; st.ctx.first = !st.ctx.drawn; st.ctx.drawn = true; try { p.render(st.body, v, st.ctx); } catch (err) { st.body.innerHTML = '<p class="ng-stage-empty">This panel failed: ' + esc(err.message) + '</p>'; console.error(err); } }
      else st.body.innerHTML = '<p class="ng-stage-empty">The panel of this milestone is not built yet.</p>';
      st.gate.innerHTML = ''; const g = gateBlock(v, id); if (g) st.gate.append(g);
    };
  };
})();
