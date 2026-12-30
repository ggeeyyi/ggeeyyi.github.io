/* Figures. Shared language: circle = agent session, square = program, diamond = a blind vote,
   lime = chosen / goes into the film, and one shape for time: a river whose thickness is the
   number of workers at that minute. */
(() => {
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const {$, $$, zh, attrs, redraws} = window.langUI;   /* from the switch, which stands in the page right after the bar */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = {codex: '#4f9bc9', claude: '#cf8058', lime: '#b9e769', ink: '#f2f4f7', gray: '#a5adb9', dim: '#3a4048', line: 'rgba(255,255,255,.10)', prog: '#cfd5dd'};

/* two languages. The English stands in the code, the Chinese in words.js under the same words; {0} is a place for a
   number or for another word. tr: in the language of the page. both: a pair for HTML, one of which the style sheet hides.
   named: an attribute with its Chinese beside it */
const word = (z, s, a = []) => String(z && ZH[s] != null ? ZH[s] : s).replace(/\{(\d)\}/g, (_, i) => word(z, a[i]));
const tr = (s, ...a) => word(zh(), s, a);
const both = (s, ...a) => `<x-en>${word(false, s, a)}</x-en><x-zh lang="zh-CN">${word(true, s, a)}</x-zh>`;
const named = (attr, s, ...a) => `${attr}="${word(false, s, a)}" data-zh-${attr}="${word(true, s, a)}"`;
const percent = v => v + (zh() ? '%' : ' %');
/* how much room a stage name takes, about */
const wide = s => [...tr(s)].reduce((n, c) => n + (c > '\u2e80' ? 13.6 : 7.6), 0);

const add = (p, t, a = {}, txt) => {
  const e = document.createElementNS(NS, t);
  for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]);
  if (txt != null) e.textContent = txt;
  p.appendChild(e);
  return e;
};
let measuring = false;   /* then only the height of a figure is wanted */
const canvasOf = (root, w, h, label) => { if (measuring) throw h; return add(root, 'svg', {viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: 'img', 'aria-label': tr(label)}); };
const text = (p, x, y, s, cls, anchor) => add(p, 'text', {x, y, class: cls, 'text-anchor': anchor}, tr(s));
const sum = a => a.reduce((x, y) => x + y, 0);

/* Opened at the top, the page lets the film start first. Every figure takes its room at once, so that nothing moves later,
   and is drawn in a task of its own, the one nearest to the window first. Whoever lands further down (a link into the
   text, a reload, the back button, a jump to the end) finds all of them drawn */
const later = (() => {
  const from = performance.getEntriesByType?.('navigation')[0]?.type || 'navigate', list = [];
  let whole = !!location.hash || from !== 'navigate' || scrollY > 8, due = 0;
  const next = () => { due = 1; window.requestIdleCallback ? requestIdleCallback(turn, {timeout: 200}) : setTimeout(turn, 16); };
  const away = root => { const r = root.getBoundingClientRect(); return Math.max(0, r.top - innerHeight, -r.bottom); };
  const turn = () => {
    due = 0;
    const far = list.map(f => away(f.root)), [f] = list.splice(far.indexOf(Math.min(...far)), 1);
    try { if (f) f.run(); } finally { if (!list.length) all(); else if (!due) next(); }
  };
  /* what a jump of the page brings into the window is drawn before it is shown */
  const seen = () => {
    const now = list.filter(f => !away(f.root));
    whole = true;
    try { for (const f of now) { const i = list.indexOf(f); if (i >= 0) { list.splice(i, 1); f.run(); } } } finally { whole = false; }
    if (!list.length) all();
  };
  const all = () => { whole = true; removeEventListener('scroll', seen); while (list.length) list.shift().run(); };
  if (!whole) addEventListener('scroll', seen, {passive: true});
  addEventListener('click', e => { if (e.target.closest?.('a[href^="#"]')) all(); }, true);
  addEventListener('keydown', e => { if (e.key === 'End') all(); }, true);
  addEventListener('hashchange', all);
  addEventListener('beforeprint', all);
  const wait = (root, run, room) => { if (whole) run(); else { list.push({root, run, room}); if (!due) next(); } };
  /* first all widths, then all heights: one layout for the page instead of one for each figure */
  wait.room = () => {
    const w = list.map(f => f.room ? Math.floor(f.root.clientWidth) : 0);
    list.forEach((f, i) => { if (w[i]) f.root.style.minHeight = f.room(w[i]) + 'px'; });
  };
  return wait;
})();

/* Safari can miss a place in the text. It follows the heading of a link only until the page has loaded, and the fonts can arrive
   at that very moment. On a reload, or on the way back from another page, it may go to the reader's place while the figures above
   it are still empty, and then hold on to the wrong lines, or it goes to the heading in the address instead. So go there again
   once the figures are drawn, once all scripts have run, and once the page has come to rest, unless the reader has moved on.
   Other browsers find the place by themselves */
const place = !/^Apple/.test(navigator.vendor) ? () => {} : (() => {
  const type = performance.getEntriesByType?.('navigation')[0]?.type, back = type === 'reload' || type === 'back_forward';
  const key = 'nanolize-place', hash = location.hash, y = scrollY;
  let to = back && y > 8 ? y : -1, own = false;
  /* the browser has not gone there yet and will go to the heading, or the page was too short: take the place noted on leaving */
  if (back && (to < 0 ? hash : to > document.documentElement.scrollHeight - innerHeight - 2)) {
    let note = '';
    try { note = sessionStorage.getItem(key) || ''; } catch {}
    const [page, width, was] = note.split(' ');
    to = page === location.pathname + hash && +width === innerWidth && +was >= to ? +was : -1;
  }
  const keep = () => { try { sessionStorage.setItem(key, [location.pathname + location.hash, innerWidth, scrollY].join(' ')); } catch {} };
  addEventListener('pagehide', keep);
  document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
  for (const e of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'click']) addEventListener(e, () => { own = true; }, {once: true, passive: true});
  const go = late => {
    if (own) return;
    const at = hash && document.querySelector(':target'), top = at ? at.getBoundingClientRect().top : -1, off = Math.abs(scrollY - to);
    if (to >= 0) { if (off > 1 && (!late || off <= innerHeight || top >= 0 && top < 100)) scrollTo({top: to, behavior: 'instant'}); }
    else if (at && late && !back && Math.abs(top) > 1 && Math.abs(top) <= innerHeight) at.scrollIntoView();
  };
  const next = n => requestAnimationFrame(() => { go(false); if (n) next(n - 1); });
  const rest = (still, was) => requestAnimationFrame(() => scrollY !== was ? rest(0, scrollY) : still < 8 ? rest(still + 1, was) : go(true));
  document.addEventListener('DOMContentLoaded', () => { go(false); next(2); });
  addEventListener('load', () => document.fonts.ready.then(() => rest(0, scrollY)));
  return go;
})();

/* draw once, again whenever the width changes, and again in the other language. A figure made of HTML holds both */
const mount = (id, draw, holdsBoth) => {
  const root = $(id);
  if (!root) return;
  let w = 0;
  const paint = () => { root.replaceChildren(); draw(root, w); };
  const go = () => {
    const n = Math.floor(root.clientWidth);
    if (!n || n === w) return;
    w = n;
    paint();
  };
  const start = () => {
    go();
    if (root.hasAttribute('style')) root.removeAttribute('style');   /* without the question, WebKit leaves an empty one */
    attrs(root);
    new ResizeObserver(() => requestAnimationFrame(go)).observe(root);
  };
  const room = n => { measuring = true; try { draw(root, n); } catch (h) { return h > 0 ? h : 0; } finally { measuring = false; } return 0; };
  if (holdsBoth) start(); else later(root, start, room);
  if (!holdsBoth) redraws.push(() => w && paint());
};

/* ---------- the river ---------- */
/* layers: workers at once per bin, stacked and centred on the axis. vertical: time runs down */
/* one strand per worker. Counts are rounded to whole workers per bin. Where someone starts or
   stops, the strand leaves or rejoins its neighbours on a short curve: that curve is drawing, not data */
function strands(g, {layers, bin, t0 = 0, at, mid, k, vertical, ease = 10, sw = .6, lim = Infinity, even}) {
  const n = Math.max(...layers.map(l => l.v.length)), px = Math.abs(at(bin) - at(0)), out = ease / px;
  const cnt = (l, i) => i < 0 || i >= n ? 0 : Math.round(layers[l].v[i] || 0);
  const all = Array.from({length: n + 2}, (_, i) => sum(layers.map((_, l) => cnt(l, i - 1))));
  const base = (l, i) => { let b = -all[Math.max(0, Math.min(n + 1, i + 1))] / 2; for (let q = 0; q < l; q++) b += cnt(q, i); return b; };
  const f = v => v.toFixed(1), zero = at(0), pt = (i, off) => { const a = Math.max(zero, Math.min(lim, at(t0 + (i + .5) * bin))), b = mid + off * k; return vertical ? [b, a] : [a, b]; };
  /* even: one kind of worker, added on alternate sides, so nobody has to move when others come and go */
  const side = j => (j % 2 ? 1 : -1) * Math.ceil(j / 2);
  const curve = (p, q) => { const m = vertical ? (p[1] + q[1]) / 2 : (p[0] + q[0]) / 2; return vertical ? `C${f(p[0])} ${f(m)} ${f(q[0])} ${f(m)} ${f(q[0])} ${f(q[1])}` : `C${f(m)} ${f(p[1])} ${f(m)} ${f(q[1])} ${f(q[0])} ${f(q[1])}`; };
  layers.forEach((L, l) => {
    const most = Math.max(...L.v.map(v => Math.round(v || 0))), d = ['', '', ''];
    for (let j = 0; j < most; j++) for (let i = 0; i < n; i++) {
      if (cnt(l, i) <= j) continue;
      let e = i;
      while (cnt(l, e + 1) > j) e++;
      const own = q => even ? side(j) : base(l, q) + j + .5, soft = q => { let a = 0, c = 0; for (let w = -2; w <= 2; w++) if (q + w >= i && q + w <= e) { a += own(q + w); c++; } return a / c; };
      const inn = Math.min(out, (e - i + 1) * .5), P = [];
      for (let q = Math.ceil(i - .5 + inn); q <= e + .5 - inn; q++) P.push([q, soft(q)]);
      if (!P.length) P.push([(i + e) / 2, soft(Math.round((i + e) / 2))]);
      const join = q => even ? side(Math.min(j, Math.max(0, cnt(l, q) - 1))) : base(l, q) + Math.min(j, cnt(l, q));
      const A = pt(i - .5 - out, join(i - 1)), B = pt(e + .5 + out, join(e + 1));
      let path = `M${f(A[0])} ${f(A[1])}`, prev = A;
      P.forEach(([q, y], h) => {
        /* straight stretches need no points in between */
        if (h && h < P.length - 1 && Math.abs(P[h - 1][1] - y) < 1e-6 && Math.abs(P[h + 1][1] - y) < 1e-6) return;
        const X = pt(q, y); path += h ? `L${f(X[0])} ${f(X[1])}` : curve(prev, X); prev = X;
      });
      d[j % 3] += path + curve(prev, B);
      i = e;
    }
    d.forEach((x, q) => x && add(g, 'path', {d: x, fill: 'none', stroke: L.stroke || L.fill, 'stroke-opacity': [1, .74, .88][q], 'stroke-width': Math.max(.7, k * sw * (L.thin || 1)).toFixed(2), 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}));
  });
}
/* the farm, one strand per GPU, one bead per chunk of frames, at their recorded times */
const farmStrands = (g, {at, mid, k, sw = .6, vertical, every = 1, bead = 1.1}) => {
  const f = v => v.toFixed(1), xy = (a, b) => vertical ? `${f(b)} ${f(a)}` : `${f(a)} ${f(b)}`, d = ['', '', ''];
  RUNS.gpu.filter((_, i) => i % every === 0).forEach((t, j) => {
    const T = t.map(v => at(ST[7][1] + v / 100)), y = mid + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * k, a = T[0], b = T[1] - bead, m = (a + b) / 2, c = p => vertical ? `${f(p[1])} ${f(p[0])}` : `${f(p[0])} ${f(p[1])}`;
    let q = `M${xy(a, mid)}C${c([m, mid])} ${c([m, y])} ${xy(b, y)}`;
    if (bead) for (let i = 1; i < T.length - 1; i++) q += `M${xy(T[i], y)}L${xy(T[i + 1] - bead, y)}`;
    else q += `L${xy(T[T.length - 1], y)}`;
    d[j % 3] += q;
  });
  d.forEach((x, q) => add(g, 'path', {d: x, fill: 'none', stroke: C.lime, 'stroke-opacity': [1, .8, .9][q], 'stroke-width': Math.max(.7, k * sw).toFixed(2)}));
};
/* a blind vote: a green diamond */
const diamond = (g, x, y, r) => `M${x - r} ${y}L${x} ${y - r}L${x + r} ${y}L${x} ${y + r}Z`;
const pick = (g, x, y, r = 5.5) => { add(g, 'path', {d: diamond(g, x, y, r + 4), fill: '#0a0c0f'}); return add(g, 'path', {d: diamond(g, x, y, r), fill: C.lime}); };
const sessionLayers = d => [
  {v: d.codex, fill: C.codex}, {v: d.claude, fill: C.claude}, {v: d.code, fill: C.prog, thin: .5}];

/* ---------- Fig. 1: three places for one more agent ---------- */
/* a small frame in four parts; each part is lit when somebody has made it */
const frame4 = (g, x, y, on, edge = 'rgba(255,255,255,.45)') => {
  add(g, 'rect', {x: x + .5, y: y + .5, width: 31, height: 21, rx: 3, fill: '#0a0c0f', stroke: edge});
  on.forEach((c, i) => add(g, 'rect', {x: x + 3.5 + (i % 2) * 13, y: y + 3.5 + (i >> 1) * 8, width: 12, height: 7, rx: 1, fill: c || '#242a31'}));
};
[['#way-1', 'Four sessions in a row. Each adds one part of a frame when the one before it is done. The last is the next agent, and its minutes come on top.'],
 ['#way-2', 'Four sessions at the same time. Each makes one part of the frame, and the parts are joined. One of them is the next agent.'],
 ['#way-3', 'Four sessions at the same time. Each makes the whole frame, and a vote picks one. Here it is the one by the next agent.']].forEach(([id, label], n) => mount(id, (root, W) => {
  const w = Math.min(W, 380), H = 150, s = canvasOf(root, W, H, label), seg = Math.min(82, w / 4), y0 = 128, tile = '#8d97a5', rows = [21, 49, 77, 105].map(y => y - 5);
  const g = (c, d, k) => add(s, 'g', {class: c, style: `--d:${d}` + (k ? `;opacity:${k}` : '')});
  const work = (x, y, next, on, d) => {
    const c = next ? C.lime : '#dfe4ea', a = g('fade', d);
    add(a, 'circle', {cx: x + 5.5, cy: y, r: 5.5, fill: c});
    add(s, 'rect', {x: x + 14, y: y - 1.5, width: Math.max(4, seg - 54), height: 3, rx: 1.5, fill: c, class: 'growx', style: `--d:${d + 60}`});
    frame4(g('fade', d + 620), x + seg - 36, y - 11, on);
  };
  const ready = (x, y, d, dim) => {
    const a = g('fade', d);
    add(a, 'line', {x1: x, x2: x, y1: y, y2: y0, stroke: dim ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.6)', 'stroke-dasharray': '2 3'});
    if (!dim) text(a, x, y0 + 17, 'film', 'b', 'middle');
  };
  add(s, 'path', {d: `M0 ${y0}H${w - 1}M${w - 6} ${y0 - 4}L${w - 1} ${y0}L${w - 6} ${y0 + 4}`, fill: 'none', stroke: 'rgba(255,255,255,.28)'});
  text(s, 0, y0 + 17, 'time');
  if (!n) {
    for (let i = 0; i < 4; i++) work(i * seg, 63, i === 3, [0, 1, 2, 3].map(q => q > i ? 0 : q === 3 ? C.lime : tile), i * 620);
    ready(3 * seg - 20, 80, 1900, 1); ready(4 * seg - 20, 80, 2500);
    add(s, 'rect', {x: 3 * seg - 20, y: y0 - 1.5, width: seg, height: 3, fill: C.lime, class: 'growx', style: '--d:1950'});
    return;
  }
  const X = seg + (n === 1 ? 38 : 52);
  rows.forEach((y, i) => {
    const mine = i === 3, own = n === 1 ? [0, 1, 2, 3].map(q => q === i ? (mine ? C.lime : tile) : 0) : Array(4).fill(mine ? C.lime : tile);
    work(0, y, mine, own, 0);
    const m = (seg + X) / 2 - 2;
    add(g('fade', 1000, n === 2 && !mine ? .55 : 1), 'path', {d: `M${seg} ${y}C${m} ${y} ${m} 58 ${n === 1 ? X - 5 : seg + 26} 58`, fill: 'none', stroke: n === 2 && mine ? C.lime : 'rgba(255,255,255,.42)'});
  });
  if (n === 2) { const v = g('fade', 1150); add(v, 'line', {x1: seg + 30, x2: X - 4, y1: 58, y2: 58, stroke: C.lime}); pick(v, seg + 30, 58, 6); }
  frame4(g('fade', 1300), X, 47, n === 1 ? [tile, tile, tile, C.lime] : Array(4).fill(C.lime));
  ready(X + 16, 74, 1400);
}));

/* ---------- Fig. 2: one brief, filmed twice ---------- */
const TWICE = [
  {key: 'solo', name: 'One author', sub: '6 checking sessions', end: 167.1, farm: [124.05, 22.13, 42.78, 27]},
  {key: 'team', name: 'A team', sub: '181 sessions', end: 150.0, farm: [111.49, 2.49, 38.17, 22]}];
mount('#d-twice', (root, w) => {
  const phone = w < 520, R = phone ? 6 : 14, x = m => 1 + m / 170 * (w - R - 2), k = phone ? 2.6 : 3.3, h1 = phone ? 122 : 142, H = h1 * 2 + 40;
  const s = canvasOf(root, w, H, 'One author and six checking sessions took 167.1 minutes, including 22.1 waiting for GPUs, and used 27 GPUs. The team of 181 sessions took 150.0 minutes, including 2.5 waiting for GPUs, and used 22 GPUs.');
  for (let m = 0; m <= 160; m += 40) {
    add(s, 'line', {x1: x(m), x2: x(m), y1: 0, y2: H - 22, class: 'hl'});
    text(s, x(m) + (m ? 0 : 0), H - 5, m ? m : '0 min', '', m ? 'middle' : 'start');
  }
  TWICE.forEach((r, i) => {
    const mid = i * h1 + h1 / 2 + 14, [a, wait, len, gpus] = r.farm, g = add(s, 'g', {class: 'wipe', style: `--d:${200 + i * 250}`});
    strands(g, {layers: sessionLayers(RUNS[r.key]), bin: 1, at: x, mid, k, lim: x(a)});
    add(g, 'line', {x1: x(a), x2: x(a + wait), y1: mid, y2: mid, stroke: C.ink, 'stroke-dasharray': '1 2'});
    /* the record gives how long the render took and how many GPUs it used, not how many were busy at each minute */
    add(g, 'rect', {x: x(a + wait), y: mid - 4, width: x(a + len) - x(a + wait), height: 8, rx: 2, fill: C.lime});
    text(s, 8, mid - (phone ? 42 : 52), r.name, 't over');
    text(s, 8, mid - (phone ? 27 : 36), r.sub, 'over');
    const ly = mid + 27;
    text(s, x(r.end), ly, tr('{0} min', r.end.toFixed(1)), 'b over', 'end');
    text(s, x(a + len), mid - 12, tr('{0} GPUs', gpus), 'over', 'end');
    text(s, x(r.end), ly + 15, tr('{0} min waiting for GPUs', wait.toFixed(1)), 'over', 'end');
  });
});
(() => {
  const root = $('#d-bars');
  if (!root) return;
  const rows = [['More things to see', 36, 6], ['Finer detail', 39, 3], ['More like a photograph', 37, 5], ['The better film frame', 24, 18], ['More alive', 1, 8]];
  root.innerHTML = '<div class="bb-h"><span>' + both('← the team') + '</span><span>' + both('one author →') + '</span></div>' + rows.map(([n, a, b], i) =>
    `<div class="bb"><span>${both(n)}</span><em>${a} : ${b}</em><div class="growx" style="--d:${300 + i * 90}"><i class="${a > b ? 'win' : ''}" style="flex:${a}"></i><i class="${b > a ? 'win' : ''}" style="flex:${b}"></i></div></div>`).join('');
})();

/* ---------- Fig. 4: wide inside a step, narrow between steps ---------- */
mount('#d-fan', (root, w) => {
  const phone = w < 920, white = '#dfe4ea', soft = '#566274', limey = 'rgba(185,231,105,.7)';
  const H = phone ? 610 : 306, mid = 146;
  const s = canvasOf(root, w, H, 'Schematic of one scene. A brief goes to one lead. Work spreads out to one builder for each package, with lighting and camera proposals beside them. An integrator joins the parts and a vote picks the light. Work spreads out again to several candidates for a shot, and a vote picks one for each. One repair for each chosen shot, and a vote whether to keep it. Then a farm of GPUs renders the frames, and the film is done.');
  /* everything is laid out along the scene and across it; on a phone the scene runs down the page */
  const cx = 118 + (w - 118) / 2, P = (a, c) => phone ? [cx + c, a] : [a, mid + c];
  const link = (g, p, q, stroke = soft) => {
    const [x0, y0] = p, [x1, y1] = q, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    add(g, 'path', {d: phone ? `M${x0} ${y0}C${x0} ${my} ${x1} ${my} ${x1} ${y1}` : `M${x0} ${y0}C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`, fill: 'none', stroke});
  };
  const dot = (g, p, r = 5.5, o = 1) => { add(g, 'circle', {cx: p[0], cy: p[1], r: r + 2.5, fill: '#0a0c0f'}); add(g, 'circle', {cx: p[0], cy: p[1], r, fill: white, 'fill-opacity': o}); };
  let d = 60;
  const step = () => add(s, 'g', {class: 'fade', style: `--d:${(d += 170)}`});
  const at = phone ? {brief: 22, lead: 92, build: 176, look: 258, hub: 296, shots: 352, pick: 388, fix: 434, keep: 466, farm: 512, film: 586}
    : Object.fromEntries(Object.entries({brief: .016, lead: .108, build: .256, look: .398, hub: .452, shots: .552, pick: .625, fix: .722, keep: .789, farm: .886, film: .981}).map(([k, v]) => [k, Math.round(v * w)]));
  const name = (g, a, n, notes, short, anchor = 'middle', x = a) => {
    if (phone) { text(g, 0, a - 4, n, 't'); short.forEach((t, i) => text(g, 0, a + 12 + i * 15, t, 's')); }
    else { text(g, x, 14, n, 't', anchor); notes.forEach((t, i) => text(g, x, H - 21 + i * 16, t, 's', anchor)); }
  };
  const z = phone ? Math.max(1, Math.min(2.2, (w - 118) / 259)) : 1, gap = phone ? 18.5 * z : 19.5, build = [0, 1, 2, 3, 4, 5].map(i => (i - 5.2) * gap), prop = [0, 1, 2, 3].map(i => (i + 1.6) * gap);
  const avg = a => sum(a) / a.length, trio = phone ? 71 * z : 76, off = phone ? 17.5 * z : 18.5, won = [1, 0, 2];
  /* links first, so that no line runs over a mark */
  const L = P(at.lead, 0), I = P(at.look, avg(build)), V = P(at.look, avg(prop)), U = P(at.hub, 0);
  let g = step();
  const [bx, by] = P(at.brief, 0);
  link(g, phone ? [bx, by + 14] : [bx + 13, by], L);
  add(g, 'rect', {x: bx - 11, y: by - 14, width: 22, height: 28, rx: 3, fill: 'none', stroke: C.prog});
  [0, 1, 2, 3].forEach(i => add(g, 'line', {x1: bx - 6.5, x2: bx + (i === 3 ? 1 : 6.5), y1: by - 7.5 + i * 5, y2: by - 7.5 + i * 5, stroke: C.prog}));
  name(g, at.brief, 'Brief', [], ['as written'], 'start', 4);
  g = step(); dot(g, L, 6.5); name(g, at.lead, 'Lead', ['story, shot contracts,', 'work packages'], ['story, contracts,', 'work packages']);
  g = step();
  [...build, ...prop].forEach(c => link(g, L, P(at.build, c)));
  dot(g, L, 6.5);
  build.forEach(c => dot(g, P(at.build, c))); prop.forEach(c => dot(g, P(at.build, c), 4.5, .62));
  name(g, at.build, 'Build', ['one builder a package;', 'lights, cameras beside'], ['a builder each', 'package; lights,', 'cameras beside']);
  g = step();
  build.forEach(c => link(g, P(at.build, c), I)); prop.forEach(c => link(g, P(at.build, c), V));
  build.forEach(c => dot(g, P(at.build, c))); prop.forEach(c => dot(g, P(at.build, c), 4.5, .62));
  link(g, I, U); link(g, V, U, limey); dot(g, I, 6.5); pick(g, V[0], V[1], 6);
  name(g, at.look, 'Look', ['the parts are joined;', 'a vote picks the light'], ['parts joined; a', 'vote on the light']);
  g = step();
  [-1, 0, 1].forEach((q, i) => [-1, 0, 1].forEach((r, j) => { const p = P(at.shots, q * trio + r * off), v = P(at.pick, q * trio), ok = won[i] === j; link(g, U, p, soft); link(g, p, v, ok ? limey : soft); }));
  [-1, 0, 1].forEach((q, i) => { [-1, 0, 1].forEach((r, j) => dot(g, P(at.shots, q * trio + r * off), 5.5, won[i] === j ? 1 : .42)); pick(g, ...P(at.pick, q * trio), 6); });
  name(g, at.shots, 'Shots', ['several may try a shot;', 'a vote picks one'], ['several may try', 'a shot; a vote', 'picks one'], 'middle', phone ? 0 : (at.shots + at.pick) / 2);
  g = step();
  [-1, 0, 1].forEach(q => { const a = P(at.pick, q * trio), b = P(at.fix, q * trio), c = P(at.keep, q * trio); link(g, a, b, limey); link(g, b, c, limey); dot(g, b); pick(g, ...a, 6); pick(g, ...c, 6); });
  name(g, at.fix, 'Repair', ['one for each chosen', 'shot; vote: keep it?'], ['one for each', 'chosen shot; vote:', 'keep it?'], 'middle', phone ? 0 : (at.fix + at.keep) / 2);
  g = step();
  const [fx, fy] = P(at.farm, 0), nx = phone ? 9 : 3, ny = phone ? 3 : 9, q = 13;
  [-1, 0, 1].forEach(r => { const a = P(at.keep, r * trio), b = phone ? [fx + r * 40, fy - 16] : [fx - 22, fy + r * 40]; link(g, a, b, limey); pick(g, ...a, 6); });
  for (let i = 0; i < nx * ny; i++) add(g, 'rect', {x: fx - nx * q / 2 + (i % nx) * q + 2.5, y: fy - (phone ? 10 : ny * q / 2) + Math.floor(i / nx) * q + 2.5, width: 8, height: 8, rx: 1.5, fill: C.lime});
  name(g, at.farm, 'Farm', ['every frame, on', 'every free GPU'], ['every frame, on', 'every free GPU']);
  g = step();
  const [mx, my] = P(at.film, 0);
  link(g, phone ? [fx, fy + 32] : [fx + 22, fy], phone ? [mx, my - 9] : [mx - 19, my], limey);
  add(g, 'rect', {x: mx - 18, y: my - 9, width: 36, height: 18, rx: 4, fill: C.lime});
  add(g, 'path', {d: `M${mx - 3} ${my - 4.5}L${mx + 5} ${my}L${mx - 3} ${my + 4.5}Z`, fill: '#0a0c0f'});
  name(g, at.film, 'Film', ['with', 'sound'], ['with sound'], 'end', at.film + 18);
});

/* ---------- Fig. 5: one scene ---------- */
/* stage: name, from, to, then [codex, claude] who make, who review, who vote */
const ST = [
  ['Research', 0, 11.99, [2, 2], [0, 0], [0, 0]],
  ['Lead', 11.99, 27.43, [1, 0], [0, 0], [0, 0]],
  ['Build', 27.43, 61.97, [19, 1], [0, 0], [0, 0]],
  ['Look', 61.97, 70.75, [0, 0], [0, 0], [84, 42]],
  ['Shots', 70.75, 112.7, [33, 3], [18, 24], [292, 182]],
  ['Repair', 112.7, 130.81, [6, 0], [0, 0], [36, 18]],
  ['Finish', 130.81, 140.21, [0, 0], [0, 0], [108, 54]],
  ['Farm', 140.21, 151.17, null]];
const MIN = ['12.0', '15.4', '34.5', '8.8', '41.9', '18.1', '9.4', '11.0'], VOTED = [3, 4, 5, 6];
const marks = st => {
  if (!st[3]) return Array(71).fill('gpu');
  const out = [];
  [['make', 3], ['rev', 4], ['vote', 5]].forEach(([k, i]) => ['codex', 'claude'].forEach((f, j) => { for (let q = 0; q < st[i][j]; q++) out.push([k, f]); }));
  return out;
};
const mark = (g, m, x, y, r) => {
  if (m === 'gpu') return add(g, 'rect', {x: x - r, y: y - r, width: 2 * r, height: 2 * r, rx: 1, fill: C.lime});
  const [k, f] = m;
  if (k === 'vote') return add(g, 'circle', {cx: x, cy: y, r: r - .55, fill: 'none', stroke: C[f], 'stroke-width': 1, 'stroke-opacity': .85});
  return add(g, 'circle', {cx: x, cy: y, r: r + (k === 'make' ? .15 : 0), fill: C[f], 'fill-opacity': k === 'make' ? 1 : .5});
};
/* the words under a slider stand there at once, also before the figure is drawn */
const say = (output, [a, b]) => { output.firstElementChild.textContent = a; output.lastElementChild.textContent = b; };
const sceneAt = m => {
  const D = RUNS.river, many = (n, one, more) => tr(n === 1 ? one : more, n);
  const i = Math.min(D.codex.length - 1, Math.floor(m / D.bin)), st = ST.find(q => m < q[2]), f = Math.floor((m - D.farm0) / D.farmBin), cards = f >= 0 ? D.farm[f] || 0 : 0, code = Math.round(D.code[i]);
  return [tr('{0} min · {1}', m.toFixed(1), st ? st[0] : 'Encode'),
    !st ? tr('Joining sound and picture') : cards ? many(Math.round(cards), '{0} GPU rendering', '{0} GPUs rendering') : tr('{0} Codex · {1} Claude', Math.round(D.codex[i]), Math.round(D.claude[i])) + (code ? ' · ' + many(code, '{0} program', '{0} programs') : '')];
};
mount('#d-scene', (root, w) => {
  const D = RUNS.river, layers = sessionLayers(D), vertical = w < 640, input = $('.scene-control input', root.parentNode), output = $('.scene-control output', root.parentNode);
  const label = 'Sessions at work over 151.7 minutes, stage by stage: research 4 sessions, lead 1, build 20, look 126, shots 552, repair 60, finish 162, then 71 GPUs render 720 frames. The number at once swells and narrows from one stage to the next and peaks at 42. Look, shots, repair and finish each end in a vote.';
  let s, indicator, at;
  if (!vertical) {
    const top = 48, k = Math.min(3.1, w / 340), mid = top + 116, H1 = mid + 122, p = 7, xs = m => m / 151.72 * w;
    const rowsOf = st => Math.ceil(marks(st).length / Math.max(1, Math.floor((xs(st[2]) - xs(st[1]) - 8) / p)));
    const deep = Math.max(...ST.map(rowsOf)), H = H1 + 26 + deep * p + 24;
    s = canvasOf(root, w, H, label);
    ST.forEach((st, i) => {
      const x0 = xs(st[1]), x1 = xs(st[2]);
      if (i) add(s, 'line', {x1: x0, x2: x0, y1: 4, y2: H - 4, class: 'hl'});
      const name = text(s, x0 + (i ? 7 : 0), 15, st[0], 't');
      if (x1 - x0 < wide(st[0]) + 6) name.style.fontSize = '11px';
      text(s, x0 + (i ? 7 : 0), 32, x1 - x0 > 90 ? tr('{0} min', MIN[i]) : MIN[i]);
      const g = add(s, 'g', {class: 'fade', style: `--d:${150 + st[1] / 151 * 950}`}), ms = marks(st), per = Math.max(1, Math.floor((x1 - x0 - 8) / p));
      ms.forEach((m, q) => mark(g, m, x0 + (i ? 10.5 : 3.5) + (q % per) * p, H1 + 26 + Math.floor(q / per) * p, 2.75));
      text(g, x0 + (i ? 7 : 0), H1 + 10, !st[3] ? (zh() && x1 - x0 < 62 ? 71 : tr('{0} GPUs', 71)) : x1 - x0 > 120 ? tr('{0} sessions', ms.length) : ms.length, 'b');
    });
    at = m => xs(m);
    const g = add(s, 'g', {class: 'wipe', style: '--d:150'});
    strands(g, {layers, bin: D.bin, at, mid, k});
    farmStrands(g, {at, mid, k});
    /* 18 programs at once: three candidates for each of six shots are locked before the vote */
    text(add(s, 'g', {class: 'fade', style: '--d:850'}), xs(101), mid - 9 * k - 11, tr('{0} locks', 18), '', 'middle');
    VOTED.forEach(i => pick(add(s, 'g', {class: 'fade', style: `--d:${250 + ST[i][2] / 151 * 950}`}), xs(ST[i][2]), mid));
    indicator = add(s, 'g');
    add(indicator, 'line', {x1: 0, x2: 0, y1: 40, y2: H1 - 14, stroke: '#fff', 'stroke-opacity': .64});
    add(indicator, 'circle', {cx: 0, cy: 40, r: 2.2, fill: C.ink});
  } else {
    const ky = 5.7, k = 1.5, mid = 55, x0 = 124, p = 6.2, y = m => 6 + m * ky, H = 6 + 151.72 * ky + 8, per = Math.floor((w - x0) / p);
    s = canvasOf(root, w, H, label);
    ST.forEach((st, i) => {
      const y0 = y(st[1]);
      if (i) add(s, 'line', {x1: 0, x2: w, y1: y0, y2: y0, class: 'hl'});
      text(s, x0, y0 + 14, st[0], 't');
      const ms = marks(st);
      text(s, w, y0 + 14, tr('{0} · {1} min', st[3] ? ms.length : tr('{0} GPUs', 71), MIN[i]), '', 'end');
      const g = add(s, 'g');
      ms.forEach((m, q) => mark(g, m, x0 + 3 + (q % per) * p, y0 + 23.5 + Math.floor(q / per) * (i === 6 || i === 3 ? 5.6 : p), 2.45));
    });
    at = y;
    const g = add(s, 'g');
    strands(g, {layers, bin: D.bin, at, mid, k, vertical: true, ease: 8, sw: .64});
    farmStrands(g, {at, mid, k, vertical: true, sw: .64, bead: .9});
    text(s, x0, y(101) + 4, tr('{0} locks', 18));
    VOTED.forEach(i => pick(g, mid, y(ST[i][2]), 4.6));
    indicator = add(s, 'g');
    add(indicator, 'line', {x1: 2, x2: x0 - 10, y1: 0, y2: 0, stroke: '#fff', 'stroke-opacity': .67});
    add(indicator, 'circle', {cx: 2, cy: 0, r: 2.1, fill: C.ink});
  }
  const set = m => {
    const read = sceneAt(m);
    indicator.setAttribute('transform', vertical ? `translate(0 ${at(m).toFixed(1)})` : `translate(${at(m).toFixed(1)} 0)`);
    say(output, read);
    input.setAttribute('aria-valuetext', read.join(' · '));
  };
  input.oninput = () => set(+input.value);
  const seek = e => {
    const r = s.getBoundingClientRect(), part = vertical ? (e.clientY - r.top - 6) / (r.height - 14) : (e.clientX - r.left) / r.width;
    input.value = Math.max(0, Math.min(151.5, Math.round(part * 151.72 * 2) / 2)); set(+input.value);
  };
  s.onpointermove = e => { if (e.pointerType === 'mouse') seek(e); }; s.onpointerdown = seek;
  set(+input.value);
});
say($('.scene-control output'), sceneAt(+$('#minute').value));

/* ---------- Fig. 7: a blind vote ---------- */
/* seat, frame, what was on the left (b = before the repair, a = after), the pick, seconds */
const BAL = [
  ['codex', 0, 'b', 'a', 8], ['codex', 0, 'a', 'b', 11], ['claude', 0, 'b', 'a', 13],
  ['codex', 1, 'a', 'a', 7], ['codex', 1, 'b', 'a', 7], ['claude', 1, 'a', 'b', 10],
  ['codex', 2, 'b', 'a', 8], ['codex', 2, 'a', 'a', 8], ['claude', 2, 'b', 'a', 11]];
/* a film reel: sharp spokes before the repair, smeared by motion blur after it */
const reel = v => {
  const spokes = [0, 1, 2, 3, 4].map(i => {
    const a = i * 72 - 90, at = (d, r) => { const q = (a + d) * Math.PI / 180; return `${(40 + r * Math.cos(q)).toFixed(1)} ${(26 + r * Math.sin(q)).toFixed(1)}`; };
    return v === 'b' ? `<path d="M${at(0, 6)}L${at(0, 19)}" stroke="#d5dae1" stroke-width="2.6"/>`
      : [[-22, .16], [-11, .3], [0, .42], [11, .3], [22, .16]].map(([d, o]) => `<path d="M${at(d, 6)}L${at(d, 19)}" stroke="#d5dae1" stroke-width="3.4" stroke-opacity="${o}"/>`).join('');
  }).join('');
  return `<svg viewBox="0 0 80 52" aria-hidden="true"><g fill="none" stroke-linecap="round"><circle cx="40" cy="26" r="21.5" stroke="#d5dae1" stroke-width="2"/><circle cx="40" cy="26" r="3.6" stroke="#d5dae1" stroke-width="1.6"/>${spokes}</g></svg>`;
};
(() => {
  const root = $('#d-vote');
  if (!root) return;
  const fr = ['first frame', 'middle frame', 'last frame'];
  let h = '';
  BAL.forEach(([seat, f, left, pick, sec], i) => {
    const right = left === 'a' ? 'b' : 'a';
    if (i % 3 === 0) h += `<p class="fr">${both(fr[f])}</p>`;
    h += `<div class="bal ${left === 'a' ? 'swap' : ''} fade" style="--d:${200 + i * 90}"><div class="bal-h"><i class="ag ${seat}"></i>${seat === 'codex' ? 'Codex' : 'Claude'}<em>${both('{0} s', sec)}</em></div>
      <div class="pair"><div class="side${left === pick ? ' pick' : ''}">${reel(left)}</div><div class="side${right === pick ? ' pick' : ''}">${reel(right)}</div></div>
      <div class="sides" aria-hidden="true"><span>${both('left')}</span><span>${both('right')}</span><span>${both('before')}</span><span>${both('after')}</span></div>
      <span class="sr"></span></div>`;
  });
  const ballots = [];
  const field = (n, lit, hue) => {
    const per = n > 300 ? 54 : 36, p = 7, W = per * p, H = Math.ceil(n / per) * p;
    ballots.push(() => {
      let c = '';
      for (let i = 0; i < n; i++) c += `<circle cx="${(i % per) * p + 3.5}" cy="${Math.floor(i / per) * p + 3.5}" r="2.3" ${i < lit ? `fill="${hue}"` : 'fill="#566274"'}/>`;
      return c;
    });
    return `<svg viewBox="0 0 ${W} ${H}" style="--part:${per / 54}" role="img" ${named('aria-label', '{0} of {1} ballots named a side', lit, n)}></svg>`;
  };
  root.innerHTML = `<div class="vote"><div class="cards">${h}</div><div class="vote-r">
      <div class="seg" role="group" ${named('aria-label', 'View')}><button type="button" aria-pressed="true" data-v="blind">${both('As the judges saw it')}</button><button type="button" aria-pressed="false" data-v="open">${both('Unblind')}</button></div>
      <div class="count" aria-live="polite"><div><b>2</b><span>${both('picked the left')}</span></div><div><b>7</b><span>${both('picked the right')}</span></div></div>
      <div class="both"><p>${both('Both Codex judges in the first row chose the right picture. Did they choose the same version?')}</p><p>${both('They chose opposite versions. With originals on the left and revisions on the right, seven of nine judges chose the revision.')}</p></div></div></div>
    <div class="ctrl"><div><h4>${both('Separate test · finished films')}</h4><p>${both('In a separate set of votes between finished films, how often did a judge name a side when both pictures were the same?')}</p></div>
      <div>${field(432, 28, C.codex)}<p class="mono">${both('Codex judges: {0} of {1} ballots', 28, 432)}</p></div><div>${field(288, 0, C.claude)}<p class="mono">${both('Claude judges: {0} of {1} ballots', 0, 288)}</p></div></div>`;
  const vote = $('.vote', root), btns = $$('.seg button', root), num = $$('.count div', root);
  const view = open => {
    vote.classList.toggle('open', open);
    btns.forEach(b => b.setAttribute('aria-pressed', String((b.dataset.v === 'open') === open)));
    num[0].lastChild.innerHTML = both(open ? 'chose the original' : 'picked the left');
    num[1].lastChild.innerHTML = both(open ? 'chose the revision' : 'picked the right');
    num[1].className = open ? 'win' : '';
    /* what is read aloud tells no more than what is seen */
    $$('.bal .sr', vote).forEach((e, i) => { const [, f, left, pick] = BAL[i]; e.innerHTML = both('{0}: picked {1}', fr[f], open ? (pick === 'a' ? 'the revision' : 'the original') : pick === left ? 'the left' : 'the right'); });
  };
  btns.forEach(b => b.onclick = () => { root.dataset.touched = 1; view(b.dataset.v === 'open'); });
  /* the reader starts where the judges did; who asked for calm gets the finished count */
  view(calm);
  attrs(root);
  $$('.ctrl svg', root).forEach((s, i) => later(s, () => { s.innerHTML = ballots[i](); }));
})();

/* ---------- Fig. 8: the GPUs of the session nodes ---------- */
const LEVEL = ['#566274', '#707c8a', '#8995a5', '#a1adbd', '#bac5d2', '#d6dee8', '#f2f4f7'];
const gpusAt = m => {
  const at = RUNS.seats.flatMap(([from, rows]) => from <= m ? rows.map(q => q[m - from]) : []), held = at.filter(q => q > '0' && q < '7'), n = c => at.filter(q => q === c).length, on = sum(held.map(Number));
  return [tr('Minute {0} · {1} GPUs', m, at.length), tr(on === 1 ? '{0} with {1} session · {2} rendering · {3} empty' : '{0} with {1} sessions · {2} rendering · {3} empty', held.length, on, n('F'), n('0'))];
};
mount('#d-gpus', (root, w) => {
  const phone = w < 780, x = m => Math.min(w, m / 151.72 * w), u = phone ? 3 : 4, gap = phone ? 4 : 5, top = phone ? 20 : 28;
  const H0 = top + 56 * u + 11 * gap, H = H0 + (phone ? 98 : 24), f = v => v.toFixed(1);
  const s = canvasOf(root, w, H, 'Twelve nodes with 56 GPUs over 151.7 minutes. One node is there from the start, a second comes when building begins, a third at minute 46, two more at minute 104, seven between minutes 128 and 134. Up to six sessions share a GPU. From minute 124 on, GPUs without a session render final frames. Of all GPU minutes 51.7 percent held sessions, 20.7 percent rendered final frames and 27.5 percent stood empty.');
  /* a stage line ends where the last node of that minute ends */
  const foot = m => RUNS.seats.reduce((q, [from, rows]) => from <= m ? q + rows.length * u + gap : q, top) - gap + 3;
  add(s, 'line', {x1: 0, x2: w, y1: H0 + 3, y2: H0 + 3, class: 'hl'});
  ST.forEach((st, i) => {
    const x0 = x(st[1]);
    if (i) add(s, 'line', {x1: x0, x2: x0, y1: 2, y2: foot(st[1]), class: 'hl'});
    if (x(st[2]) - x0 > wide(st[0]) + 9) text(s, x0 + (i ? 7 : 0), 12, st[0], 't');
  });
  const g = add(s, 'g', {class: 'wipe', style: '--d:150;--w:1.8s'}), d = {};
  let y = top;
  RUNS.seats.forEach(([from, rows], n) => {
    const y0 = y;
    rows.forEach(r => {
      for (let i = 0, j; i < r.length; i = j) {
        for (j = i + 1; r[j] === r[i];) j++;
        /* an empty GPU is a thin line, a GPU at work a full cell */
        const thin = r[i] === '0', y1 = thin ? y + (u - 2) / 2 : y;
        d[r[i]] = (d[r[i]] || '') + `M${f(x(from + i))} ${y1}H${f(x(from + j))}v${thin ? 1 : u - 1}H${f(x(from + i))}z`;
      }
      y += u;
    });
    if (from) text(g, x(from) - 8, (y0 + y) / 2 + 3, tr('node {0}', n + 1), 'over', 'end');
    y += gap;
  });
  Object.keys(d).forEach(k => add(g, 'path', {d: d[k], fill: k === 'F' ? C.lime : LEVEL[k]}));
  for (let m = 0; m <= 150; m += phone ? 50 : 30) text(s, x(m), H0 + 18, m ? m : '0 min', '', m ? (m === 150 ? 'end' : 'middle') : 'start');
  /* the same minutes, added up; the bar sits where no node has arrived yet */
  const bw = phone ? w : Math.min(600, x(103) - 96), by = phone ? H0 + 40 : H0 - 122, b = add(s, 'g', {class: 'fade', style: '--d:800'});
  let bx = 0;
  if (!phone) text(b, 0, by - 12, 'all GPU minutes of these nodes', 's');
  [[51.7, 'sessions', LEVEL[4]], [20.7, 'final frames', C.lime], [27.5, 'empty', LEVEL[0]]].forEach(([v, name, fill], i) => {
    const l = bw * v / 99.9, last = phone && i === 2, tx = last ? w : bx, an = last ? 'end' : 'start';
    add(b, 'rect', i === 2 ? {x: bx + .5, y: by + .5, width: l - 3, height: phone ? 8 : 11, rx: 2, fill: 'none', stroke: fill} : {x: bx, y: by, width: l - 2, height: phone ? 9 : 12, rx: 2, fill});
    text(b, tx, by + (phone ? 34 : 42), percent(v), 'num', an);
    text(b, tx, by + (phone ? 50 : 60), name, '', an);
    bx += l;
  });
  /* one minute at a time: by slider, by mouse or by a tap */
  const input = $('#gpu-minute'), out = $('#gpu-read'), line = add(s, 'line', {y1: top - 6, stroke: '#fff', 'stroke-opacity': .64});
  let now = -1;
  const set = m => {
    if (m === now) return;
    now = m;
    const read = gpusAt(m);
    line.setAttribute('x1', x(m + .5)); line.setAttribute('x2', x(m + .5)); line.setAttribute('y2', foot(m));
    say(out, read);
    input.value = m; input.setAttribute('aria-valuetext', read.join(' · '));
  };
  input.oninput = () => set(+input.value);
  const seek = e => { const r = s.getBoundingClientRect(); set(Math.max(0, Math.min(151, Math.floor((e.clientX - r.left) / r.width * 151.72)))); };
  s.onpointermove = e => { if (e.pointerType === 'mouse') seek(e); }; s.onpointerdown = seek;
  set(+input.value);
});
say($('#gpu-read'), gpusAt(+$('#gpu-minute').value));

/* ---------- Fig. 9: a film: its structure, and the clock of one run ---------- */
/* minutes of the first master, from the run's own log: name, from, to, kind */
const CLOCK = [['research', 0, 29.9, 'a'], ['showrunner', 30, 111.4, 'a'], ['scenes', 111.4, 263, 's'], ['pause', 263, 415.6, 'h'], ['scenes', 415.6, 819.5, 's'], ['edit blocked', 819.5, 850.9, 'h'], ['editor', 850.9, 864, 'a'], ['cut', 864, 899.2, 'a']];
mount('#d-film', (root, w) => {
  const phone = w < 920, white = '#dfe4ea', soft = '#566274', rh = phone ? 30 : 33, rw = phone ? (w - 22) / 2 : Math.min(262, (w - 616) / 2);
  const label = 'Above: research, then a showrunner, then ten scenes in two groups of five running side by side, each with its own scheduler, then an editor, and a cut read by judges. Below, the first master of Apollo 11 in minutes: research 29.9, showrunner 81.4, scenes 708.1 of which 152.6 were a pause by an operator, a first edit that was blocked twice and then redone by hand, editor 13.1, cut 35.2, 899.2 in all.';
  const agent = (s, x, y, r = 7) => add(s, 'circle', {cx: x, cy: y, r, fill: white});
  /* a scene in small, the shape of Fig. 4: wide, a vote, wide, a vote, the farm. The square is its scheduler */
  const small = (s, x, y, i) => {
    const g = add(s, 'g', {class: 'fade', style: `--d:${380 + i * 55}`}), X = f => +(x + 15 + f * (rw - 15)).toFixed(1), v1 = X(.45), v2 = X(.8);
    add(g, 'rect', {x: x + .7, y: y - 4, width: 8, height: 8, rx: 1.5, fill: '#0a0c0f', stroke: '#d5dae1', 'stroke-width': 1.3});
    [-2, -1, 0, 1, 2].forEach(j => {
      const a = y + j * 3.9, b = y + j * 4.6;
      add(g, 'path', {d: `M${X(0)} ${y}H${X(.07)}C${X(.12)} ${y} ${X(.12)} ${a} ${X(.18)} ${a}H${X(.33)}C${X(.39)} ${a} ${X(.39)} ${y} ${v1} ${y}C${X(.5)} ${y} ${X(.5)} ${b} ${X(.56)} ${b}H${X(.68)}C${X(.74)} ${b} ${X(.74)} ${y} ${v2} ${y}`, fill: 'none', stroke: 'rgba(223,228,234,.46)'});
    });
    add(g, 'line', {x1: v2, x2: X(.87), y1: y, y2: y, stroke: 'rgba(185,231,105,.7)'});
    pick(g, v1, y, 3.8); pick(g, v2, y, 3.8);
    [0, 1, 2, 3, 4, 5].forEach(q => add(g, 'rect', {x: X(1) - 17 + (q % 3) * 6, y: y - 5.5 + (q > 2 ? 6 : 0), width: 4.6, height: 4.6, rx: 1, fill: C.lime}));
  };
  const judges = (s, x, y) => [0, 1, 2].forEach(i => [0, 1, 2].forEach(j => add(s, 'circle', {cx: x + i * 12, cy: y + j * 12, r: 4, fill: 'none', stroke: white, 'stroke-width': 1.3})));
  const hatch = s => { const p = add(add(s, 'defs'), 'pattern', {id: 'by-hand', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)'}); add(p, 'rect', {width: 6, height: 6, fill: '#14181d'}); add(p, 'line', {x1: 0, x2: 0, y1: 0, y2: 6, stroke: '#a5adb9', 'stroke-width': 2}); };
  const tone = {a: white, s: '#7f8a98', h: 'url(#by-hand)'};
  if (!phone) {
    const top = 26, mid = top + 5 * rh / 2, T = top + 5 * rh, yb = T + 96, H = yb + 52, xS = 222, xA = 290, xB = xA + rw + 30, xE = xB + rw + 74, s = canvasOf(root, w, H, label);
    hatch(s);
    const fan = (x0, y0, x1, y1, d) => add(s, 'path', {d: `M${x0} ${y0}C${(x0 + x1) / 2} ${y0} ${(x0 + x1) / 2} ${y1} ${x1} ${y1}`, fill: 'none', stroke: soft, class: 'fade', style: `--d:${d}`});
    const wire = (a, b) => add(s, 'line', {x1: a, x2: b, y1: mid, y2: mid, stroke: soft});
    add(s, 'rect', {x: 1, y: mid - 14, width: 22, height: 28, rx: 3, fill: 'none', stroke: C.prog});
    [0, 1, 2, 3].forEach(i => add(s, 'line', {x1: 5.5, x2: i === 3 ? 13 : 18.5, y1: mid - 7.5 + i * 5, y2: mid - 7.5 + i * 5, stroke: C.prog}));
    text(s, 1, mid - 28, 'brief', 't');
    wire(30, 66); [[-7, -7], [7, -7], [-7, 7], [7, 7]].forEach(([a, c]) => agent(s, 84 + a, mid + c, 5));
    text(s, 72, mid - 28, 'research', 't'); wire(102, xS - 14);
    agent(s, xS, mid, 8.5); text(s, xS + 8, mid - 28, 'showrunner', 't', 'end');
    for (let i = 0; i < 5; i++) {
      const y = top + rh * (i + .5);
      fan(xS + 13, mid, xA - 6, y, 200 + i * 40);
      add(s, 'line', {x1: xA + rw + 5, x2: xB - 5, y1: y, y2: y, stroke: 'rgba(255,255,255,.24)', 'stroke-dasharray': '2 4'});
      small(s, xA, y, i); small(s, xB, y, i + 5);
      fan(xB + rw + 6, y, xE - 13, mid, 900 + i * 40);
    }
    text(s, xA, 12, 'ten scenes, five at a time', 't'); if (rw > 180) text(s, xB + rw, 12, 'a scheduler for each', 's', 'end');
    agent(s, xE, mid, 8.5); text(s, xE - 8, mid - 28, 'editor', 't');
    const x2 = xE + 74, x3 = x2 + 68;
    wire(xE + 13, x2 - 7); judges(s, x2 + 5, mid - 12); text(s, x2, mid - 28, 'cut', 't');
    wire(x2 + 41, x3 - 6); add(s, 'rect', {x: x3, y: mid - 9, width: w - x3, height: 18, rx: 4, fill: C.lime}); text(s, x3, mid - 28, 'film', 't');
    /* the clock, to scale */
    const x = m => m / 899.2 * w, up = [yb - 9, yb - 26, yb - 43];
    add(s, 'line', {x1: 0, x2: w, y1: T + 24, y2: T + 24, class: 'hl'});
    CLOCK.forEach(([, a, b, k], i) => add(s, 'rect', {x: x(a) + (i ? 1 : 0), y: yb, width: x(b) - x(a) - (i ? 1 : 0), height: 16, rx: 2, fill: tone[k], class: 'growx', style: `--d:${500 + i * 110}`}));
    const tag = (m, l, t, end) => { const X = x(m); add(s, 'path', {d: `M${X} ${yb - 3}V${up[l] - 8}`, stroke: 'rgba(255,255,255,.34)', fill: 'none'}); text(s, X + (end ? -6 : 6), up[l], t, '', end ? 'end' : 'start'); };
    tag(15, 1, 'research 29.9'); tag(33, 0, 'showrunner 81.4');
    text(s, x(339.3), up[0], 'operator’s pause 152.6', '', 'middle');
    text(s, x(415.6) + 8, up[0], 'scenes 708.1 with pause');
    tag(835, 0, 'edit blocked twice, redone by hand', 1); tag(857.5, 1, 'editor 13.1', 1); tag(882, 2, 'cut 35.2', 1);
    for (let m = 0; m < 800; m += 120) { add(s, 'line', {x1: x(m) + (m ? 0 : .5), x2: x(m) + (m ? 0 : .5), y1: yb + 20, y2: yb + 25, stroke: 'rgba(255,255,255,.3)'}); text(s, x(m), yb + 40, m ? m : '0 min', '', m ? 'middle' : 'start'); }
    text(s, w, yb + 40, '899.2', 'b', 'end');
  } else {
    const y0 = 118, c = w / 2, col = [0, rw + 22], y1 = y0 + 5 * rh + 8, k = .37, yc = y1 + 176, H = yc + 899.2 * k + 8, s = canvasOf(root, w, H, label);
    hatch(s);
    [[-6, -6], [6, -6], [-6, 6], [6, 6]].forEach(([a, b]) => agent(s, c + a, 12 + b, 4.4));
    text(s, c + 24, 17, 'research', 't');
    add(s, 'line', {x1: c, x2: c, y1: 26, y2: 50, stroke: soft});
    agent(s, c, 60, 8); text(s, c + 24, 64, 'showrunner', 't');
    col.forEach(x => add(s, 'path', {d: `M${c} 70C${c} 96 ${x + rw / 2} 78 ${x + rw / 2} 106`, fill: 'none', stroke: soft}));
    for (let i = 0; i < 10; i++) small(s, col[Math.floor(i / 5)], y0 + rh * (i % 5 + .5), i);
    col.forEach((x, j) => text(s, x + rw / 2, y0 - 1, tr('Wave {0} · 5 scenes', j + 1), 'over', 'middle'));
    col.forEach(x => add(s, 'path', {d: `M${x + rw / 2} ${y1}C${x + rw / 2} ${y1 + 26} ${c} ${y1 + 8} ${c} ${y1 + 34}`, fill: 'none', stroke: soft}));
    agent(s, c, y1 + 44, 8); text(s, c + 24, y1 + 48, 'editor', 't');
    add(s, 'line', {x1: c, x2: c, y1: y1 + 54, y2: y1 + 70, stroke: soft});
    [-1, 0, 1].forEach(i => add(s, 'circle', {cx: c + i * 12, cy: y1 + 78, r: 4, fill: 'none', stroke: white, 'stroke-width': 1.3})); text(s, c + 24, y1 + 82, 'cut, with judges', 't');
    add(s, 'line', {x1: c, x2: c, y1: y1 + 86, y2: y1 + 104, stroke: soft}); add(s, 'rect', {x: c - 18, y: y1 + 106, width: 36, height: 14, rx: 4, fill: C.lime}); text(s, c + 24, y1 + 118, 'film', 't');
    /* the clock runs down the page */
    text(s, 0, yc - 14, 'The clock of the run, to scale', 't');
    const y = m => yc + m * k, tag = (m, at, t, cls = '') => { add(s, 'path', {d: `M20 ${y(m)}H26L34 ${at}H40`, stroke: 'rgba(255,255,255,.34)', fill: 'none'}); text(s, 46, at + 4, t, cls); };
    CLOCK.forEach(([, a, b, q]) => add(s, 'rect', {x: 0, y: y(a) + .5, width: 16, height: Math.max(2, y(b) - y(a) - 1), rx: 2, fill: tone[q]}));
    tag(15, y(15), 'research 29.9 min'); tag(70, y(70), 'showrunner 81.4'); tag(187, y(187), 'scenes 708.1 with pause'); tag(339, y(339), 'operator’s pause 152.6');
    tag(835, y(835) - 14, 'edit blocked twice, redone by hand'); tag(857.5, y(857.5) - 4, 'editor 13.1'); tag(882, y(882) + 5, 'cut 35.2');
    text(s, w, y(882) + 9, '899.2 in all', 'b', 'end');
  }
});

/* ---------- Fig. 10: seven films, one dot per session ---------- */
const rgb = k => { const b = atob(DOTS[k].d), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
window.dotColours = rgb;
const FILMS = [
  ['apollo', 'Apollo 11', '232', '14,271', '23,381', '500', 'https://nanolize.github.io/nano-apollo-11/', 'The lunar module Eagle over the Moon'],
  ['elevator', 'Space Elevator', '28', '1,103', '1,833', '39', 'https://github.com/NVlabs/nanolize/tree/code2video-space-elevator', 'A cargo car at an orbital station above the night side of the Earth'],
  ['interstellar', 'Nano Interstellar', '30', '761', '1,039', '25', 'https://nanolize.github.io/nano-interstellar/', 'A black hole with a glowing disk'],
  ['rally', 'Rally in the Rain', '40', '515', '6,281', '731', 'https://nanolize.github.io/nanolize-rally/', 'The cockpit of a rally car on a wet forest road'],
  ['bowl', 'The Last Bowl', '30', '364', '1,088', '41', 'https://github.com/NVlabs/nanolize/tree/code2video-last-bowl', 'A bowl of wonton soup'],
  ['watch', 'The Watchmaker', '15', '181', '548', '25', 'https://github.com/NVlabs/nanolize/tree/code2video-watchmaker', 'The movement of a pocket watch'],
  ['relay', 'Relay Station', '15', '172', '598', '23', 'https://github.com/NVlabs/nanolize/tree/code2video-relay-station', 'A radio relay station in a blizzard']];
mount('#d-seven', (root, w) => {
  const wide = !matchMedia('(max-width:1100px)').matches, p = wide ? Math.min(4.15, (w - 440) / 159) : w / 159, dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1)), six = document.createElement('div');
  six.className = 'six';
  FILMS.forEach(([k, name, len, n, tok, gpu, url, alt], i) => {
    const {c, n: N} = DOTS[k], rows = Math.ceil(N / c), W = c * p, H = rows * p, a = document.createElement('a'), cv = document.createElement('canvas'), pic = document.createElement('span'), im = new Image();
    a.className = 'film fade' + (i ? '' : ' big'); a.style.setProperty('--d', 150 + i * 130); a.href = url; const goal = url.includes('/tree/') ? 'The film’s code' : 'The film’s page'; a.title = goal; a.setAttribute('data-zh-title', ZH[goal]);
    pic.className = 'pic'; pic.style.cssText = `width:${W}px;height:${H}px`;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.cssText = `width:${W}px;height:${H}px`;
    let d, j = 0;
    const dots = () => {   /* two thousand at a time */
      const x = cv.getContext('2d'), q = p * dpr, r = q * .435, lift = v => Math.min(255, 22 + v * 1.02 | 0);
      d ??= rgb(k);
      for (const end = Math.min(N, j + 2000); j < end; j++) {
        const R = d[j * 3], G = d[j * 3 + 1], B = d[j * 3 + 2];
        x.fillStyle = `rgb(${lift(R)},${lift(G)},${lift(B)})`;
        x.beginPath(); x.arc((j % c + .5) * q, ((j / c | 0) + .5) * q, r, 0, 6.2832); x.fill();
      }
      if (j < N) later(cv, dots);
    };
    later(cv, dots);
    im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
    im.srcset = `assets/retina/f-${k}.webp 2x`;
    im.src = `assets/f-${k}.webp`;
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', word(false, '{0}, drawn as {1} dots', [alt, n])); cv.setAttribute('data-zh-aria-label', word(true, '{0}, drawn as {1} dots', [alt, n]));
    pic.append(cv, im);
    a.append(pic);
    a.insertAdjacentHTML('beforeend', i
      ? `<b>${name}</b><span class="l">${both('{0} sessions · {1} s', n, len)}</span><span class="l">${both('{0} M tokens', tok)}<i> · </i><u>${both('{0} GPU h', gpu)}</u></span>`
      : `<b>${name}</b><span class="l">${both('{0} sessions · {1} s of film', n, len)}<i> · </i><u>${both('{0} M tokens · {1} GPU hours', tok, gpu)}</u></span>`);
    (i ? six : root).append(a);
  });
  root.append(six);
  attrs(root);
}, true);

/* ---------- Fig. 12: the same configuration, twice ---------- */
/* name, note, [run, minutes, share %] twice */
const PAIRS = [
  ['Robot arm', 'control', ['c', 113.8, 60], ['c2', 114.9, 30]],
  ['Robot arm', 'six options on', ['y', 108.9, 27], ['y2', 116.6, 78]],
  ['Robot arm', 'motion options on', ['z', 119.3, 80], ['z2', 118.2, 65]],
  ['Forklift operator', 'control', ['off', 138.8, 56], ['off2', 133.6, 90]],
  ['Forklift operator', 'figure option on', ['on', 137.4, 7], ['on2', 134.7, 47]]];
mount('#d-runs', (root, w) => {
  const phone = w < 760, L = phone ? 0 : 190, gap = phone ? 26 : 72, tw = (w - L - gap) / 2;
  const x1 = L, x2 = L + tw + gap, rh = phone ? 82 : 58, top = phone ? 26 : 46, H = top + rh * 5 + (phone ? 34 : 30);
  const s = canvasOf(root, w, H, PAIRS.map(p => tr('{0}, {1}: {2} and {3} minutes; {4} and {5} percent of the points', p[0], p[1], p[2][1], p[3][1], p[2][2], p[3][2])).join(zh() ? '。' : '. '));
  const xm = m => x1 + m / 171 * tw, xs = v => x2 + v / 100 * tw;
  text(s, x1, 13, phone ? 'Minutes' : 'Minutes, start to film', 't'); text(s, x2, 13, w < 900 ? 'Share of points' : 'Share of points, “more like real camera footage”', 't');
  const grid = X => phone ? PAIRS.forEach((_, i) => { const y = top + rh * (i + .5) + 8; add(s, 'line', {x1: X, x2: X, y1: y - 5, y2: y + 5, class: 'hl'}); }) : add(s, 'line', {x1: X, x2: X, y1: top - 8, y2: H - 26, class: 'hl'});
  [0, 60, 120].forEach(m => { grid(xm(m)); text(s, xm(m), H - 8, m ? m : '0 min', '', m ? 'middle' : 'start'); });
  [0, 50, 100].forEach(v => { grid(xs(v)); text(s, xs(v), H - 8, percent(v), '', v === 0 ? 'start' : v === 100 ? 'end' : 'middle'); });
  PAIRS.forEach(([n, note, a, b], i) => {
    const y = top + rh * (i + .5) + (phone ? 8 : 0), name = `${n}`;
    if (phone) { const e = text(s, 0, y - 24, n, 't'); add(e, 'tspan', {dx: 7, style: 'font-weight:400;font-size:12px;fill:#a5adb9'}, tr(note)); }
    else { text(s, 0, y - 2, name, 't'); text(s, 0, y + 15, note, 's'); }
    [[xm, 1, C.ink], [xs, 2, C.lime]].forEach(([f, q, col]) => {
      /* the times lie so close that the two runs stand one above the other; the shares stay on one line */
      const A = f(a[q]), B = f(b[q]), X0 = q === 1 ? x1 : x2, off = q === 1 ? 8 : 0, edge = Math.min(A, B) - 13;
      add(s, 'line', {x1: X0, x2: X0 + tw, y1: y, y2: y, class: 'hl'});
      add(s, 'line', {x1: A, x2: B, y1: y - off, y2: y + off, stroke: col, 'stroke-width': 3, 'stroke-opacity': .42});
      [[A, a, B, y - off], [B, b, A, y + off]].forEach(([X, r, O, cy], j) => {
        add(s, 'circle', {cx: X, cy, r: q === 1 ? 5.5 : 6.5, fill: j ? '#0a0c0f' : col, stroke: j ? col : '#0a0c0f', 'stroke-width': 2});
        if (q === 1) return text(s, edge, cy + 4, r[1].toFixed(1), 'over', 'end');
        const left = X < O || (X === O && !j);
        if (phone) text(s, X, y + 24, r[2], '', 'middle'); else text(s, X + (left ? -13 : 13), y + 4, percent(r[2]), 'over', left ? 'end' : 'start');
      });
    });
  });
});

/* ---------- Fig. 11: the critical path ---------- */
/* stage, minutes; then step, note, start, minutes, kind. Stages and steps are both on record; a step is drawn
   from the start of its stage, right after the one before it */
const STAGES = [['lead', 12.3], ['build', 25.8], ['', 1], ['shots', 35], ['repair', 24.6], ['finish', 14.5]];
const PATH = [['Lead', 'one session plans the film', 0, 8, 'a'], ['Package', 'the slowest of several authors', 12.3, 17.9, 'a'], ['Integration', 'puts the parts together', 30.2, 7.7, 'a'],
  ['Shot', 'one author', 39.1, 22.7, 'a'], ['Lock', 'proof pictures, on one GPU', 61.8, 11.1, 'p'], ['Repair', 'one author', 74.1, 11.4, 'a'], ['Lock again', 'on one GPU', 85.5, 8.4, 'p'],
  ['Farm', '240 frames, all free GPUs', 98.7, 2.8, 'f'], ['Sound', 'starts with the farm', 98.7, 13.8, 'a']];
mount('#d-path', (root, w) => {
  const phone = w < 760, tight = w < 1060, L = phone ? 0 : 336, R = phone ? 6 : 8, rh = phone ? 44 : 31, bh = 12, top = 46, x = m => L + m / 113.8 * (w - L - R), H = top + rh * PATH.length + 6, white = '#dfe4ea';
  const s = canvasOf(root, w, H, tr('Critical path of one run of 113.8 minutes: {0}', PATH.map(p => tr('{0} {1} minutes', p[0], p[3])).join(zh() ? '，' : ', ')));
  let t = 0;
  STAGES.forEach(([n, m], i) => {
    if (i % 2 === 0) add(s, 'rect', {x: x(t), y: top - 6, width: x(t + m) - x(t), height: H - top + 6, fill: '#fff', 'fill-opacity': .028});
    if (i) add(s, 'line', {x1: x(t), x2: x(t), y1: 20, y2: phone ? top - 6 : H, class: 'hl'});
    if (n) text(s, x(t) + (i ? 7 : phone ? 0 : 7), 30, tight ? n : `${tr(n)} ${m.toFixed(1)}`);
    t += m;
  });
  PATH.forEach(([n, note, from, m, k], i) => {
    const y = top + i * rh + (phone ? 27 : 14), X = x(from), W = x(from + m) - X, d = 120 + i * 95, q = PATH[i + 1];
    if (!phone) { text(s, 0, y + 4, n, 't'); text(s, 84, y + 4, note, 's'); text(s, L - 26, y + 4, m, 'b', 'end'); }
    else { const e = text(s, 6, y - 12, n, 't'); add(e, 'tspan', {dx: 7, style: 'font-weight:400;font-size:12px;fill:#a5adb9'}, tr(note)); text(s, w - 6, y - 12, m, 'b', 'end'); }
    /* what waits for what */
    if (q && !phone) { const E = k === 'f' ? X : X + W, F = x(q[2]), y2 = y + rh; add(s, 'path', {d: F - E > 3 ? `M${E.toFixed(1)} ${y + bh / 2}V${y2}H${(F - 2).toFixed(1)}` : `M${F.toFixed(1)} ${y + bh / 2}V${y2 - bh / 2}`, fill: 'none', stroke: 'rgba(255,255,255,.36)', 'stroke-dasharray': F - E > 3 ? '2 3' : null, class: 'fade', style: `--d:${d + 350}`}); }
    add(s, 'rect', {x: X, y: y - bh / 2, width: W, height: bh, rx: k === 'a' ? bh / 2 : 1.5, fill: k === 'a' ? white : k === 'f' ? C.lime : '#0a0c0f', stroke: k === 'p' ? white : null, 'stroke-width': 1.3, class: 'growx', style: `--d:${d}`});
  });
});

/* ---------- the road ahead: six small drawings in the same language ---------- */
const glyphs = () => {
  const W = 300, H = 132, white = '#dfe4ea', soft = 'rgba(255,255,255,.28)';
  const c = (x, y, r = 7, a = '') => `<circle cx="${x}" cy="${y}" r="${r}" ${a || `fill="${white}"`}/>`, nc = (x, y, r = 7) => c(x, y, r, `fill="none" class="new" stroke-width="1.6"`);
  const l = (d, a = '') => `<path d="${d}" fill="none" ${a || `stroke="${soft}"`}/>`, nl = d => l(d, 'class="new way" stroke-width="1.5"'), ns = d => l(d, 'class="new" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"');
  const t = (x, y, s, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}">${tr(s)}</text>`;
  const sq = (x, y, w, h, a = `fill="none" stroke="${white}" stroke-width="1.3"`, r = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${a}/>`;
  const seat = (x, y, f) => c(x, y, 8, `fill="none" stroke="${f}" stroke-width="2.6"`);
  const plan = (x, y, cam, a) => sq(x, y, 40, 24, a) + l(`M${x + 5} ${y + 18}h30`, a) + sq(x + 10 + cam, y + 9, 8, 9, a, 1) + sq(x + 22 - cam / 2, y + 12, 9, 6, a, 1);
  const ask = (x, y) => `<text x="${x}" y="${y}" text-anchor="middle" class="q" style="font-size:16px;font-weight:600;fill:${C.lime}">?</text>`;
  const N = 'fill="none" class="new" stroke-width="1.3"', P = `fill="none" stroke="${white}" stroke-width="1.2"`;
  const G = {
    leads: ['One lead today; several leads and a vote next',
      l('M34 66H58') + sq(12, 53, 20, 26) + l('M17 61h10M17 66h10M17 71h6', `stroke="${white}"`) + t(22, 98, 'brief') +
      nl('M34 66C48 66 48 26 66 26') + nl('M34 66C48 66 48 106 66 106') + c(74, 66) + nc(74, 26) + nc(74, 106) +
      plan(94, 54, 0, P) + plan(94, 14, 6, N) + plan(94, 94, -5, N) +
      nl('M140 26C162 26 162 66 178 66') + nl('M140 106C162 106 162 66 178 66') + l('M140 66H178') + `<path d="M179 66L190 55L201 66L190 77Z" fill="${C.lime}" class="new" stroke="none"/>` + t(190, 98, 'vote') +
      l('M203 66H224') + [20, 43, 66, 89, 112].map(y => l(`M224 66C240 66 240 ${y} 256 ${y}`) + c(264, y, 5)).join('')],
    stairs: ['Five steps in a row today; the same steps overlapped next',
      t(0, 14, 'today', 'start') + [0, 1, 2, 3, 4].map(i => sq(i * 58, 24 + i * 5, 54, 8, `fill="${white}"`, 4)).join('') +
      t(0, 82, 'next', 'start') + [0, 1, 2, 3, 4].map(i => sq(i * 34, 92 + i * 8, 54, 7, N, 3.5)).join('') + l('M190 88V130', `stroke="${soft}"`) + l('M286 22V130', `stroke="${soft}"`) + nl('M282 74H200') + ns('M206 69L199 74L206 79')],
    back: ['Findings about motion run back to the author of the motion',
      l('M36 84H88M112 84H164M188 84H240') + [24, 100, 176, 252].map(x => c(x, 84, 9)).join('') + ['build', 'look', 'shots', 'repair'].map((s, i) => t(24 + i * 76, 112, s)).join('') +
      nl('M176 70C172 18 30 18 25 66') + ns('M18 60L25 69L32 60') + t(100, 20, 'finding')],
    judges: ['Judges tested on a picture with a known fault',
      sq(6, 34, 62, 40, P, 3) + c(32, 54, 9, P) + sq(82, 34, 62, 40, P, 3) + c(108, 54, 9, P) + ns('M126 40l8 8m0-8l-8 8') + t(37, 94, 'no fault') + t(113, 94, 'known fault') +
      l('M150 54C168 54 168 34 184 34M150 54C168 54 168 74 184 74') + seat(196, 34, C.codex) + seat(196, 74, C.claude) +
      nl('M208 34H240') + nl('M208 74H240') + ask(254, 39) + ask(254, 79) + t(254, 104, 'who sees it?')],
    repeat: ['Repeat both settings and judge the films blind',
      t(151, 15, 'repeat') + t(261, 15, 'blind vote') +
      ['option on', 'option off'].map((label, i) => {
        const y = 42 + 54 * i;
        return t(0, y + 4, label, 'start') + [117, 151, 185].map(x => nc(x, y, 6)).join('') + nl(`M197 ${y}C220 ${y} 224 69 245 69`);
      }).join('') + ns('M249 69L261 57L273 69L261 81Z')],
    else: ['One cluster, one renderer and two model families today; others next',
      sq(106, 46, 88, 40, `fill="none" stroke="${white}" stroke-width="1.3"`, 5) + l('M112 46v-6h24v6', `stroke="${white}"`) + t(150, 70, 'run folder') +
      l('M106 66H72') + l('M194 58C214 58 214 28 232 28') + sq(24, 50, 44, 32) + [0, 1, 2, 3, 4, 5].map(i => sq(31 + (i % 3) * 11, 57 + (i > 2 ? 11 : 0), 7, 7, `fill="${white}"`, 1)).join('') + t(46, 100, 'cluster') +
      c(241, 28, 7, `fill="${C.codex}"`) + c(256, 28, 7, `fill="${C.claude}"`) + nl('M194 74C214 74 214 104 232 104') + nc(242, 104, 7) + t(258, 108, 'open', 'start') +
      nl('M106 56C90 56 90 24 72 24') + sq(24, 10, 44, 26, N) + nl('M194 66H232') + sq(236, 57, 28, 18, N) + t(270, 70, 'render', 'start')]};
  $$('.gly').forEach(e => { const [label, body] = G[e.dataset.g]; e.innerHTML = `<svg viewBox="-2 0 ${W + 14} ${H}" role="img" aria-label="${tr(label)}">${body}</svg>`; });
};
glyphs();
redraws.push(glyphs);

later.room();
attrs();
place(false);
window.figs = {calm, $, $$, zh, both, word, attrs, redraws};
})();
