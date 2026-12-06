/* R4 · Verification before the freeze.
   Primary view, the lap table: a row for each round (row 0: the sessions no round file cites), the role sessions as
   cells (stacked = at the same time), behind each session the issues it found, the issues it re-tested, and at the
   right the count of new P0/P1 with the stop rule as a bracket. Secondary view, behind the segments: who sees what
   (roles/roles.json as a matrix). Under both: the freeze threshold and the freezes.
   Everything is read from the view; the future is never shown, with one exception the fold makes too: what a session
   found stands in its inbox from the moment it ends, so its issues show from then on, not yet triaged. */
(function () {
  'use strict';
  const NG = window.NG, h = NG.h, D = NG.data.r4 || {};
  const K = (...a) => a.filter(x => x !== null && x !== undefined && x !== false);
  const LET = { verifier: 'V', player: 'P', auditor: 'A' };
  const SEE = { r: 'read', w: 'write', p: 'a part', n: 'not there' };
  /* an issue's state: the classes of its mark, and its word */
  const ST = { reported: { c: '.s-warn.is-hollow', w: 'reported, not triaged' }, expectation: { c: '.s-warn', w: 'expectation fault' }, open: { c: '.s-failed', w: 'open' },
    reopened: { c: '.s-failed', w: 'reopened' }, fixed: { c: '.s-done.is-hollow', w: 'fixed' }, verified: { c: '.s-done', w: 're-tested' }, closed: { c: '', w: 'closed' } };
  const PR = { P0: 0, P1: 1, P2: 2 };
  const stateOf = x => x.reported ? 'reported' : x.triage === 'expectation' ? 'expectation' : ST[x.status] ? x.status : 'closed';
  const sessState = s => s.t1 === null ? 's-active' : s.exit === 0 ? 's-done' : 's-failed';
  const li = kids => h('li', kids);
  let live = null, wired = false;                    // the lap table on the page and the issue whose thread stays drawn

  /* ---------- the view of the moment, as this panel needs it ---------- */
  function model(v) {
    const t = v.t, S = [], byId = {}, file = {}, ahead = {}, iss = {};
    v.sessions.forEach(s => {                         // R4's sessions: the lists (row 0) and the rounds, read from the task's path
      const task = s.task || '', m = /^verify\/play\/round(\d+)\//.exec(task), row = m ? +m[1] : /^verify\/tasks\//.test(task) ? 0 : null;
      if (row !== null) { const c = Object.assign({}, s, { row }); S.push(c); byId[c.id] = c; } });
    v.rounds.forEach(r => { file[r.round] = r; });
    NG.rec.events.forEach(e => { if (e.type === 'round' && e.t > t) ahead[e.round] = e; });
    v.rounds.forEach(r => r.issues.forEach(i => {
      if (i.new) iss[i.id] = Object.assign({}, i, { found: r.round, life: [{ round: r.round, state: i.triage === 'expectation' ? 'expectation' : ST[i.status] ? i.status : 'closed' }] });
      else if (iss[i.id]) { iss[i.id].status = i.status; iss[i.id].life.push({ round: r.round, state: ST[i.status] ? i.status : 'closed', by: i.from }); } }));
    Object.keys(ahead).forEach(n => ahead[n].issues.forEach(i => { const s = byId[i.from];         // in a session's inbox, not yet in a round file
      if (i.new && s && s.t1 !== null) iss[i.id] = { id: i.id, priority: i.priority, title: i.title, rule: i.rule, from: i.from, found: +n, reported: true, life: [] }; }));
    const broken = {}, g4 = v.gates.r4 || [], lastG = g4[g4.length - 1];                            // a seal the gate's last attempt found broken
    if (lastG && !lastG.ok) lastG.fails.forEach(f => { const m = /of (role-\d+) changed or missing/.exec(f.what); if (m) broken[m[1]] = true; });
    const order = (a, b) => PR[a.priority] - PR[b.priority] || (a.id < b.id ? -1 : 1);
    const rows = [];
    [...new Set(S.map(s => s.row))].sort((a, b) => a - b).forEach(n => {
      const ss = S.filter(s => s.row === n).sort((a, b) => a.t0 - b.t0), lanes = [];
      ss.forEach(s => {                               // lanes: a session stands behind one that had ended, else under the others
        let lane = lanes.find(l => { const last = l[l.length - 1]; return last.t1 !== null && last.t1 <= s.t0; });
        if (!lane) { lane = []; lanes.push(lane); }
        const prev = lane[lane.length - 1]; if (prev && prev.exit !== 0 && prev.role === s.role) { s.retryOf = prev.id; prev.retriedBy = s.id; }
        lane.push(s); });
      const f = file[n] || null, t0 = ss[0].t0; let lap = v.laps[0]; v.laps.forEach(l => { if (l.t <= t0) lap = l; });
      rows.push({ n, sessions: ss, lanes, file: f, list: n === 0, flight: n > 0 && !f, working: ss.some(s => s.t1 === null), lap, t0,
        found: Object.values(iss).filter(x => x.found === n).sort(order), retests: f ? f.issues.filter(i => !i.new) : [], count: f ? f.newP0P1 : null,
        faults: f ? f.issues.filter(i => i.new && /P[01]/.test(i.priority) && i.triage === 'expectation').map(i => i.id) : [] });
    });
    const filed = rows.filter(r => r.file), k = Math.min(v.counts.clean, filed.length), inB = filed.slice(filed.length - k);   // the stop rule's bracket
    inB.forEach((r, i) => { r.bk = k === 1 ? 'only' : i === 0 ? 'first' : 'last'; });
    if (k === 1) { const nx = rows[rows.indexOf(inB[0]) + 1]; if (nx && nx.flight) nx.bk = 'hope'; }
    return { S, byId, iss, rows, broken,
      foundBy: id => Object.values(iss).filter(x => x.from === id).sort(order),
      retestedBy: id => v.rounds.reduce((a, r) => a.concat(r.issues.filter(i => !i.new && i.from === id)), []) };
  }

  /* ---------- threads: one issue id joined through the rounds ---------- */
  function threads(box, id) {
    const svg = box.querySelector('.p-r4-threads'); if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    box.querySelectorAll('.is-thread').forEach(e => e.classList.remove('is-thread'));
    if (!id) return;
    const els = [...box.querySelectorAll('[data-thread="' + id + '"]')], base = box.getBoundingClientRect();
    const put = (tag, a) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in a) e.setAttribute(k, a[k]); svg.append(e); };
    els.forEach(e => e.classList.add('is-thread'));
    for (let i = 0; i + 1 < els.length; i++) {
      const a = els[i].getBoundingClientRect(), b = els[i + 1].getBoundingClientRect(); let x1, y1, x2, y2, d;
      if (b.left - a.right > 20) {                    // to the right: leave at the side
        x1 = a.right - base.left + 2; y1 = a.top + a.height / 2 - base.top; x2 = b.left - base.left - 2; y2 = b.top + b.height / 2 - base.top;
        const c = Math.max(28, (x2 - x1) * 0.45); d = 'M' + x1 + ' ' + y1 + ' C' + (x1 + c) + ' ' + y1 + ' ' + (x2 - c) + ' ' + y2 + ' ' + x2 + ' ' + y2;
      } else {                                        // below: leave at the foot
        x1 = a.left + a.width / 2 - base.left; y1 = a.bottom - base.top + 2; x2 = b.left + b.width / 2 - base.left; y2 = b.top - base.top - 2;
        const c = Math.max(8, (y2 - y1) * 0.5); d = 'M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + (y1 + c) + ' ' + x2 + ' ' + (y2 - c) + ' ' + x2 + ' ' + y2;
      }
      put('path', { d }); put('circle', { cx: x1, cy: y1, r: 2 }); put('circle', { cx: x2, cy: y2, r: 2 });
    }
  }

  NG.panel('r4', { render(root, v, ctx) {
    const st = ctx.state; if (!st.tab) { st.tab = 'rounds'; st.group = 'session'; st.open = null; }
    const M = model(v), present = new Set();
    if (st.open && !(st.open.kind === 'session' ? M.byId[st.open.id] : M.iss[st.open.id])) st.open = null;       // the replay went back before it
    const open = st.open, isOpen = (kind, id) => !!open && open.kind === kind && open.id === id;
    const toggle = (kind, id, row) => { st.open = isOpen(kind, id) && open.row === row ? null : { kind, id, row }; if (kind === 'issue') st.tab = 'rounds'; ctx.redraw(); };
    const pinned = () => st.open && st.open.kind === 'issue' ? st.open.id : null;
    const seg = (items, cur, set, cls) => h('div.ng-seg' + cls, { role: 'group' }, items.map(([id, label]) =>
      h('button', { type: 'button', 'aria-pressed': String(cur === id), 'data-k': 'seg:' + id, onclick: () => set(id) }, label)));

    /* ----- the cells ----- */
    function sessCell(s) {
      const state = sessState(s), word = s.t1 === null ? 'at work' : s.exit === 0 ? null : String(s.exit); present.add(state);
      const tip = s.role + ' ' + s.id + ' · ' + (s.t1 === null ? 'at work since ' + NG.clock(s.t0, false) : NG.clock(s.t0, false) + ' to ' + NG.clock(s.t1, false) + ' · exit ' + s.exit);
      return h('button.ng-chip.p-r4-sess.' + state + (isOpen('session', s.id) ? '.is-picked' : ''), { type: 'button', title: tip, 'data-k': 's:' + s.id, onclick: () => toggle('session', s.id, s.row) },
        K(h('i.p-r4-let', LET[s.role] || '?'), h('span.p-r4-sid', s.id), h('i.ng-dot.' + state), word && h('span.p-r4-sw', word), M.broken[s.id] && h('span.p-r4-sw.is-bad', 'seal broken')));
    }
    function chip(x, row, inTable) {
      const key = stateOf(x), grey = x.priority === 'P2', cls = grey ? '' : ST[key].c, p = '.is-' + x.priority.toLowerCase();
      if (inTable) { present.add(x.priority); if (!grey) present.add(key); }
      return h('button.ng-chip.p-r4-iss' + p + cls + (isOpen('issue', x.id) ? '.is-picked' : ''), { type: 'button', title: x.id + (x.title ? ' · ' + x.title : '') + ' · ' + ST[key].w,
        'data-thread': inTable ? x.id : null, 'data-k': 'i:' + x.id + ':' + row + (inTable ? '' : ':card'), onclick: () => toggle('issue', x.id, row) }, [h('i.p-r4-mk' + p + cls), h('span.p-r4-iid', x.id)]);
    }
    function reChip(i, row) {
      const x = M.iss[i.id] || i, ok = i.status === 'verified', p = '.is-' + x.priority.toLowerCase(); present.add(ok ? 'retest' : 'reopened');
      return h('button.ng-chip.p-r4-iss.is-re' + (ok ? '' : '.s-failed') + (!ok && stateOf(x) !== 'reopened' ? '.is-past' : '') + (isOpen('issue', i.id) ? '.is-picked' : ''), { type: 'button',
        title: i.id + (x.title ? ' · ' + x.title : '') + ' · ' + (ok ? 're-tested by ' : 'reopened by ') + i.from, 'data-thread': i.id, 'data-k': 'i:' + i.id + ':' + row, onclick: () => toggle('issue', i.id, row) },
        K(ok ? h('i.p-r4-tick' + (x.priority === 'P2' ? '.is-p2' : '')) : h('i.p-r4-mk.s-failed' + p), h('span.p-r4-iid', i.id), !ok && h('span.p-r4-sw', i.status)));
    }

    /* ----- the cards ----- */
    const fact = (name, val, cls) => h('div' + (cls || ''), [h('dt', name), h('dd', val)]);
    const closeBtn = () => h('button.ng-text-button', { type: 'button', 'data-k': 'close', onclick: () => { st.open = null; ctx.redraw(); } }, 'close');
    function sessCard(s) {
      const state = sessState(s), found = M.foundBy(s.id), re = M.retestedBy(s.id), bad = !!M.broken[s.id];
      const head = h('div.p-r4-card-h', [h('i.p-r4-let', LET[s.role] || '?'), h('b.p-r4-sid', s.id), h('span.p-r4-card-who', s.role + ' · ' + (s.row ? 'round ' + s.row : 'before round 1')),
        h('span.ng-pill.is-small.' + state, s.t1 === null ? 'at work' : 'exit ' + s.exit),
        h('button.ng-text-button.ng-end', { type: 'button', 'data-k': 'see', onclick: () => { st.tab = st.tab === 'rounds' ? 'sight' : 'rounds'; ctx.redraw(); } }, st.tab === 'rounds' ? 'what it could read' : 'its round'), closeBtn()]);
      const facts = h('dl.ng-facts', K(fact('Task', s.task, '.is-mono'), fact('Started', NG.clock(s.t0)), s.t1 !== null && fact('Ended', NG.clock(s.t1)),
        s.t1 !== null && fact('Exit', String(s.exit), s.exit === 0 ? '' : '.is-bad'), s.turns !== undefined && fact('Turns', NG.num(s.turns)),
        s.tokens_out !== undefined && fact('Output tokens', NG.num(s.tokens_out)), s.outputs !== undefined && fact('Outputs', String(s.outputs)),
        s.t1 !== null && fact('Seal', bad ? 'an output changed or is missing' : 'sha256 of each output logged', bad ? '.is-bad' : '')));
      const more = K(s.retryOf && h('span', 'started again after ' + s.retryOf + ' ended with an error'), s.retriedBy && h('span', s.retriedBy + ' took over its task'),
        found.length > 0 && h('span.p-r4-inline', [h('span.ng-label', 'found')].concat(found.map(x => chip(x, s.row, false)))),
        re.length > 0 && h('span.p-r4-inline', [h('span.ng-label', 're-tested')].concat(re.map(i => chip(M.iss[i.id] || i, s.row, false)))));
      return h('div.p-r4-card', K(head, D.tasks && D.tasks[s.id] && h('p.p-r4-card-t', D.tasks[s.id]), facts, more.length > 0 && h('div.p-r4-card-more', more)));
    }
    function issueCard(x) {
      const key = stateOf(x), grey = x.priority === 'P2', by = M.byId[x.from], rule = x.rule && NG.RULE[x.rule], el = x.element && NG.EL[x.element], last = x.life[x.life.length - 1];
      const reg = !x.reported && x.status !== 'open' && D.regression && D.regression[x.id];
      const head = h('div.p-r4-card-h', [h('i.p-r4-mk.is-' + x.priority.toLowerCase() + (grey ? '' : ST[key].c)), h('b.p-r4-sid', x.id), h('span.p-r4-card-title', x.title || ''), h('span.ng-end'), closeBtn()]);
      const facts = h('dl.ng-facts', K(x.rule && fact('Rule', x.rule + (rule ? ' · ' + rule.category : '')), el && fact('Element', x.element + ' ' + el.name),
        fact('Found by', (by ? LET[by.role] + ' ' : '') + x.from + ' · round ' + x.found), fact('Priority', x.priority),
        fact('Triage', x.reported ? 'not yet' : (D.triage && D.triage[x.triage]) || x.triage), fact('Status', ST[key].w + (key === 'verified' && last ? ' in round ' + last.round : '')),
        reg && fact('Regression', reg, '.is-mono')));
      const life = x.life.length > 1 && h('ol.p-r4-life', x.life.map((l, i) => li([h('i.p-r4-mk.is-p1' + (grey && l.state !== 'reopened' ? '' : ST[l.state].c)),
        'round ' + l.round + ' · ' + (i === 0 ? 'found, ' : '') + ST[l.state].w])));
      return h('div.p-r4-card', K(head, facts, life));
    }

    /* ----- the line of counts ----- */
    function counts() {
      const c = v.counts, fly = M.rows.find(r => r.flight);
      const it = (label, kids, tip) => h('span.p-r4-ct', { title: tip || null }, [h('span.ng-label', label)].concat(kids));
      return h('div.p-r4-counts', K(
        it('Expected results · expectations', [h('b', NG.num(v.expectations))], 'What must happen in the game, written down by a verifier before anyone plays it'),
        it('Rules a test cites', [h('b', String(c.rules.cited)), h('span', '/ ' + c.rules.total), h('span.p-r4-quiet', '· ' + c.rules.waived + ' not tested, reason given')], 'Rules that an expected result (an expectation) names. Left without a test on purpose (waived): ' + NG.rec.waived.join(', ')),
        it('Rounds', K(h('b', String(c.rounds)), fly && h('span.p-r4-fly', [h('i.ng-dot.s-active'), 'round ' + fly.n + (fly.working ? ' at work' : ' being sorted')]))),
        c.newByRound.length > 0 && it('New serious issues · P0, P1', [h('span.p-r4-seq', c.newByRound.map(n => h('b' + (n === 0 ? '.is-zero' : ''), String(n))))], 'New issues that could change ' + NG.what() + ', round by round (priorities P0 and P1; P2 is minor)'),
        it('Clean rounds', [h('span.p-r4-two', [0, 1].map(k => h('i.ng-sq.' + (k < c.clean ? 's-done' : 's-pending')))), h('b' + (c.clean === 2 ? '.is-zero' : ''), c.clean + ' / 2')], 'The stop rule: two rounds in a row with no new P0 or P1')));
    }

    /* ----- the lap table ----- */
    function roundRow(r) {
      const bySession = st.group === 'session', L = bySession ? r.lanes.length : 1, grid = h('div.p-r4-row', { style: '--l:' + L });
      grid.append(h('div.p-r4-rn', { title: r.list ? 'Sessions that no round file cites: the independent lists and strategies' : null }, [h('b', String(r.n)), h('span', NG.clock(r.t0, false))]));
      if (bySession) r.lanes.forEach(lane => {
        const lm = h('div.p-r4-lm'), lr = h('div.p-r4-lr');
        lane.forEach((s, k) => {
          if (k) lm.append(h('i.p-r4-then', { title: s.retryOf ? 'started again' : 'then' }));
          lm.append(sessCell(s));
          r.found.filter(x => x.from === s.id).forEach(x => lm.append(chip(x, r.n, true)));
          if (D.handed && D.handed[s.id] && s.exit === 0) lm.append(h('span.p-r4-handed', D.handed[s.id]));
          r.retests.filter(i => i.from === s.id).forEach(i => lr.append(reChip(i, r.n)));
        });
        grid.append(h('div.p-r4-lane', [lm, lr]));
      });
      else {
        const lm = h('div.p-r4-lm'), lr = h('div.p-r4-lr'), G = {}, tri = D.triage || {}, rank = ['implementation fault', 'data fault', 'expectation fault', 'cannot verify', 'not triaged'];
        r.found.forEach(x => { const g = st.group === 'rule' ? (x.rule || 'no rule') : x.reported ? 'not triaged' : tri[x.triage] || x.triage; (G[g] = G[g] || []).push(x); });
        const names = Object.keys(G).sort((a, b) => st.group === 'rule' ? (a === 'no rule') - (b === 'no rule') || (a < b ? -1 : 1) : rank.indexOf(a) - rank.indexOf(b));
        names.forEach(g => lm.append(h('span.p-r4-grp', [h('span.p-r4-gl', g)].concat(G[g].map(x => chip(x, r.n, true))))));
        if (!names.length) lm.append(h('span.p-r4-handed.is-alone', r.list ? 'lists and strategies' : r.flight ? r.sessions.length + ' sessions' : 'nothing found'));
        r.sessions.forEach(s => present.add(sessState(s)));
        r.retests.forEach(i => lr.append(reChip(i, r.n)));
        grid.append(h('div.p-r4-lane', [lm, lr]));
      }
      const cnt = h('div.p-r4-count');
      if (r.list) cnt.append(h('span.p-r4-quiet', 'no round file'));
      else if (r.flight) cnt.append(h('span.p-r4-fly', [h('i.ng-dot.s-active'), r.working ? 'at work' : 'being sorted']));
      else if (r.count === 0) cnt.append(h('b.is-zero', '0'), h('i.p-r4-ring'));
      else { const bar = h('span.p-r4-bar'); for (let k = 0; k < r.count; k++) bar.append(h('i')); cnt.append(h('b', String(r.count)), bar); }
      if (r.faults.length) cnt.append(h('span.p-r4-fault', { title: r.faults.join(', ') + ': triaged as an expectation fault, so the lead does not count it' }, '+' + r.faults.length + ' expectation fault' + (r.faults.length > 1 ? 's' : '')));
      grid.append(cnt);
      if (open && open.row === r.n) grid.append(open.kind === 'session' ? sessCard(M.byId[open.id]) : issueCard(M.iss[open.id]));
      const bk = h('i.p-r4-bk' + (r.bk ? '.is-' + r.bk : ''), r.bk === 'first' || r.bk === 'only' ? h('b', v.counts.clean + ' / 2') : null);
      return h('div.p-r4-round' + (r.flight ? '.is-flight' : ''), [grid, bk]);
    }
    function key() {
      const mk = c => h('i.p-r4-mk' + c), top = h('ul.ng-key'), ul = h('ul.ng-key');
      if (st.group === 'session') [['s-active', 'session at work'], ['s-done', 'session ended'], ['s-failed', 'session failed']].forEach(([c, w]) => { if (present.has(c)) top.append(li([h('i.ng-dot.' + c), w])); });      // the roles' letters stand in the head, beside their first use
      ['P0', 'P1', 'P2'].forEach(p => { if (present.has(p)) ul.append(li([mk('.is-' + p.toLowerCase()), p + (p === 'P2' ? ': minor' : p === 'P1' ? ': serious' : ': the most serious')])); });
      if (present.has('P0') || present.has('P1')) ul.append(li('P0 and P1 could change ' + NG.what()));
      [['reported', 'reported, not sorted yet'], ['expectation', 'expectation fault: the expected result was wrong, not the game'], ['open', 'open'], ['reopened', 'reopened'], ['fixed', 'fixed'], ['verified', 're-tested']].forEach(([s, w]) => {
        if (present.has(s) && !(s === 'reopened' && present.has('open'))) ul.append(li([mk('.is-p1' + ST[s].c), s === 'open' && present.has('reopened') ? 'open, reopened' : w])); });
      if (present.has('retest')) ul.append(li([h('i.p-r4-tick'), 're-test passed']));
      if (M.rows.some(r => r.file)) ul.append(li([h('i.p-r4-bkey'), 'stop rule: two clean rounds in a row']));
      return top.children.length + ul.children.length > 0 ? h('div.p-r4-key', K(top.children.length > 0 && top, ul.children.length > 0 && ul)) : null;
    }
    function lapTable() {
      const box = h('div.p-r4-lap'), main = st.group === 'session' ? 'Sessions · what each found' : st.group === 'rule' ? 'Found, by rule' : 'Found, by triage';
      box.append(h('div.p-r4-round.p-r4-head', [h('div.p-r4-row', [h('span.ng-label', 'Round'), h('span.ng-label', main), h('span.ng-label', 'Re-tested'), h('span.ng-label', { title: 'new issues that could change ' + NG.what() + ' (priorities P0 and P1)' }, 'New P0, P1')]), h('span.ng-label.p-r4-bkh', 'Clean')]));
      if (!M.rows.length) box.append(h('p.ng-note.p-r4-hint', 'No role session has started yet.'));
      M.rows.forEach((r, i) => {
        const prev = M.rows[i - 1];
        if (prev && prev.lap.n !== r.lap.n) box.append(h('div.p-r4-round.is-sep', [h('div.p-r4-sep' + (r.lap.kind === 'refreeze' ? '' : '.is-you'), [h('b', 'Lap ' + r.lap.n), h('span.ng-back' + (r.lap.kind === 'refreeze' ? '' : '.is-you'), '↩ ' + r.lap.reason), h('span.p-r4-quiet', NG.clock(r.lap.t))]),
          h('i.p-r4-bk' + (prev.bk === 'first' && r.bk === 'last' ? '.is-through' : ''))]));
        box.append(roundRow(r));
      });
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'p-r4-threads'); svg.setAttribute('aria-hidden', 'true'); box.append(svg);
      const over = e => { const c = e.target.closest ? e.target.closest('[data-thread]') : null; if (c) threads(box, c.getAttribute('data-thread')); };
      const out = e => { const c = e.target.closest ? e.target.closest('[data-thread]') : null; if (c && !(e.relatedTarget && c.contains(e.relatedTarget))) threads(box, pinned()); };
      box.addEventListener('mouseover', over); box.addEventListener('mouseout', out); box.addEventListener('focusin', over); box.addEventListener('focusout', out);
      return box;
    }

    /* ----- who sees what ----- */
    function sight() {
      const R = D.sight, sel = open && open.kind === 'session' ? M.byId[open.id] : null, lit = sel ? sel.role : null;
      if (!R) return h('p.ng-note.p-r4-hint', 'This run gave no table of what each role can read (roles/roles.json).');
      const cls = c => (lit === c ? '.is-lit' : '') + (c === 'adversary' ? '.is-off' : '');
      const t = h('table.ng-table.p-r4-sight'), hr = h('tr', [h('th', 'In the session’s file system')]);
      R.cols.forEach(c => {
        const mine = M.S.filter(s => s.role === c), sub = c === 'lead' ? 'no sandbox' : c === 'adversary' ? 'works in R5' : lit === c ? sel.id : mine.length + (mine.length === 1 ? ' session' : ' sessions');
        hr.append(h('th.p-r4-sc' + cls(c), [h('span.p-r4-role', K(LET[c] && h('i.p-r4-let', LET[c]), h('span.p-r4-rname', c), !LET[c] && h('span.p-r4-rshort', c === 'adversary' ? 'adv' : c))), h('span.p-r4-rsub', sub)]));
      });
      hr.append(h('th.p-r4-whyh', 'Why')); t.append(h('thead', hr));
      const tb = h('tbody');
      R.rows.forEach(row => {
        const tr = h('tr', [h('th', K(row.part, row.say && h('span', row.say)))]);
        R.cols.forEach((c, k) => { const m = row.cells[k], n = row.note && row.note[c];
          tr.append(h('td.p-r4-sc' + cls(c), K(h('i.p-r4-see.is-' + m, { title: SEE[m] + (n ? ': ' + R.notes[n - 1] : '') }), n && h('sup', String(n))))); });
        tr.append(h('td.p-r4-why', row.why || '')); tb.append(tr);
      });
      t.append(tb);
      const legend = h('ul.ng-key', ['r', 'w', 'p', 'n'].map(m => li([h('i.p-r4-see.is-' + m), SEE[m]])).concat(R.notes.map((n, i) => h('li', (i + 1) + '  ' + n))));
      return h('div.p-r4-sightbox', [h('div.ng-table-wrap', { 'data-scrolls': '' }, t), legend,
        sel ? sessCard(sel) : h('p.ng-note.p-r4-hint', 'A session chosen in Rounds lights its column.')]);
    }

    /* ----- the freeze strip: the threshold's six conditions, who vouches for each, and the freezes ----- */
    function freezeStrip() {
      const c = v.counts, rep = [...v.rounds].reverse().find(r => r.report), out = h('div.p-r4-freeze');
      out.append(h('div.ng-sub', [h('span.ng-label', 'What must hold before the kernel is frozen · the freeze threshold'),
        h('span.ng-proposed', { tabindex: '0', title: 'This block reads records nanogame does not write yet: verify/threshold.json (for each condition no program checks, done and its evidence) and a copy of verify/report.json in each rounds/N.json' }, 'needs a new record')]));
      const cells = h('div.p-r4-th');
      (D.threshold || []).forEach(th => {
        let met = false, val = null, tip = null; const gate = th.by === 'gate';
        if (th.id === 'pass') { if (rep) { const p = rep.report, f = p.P0.fail + p.P1.fail; met = f === 0;
          val = f ? K(p.P0.fail > 0 && 'P0 ' + p.P0.fail + ' fail', p.P1.fail > 0 && 'P1 ' + p.P1.fail + ' fail').join(' · ') : 'P0 ' + p.P0.pass + ' · P1 ' + p.P1.pass + ' pass'; tip = 'verify/report.json as round ' + rep.round + ' left it; the gate runs verify again when the lead tags r4'; } else val = 'no round yet'; }
        else if (th.id === 'cover') { met = c.rules.cited + c.rules.waived >= c.rules.total; val = c.rules.cited + ' / ' + c.rules.total + ' cited · ' + c.rules.waived + ' waived'; }
        else if (th.id === 'clean') { met = c.clean >= 2; val = c.clean + ' / 2'; }
        const ev = th.session && M.byId[th.session] && M.byId[th.session].t1 !== null ? M.byId[th.session] : null;
        cells.append(h('div.p-r4-cond' + (gate ? (met ? '.is-met' : '') : '.is-ledger'), { title: th.note || tip || (gate ? 'The check at the end of this step (gate r4) looks at this when the lead tags r4' : 'No program checks this: it stands in the ledger') }, K(
          h('span.p-r4-vouch', K(h('span.ng-by' + (gate ? '.is-solid' : ''), { title: gate ? 'the check at the end of this step (gate r4) vouches for it' : 'who vouches for it: ' + th.by }, gate ? 'check' : th.by), th.also && h('span.ng-by', th.also), gate && h('i.ng-dot.ng-end.' + (met ? 's-done' : 's-pending')))),
          h('span.p-r4-cl', th.label), val && h('span.p-r4-cv', val),
          ev && h('button.ng-text-button.p-r4-cv', { type: 'button', 'data-k': 'ev:' + ev.id, onclick: () => { st.tab = 'rounds'; st.open = { kind: 'session', id: ev.id, row: ev.row }; ctx.redraw(); } }, ev.id))));
      });
      out.append(cells);
      if (!v.freezes.length) { out.append(h('p.ng-note.p-r4-hint', 'Not frozen yet.')); return out; }
      const t = h('table.ng-table.is-stack.p-r4-fz'), tb = h('tbody');
      t.append(h('thead', h('tr', ['Freeze', 'Files', 'When', 'Why', 'State'].map(x => h('th', x)))));
      v.freezes.forEach((f, i) => {
        let word = 'holds', s = 's-done';
        if (v.freezes[i + 1]) { word = 'redone'; s = 's-pending'; }
        else { const after = (v.gates.r4 || []).filter(a => a.t > f.t), g = after[after.length - 1];
          if (g && !g.ok && g.fails.some(x => /kernel files changed since freeze/.test(x.what))) { word = 'broken'; s = 's-failed'; }
          else if (v.laps.some(l => l.kind === 'refreeze' && l.t > f.t)) { word = 'reopened'; s = 's-warn'; } }
        tb.append(h('tr' + (word === 'redone' ? '.is-old' : ''), [h('th', [h('i.ng-sq.' + s), h('span.p-r4-hash', f.hash)]), h('td', f.files + ' files'), h('td', NG.clock(f.t)), h('td', f.reason),
          h('td', h('span.ng-pill.is-small.' + s, word))]));
      });
      t.append(tb); out.append(h('div.ng-table-wrap', { 'data-scrolls': '' }, t));
      return out;
    }

    /* ----- draw ----- */
    const rounds = st.tab === 'rounds', starts = NG.events('role_start', -1, v.t).filter(e => M.byId[e.id]), enforced = starts.every(e => e.sandbox === 'bwrap');
    const act = document.activeElement, keep = act && root.contains(act) && act.getAttribute ? act.getAttribute('data-k') : null;
    const body = rounds ? lapTable() : sight();
    const roles = ['verifier', 'player', 'auditor'].filter(r => M.S.some(s => s.role === r));
    const head = h('div.ng-sub.p-r4-sub', K(h('span.ng-label', rounds ? 'Rounds of checks · self-verification' : 'What a session can see'),
      rounds && roles.length > 0 && h('span.p-r4-roles', { title: 'the independent sessions (roles) the lead starts; none of them sees what the lead sees' }, roles.map(r => h('span', [h('i.p-r4-let', LET[r]), r]))),
      rounds && seg([['session', 'by session'], ['rule', 'by rule'], ['triage', 'by triage']], st.group, g => { st.group = g; ctx.redraw(); }, '.p-r4-group'),
      rounds && h('span.ng-proposed', { tabindex: '0', title: 'This block reads a record nanogame does not write yet: four more keys on each issue of verify/rounds/N.json (title, rule, element, and its id in the role’s own issues.json)' }, 'needs a new record'),
      !rounds && h('span.ng-pill.is-small.' + (enforced ? 's-done' : 's-warn'), enforced ? 'enforced by the sandbox (bwrap)' : 'by rule only (weak sandbox)'),
      seg([['rounds', 'Rounds'], ['sight', 'Who sees what']], st.tab, x => { st.tab = x; ctx.redraw(); }, '.p-r4-view')));
    root.innerHTML = '';
    root.append.apply(root, K(counts(), head, body, rounds && key(), freezeStrip()));
    if (keep) { const e = root.querySelector('[data-k="' + keep + '"]'); if (e) e.focus({ preventScroll: true }); }
    live = rounds ? { box: body, pinned } : null;
    if (live) threads(body, pinned());
    if (!wired) { wired = true; window.addEventListener('resize', () => { if (live && document.body.contains(live.box)) threads(live.box, live.pinned()); }); }
  } });
})();
