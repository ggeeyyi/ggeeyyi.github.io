/* The simple page (third round). The canvas is one device whose five layers are made as the run advances
   (device.js); this file is the rest of the page and the words both share: the top bar, the panel at the right (one
   sentence, the parts as dials grouped by what the run found, four numbers, the checks in one line) and the eight
   steps at the foot. No game here: names, levels, numbers and verdict words are the run's (NG.rec, NG.run,
   NG.gv.words()).
   The DOM is built once. A view (several a second while the replay plays) only patches what changed. */
(function () {
  'use strict';
  const NG = window.NG, rec = NG.rec, RUN = NG.run, MS = rec.milestones, h = NG.h, esc = NG.esc, $ = id => document.getElementById(id);
  const W = NG.gv.words(), LOOKS = ((rec.stats && rec.stats.looks) || []).length;
  /* the eight steps in plain words */
  const STEP = { s01: 'Choose', r0: 'Set up', r1: 'Rules', r2: 'Kernel', r3: 'Playable', r4: 'Verify', r5: 'Simplify', r6: 'Deliver' };
  const stepOf = id => STEP[id] || NG.msOf(id).title;
  /* patching: nothing is written that did not change */
  const put = (el, s) => { if (el._s !== s) { el._s = s; el.innerHTML = s; } };
  const txt = (el, s) => { if (el._s !== s) { el._s = s; el.textContent = s; } };
  const cls = (el, c) => { if (el.getAttribute('class') !== c) el.setAttribute('class', c); };
  const vis = (el, on) => { if (el.hidden === !!on) el.hidden = !on; };
  const sty = (el, k, val) => { if (el.style.getPropertyValue(k) !== val) el.style.setProperty(k, val); };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const phone = () => matchMedia('(max-width: 760px)').matches;
  const em = s => '<i>' + esc(s) + '</i>';
  const ui = { pick: null, part: null, hover: null };          // the layer the reader brought to the front (null: follow the run), the part whose levels are open, the part pointed at
  let V = null, lastKey = '', SAY = { since: 0, meta: [] };
  $('title').textContent = rec.run.game;
  /* the purpose, in one sentence: what levels are, and why */
  const WHY = 'Each part can run at several levels of detail: only what decides ' + W.what + ' stays in the kernel, the small program that plays the game by its rules, with no picture; the look is drawn by another program.';
  txt($('why'), WHY);

  /* ------------------------------ how a part stands ------------------------------ */
  /* the groups of the list, in their order: [key, heading, colour] */
  const GROUPS = [['bad', 'A check said no', 'bad'], ['test', 'Being tested', 'info'], ['wait', 'Not tested yet', 'white'], ['simp', 'Runs simpler · ' + W.same, 'ok'], ['rend', 'Left to the renderer', 'render'],
    ['need', 'Full detail needed', 'ink'], ['keep', 'Kept detailed · not sure', 'warn'], ['full', 'At full detail · nothing tested yet', 'white'], ['found', 'Found so far', 'none']];
  /* a detent of the dial, from the record of a level: o not in the kernel yet · g tested, same · s a stop (it changes the result) · w not sure · t being tested · x a test to do again */
  const DET = { none: 'o', listed: 'o', equivalent: 'g', effect: 's', uncertain: 'w', uncovered: 'w', measuring: 't', void: 'x', failing: 'x' };
  /* {group, tone (the knob's colour), det: a class per level, the simplest first, k: the level in use, level: its name, why: the same in a sentence} */
  function partState(v, E) {
    const el = v.elements[E.id], n = E.levels.length, ref = n - 1, k = el.lineIndex, plan = !!v.r5.plan;
    const det = E.levels.map(l => DET[el.levels[l.id]] || '');
    if (k === null || k === undefined) return { group: 'found', tone: 'none', det, k: null, level: plural(n, 'level'), why: 'Its levels are listed. The kernel that will run them is not built yet.' };
    const level = E.levels[k].name, below = ref > 0 ? el.status[E.levels[ref - 1].id] : null;
    const test = !plan ? [] : E.levels.map((l, j) => j < ref && (el.levels[l.id] === 'measuring' || (el.measuring && (el.status[l.id] === 'norun' || el.status[l.id] === 'void'))) ? j : -1).filter(j => j >= 0);
    test.forEach(j => { det[j] = 't' + (el.measuring ? ' is-live' : ''); }); det[k] = 'k';
    const out = (group, tone, why) => ({ group, tone, det, k, level, why });
    if (el.flag === 'refused') return out('bad', 'bad', 'The check at the end of the step did not accept how this part was settled. It is being put right.');
    if (ref === 0) return out(plan ? 'need' : 'full', 'white', 'This part has one level only: there is nothing simpler to run.');
    if (!plan) return out('full', 'white', 'The kernel runs it at full detail. The simpler levels are tested in the step “' + STEP.r5 + '”.');
    if (test.length) return out('test', k < ref ? 'ok' : 'white', 'The run is playing test matches with this part at a simpler level, to see whether that ' + W.changes + '.');
    if (k < ref) return el.cls === 'D' && k === 0 ? out('rend', 'render', 'The kernel does not need this part to decide ' + W.what + '. It is left to the renderer, the program that draws the finished look.')
      : out('simp', 'ok', 'The run’s tests found that “' + level + '” leaves ' + W.what + ' unchanged, so the kernel runs this simpler level.' + (el.raisedBy ? ' A later check put it back by one level.' : ''));
    if (el.raisedBy) return out('need', 'ink', 'A simpler level passed its own test, but ' + (el.raisedBy === 'combined' ? 'with all the simpler levels together ' + W.what + ' changed' : 'an independent tester found a way to play that it gets wrong') + '. It was put back to full detail.');
    if (below === 'effect') return out('need', 'ink', 'The run’s tests found that a simpler level ' + W.changes + ', so full detail is needed.');
    if (below === 'void') return out('wait', 'white', 'Its test was set aside after a fault was fixed in the kernel. It will be run again.');
    if (below === 'uncovered' || el.basis === 'uncovered' || el.cls === 'U') return out('keep', 'warn', 'No test match made use of this part, so a simpler level could not be tested. It stays at full detail.');
    if (below === 'uncertain' || el.basis === 'conservative') return out('keep', 'warn', 'The tests could not tell whether a simpler level ' + W.changes + '. It stays at full detail, to be safe.');
    return out('wait', 'white', 'Not tested yet. The kernel runs it at full detail.');
  }
  /* every listed part of a view, found once a view: {by: {id: state}, tally: {n, simp, rend, …}} */
  const MEMO = new WeakMap();
  function states(v) {
    let s = MEMO.get(v); if (s) return s; const by = {}, tally = { n: 0 }; GROUPS.forEach(g => { tally[g[0]] = 0; });
    rec.elements.forEach(E => { if (!v.elements[E.id].listed) return; const st = partState(v, E); by[E.id] = st; tally.n++; tally[st.group]++; });
    s = { by, tally }; MEMO.set(v, s); return s;
  }
  const dial = s => '<span class="sp-dial">' + s.det.map(c => '<i class="' + c + '"></i>').join('') + '</span>';
  /* what the records say of one level of a part: {tone, word, n: matches the tests played, worst: the largest change they measured, tested} */
  function levelVerdict(v, E, j) {
    const ref = E.levels.length - 1, el = v.elements[E.id], lid = E.levels[j].id;
    if (j === ref) return { tone: '', word: 'what the others are compared with', n: 0, worst: null, tested: false };
    const cells = Object.values(el.cells).filter(c => c.level === lid && c.verdict !== 'void'), n = cells.reduce((a, c) => a + (c.n || 0), 0); let worst = null;
    cells.forEach(c => { if (typeof c.mean === 'number' && (worst === null || Math.abs(c.mean) > Math.abs(worst))) worst = c.mean; });
    const out = (tone, word, tested) => ({ tone, word, n, worst, tested: !!tested }), s = el.levels[lid];
    if (!v.r5.plan) return s === 'failing' ? out('bad', 'a test of this level fails') : out('', 'not tested yet');
    return ({ equivalent: out('ok', W.same, 1), effect: out('ink', W.changes, 1), uncertain: out('warn', 'not sure', 1), measuring: out('info', 'being tested'),
      void: out('bad', 'set aside, to test again'), uncovered: out('warn', 'never used in a test match') })[s] || out('', 'not tested yet');
  }

  /* ------------------------------ the sentence ------------------------------ */
  /* what the step at work is doing, from the records: [the fixed part, the part that changes] */
  function working(v) {
    const c = v.counts, r = c.rules, s = v.r5, lap = v.laps[v.laps.length - 1], waits = v.status && v.status.word === 'WAITING';
    if (lap.kind === 'refreeze' && v.freezes.length && v.freezes[v.freezes.length - 1].t < lap.t) return ['A fault was found in the kernel:', 'it is being repaired, then verified again.'];
    switch (v.ms.id) {
      case 's01': return ['Choosing the game to rebuild.', ''];
      case 'r0': return ['Setting up the tools to build and test.', ''];
      case 'r1': return r.written ? ['Writing the rules of the game on cards:', r.written + ' of ' + r.total + ' so far.'] : ['Reading the source of the game.', ''];
      case 'r2': return r.kernel ? ['Building the kernel:', 'it plays by ' + r.kernel + ' of ' + r.total + ' rules.'] : ['Starting to build the kernel.', ''];
      case 'r3': return v.build ? ['The kernel has its plain picture:', 'the game can be played.'] : ['Giving the kernel a plain picture you can play.', ''];
      case 'r4': return c.rounds ? ['Checking the game:', plural(c.rounds, 'round') + ' done, ' + (c.clean > 1 ? 'the last ' + c.clean + ' found nothing serious.' : c.clean ? 'the last one found nothing serious.' : 'the last one still found something serious.')]
        : c.expectations ? ['Preparing the checks:', NG.num(c.expectations) + ' expected results are written down.'] : ['Preparing the checks.', ''];
      case 'r5': { const comb = s.combined[s.combined.length - 1], adv = s.adv[s.adv.length - 1];
        if (!s.plan) return ['Planning which simpler levels to test.', ''];
        if (s.stage === 'plan') return ['The test plan is written:', c.cells.total + ' comparisons of a simpler level with full detail.'];
        if (s.stage === 'pilot') return ['A small trial of the tests,', 'before the real ones.'];
        if (s.stage === 'judge') return ['All the tests are in:', 'deciding the level of each part.'];
        if (s.stage === 'combined' && comb) return comb.verdict === 'equivalent' ? ['All the simpler levels together, in one game:', W.same + '.'] : ['All the simpler levels together:', 'that ' + W.changes + '. Finding the part to put back.'];
        if (s.stage === 'adversary' && adv) return adv.found && adv.found.length ? ['A tester found a way to play that the simplified game gets wrong:', 'the part is put back.'] : ['A tester looked for a way to play that the simplified game gets wrong:', 'nothing found.'];
        if (s.stage === 'visibility' || s.stage === 'appearance') return ['Recording how each part shows on screen.', ''];
        return [waits ? 'Test matches are running.' : 'Testing the simpler levels.', '']; }
      case 'r6': return ['Packing the game and the list of what stays in the kernel.', ''];
    }
    return ['Working on ' + v.ms.title + '.', ''];
  }
  /* figures for the line under the sentence */
  function facts(v) {
    const c = v.counts, s = v.r5;
    switch (v.ms.id) {
      case 'r1': return c.elements.listed ? [plural(c.elements.listed, 'part') + ' found'] : [];
      case 'r2': return [c.levels.switched + ' of ' + c.levels.total + ' levels run'];
      case 'r3': return v.build ? ['every part at full detail'] : [];
      case 'r4': return c.rounds ? ['2 clean rounds in a row pass'] : [];
      case 'r5': return s.plan && c.cells.total ? [(s.stage === 'formal' && LOOKS ? 'pass ' + Math.min(LOOKS, s.look + 1) + ' of ' + LOOKS + ' · ' : '') + c.cells.decided + ' of ' + c.cells.total + ' comparisons decided'] : [];
    }
    return [];
  }
  /* one sentence, the first rule that holds: {html (the part that changes in <i>), tone, since, meta} */
  function sentence(v) {
    const c = v.counts, n = v.now, lead = n.actor === 'lead' && n.by === 'lead' && !!v.status, g = v.gates[v.ms.id] || [], last = g[g.length - 1];
    const mk = (fixed, vary, tone, since, meta) => ({ html: esc(fixed) + (vary ? ' ' + em(vary) : ''), tone, since, meta: meta || [] });
    if (v.done) { const t = states(v).tally, full = t.n - t.simp - t.rend, keeps = [full ? 'keeps ' + full + ' at full detail' : '', t.simp ? 'runs ' + t.simp + ' simpler' : ''].filter(Boolean).join(', ');
      const gain = t.n ? 'Of ' + plural(t.n, 'part') + ' the kernel ' + (keeps || 'keeps none') + (t.rend ? ', and ' + t.rend + (t.rend === 1 ? ' is' : ' are') + ' only drawn' : '') + '.' : '';
      return mk('Delivered: a playable game.', gain, 'ok', n.since, ['after ' + NG.dur(v.end)]); }
    if (v.blocked) return mk('Waiting for you:', 'the run cannot go on by itself.', 'warn', n.since);
    const live = rec.elements.filter(e => v.elements[e.id].measuring);
    if (live.length && n.actor === 'lead') { const E = live[0], m = NG.events('measure', -1, v.t).filter(x => x.element === E.id).pop();
      if (m) { const names = (m.levels || []).map(id => '“' + (E.levels.find(l => l.id === id) || { name: id }).name + '”');
        return { html: 'Testing ' + em(E.name) + (names.length ? ' at ' + esc(names.join(' and ')) : '') + (live.length > 1 ? ', and ' + plural(live.length - 1, 'more part') : '') + '.', tone: 'info', since: m.t,
          meta: ['pass ' + m.look + (LOOKS ? ' of ' + LOOKS : '') + ' · ' + c.cells.decided + ' of ' + c.cells.total + ' comparisons decided'] }; } }
    if (n.actor === 'roles' && v.running.length) { const rs = v.running, k = rs.length, rd = rs[0].round;
      if (rs[0].role === 'adversary') return mk('A tester looks for a way to play that the simplified game gets wrong.', '', 'info', n.since);
      const body = (k > 1 ? k + ' independent testers ' : 'an independent tester ') + (rs.every(s => s.role === 'verifier') ? (k > 1 ? 'write' : 'writes') + ' down what must happen in the game.' : (k > 1 ? 'play and check' : 'plays and checks') + ' the game.');
      return v.ms.id === 'r4' && rd ? mk('Round ' + rd + ' of checks:', body, 'info', n.since, facts(v)) : mk(cap(body), '', 'info', n.since, facts(v)); }
    if (n.by === 'gate' && last) { const k = last.fails.length; return mk('The check at the end of this step said no:', plural(k, 'thing') + (k === 1 ? ' is' : ' are') + ' missing, and being fixed.', 'bad', n.since); }
    const w = working(v); return mk(w[0], w[1], 'info', lead ? v.status.t : n.since, facts(v));
  }
  const eyebrow = v => 'Step ' + v.ms.n + ' of ' + MS.length + ' · ' + (v.done ? 'Delivered' : stepOf(v.ms.id));

  /* ------------------------------ the device ------------------------------ */
  function redraw() { if (!V) return; lastKey = ''; show(V); }
  function pickPart(id, quiet) { ui.part = id || null; redraw(); if (id && !quiet && phone()) $('dv').scrollIntoView({ block: 'start', behavior: NG.host.calm() ? 'auto' : 'smooth' }); }
  const dev = NG.device($('dv'), { W, states, levelVerdict, dial, sentence, eyebrow,
    purpose: 'A run rebuilds a game in ' + MS.length + ' steps. ' + WHY,
    onSlot(k) { if (!ui.part && !ui.pick && dev.front === k) return; ui.part = null; ui.pick = k; redraw(); },
    onPart(id) { pickPart(ui.part === id ? null : id); },
    onFollow() { ui.pick = null; ui.part = null; redraw(); } });
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (ui.part) ui.part = null; else if (ui.pick) ui.pick = null; else return; redraw(); });

  /* ------------------------------ the top bar ------------------------------ */
  const ICON = scr => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#8BE234" d="M6.1 1.5h9.2l3.2 3.2v17.2l-.6.6H8.7l-3.2-3.2V2.1z"/><path fill="' + scr + '" d="M7.6 3.7H15l1.4 1.4v5.8H7.6z"/><g fill="#071006"><circle cx="9.7" cy="15.6" r="2.1"/><circle cx="15.5" cy="14.3" r="1.1"/><circle cx="13.7" cy="16.9" r="1.1"/></g></svg>');
  const LOOK = { running: ['info', 'Running', 'dark', '#071006'], needs_you: ['warn', 'Needs you', 'amber', '#FFB547'], delivered: ['ok', 'Delivered', 'lit', '#F4FFE0'] };
  let wasState = '';
  function top(v) {
    const k = LOOK[v.state] || LOOK.running;
    cls($('pill'), 'sp-pill t-' + k[0]); txt($('pill'), k[1]);
    if (v.state !== wasState) { wasState = v.state; cls($('mark'), 'gm-mark is-' + k[2]); $('icon').href = ICON(k[3]); }
    const can = !!v.build && !!RUN.page; vis($('play'), can);
    if (can && !$('play').getAttribute('href')) { $('play').href = RUN.base + RUN.page; $('play').title = 'Opens the run’s own page, the game itself, in a new tab'; }
  }

  /* ------------------------------ the panel: the sentence ------------------------------ */
  function now(v) {
    SAY = sentence(v);
    txt($('eyebrow'), eyebrow(v)); cls($('eyebrow'), 'sp-eyebrow t-' + SAY.tone); put($('say'), SAY.html);
    vis($('notice'), !!v.blocked); if (v.blocked) txt($('notice-text'), cap(v.blocked.text) + '.');
    vis($('why'), !v.blocked);                                  // while the run waits for the reader, the notice takes the place of the purpose
  }
  function meta(v) { const age = !v.done && v.t - SAY.since >= 60 ? ['for ' + NG.dur(v.t - SAY.since)] : []; txt($('meta'), age.concat(SAY.meta).join(' · ')); }

  /* ------------------------------ the panel: the parts as dials ------------------------------ */
  const rowsEl = $('rows'), bank = $('bank'), none = h('p.sp-none', 'No part is known yet: they are found while the rules are written.'); rowsEl.append(none);
  const heads = {}; GROUPS.forEach(g => { const n = h('b'), el = h('p.sp-grp.t-' + g[2], [g[1] + ' ', n]); el.hidden = true; heads[g[0]] = { el, n }; rowsEl.append(el); });
  const rows = rec.elements.map(E => { const d = h('span.sp-r-dial'), lv = h('span.sp-r-lv');
    const el = h('button.sp-row', { type: 'button', 'data-id': E.id, 'aria-pressed': 'false', onclick: () => pickPart(ui.part === E.id ? null : E.id) }, [h('span.sp-r-name', E.name), d, lv, h('span.sp-r-go', { 'aria-hidden': 'true' }, 'compare levels ›')]);
    el.hidden = true; rowsEl.append(el); return { E, el, d, lv }; });
  let orderKey = '';
  /* the rows take the height the list has: the panel never scrolls while the parts fit at a readable size */
  function fitBank() {
    if (!V || phone()) { sty(bank, '--rh', '32px'); return; }
    const t = states(V).tally, groups = GROUPS.filter(g => t[g[0]] > 0).length, room = bank.clientHeight - bank.firstElementChild.offsetHeight - 20; if (room <= 0) return;
    sty(bank, '--rh', (t.n ? Math.max(19, Math.min(26, Math.floor((room - groups * 20) / t.n))) : 26) + 'px');
  }
  function parts(v) {
    const S = states(v), any = S.tally.n > 0, of = g => rows.filter(r => S.by[r.E.id] && S.by[r.E.id].group === g);
    vis(none, !any);
    const key = GROUPS.map(g => g[0] + ':' + of(g[0]).map(r => r.E.id).join()).join('|');
    if (key !== orderKey) { orderKey = key; GROUPS.forEach(g => { const rs = of(g[0]), hd = heads[g[0]]; vis(hd.el, rs.length > 0); txt(hd.n, String(rs.length)); rowsEl.append(hd.el); rs.forEach(r => rowsEl.append(r.el)); }); }
    rows.forEach(r => { const s = S.by[r.E.id]; vis(r.el, !!s); if (!s) return; const isOpen = ui.part === r.E.id;
      cls(r.el, 'sp-row t-' + s.tone + (isOpen ? ' is-open' : '')); if (r.el.getAttribute('aria-pressed') !== String(isOpen)) r.el.setAttribute('aria-pressed', String(isOpen));
      put(r.d, dial(s)); txt(r.lv, s.level);
      const tip = s.why + ' Click to compare its levels.'; if (r.el.title !== tip) r.el.title = tip; });
    put($('bank-hint'), any ? '<span>← simplest · full detail →</span><span>click a part to compare its levels</span>' : '');
    fitBank();
  }
  /* pointing at a part lights it in the game's picture */
  const point = id => { if (id === ui.hover) return; ui.hover = id; if (V) dev.show(V, ui); };
  rowsEl.addEventListener('pointerover', e => { const r = e.target.closest('.sp-row'); point(r ? r.dataset.id : null); });
  rowsEl.addEventListener('pointerleave', () => point(null));

  /* ------------------------------ the panel: four numbers, the checks in one line ------------------------------ */
  const fig = (big, small, label, tone) => '<div class="sp-fig' + (tone ? ' t-' + tone : '') + '"><b>' + big + (small ? '<small> / ' + small + '</small>' : '') + '</b><span>' + label + '</span></div>';
  function figs(v) {
    const c = v.counts, r = c.rules, seen = {}; v.rounds.forEach(x => x.issues.forEach(i => { seen[i.id] = i; }));
    const openI = Object.values(seen).filter(i => !/^(fixed|verified|closed)$/.test(i.status)), bad = openI.filter(i => /P[01]/.test(i.priority)).length;
    const rule = r.verified ? [r.verified, 'rules verified'] : r.kernel ? [r.kernel, 'rules in the kernel'] : [r.written, 'rules written'];
    put($('figs'), fig(rule[0], r.total, rule[1]) + fig(c.twins ? NG.num(c.twins) : '–', '', 'test matches')
      + fig(v.rounds.length ? openI.length : '–', '', 'issues open' + (bad ? ', serious' : openI.length ? ', minor' : ''), bad ? 'bad' : '') + fig(c.gateRefused, '', (c.gateRefused === 1 ? 'time' : 'times') + ' a check said no'));
  }
  function checks(v) {
    const G = NG.GATES, passed = G.filter(g => v.gates[g].some(a => a.ok)).length;
    put($('checks'), '<span class="sp-ck-l" title="a step ends when the check at its end passes">Checks</span>' + G.map(g => { const at = v.gates[g], ok = at.some(a => a.ok), no = at.filter(a => !a.ok).length, here = !v.done && v.ms.id === g, last = at[at.length - 1];
      const t = ok ? 'ok' : here && last && !last.ok ? 'bad' : here ? 'info' : 'none';
      return '<i class="sp-ck t-' + t + '" title="the check at the end of “' + esc(stepOf(g)) + '”: ' + (ok ? 'passed' : here ? 'not passed yet' : 'not reached') + (no ? ' · it said no ' + (no === 1 ? 'once' : no + ' times') : '') + '"></i>'; }).join('')
      + '<span>' + passed + ' of ' + G.length + ' passed</span>');
  }

  /* ------------------------------ the foot: the eight steps ------------------------------ */
  const TOTAL = MS.reduce((a, m) => a + m.weight, 0), SHARE = {};
  const chapters = MS.map(m => { const bar = h('i.sp-ch-bar'), el = h('div.sp-ch', [bar, h('span', stepOf(m.id))]); el.style.setProperty('--w', String(Math.max(1, m.weight))); $('steps').append(el); return { m, el, bar, key: '' }; });
  /* how far inside its step the run was at a moment, from the run's own percentage: where a notch stands */
  const inside = (p, before, weight) => Math.max(0, Math.min(1, (p - before / TOTAL * 100) / (weight / TOTAL * 95)));
  function foot(v) {
    let before = 0, said = 0;
    chapters.forEach(ch => { const id = ch.m.id, st = v.msState[id], here = st !== 'done' && st !== 'pending', b = before; before += ch.m.weight;
      cls(ch.el, 'sp-ch' + (st === 'done' ? ' is-done' : here ? ' is-now' + (v.blocked ? ' is-warn' : '') : ''));
      if (here) sty(ch.bar, '--v', (inside(v.percent, b, ch.m.weight) * 100).toFixed(1) + '%');
      const no = (v.gates[id] || []).filter(x => !x.ok), key = no.map(x => x.t).join(); said += no.length;
      if (key !== ch.key) { ch.key = key; put(ch.bar, no.map(x => { const k = id + '|' + x.t; if (SHARE[k] === undefined) SHARE[k] = Math.max(.03, Math.min(.97, inside(NG.fold(x.t).percent, b, ch.m.weight)));
        return '<u class="sp-notch" style="--x:' + (SHARE[k] * 100).toFixed(1) + '%" title="the check at the end of “' + esc(stepOf(id)) + '” said no · ' + NG.clock(x.t) + '"></u>'; }).join('')); } });
    vis($('leg'), said > 0); put($('leg'), '<i class="sp-notch"></i>a check said no');
  }

  /* ------------------------------ the replay bar of the dry run: one quiet row ------------------------------ */
  (function () {
    const bar = document.querySelector('.ng-replay'); if (!bar) return;
    const row = bar.querySelector('.ng-replay-row'), note = bar.querySelector('.ng-replay-note'), title = bar.querySelector('.ng-replay-title'), ch = bar.querySelector('#rp-ch');
    if (!row || !title) return;
    title.textContent = 'Demo replay';
    const plain = s => s.replace(/^[^·]*·\s*/, '').replace(/\bthe gate\b/g, 'the check').replace(/look (\d+) of the formal run/, 'pass $1 of the tests').replace(/of self-verification/, 'of checks');
    if (ch) { ch.setAttribute('aria-label', 'Jump to a moment of the run'); ch.before(h('label.ng-replay-l', { for: 'rp-ch' }, 'Jump to'));
      [...ch.options].forEach((o, i) => { const c = NG.CHAPTERS[i]; if (c) o.textContent = stepOf(c.ms) + ' · ' + plain(c.label); }); }
    if (note) { const said = note.firstChild && note.firstChild.nodeType === 3 ? note.firstChild.textContent.trim() : '';
      title.after(h('span.sp-demo', { title: said }, 'illustrative data')); [...note.querySelectorAll('label')].forEach(l => { l.classList.add('ng-replay-l'); row.append(l); }); note.remove(); }
    row.setAttribute('data-scrolls', '');
  })();

  /* ------------------------------ a view ------------------------------ */
  function show(v) {
    V = v; const key = v.seq + '|' + ui.pick + '|' + ui.part;
    if (key !== lastKey) { lastKey = key;
      top(v); now(v); dev.show(v, ui);
      const open = dev.open; if ($('main').classList.contains('is-open') !== open) { $('main').classList.toggle('is-open', open); dev.fit(); }
      parts(v); figs(v); checks(v); foot(v); }
    else dev.tick(v);
    txt($('time'), NG.dur(v.elapsed) + ' in'); meta(v);
    const d = NG.player.href('detail.html'); if ($('detail').getAttribute('href') !== d) { $('detail').href = d; $('notice-go').href = d; }
  }
  addEventListener('resize', () => { fitBank(); dev.fit(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fitBank(); dev.fit(); });
  NG.player.on(show);
})();
