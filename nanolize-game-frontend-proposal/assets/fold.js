/* nanogame frontend, proposal prototype. One pure function turns a recording into the view of a moment:
   view = NG.fold(t). The simple page, the detailed page and every stage panel read this view, so they cannot
   disagree. A live page would call it with t = now; a replay calls it with the player's time. */
(function () {
  'use strict';
  const rec = window.NG_RECORDING, EV = rec.events, MS = rec.milestones, GATES = ['r0', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6'];
  const EL = {}, RULE = {}; rec.elements.forEach(e => EL[e.id] = e); rec.rules.forEach(r => RULE[r.id] = r);
  const msOf = id => MS.find(m => m.id === String(id).toLowerCase().replace('stage01', 's01'));
  const T0 = Date.parse(rec.run.t0);
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const two = n => String(n).padStart(2, '0');
  function clock(t, day) { const d = new Date(T0 + t * 1000); const hm = two(d.getUTCHours()) + ':' + two(d.getUTCMinutes()); return day === false ? hm : MON[d.getUTCMonth()] + ' ' + d.getUTCDate() + ' ' + hm; }
  function dur(s) { s = Math.max(0, Math.round(s)); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return d ? d + ' d ' + two(h) + ' h' : h ? h + ' h ' + two(m) + ' min' : m ? m + ' min' : s + ' s'; }
  const num = n => Number(n).toLocaleString('en-US');
  const idx = (e, lv) => e.levels.findIndex(l => l.id === lv);
  /* what this recording holds in all, found once: the totals the shares of progress are measured against, and how
     an element is named in a gate's line. Nothing here is a game's: every figure is counted from the events. */
  const first = pred => EV.find(pred), count = pred => EV.filter(pred).length;
  const T_RUN = (first(e => e.type === 'phase' && e.to === 'running') || { t: 0 }).t, passAt = g => (first(e => e.type === 'gate' && e.gate === g && e.ok) || { t: Infinity }).t;
  const ROUND1 = first(e => e.type === 'role_start' && e.role !== 'adversary' && e.round > 0), EXPECTS = EV.filter(e => e.type === 'expect');
  const ALL = { levels: rec.elements.reduce((a, e) => a + e.levels.length, 0), looks: rec.stats.looks.length,
    s01Commits: count(e => e.type === 'commit' && e.t <= T_RUN), r0Commits: count(e => e.type === 'commit' && e.t > T_RUN && e.t <= passAt('r0')),
    expectations: (EXPECTS.filter(e => !ROUND1 || e.t <= ROUND1.t).pop() || EXPECTS[EXPECTS.length - 1] || { total: 0 }).total,        // written before the first round
    combined: count(e => e.type === 'combined'), adv: count(e => e.type === 'adv') };
  const NAMED = rec.elements.map(e => [e.id, new RegExp('(?:element |\\()' + e.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b')]);
  const share = (n, of) => of ? Math.min(1, n / of) : 0;

  function fold(t) {
    t = Math.max(0, Math.min(rec.run.end, t));
    const v = { t, end: rec.run.end, gates: {}, laps: [{ n: 1, kind: 'first', reason: 'first pass', t: 0 }], sessions: [], rounds: [], freezes: [], commits: 0, guard: 0,
      stop: { count: 0, limit: rec.run.stop_limit }, rules: {}, ruleFlag: {}, elements: {}, blocked: null, blockedTotal: 0, expectations: 0, unit: null, build: null, usage: false,
      r5: { plan: null, pilot: null, look: 0, combined: [], adv: [], visibility: null, appearance: null, amend: null, noise: null, declared: null, stage: null }, deliver: null, lastCommit: null };
    GATES.forEach(g => v.gates[g] = []);
    rec.rules.forEach(r => v.rules[r.id] = 0);
    rec.elements.forEach(e => { const lv = {}; e.levels.forEach(l => lv[l.id] = 'none'); v.elements[e.id] = { id: e.id, listed: false, levels: lv, cells: {}, raisedTo: null, raisedBy: null, measuring: false, flag: null }; });
    let phase = 'stage01', status = null, sess = {}, issues = {}, seq = 0;
    for (const e of EV) {
      if (e.t > t) break;
      seq++;
      switch (e.type) {
        case 'phase': phase = e.to; break;
        case 'status': status = e; break;
        case 'commit': v.commits++; v.lastCommit = e; v.stop.count = 0; break;
        case 'gate': v.gates[e.gate].push(e); break;
        case 'guard': v.guard++; break;
        case 'stop': v.stop.count = e.count; break;
        case 'blocked': v.blocked = { since: e.t, cause: e.cause, text: e.text, by: e.by }; break;
        case 'resume': v.blockedTotal += e.waited_s; v.blocked = null; break;
        case 'lap': v.laps.push({ n: e.n, kind: e.kind, reason: e.reason, t: e.t }); break;
        case 'role_start': sess[e.id] = { id: e.id, role: e.role, round: e.round, task: e.task, t0: e.t, t1: null, exit: null }; v.sessions.push(sess[e.id]); break;
        case 'role_end': Object.assign(sess[e.id], { t1: e.t, exit: e.exit, turns: e.turns, tokens_out: e.tokens_out, outputs: e.outputs });
          for (const k in issues) if (issues[k].from === e.id && issues[k].pending) { issues[k].open = true; issues[k].pending = false; } break;
        case 'card': e.rules.forEach(r => v.rules[r] = 1); break;
        case 'element': { const el = v.elements[e.id]; el.listed = true; for (const l in el.levels) el.levels[l] = 'listed'; break; }
        case 'unit': e.rules.forEach(r => v.rules[r] = Math.max(v.rules[r], 2)); v.unit = e;
          for (const k in e.switches) { const [id, l] = k.split(':'); v.elements[id].levels[l] = e.switches[k] === 'pass' ? 'switched' : 'failing'; } break;
        case 'usage': v.usage = true; break;
        case 'build': v.build = e; break;
        case 'expect': v.expectations = e.total; e.cited.forEach(r => v.rules[r] = Math.max(v.rules[r], 3)); break;
        case 'round': v.rounds.push(e);
          for (const i of e.issues) { if (i.new && i.rule && /P[01]/.test(i.priority) && i.triage !== 'expectation') issues[i.id] = Object.assign(issues[i.id] || {}, i, { open: true });
            if (!i.new && issues[i.id]) issues[i.id].open = i.status !== 'verified'; } break;
        case 'freeze': v.freezes.push(e); break;
        case 'plan': v.r5.plan = e; v.r5.stage = 'plan'; break;
        case 'pilot': v.r5.pilot = e; v.r5.stage = 'pilot'; break;
        case 'look': { const el = v.elements[e.element]; v.r5.look = Math.max(v.r5.look, e.look); v.r5.stage = 'formal';
          for (const r of e.rows) el.cells[r.level + '|' + r.policy] = r; break; }
        case 'amend': v.r5.amend = e; for (const c of e.void) { const el = v.elements[c[0]]; el.cells[c[1] + '|' + c[2]] = { level: c[1], policy: c[2], verdict: 'void', n: 0 }; } break;
        case 'noise': v.r5.noise = e.rows; v.r5.stage = 'judge'; break;
        case 'boundary': v.r5.declared = e; break;
        case 'combined': v.r5.combined.push(e); v.r5.stage = 'combined';
          if (e.verdict === 'equivalent') for (const id of e.raised) { const cur = v.elements[id]; if (cur && !cur.raisedBy) cur.raisedBy = 'combined'; } break;   // settled below: only where the cells alone leave it lower
        case 'adv': v.r5.adv.push(e); v.r5.stage = 'adversary';
          for (const f of e.found) { const cur = v.elements[f.element]; cur.cells[f.level + '|' + f.policy] = Object.assign({ p_adj: 0.0034, sd: 0.72 }, f); cur.raisedBy = 'adversary'; } break;
        case 'visibility': v.r5.visibility = e; v.r5.stage = 'visibility'; break;
        case 'appearance': v.r5.appearance = e; v.r5.stage = 'appearance'; break;
        case 'deliver': v.deliver = e; break;
      }
    }
    // issues a session has found but the round file has not yet listed: they show from the session's end
    for (const e of EV) { if (e.type !== 'round') continue; if (e.t <= t) continue;
      for (const i of e.issues) if (i.new && i.rule && /P[01]/.test(i.priority) && i.triage !== 'expectation' && sess[i.from] && sess[i.from].t1 !== null && !issues[i.id]) issues[i.id] = Object.assign({}, i, { open: true }); }
    for (const k in issues) if (issues[k].open) v.ruleFlag[issues[k].rule] = 'issue';
    v.issues = issues;
    // milestones: the one at work is the first whose gate has not passed
    const passed = g => v.gates[g].some(a => a.ok), passT = g => (v.gates[g].find(a => a.ok) || {}).t;
    let at = 's01'; if (phase !== 'stage01') { at = GATES.find(g => !passed(g)) || 'done'; }
    v.done = at === 'done'; v.ms = v.done ? MS[7] : msOf(at);
    v.msState = {}; v.msSpan = {};
    MS.forEach((m, i) => { const prevEnd = i === 0 ? 0 : i === 1 ? (EV.find(e => e.type === 'phase' && e.to === 'running') || {}).t : passT(MS[i - 1].id);
      const end = i === 0 ? (EV.find(e => e.type === 'phase' && e.to === 'running') || {}).t : passT(m.id);
      const isDone = i === 0 ? phase !== 'stage01' : passed(m.id);
      v.msState[m.id] = isDone ? 'done' : (!v.done && m.id === v.ms.id) ? (v.blocked ? 'warn' : 'active') : 'pending';
      v.msSpan[m.id] = { t0: prevEnd === undefined || prevEnd > t ? null : prevEnd, t1: isDone ? end : null }; });
    if (passed('r4')) { rec.rules.forEach(r => { if (v.rules[r.id] >= 3) v.rules[r.id] = 4; }); for (const id in v.elements) { const el = v.elements[id]; for (const l in el.levels) if (el.levels[l] === 'switched') el.levels[l] = 'frozen'; } }
    if (v.expectations) rec.waived.forEach(r => { v.ruleFlag[r] = v.ruleFlag[r] || 'waived'; });
    // the element rows: the status of each lowered level (the gate's own rule), the line, the class
    const lineOn = passed('r2'); let decided = 0, total = 0, twins = 0, settled = 0;
    const live = {}; for (const e of EV) if (e.type === 'look' && e.start <= t && e.t > t) live[e.element] = e.look;
    for (const id in v.elements) {
      const el = v.elements[id], def = EL[id], ref = idx(def, def.reference), pairs = rec.pairs[id]; el.ref = def.reference; el.status = {};
      def.levels.forEach((l, k) => { if (k >= ref) return; const rows = Object.values(el.cells).filter(c => c.level === l.id);
        const planned = pairs.length; total += planned; rows.forEach(r => { twins += r.n || 0; if (pairs.includes(r.policy) && (r.verdict === 'equivalent' || r.verdict === 'effect' || (r.verdict === 'uncertain' && r.look === ALL.looks))) decided++; });
        let s = 'norun';
        if (!planned) s = 'uncovered';
        else if (rows.some(r => r.verdict === 'void')) s = 'void';
        else if (rows.some(r => r.verdict === 'effect')) s = 'effect';
        else if (rows.length >= planned && rows.every(r => r.verdict === 'equivalent')) s = 'equivalent';
        else if (rows.length && rows.every(r => r.verdict !== 'uncertain' || r.look === ALL.looks) && rows.length >= planned) s = 'uncertain';
        else if (rows.length) s = 'partial';
        el.status[l.id] = s; if (v.r5.plan && s !== 'norun') el.levels[l.id] = s === 'partial' ? 'measuring' : s; });
      el.measuring = id in live;
      let k = ref; while (k > 0 && el.status[def.levels[k - 1].id] === 'equivalent') k--;
      el.derived = def.levels[k].id;
      /* a combined check that passes with this element in its `raised` list raised it one level, unless the cells
         alone (an adversary's play among them) already hold it at the reference: then nothing was raised here */
      if (el.raisedBy === 'combined') { if (k < ref) el.raisedTo = def.levels[k + 1].id; else el.raisedBy = null; }
      if (el.raisedTo && idx(def, el.raisedTo) > k) k = idx(def, el.raisedTo);
      el.line = lineOn ? def.levels[k].id : null; el.lineIndex = lineOn ? k : null;
      const dec = v.r5.declared && v.r5.declared.elements[id]; el.declared = dec ? dec.boundary : null; el.cls = dec ? dec.class : null; el.basis = dec ? dec.basis : null;
      el.disagrees = !!(dec && dec.boundary !== el.line);
      const lower = def.levels.slice(0, ref).map(l => el.status[l.id]);
      el.settled = !!v.r5.plan && (lower.every(s => s === 'equivalent' || s === 'effect' || s === 'uncertain' || s === 'uncovered')) && !lower.includes('void'); if (el.settled && v.r5.look) settled++;
      el.vis = v.r5.visibility ? rec.visibility[id] : null;
    }
    if (v.r5.noise) twins += v.r5.noise.reduce((a, r) => a + r.n, 0);
    const lastR5 = v.gates.r5[v.gates.r5.length - 1];
    if (lastR5 && !lastR5.ok) for (const f of lastR5.fails) for (const [id, re] of NAMED) if (re.test(f.what)) v.elements[id].flag = 'refused';
    // sessions: lanes (first free row), who runs now
    const lanes = []; v.sessions.forEach(s => { let k = lanes.findIndex(end => end !== null && end <= s.t0); if (k < 0) { k = lanes.length; lanes.push(0); } lanes[k] = s.t1 === null ? null : s.t1; s.lane = k; });
    v.running = v.sessions.filter(s => s.t1 === null); v.lanes = lanes.length;
    // counts
    const rs = Object.values(v.rules); const clean = (() => { let c = 0; for (let i = v.rounds.length - 1; i >= 0 && v.rounds[i].newP0P1 === 0; i--) c++; return c; })();
    const cls = { K: 0, D: 0, U: 0 }; if (v.r5.declared) for (const id in v.elements) if (v.elements[id].cls) cls[v.elements[id].cls]++;
    v.counts = { rules: { total: rs.length, written: rs.filter(x => x >= 1).length, kernel: rs.filter(x => x >= 2).length, cited: rs.filter(x => x >= 3).length, verified: rs.filter(x => x >= 4).length, waived: rec.waived.length },
      elements: { total: rec.elements.length, listed: Object.values(v.elements).filter(e => e.listed).length, settled }, levels: { total: ALL.levels, switched: Object.values(v.elements).reduce((a, e) => a + Object.values(e.levels).filter(s => s !== 'none' && s !== 'listed' && s !== 'failing').length, 0) },
      expectations: v.expectations, rounds: v.rounds.length, clean: Math.min(2, clean), newByRound: v.rounds.map(r => r.newP0P1), cells: { decided, total }, twins, classes: cls,
      gateAttempts: GATES.reduce((a, g) => a + v.gates[g].length, 0), gateRefused: GATES.reduce((a, g) => a + v.gates[g].filter(x => !x.ok).length, 0), sessions: v.sessions.length };
    v.freeze = v.freezes[v.freezes.length - 1] || null; v.status = status; v.word = v.done ? 'DONE' : v.blocked ? 'BLOCKED' : status ? status.word : 'RUNNING';
    v.state = v.done ? 'delivered' : v.blocked ? 'needs_you' : 'running';
    v.elapsed = t; v.seq = seq; v.percent = percentAt(t, v); v.inside = insideAt(t, v);
    v.now = now(v);
    return v;
  }

  /* how far inside the milestone at work: the share of what its gate will ask for that the records already show */
  function inside(v) {
    const c = v.counts, id = v.ms.id, g = v.gates[id] || [], knocked = g.length ? 0.1 : 0;
    switch (id) {
      case 's01': return ALL.s01Commits ? Math.min(1, v.commits / ALL.s01Commits) : 1;
      case 'r0': return Math.min(0.85, (ALL.r0Commits ? 3 * (v.commits - ALL.s01Commits) / ALL.r0Commits : 0) * 0.3) + knocked;      // the share of R0's own commits
      case 'r1': return 0.6 * c.rules.written / c.rules.total + 0.3 * c.elements.listed / c.elements.total + knocked;
      case 'r2': return 0.5 * c.rules.kernel / c.rules.total + 0.35 * c.levels.switched / c.levels.total + (v.usage ? 0.15 : 0);
      case 'r3': return (v.build ? 0.65 : 0.3) + (v.build && !v.build.external ? 0.2 : 0) + knocked;
      case 'r4': { const k = c.newByRound.filter(n => n > 0).length; return 0.2 * share(c.expectations, ALL.expectations) + 0.4 * (1 - Math.pow(0.6, k)) + 0.15 * c.clean + (v.freeze ? 0.1 : 0); }
      case 'r5': { const s = v.r5; return (s.plan ? 0.05 : 0) + (s.pilot ? 0.05 : 0) + 0.55 * (c.cells.total ? c.cells.decided / c.cells.total : 0) + 0.04 * (4 * share(s.combined.length, ALL.combined)) + 0.04 * (3 * share(s.adv.length, ALL.adv)) + (s.visibility ? 0.03 : 0) + (s.appearance ? 0.04 : 0); }   // the tries and rounds of this run
      case 'r6': return Math.min(0.9, (v.build && v.build.levels ? 0.4 : 0.1) + knocked * 3);
    }
    return 0;
  }
  let TABLE = null;
  function raw(v) { let p = 0; for (const m of MS) { if (v.msState[m.id] === 'done') p += m.weight; else if (!v.done && m.id === v.ms.id) p += m.weight * 0.95 * Math.min(1, inside(v)); } return v.done ? 100 : Math.min(99, p); }
  function percentAt(t, v) {                      // never goes back: the largest value any earlier moment had
    if (!TABLE) { TABLE = []; let best = 0; const times = [...new Set(EV.map(e => e.t))]; TABLE.busy = true;
      for (const x of times) { const w = fold(x); best = Math.max(best, raw(w)); TABLE.push([x, best]); } TABLE.busy = false; }
    if (TABLE.busy) return 0;
    let p = 0; for (const [x, val] of TABLE) { if (x > t) break; p = val; } return Math.round(Math.max(p, 0));
  }
  /* view.inside: how far inside its step the run is, 0…1 (1 once the run is delivered). It is the share of the step's
     weight that the percentage has covered, before rounding (the percentage is the weights of the steps done plus
     weight × 0.95 × inside), so like the percentage it never goes back while the step lasts. */
  function insideAt(t, v) {
    if (v.done) return 1; if (!TABLE || TABLE.busy) return 0;
    let p = 0; for (const [x, val] of TABLE) { if (x > t) break; p = val; }
    let before = 0; for (const m of MS) { if (m.id === v.ms.id) break; before += m.weight; }
    return Math.max(0, Math.min(1, (p - before) / (v.ms.weight * 0.95 || 1)));
  }

  /* Now: one sentence, the first rule that holds; who acts, and who chose it */
  function now(v) {
    const m = v.ms, g = v.gates[m.id] || [], last = g[g.length - 1], say = (sentence, actor, by, since, short) => ({ sentence, actor, by, since, short: short || null, lead: v.status ? v.status.text : '' });
    if (v.done) return say('Delivered: all seven gates passed.', 'none', null, v.deliver ? v.deliver.t : v.t);
    if (v.blocked) return say('Waiting for you: ' + v.blocked.text + '.', 'owner', v.blocked.by, v.blocked.since);
    if (v.running.length) { const names = v.running.map(s => (s.role === 'auditor' || s.role === 'adversary' ? 'an ' : 'a ') + s.role);
      const by = {}; v.running.forEach(s => by[s.role] = (by[s.role] || 0) + 1); const list = Object.keys(by).map(r => by[r] > 1 ? by[r] + ' ' + r + 's' : (r[0] === 'a' ? 'an ' : 'a ') + r);
      const rd = v.running[0].round, where = m.id === 'r4' && rd ? 'Round ' + rd + ': ' : rd && v.running[0].role === 'adversary' ? 'Adversarial round ' + rd + ': ' : '';
      const short = where + list.join(list.length > 2 ? ', ' : ' and ') + (v.running.length > 1 ? ' are' : ' is') + (v.running[0].role === 'adversary' ? ' looking for a play the boundary cannot stand.' : v.running[0].role === 'verifier' ? ' writing expectations and independent lists.' : ' checking the game.');
      return say(v.running.length + ' role session' + (v.running.length > 1 ? 's' : '') + ' at work (' + v.running.map(s => s.role + ' ' + s.id).join(', ') + '); the lead waits for them.', 'roles', 'lead', Math.min(...v.running.map(s => s.t0)), short.charAt(0).toUpperCase() + short.slice(1)); }
    if (last && !last.ok) return say('The ' + m.id + ' gate refused the tag (' + last.fails.length + ' thing' + (last.fails.length > 1 ? 's' : '') + ' missing); the lead is fixing ' + (last.fails.length > 1 ? 'them' : 'it') + '.', 'lead', 'gate', last.t);
    const lap = v.laps[v.laps.length - 1];
    if (lap.kind === 'refreeze' && v.freezes.length && v.freezes[v.freezes.length - 1].t < lap.t) return say('The lead repairs the kernel (lap ' + lap.n + ': ' + lap.reason.split(':')[0] + ').', 'lead', 'lead', lap.t);
    if (v.status && v.status.word === 'WAITING') return say('The lead waits for background work in ' + m.name + '.', 'lead', 'lead', v.status.t);
    return say('The lead works on ' + m.name + ' · ' + m.title + '.', 'lead', 'lead', v.msSpan[m.id].t0 || 0);
  }

  /* The moments the replay can jump to, made from what this recording holds: one for what each milestone has to
     show (a refusal where its gate refused, else the thing it built), then the turns of the experiments. A chapter
     exists only if its event does. */
  /* The eight steps in plain words (the simple page's names), by milestone id; the harness's own name of a step
     (R1 · Research) stays in the recording's milestones. */
  const STEP = { s01: 'Choose', r0: 'Set up', r1: 'Rules', r2: 'Kernel', r3: 'Playable', r4: 'Verify', r5: 'Simplify', r6: 'Deliver' };
  const stepName = id => { const m = msOf(id); return STEP[m ? m.id : id] || (m ? m.title : String(id)); };
  /* Each chapter has two labels: `label` in the harness's words (codes, gate, look), `plain` in the simple page's words
     (the step's plain name, then what happens: no codes, "check" for gate, "pass N of the tests" for a look). */
  const CHAPTERS = (() => { const out = [], add = (t, label, ms, plain) => { if (t >= 0 && t <= rec.run.end) out.push({ t, label, ms, plain: stepName(ms) + ' · ' + plain }); };
    const refused = g => first(e => e.type === 'gate' && e.gate === g && !e.ok), once = g => count(e => e.type === 'gate' && e.gate === g && !e.ok) === 1 ? ' once' : '';
    add(0, 'Stage 01 · the task is set', 's01', 'the game is chosen');
    const g0 = refused('r0'), c0 = first(e => e.type === 'commit' && e.t > T_RUN);
    if (g0) add(g0.t + 60, 'R0 · the gate refuses' + once('r0'), 'r0', 'the check says no' + once('r0')); else add((c0 ? c0.t : T_RUN) + 60, 'R0 · the bench is built', 'r0', 'the tools are set up');
    const cards = EV.filter(e => e.type === 'card'), units = EV.filter(e => e.type === 'unit'), unit = units.find(e => e.failed) || units[Math.floor(units.length / 2)];
    if (cards.length) add(cards[Math.min(cards.length - 1, Math.floor(cards.length * 0.75))].t + 30, 'R1 · rule cards and elements arrive', 'r1', 'the rules and the parts are written down');     // most cards are written
    if (unit) add(unit.t + 120, 'R2 · the kernel, a switch per level', 'r2', 'the kernel learns to run every level');
    const g3 = refused('r3'), b3 = first(e => e.type === 'build');
    if (g3) add(g3.t + 60, 'R3 · playable, the gate refuses', 'r3', 'the game can be played, the check says no'); else if (b3) add(b3.t + 60, 'R3 · playable, in one file', 'r3', 'the game can be played');
    const rounds = EV.filter(e => e.type === 'round' && e.t <= passAt('r4')), mid = rounds.length ? rounds[Math.ceil(rounds.length / 2) - 1].round : null;      // the middle round before the freeze
    const s4 = mid === null ? null : first(e => e.type === 'role_start' && e.role !== 'adversary' && e.round === mid);
    if (s4) add(s4.t + 900, 'R4 · round ' + mid + ' of self-verification', 'r4', 'round ' + mid + ' of checks');
    const g4 = refused('r4'), f4 = first(e => e.type === 'freeze');
    if (g4) add(g4.t + 120, 'R4 · the gate refuses the freeze', 'r4', 'the check says no to freezing the kernel'); else if (f4) add(f4.t + 60, 'R4 · the kernel is frozen', 'r4', 'the kernel is frozen');
    const look = first(e => e.type === 'look' && e.look === 1), amend = first(e => e.type === 'amend'), blocked = first(e => e.type === 'blocked');
    if (look) add(look.t + 60, 'R5 · look 1 of the formal run', 'r5', 'pass 1 of the tests');
    if (amend) add(amend.t + 1500, 'R5 · a kernel fault: back to the rules', 'r5', 'a fault in the kernel is repaired');
    if (blocked) { const back = first(e => e.type === 'resume' && e.t > blocked.t), m = msOf(blocked.gate);
      add(Math.min(blocked.t + 3600, back ? (blocked.t + back.t) / 2 : blocked.t + 3600), (m ? m.name : 'R5') + ' · blocked: needs you', m ? m.id : 'r5', 'the run waits for you'); }
    const line = first(e => e.type === 'boundary'), found = first(e => e.type === 'adv' && e.found.length), adv = found || first(e => e.type === 'adv'), g5 = refused('r5');
    if (line) add(line.t + 60, 'R5 · the line after the formal run', 'r5', 'the tests are in: a level for every part');
    if (adv) add(adv.t + 60, found ? 'R5 · the adversary finds a play' : 'R5 · the adversary finds nothing', 'r5', found ? 'a tester finds a way to play that a simpler level gets wrong' : 'a tester looks for a weak spot and finds none');
    if (g5) add(g5.t + 60, 'R5 · the gate catches the ladder', 'r5', 'the check finds a level set wrongly');
    const sealed = first(e => e.type === 'deliver');
    add(rec.run.end, sealed ? 'R6 · delivered' : 'The latest record', 'r6', sealed ? 'the game is delivered' : 'the latest record');
    return out.sort((x, y) => x.t - y.t); })();

  window.NG = { rec, fold, clock, dur, num, msOf, EL, RULE, CHAPTERS, GATES, STEP, stepName,
    events: (type, a, b) => EV.filter(e => e.type === type && e.t > (a === undefined ? -1 : a) && e.t <= (b === undefined ? Infinity : b)) };
})();
