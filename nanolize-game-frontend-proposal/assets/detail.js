/* The detailed page, the operator's: the same top bar as the simple page; Now (the step, one sentence, who acts, the
   run's counts each with a line of what it is); Making of (making.js); Flow (laps, and where a check said no);
   Activity (the run on its clock); Step detail. A step has its plain name first (the simple page's) and the harness's
   own name beside it (R1 · Research); NG.GLOSSARY (stage.js) pairs every other term, under "Words on this page". */
(function () {
  'use strict';
  const NG = window.NG, rec = NG.rec, RUN = NG.run || {}, MS = rec.milestones, EV = rec.events, $ = id => document.getElementById(id), h = NG.h, esc = NG.esc, q = new URLSearchParams(location.search);
  const WORD = { done: 'passed', active: 'at work', warn: 'waiting for you', pending: 'not reached' }, LETTER = { verifier: 'V', player: 'P', auditor: 'A', adversary: 'X' };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's'), times = n => n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times';
  const stepOf = id => NG.stepName(id), isStep = id => MS.some(m => m.id === id);
  /* patching: nothing is written that did not change (a view comes several times a second while the replay plays) */
  const put = (el, s) => { if (el._s !== s) { el._s = s; el.innerHTML = s; } };
  const cls = (el, c) => { if (el.getAttribute('class') !== c) el.setAttribute('class', c); };
  let picked = isStep(q.get('m')) ? q.get('m') : null, span = 'all', lastSeq = -1, lastSel = null;
  const showStage = NG.mountStage($('stage')), showMaking = NG.mountMaking($('making'), $('making-note'));
  NG.demoBar();

  /* ------------------------------ what does not change with the moment ------------------------------ */
  $('title').textContent = rec.run.game;
  (function () { const r = rec.run, D = (NG.data && NG.data.s01) || {}, klass = (D.classes || []).find(c => c.id === (D.chosen || r.source_class));
    const agent = r.model && r.agent && r.model.indexOf(r.agent) === 0 ? r.model : [r.agent, r.model].filter(Boolean).join(' ');     // "claude claude-…" says it twice
    $('sub').textContent = [r.mode, 'rebuilt from ' + (klass ? (/^[aeiou]/i.test(klass.name) ? 'an ' : 'a ') + klass.name + ' (source class ' + klass.id + ')' : 'source class ' + r.source_class),
      agent + (r.effort ? ', ' + r.effort + ' effort' : ''), r.sandbox ? 'sandbox ' + r.sandbox : '', r.unattended ? 'unattended' : 'attended'].filter(Boolean).join(' · '); })();
  put($('words-in'), '<table><thead><tr><th>The harness says</th><th>The simple page says</th><th>What it is</th></tr></thead><tbody>'
    + NG.GLOSSARY.map(g => '<tr>' + g.map((x, i) => '<td' + (i === 0 ? ' class="is-term"' : '') + '>' + esc(x.replace('{what}', NG.what())) + '</td>').join('') + '</tr>').join('') + '</tbody></table>');
  $('words').onclick = () => { const open = $('words-in').hidden; $('words-in').hidden = !open; $('words').setAttribute('aria-expanded', String(open)); };
  /* the roles' letters, beside their first use (the Flow) and again under the Activity chart */
  const ROLES = '<li class="dt-roles">' + Object.keys(LETTER).map(r => '<span><b class="dt-let">' + LETTER[r] + '</b>' + r + '</span>').join('') + '<span>the independent sessions (roles) the lead starts</span></li>';
  put($('flow-key'), ROLES + '<li>work, fix: the lead’s own turns</li><li><i class="ng-diamond s-done"></i>the check at the end of the step (its gate) passed</li><li><i class="ng-diamond s-failed"></i>it said no, with so many lines of what is missing</li>');
  $('activity-key').insertAdjacentHTML('beforeend', ROLES);

  /* ------------------------------ the top bar: as on the simple page ------------------------------ */
  const ICON = scr => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#8BE234" d="M6.1 1.5h9.2l3.2 3.2v17.2l-.6.6H8.7l-3.2-3.2V2.1z"/><path fill="' + scr + '" d="M7.6 3.7H15l1.4 1.4v5.8H7.6z"/><g fill="#071006"><circle cx="9.7" cy="15.6" r="2.1"/><circle cx="15.5" cy="14.3" r="1.1"/><circle cx="13.7" cy="16.9" r="1.1"/></g></svg>');
  const LOOK = { running: ['info', 'Running', 'dark', '#071006'], needs_you: ['warn', 'Needs you', 'amber', '#FFB547'], delivered: ['ok', 'Delivered', 'lit', '#F4FFE0'] };
  let wasState = '';
  function top(v) {
    const k = LOOK[v.state] || LOOK.running;
    cls($('pill'), 'dt-pill t-' + k[0]); put($('pill'), k[1]);
    if (v.state !== wasState) { wasState = v.state; cls($('mark'), 'gm-mark is-' + k[2]); $('icon').href = ICON(k[3]); }
    put($('time'), NG.dur(v.elapsed) + ' in · ' + NG.clock(v.t));
    const can = !!v.build && !!RUN.page; if ($('play').hidden === can) $('play').hidden = !can;
    if (can && !$('play').getAttribute('href')) { $('play').href = RUN.base + RUN.page; $('play').title = 'Opens the run’s own page, the game itself, in a new tab'; }
    const back = NG.player.href('simple.html'); if ($('overview').getAttribute('href') !== back) $('overview').href = back;
  }

  /* ------------------------------ Now ------------------------------ */
  const WHO = { lead: ['Lead', 'the lead: the session that drives the run and starts the others'], roles: ['Role sessions', 'independent sessions the lead started: they test, play or audit, and cannot see what the lead sees'], owner: ['You', 'the run waits for its owner'] };
  /* Now in one sentence, the first rule that holds (the rules of the fold's own sentence, in the page's words: a step
     by its number and plain name, "check" for gate). The harness's codes stand in the line over it. */
  function say(v) {
    const n = v.now, m = v.ms, g = v.gates[m.id] || [], last = g[g.length - 1], step = 'step ' + m.n + ' (' + stepOf(m.id) + ')', lap = v.laps[v.laps.length - 1];
    if (v.done) return 'Delivered: all ' + NG.GATES.length + ' checks passed.';
    if (v.blocked || n.actor === 'owner') return n.sentence;
    if (n.actor === 'roles') return n.short || n.sentence;
    if (n.by === 'gate' && last) return 'The check at the end of ' + step + ' said no (' + plural(last.fails.length, 'thing') + ' missing); the lead is fixing ' + (last.fails.length > 1 ? 'them' : 'it') + '.';
    if (lap.kind === 'refreeze' && v.freezes.length && v.freezes[v.freezes.length - 1].t < lap.t) return 'The lead repairs the kernel (lap ' + lap.n + ': ' + String(lap.reason).split(':')[0] + ').';
    if (v.status && v.status.word === 'WAITING') return 'The lead waits for background work in ' + step + '.';
    return 'The lead works on ' + step + '.';
  }
  function now(v) {
    const n = v.now, tone = v.done ? 'ok' : v.blocked ? 'warn' : n.by === 'gate' ? 'bad' : 'info', m = v.ms, who = WHO[n.actor];
    cls($('eyebrow'), 'dt-eyebrow t-' + tone);
    put($('eyebrow'), 'Step ' + m.n + ' of ' + MS.length + ' · ' + esc(v.done ? 'Delivered' : stepOf(m.id)) + ' <span>' + esc(m.name + ' · ' + m.title) + '</span>');
    put($('now-line'), esc(say(v)));
    put($('now-meta'), (who ? '<b class="dt-who' + (n.actor === 'owner' ? ' is-you' : '') + '" title="' + esc(who[1]) + '">' + who[0] + '</b>' : '')
      + [v.done ? 'after ' + NG.dur(v.end) : 'for ' + NG.dur(v.t - n.since), v.done ? '' : v.percent + '% of the run', n.by === 'gate' ? 'gate ' + m.id + ' refused the tag' : '',
        n.actor === 'roles' && v.running.length ? 'the lead waits for ' + v.running.map(s => s.role + ' ' + s.id).join(', ') : ''].filter(Boolean).map(esc).join(' · '));
    put($('now-sub'), v.status ? 'The lead’s own status line: <q>' + esc(v.status.text) + '</q>' : '');
  }
  function facts(v) {
    const c = v.counts, passed = NG.GATES.filter(g => v.gates[g].some(a => a.ok)).length, wait = v.blockedTotal + (v.blocked ? v.t - v.blocked.since : 0);
    const F = [['Checks · gates', c.gateAttempts ? passed + ' of ' + NG.GATES.length + ' passed' : 'none asked yet', c.gateRefused ? 'said no ' + times(c.gateRefused) + ' on the way' : 'a step ends when its check passes'],
      ['Stops without a commit', v.stop.count + ' / ' + v.stop.limit, 'in a row: at ' + v.stop.limit + ' the run stops and asks you'],
      ['Role sessions', c.sessions ? c.sessions + (v.running.length ? ' · ' + v.running.length + ' at work' : '') : '—', 'independent testers the lead starts'],
      ['Clean-room refusals', String(v.guard), 'calls blocked: the run may not look there'],
      ['Commits', String(v.commits), 'work the lead saved'],
      ['Waited for you', wait ? NG.dur(wait) : '—', 'time the run stood still for its owner']];
    put($('facts'), F.map(f => '<div><dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd><dd class="dt-fact-n">' + esc(f[2]) + '</dd></div>').join(''));
  }

  /* ------------------------------ Flow: the path as it was taken, lap by lap ------------------------------ */
  /* which column the run stood in, lap by lap */
  function visits(v) {
    const out = [{ lap: 1, col: 's01', t0: 0, t1: null }]; let lap = 1, re = null;
    const go = (t, col) => { const last = out[out.length - 1]; if (last.lap === lap && last.col === col) return; last.t1 = t; out.push({ lap, col, t0: t, t1: null }); };
    for (const e of EV) { if (e.t > v.t) break;
      if (e.type === 'phase' && e.to === 'running') go(e.t, 'r0');
      else if (e.type === 'gate' && e.ok) { const i = MS.findIndex(m => m.id === e.gate); if (i < MS.length - 1) go(e.t, MS[i + 1].id); else out[out.length - 1].t1 = e.t; }
      else if (e.type === 'lap') { const cur = out[out.length - 1].col; lap = e.n; if (e.kind === 'refreeze') { re = 'fix'; go(e.t, 'r2'); } else go(e.t, cur); }
      else if (re === 'fix' && e.type === 'role_start') { re = 'verify'; go(e.t, 'r4'); }
      else if (re && e.type === 'freeze') { re = null; go(e.t, 'r5'); } }
    out.forEach(x => { const a = x.t0, b = x.t1 === null ? v.t : x.t1, inn = e => e.t > a && e.t <= b; x.open = x.t1 === null && !v.done; x.end = b;
      x.gates = x.col === 's01' ? [] : EV.filter(e => e.type === 'gate' && e.gate === x.col && inn(e));
      x.sessions = v.sessions.filter(s => s.t0 >= a && (s.t0 < b || x.t1 === null)); x.commits = EV.filter(e => e.type === 'commit' && inn(e)).length;
      x.stops = EV.filter(e => e.type === 'stop' && inn(e)).length; x.guards = EV.filter(e => e.type === 'guard' && inn(e)).length;
      x.blocked = EV.filter(e => e.type === 'blocked' && inn(e))[0] || null; if (x.blocked) x.end = x.blocked.t; });
    return out;
  }
  function flow(v, sel) {
    const vs = visits(v), box = $('flow'); box.innerHTML = ''; const grid = h('div.ng-grid', { style: '--cols: ' + MS.length });
    const head = h('div.ng-row', [h('div.ng-gutter')].concat(MS.map(m => { const st = v.msState[m.id], n = vs.filter(x => x.col === m.id).length, here = m.id === v.ms.id && !v.done;
      return h('button.ng-stagecard.s-' + st + (here ? '.is-here' : '') + (m.id === sel ? '.is-selected' : ''), { type: 'button', title: 'Step ' + m.n + ' · ' + stepOf(m.id) + ': open its detail', onclick: () => pick(m.id) },
        [h('span.ng-stage-n', 'Step ' + m.n + ' · ' + m.name), h('span.ng-stage-name', stepOf(m.id)), h('span.dt-stage-h', m.title),
          h('span.ng-stage-state', [h('i.ng-dot.s-' + st), WORD[st] + (n > 1 ? ' · ' + n + ' visits' : '')]),
          here ? h('i.dt-inside', { style: '--v:' + (v.inside * 100).toFixed(1) + '%', title: 'how far inside this step the run is' }) : null]); })));
    grid.append(head);
    v.laps.forEach(lap => { const row = h('div.ng-row.is-lap'), mine = vs.filter(x => x.lap === lap.n), you = lap.kind !== 'refreeze';
      row.append(h('div.ng-gutter', [h('b', 'Lap ' + lap.n), lap.n > 1 ? h('span.ng-back' + (you ? '.is-you' : ''), { title: lap.reason || null }, '↩ ' + (you ? 'resumed after waiting for you' : 'a fault in the kernel: fixed, frozen again')) : h('span', 'first pass')]));
      MS.forEach(m => { const cell = h('div.ng-cell'), x = mine.find(y => y.col === m.id);
        if (x) { const state = x.open ? (v.blocked ? 'warn' : 'active') : 'done', vis = h('div.ng-visit.s-' + state + (lap.n > 1 && x === mine[0] ? '.is-return' + (you ? '.is-you' : '') : ''), { onclick: () => pick(m.id) });
          const lead = h('div.ng-batch', [h('span.ng-by', 'lead')]); let prev = x.t0;
          const piece = (label, a, b, st) => lead.append(h('span.ng-chip.s-' + st, [h('i.ng-dot.s-' + st), h('span.ng-chip-t', label + ' · ' + NG.dur(b - a))]));
          const first = lap.kind === 'refreeze' ? ({ r2: 'fix', r4: 're-verify', r5: 'rerun' }[m.id] || 'work') : lap.kind === 'resumed' && x === mine[0] ? 'resumed' : 'work';
          x.gates.forEach((g, i) => { piece(i ? 'fix' : first, prev, g.t, 'done'); prev = g.t; });
          if (x.open || !x.gates.length || x.gates[x.gates.length - 1].t < x.end - 1) piece(x.gates.length ? 'fix' : first, prev, x.end, x.open && !x.blocked ? 'active' : 'done');
          vis.append(lead);
          if (x.gates.length) vis.append(h('div.ng-batch', [h('span.ng-by.is-solid', { title: 'the check at the end of this step: gate ' + m.id }, 'check')].concat(x.gates.map(g => h('span.ng-chip.s-' + (g.ok ? 'done' : 'failed'), { title: NG.clock(g.t) + (g.ok ? '' : '\n' + g.fails.map(f => f.what).join('\n')) },
            [h('i.ng-diamond.s-' + (g.ok ? 'done' : 'failed')), h('span.ng-chip-t', g.ok ? 'passed' : 'said no · ' + plural(g.fails.length, 'line'))])))));
          if (x.sessions.length) { const by = {}; x.sessions.forEach(s => by[s.role] = (by[s.role] || 0) + 1); const run = x.sessions.filter(s => s.t1 === null).length, bad = x.sessions.filter(s => s.exit && s.exit !== 0).length;
            vis.append(h('div.ng-batch', [h('span.ng-by', { title: 'role sessions: independent sessions the lead starts' }, 'roles'), h('span.ng-chip.s-' + (run ? 'active' : 'done'), { title: Object.keys(by).map(r => plural(by[r], r + ' session')).join(', ') + (bad ? '; ' + bad + ' ended with an error' : '') }, [h('i.ng-dot.s-' + (run ? 'active' : 'done')),
              h('span.ng-chip-t', Object.keys(by).map(r => by[r] + ' ' + LETTER[r]).join(' · ') + (run ? ' · ' + run + ' at work' : '') + (bad ? ' · ' + bad + ' failed' : ''))])])); }
          if (x.blocked) vis.append(h('div.ng-batch', [h('span.ng-by.is-owner', 'you'), h('span.ng-chip.s-warn', { title: 'the run was BLOCKED (' + x.blocked.cause + '): ' + (x.blocked.text || '') }, [h('i.ng-dot.s-warn'), h('span.ng-chip-t', 'waited for you · ' + x.blocked.cause + ' · ' + NG.dur((x.t1 === null ? v.t : x.t1) - x.blocked.t))])]));
          const foot = [x.commits ? plural(x.commits, 'commit') : '', x.stops ? 'pulled back ' + times(x.stops) : '', x.guards ? plural(x.guards, 'call') + ' blocked by the clean room' : ''].filter(Boolean).join(' · ');
          if (foot) vis.append(h('span.dt-foot', { title: x.stops ? 'pulled back: the lead tried to stop without a new commit and was sent back to work' : null }, foot)); cell.append(vis); }
        row.append(cell); }); grid.append(row); });
    box.append(grid);
  }

  /* ------------------------------ Activity: the run on its clock ------------------------------ */
  /* A span is [from, to] in seconds of the run, or null while the run has not reached it. Nothing here knows how the
     run will end: while it goes on, a span ends at now. */
  const upto = v => v.done ? v.end : Math.max(1800, v.t * 1.03);
  const SPANS = { all: ['Whole run', v => [0, upto(v)]],
    play: ['Until playable', v => { const s = v.msSpan.r3; return s && s.t1 !== null ? [0, s.t1 + 600] : null; }],
    r4: [stepOf('r4') + ' · R4', v => { const s = v.msSpan.r4; return s && s.t0 !== null ? [Math.max(0, s.t0 - 300), s.t1 !== null ? s.t1 + 600 : upto(v)] : null; }],
    r5: [stepOf('r5') + ' and ' + stepOf('r6') + ' · R5, R6', v => { const s = v.msSpan.r5; return s && s.t0 !== null ? [Math.max(0, s.t0 - 600), upto(v)] : null; }] };
  const DAY0 = (Date.parse(rec.run.t0) / 1000) % 86400, STEPS = [300, 900, 1800, 3600, 10800, 21600, 43200, 86400];
  function activity(v) {
    if (!SPANS[span][1](v)) span = 'all';
    const [a, b] = SPANS[span][1](v), Wd = 1240, x = t => 64 + (Math.max(a, Math.min(b, t)) - a) / (b - a) * (Wd - 80), lanes = Math.max(3, v.lanes), H = 96 + lanes * 13 + 26;
    const S = [], add = s => S.push(s), inn = t => t >= a && t <= b, tx = (xx, y, s, c) => add('<text x="' + xx + '" y="' + y + '" class="' + (c || 'dt-t') + '">' + s + '</text>');
    tx(0, 22, 'steps'); tx(0, 46, 'checks'); tx(0, 68, 'lead'); tx(0, 96, 'roles'); tx(0, H - 8, 'frozen');
    MS.forEach(m => { const sp = v.msSpan[m.id], t0 = sp.t0, t1 = sp.t1 === null ? (v.msState[m.id] === 'pending' ? null : v.t) : sp.t1; if (t0 === null || t1 === null || t1 < a || t0 > b) return;
      const st = v.msState[m.id], w = x(t1) - x(t0), name = stepOf(m.id);
      add('<rect x="' + x(t0) + '" y="10" width="' + Math.max(1, w - 1) + '" height="16" rx="3" class="dt-ms s-' + st + '"><title>Step ' + m.n + ' · ' + esc(name) + ' (' + esc(m.name + ' · ' + m.title) + ')</title></rect>');
      if (w > name.length * 6.6 + 12) tx(x(t0) + 5, 22, esc(name), 'dt-msn'); else if (w > 26 && m.name.length < 4) tx(x(t0) + 5, 22, esc(m.name), 'dt-msn'); });      // its plain name where it fits, else its code
    if (v.t < b) add('<line x1="' + x(v.t) + '" x2="' + (Wd - 16) + '" y1="18" y2="18" class="dt-future"/>');
    EV.forEach(e => { if (e.t > v.t || !inn(e.t)) return; const X = x(e.t);
      if (e.type === 'gate') add('<path d="M' + (X - 4) + ' 42l4 -4 4 4 -4 4z" class="' + (e.ok ? 'dt-ok' : 'dt-bad') + '"><title>the check at the end of ' + esc(stepOf(e.gate)) + ' (gate ' + e.gate + ') ' + (e.ok ? 'passed' : 'said no (' + plural(e.fails.length, 'line') + ')') + ' · ' + NG.clock(e.t) + '</title></path>');
      else if (e.type === 'commit') add('<line x1="' + X + '" x2="' + X + '" y1="58" y2="70" class="dt-commit"><title>' + esc(e.subject) + '</title></line>');
      else if (e.type === 'stop') add('<path d="M' + (X - 3) + ' 80l3 -5 3 5" class="dt-stop"><title>pulled back: the lead tried to stop without a new commit (' + e.count + ' / ' + e.limit + ')</title></path>');
      else if (e.type === 'guard') add('<rect x="' + (X - 3) + '" y="74" width="6" height="6" class="dt-guard"><title>a call blocked by the clean room · ' + NG.clock(e.t) + '</title></rect>');
      else if (e.type === 'freeze') add('<path d="M' + (X - 4) + ' ' + (H - 12) + 'l4 -5 4 5 -4 5z" class="dt-freeze"><title>the kernel is frozen at ' + esc(e.hash) + ' · ' + esc(e.reason) + '</title></path>'); });
    const bl = EV.filter(e => e.type === 'blocked' && e.t <= v.t)[0]; if (bl) { const r = EV.find(e => e.type === 'resume' && e.t > bl.t), t1 = r && r.t <= v.t ? r.t : v.t;
      if (t1 > a && bl.t < b) { add('<rect x="' + x(bl.t) + '" y="54" width="' + Math.max(2, x(t1) - x(bl.t)) + '" height="20" class="dt-blocked"/>'); if (x(t1) - x(bl.t) > 110) tx(x(bl.t) + 6, 68, 'waited for you · ' + NG.dur(t1 - bl.t), 'dt-bt'); } }
    v.sessions.forEach(s => { const t1 = s.t1 === null ? v.t : s.t1; if (t1 < a || s.t0 > b) return; const y = 88 + s.lane * 13, st = s.t1 === null ? 'active' : s.exit === 0 ? 'done' : 'failed', w = Math.max(3, x(t1) - x(s.t0));
      add('<rect x="' + x(s.t0) + '" y="' + y + '" width="' + w + '" height="10" rx="2" class="dt-s s-' + st + '"><title>' + s.role + ' ' + s.id + (s.round ? ' · round ' + s.round : '') + ' · ' + NG.clock(s.t0) + (s.t1 === null ? ' · at work' : '–' + NG.clock(s.t1, false) + (s.exit === 0 ? '' : ' · exit ' + s.exit)) + '</title></rect>');
      if (w > 13) tx(x(s.t0) + 3, y + 8.5, LETTER[s.role], 'dt-sl'); });
    add('<line x1="' + x(v.t) + '" x2="' + x(v.t) + '" y1="4" y2="' + (H - 2) + '" class="dt-now"/>');
    const step = STEPS.find(k => (b - a) / k <= 9) || 86400, d0 = Math.ceil((a + DAY0) / step) * step - DAY0;
    for (let t = d0; t <= b; t += step) { add('<line x1="' + x(t) + '" x2="' + x(t) + '" y1="' + (H - 2) + '" y2="' + (H + 3) + '" class="dt-axis"/>'); tx(x(t), H + 14, NG.clock(t, (t + DAY0) % 86400 === 0 ? undefined : false), 'dt-ax'); }
    $('activity').innerHTML = '<svg viewBox="0 0 ' + Wd + ' ' + (H + 18) + '" role="img" aria-label="The run on its clock">' + S.join('') + '</svg>';
    put($('activity-note'), 'The run on its clock' + (v.done ? ', from its start to delivery' : ': the axis ends at now, ' + NG.clock(v.t)) + '. Sessions that ran at the same time are stacked.');
    put($('spans'), Object.keys(SPANS).map(k => { const on = !!SPANS[k][1](v); return '<button type="button" data-k="' + k + '" aria-pressed="' + (k === span) + '"' + (on ? '' : ' disabled title="the run has not come this far"') + '>' + esc(SPANS[k][0]) + '</button>'; }).join(''));
  }
  $('spans').onclick = e => { const bn = e.target.closest('button'); if (!bn || bn.disabled) return; span = bn.dataset.k; lastSeq = -1; NG.player.set(NG.player.t, true); };

  /* ------------------------------ Step detail: choosing a step brings its block into view ------------------------------ */
  /* scrolls this window only (an embedding page is left where it is) */
  function reveal(smooth) { const bar = document.querySelector('.ng-replay'), off = bar && getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0;
    const y = Math.max(0, Math.round($('pick').getBoundingClientRect().top + window.scrollY - off - 12)); window.scrollTo({ top: y, behavior: smooth && !NG.host.calm() ? 'smooth' : 'auto' }); return y; }
  function pick(id) { picked = id; lastSeq = -1; NG.player.set(NG.player.t, true); reveal(true); }
  $('follow').onclick = () => { picked = null; lastSeq = -1; NG.player.set(NG.player.t, true); };
  $('picker').onclick = e => { const bn = e.target.closest('button'); if (bn) pick(bn.dataset.m); };

  NG.player.on(v => {
    showMaking(v); top(v); now(v);
    const sel = picked || (v.done ? 'r6' : v.ms.id);
    if (v.seq === lastSeq && sel === lastSel) return; lastSeq = v.seq; lastSel = sel;
    facts(v); flow(v, sel); activity(v);
    put($('picker'), MS.map(m => '<button type="button" data-m="' + m.id + '" aria-pressed="' + (m.id === sel) + '" title="' + esc(m.name + ' · ' + m.title) + '"><i class="ng-dot s-' + v.msState[m.id] + '"></i>' + esc(stepOf(m.id)) + '<small>' + esc(m.name) + '</small></button>').join(''));
    $('follow').hidden = !picked; $('following').hidden = !!picked;
    showStage(v, sel);
  });
  /* a tile of Making of, or an embedding page, asks for a step: {ng_m: id} opens it and brings it into view; {ng_m: null} follows the run */
  addEventListener('message', e => { if (!e.data || e.data.ng_m === undefined) return; picked = isStep(e.data.ng_m) ? e.data.ng_m : null; lastSeq = -1;
    NG.player.set(typeof e.data.ng_t === 'number' ? e.data.ng_t : NG.player.t, true); if (picked) reveal(true); });
  /* arriving with ?m=: the step's block is in view once the page stands, and is kept there while what is above it
     still grows (frames and faces loading), until the reader does something or a few seconds have passed */
  if (picked) { let own = true, ro = null; const stop = () => { own = false; if (ro) ro.disconnect(); }, go = () => { if (own && picked) reveal(false); };
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(k => addEventListener(k, stop, { once: true, passive: true }));
    addEventListener('DOMContentLoaded', () => { requestAnimationFrame(go);
      if (window.ResizeObserver) { ro = new ResizeObserver(go); ro.observe(document.querySelector('.ng-wrap')); } });
    addEventListener('load', () => { go(); setTimeout(stop, 3000); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); }
})();
