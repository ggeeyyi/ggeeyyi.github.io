/* The frontend's side of the replay entry. The run's own page is put in a frame and told two things: `load` (a seed,
   the level of each element, a policy) and `step` (go on n steps, never more than PIECE at a time). It answers where
   it is: the step, a hash of its rule state for every step taken, what happened in words, and how it ended; or it
   says `error`. That is the whole required interface, for any game: the page draws itself; the frontend never draws
   a game. Optional, if the page says it can: `look` (show these things), `mark` (paint an element in a colour the
   frontend names), a thing alone, and `from` (start the replay as the reference replay of the seed stood after a
   step, so that a long match need not be played from its first step to be looked at in its middle).
   Several pages on one clock go step for step; the first step two same-seed replays' hashes differ is where they
   part. A page that does not answer in time, or says `error`, is marked failed and says so in its own box.
   NG.run · NG.has(cap) · NG.host.frame / group / parting / nextSeed / tones / starts */
(function () {
  'use strict';
  const NG = window.NG, RUN = window.NG_RUN; NG.run = RUN; NG.has = k => !!(RUN && RUN.caps && RUN.caps[k]);
  const calm = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]calm=1/.test(location.search);
  const frames = new Set(), groups = new Set(), KERNEL = ['seed', 'levels', 'policy', 'thing', 'from'];
  const FAR = (RUN.match && RUN.match.scan) || 20000,   /* how far a replay is played through unseen, at most */
    PIECE = 1000,                                        /* the most steps asked of a page in one order */
    PATIENCE = 15000;                                    /* ms a page may take to answer one order (a `load` with `from`: as much for every PIECE steps it has to pass) */
  /* ?cannot=from,look: the page is taken to have said less in `can` (how the prototype shows a page without an optional part) */
  const CANNOT = ((location.search.match(/[?&]cannot=([\w,]+)/) || [])[1] || '').split(',');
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
  /* the starting points the run names (match.starts): [{step, name}], in the run's own words */
  function starts() { const s = RUN.match && RUN.match.starts; return Array.isArray(s) ? s.filter(x => x && x.step > 0 && x.name) : []; }

  /* one embedded page. o: {seed, levels, policy, thing, from (a step, or {step}: start as the reference replay stood after it),
     src (another build of the page), marks {element: state}, who [ids]}.
     What a view can read: step, since (the step the loaded replay started from: 0, or what `from` gave), fromIgnored
     (`from` was asked of a page that cannot: the replay starts at step 0), fromRefused ({step, text}: the page said
     `error` to that `from`, so the replay starts at step 0), can, rate, aspect (if `hello` gave one), of, done,
     outcome, failed. */
  function frame(box, o) {
    const el = document.createElement('iframe'); el.className = 'hs-frame'; el.title = 'The run’s own page'; el.setAttribute('scrolling', 'no'); el.setAttribute('tabindex', '-1');
    el.setAttribute('sandbox', 'allow-scripts');   /* the page runs by itself: it cannot reach this page, its storage or the network of its origin */
    if (o && o.style && o.style.tint && !o.marks) o.marks = o.style.tint;
    const f = { el, o: Object.assign({ seed: RUN.match.seed, policy: RUN.match.policy, levels: null, thing: null, from: null, src: RUN.page, marks: null, who: null }, o),
      up: false, ready: false, busy: true, failed: null, can: {}, rate: RUN.rate || 30, aspect: null, things: [], step: 0, shown: 0, since: 0, fromIgnored: false, fromRefused: null, of: null, hash: null, done: false, outcome: null, hooks: [], want: null, onStep: null, onFail: null, lost: 0, timer: 0 };
    let drawn = true;                                    /* whether the last `step` asked was to be drawn */
    let loading = false, sent = 0, owed = 0, skip = 0;   /* a `load` awaits its answer (and the step its `from` named) · `step` orders that await theirs · answers still to come for what was asked before the last `load` */
    const send = m => { if (el.contentWindow) el.contentWindow.postMessage(Object.assign({ ng: 1 }, m), '*'); };
    /* an order is answered in time, or the page has failed: it says so in its box and everything waiting on it goes on */
    const fail = text => { if (f.failed) return; clearTimeout(f.timer); f.failed = text + (f.step ? ' (at step ' + f.step + ')' : ''); f.ready = false; f.busy = true;
      const note = document.createElement('div'); note.className = 'hs-fail'; note.setAttribute('role', 'status'); note.textContent = 'The run’s page cannot be played here: ' + f.failed + '.';
      note.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;padding:14px;text-align:center;font:13px/1.5 var(--sans, sans-serif);color:var(--ink-2, #B5BBC1);background:var(--bg, #050607)';
      if (el.parentNode) el.parentNode.append(note);
      const w = f.want; f.want = null; if (w) w(null); const hs = f.hooks; f.hooks = []; hs.forEach(h => h(f)); if (f.onFail) f.onFail(f); };
    const arm = (why, k) => { const ms = PATIENCE * (k || 1); clearTimeout(f.timer); f.timer = setTimeout(() => fail(why + ' within ' + ms / 1000 + ' s'), ms); };
    /* the step this replay is asked to start from: 0, or the `from` option */
    const asked = () => { const s = f.o.from, n = s && typeof s === 'object' ? s.step : s; return n > 0 ? Math.floor(n) : 0; };
    /* start the replay. With `from`, a page that can gets to that step by itself and may take PATIENCE for every PIECE
       steps it has to pass; a page that cannot is not told, starts at step 0, and the frame says so (fromIgnored) */
    const load = () => { const n = asked(), from = n && f.can.from ? { step: n } : undefined; f.fromIgnored = n > 0 && !from; skip += owed + (loading ? 1 : 0); owed = 0; loading = true; sent = from ? n : 0;   /* what was asked before this `load` is no longer waited for */
      f.ready = false; f.busy = true; f.done = false; f.outcome = null; arm('it did not start the replay', from ? Math.ceil(n / PIECE) : 1);
      send({ cmd: 'load', seed: f.o.seed, levels: f.o.levels || {}, policy: f.o.policy, thing: f.o.thing || undefined, from }); };
    const dress = () => { if (f.can.mark) send({ cmd: 'mark', elements: tones(f.o.marks) }); if (f.can.look) send({ cmd: 'look', who: f.o.who || null }); };
    f.got = m => {
      if (f.failed) return;
      if (m.ev === 'hello') { clearTimeout(f.timer); f.up = true; f.protocol = m.protocol || 1; f.can = {}; (m.can || []).forEach(k => { if (CANNOT.indexOf(k) < 0) f.can[k] = true; }); if (m.rate) f.rate = m.rate; if (m.aspect > 0) f.aspect = m.aspect; f.things = m.things || []; owed = skip = 0; loading = false; load(); return; }
      if (m.ev !== 'at' && m.ev !== 'error') return;
      if (skip > 0) { skip--; return; }               /* the answer to an order given before the replay was started again: not this replay's */
      if (m.ev === 'error') {
        /* a page that cannot start a replay at the step asked for (its reference replay is over before it) says
           `error`: the replay is started at step 0 instead, and the frame says so (fromRefused). Any other order
           that is answered with `error` ends the frame: it shows the page's words and asks nothing more. */
        if (loading && sent) { f.fromRefused = { step: sent, text: String(m.text || '').slice(0, 160) }; f.o.from = null; loading = false; load(); return; }
        fail('it reported “' + String(m.text || 'an error').slice(0, 160) + '”'); return; }
      clearTimeout(f.timer);
      /* the answer to `load`: where the replay starts (m.loaded tells a view so) */
      const fresh = loading; if (fresh) { loading = false; f.since = asked() && f.can.from ? m.step : 0; m.loaded = true; } else if (owed > 0) owed--;
      if (fresh || drawn) f.shown = m.step;            /* the step the page's picture shows: a `load` draws, a `step` unless told not to */
      f.step = f.tick = m.step; f.hash = m.hash !== undefined ? m.hash : m.hashes && m.hashes.length ? m.hashes[m.hashes.length - 1] : fresh ? null : f.hash; f.done = !!m.done; if (m.of !== undefined) f.of = f.limit = m.of; if (m.outcome) f.outcome = m.outcome;
      if (fresh) dress();
      f.ready = true; f.busy = false; const w = f.want; f.want = null; if (w) w(m); else { if (f.onStep) f.onStep(f, m); if (f.onTick) f.onTick(f, m); } const hs = f.hooks; f.hooks = []; hs.forEach(h => h(f)); };
    f.when = () => new Promise(res => { if (f.failed || (f.ready && !f.busy)) res(f); else f.hooks.push(res); });
    /* one thing at a time: what is asked of a page is done in the order it was asked (and while something asked is
       still under way, a clock does not step the page in between its pieces: f.queued) */
    let chain = Promise.resolve(); f.queued = 0; const q = fn => { f.queued++; const p = chain.then(fn, fn), end = () => { f.queued--; }; chain = p.then(end, end); return p; };
    const ask = m => new Promise(res => { f.busy = true; f.want = res; owed++; drawn = m.draw !== false; arm('it did not answer'); send(m); });
    const stub = () => ({ step: f.step, hash: f.hash, hashes: [], events: [], done: f.done, outcome: f.outcome, failed: f.failed });
    /* n steps on, in pieces a page answers quickly; only the last piece is drawn. Resolves with one answer for all of it. */
    const go = (n, draw) => f.when().then(async () => { let left = n, out = null, hashes = [], events = [];
      while (left > 0 && !f.failed && !f.done) { const k = Math.min(left, PIECE), m = await ask({ cmd: 'step', n: k, draw: draw !== false && left <= PIECE }); if (!m) break;
        if (m.hashes) hashes = hashes.concat(m.hashes); if (m.events) events = events.concat(m.events); out = m; left -= k; if (left > 0) await new Promise(r => setTimeout(r, 0)); }
      return out ? Object.assign({}, out, { hashes, events, failed: f.failed }) : stub(); });
    const reload = () => new Promise(res => { if (f.failed) return res(f); f.hooks.push(res); if (f.up) load(); });
    /* go on n steps; resolves with the page's answer {step, hash, hashes, done, outcome, events} */
    f.go = (n, draw) => q(() => go(n, draw));
    /* back to where the loaded replay starts (step 0, or `from`) */
    f.rewind = () => q(() => f.when().then(() => !f.failed && f.step > f.since ? reload() : null));
    /* show step t of the loaded replay. A step behind the one shown is reached by starting the replay again; a step
       behind the replay's own start (`from`) by starting it again without `from`: the frame then plays from step 0 */
    f.seek = t => q(() => f.when().then(() => { if (f.failed) return null; if (t < f.since) f.o.from = null;
      return t < f.step ? reload().then(() => t > f.since ? go(t - f.since) : null) : t > f.step ? go(t - f.step) : null; })
      /* the step is to be seen: a page left there by steps it was told not to draw (a play-through) is asked to draw it (a `step` of no steps) */
      .then(m => !f.failed && f.up && f.shown !== f.step ? ask({ cmd: 'step', n: 0, draw: true }).then(() => m) : m));
    /* play the loaded replay through without drawing, from where it starts: every step's hash, every event, the end
       (asked twice, played once). The frame is left where the play-through stopped. `since` is the step it started
       from (hashes[i] is the state after step since + i + 1), `ticks` how far it got, `done` whether that was the end. */
    let memo = null;
    f.scan = to => { const key = JSON.stringify([f.o.seed, f.o.levels, f.o.policy, f.o.src, asked(), to || 0]); if (memo && memo.key === key) return memo.p;
      const p = q(() => f.when().then(() => !f.failed && f.step > f.since ? reload() : null).then(() => go(to || FAR, false)).then(m => ({ hashes: m.hashes || [], events: m.events || [], outcome: m.outcome || null, since: f.since, ticks: m.step, done: !!m.done, failed: f.failed }))); memo = { key, p }; return p; };
    f.advance = n => { if (!f.ready || f.busy || f.done || f.failed || f.queued) return; f.busy = true; owed++; drawn = true; arm('it did not answer'); send({ cmd: 'step', n: Math.min(n, PIECE), draw: true }); };
    /* change what is played. A kernel option (a seed, levels, a policy, `from`) restarts the replay (keep: go back to the step it was at) */
    f.set = (p, keep) => { if (f.failed) return; let re = false, src = false; if (p.style) { if ('tint' in p.style) p.marks = p.style.tint; delete p.style; } if ('from' in p) f.fromRefused = null;
      for (const k in p) { if (KERNEL.includes(k) && JSON.stringify(p[k]) !== JSON.stringify(f.o[k])) re = true; if (k === 'src' && p[k] !== f.o.src) src = true; f.o[k] = p[k]; }
      if (src) { f.up = false; f.ready = false; f.busy = true; clearTimeout(f.timer); el.src = url(f.o.src); } else if (f.up) { if (re) { const t = keep ? f.step : 0; q(() => reload().then(() => t > f.since ? go(t - f.since) : null)); } else if ('marks' in p || 'who' in p) dress(); } };
    /* a page that has loaded says hello at once; one that does not has no replay entry (a frame not yet in the document has not loaded) */
    el.addEventListener('load', () => { if (!f.up && !f.failed) arm('it loaded but did not say hello'); });
    frames.add(f); box.append(el); el.src = url(f.o.src); return f;
  }

  /* one clock for several pages. o: {speed (steps a second; default twice the page's own rate), from, to, loop, hold (ms the end is held), next(group) before each restart, still (the step shown when motion is reduced)}.
     The clock never goes behind the step its pages' replays start from (a frame's `from`): it begins there. */
  const io = window.IntersectionObserver ? new IntersectionObserver(es => es.forEach(e => { if (e.target._grp) e.target._grp.vis = e.isIntersecting; }), { rootMargin: '60px' }) : null;
  function group(fs, o) { const g = { fs, o: Object.assign({ speed: null, from: 0, to: null, loop: true, hold: 1400 }, o), acc: 0, wait: 0, vis: true, paused: false, at: -1, stilled: false, lost: 0 };
    g.restart = () => { g.wait = 0; g.acc = 0; g.stilled = false; g.at = -1; };
    g.set = p => { Object.assign(g.o, p); g.restart(); };
    fs[0].el._grp = g; if (io) io.observe(fs[0].el); groups.add(g); if (!on) { on = true; requestAnimationFrame(t => { last = t; loop(t); }); } return g; }
  function loop(now) { requestAnimationFrame(loop); if (now - last < 30) return; const dt = Math.min(80, now - last); last = now; if (document.hidden) return;
    for (const f of frames) { if (f.el.isConnected) { f.seen = true; f.lost = 0; } else if (f.seen && ++f.lost > 90) { clearTimeout(f.timer); frames.delete(f); } }
    for (const g of groups) { const fs = g.fs; if (!fs[0].el.isConnected) { if (g.seen && ++g.lost > 90) groups.delete(g); continue; } g.seen = true; g.lost = 0;
      if (!g.vis || fs.some(f => !f.ready || f.busy || f.queued)) continue;
      const end = g.o.to === null || g.o.to === undefined ? null : g.o.to, rate = fs[0].rate, since = Math.max.apply(null, fs.map(f => f.since || 0)), from = Math.max(g.o.from, since);
      /* held still (reduced motion, or paused before it ever played): one step worth showing */
      if (calm() || g.paused) { if (!g.stilled && (calm() || g.at < 0)) { g.stilled = true; const t = Math.max(since, g.o.still !== undefined ? g.o.still : end !== null ? Math.round(g.o.from + (end - g.o.from) * .62) : since + (RUN.match.poster || rate * 40)); g.at = t; fs.forEach(f => f.seek(t)); } continue; }
      if (g.at < 0) { g.at = from; if (fs.some(f => f.step !== from)) { fs.forEach(f => f.seek(from)); continue; } }
      if (fs.every(f => f.done || (end !== null && f.step >= end))) { g.wait += dt; if (g.o.loop && g.wait > g.o.hold) { if (g.o.next) g.o.next(g); g.restart(); } continue; }
      g.acc += dt * (g.o.speed || rate * 2) / 1000; const n = Math.floor(g.acc); if (n < 1) continue; g.acc -= n;
      fs.forEach(f => { if (!f.done && (end === null || f.step < end)) f.advance(end === null ? n : Math.min(n, end - f.step)); }); } }

  /* Two replays of one seed: the first step their rule states differ (`tick`; null when none was found in the `upto`
     steps compared after step `since`, the step both replays started from — `whole` says whether that was both
     replays to their end), both ends, both scores (every event), and who is in the first events that differ (for
     `look`). `failed` is a sentence when a page stopped answering. */
  const same = (a, b) => a.step === b.step && a.kind === b.kind && a.text === b.text;
  function parting(a, b, to) { return Promise.all([a.scan(to), b.scan(to)]).then(([x, y]) => { const sx = x.since || 0, sy = y.since || 0, since = Math.max(sx, sy), end = Math.min(sx + x.hashes.length, sy + y.hashes.length), failed = x.failed || y.failed || null; let t = null;
    for (let s = since + 1; s <= end; s++) if (x.hashes[s - sx - 1] !== y.hashes[s - sy - 1]) { t = s; break; } if (t === null && !failed && sx + x.hashes.length !== sy + y.hashes.length) t = end + 1;
    const who = {}; if (t !== null) { const near = ev => ev.filter(e => e.step >= t && e.step <= t + (a.rate || 30)), ex = near(x.events), ey = near(y.events);
      ex.filter(e => !ey.some(o => same(e, o))).concat(ey.filter(e => !ex.some(o => same(e, o)))).slice(0, 4).forEach(e => (e.who || []).forEach(id => { who[id] = 1; })); }
    return { tick: t, upto: Math.max(0, end - since), since, whole: !failed && x.done && y.done, a: x, b: y, who: Object.keys(who), failed }; }); }

  NG.host = { frame, group, parting, calm, same, tones, nextSeed, starts, PIECE };
})();
