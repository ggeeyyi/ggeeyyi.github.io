/* Step detail: the frame every step's panel stands in (its place among the eight, its plain name with the harness's
   own name beside it, its state, one line of what it is for, the attempts of the check at its end with their lines
   word for word) and the registry of panels. A panel draws only its own body.
   Also here, because every page of the detailed kind loads this file: the words the two pages share (NG.GLOSSARY),
   and the replay bar of the dry run put into the simple page's form (NG.demoBar). */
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
  /* what the run's experiments compare, in the run's own words ("who wins", or the measure the run names) */
  const what = () => NG.gv && NG.gv.words ? NG.gv.words().what : 'the result';
  NG.what = what;

  /* One glossary for the two pages: [the harness's term, the simple page's word, one plain line]. The detailed page
     keeps the harness's term where an operator needs it and pairs it once with the plain word; this list is the
     whole pairing, shown under "Words" on the detailed page. {what} is the run's own measure. */
  NG.GLOSSARY = [
    ['milestone, stage · Stage 01, R0 … R6', 'step · Choose, Set up, Rules, Kernel, Playable, Verify, Simplify, Deliver', 'one of the eight parts of a run'],
    ['gate', 'check', 'the test a step must pass before the next begins; it can say no several times'],
    ['kernel', 'kernel', 'the small program that plays the game by its rules, with no picture'],
    ['white-box', 'plain picture · the Screen', 'the kernel’s state drawn in simple shapes, playable'],
    ['diffusion · class D', 'the renderer · left to the renderer', 'the program that draws the finished look; a part the kernel does not need is left to it'],
    ['element · E01, F01 …', 'part', 'one thing the kernel computes that could be computed more simply'],
    ['level · L0, L1 … · a rung of the ladder', 'level', 'one way to compute a part, from the simplest (L0) to full detail'],
    ['reference level', 'full detail', 'the most exact level; what every simpler level is compared with'],
    ['boundary · the line', 'the level in use', 'the simplest level of a part that leaves {what} unchanged'],
    ['switch', 'a level the kernel can run', 'the kernel has a switch, with a test of its own, for every level of every part'],
    ['twin matches', 'test matches', 'two matches from one seed, one of them with one part at a simpler level'],
    ['cell', 'comparison', 'one simpler level of one part, tested with one strategy'],
    ['look', 'pass', 'one of several growing batches of test matches'],
    ['equivalent', '{what}: unchanged', 'the measured change stayed inside the margin (δ)'],
    ['effect', 'changes {what}', 'the measured change is outside the margin: the level is rejected'],
    ['uncertain · conservative', 'not sure · kept at full detail, to be safe', 'the tests could not tell'],
    ['uncovered · class U', 'could not be tested', 'no test match makes use of the part: it stays at full detail'],
    ['voided', 'set aside, to test again', 'a comparison measured before a fault in the kernel was fixed'],
    ['raised', 'put back', 'a part returned to a more exact level after a later check'],
    ['combined check', 'all together', 'every part at its level in use at once'],
    ['adversary', 'break-it test', 'a tester looks for a way to play that the simplified game gets wrong'],
    ['role session · V verifier, P player, A auditor, X adversary', 'independent tester', 'a separate session that tests, plays or audits; it cannot see what the lead sees'],
    ['self-verification', 'rounds of checks', 'the testers go over the game until two rounds in a row find nothing serious'],
    ['freeze', 'the kernel is frozen', 'from here on the kernel’s files may not change'],
    ['waived', 'not tested, reason given', 'a rule left without a test on purpose'],
    ['expectation', 'expected result', 'what must happen in the game, written down before it is played'],
    ['lap', 'lap', 'the run goes back to an earlier step: after a fault in the kernel, or when it resumes after waiting for you'],
    ['clean-room refusal', 'a call blocked by the clean room', 'the run reached for material it may not look at'],
    ['pull-back · stop without a commit', 'sent back to work', 'the lead tried to stop without saving new work']];

  /* How the parts stand at a moment, in the simple page's three numbers: run simpler · left to the renderer · at full
     detail; and of those at full detail: needed (a simpler level changes the result), kept to be safe (the tests
     could not tell), could not be tested (no test match uses the part). Counted from the view, as the simple page does. */
  NG.split = function (v) { const s = { n: 0, simp: 0, rend: 0, full: 0, need: 0, safe: 0, untested: 0 };
    NG.rec.elements.forEach(E => { const el = v.elements[E.id]; if (!el || !el.listed) return; s.n++;
      const ref = E.levels.findIndex(l => l.id === E.reference), k = el.lineIndex === null || el.lineIndex === undefined ? ref : el.lineIndex;
      if (k < ref) { if (el.cls === 'D' && k === 0) s.rend++; else s.simp++; }
      else { s.full++; if (el.cls === 'U' || el.basis === 'uncovered') s.untested++; else if (el.basis === 'conservative') s.safe++; else s.need++; } });
    return s; };

  const WORD = { done: 'passed', active: 'at work', warn: 'waiting for you', pending: 'not reached' };
  /* what a step is for, in one line; the harness's own terms stand once in brackets beside the plain word */
  const DOES = { s01: 'Fix what is being rebuilt and from what: the kind of source (its class), the version, the mode, the scope, and the clean room (what the run may not look at).',
    r0: 'The tools the run needs: a bench that can test, build and run experiments.',
    r1: 'Every rule on a card with its source; every part of the game a rule depends on (an element, E01 …) with its levels, from the simplest (L0) to full detail (the reference level).',
    r2: 'All rules in the kernel, the small program that plays the game by its rules with no picture, at full detail (the reference kernel), with a switch for every level of every part.',
    r3: 'One self-contained page that plays the kernel as a plain picture (the white-box) and exports what a renderer would be given.',
    r4: 'Independent sessions test, play and audit until two rounds in a row find nothing that could change {what}; then the kernel is frozen.',
    r5: 'Test matches from one seed (twins) decide, level by level, how simply each part may run without changing {what}: its level in use (the boundary). Then the levels in use are attacked all together.',
    r6: 'The game with every part at its level in use (the boundary), the table of those levels, and the record of how they were found.' };

  function gateBlock(v, id) {
    const at = v.gates[id]; if (!at || !at.length) return id === 's01' ? null : NG.h('p.ng-gate-none', 'The check at the end of this step (gate ' + id + ') ' + (id === v.ms.id && !v.done ? 'has not been asked yet: it runs when the lead tags ' + id + '.' : 'has not been asked.'));
    const lines = []; at.forEach(a => a.fails.forEach(f => { if (!lines.includes(f.what)) lines.push(f.what); }));
    const t = NG.h('table.ng-table.ng-gate'), head = NG.h('tr', [NG.h('th', 'The check at the end of this step · gate ' + id + ' · asked ' + at.length + (at.length > 1 ? ' times' : ' time'))].concat(at.map((a, i) =>
      NG.h('th.ng-gate-at', { html: '#' + (i + 1) + ' <span>' + NG.clock(a.t) + '</span>' }))));
    t.append(NG.h('thead', head)); const body = NG.h('tbody');
    lines.forEach(w => {
      const fix = at.map(a => a.fails.find(f => f.what === w)).find(Boolean).fix;
      const cells = at.map(a => NG.h('td.ng-gate-cell', a.fails.some(f => f.what === w) ? NG.h('i.ng-sq.s-failed', { title: 'missing at this attempt' }) : ''));
      const what = NG.h('td.ng-gate-what', { html: esc(w) + '<span class="ng-gate-fix">→ ' + esc(fix) + '</span>' });
      body.append(NG.h('tr', [what].concat(cells)));
    });
    const notes = at[at.length - 1].notes;
    const sums = at.map(a => NG.h('td.ng-gate-cell', a.ok ? NG.h('span.ng-pill.s-done', 'passed') : NG.h('span.ng-pill.s-failed', { title: 'the check said no: ' + a.fails.length + (a.fails.length > 1 ? ' things are missing' : ' thing is missing') }, 'no · ' + a.fails.length + (a.fails.length > 1 ? ' lines' : ' line'))));
    body.append(NG.h('tr.ng-gate-sum', [NG.h('td', notes.length ? 'what the check ran: ' + notes.join(' · ') : '')].concat(sums)));
    t.append(body); return NG.h('div.ng-table-wrap', { 'data-scrolls': '' }, t);
  }

  /* mount(container) -> show(view, id): draws the frame of step id and lets its panel draw the body */
  NG.mountStage = function (box) {
    const st = { id: null, seq: -1, ctx: {}, gctx: {} };
    return function show(v, id, force) {
      const m = NG.msOf(id), state = v.msState[id];
      if (st.id !== id) { st.id = id; st.seq = -1; st.ctx = { state: {}, redraw: () => show(st.last, st.id, true) }; st.gctx = { state: {}, redraw: () => show(st.last, st.id, true) }; box.innerHTML = '';
        box.className = 'ng-detail s-' + state; st.head = NG.h('div.ng-detail-h'); st.does = NG.h('p.ng-does', DOES[id].replace('{what}', what())); st.game = NG.h('div.ng-stage-game.gv-' + id); st.body = NG.h('div.ng-stage-body.p-' + id); st.gate = NG.h('div.ng-stage-gate');
        box.append(st.head, st.does, st.game, st.body, st.gate); }
      st.last = v; if (!force && st.seq === v.seq) return; st.seq = v.seq;
      box.className = 'ng-detail s-' + state;
      /* the plain name first (the simple page's), the harness's own name as the line over it */
      st.head.innerHTML = '<p class="st-eyebrow">Step ' + m.n + ' of ' + NG.rec.milestones.length + ' <span>· ' + esc(m.name) + ' · ' + esc(m.title) + '</span></p><h2>' + esc(NG.stepName(id)) + '</h2><span class="ng-pill s-' + state + ' ng-end">' + WORD[state] + '</span>';
      const p = NG.panels[id], gw = NG.gameViews[id];
      if (state === 'pending') { st.game.innerHTML = ''; st.gctx.drawn = false; }
      else if (gw) { st.gctx.first = !st.gctx.drawn; st.gctx.drawn = true; try { gw.render(st.game, v, st.gctx); } catch (err) { st.game.innerHTML = '<p class="ng-stage-empty">This view failed: ' + esc(err.message) + '</p>'; console.error(err); } }
      if (state === 'pending') { st.body.innerHTML = '<p class="ng-stage-empty">The run has not reached this step at this moment.</p>'; st.ctx.drawn = false; }
      else if (p) { if (!st.ctx.drawn) st.body.innerHTML = ''; st.ctx.first = !st.ctx.drawn; st.ctx.drawn = true; try { p.render(st.body, v, st.ctx); } catch (err) { st.body.innerHTML = '<p class="ng-stage-empty">This panel failed: ' + esc(err.message) + '</p>'; console.error(err); } }
      else st.body.innerHTML = '<p class="ng-stage-empty">The panel of this step is not built yet.</p>';
      st.gate.innerHTML = ''; const g = gateBlock(v, id); if (g) st.gate.append(g);
    };
  };

  /* The replay bar of the dry run (player.js builds it), in the simple page's form: one quiet row, "Demo replay",
     "Jump to" before the list of moments, each moment in plain words with the harness's code after it. */
  NG.demoBar = function () {
    const h = NG.h, bar = document.querySelector('.ng-replay'); if (!bar || bar._plain) return; bar._plain = true;
    const row = bar.querySelector('.ng-replay-row'), note = bar.querySelector('.ng-replay-note'), title = bar.querySelector('.ng-replay-title'), ch = bar.querySelector('#rp-ch');
    if (!row || !title) return;
    title.textContent = 'Demo replay';
    if (ch) { ch.setAttribute('aria-label', 'Jump to a moment of the run'); ch.before(h('label.ng-replay-l', { for: 'rp-ch' }, 'Jump to'));
      [...ch.options].forEach((o, i) => { const c = NG.CHAPTERS[i], m = c && NG.msOf(c.ms); if (c && c.plain) o.textContent = c.plain + (m ? ' · ' + m.name : ''); }); }
    if (note) { const said = note.firstChild && note.firstChild.nodeType === 3 ? note.firstChild.textContent.trim() : '';
      title.after(h('span.dt-demo', { title: said }, 'illustrative data')); [...note.querySelectorAll('label')].forEach(l => { l.classList.add('ng-replay-l'); row.append(l); }); note.remove(); }
    row.setAttribute('data-scrolls', '');
  };
})();
