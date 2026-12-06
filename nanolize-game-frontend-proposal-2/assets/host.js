/* The frontend's side of the replay entry. The run's own page is put in a frame and told two things: `load` (a seed,
   the level of each element, a policy) and `step` (go on n steps, never more than PIECE at a time). It answers where
   it is: the step, a hash of its rule state for every step taken, what happened in words, and how it ended; or it
   says `error`. That is the whole required interface, for any game: the page draws itself; the frontend never draws
   a game. Optional, if the page says it can: `look` (show these things), `mark` (paint an element in a colour the
   frontend names), a thing alone.
   Several pages on one clock go step for step; the first step two same-seed replays' hashes differ is where they
   part. A page that does not answer in time, or says `error`, is marked failed and says so in its own box.
   NG.run · NG.has(cap) · NG.host.frame / group / parting / nextSeed / tones */
(function () {
  'use strict';
  const NG = window.NG, RUN = window.NG_RUN; NG.run = RUN; NG.has = k => !!(RUN && RUN.caps && RUN.caps[k]);
  const calm = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]calm=1/.test(location.search);
  const frames = new Set(), groups = new Set(), KERNEL = ['seed', 'levels', 'policy', 'thing'];
  const FAR = (RUN.match && RUN.match.scan) || 20000,   /* how far a replay is played through unseen, at most */
    PIECE = 1000,                                        /* the most steps asked of a page in one order */
    PATIENCE = 15000;                                    /* ms a page may take to answer one order */
  let last = 0, on = false;
  addEventListener('message', e => { const m = e.data; if (!m || m.ng !== 1 || !m.ev) return; for (const f of frames) if (f.el.contentWindow === e.source) { f.got(m); return; } });
  const url = src => RUN.base + src + (src.includes('?') ? '&' : '?') + 'embed=1';

  /* A page paints its parts in colours the frontend names: a state's name becomes that state's colour here, so no
     page carries the frontend's palette. Anything that is not a state's name is passed on as it is (a colour). */
  const TONE = { ok: '--ok', info: '--info', warn: '--warn', bad: '--bad', ink: '--ink', haze: '--render' };
  function tones(marks) { const out = {}; if (!marks) return out; const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
    for (const k in marks) { const n = TONE[marks[k]]; out[k] = n ? (v(n) || v('--ok') || '#8BE234') : marks[k]; } return out; }
  /* the seed after this one, of those the run names: a list, or a count meaning 1 … n */
  function nextSeed(seed) { const s = RUN.match && RUN.match.seeds; if (Array.isArray(s) && s.length) return s[(s.indexOf(seed) + 1) % s.length]; return seed % (s || 1) + 1; }

  /* one embedded page. o: {seed, levels, policy, thing, src (another build of the page), marks {element: state}, who [ids]} */
  function frame(box, o) {
    const el = document.createElement('iframe'); el.className = 'hs-frame'; el.title = 'The run’s own page'; el.setAttribute('scrolling', 'no'); el.setAttribute('tabindex', '-1');
    el.setAttribute('sandbox', 'allow-scripts');   /* the page runs by itself: it cannot reach this page, its storage or the network of its origin */
    if (o && o.style && o.style.tint && !o.marks) o.marks = o.style.tint;
    const f = { el, o: Object.assign({ seed: RUN.match.seed, policy: RUN.match.policy, levels: null, thing: null, src: RUN.page, marks: null, who: null }, o),
      up: false, ready: false, busy: true, failed: null, can: {}, rate: RUN.rate || 30, things: [], step: 0, of: null, hash: null, done: false, outcome: null, hooks: [], want: null, onStep: null, onFail: null, lost: 0, timer: 0 };
    const send = m => { if (el.contentWindow) el.contentWindow.postMessage(Object.assign({ ng: 1 }, m), '*'); };
    /* an order is answered in time, or the page has failed: it says so in its box and everything waiting on it goes on */
    const fail = text => { if (f.failed) return; clearTimeout(f.timer); f.failed = text + (f.step ? ' (at step ' + f.step + ')' : ''); f.ready = false; f.busy = true;
      const note = document.createElement('div'); note.className = 'hs-fail'; note.setAttribute('role', 'status'); note.textContent = 'The run’s page cannot be played here: ' + f.failed + '.';
      note.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;padding:14px;text-align:center;font:13px/1.5 var(--sans, sans-serif);color:var(--ink-2, #B5BBC1);background:var(--bg, #050607)';
      if (el.parentNode) el.parentNode.append(note);
      const w = f.want; f.want = null; if (w) w(null); const hs = f.hooks; f.hooks = []; hs.forEach(h => h(f)); if (f.onFail) f.onFail(f); };
    const arm = why => { clearTimeout(f.timer); f.timer = setTimeout(() => fail(why + ' within ' + PATIENCE / 1000 + ' s'), PATIENCE); };
    const load = () => { f.ready = false; f.busy = true; f.done = false; f.outcome = null; arm('it did not start the replay'); send({ cmd: 'load', seed: f.o.seed, levels: f.o.levels || {}, policy: f.o.policy, thing: f.o.thing || undefined }); };
    const dress = () => { if (f.can.mark) send({ cmd: 'mark', elements: tones(f.o.marks) }); if (f.can.look) send({ cmd: 'look', who: f.o.who || null }); };
    f.got = m => {
      if (m.ev === 'error') { fail('it reported “' + String(m.text || 'an error').slice(0, 160) + '”'); return; }
      if (f.failed) return;
      if (m.ev === 'hello') { clearTimeout(f.timer); f.up = true; f.protocol = m.protocol || 1; (m.can || []).forEach(k => { f.can[k] = true; }); if (m.rate) f.rate = m.rate; f.things = m.things || []; load(); return; }
      if (m.ev !== 'at') return; clearTimeout(f.timer);
      f.step = f.tick = m.step; f.hash = m.hash !== undefined ? m.hash : m.hashes && m.hashes.length ? m.hashes[m.hashes.length - 1] : f.hash; f.done = !!m.done; if (m.of !== undefined) f.of = f.limit = m.of; if (m.outcome) f.outcome = m.outcome;
      if (m.step === 0 && !f.ready) dress();
      f.ready = true; f.busy = false; const w = f.want; f.want = null; if (w) w(m); else { if (f.onStep) f.onStep(f, m); if (f.onTick) f.onTick(f, m); } const hs = f.hooks; f.hooks = []; hs.forEach(h => h(f)); };
    f.when = () => new Promise(res => { if (f.failed || (f.ready && !f.busy)) res(f); else f.hooks.push(res); });
    /* one thing at a time: what is asked of a page is done in the order it was asked */
    let chain = Promise.resolve(); const q = fn => { const p = chain.then(fn, fn); chain = p.then(() => 0, () => 0); return p; };
    const ask = m => new Promise(res => { f.busy = true; f.want = res; arm('it did not answer'); send(m); });
    const stub = () => ({ step: f.step, hash: f.hash, hashes: [], events: [], done: f.done, outcome: f.outcome, failed: f.failed });
    /* n steps on, in pieces a page answers quickly; only the last piece is drawn. Resolves with one answer for all of it. */
    const go = (n, draw) => f.when().then(async () => { let left = n, out = null, hashes = [], events = [];
      while (left > 0 && !f.failed && !f.done) { const k = Math.min(left, PIECE), m = await ask({ cmd: 'step', n: k, draw: draw !== false && left <= PIECE }); if (!m) break;
        if (m.hashes) hashes = hashes.concat(m.hashes); if (m.events) events = events.concat(m.events); out = m; left -= k; if (left > 0) await new Promise(r => setTimeout(r, 0)); }
      return out ? Object.assign({}, out, { hashes, events, failed: f.failed }) : stub(); });
    const reload = () => new Promise(res => { if (f.failed) return res(f); f.hooks.push(res); if (f.up) load(); });
    /* go on n steps; resolves with the page's answer {step, hash, hashes, done, outcome, events} */
    f.go = (n, draw) => q(() => go(n, draw));
    /* show step t of the loaded replay (from its start when t lies behind) */
    f.seek = t => q(() => f.when().then(() => f.failed ? null : t < f.step ? reload().then(() => t > 0 ? go(t) : null) : t > f.step ? go(t - f.step) : null));
    /* play the loaded replay through without drawing: every step's hash, every event, the end (asked twice, played once).
       The frame is left where the play-through stopped. `ticks` is how far it got; `done` whether that was the end. */
    let memo = null;
    f.scan = to => { const key = JSON.stringify([f.o.seed, f.o.levels, f.o.policy, f.o.src, to || 0]); if (memo && memo.key === key) return memo.p;
      const p = q(() => f.when().then(() => !f.failed && f.step > 0 ? reload() : null).then(() => go(to || FAR, false)).then(m => ({ hashes: m.hashes || [], events: m.events || [], outcome: m.outcome || null, ticks: m.step, done: !!m.done, failed: f.failed }))); memo = { key, p }; return p; };
    f.advance = n => { if (!f.ready || f.busy || f.done || f.failed) return; f.busy = true; arm('it did not answer'); send({ cmd: 'step', n: Math.min(n, PIECE), draw: true }); };
    /* change what is played. A kernel option restarts the replay (keep: go back to the step it was at) */
    f.set = (p, keep) => { if (f.failed) return; let re = false, src = false; if (p.style) { if ('tint' in p.style) p.marks = p.style.tint; delete p.style; }
      for (const k in p) { if (KERNEL.includes(k) && JSON.stringify(p[k]) !== JSON.stringify(f.o[k])) re = true; if (k === 'src' && p[k] !== f.o.src) src = true; f.o[k] = p[k]; }
      if (src) { f.up = false; f.ready = false; f.busy = true; clearTimeout(f.timer); el.src = url(f.o.src); } else if (f.up) { if (re) { const t = keep ? f.step : 0; q(() => reload().then(() => t ? go(t) : null)); } else if ('marks' in p || 'who' in p) dress(); } };
    /* a page that has loaded says hello at once; one that does not has no replay entry (a frame not yet in the document has not loaded) */
    el.addEventListener('load', () => { if (!f.up && !f.failed) arm('it loaded but did not say hello'); });
    frames.add(f); box.append(el); el.src = url(f.o.src); return f;
  }

  /* one clock for several pages. o: {speed (steps a second; default twice the page's own rate), from, to, loop, hold (ms the end is held), next(group) before each restart, still (the step shown when motion is reduced)} */
  const io = window.IntersectionObserver ? new IntersectionObserver(es => es.forEach(e => { if (e.target._grp) e.target._grp.vis = e.isIntersecting; }), { rootMargin: '60px' }) : null;
  function group(fs, o) { const g = { fs, o: Object.assign({ speed: null, from: 0, to: null, loop: true, hold: 1400 }, o), acc: 0, wait: 0, vis: true, paused: false, at: -1, stilled: false, lost: 0 };
    g.restart = () => { g.wait = 0; g.acc = 0; g.stilled = false; g.at = -1; };
    g.set = p => { Object.assign(g.o, p); g.restart(); };
    fs[0].el._grp = g; if (io) io.observe(fs[0].el); groups.add(g); if (!on) { on = true; requestAnimationFrame(t => { last = t; loop(t); }); } return g; }
  function loop(now) { requestAnimationFrame(loop); if (now - last < 30) return; const dt = Math.min(80, now - last); last = now; if (document.hidden) return;
    for (const f of frames) { if (f.el.isConnected) { f.seen = true; f.lost = 0; } else if (f.seen && ++f.lost > 90) { clearTimeout(f.timer); frames.delete(f); } }
    for (const g of groups) { const fs = g.fs; if (!fs[0].el.isConnected) { if (g.seen && ++g.lost > 90) groups.delete(g); continue; } g.seen = true; g.lost = 0;
      if (!g.vis || fs.some(f => !f.ready || f.busy)) continue;
      const end = g.o.to === null || g.o.to === undefined ? null : g.o.to, rate = fs[0].rate;
      /* held still (reduced motion, or paused before it ever played): one step worth showing */
      if (calm() || g.paused) { if (!g.stilled && (calm() || g.at < 0)) { g.stilled = true; const t = g.o.still !== undefined ? g.o.still : end !== null ? Math.round(g.o.from + (end - g.o.from) * .62) : RUN.match.poster || rate * 40; g.at = t; fs.forEach(f => f.seek(t)); } continue; }
      if (g.at < 0) { g.at = g.o.from; if (fs.some(f => f.step !== g.o.from)) { fs.forEach(f => f.seek(g.o.from)); continue; } }
      if (fs.every(f => f.done || (end !== null && f.step >= end))) { g.wait += dt; if (g.o.loop && g.wait > g.o.hold) { if (g.o.next) g.o.next(g); g.restart(); } continue; }
      g.acc += dt * (g.o.speed || rate * 2) / 1000; const n = Math.floor(g.acc); if (n < 1) continue; g.acc -= n;
      fs.forEach(f => { if (!f.done && (end === null || f.step < end)) f.advance(end === null ? n : Math.min(n, end - f.step)); }); } }

  /* Two replays of one seed: the first step their rule states differ (`tick`; null when none was found in the `upto`
     steps compared — `whole` says whether that was both replays to their end), both ends, both scores (every event),
     and who is in the first events that differ (for `look`). `failed` is a sentence when a page stopped answering. */
  const same = (a, b) => a.step === b.step && a.kind === b.kind && a.text === b.text;
  function parting(a, b, to) { return Promise.all([a.scan(to), b.scan(to)]).then(([x, y]) => { const n = Math.min(x.hashes.length, y.hashes.length), failed = x.failed || y.failed || null; let t = null;
    for (let i = 0; i < n; i++) if (x.hashes[i] !== y.hashes[i]) { t = i + 1; break; } if (t === null && !failed && x.hashes.length !== y.hashes.length) t = n + 1;
    const who = {}; if (t !== null) { const near = ev => ev.filter(e => e.step >= t && e.step <= t + (a.rate || 30)), ex = near(x.events), ey = near(y.events);
      ex.filter(e => !ey.some(o => same(e, o))).concat(ey.filter(e => !ex.some(o => same(e, o)))).slice(0, 4).forEach(e => (e.who || []).forEach(id => { who[id] = 1; })); }
    return { tick: t, upto: n, whole: !failed && x.done && y.done, a: x, b: y, who: Object.keys(who), failed }; }); }

  NG.host = { frame, group, parting, calm, same, tones, nextSeed, PIECE };
})();
