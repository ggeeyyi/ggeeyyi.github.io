/* Page behaviour: the opening picture, figure intros, the harness you can break (Fig. 3), the ballot (Fig. 6). */
(() => {
'use strict';
const {calm, $, $$, zh, both, word, attrs, redraws} = window.figs;
document.documentElement.classList.add('js');

/* ---------- the opening picture: a brief becomes a frame, one dot per session ---------- */
(() => {
  const stage = $('.stage'), btn = $('#hero-toggle');
  let cv = $('.stage canvas');
  if (!stage) return;
  const {c: cols, n: N} = DOTS.launch, rows = Math.ceil(N / cols), rgb = dotColours('launch');
  const a = new Float32Array(N * 2), b = new Float32Array(N * 2), c = new Float32Array(N * 3), d = new Float32Array(N);
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  /* the brief: lines of words */
  const words = [];
  for (let l = 0; l < 12; l++) for (let x = 0; x < (l % 5 === 4 ? .55 : .95);) { const w = .035 + rnd() * .085; words.push([.31 + x * .38, .2 + l * .052, Math.min(w, 1 - x) * .38]); x += w + .022; }
  for (let i = 0; i < N; i++) {
    const w = words[i * words.length / N | 0], bx = (i % cols + .5) / cols, by = ((i / cols | 0) + .5) / rows;
    a[2 * i] = w[0] + rnd() * w[2]; a[2 * i + 1] = w[1] + (rnd() - .5) * .011;
    b[2 * i] = bx; b[2 * i + 1] = by;
    for (let q = 0; q < 3; q++) c[3 * i + q] = Math.min(1, .06 + rgb[3 * i + q] / 255 * 1.05);
    d[i] = .14 + Math.hypot(bx - .5, (by - .5) * .6) * .62 + rnd() * .22;
  }
  const END = 1.65;
  let t = 0, W = 0, H = 0, cap = 2.5, raf = 0, draw;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = !calm && cv.getContext('webgl', {alpha: true, antialias: false, premultipliedAlpha: false});
  /* the picture at rest, and wherever WebGL is missing or taken away */
  const flat = () => {
    const x = cv.getContext('2d');
    t = 9; cap = 3;
    draw = () => { x.clearRect(0, 0, W, H); const q = W / cols; for (let i = 0; i < N; i++) { x.fillStyle = `rgb(${c[3 * i] * 255 | 0},${c[3 * i + 1] * 255 | 0},${c[3 * i + 2] * 255 | 0})`; x.beginPath(); x.arc(b[2 * i] * W, b[2 * i + 1] * H, q * .42, 0, 6.2832); x.fill(); } };
  };
  if (gl) {
    const sh = (k, src) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, `attribute vec2 a,b;attribute vec3 c;attribute float d;uniform float t,s;varying vec3 v;varying float o;
      void main(){float k=clamp((t-d)/.88,0.,1.);float e=k<.5?4.*k*k*k:1.-pow(-2.*k+2.,3.)/2.;vec2 p=mix(a,b,e);float w=sin(e*3.1416);p+=vec2(-(b.y-.5),b.x-.5)*w*.16;
      gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);gl_PointSize=s*mix(.5,.94,e);v=mix(vec3(.86,.9,.94),c,smoothstep(.15,.95,e));o=mix(.55,1.,e);}`));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec3 v;varying float o;void main(){float r=length(gl_PointCoord-.5);float m=1.-smoothstep(.40,.5,r);if(m<.01)discard;gl_FragColor=vec4(v,m*o);}`));
    gl.linkProgram(pr); gl.useProgram(pr);
    [['a', a, 2], ['b', b, 2], ['c', c, 3], ['d', d, 1]].forEach(([n, v, k]) => { const u = gl.createBuffer(), at = gl.getAttribLocation(pr, n); gl.bindBuffer(gl.ARRAY_BUFFER, u); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, k, gl.FLOAT, false, 0, 0); });
    const ut = gl.getUniformLocation(pr, 't'), us = gl.getUniformLocation(pr, 's');
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    draw = () => { gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(ut, t); gl.uniform1f(us, W / cols); gl.drawArrays(gl.POINTS, 0, N); };
    cv.addEventListener('webglcontextlost', e => { if (cv === e.target) settle(); });
  } else flat();
  /* the last frame of the flight stays; then a window onto the film's own frame comes in */
  const finish = () => { cancelAnimationFrame(raf); t = END; draw(); stage.classList.add('set'); }, skip = () => { if (t < END) finish(); };
  /* only when the browser takes the drawing context away */
  const settle = () => { cancelAnimationFrame(raf); const old = cv; cv = old.cloneNode(); old.after(cv); W = H = 0; flat(); size(); old.remove(); stage.classList.add('set'); };
  const size = () => { const z = Math.min(cap, Math.max(2, window.devicePixelRatio || 1)), r = stage.getBoundingClientRect(), w = Math.round(r.width * z), h = Math.round(r.height * z); if (w === W && h === H) return; cv.width = W = w; cv.height = H = h; draw(); };
  new ResizeObserver(size).observe(stage);
  size();
  /* real time, so a slow machine drops frames and not seconds */
  let t0 = 0;
  const tick = now => { t0 = t0 || now; t = (now - t0) / 1000; if (t >= END) return finish(); draw(); raf = requestAnimationFrame(tick); };
  if (t < END) {
    raf = requestAnimationFrame(tick);
    motion.addEventListener('change', e => { if (e.matches) skip(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { if (!es[es.length - 1].isIntersecting) skip(); }).observe(stage);
  } else stage.classList.add('set');
  /* the pointer moves the window */
  const move = e => { if (t < END || stage.classList.contains('photo') || (e.type === 'pointermove' && (e.pointerType !== 'mouse' || motion.matches))) return; const r = stage.getBoundingClientRect(); stage.classList.add('set', 'look'); stage.style.setProperty('--p', Math.max(0, Math.min(150, ((e.clientX - r.left) / r.width - .2) * 250)).toFixed(1)); };
  ['pointermove', 'pointerdown'].forEach(n => stage.addEventListener(n, move));
  btn.onclick = () => { skip(); const on = stage.classList.toggle('photo'); btn.setAttribute('aria-pressed', on); btn.innerHTML = both(on ? 'Show the sessions' : 'Show the frame'); };
})();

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

/* ---------- English and Chinese ---------- */
(() => {
  const root = document.documentElement, btns = $$('[data-set-lang]'), bar = $('.top');
  const mark = () => btns.forEach(b => b.setAttribute('aria-pressed', String((b.dataset.setLang === 'zh') === zh())));
  /* the same places in both texts, in the same order: what is written twice, and what stands on the page once */
  const spots = l => $$(`h1,p.${l},span.${l},.stage,h2,.prose.${l}>*,.panel,.foot`);
  const set = l => {
    if ((l === 'zh') === zh()) return;
    /* the element at the top of the window, and how much of it has passed */
    const line = bar.getBoundingClientRect().bottom + 20, a = spots(l === 'zh' ? 'en' : 'zh'), i = a.findIndex(e => e.getBoundingClientRect().bottom > line);
    const r = i < 0 ? null : a[i].getBoundingClientRect(), far = r && r.top < line ? (line - r.top) / r.height : 0, y = scrollY;
    root.style.overflowAnchor = 'none';
    window.pageLanguage(l);
    mark(); attrs(); redraws.forEach(f => f());
    if (r && y > 8) { const q = spots(l)[i].getBoundingClientRect(); scrollTo({top: scrollY + q.top + far * q.height - (far ? line : r.top), behavior: 'instant'}); }
    requestAnimationFrame(() => root.style.removeProperty('overflow-anchor'));
    try { localStorage.setItem('nanolize-lang', l); } catch (e) {}
    try { const u = new URL(location.href); u.searchParams.set('lang', l); history.replaceState(history.state, '', u); } catch (e) {}
  };
  btns.forEach(b => b.onclick = () => set(b.dataset.setLang));
  mark();
})();
})();
