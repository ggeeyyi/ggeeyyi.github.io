/* Figures. Shared language: circle = agent session, square = program, lime = chosen / goes into the film,
   and one shape for time: a river whose thickness is the number of workers at that minute. */
(() => {
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = {codex: '#4f9bc9', claude: '#cf8058', lime: '#b9e769', ink: '#f2f4f7', gray: '#a5adb9', dim: '#3a4048', line: 'rgba(255,255,255,.10)', prog: '#cfd5dd'};

const add = (p, t, a = {}, txt) => {
  const e = document.createElementNS(NS, t);
  for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]);
  if (txt != null) e.textContent = txt;
  p.appendChild(e);
  return e;
};
const canvasOf = (root, w, h, label) => add(root, 'svg', {viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: 'img', 'aria-label': label});
const text = (p, x, y, s, cls, anchor) => add(p, 'text', {x, y, class: cls, 'text-anchor': anchor}, s);
const sum = a => a.reduce((x, y) => x + y, 0);

/* draw now, and again whenever the width changes */
const mount = (id, draw) => {
  const root = $(id);
  if (!root) return;
  let w = 0;
  const go = () => {
    const n = Math.floor(root.clientWidth);
    if (!n || n === w) return;
    w = n;
    root.replaceChildren();
    draw(root, n);
  };
  go();
  new ResizeObserver(() => requestAnimationFrame(go)).observe(root);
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
    const T = t.map(v => at(RUNS.river.farm0 + v / 100)), y = mid + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * k, a = T[0] - 3, b = Math.max(T[0] + 8, T[1] - bead), m = (a + b) / 2, c = p => vertical ? `${f(p[1])} ${f(p[0])}` : `${f(p[0])} ${f(p[1])}`;
    let q = `M${xy(a, mid)}C${c([m, mid])} ${c([m, y])} ${xy(b, y)}`;
    if (bead) for (let i = 1; i < T.length - 1; i++) q += `M${xy(T[i], y)}L${xy(T[i + 1] - bead, y)}`;
    else q += `L${xy(T[T.length - 1], y)}`;
    d[j % 3] += q;
  });
  d.forEach((x, q) => add(g, 'path', {d: x, fill: 'none', stroke: C.lime, 'stroke-opacity': [1, .8, .9][q], 'stroke-width': Math.max(.7, k * sw).toFixed(2)}));
};
const sessionLayers = d => [
  {v: d.codex, fill: C.codex}, {v: d.claude, fill: C.claude}, {v: d.code, fill: C.prog, thin: .5}];

/* ---------- Fig. 1: one brief, filmed twice ---------- */
const TWICE = [
  {key: 'solo', name: 'One session', sub: '1 author, 6 checks', end: 167.1, farm: [124.05, 22.13, 42.78, 27], label: '27 GPUs'},
  {key: 'team', name: 'A team', sub: '181 sessions', end: 150.0, farm: [111.49, 2.49, 38.17, 22], label: '22 GPUs'}];
mount('#d-twice', (root, w) => {
  const phone = w < 520, R = phone ? 6 : 14, x = m => 1 + m / 170 * (w - R - 2), k = phone ? 2.6 : 3.3, h1 = phone ? 122 : 142, H = h1 * 2 + 40;
  const s = canvasOf(root, w, H, 'Workers at once over time. One session: a single thread for 110 minutes, then 27 GPUs, 167.1 minutes in all. The team: up to about 25 sessions at once on average per minute, then 22 GPUs, 150.0 minutes.');
  for (let m = 0; m <= 160; m += 40) {
    add(s, 'line', {x1: x(m), x2: x(m), y1: 0, y2: H - 22, class: 'hl'});
    text(s, x(m) + (m ? 0 : 0), H - 5, m ? m : '0 min', '', m ? 'middle' : 'start');
  }
  TWICE.forEach((r, i) => {
    const mid = i * h1 + h1 / 2 + 14, [a, wait, len, gpus] = r.farm, g = add(s, 'g', {class: 'wipe', style: `--d:${200 + i * 250}`});
    strands(g, {layers: sessionLayers(RUNS[r.key]), bin: 1, at: x, mid, k});
    add(g, 'line', {x1: x(a), x2: x(a + wait), y1: mid, y2: mid, stroke: C.gray, 'stroke-dasharray': '2 4'});
    strands(g, {layers: [{v: Array(24).fill(gpus), fill: C.lime}], bin: (len - wait) / 24, t0: a + wait, at: x, mid, k, even: true});
    text(s, 8, mid - (phone ? 42 : 52), r.name, 't');
    text(s, 8, mid - (phone ? 27 : 36), r.sub);
    const lab = `${r.end.toFixed(1)} min`, ly = mid + gpus * k / 2 + 17;
    text(s, x(a + len), ly, lab, 'b', 'end');
    text(s, x(a + len), mid - gpus * k / 2 - 7, `waited ${wait > 9 ? wait.toFixed(0) : wait.toFixed(1)} min · ${r.label}`, '', 'end');
    
  });
});
(() => {
  const root = $('#d-bars');
  if (!root) return;
  const rows = [['Finer detail', 39, 3], ['More like a photograph', 37, 5], ['The better film frame', 24, 18], ['More alive', 1, 8]];
  root.innerHTML = '<div class="bb-h"><span>← the team</span><span>one session →</span></div>' + rows.map(([n, a, b], i) =>
    `<div class="bb"><span>${n}</span><em>${a} : ${b}</em><div class="growx" style="--d:${300 + i * 90}"><i class="${a > b ? 'win' : ''}" style="flex:${a}"></i><i class="${b > a ? 'win' : ''}" style="flex:${b}"></i></div></div>`).join('');
})();

/* ---------- Fig. 3: one scene ---------- */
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
const pick = (g, x, y, r = 4.5) => { const q = r + 1.2; add(g, 'circle', {cx: x, cy: y, r: r + 4, fill: '#0a0c0f'}); add(g, 'path', {d: `M${x - q} ${y}L${x} ${y - q}L${x + q} ${y}L${x} ${y + q}Z`, fill: C.lime}); };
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
mount('#d-scene', (root, w) => {
  const D = RUNS.river, layers = sessionLayers(D), vertical = w < 640, input = $('#fig-3 input');
  const label = 'Sessions at work over 151.7 minutes, stage by stage: research 4 sessions, lead 1, build 20, look 126, shots 552, repair 60, finish 162, then 71 GPUs render 720 frames. The number at once swells and narrows from one stage to the next and peaks at 42. Look, shots, repair and finish each end in a vote.';
  let s, line, read, at;
  if (!vertical) {
    const top = 48, k = Math.min(3.1, w / 340), mid = top + 116, H1 = mid + 122, p = 7, xs = m => m / 151.72 * w;
    const rowsOf = st => Math.ceil(marks(st).length / Math.max(1, Math.floor((xs(st[2]) - xs(st[1]) - 8) / p)));
    const deep = Math.max(...ST.map(rowsOf)), H = H1 + 26 + deep * p + 24;
    s = canvasOf(root, w, H, label);
    ST.forEach((st, i) => {
      const x0 = xs(st[1]), x1 = xs(st[2]);
      if (i) add(s, 'line', {x1: x0, x2: x0, y1: 4, y2: H - 4, class: 'hl'});
      text(s, x0 + (i ? 7 : 0), 15, st[0], 't');
      text(s, x0 + (i ? 7 : 0), 32, MIN[i] + (x1 - x0 > 90 ? ' min' : ''));
      const g = add(s, 'g', {class: 'fade', style: `--d:${150 + st[1] / 151 * 950}`}), ms = marks(st), per = Math.max(1, Math.floor((x1 - x0 - 8) / p));
      ms.forEach((m, q) => mark(g, m, x0 + (i ? 10.5 : 3.5) + (q % per) * p, H1 + 26 + Math.floor(q / per) * p, 2.75));
      text(g, x0 + (i ? 7 : 0), H1 + 10, st[3] ? ms.length + (x1 - x0 > 120 ? ' sessions' : '') : '71 GPUs', 'b');
    });
    at = m => xs(m);
    const g = add(s, 'g', {class: 'wipe', style: '--d:150'});
    strands(g, {layers, bin: D.bin, at, mid, k});
    farmStrands(g, {at, mid, k});
    /* 18 programs at once: three candidates for each of six shots are locked before the vote */
    text(add(s, 'g', {class: 'fade', style: '--d:850'}), xs(101), mid - 9 * k - 11, '18 locks', '', 'middle');
    VOTED.forEach(i => pick(add(s, 'g', {class: 'fade', style: `--d:${250 + ST[i][2] / 151 * 950}`}), xs(ST[i][2]), mid));
    line = add(s, 'g');
    add(line, 'line', {y1: top - 6, y2: H1 - 8, stroke: '#fff', 'stroke-opacity': .55});
    read = add(line, 'g');
    add(read, 'text', {y: top + 4, class: 'b'}); add(read, 'text', {y: top + 20}); add(read, 'text', {y: top + 35});
  } else {
    const ky = 5.7, k = 1.5, mid = 55, x0 = 124, p = 6.2, y = m => 6 + m * ky, H = 6 + 151.72 * ky + 8, per = Math.floor((w - x0) / p);
    s = canvasOf(root, w, H, label);
    ST.forEach((st, i) => {
      const y0 = y(st[1]);
      if (i) add(s, 'line', {x1: 0, x2: w, y1: y0, y2: y0, class: 'hl'});
      text(s, x0, y0 + 14, st[0], 't');
      const ms = marks(st);
      text(s, w, y0 + 14, st[3] ? `${ms.length} · ${MIN[i]} min` : '71 GPUs · 11.0 min', '', 'end');
      const g = add(s, 'g');
      ms.forEach((m, q) => mark(g, m, x0 + 3 + (q % per) * p, y0 + 23.5 + Math.floor(q / per) * (i === 6 || i === 3 ? 5.6 : p), 2.45));
    });
    at = y;
    const g = add(s, 'g');
    strands(g, {layers, bin: D.bin, at, mid, k, vertical: true, ease: 8, sw: .64});
    farmStrands(g, {at, mid, k, vertical: true, sw: .64, bead: .9});
    text(s, mid + 9 * k + 10, y(101) + 4, '18 locks');
    VOTED.forEach(i => pick(g, mid, y(ST[i][2]), 3.6));
  }
  $('.scrub', root.parentNode).hidden = vertical;
  if (vertical || !input) return;
  const [a, b, c] = $$('text', read);
  const set = m => {
    const i = Math.min(D.codex.length - 1, Math.round(m / D.bin)), st = ST.find(q => m < q[2]) || ST[7], X = at(m), right = X > w - 190;
    line.setAttribute('transform', `translate(${X.toFixed(1)} 0)`);
    [a, b, c].forEach(e => { e.setAttribute('x', right ? -9 : 9); e.setAttribute('text-anchor', right ? 'end' : 'start'); });
    const f = Math.round((m - D.farm0) / D.farmBin), cards = f >= 0 ? D.farm[f] || 0 : 0;
    a.textContent = `minute ${Math.round(m)} · ${st[0].toLowerCase()}`;
    b.textContent = cards ? `${Math.round(cards)} GPUs rendering` : `${Math.round(D.codex[i])} Codex, ${Math.round(D.claude[i])} Claude`;
    c.textContent = cards ? '' : D.code[i] >= .5 ? `${Math.round(D.code[i])} programs` : '';
    input.setAttribute('aria-valuetext', a.textContent + ', ' + b.textContent);
  };
  input.oninput = () => set(+input.value);
  s.onpointermove = e => { const r = s.getBoundingClientRect(); const m = Math.max(0, Math.min(151.5, (e.clientX - r.left) / r.width * 151.72)); input.value = m; set(m); };
  set(+input.value);
});

/* ---------- Fig. 4: a blind vote ---------- */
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
    if (i % 3 === 0) h += `<p class="fr">${fr[f]}</p>`;
    h += `<div class="bal ${left === 'a' ? 'swap' : ''} fade" style="--d:${200 + i * 90}"><div class="bal-h"><i class="ag ${seat}"></i>${seat === 'codex' ? 'Codex' : 'Claude'}<em>${sec} s</em></div>
      <div class="pair"><div class="side${left === pick ? ' pick' : ''}">${reel(left)}</div><div class="side${right === pick ? ' pick' : ''}">${reel(right)}</div></div>
      <div class="sides"><span>left</span><span>right</span><span>before</span><span>after</span></div>
      <span class="sr">${fr[f]}: left was ${left === 'a' ? 'after' : 'before'} the repair; picked ${pick === 'a' ? 'after' : 'before'}</span></div>`;
  });
  const field = (n, lit, hue) => {
    const per = n > 300 ? 54 : 36, p = 7, W = per * p, H = Math.ceil(n / per) * p;
    let c = '';
    for (let i = 0; i < n; i++) c += `<circle cx="${(i % per) * p + 3.5}" cy="${Math.floor(i / per) * p + 3.5}" r="2.3" ${i < lit ? `fill="${hue}"` : 'fill="#343a42"'}/>`;
    return `<svg viewBox="0 0 ${W} ${H}" style="--part:${per / 54}" role="img" aria-label="${lit} of ${n} ballots named a side">${c}</svg>`;
  };
  root.innerHTML = `<div class="vote"><div class="cards">${h}</div><div class="vote-r">
      <div class="seg" role="group" aria-label="View"><button type="button" aria-pressed="true" data-v="blind">As the judges saw it</button><button type="button" aria-pressed="false" data-v="open">Unblinded</button></div>
      <div class="count" aria-live="polite"><div><b>2</b><span>picked the left</span></div><div><b>7</b><span>picked the right</span></div></div>
      <p></p></div></div>
    <div class="ctrl"><div><h4>The same picture on both sides</h4><p>How often did a seat still name a side?</p></div>
      <div>${field(432, 28, C.codex)}<p class="mono">Codex seats: 28 of 432 ballots</p></div><div>${field(288, 0, C.claude)}<p class="mono">Claude seats: 0 of 288 ballots</p></div></div>`;
  const vote = $('.vote', root), btns = $$('.seg button', root), num = $$('.count div', root), note = $('.vote-r p', root);
  const view = open => {
    vote.classList.toggle('open', open);
    btns.forEach(b => b.setAttribute('aria-pressed', String((b.dataset.v === 'open') === open)));
    num[0].lastChild.textContent = open ? 'keep the old version' : 'picked the left';
    num[1].lastChild.textContent = open ? 'keep the repair' : 'picked the right';
    num[1].className = open ? 'win' : '';
    note.textContent = open
      ? 'Sorted by version. The upper reel now blurs as it turns; one judge read that as motion, another as a smear. The repair goes into the film.'
      : 'Two pictures, no names, a different order from seat to seat. The answer is left, right or tie, with one sentence of reason.';
  };
  btns.forEach(b => b.onclick = () => { root.dataset.touched = 1; view(b.dataset.v === 'open'); });
  view(true);
  /* on arrival: first what the judges saw, then the count */
  root.closest('.fig').addEventListener('figplay', () => {
    if (root.dataset.touched) return;
    view(false);
    setTimeout(() => root.dataset.touched || view(true), 3600);
  }, {once: true});
})();

/* ---------- Fig. 5: the GPUs of the session nodes ---------- */
const LEVEL = ['#1f252c', '#3f4853', '#5b6673', '#7b8795', '#9da8b5', '#c3cbd5', '#f2f4f7'];
mount('#d-gpus', (root, w) => {
  const phone = w < 640, x = m => Math.min(w, m / 151.72 * w), u = phone ? 3 : 4, gap = phone ? 4 : 5, top = phone ? 20 : 28;
  const H0 = top + 56 * u + 11 * gap, H = H0 + (phone ? 98 : 24), f = v => v.toFixed(1);
  const s = canvasOf(root, w, H, 'Twelve nodes with 56 GPUs over 151.7 minutes. One node is there from the start, a second comes when building begins, a third at minute 46, two more at minute 104, seven between minutes 128 and 134. Up to six sessions share a GPU. From minute 124 on, GPUs without a session render final frames. Of all GPU minutes 51.7 percent held sessions, 20.7 percent rendered final frames and 27.5 percent stood empty.');
  /* a stage line ends where the last node of that minute ends */
  const foot = m => RUNS.seats.reduce((q, [from, rows]) => from <= m + 1 ? q + rows.length * u + gap : q, top) - gap + 3;
  add(s, 'line', {x1: 0, x2: w, y1: H0 + 3, y2: H0 + 3, class: 'hl'});
  ST.forEach((st, i) => {
    const x0 = x(st[1]);
    if (i) add(s, 'line', {x1: x0, x2: x0, y1: 2, y2: foot(st[1]), class: 'hl'});
    if (x(st[2]) - x0 > st[0].length * 7.6 + 9) text(s, x0 + (i ? 7 : 0), 12, st[0], 't');
  });
  const g = add(s, 'g', {class: 'wipe', style: '--d:150;--w:1.8s'}), d = {};
  let y = top;
  RUNS.seats.forEach(([from, rows], n) => {
    const y0 = y;
    rows.forEach(r => {
      for (let i = 0, j; i < r.length; i = j) {
        for (j = i + 1; r[j] === r[i];) j++;
        d[r[i]] = (d[r[i]] || '') + `M${f(x(from + i))} ${y}H${f(x(from + j))}v${u - 1}H${f(x(from + i))}z`;
      }
      y += u;
    });
    if (from) text(g, x(from) - 8, (y0 + y) / 2 + 3, `node ${n + 1}`, 'over', 'end');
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
    add(b, 'rect', {x: bx, y: by, width: l - 2, height: phone ? 9 : 12, rx: 2, fill});
    text(b, tx, by + (phone ? 34 : 42), `${v} %`, 'num', an);
    text(b, tx, by + (phone ? 50 : 60), name, '', an);
    bx += l;
  });
  /* pointing at a minute reads it out in the header */
  const read = $('#gpu-read'), rest = read.dataset.rest || (read.dataset.rest = read.textContent), line = add(s, 'line', {y1: top - 6, y2: H0, stroke: '#fff', 'stroke-opacity': .55, visibility: 'hidden'});
  s.onpointermove = e => {
    const r = s.getBoundingClientRect(), m = Math.max(0, Math.min(151, Math.floor((e.clientX - r.left) / r.width * 151.72))), at = RUNS.seats.flatMap(([from, rows]) => m < from ? [] : rows.map(q => q[m - from]));
    const held = at.filter(q => q > '0' && q < '7');
    line.setAttribute('x1', x(m + .5)); line.setAttribute('x2', x(m + .5)); line.setAttribute('visibility', 'visible');
    read.textContent = `minute ${m} · ${at.length} GPUs: ${held.length} with ${sum(held.map(Number))} sessions, ${at.filter(q => q === 'F').length} rendering, ${at.filter(q => q === '0').length} empty`;
  };
  s.onpointerleave = () => { line.setAttribute('visibility', 'hidden'); read.textContent = rest; };
});

/* ---------- Fig. 6: a film ---------- */
mount('#d-film-old', (root, w) => {
  const D = RUNS.river, phone = w < 640, rw = phone ? (w - 22) / 2 : Math.min(262, (w - 616) / 2), rh = 46, k = .62;
  /* one strand for three workers here: a small copy of Fig. 3 */
  const third = v => v.map(q => q > .5 ? Math.max(1, q / 3) : 0), small = (g, x, y, i) => add(add(g, 'g', {class: 'fade', style: `--d:${450 + i * 60}`}), 'use', {href: '#one-scene', x, y});
  const scene = svg => {
    const e = add(add(svg, 'defs'), 'g', {id: 'one-scene'}), at = m => m / 151.72 * rw, o = {at, mid: 0, k: 1.6, ease: 5, sw: .7, lim: rw};
    strands(e, {...o, layers: [{v: third(D.codex), fill: C.codex}, {v: third(D.claude), fill: C.claude}, {v: third(D.code), fill: C.prog, thin: .6}], bin: D.bin});
    farmStrands(e, {at, mid: 0, k: 1.55, sw: .66, every: 3, bead: 0});
  };
  const label = 'A film: research, then a showrunner, then ten scenes in two groups of five running side by side, then one editor and a cut checked by judges.';
  const agent = (s, x, y, r = 7, f = '#dfe4ea') => add(s, 'circle', {cx: x, cy: y, r, fill: f});
  if (!phone) {
    const H = 5 * rh + 34, mid = 17 + 5 * rh / 2, xS = 222, xA = 290, xB = xA + rw + 30, xE = xB + rw + 74, s = canvasOf(root, w, H, label), soft = 'rgba(255,255,255,.2)';
    const fan = (x0, y0, x1, y1, d) => add(s, 'path', {d: `M${x0} ${y0}C${(x0 + x1) / 2} ${y0} ${(x0 + x1) / 2} ${y1} ${x1} ${y1}`, fill: 'none', stroke: soft, pathLength: 1, class: 'line', style: `--d:${d}`});
    scene(s);
    const link = (a, b) => add(s, 'line', {x1: a, x2: b, y1: mid, y2: mid, stroke: soft});
    /* brief */
    const b = add(s, 'g'); add(b, 'rect', {x: 1, y: mid - 17, width: 26, height: 34, rx: 3, fill: 'none', stroke: C.prog});
    [0, 1, 2, 3].forEach(i => add(b, 'line', {x1: 6, x2: i === 3 ? 15 : 22, y1: mid - 9 + i * 6, y2: mid - 9 + i * 6, stroke: C.prog}));
    text(s, 1, mid - 28, 'brief', 't');
    link(33, 66);
    [[-7, -7], [7, -7], [-7, 7], [7, 7]].forEach(([a, c]) => agent(s, 84 + a, mid + c, 5));
    text(s, 72, mid - 28, 'research', 't'); text(s, 72, mid + 38, '29.9 min');
    link(102, xS - 14);
    /* names sit on the free side of a node, away from the lines that fan out of it */
    agent(s, xS, mid, 8.5); text(s, xS + 8, mid - 28, 'showrunner', 't', 'end'); text(s, xS + 8, mid + 38, '81.4 min', '', 'end');
    for (let i = 0; i < 5; i++) {
      const y = 17 + rh * (i + .5);
      fan(xS + 13, mid, xA - 6, y, 200 + i * 40);
      add(s, 'line', {x1: xA + rw + 5, x2: xB - 5, y1: y, y2: y, stroke: 'rgba(255,255,255,.18)', 'stroke-dasharray': '2 4'});
      small(s, xA, y, i); small(s, xB, y, i + 5);
      fan(xB + rw + 6, y, xE - 13, mid, 800 + i * 40);
    }
    text(s, xA, 8, 'scenes, five at a time'); text(s, xB + rw, rw < 180 ? H - 2 : 8, 'one scheduler each', '', 'end');
    agent(s, xE, mid, 8.5); text(s, xE - 8, mid - 28, 'editor', 't'); text(s, xE - 8, mid + 38, '13.1 min');
    const x2 = xE + 74; link(xE + 13, x2 - 7);
    [0, 1, 2].forEach(i => [0, 1, 2].forEach(j => add(s, 'circle', {cx: x2 + 5 + i * 12, cy: mid - 12 + j * 12, r: 4, fill: 'none', stroke: '#dfe4ea', 'stroke-width': 1.3})));
    text(s, x2, mid - 28, 'cut', 't'); text(s, x2, mid + 38, '35.2 min');
    const x3 = x2 + 68; link(x2 + 41, x3 - 6);
    add(s, 'rect', {x: x3, y: mid - 9, width: w - x3, height: 18, rx: 4, fill: C.lime, class: 'growx', style: '--d:1100'});
    text(s, x3, mid - 28, 'film', 't'); text(s, x3, mid + 38, '208.4 s');
  } else {
    const H = 5 * rh + 252, s = canvasOf(root, w, H, label), y0 = 118, col = [0, rw + 22], c = w / 2;
    scene(s);
    [[-6, -6], [6, -6], [-6, 6], [6, 6]].forEach(([a, b]) => agent(s, c + a, 12 + b, 4.4));
    text(s, c + 24, 9, 'research', 't'); text(s, c + 24, 24, '29.9 min');
    add(s, 'line', {x1: c, x2: c, y1: 26, y2: 52, stroke: 'rgba(255,255,255,.2)'});
    agent(s, c, 60, 8); text(s, c + 24, 57, 'showrunner', 't'); text(s, c + 24, 72, '81.4 min');
    col.forEach(x => add(s, 'path', {d: `M${c} 70C${c} 96 ${x + rw / 2} 78 ${x + rw / 2} 104`, fill: 'none', stroke: 'rgba(255,255,255,.2)'}));
    for (let i = 0; i < 10; i++) small(s, col[i % 2], y0 + rh * (Math.floor(i / 2) + .5), i);
    const y1 = y0 + 5 * rh + 8;
    col.forEach(x => add(s, 'path', {d: `M${x + rw / 2} ${y1}C${x + rw / 2} ${y1 + 26} ${c} ${y1 + 8} ${c} ${y1 + 34}`, fill: 'none', stroke: 'rgba(255,255,255,.2)'}));
    agent(s, c, y1 + 44, 8); text(s, c + 24, y1 + 41, 'editor', 't'); text(s, c + 24, y1 + 56, '13.1 min');
    add(s, 'line', {x1: c, x2: c, y1: y1 + 54, y2: y1 + 70, stroke: 'rgba(255,255,255,.2)'});
    [-1, 0, 1].forEach(i => add(s, 'circle', {cx: c + i * 12, cy: y1 + 78, r: 4, fill: 'none', stroke: '#dfe4ea', 'stroke-width': 1.3}));
    text(s, c + 24, y1 + 75, 'cut, with judges', 't'); text(s, c + 24, y1 + 90, '35.2 min');
    add(s, 'line', {x1: c, x2: c, y1: y1 + 86, y2: y1 + 106, stroke: 'rgba(255,255,255,.2)'}); add(s, 'rect', {x: c - 24, y: y1 + 108, width: 48, height: 11, rx: 3, fill: C.lime}); text(s, c + 36, y1 + 118, 'film', 't');
  }
});

/* ---------- Fig. 7: seven films, one dot per session ---------- */
const rgb = k => { const b = atob(DOTS[k].d), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
window.dotColours = rgb;
const FILMS = [
  ['apollo', 'Apollo 11', '232 s', '14,271', '23,381', '500', 'https://nanolize.github.io/nano-apollo-11/', 'The lunar module Eagle over the Moon'],
  ['elevator', 'Space Elevator', '28 s', '1,103', '1,833', '39', 'https://github.com/NVlabs/nanolize/tree/code2video-space-elevator', 'A cargo car at an orbital station above the night side of the Earth'],
  ['interstellar', 'Nano Interstellar', '30 s', '761', '1,039', '25', 'https://nanolize.github.io/nano-interstellar/', 'A black hole with a glowing disk'],
  ['rally', 'Rally in the Rain', '40 s', '515', '6,281', '731', 'https://github.com/NVlabs/nanolize/tree/code2video-rally', 'The cockpit of a rally car on a wet forest road'],
  ['bowl', 'The Last Bowl', '30 s', '364', '1,088', '41', 'https://github.com/NVlabs/nanolize/tree/code2video-last-bowl', 'A bowl of wonton soup'],
  ['watch', 'The Watchmaker', '15 s', '181', '548', '25', 'https://github.com/NVlabs/nanolize/tree/code2video-watchmaker', 'The movement of a pocket watch'],
  ['relay', 'Relay Station', '15 s', '172', '598', '23', 'https://github.com/NVlabs/nanolize/tree/code2video-relay-station', 'A radio relay station in a blizzard']];
mount('#d-seven', (root, w) => {
  const wide = w > 900, p = wide ? 4.15 : w / 159, dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1)), six = document.createElement('div');
  six.className = 'six';
  FILMS.forEach(([k, name, len, n, tok, gpu, url, alt], i) => {
    const {c, n: N} = DOTS[k], rows = Math.ceil(N / c), W = c * p, H = rows * p, a = document.createElement('a'), cv = document.createElement('canvas'), pic = document.createElement('span'), im = new Image();
    a.className = 'film fade' + (i ? '' : ' big'); a.style.setProperty('--d', 150 + i * 130); a.href = url; a.title = 'Watch on X';
    pic.className = 'pic'; pic.style.cssText = `width:${W}px;height:${H}px`;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.cssText = `width:${W}px;height:${H}px`;
    const x = cv.getContext('2d'), d = rgb(k), q = p * dpr, r = q * .435;
    x.beginPath();
    for (let j = 0; j < N; j++) {
      const R = d[j * 3], G = d[j * 3 + 1], B = d[j * 3 + 2], lift = v => Math.min(255, 22 + v * 1.02 | 0);
      x.fillStyle = `rgb(${lift(R)},${lift(G)},${lift(B)})`;
      x.beginPath(); x.arc((j % c + .5) * q, ((j / c | 0) + .5) * q, r, 0, 6.2832); x.fill();
    }
    im.src = `assets/f-${k}.webp`; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `${alt}, drawn as ${n} dots`);
    pic.append(cv, im);
    /* a window onto the real frame passes over the dots once, as the figure enters */
    if (!calm) { const peek = document.createElement('i'); peek.className = 'peek'; peek.append(im.cloneNode()); pic.append(peek); }
    a.append(pic);
    a.insertAdjacentHTML('beforeend', i
      ? `<b>${name}</b><span class="l">${n} sessions · ${len}</span><span class="l">${tok} M tokens<i> · </i><u>${gpu} GPU h</u></span>`
      : `<b>${name}</b><span class="l">${n} sessions · ${len} of film<i> · </i><u>${tok} M tokens · ${gpu} GPU hours</u></span>`);
    (i ? six : root).append(a);
  });
  root.append(six);
});

/* ---------- Fig. 8: the same configuration, twice ---------- */
/* name, note, [run, minutes, share %] twice, direct pair */
const PAIRS = [
  ['Robot arm', 'control', ['c', 113.8, 60], ['c2', 114.9, 30], [85, 15]],
  ['Robot arm', 'six options on', ['y', 108.9, 27], ['y2', 116.6, 78], [5, 95]],
  ['Robot arm', 'motion options on', ['z', 119.3, 80], ['z2', 118.2, 65], [78, 22]],
  ['Forklift operator', 'control', ['off', 138.8, 56], ['off2', 133.6, 90], [40, 60]],
  ['Forklift operator', 'figure option on', ['on', 137.4, 7], ['on2', 134.7, 47], [15, 85]]];
mount('#d-runs', (root, w) => {
  const phone = w < 640, L = phone ? 0 : 190, end = 0, gap = phone ? 26 : 56, tw = (w - L - end - gap * (phone ? 1 : 2)) / 2;
  const x1 = L, x2 = L + tw + gap, rh = phone ? 82 : 58, top = phone ? 26 : 46, H = top + rh * 5 + (phone ? 34 : 30);
  const s = canvasOf(root, w, H, PAIRS.map(p => `${p[0]}, ${p[1]}: ${p[2][1]} and ${p[3][1]} minutes; head to head ${p[4][0]} to ${p[4][1]}`).join('. '));
  const xm = m => x1 + m / 171 * tw, xs = v => x2 + v / 100 * tw;
  text(s, x1, 13, phone ? 'Minutes' : 'Minutes, start to film', 't'); text(s, x2, 13, w < 980 ? 'Head to head' : 'Head to head, share of 40 blind ballots', 't');
  const grid = X => phone ? PAIRS.forEach((_, i) => { const y = top + rh * (i + .5) + 8; add(s, 'line', {x1: X, x2: X, y1: y - 5, y2: y + 5, class: 'hl'}); }) : add(s, 'line', {x1: X, x2: X, y1: top - 8, y2: H - 26, class: 'hl'});
  [0, 60, 120].forEach(m => { grid(xm(m)); text(s, xm(m), H - 8, m ? m : '0 min', '', m ? 'middle' : 'start'); });
  [0, 50, 100].forEach(v => { grid(xs(v)); text(s, xs(v), H - 8, v + ' %', '', v === 0 ? 'start' : v === 100 ? 'end' : 'middle'); });
  PAIRS.forEach(([n, note, a, b, d], i) => {
    const y = top + rh * (i + .5) + (phone ? 8 : 0), name = `${n}`;
    if (phone) { const e = text(s, 0, y - 24, n, 't'); add(e, 'tspan', {dx: 7, style: 'font-weight:400;font-size:12px;fill:#a5adb9'}, note); }
    else { text(s, 0, y - 2, name, 't'); text(s, 0, y + 15, note, 's'); }
    [[xm, 1, C.ink], [xs, 2, C.lime]].forEach(([f, q, col]) => {
      const A = f(q === 1 ? a[1] : d[0]), B = f(q === 1 ? b[1] : d[1]), mid = (A + B) / 2;
      add(s, 'line', {x1: q === 1 ? x1 : x2, x2: (q === 1 ? x1 : x2) + tw, y1: y, y2: y, class: 'hl'});
      add(s, 'line', {x1: A, x2: B, y1: y, y2: y, stroke: col, 'stroke-width': 3, 'stroke-opacity': .42, class: 'fade', style: '--d:1000'});
      [[A, a, B, d[0]], [B, b, A, d[1]]].forEach(([X, r, O, hv], j) => {
        const g = add(s, 'g', {class: 'from', style: `--x:${(mid - X).toFixed(1)}px;--d:${450 + i * 90}`});
        add(g, 'circle', {cx: X, cy: y, r: 6.5, fill: j ? '#0a0c0f' : col, stroke: j ? col : '#0a0c0f', 'stroke-width': 2});
        const lab = q === 1 ? r[1].toFixed(1) : hv + ' %';
        /* labels sit outside the pair, so two close dots never print over each other */
        const left = X < O || (X === O && !j);
        if (!phone) text(g, X + (left ? -13 : 13), y + 4, lab, '', left ? 'end' : 'start');
        else if (q === 2) text(g, X, y + 24, hv, '', 'middle');
      });
      if (q === 1 && phone) text(s, mid, y + 24, `${Math.min(a[1], b[1])}–${Math.max(a[1], b[1])}`, '', 'middle');
    });
  });
});

/* ---------- Fig. 9: the critical path ---------- */
/* stage, minutes; then step, note, start, minutes, kind. Stages and steps are both on record; a step is drawn
   from the start of its stage, right after the one before it */
const STAGES = [['lead', 12.3], ['build', 25.8], ['', 1], ['shots', 35], ['repair', 24.6], ['finish', 14.5]];
const PATH = [['Lead', 'one session plans the film', 0, 8, 'a'], ['Package', 'the slowest of several authors', 12.3, 17.9, 'a'], ['Integration', 'puts the parts together', 30.2, 7.7, 'a'],
  ['Shot', 'one author', 39.1, 22.7, 'a'], ['Lock', 'proof pictures, on one GPU', 61.8, 11.1, 'p'], ['Repair', 'one author', 74.1, 11.4, 'a'], ['Lock again', 'on one GPU', 85.5, 8.4, 'p'],
  ['Farm', '240 frames, all free GPUs', 98.7, 2.8, 'f'], ['Sound', 'starts with the farm', 98.7, 13.8, 'a']];
mount('#d-path', (root, w) => {
  const phone = w < 640, L = phone ? 0 : 336, R = phone ? 6 : 8, rh = phone ? 44 : 31, bh = 12, top = 30, x = m => L + m / 113.8 * (w - L - R), H = top + rh * PATH.length + 6, white = '#dfe4ea';
  const s = canvasOf(root, w, H, 'Critical path of one run of 113.8 minutes: ' + PATH.map(p => `${p[0]} ${p[3]} minutes`).join(', '));
  let t = 0;
  STAGES.forEach(([n, m], i) => {
    if (i % 2 === 0) add(s, 'rect', {x: x(t), y: top - 6, width: x(t + m) - x(t), height: H - top + 6, fill: '#fff', 'fill-opacity': .028});
    if (i) add(s, 'line', {x1: x(t), x2: x(t), y1: 6, y2: phone ? top - 6 : H, class: 'hl'});
    if (n) text(s, x(t) + (i ? 7 : phone ? 0 : 7), 15, phone ? n : `${n} ${m.toFixed(1)}`);
    t += m;
  });
  PATH.forEach(([n, note, from, m, k], i) => {
    const y = top + i * rh + (phone ? 27 : 14), X = x(from), W = x(from + m) - X, d = 120 + i * 95, q = PATH[i + 1];
    if (!phone) { text(s, 0, y + 4, n, 't'); text(s, 84, y + 4, note, 's'); text(s, L - 26, y + 4, m, 'b', 'end'); }
    else { const e = text(s, 6, y - 12, n, 't'); add(e, 'tspan', {dx: 7, style: 'font-weight:400;font-size:12px;fill:#a5adb9'}, note); text(s, w - 6, y - 12, m, 'b', 'end'); }
    /* what waits for what */
    if (q && !phone) { const E = k === 'f' ? X : X + W, F = x(q[2]), y2 = y + rh; add(s, 'path', {d: F - E > 3 ? `M${E.toFixed(1)} ${y + bh / 2}V${y2}H${(F - 2).toFixed(1)}` : `M${F.toFixed(1)} ${y + bh / 2}V${y2 - bh / 2}`, fill: 'none', stroke: 'rgba(255,255,255,.36)', 'stroke-dasharray': F - E > 3 ? '2 3' : null, class: 'fade', style: `--d:${d + 350}`}); }
    add(s, 'rect', {x: X, y: y - bh / 2, width: W, height: bh, rx: k === 'a' ? bh / 2 : 1.5, fill: k === 'a' ? white : k === 'f' ? C.lime : '#0a0c0f', stroke: k === 'p' ? white : null, 'stroke-width': 1.3, class: 'growx', style: `--d:${d}`});
  });
});

/* ---------- the road ahead: six small drawings in the same language ---------- */
(() => {
  const W = 300, H = 132, white = '#dfe4ea', soft = 'rgba(255,255,255,.28)';
  const c = (x, y, r = 7, a = '') => `<circle cx="${x}" cy="${y}" r="${r}" ${a || `fill="${white}"`}/>`, nc = (x, y, r = 7) => c(x, y, r, `fill="none" class="new" stroke-width="1.6"`);
  const l = (d, a = '') => `<path d="${d}" fill="none" ${a || `stroke="${soft}"`}/>`, nl = d => l(d, 'class="new way" stroke-width="1.5"'), ns = d => l(d, 'class="new" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"');
  const t = (x, y, s, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}">${s}</text>`;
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
      nl('M140 26C162 26 162 66 178 66') + nl('M140 106C162 106 162 66 178 66') + l('M140 66H178') + seat(190, 57, C.codex) + seat(190, 76, C.claude) + t(190, 104, 'vote') +
      l('M203 66H224') + [20, 43, 66, 89, 112].map(y => l(`M224 66C240 66 240 ${y} 256 ${y}`) + c(264, y, 5)).join('')],
    stairs: ['Five steps in a row today; the same steps overlapped next',
      t(0, 14, 'today', 'start') + [0, 1, 2, 3, 4].map(i => sq(i * 58, 24 + i * 5, 54, 8, `fill="${white}"`, 4)).join('') +
      t(0, 82, 'next', 'start') + [0, 1, 2, 3, 4].map(i => sq(i * 34, 92 + i * 8, 54, 7, N, 3.5)).join('') + l('M190 88V130', `stroke="${soft}"`) + l('M286 22V130', `stroke="${soft}"`) + nl('M282 74H200') + ns('M206 69L199 74L206 79')],
    back: ['Findings about motion run back to the author of the motion',
      l('M36 84H88M112 84H164M188 84H240') + [24, 100, 176, 252].map(x => c(x, 84, 9)).join('') + ['motion', 'build', 'shots', 'repair'].map((s, i) => t(24 + i * 76, 112, s)).join('') +
      nl('M176 70C172 18 30 18 25 66') + ns('M18 60L25 69L32 60') + t(100, 20, 'finding')],
    judges: ['Judges tested on a picture with a known fault',
      sq(6, 34, 62, 40, P, 3) + c(32, 54, 9, P) + sq(82, 34, 62, 40, P, 3) + c(108, 54, 9, P) + ns('M126 40l8 8m0-8l-8 8') + t(37, 94, 'sound') + t(113, 94, 'known fault') +
      l('M150 54C168 54 168 34 184 34M150 54C168 54 168 74 184 74') + seat(196, 34, C.codex) + seat(196, 74, C.claude) +
      nl('M208 34H240') + nl('M208 74H240') + ask(254, 39) + ask(254, 79) + t(254, 104, 'who sees it?')],
    repeat: ['One run per side today; many runs per side next',
      l('M0 40H300M0 96H300') + t(0, 22, 'option on', 'start') + t(0, 78, 'option off', 'start') +
      c(208, 40, 7) + c(92, 96, 7) + [120, 146, 172, 190, 236, 262].map(x => nc(x, 40, 6)).join('') + [60, 118, 140, 166, 196, 228].map(x => nc(x, 96, 6)).join('') + t(300, 122, 'picture quality →', 'end')],
    else: ['One cluster, one renderer and two model families today; others next',
      sq(106, 46, 88, 40, `fill="none" stroke="${white}" stroke-width="1.3"`, 5) + l('M112 46v-6h24v6', `stroke="${white}"`) + t(150, 70, 'run folder') +
      l('M106 66H72') + l('M194 58C214 58 214 28 232 28') + sq(24, 50, 44, 32) + [0, 1, 2, 3, 4, 5].map(i => sq(31 + (i % 3) * 11, 57 + (i > 2 ? 11 : 0), 7, 7, `fill="${white}"`, 1)).join('') + t(46, 100, 'cluster') +
      c(241, 28, 7, `fill="${C.codex}"`) + c(256, 28, 7, `fill="${C.claude}"`) + nl('M194 74C214 74 214 104 232 104') + nc(242, 104, 7) + t(258, 108, 'open', 'start') +
      nl('M106 56C90 56 90 24 72 24') + sq(24, 10, 44, 26, N) + nl('M194 66H232') + sq(236, 57, 28, 18, N) + t(270, 70, 'render', 'start')]};
  $$('.gly').forEach(e => { const [label, body] = G[e.dataset.g]; e.innerHTML = `<svg viewBox="-2 0 ${W + 22} ${H}" role="img" aria-label="${label}">${body}</svg>`; });
})();

window.figs = {calm, $, $$, add, text, canvasOf, mount, C};
})();
