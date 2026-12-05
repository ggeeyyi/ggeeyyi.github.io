/* The detailed page: Now, Flow (laps and gate knocks), Activity (the run on its clock), Stage detail. */
(function () {
  'use strict';
  const NG = window.NG, rec = NG.rec, MS = rec.milestones, EV = rec.events, $ = id => document.getElementById(id), h = NG.h, q = new URLSearchParams(location.search);
  const WORD = { done: 'passed', active: 'at work', warn: 'blocked here', pending: 'not reached' }, LETTER = { verifier: 'V', player: 'P', auditor: 'A', adversary: 'X' };
  let picked = q.get('m'), span = 'all', lastSeq = -1, lastSel = null;
  const showStage = NG.mountStage($('stage')), showMaking = NG.mountMaking($('making'));
  $('title').textContent = rec.run.game;
  $('sub').textContent = rec.run.mode + ' · source ' + rec.run.source_class + ' (a design document) · ' + rec.run.agent + ' ' + rec.run.model + ', ' + rec.run.effort + ' · sandbox ' + rec.run.sandbox + ' · unattended';

  /* the path as it was taken: which column the run stood in, lap by lap */
  function visits(v) {
    const out = [{ lap: 1, col: 's01', t0: 0, t1: null }]; let lap = 1, re = null;
    const go = (t, col) => { const last = out[out.length - 1]; if (last.lap === lap && last.col === col) return; last.t1 = t; out.push({ lap, col, t0: t, t1: null }); };
    for (const e of EV) { if (e.t > v.t) break;
      if (e.type === 'phase' && e.to === 'running') go(e.t, 'r0');
      else if (e.type === 'gate' && e.ok) { const i = MS.findIndex(m => m.id === e.gate); if (i < 7) go(e.t, MS[i + 1].id); else out[out.length - 1].t1 = e.t; }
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
    const vs = visits(v), box = $('flow'); box.innerHTML = ''; const grid = h('div.ng-grid', { style: '--cols: 8' });
    const head = h('div.ng-row', [h('div.ng-gutter')].concat(MS.map(m => { const st = v.msState[m.id], n = vs.filter(x => x.col === m.id).length;
      return h('button.ng-stagecard.s-' + st + (m.id === v.ms.id && !v.done ? '.is-here' : '') + (m.id === sel ? '.is-selected' : ''), { type: 'button', onclick: () => pick(m.id) },
        [h('span.ng-stage-n', m.name), h('span.ng-stage-name', m.title), h('span.ng-stage-state', [h('i.ng-dot.s-' + st), WORD[st] + (n > 1 ? ' · ' + n + ' visits' : '')])]); })));
    grid.append(head);
    v.laps.forEach(lap => { const row = h('div.ng-row.is-lap'), mine = vs.filter(x => x.lap === lap.n);
      row.append(h('div.ng-gutter', [h('b', 'Lap ' + lap.n), lap.n > 1 ? h('span.ng-back', '↩ ' + (lap.kind === 'refreeze' ? 'kernel fault · re-freeze' : 'resumed after BLOCKED')) : h('span', 'first pass')]));
      MS.forEach(m => { const cell = h('div.ng-cell'), x = mine.find(y => y.col === m.id);
        if (x) { const state = x.open ? (v.blocked ? 'warn' : 'active') : 'done', vis = h('div.ng-visit.s-' + state + (lap.n > 1 && x === mine[0] ? '.is-return' : ''), { onclick: () => pick(m.id) });
          const lead = h('div.ng-batch', [h('span.ng-by', 'lead')]); let prev = x.t0;
          const piece = (label, a, b, st) => lead.append(h('span.ng-chip.s-' + st, [h('i.ng-dot.s-' + st), h('span.ng-chip-t', label + ' · ' + NG.dur(b - a))]));
          const first = lap.kind === 'refreeze' ? ({ r2: 'fix', r4: 're-verify', r5: 'rerun' }[m.id] || 'work') : lap.kind === 'resumed' && x === mine[0] ? 'resumed' : 'work';
          x.gates.forEach((g, i) => { piece(i ? 'fix' : first, prev, g.t, 'done'); prev = g.t; });
          if (x.open || !x.gates.length || x.gates[x.gates.length - 1].t < x.end - 1) piece(x.gates.length ? 'fix' : first, prev, x.end, x.open && !x.blocked ? 'active' : 'done');
          vis.append(lead);
          if (x.gates.length) vis.append(h('div.ng-batch', [h('span.ng-by.is-solid', 'gate')].concat(x.gates.map(g => h('span.ng-chip.s-' + (g.ok ? 'done' : 'failed'), { title: NG.clock(g.t) },
            [h('i.ng-diamond.s-' + (g.ok ? 'done' : 'failed')), h('span.ng-chip-t', g.ok ? 'passed' : 'refused · ' + g.fails.length + (g.fails.length > 1 ? ' lines' : ' line'))])))));
          if (x.sessions.length) { const by = {}; x.sessions.forEach(s => by[s.role] = (by[s.role] || 0) + 1); const run = x.sessions.filter(s => s.t1 === null).length, bad = x.sessions.filter(s => s.exit && s.exit !== 0).length;
            vis.append(h('div.ng-batch', [h('span.ng-by', 'roles'), h('span.ng-chip.s-' + (run ? 'active' : 'done'), [h('i.ng-dot.s-' + (run ? 'active' : 'done')),
              h('span.ng-chip-t', Object.keys(by).map(r => by[r] + ' ' + LETTER[r]).join(' · ') + (run ? ' · ' + run + ' at work' : '') + (bad ? ' · ' + bad + ' failed' : ''))])])); }
          if (x.blocked) vis.append(h('div.ng-batch', [h('span.ng-by.is-owner', 'you'), h('span.ng-chip.s-warn', [h('i.ng-dot.s-warn'), h('span.ng-chip-t', 'BLOCKED · ' + x.blocked.cause + ' · ' + NG.dur((x.t1 === null ? v.t : x.t1) - x.blocked.t))])]));
          const foot = [x.commits ? x.commits + ' commit' + (x.commits > 1 ? 's' : '') : '', x.stops ? x.stops + ' pull-back' + (x.stops > 1 ? 's' : '') : '', x.guards ? x.guards + ' clean-room refusal' : ''].filter(Boolean).join(' · ');
          if (foot) vis.append(h('span.dt-foot', foot)); cell.append(vis); }
        row.append(cell); }); grid.append(row); });
    box.append(grid);
  }

  /* the run on its clock */
  const SPANS = { all: ['Whole run', () => [0, rec.run.end]], play: ['Until playable', v => [0, (v.msSpan.r3.t1 || EV.find(e => e.type === 'gate' && e.gate === 'r3' && e.ok).t) + 600]],
    r4: ['R4', () => [EV.find(e => e.type === 'gate' && e.gate === 'r3' && e.ok).t - 300, EV.find(e => e.type === 'gate' && e.gate === 'r4' && e.ok).t + 600]],
    r5: ['R5 and R6', () => [EV.find(e => e.type === 'gate' && e.gate === 'r4' && e.ok).t - 600, rec.run.end]] };
  function activity(v) {
    const [a, b] = SPANS[span][1](v), Wd = 1240, x = t => 64 + (Math.max(a, Math.min(b, t)) - a) / (b - a) * (Wd - 80), lanes = Math.max(3, v.lanes), H = 96 + lanes * 13 + 26;
    const S = [], add = s => S.push(s), inn = t => t >= a && t <= b, tx = (xx, y, s, cls) => add('<text x="' + xx + '" y="' + y + '" class="' + (cls || 'dt-t') + '">' + s + '</text>');
    tx(0, 22, 'milestones'); tx(0, 46, 'gate'); tx(0, 68, 'lead'); tx(0, 96, 'roles'); tx(0, H - 8, 'freeze');
    MS.forEach(m => { const sp = v.msSpan[m.id], t0 = sp.t0, t1 = sp.t1 === null ? (v.msState[m.id] === 'pending' ? null : v.t) : sp.t1; if (t0 === null || t1 === null || t1 < a || t0 > b) return;
      const st = v.msState[m.id]; add('<rect x="' + x(t0) + '" y="10" width="' + Math.max(1, x(t1) - x(t0) - 1) + '" height="16" rx="3" class="dt-ms s-' + st + '"/>'); if (x(t1) - x(t0) > 26) tx(x(t0) + 5, 22, m.name === 'Stage 01' ? 'S01' : m.name, 'dt-msn'); });
    if (v.t < b) add('<line x1="' + x(v.t) + '" x2="' + (Wd - 16) + '" y1="18" y2="18" class="dt-future"/>');
    EV.forEach(e => { if (e.t > v.t || !inn(e.t)) return; const X = x(e.t);
      if (e.type === 'gate') add(e.ok ? '<path d="M' + (X - 4) + ' 42l4 -4 4 4 -4 4z" class="dt-ok"><title>gate ' + e.gate + ' passed · ' + NG.clock(e.t) + '</title></path>' : '<path d="M' + (X - 4) + ' 42l4 -4 4 4 -4 4z" class="dt-bad"><title>gate ' + e.gate + ' refused (' + e.fails.length + ') · ' + NG.clock(e.t) + '</title></path>');
      else if (e.type === 'commit') add('<line x1="' + X + '" x2="' + X + '" y1="58" y2="70" class="dt-commit"><title>' + NG.esc(e.subject) + '</title></line>');
      else if (e.type === 'stop') add('<path d="M' + (X - 3) + ' 80l3 -5 3 5" class="dt-stop"><title>pulled back: tried to stop without a new commit (' + e.count + ' / ' + e.limit + ')</title></path>');
      else if (e.type === 'guard') add('<rect x="' + (X - 3) + '" y="74" width="6" height="6" class="dt-guard"><title>clean-room refusal · ' + NG.clock(e.t) + '</title></rect>');
      else if (e.type === 'freeze') add('<path d="M' + (X - 4) + ' ' + (H - 12) + 'l4 -5 4 5 -4 5z" class="dt-freeze"><title>freeze ' + e.hash + ' · ' + e.reason + '</title></path>'); });
    const bl = EV.filter(e => e.type === 'blocked' && e.t <= v.t)[0]; if (bl) { const r = EV.find(e => e.type === 'resume'), t1 = r && r.t <= v.t ? r.t : v.t;
      if (t1 > a && bl.t < b) { add('<rect x="' + x(bl.t) + '" y="54" width="' + Math.max(2, x(t1) - x(bl.t)) + '" height="20" class="dt-blocked"/>'); if (x(t1) - x(bl.t) > 70) tx(x(bl.t) + 6, 68, 'BLOCKED · ' + NG.dur(t1 - bl.t), 'dt-bt'); } }
    v.sessions.forEach(s => { const t1 = s.t1 === null ? v.t : s.t1; if (t1 < a || s.t0 > b) return; const y = 88 + s.lane * 13, st = s.t1 === null ? 'active' : s.exit === 0 ? 'done' : 'failed', w = Math.max(3, x(t1) - x(s.t0));
      add('<rect x="' + x(s.t0) + '" y="' + y + '" width="' + w + '" height="10" rx="2" class="dt-s s-' + st + '"><title>' + s.role + ' ' + s.id + (s.round ? ' · round ' + s.round : '') + ' · ' + NG.clock(s.t0) + (s.t1 === null ? ' · at work' : '–' + NG.clock(s.t1, false) + (s.exit === 0 ? '' : ' · exit ' + s.exit)) + '</title></rect>');
      if (w > 13) tx(x(s.t0) + 3, y + 8.5, LETTER[s.role], 'dt-sl'); });
    add('<line x1="' + x(v.t) + '" x2="' + x(v.t) + '" y1="4" y2="' + (H - 2) + '" class="dt-now"/>');
    const d0 = Math.ceil((a + 9 * 3600) / 21600) * 21600 - 9 * 3600; for (let t = d0; t <= b; t += (b - a > 40000 ? 21600 : 3600)) { add('<line x1="' + x(t) + '" x2="' + x(t) + '" y1="' + (H - 2) + '" y2="' + (H + 3) + '" class="dt-axis"/>'); tx(x(t), H + 14, NG.clock(t, (t + 9 * 3600) % 86400 === 0 ? undefined : false), 'dt-ax'); }
    $('activity').innerHTML = '<svg viewBox="0 0 ' + Wd + ' ' + (H + 18) + '" role="img" aria-label="The run on its clock">' + S.join('') + '</svg>';
  }
  $('spans').innerHTML = Object.keys(SPANS).map(k => '<button type="button" data-k="' + k + '" aria-pressed="' + (k === span) + '">' + SPANS[k][0] + '</button>').join('');
  $('spans').onclick = e => { const bn = e.target.closest('button'); if (!bn) return; span = bn.dataset.k; $('spans').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === bn)); lastSeq = -1; NG.player.set(NG.player.t, true); };
  function pick(id) { picked = id; lastSeq = -1; NG.player.set(NG.player.t, true); $('stage').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  $('follow').onclick = () => { picked = null; lastSeq = -1; NG.player.set(NG.player.t, true); };

  NG.player.on(v => {
    showMaking(v);
    const c = v.counts, st = v.state === 'delivered' ? 's-done' : v.state === 'needs_you' ? 's-warn' : 's-active', sel = picked || (v.done ? 'r6' : v.ms.id);
    $('pill').className = 'ng-pill ' + st; $('pill').innerHTML = v.state === 'running' ? '<i class="ng-spin" aria-hidden="true"></i>Running' : v.state === 'needs_you' ? 'Needs you' : 'Delivered';
    $('msn').innerHTML = 'Milestone <b>' + v.ms.n + ' of 8 · ' + v.ms.name + '</b>'; $('ran').textContent = 'ran ' + NG.dur(v.elapsed) + ' · ' + v.percent + '%';
    $('overview').href = NG.player.href('simple.html');
    const who = { lead: 'Lead', roles: 'Role sessions', owner: 'You', none: 'Done' }[v.now.actor], n = $('now'); n.className = 'ng-now ' + (v.blocked ? 'is-waiting' : v.done ? 'is-done' : 'is-working');
    $('who').textContent = who; $('who').className = 'ng-who' + (v.blocked ? ' is-owner' : '');
    $('now-line').innerHTML = NG.esc(v.now.sentence) + (v.done ? '' : '<span class="ng-since"> · ' + NG.dur(v.t - v.now.since) + '</span>');
    $('now-sub').textContent = v.status ? 'The lead’s own line: “' + v.status.text + '”' + (v.now.by === 'gate' ? ' · chosen by the gate' : '') : '';
    if (v.seq === lastSeq && sel === lastSel) return; lastSeq = v.seq; lastSel = sel;
    const facts = [['Gates', c.gateAttempts ? (c.gateAttempts - c.gateRefused) + ' of 7 passed · ' + c.gateRefused + ' refused' : 'none asked yet'], ['Stops without a commit', v.stop.count + ' / ' + v.stop.limit],
      ['Role sessions', c.sessions ? c.sessions + (v.running.length ? ' · ' + v.running.length + ' at work' : '') : '—'], ['Clean-room refusals', String(v.guard)], ['Commits', String(v.commits)], ['Waited for you', v.blockedTotal || v.blocked ? NG.dur(v.blockedTotal + (v.blocked ? v.t - v.blocked.since : 0)) : '—']];
    $('facts').innerHTML = facts.map(f => '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>').join('');
    $('miles').innerHTML = MS.map(m => '<li class="ng-mile ' + (v.msState[m.id] === 'active' || v.msState[m.id] === 'warn' ? 'is-next' : 's-' + v.msState[m.id]) + '"><i class="ng-dot"></i>' + m.name + '</li>').join('');
    flow(v, sel); activity(v);
    $('picker').innerHTML = MS.map(m => '<button type="button" data-m="' + m.id + '" aria-pressed="' + (m.id === sel) + '"><i class="ng-dot s-' + v.msState[m.id] + '"></i>' + m.name + '</button>').join('');
    $('follow').hidden = !picked; $('following').hidden = !!picked;
    showStage(v, sel);
  });
  $('picker').onclick = e => { const bn = e.target.closest('button'); if (bn) pick(bn.dataset.m); };
  // an embedding page may ask for a stage
  addEventListener('message', e => { if (e.data && e.data.ng_m !== undefined) { picked = e.data.ng_m; lastSeq = -1; NG.player.set(typeof e.data.ng_t === 'number' ? e.data.ng_t : NG.player.t, true); } });
})();
