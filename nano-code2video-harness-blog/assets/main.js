/* Page behaviour: figure intros, the harness you can break (Fig. 3), the ballot (Fig. 6). */
(() => {
'use strict';
const {calm, $, $$, zh, both, word, attrs, redraws} = window.figs;
document.documentElement.classList.add('js');

/* ---------- two figures and the roadmap brighten step by step as they enter; nothing is ever missing ---------- */
if (!calm && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('play'); } }), {rootMargin: '0px 0px -96px 0px'});
  $$('#fig-1, #fig-4, .road article').forEach(f => { if (f.getBoundingClientRect().top > innerHeight) { f.classList.add('arm'); io.observe(f); } });
}

/* ---------- Fig. 6: a vote between a picture and itself ---------- */
(() => {
  const box = $('#ballot');
  if (!box) return;
  const btns = $$('.ans-b button', box), said = $('.said', box);
  const LINE = {left: 'You named the left side. Both are the same file.', right: 'You named the right side. Both are the same file.', tie: 'A tie, and rightly so. Both are the same file.'};
  /* an invisible copy with the longest line of each language keeps the room, so that nothing moves when an answer comes */
  const room = $('.answer', box).cloneNode(true);
  room.classList.add('room'); room.removeAttribute('aria-live'); room.setAttribute('aria-hidden', 'true');
  $('.said', room).innerHTML = both(LINE.right); $('.after', box).append(room);
  let mine = btns[0];
  btns.forEach(b => {
    b.setAttribute('aria-pressed', 'false');
    b.onclick = () => {
      if (box.classList.contains('told')) return;
      mine = b;
      btns.forEach(o => { o.setAttribute('aria-pressed', String(o === b)); o.setAttribute('aria-disabled', 'true'); });
      said.innerHTML = both(LINE[b.dataset.a]); box.classList.add('told');
    };
  });
  $('.again', box).onclick = () => { box.classList.remove('told'); btns.forEach(o => { o.setAttribute('aria-pressed', 'false'); o.removeAttribute('aria-disabled'); }); mine.focus({preventScroll: true}); };
})();

/* ---------- Fig. 10: all seven frames at once, for hands without a pointer ---------- */
(() => {
  const btn = $('#seven-toggle'), all = $('#d-seven');
  if (btn) btn.onclick = () => { const on = all.classList.toggle('open'); btn.setAttribute('aria-pressed', on); btn.innerHTML = both(on ? 'Show the sessions' : 'Show the frames'); };
})();

/* ---------- where am I ---------- */
if ('IntersectionObserver' in window) {
  const links = $$('nav a'), io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.hash === '#' + e.target.id)); }), {rootMargin: '-30% 0px -65% 0px'});
  $$('.hero,.sec').forEach(s => io.observe(s));
}

/* ---------- Fig. 3: the harness, running ---------- */
(() => {
  const P = $('#hz');
  if (!P) return;
  const btnNode = $('[data-do=node]', P), btnSched = $('[data-do=sched]', P);
  if (calm || !('IntersectionObserver' in window) || !Element.prototype.animate) { $('.btns', P).hidden = true; return; }
  const layer = $('.hz-tokens', P), say = $('.say', P), sched = $('[data-at=sched]', P), supply = $('[data-at=supply]', P), term = $('.term', P);
  const bin = Object.fromEntries(['tasks', 'hand', 'ballots', 'frames'].map(n => [n, $(`[data-at=${n}] .bin`, P)]));
  const nodes = $$('.node', P).map(el => ({el, up: true, only: el.classList.contains('only'), st: $('.st', el), name: $('.st', el).innerHTML,
    boxes: $$('.box', el).map(b => ({el: b, bar: $('u', b), job: null})), gpus: $$('.g', el).map(g => ({el: g, job: null}))}));
  let T = 0, last = 0, on = false, started = false, paused = false, fast = false, up = true, nTerm = 1, slots = {}, timers = [], queue = [], hold = 0;

  /* where things are, relative to the panel; measured once per layout */
  let box = new Map();
  const rect = el => { let r = box.get(el); if (!r) { const p = P.getBoundingClientRect(), q = el.getBoundingClientRect(); box.set(el, r = {x: q.left - p.left, y: q.top - p.top, w: q.width, h: q.height}); } return r; };
  const mid = el => { const r = rect(el); return [r.x + r.w / 2 - 4, r.y + r.h / 2 - 5]; };
  const spot = p => { const r = rect(bin[p.name]), per = Math.max(4, Math.floor((r.w + 5) / 13)); return [r.x + p.i % per * 13, r.y + Math.floor(p.i / per) * 15]; };
  const place = (name, k) => { const s = slots[name] = slots[name] || []; let i = s.findIndex(q => !q); if (i < 0) i = s.length; s[i] = k; return k.p = {i, name}; };
  const free = k => { if (k.p) slots[k.p.name][k.p.i] = null; k.p = null; };
  const after = (ms, fn) => { const o = {at: T + ms, fn}; timers.push(o); return o; };
  const css = k => `translate(${k.x}px,${k.y}px)`;
  const go = (k, to, ms = 640) => { const f = css(k); [k.x, k.y] = to; k.e.style.transform = css(k); if (!fast) k.e.animate([{transform: f}, {transform: css(k)}], {duration: ms, easing: 'cubic-bezier(.45,0,.2,1)'}); };
  const clock = (b, ms, gone = 0) => { b.job.clock = b.bar.animate([{transform: 'scaleX(1)'}, {transform: 'scaleX(0)'}], {duration: ms}); b.job.clock.currentTime = gone; };
  const token = (kind, line) => { const e = document.createElement('i'); e.className = 'tok ' + kind; layer.append(e); const r = rect(sched), x = r.x + r.w * .42, y = r.y + r.h - 5, k = {e, kind, line, x, y, fam: Math.random() < (kind === 'judge' ? .6 : .8) ? 'codex' : 'claude'}; e.style.transform = css(k); return k; };
  const tell = (s, ms = 0) => { if (!ms && T < hold) return; say.innerHTML = both(s); if (ms) hold = T + ms; };

  const KIND = {
    make: {to: 'hand', say: 'The scheduler writes one task per work package. Nodes claim them.'},
    judge: {to: 'ballots', say: 'Versions compete. Fresh sessions look at the pictures and vote.'},
    chunk: {to: 'frames', say: 'The choice is made. Every free GPU claims frames to render.'}};
  /* three lines of work, out of step with each other, share the folder and the nodes */
  const LINES = [[['make', 7], ['judge', 9], ['chunk', 24]], [['make', 7], ['judge', 6]], [['make', 7], ['judge', 6]]].map((steps, i) => ({steps, at: -1, talks: !i}));
  const toQueue = (k, ms) => { place('tasks', k); go(k, spot(k.p), ms); k.ready = T + (ms || 640) * .8; queue.push(k); };
  const next = L => {
    L.at = (L.at + 1) % L.steps.length;
    const [kind, n] = L.steps[L.at], f = KIND[kind];
    L.wait = n; L.got = [];
    if (L.talks) tell(f.say);
    /* files stay in the folder; the last round of the same kind makes room for this one */
    (slots[f.to] || []).forEach(k => { if (!k || k.line !== L || !k.read) return; free(k); k.e.style.opacity = 0; after(600, () => k.e.remove()); });
    const emit = i => { if (!up) return after(200, () => emit(i)); toQueue(token(kind, L)); if (i + 1 < n) after(kind === 'chunk' ? 60 : 130, () => emit(i + 1)); };
    after(250, () => emit(0));
  };
  const deliver = k => { k.e.style.opacity = ''; place(KIND[k.kind].to, k); go(k, spot(k.p)); after(640, () => k.line.got.push(k)); };
  const collect = L => {
    L.wait = 0;
    sched.classList.add('hit');
    L.got.forEach((k, i) => after(i * 45, () => { k.read = true; k.e.classList.add('read'); }));
    after(900, () => { sched.classList.remove('hit'); next(L); });
  };
  const claim = (b, k) => {
    queue.splice(queue.indexOf(k), 1); free(k); b.job = k;
    go(k, mid(b.el), 520);
    k.t = after(500, () => {
      k.ms = k.kind === 'chunk' ? 900 + Math.random() * 1000 : k.kind === 'judge' ? 1000 + Math.random() * 700 : 2600 + Math.random() * 2600; k.from = T;
      k.e.style.opacity = 0;
      if (k.kind === 'chunk') b.el.classList.add('on');
      else { b.el.className = `box on ${k.fam}${k.kind === 'judge' ? ' ring' : ''}`; if (!fast) clock(b, k.ms); }
      k.t = after(k.ms, () => { b.job = null; b.el.classList.remove('on'); deliver(k); });
    });
  };
  const step = () => {
    timers.sort((a, b) => a.at - b.at);
    while (timers.length && timers[0].at <= T) { const o = timers.shift(); if (!o.dead) o.fn(); }
    const live = nodes.filter(n => n.up);
    let taken = false;
    for (const k of queue.slice()) {
      if (k.ready > T || (taken && k.kind !== 'chunk')) continue;
      const seats = [];
      live.forEach(n => (k.kind === 'chunk' ? n.gpus : n.boxes).forEach(b => b.job || seats.push(b)));
      if (!seats.length) continue;
      claim(seats[Math.random() * seats.length | 0], k);
      if (k.kind !== 'chunk') taken = true;
    }
    if (up) LINES.forEach(L => L.wait && L.got.length >= L.wait && collect(L));
  };
  /* one switch for time, files and progress bars: they run together or stand together */
  let raf = 0, running = false, saved = [];
  const frame = now => { if (!running) return; if (last) { T += Math.min(60, now - last); step(); } last = now; raf = requestAnimationFrame(frame); };
  const hush = () => { saved = P.getAnimations({subtree: true}).filter(a => a.playState === 'running'); saved.forEach(a => a.pause()); };
  const sync = () => {
    const active = on && !paused && !document.hidden;
    btnNode.disabled = paused || nodes.some(n => !n.up);
    btnSched.disabled = paused || !up;
    if (active === running) return;
    running = active; last = 0;
    if (!active) { cancelAnimationFrame(raf); hush(); } else { saved.forEach(a => { if (a.playState === 'paused') a.play(); }); saved = []; raf = requestAnimationFrame(frame); }
  };
  document.addEventListener('visibilitychange', sync);
  /* a new width or another language moves the slots: put every token where it now belongs */
  const settle = () => { box = new Map(); if (!started) return; Object.values(slots).flat().forEach(k => { if (k) { [k.x, k.y] = spot(k.p); k.e.style.transform = css(k); } }); };
  new ResizeObserver(settle).observe(P);
  redraws.push(settle);

  const loud = () => say.setAttribute('aria-live', 'polite');
  btnNode.onclick = () => {
    const busy = nodes.filter(n => n.up && !n.only).sort((a, b) => b.boxes.filter(q => q.job).length - a.boxes.filter(q => q.job).length)[0];
    if (!busy || nodes.some(n => !n.up)) return;
    loud();
    btnNode.disabled = true;
    busy.up = false; busy.el.classList.add('down'); busy.st.innerHTML = both('stopped');
    [...busy.boxes, ...busy.gpus].forEach(b => { const k = b.job; if (!k) return; k.t.dead = true; b.job = null; b.el.classList.remove('on'); k.clock && k.clock.cancel(); k.e.style.opacity = ''; toQueue(k, 700); });
    tell('A node is gone. Its tasks go back to the folder, and any other node takes them.', 2800);
    after(2800, () => { supply.classList.add('hit'); tell('The supply sees the queue and orders another node.', 2400); });
    after(5000, () => { supply.classList.remove('hit'); busy.up = true; busy.el.classList.remove('down'); busy.st.innerHTML = busy.name; btnNode.disabled = false; });
  };
  btnSched.onclick = () => {
    if (!up) return;
    loud();
    up = false; btnSched.disabled = true; sched.classList.remove('hit'); sched.classList.add('down');
    tell('The scheduler is gone. Sessions keep working and results pile up in the folder.', 4200);
    after(4200, () => { up = true; nTerm++; term.textContent = '#' + nTerm; term.title = word(zh(), 'Scheduler term {0}', [nTerm]); term.setAttribute('data-en-title', word(false, 'Scheduler term {0}', [nTerm])); term.setAttribute('data-zh-title', word(true, 'Scheduler term {0}', [nTerm])); sched.classList.remove('down'); btnSched.disabled = false; tell('Another node starts it again. It reads the folder and goes on. No task is handed out twice.', 3600); });
  };
  const btnPause = $('[data-do=pause]', P);
  btnPause.onclick = () => { paused = !paused; btnPause.innerHTML = both(paused ? 'resume' : 'pause'); sync(); };
  $('.ps', P).hidden = false;
  /* a reader who asks for calm while it runs gets it */
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => { if (e.matches && !paused) btnPause.click(); });

  /* the reader arrives while the work is under way: it is wound forward before the panel comes into view, and waits there */
  const start = () => {
    if (started) return;
    started = true;
    P.classList.add('live');
    nodes.forEach(n => { n.boxes.forEach(b => { b.el.className = 'box'; }); n.gpus.forEach(g => g.el.classList.remove('on')); });
    fast = true;
    next(LINES[1]); after(3600, () => next(LINES[0])); after(7200, () => next(LINES[2]));
    const seats = () => nodes.reduce((n, q) => n + q.boxes.filter(b => b.job && b.job.ms && b.el.classList.contains('on')).length, 0);
    while (T < 14000 || (seats() < 7 && T < 30000)) { T += 50; step(); }
    fast = false;
    nodes.forEach(n => n.boxes.forEach(b => b.job && b.job.ms && b.el.classList.contains('on') && clock(b, b.job.ms, T - b.job.from)));
    hush();
  };
  const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); start(); } }, {rootMargin: '500px 0px'});
  near.observe(P);
  new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; if (on) start(); sync(); }, {threshold: .2}).observe(P);
})();
})();
