/* Figures grafted into the page: the fan of one scene, a film of several scenes, one ballot. Same marks as figures.js:
   circle = agent session, ring = one that proposes or judges, square = program, lime = chosen or rendered. */
(() => {
'use strict';
const {add, text, canvasOf, mount, C, $, $$} = window.figs;
const white = '#dfe4ea', soft = 'rgba(255,255,255,.2)';

/* ---------- one scene: wide inside each step ---------- */
mount('#d-fan', (root, w) => {
  const tall = w < 900, LW = 132, H = tall ? 760 : 300;
  const label = 'Schematic of one scene. A brief goes to one lead, fans out to builders and to proposals for lights and cameras, narrows to one integrator and a blind vote on the light, fans out to candidates for each shot, narrows through a blind vote per shot, a repair of each chosen shot and a vote on each repair, fans out to the GPUs of the farm and ends in one film.';
  const s = canvasOf(root, w, H, label);
  const mid = tall ? LW + (w - LW) / 2 : 138, amp = tall ? (w - LW) / 2 - 10 : 96, a0 = tall ? 22 : 14, a1 = tall ? H - 30 : w - 62;
  const P = (u, v) => tall ? [mid + v * amp, a0 + u * (a1 - a0)] : [a0 + u * (a1 - a0), mid + v * amp];
  const edge = (g, p, q, stroke = soft, o) => { const [x0, y0] = P(...p), [x1, y1] = P(...q), m = tall ? (y0 + y1) / 2 : (x0 + x1) / 2;
    add(g, 'path', {d: tall ? `M${x0} ${y0}C${x0} ${m} ${x1} ${m} ${x1} ${y1}` : `M${x0} ${y0}C${m} ${y0} ${m} ${y1} ${x1} ${y1}`, fill: 'none', stroke, 'stroke-opacity': o}); };
  const dot = (g, p, r = 5) => { const [x, y] = P(...p); add(g, 'circle', {cx: x, cy: y, r, fill: white}); };
  const ring = (g, p, r = 4.3) => { const [x, y] = P(...p); add(g, 'circle', {cx: x, cy: y, r, fill: '#0a0c0f', stroke: white, 'stroke-width': 1.4}); };
  const vote = (g, p, q = 6.5) => { const [x, y] = P(...p); add(g, 'circle', {cx: x, cy: y, r: q + 2.5, fill: '#0a0c0f'}); add(g, 'path', {d: `M${x - q} ${y}L${x} ${y - q}L${x + q} ${y}L${x} ${y + q}Z`, fill: C.lime}); };
  const G = i => add(s, 'g', {class: 'fade', style: `--d:${150 + i * 230}`});
  const name = (u, n, notes) => {
    if (tall) { const y = P(u, 0)[1]; text(s, 0, y - 2, n, 't'); notes.forEach((l, i) => text(s, 0, y + 15 + i * 15, l, 's')); }
    else { const x = P(u, 0)[0], an = u === 0 ? 'start' : 'middle'; text(s, x, 14, n, 't', an); notes.forEach((l, i) => text(s, x, H - 22 + i * 16, l, 's', an)); }
  };
  const uL = .105, uB = .25, uK = .39, uC = .545, uV = .64, uR = .735, uW = .825, uF = .92;
  const B = [-.92, -.74, -.56, -.38, -.2, -.02], Pp = [.3, .48, .66, .84], cand = [-.8, -.62, -.44, -.18, 0, .18, .44, .62, .8], shot = [-.62, 0, .62], gpu = [-.84, -.6, -.36, -.12, .12, .36, .6, .84];
  /* edges first, marks on top */
  let g = G(1); edge(g, [0, 0], [uL, 0]);
  g = G(2); B.forEach(v => edge(g, [uL, 0], [uB, v])); Pp.forEach(v => edge(g, [uL, 0], [uB, v]));
  g = G(3); B.forEach(v => edge(g, [uB, v], [uK, -.47])); Pp.forEach(v => edge(g, [uB, v], [uK, .57]));
  g = G(4); cand.forEach(v => { edge(g, [uK, -.47], [uC, v]); edge(g, [uK, .57], [uC, v], C.lime, .32); });
  g = G(5); cand.forEach((v, i) => edge(g, [uC, v], [uV, shot[i / 3 | 0]]));
  g = G(6); shot.forEach(v => { edge(g, [uV, v], [uR, v], C.lime, .7); edge(g, [uR, v], [uW, v]); });
  g = G(7); gpu.forEach((v, i) => edge(g, [uW, shot[Math.min(2, i * 3 / 8 | 0)]], [uF, v], C.lime, .5));
  g = G(8); gpu.forEach(v => edge(g, [uF, v], [1, 0], C.lime, .5));
  /* brief */
  g = G(0); { const [x, y] = P(0, 0); add(g, 'rect', {x: x - 10, y: y - 13, width: 20, height: 26, rx: 3, fill: '#0a0c0f', stroke: C.prog}); [0, 1, 2, 3].forEach(i => add(g, 'line', {x1: x - 5.5, x2: i === 3 ? x + 1 : x + 5.5, y1: y - 6.5 + i * 4.5, y2: y - 6.5 + i * 4.5, stroke: C.prog})); }
  g = G(1); dot(g, [uL, 0], 7);
  g = G(2); B.forEach(v => dot(g, [uB, v])); Pp.forEach(v => ring(g, [uB, v]));
  g = G(3); dot(g, [uK, -.47], 7); vote(g, [uK, .57]);
  g = G(4); cand.forEach(v => dot(g, [uC, v], 4.6));
  g = G(5); shot.forEach(v => vote(g, [uV, v]));
  g = G(6); shot.forEach(v => { dot(g, [uR, v]); vote(g, [uW, v]); });
  g = G(7); gpu.forEach(v => { const [x, y] = P(uF, v); add(g, 'rect', {x: x - 4.5, y: y - 4.5, width: 9, height: 9, rx: 1.5, fill: C.lime}); });
  g = G(8); { const [x, y] = P(1, 0); add(g, 'rect', tall ? {x: x - 26, y: y - 6, width: 52, height: 12, rx: 3, fill: C.lime} : {x: x - 4, y: y - 9, width: w - x + 4, height: 18, rx: 4, fill: C.lime}); }
  /* the one node nobody chooses between */
  { const [x, y] = P(uL, 0); if (tall) text(s, x + 14, y + 4, 'made once'); else text(s, x, y + 24, 'made once', '', 'middle'); }
  name(0, 'brief', tall ? ['a written brief'] : []);
  name(uL, 'lead', tall ? ['story, a contract', 'for each shot,', 'work packages'] : ['story, shot contracts,', 'work packages']);
  name(uB, 'build', tall ? ['one builder per', 'package; lights and', 'cameras proposed', 'beside'] : ['one builder per package;', 'lights, cameras beside']);
  name(uK, 'look', tall ? ['an integrator;', 'a vote picks', 'the light'] : ['an integrator;', 'a vote picks the light']);
  name(tall ? uC : (uC + uV) / 2, 'shots', tall ? ['one or more', 'candidates per shot;', 'a vote keeps one'] : ['one or more candidates', 'per shot; a vote keeps one']);
  name(tall ? uR : (uR + uW) / 2, 'repair', tall ? ['one fix per shot;', 'a vote: keep it?'] : ['one fix per shot;', 'a vote: keep it?']);
  name(uF, 'farm', tall ? ['every free GPU', 'renders frames'] : ['every free GPU', 'renders frames']);
  if (tall) name(1, 'film', []); else text(s, w, 14, 'film', 't', 'end');
});

/* ---------- a film of several scenes: structure above, the first master's clock to scale below ---------- */
mount('#d-film2', (root, w) => {
  const phone = w < 760, rh = phone ? 26 : 30, T = 899.2;
  const label = 'Above, the structure of a film: research, then a showrunner, then ten scene runs in waves of five, each with its own scheduler, then one editor and a cut read by judges. Below, the 899.2 minutes of the first master of Apollo 11 to scale: research 29.9, showrunner 81.4, scenes 708.1 of which 152.6 paused by the operator, an edit blocked twice and started again by hand, the second edit 13.1, the cut 35.2.';
  const agent = (s, x, y, r = 7) => add(s, 'circle', {cx: x, cy: y, r, fill: white});
  const judge = (s, x, y) => add(s, 'circle', {cx: x, cy: y, r: 4, fill: 'none', stroke: white, 'stroke-width': 1.3});
  const lane = (s, x, y, len, i) => { const g = add(s, 'g', {class: 'fade', style: `--d:${400 + i * 60}`}), a = x + 16, b = x + len, m = (a + b) / 2;
    add(g, 'rect', {x, y: y - 4.5, width: 9, height: 9, rx: 1.5, fill: 'none', stroke: '#d5dae1', 'stroke-width': 1.4});
    add(g, 'path', {d: `M${a} ${y}C${a + 14} ${y - 7} ${m - 20} ${y - 7} ${m} ${y - 7}S${b - 14} ${y - 7} ${b} ${y}C${b - 14} ${y + 7} ${m + 20} ${y + 7} ${m} ${y + 7}S${a + 14} ${y + 7} ${a} ${y}Z`, fill: 'rgba(255,255,255,.1)', stroke: 'rgba(255,255,255,.3)'}); };
  const clock = (s, y, rows) => {
    const x = m => m / T * w, bh = 16;
    const d = add(s, 'defs'), p = add(d, 'pattern', {id: 'hand', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)'});
    add(p, 'rect', {width: 6, height: 6, fill: '#0a0c0f'}); add(p, 'line', {x1: 0, x2: 0, y1: 0, y2: 6, stroke: '#ffffffb0', 'stroke-width': 2});
    const seg = (a, b, o) => add(s, 'rect', {x: x(a) + .5, y, width: Math.max(2, x(b) - x(a) - 1), height: bh, rx: 2, ...o});
    text(s, 0, y - (phone ? 12 : 32), 'The clock of the first master, to scale', 't'); text(s, w, y - (phone ? 12 : 32), phone ? '899.2 min' : '899.2 minutes', 'b', 'end');
    seg(0, 29.9, {fill: white, 'fill-opacity': .55}); seg(30, 111.4, {fill: white});
    seg(111.4, 819.5, {fill: white, 'fill-opacity': .2});
    seg(263, 415.6, {fill: 'url(#hand)', stroke: '#ffffff80'});
    seg(819.5, 846, {fill: 'url(#hand)', stroke: '#ffffff80'}); seg(846, 859.1, {fill: white});
    seg(864, 899.2, {fill: 'none', stroke: white, 'stroke-width': 1.3});
    if (!phone) {
      text(s, 0, y - 8, 'research 29.9'); text(s, x(111.4) + 2, y - 8, 'ten scenes, side by side 708.1'); text(s, x(862), y - 8, 'edit 13.1', '', 'end');
      text(s, x(30), y + bh + 16, 'showrunner 81.4'); text(s, x(263), y + bh + 16, 'paused by hand 152.6'); text(s, w, y + bh + 16, 'cut 35.2', '', 'end');
    } else rows.forEach((l, i) => text(s, 0, y + bh + 18 + i * 17, l));
  };
  if (!phone) {
    const H1 = 5 * rh + 34, mid = 17 + 5 * rh / 2, xS = 222, xA = 290, rw = Math.min(262, (w - 616) / 2), xB = xA + rw + 30, xE = xB + rw + 74, H = H1 + 112, s = canvasOf(root, w, H, label);
    const fan = (x0, y0, x1, y1, d) => add(s, 'path', {d: `M${x0} ${y0}C${(x0 + x1) / 2} ${y0} ${(x0 + x1) / 2} ${y1} ${x1} ${y1}`, fill: 'none', stroke: soft, pathLength: 1, class: 'line', style: `--d:${d}`});
    const link = (a, b) => add(s, 'line', {x1: a, x2: b, y1: mid, y2: mid, stroke: soft});
    const b = add(s, 'g'); add(b, 'rect', {x: 1, y: mid - 17, width: 26, height: 34, rx: 3, fill: 'none', stroke: C.prog});
    [0, 1, 2, 3].forEach(i => add(b, 'line', {x1: 6, x2: i === 3 ? 15 : 22, y1: mid - 9 + i * 6, y2: mid - 9 + i * 6, stroke: C.prog}));
    text(s, 1, mid - 28, 'brief', 't'); link(33, 66);
    [[-7, -7], [7, -7], [-7, 7], [7, 7]].forEach(([a, c]) => agent(s, 84 + a, mid + c, 5));
    text(s, 72, mid - 28, 'research', 't'); link(102, xS - 14);
    agent(s, xS, mid, 8.5); text(s, xS + 8, mid - 28, 'showrunner', 't', 'end');
    for (let i = 0; i < 5; i++) {
      const y = 17 + rh * (i + .5);
      fan(xS + 13, mid, xA - 6, y, 200 + i * 40);
      add(s, 'line', {x1: xA + rw + 5, x2: xB - 5, y1: y, y2: y, stroke: 'rgba(255,255,255,.18)', 'stroke-dasharray': '2 4'});
      lane(s, xA, y, rw, i); lane(s, xB, y, rw, i + 5);
      fan(xB + rw + 6, y, xE - 13, mid, 800 + i * 40);
    }
    text(s, xA, 8, 'ten scenes, in waves of five'); text(s, xB + rw, rw < 230 ? H1 - 3 : 8, 'one scheduler each', '', 'end');
    agent(s, xE, mid, 8.5); text(s, xE - 8, mid - 28, 'editor', 't');
    const x2 = xE + 74; link(xE + 13, x2 - 7);
    [0, 1, 2].forEach(i => [0, 1, 2].forEach(j => judge(s, x2 + 5 + i * 12, mid - 12 + j * 12)));
    text(s, x2, mid - 28, 'cut', 't'); text(s, x2, mid + 38, 'judges');
    const x3 = x2 + 68; link(x2 + 41, x3 - 6);
    add(s, 'rect', {x: x3, y: mid - 9, width: w - x3, height: 18, rx: 4, fill: C.lime, class: 'growx', style: '--d:1100'});
    text(s, x3, mid - 28, 'film', 't'); text(s, x3, mid + 38, '208.4 s');
    clock(s, H1 + 58);
  } else {
    const rw = (w - 22) / 2, y0 = 112, col = [0, rw + 22], c = w / 2, y1 = y0 + 5 * rh + 8, H = y1 + 240, s = canvasOf(root, w, H, label);
    [[-6, -6], [6, -6], [-6, 6], [6, 6]].forEach(([a, b]) => agent(s, c + a, 12 + b, 4.4));
    text(s, c + 24, 16, 'research', 't');
    add(s, 'line', {x1: c, x2: c, y1: 26, y2: 50, stroke: soft});
    agent(s, c, 60, 8); text(s, c + 24, 64, 'showrunner', 't');
    col.forEach(x => add(s, 'path', {d: `M${c} 70C${c} 94 ${x + rw / 2} 76 ${x + rw / 2} 100`, fill: 'none', stroke: soft}));
    for (let i = 0; i < 10; i++) lane(s, col[i % 2], y0 + rh * (Math.floor(i / 2) + .5), rw, i);
    col.forEach(x => add(s, 'path', {d: `M${x + rw / 2} ${y1}C${x + rw / 2} ${y1 + 26} ${c} ${y1 + 8} ${c} ${y1 + 34}`, fill: 'none', stroke: soft}));
    text(s, 0, 16, 'ten scenes,'); text(s, 0, 32, 'a scheduler each');
    agent(s, c, y1 + 44, 8); text(s, c + 24, y1 + 48, 'editor', 't');
    add(s, 'line', {x1: c, x2: c, y1: y1 + 54, y2: y1 + 70, stroke: soft});
    [-1, 0, 1].forEach(i => judge(s, c + i * 12, y1 + 78)); text(s, c + 28, y1 + 82, 'cut, read by judges', 't');
    add(s, 'line', {x1: c, x2: c, y1: y1 + 86, y2: y1 + 104, stroke: soft}); add(s, 'rect', {x: c - 24, y: y1 + 106, width: 48, height: 11, rx: 3, fill: C.lime}); text(s, c + 36, y1 + 116, 'film, 208.4 s', 't');
    clock(s, y1 + 158, ['research 29.9 · showrunner 81.4', 'ten scenes 708.1, of them 152.6 paused', 'edit 13.1 after two blocks · cut 35.2']);
  }
});

/* ---------- one ballot, cast by the reader ---------- */
(() => {
  const jv = $('#jv');
  if (!jv) return;
  const you = $('.jv-you', jv), btns = $$('.jv-btns button', jv);
  btns.forEach(b => b.onclick = () => {
    btns.forEach(x => x.setAttribute('aria-pressed', x === b));
    you.textContent = b.dataset.a === 'tie' ? 'You said tie, and there was nothing to tell apart.' : `You chose the ${b.dataset.a} one.`;
    jv.classList.add('done');
  });
  $('.jv-again', jv).onclick = () => { jv.classList.remove('done'); btns.forEach(x => x.removeAttribute('aria-pressed')); };
})();
})();
