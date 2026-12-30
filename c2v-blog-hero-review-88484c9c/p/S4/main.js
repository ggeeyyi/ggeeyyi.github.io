/* Prototype s-lanes: the display of agent scaling with time on the x-axis.
   One clock in seconds. ?t=SECONDS freezes, ?lang=zh switches every text. */
const SITE = '/nano-code2video-harness-blog/';

(function () {
 'use strict';
 const LIFT = SITE + 'assets/lift/';
 const qs = new URLSearchParams(location.search);
 const ZH = qs.get('lang') === 'zh';
 const L = (a, b) => ZH ? b : a;
 const FROZEN = qs.has('t');
 const DUR = 27;

 // ---- time constants (seconds of this prototype) ----
 const T = {
  lead: .8,         // showrunner -> 5 scene leads
  groups: 2.4,      // first group of builders lands; one group every gstep
  gstep: .6,
  hold: 5.4,        // 62 complete, hold
  pick: 7.4,        // Liftoff's 14 light up
  morph: 8.3,       // 14 dots -> 14 lane heads; tree -> mini tree
  lanes: 9.8,       // lanes, names and axis are in place
  starts: 10.6,     // now-line sweeps the first 40 s
  startsEnd: 12.3,
  zoom: 12.6,       // axis zooms out, 40 s -> 58 min
  sweep: 13.8,      // now-line sweeps the whole job
  sweepEnd: 17.6,
  bracket: 17.6,    // overlap bracket
  sum: 20.3,        // axis zooms out again, 58 min -> 13 h; lanes fold into the clock bar
  chain: 20.9,      // the 14 durations line up end to end
  dock: 24.3        // into the Build tray
 };

 // ---- records (data.js, copied from lift.js) and what is computed from them ----
 const REC = window.LIFTOFF_RECORDS, IV = REC.intervals, CALLS = REC.calls.map(s => Array.from(s, Number));
 const N = IV.length, NB = CALLS[0].length;
 const START = IV.map(v => v[0]), ENDT = IV.map(v => v[1]), DURS = IV.map(v => v[1] - v[0]);
 const LAST_START = Math.max(...START), FIRST_END = Math.min(...ENDT), SPAN = Math.max(...ENDT);
 const SUM = DURS.reduce((a, b) => a + b, 0), OVERLAP = FIRST_END - LAST_START;
 const CUM = [0]; DURS.forEach((d, i) => CUM.push(CUM[i] + d));
 const cumCalls = [0];
 for (let j = 0; j < NB; j++) { let s = 0; for (let i = 0; i < N; i++) s += CALLS[i][j]; cumCalls.push(cumCalls[j] + s) }
 const TOTAL_CALLS = cumCalls[NB];
 // one column per minute for the small versions of a lane (chain segment, tray foot)
 const AGG = CALLS.map((row, i) => {
  const j0 = Math.floor(START[i] / 10), j1 = Math.ceil(ENDT[i] / 10), out = [];
  for (let j = j0; j < j1; j += 6) { let s = 0, n = 0; for (let k = j; k < Math.min(j1, j + 6); k++) { s += row[k] || 0; n++ } out.push(s / n) }
  return out
 });
 const V1 = 3480, V2 = 46800;   // right edge of the axis after each zoom: 58 min, 13 h

 // ---- words ----
 const taskEN = ['Launch site', 'Launch deck', 'Tower steel', 'Tower crown', 'Swing arms', 'Saturn V', 'Fin B', 'F-1 nozzles', 'Exhaust', 'Water spray', 'Cold vapor', 'South plume', 'North plume', 'Falling ice'];
 const taskZH = ['场地与潟湖', '发射平台', '塔架钢构', '塔顶', '摆臂', '土星五号', '尾翼 B', 'F-1 喷管', '尾焰', '喷水', '冷凝蒸汽', '南侧烟云', '北侧烟云', '落冰'];
 const sceneEN = ['Pad 39A', 'Ignition', 'Liftoff', 'Ascent', 'Separation'], sceneZH = ['发射台', '点火', '升空', '爬升', '级间分离'];
 const SC = [12, 14, 14, 11, 11];
 const ROLES = [L('Showrunner agent', '总导演智能体'), L('Scene lead agents', '场景导演智能体'), L('Builder agents', '搭建智能体')];
 const LINKS = [L('↓ 5 scene briefs', '↓ 5 份分场任务书'), L('↓ one task each', '↓ 每位一项任务')];
 const HEADS = [
  [0, 'One showrunner agent plans five scenes.', '一位总导演智能体，把影片分成五场戏。'],
  [T.groups, 'Five scene leads divide the work.', '五位场景导演分配任务。'],
  [T.hold, '62 builder agents, one dot each.', '62 位搭建智能体，每个圆点是一位。'],
  [T.pick, '14 of the 62 built Liftoff, the opening shot\u2019s scene.', '62 位里有 14 位负责「升空」，开场镜头就出自这场戏。'],
  [T.starts, 'All 14 start within 37 seconds.', '14 位在 37 秒内全部开工。'],
  [T.zoom, 'The whole job: 57 minutes.', '拉远看：整个任务 57 分钟。'],
  [T.sweep + .6, 'Each bar: one agent\u2019s tool calls in 10 seconds.', '每根竖条：一位智能体 10 秒内的工具调用次数。'],
  [T.bracket, 'Between the last start and the first finish:', '从最后一位开工，到第一位收工：'],
  [T.sum, 'Added up: about 12 h 27 min. On the clock: 57 min.', '14 位的时长加起来约 12 小时 27 分，时钟只走了 57 分。'],
  [T.dock, 'These bars stay under each part in Build.', '进入「搭建」后，这些竖条就在每个部件下面。']
 ];
 const fmtClock = s => {
  s = Math.round(s); const m = Math.floor(s / 60), r = String(s % 60).padStart(2, '0');
  return s < 60 ? L(s + 's', s + ' 秒') : L(m + 'm ' + r + 's', m + ' 分 ' + r + ' 秒')
 };
 const fmtHM = s => {
  const m = Math.round(s / 60), h = Math.floor(m / 60), r = m % 60;
  return h ? L(h + ' h ' + String(r).padStart(2, '0') + ' min', h + ' 小时 ' + String(r).padStart(2, '0') + ' 分') : L(r + ' min', r + ' 分')
 };
 const thousands = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');

 // ---- maths ----
 const clamp = v => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a + (b - a) * t;
 const smooth = x => { x = clamp(x); return x * x * x * (10 + x * (-15 + 6 * x)) };
 const ease = (t, a, b) => smooth((t - a) / (b - a));
 const backOut = u => { u = clamp(u) - 1; return u * u * (2.4 * u + 1.4) + 1 };
 // ease in, constant speed, ease out: the now-line keeps one speed for most of its way
 const trap = (u, a) => { u = clamp(u); const v = 1 / (1 - a); return u < a ? v * u * u / (2 * a) : u > 1 - a ? 1 - v * (1 - u) * (1 - u) / (2 * a) : v * (u - a / 2) };
 const mixR = (a, b, t) => a.map((v, k) => mix(v, b[k], t));
 function jobNow(t) {     // job-relative second the now-line stands on
  if (t < T.starts) return -1;
  if (t < T.sweep) return 40 * trap((t - T.starts) / (T.startsEnd - T.starts), .12);
  return 40 + (SPAN - 40) * trap((t - T.sweep) / (T.sweepEnd - .2 - T.sweep), .08)
 }
 const tS = [], tE = [];   // prototype time at which each lane starts and ends
 for (let i = 0; i < N; i++) tS[i] = tE[i] = Infinity;
 for (let t = T.starts; t <= T.sweepEnd + .02; t += 1 / 240) {
  const n = jobNow(t);
  for (let i = 0; i < N; i++) { if (tS[i] === Infinity && n >= START[i]) tS[i] = t; if (tE[i] === Infinity && n >= ENDT[i] - 1e-6) tE[i] = t }
 }
 const tLastStart = Math.max(...tS), tFirstEnd = Math.min(...tE);

 // ---- canvas ----
 const stage = document.getElementById('stage'), cv = document.getElementById('cv'), c = cv.getContext('2d');
 const capEl = document.getElementById('cap'), pp = document.getElementById('pp'), seek = document.getElementById('seek'), timeEl = document.getElementById('time');
 const bg = '#06080b', ink = '#f6f8f9', muted = '#b9c5d1', dim = '#8292a1', lime = '#b9e769', cyan = '#6bdcff';
 const crew = id => [1, 4, 6, 8, 10, 13].includes(id) ? cyan : lime;   // the part colours of the Build chapter
 let W = 1200, H = 675, sm = false, clock = 0, playing = false, lastTs = 0;
 window.__clock = () => clock;

 function resize() {
  const b = stage.getBoundingClientRect(); if (!b.width) return;
  sm = b.width < 570; W = sm ? 784 : 1200; H = W * 9 / 16;
  const dpr = Math.min(window.devicePixelRatio || 1, 3), k = b.width * dpr / W;
  cv.width = Math.round(b.width * dpr); cv.height = Math.round(b.width * dpr * 9 / 16);
  c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  render()
 }
 const fill = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h) };
 const dot = (x, y, r, col) => { if (r <= 0) return; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill() };
 const A = (a, fn) => { if (a <= .004) return; c.save(); c.globalAlpha *= Math.min(1, a); fn(); c.restore() };
 function rr(x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h) }
 function font(sz, face, wt) {
  c.font = (wt || 500) + ' ' + sz + 'px ' + (face === 'mono' ? '"Geist Mono"' : '"DM Sans"') + ', "Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif'
 }
 function text(s, x, y, sz, col, align, face, wt, maxW) {
  font(sz, face, wt); c.textAlign = align || 'left'; c.textBaseline = 'middle'; c.fillStyle = col;
  if (maxW) c.fillText(s, x, y, maxW); else c.fillText(s, x, y)
 }
 const widthOf = (s, sz, face, wt) => { font(sz, face, wt); return c.measureText(s).width };
 const vline = (x, y0, y1, col, lw, dash) => {
  c.save(); c.beginPath(); c.setLineDash(dash || []); c.moveTo(x, y0); c.lineTo(x, y1); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); c.restore()
 };

 // ---- pictures ----
 const img = {}; let pending = 0, fontsReady = false;
 function load(key, src) { const im = new Image(); pending++; im.onload = im.onerror = () => { pending--; settle() }; im.src = src; img[key] = im }
 const ok = im => im && im.complete && im.naturalWidth > 0;
 function thumb(i, x, y, w, h, r) {   // part i from the sheet of 14 finished parts (152 x 114 each)
  c.save(); rr(x, y, w, h, r || 0); c.clip(); fill(x, y, w, h, '#0c1824');
  if (ok(img.thumbs)) c.drawImage(img.thumbs, i * 152 + 1, 1, 150, 112, x, y, w, h);
  c.restore()
 }
 function cover(im, x, y, w, h, r) {
  c.save(); rr(x, y, w, h, r || 0); c.clip(); fill(x, y, w, h, '#0c1824');
  if (ok(im)) { const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / k, sh = h / k; c.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, w, h) }
  c.restore()
 }

 // ---- geometry ----
 const TREE = () => sm
  ? { colX: g => 290 + 107 * g, sy: 66, sr: 8.5, ly: 154, lr: 8, cw: 100, ch: 56, cy: 170, ny: 248, gy: 288, gp: 20.5, gr: 7.6, cnty: 360, labX: 14, numS: 46, roleS: 24, linkS: 24, rowY: [64, 184, 310], roleDy: 37, linkY: [140, 264] }
  : { colX: g => 392 + 170 * g, sy: 150, sr: 11.5, ly: 274, lr: 11, cw: 150, ch: 84, cy: 294, ny: 402, gy: 454, gp: 31, gr: 10.5, cnty: 558, labX: 44, numS: 60, roleS: 20, linkS: 16, rowY: [146, 318, 478], roleDy: 42, linkY: [232, 406] };
 const MINI = { x: 966, y: 14 };   // desktop only: the tree parked in the corner
 const LANES = () => sm
  ? { x0: 52, x1: 772, top: 58, pitch: 23.5, band: 16, tw: 32, th: 24, hx: 10, axisY: 392 }
  : { x0: 222, x1: 1156, top: 112, pitch: 31.5, band: 20, tw: 40, th: 30, hx: 44, nx: 94, axisY: 560 };
 const SUMG = () => sm
  ? { titleY: 60, thumbY: 80, chainY: 120, chainH: 30, clkY: 214, clkH: 30, axisY: 286 }
  : { titleY: 196, thumbY: 226, chainY: 266, chainH: 38, clkY: 392, clkH: 38, axisY: 474 };
 const TRAY = () => {    // the tray of the Build chapter (workbench() in lift.js)
  const gap = sm ? 6 : 7, margin = sm ? 11 : 20, w = (W - margin * 2 - gap * 6) / 7, h = sm ? 72 : 86;
  return { gap, margin, w, h, foot: sm ? 12 : 13, row: H - 2 * h - gap - (sm ? 8 : 10) }
 };
 function groupPos(g, k, G) {
  const n = SC[g], r = Math.floor(k / 5), cnt = Math.min(5, n - 5 * r), j = k - 5 * r;
  return [G.colX(g) + (j - (cnt - 1) / 2) * G.gp, G.gy + r * G.gp]
 }
 const miniPos = (g, k) => [MINI.x + g * 40 + 3 + (k % 5) * 6, MINI.y + 30 + Math.floor(k / 5) * 6];
 function curvePt(a, b, u) {
  const my = (a[1] + b[1]) / 2, v = 1 - u;
  return [v * v * v * a[0] + 3 * v * v * u * a[0] + 3 * v * u * u * b[0] + u * u * u * b[0], v * v * v * a[1] + 3 * v * v * u * my + 3 * v * u * u * my + u * u * u * b[1]]
 }
 function curve(a, b, f, col, lw) {
  c.beginPath();
  for (let k = 0; k <= 28; k++) { const q = curvePt(a, b, f * k / 28); if (k) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]) }
  c.strokeStyle = col; c.lineWidth = lw; c.stroke()
 }

 // ---- 1 -> 5 -> 62 ----
 function drawTree(t) {
  const G = TREE(), m = ease(t, T.morph, T.morph + 1.1), pick = ease(t, T.pick, T.pick + .5);
  const whole = sm ? 1 - m : 1 - ease(t, T.dock, T.dock + .3); if (whole <= .004) return;
  const detail = 1 - ease(t, T.morph, T.morph + .45);
  const P = (a, b) => sm ? a : [mix(a[0], b[0], m), mix(a[1], b[1], m)], Rm = (a, b) => sm ? a : mix(a, b, m);
  const other = g => g === 2 ? 1 : mix(1, .3, pick);
  const sp = P([G.colX(2), G.sy], [MINI.x + 95, MINI.y + 4]);
  A(whole, () => {
   // the ladder on the left: count, role, what is handed down
   let leads = 0, landed = 0;
   for (let g = 0; g < 5; g++) {
    if (t >= T.lead + g * .1 + .4) leads++;
    const n = SC[g], tg = T.groups + g * T.gstep;
    for (let k = 0; k < n; k++) if (t >= tg + k * (.3 / n) + .24) landed++
   }
   A(detail, () => {
    const x = G.labX, wide = sm ? 222 : 250;
    text('1', x, G.rowY[0], G.numS, ink, 'left', 'sans', 560); text(ROLES[0], x, G.rowY[0] + G.roleDy, G.roleS, muted, 'left', 'sans', 500, wide);
    A(ease(t, T.lead, T.lead + .3), () => text(LINKS[0], x, G.linkY[0], G.linkS, dim, 'left', 'sans', 500, wide));
    A(ease(t, T.lead + .4, T.lead + .7), () => { text(String(Math.max(1, leads)), x, G.rowY[1], G.numS, ink, 'left', 'sans', 560); text(ROLES[1], x, G.rowY[1] + G.roleDy, G.roleS, muted, 'left', 'sans', 500, wide) });
    A(ease(t, T.groups - .15, T.groups + .15), () => text(LINKS[1], x, G.linkY[1], G.linkS, dim, 'left', 'sans', 500, wide));
    A(ease(t, T.groups + .05, T.groups + .3), () => { text(String(Math.max(1, landed)), x, G.rowY[2], G.numS, ink, 'left', 'sans', 560); text(ROLES[2], x, G.rowY[2] + G.roleDy, G.roleS, muted, 'left', 'sans', 500, wide) })
   });
   // showrunner -> leads: a brief travels down each line
   for (let g = 0; g < 5; g++) {
    const t0 = T.lead + g * .1, f = ease(t, t0, t0 + .45); if (f <= 0) continue;
    const lp = P([G.colX(g), G.ly], [MINI.x + g * 40 + 15, MINI.y + 17]);
    curve(sp, lp, f, 'rgba(246,248,249,' + (.32 * other(g)) + ')', sm ? 1.7 : 1.3);
    if (f < 1) { const q = curvePt(sp, lp, f), s = sm ? 9 : 8; fill(q[0] - s / 2, q[1] - s / 2, s, s, ink) }
   }
   dot(sp[0], sp[1], Rm(G.sr, 3.2), ink);
   for (let g = 0; g < 5; g++) {
    const t1 = T.lead + g * .1 + .4; if (t < t1) continue;
    const lp = P([G.colX(g), G.ly], [MINI.x + g * 40 + 15, MINI.y + 17]), x = G.colX(g) - G.cw / 2;
    A(detail * clamp((t - t1) / .25) * other(g), () => {
     cover(img['scene' + g], x, G.cy, G.cw, G.ch, sm ? 5 : 6);
     rr(x, G.cy, G.cw, G.ch, sm ? 5 : 6); c.lineWidth = g === 2 ? mix(1, 2.4, pick) : 1; c.strokeStyle = g === 2 ? 'rgba(246,248,249,' + mix(.28, 1, pick) + ')' : 'rgba(246,248,249,.28)'; c.stroke();
     text(L(sceneEN[g], sceneZH[g]), G.colX(g), G.ny, sm ? 24 : 18, ink, 'center', 'sans', 550, sm ? 104 : 160)
    });
    A(other(g), () => dot(lp[0], lp[1], Rm(G.lr, 2.6) * backOut((t - t1) / .3), ink))
   }
   // leads -> builders: each group drops out of its scene, the count adds up
   for (let g = 0; g < 5; g++) {
    const n = SC[g], tg = T.groups + g * T.gstep, top = G.gy - G.gr - (sm ? 7 : 9);
    A(ease(t, tg - .05, tg + .2) * detail * other(g) * .4, () => {
     fill(G.colX(g) - .6, G.ny + (sm ? 15 : 13), 1.2, top - G.ny - (sm ? 15 : 13), ink);
     fill(G.colX(g) - 2 * G.gp - G.gr, top, 4 * G.gp + 2 * G.gr, 1.2, ink)
    });
    for (let k = 0; k < n; k++) {
     const t0 = tg + k * (.3 / n), p = ease(t, t0, t0 + .3); if (p <= 0) continue;
     if (g === 2 && t >= T.morph) { if (!sm) A(m, () => { const q = miniPos(2, k); dot(q[0], q[1], 2.2, crew(k + 1)) }); continue }
     const pos = groupPos(g, k, G), q = P([mix(G.colX(g), pos[0], p), mix(top, pos[1], p)], miniPos(g, k)), r = Rm(G.gr * (.55 + .45 * p), 2.2);
     A(ease(p, 0, .3) * other(g), () => {
      dot(q[0], q[1], r, '#e6eff4');
      if (g === 2) A(ease(t, T.pick + k * .025, T.pick + .35 + k * .025), () => dot(q[0], q[1], r, crew(k + 1)))
     })
    }
    A(ease(t, tg + .45, tg + .65) * detail * other(g), () => text(String(n), G.colX(g), G.cnty, sm ? 24 : 18, g === 2 && pick > .5 ? ink : muted, 'center', 'mono', 500))
   }
   // desktop: the parked tree keeps saying where the 14 come from
   if (!sm) A(ease(t, T.morph + 1.0, T.morph + 1.4), () => {
    text(L('Liftoff', '升空'), MINI.x - 16, MINI.y + 14, 15, ink, 'right', 'sans', 600);
    text(L('14 of 62 builder agents', '62 位搭建智能体中的 14 位'), MINI.x - 16, MINI.y + 35, 14, muted, 'right', 'sans', 500)
   })
  })
 }

 // ---- lanes, the two bars, the tray ----
 function segment(i, r, cols) {     // a lane in small: band, baseline, one column per minute
  const col = crew(i + 1), x = r[0], y = r[1], w = r[2], h = r[3];
  A(.22, () => fill(x, y, w, h, col)); A(.8, () => fill(x, y + h - 1.2, w, 1.2, col));
  if (cols > 0 && h > 4) A(cols, () => {
   c.fillStyle = col; const a = AGG[i], cw = Math.max(.9, w / a.length * .74);
   for (let k = 0; k < a.length; k++) { const hh = (h - 2.5) * Math.min(1, Math.sqrt(a[k] / 2.2)); if (hh > .3) c.fillRect(x + w * k / a.length, y + h - 1.2 - hh, cw, hh) }
  })
 }
 function axis(g, X, y, z1, e, t) {
  fill(g.x0, y, g.x1 - g.x0, 1.2, 'rgba(246,248,249,.42)');
  const fs = sm ? 24 : 14, ly = y + (sm ? 23 : 20);
  const tick = (x, h, a, lab, strong, at) => {
   if (x > g.x1 + 1 || a <= .004) return;
   A(a, () => { fill(x - .6, y, 1.2, h, strong ? ink : 'rgba(246,248,249,.6)'); if (lab) text(lab, at === undefined ? x : at, ly, fs, strong ? ink : muted, 'center', 'mono', strong ? 600 : 450) })
  };
  const a10 = 1 - ease(z1, .02, .2);   // gone before the labels can touch
  for (const s of [10, 20, 30, 40]) tick(X(s), 6, a10, sm && s === 40 ? null : L(s + ' s', s + ' 秒'));
  const aM = ease(z1, .5, .92) * (1 - ease(e, .05, .4)), pm = X(60) - X(0);
  if (aM > 0) for (let mn = 1; mn <= 57; mn++) {
   const major = mn % 10 === 0; if (!major && pm < 5) continue;
   tick(X(mn * 60), major ? 7 : 4, aM * (major ? 1 : .5), major && (!sm || mn % 20 === 0) ? (sm ? L(mn + 'm', mn + ' 分') : L(mn + ' min', mn + ' 分')) : null)
  }
  const aH = ease(e, .5, .95);
  if (aH > 0) for (let h = 1; h <= 12; h++) tick(X(h * 3600), h % 2 ? 4 : 7, aH * (h % 2 ? .5 : 1), h % 2 ? null : (sm ? L(h + 'h', h + ' 小时') : L(h + ' h', h + ' 小时')));
  // the last second on record: where the clock stops
  const aEnd = ease(t, T.sweepEnd - .3, T.sweepEnd - .05) * (1 - ease(e, 0, .3));
  if (aEnd > 0) { const lab = fmtClock(SPAN), w = widthOf(lab, fs, 'mono', 600), x = X(SPAN); tick(x, 8, aEnd, lab, true, Math.min(x, W - 8 - w / 2)) }
  text('0', g.x0, ly, fs, muted, 'center', 'mono', 450)
 }

 function drawTime(t) {
  const g = LANES(), f = SUMG(), tr = TRAY(), TW = g.x1 - g.x0, G = TREE();
  const aIn = ease(t, T.morph + .8, T.lanes), z1 = ease(t, T.zoom, T.zoom + 1.15), e = ease(t, T.sum, T.sum + 1), dockA = ease(t, T.dock, T.dock + .4);
  const tB = 40 * Math.pow(V1 / 40, z1) * Math.pow(V2 / V1, e), X = s => g.x0 + s / tB * TW, now = jobNow(t), bw = 10 / tB * TW, k2 = TW / V2;
  const lanesH = g.pitch * N, axisY = mix(g.axisY, f.axisY, e), stripe = f.clkH / N;
  const yc = i => mix(g.top + g.pitch * (i + .5), f.clkY + stripe * (i + .5), e), bh = mix(g.band, stripe * .84, e);

  // the first frame of Build behind the tray
  const ba = ease(t, T.dock + 1.15, T.dock + 2);
  if (ba > 0) {
   const top = sm ? 31 : 0, h = tr.row - top - 6, w = h * 16 / 9;
   if (ok(img.build)) A(.62 * ba, () => c.drawImage(img.build, (W - w) / 2, top, w, h));
   if (!sm) A(ba, () => { const s = c.createLinearGradient(0, 0, 0, 104); s.addColorStop(0, 'rgba(6,8,11,.95)'); s.addColorStop(1, 'rgba(6,8,11,0)'); fill(0, 0, W, 104, s) })
  }

  // lane rows and the axis
  A(aIn * (1 - ease(e, 0, .4)), () => { for (let i = 0; i <= N; i++) fill(g.x0, g.top + g.pitch * i - .5, TW, 1, 'rgba(246,248,249,.1)') });
  A(aIn * (1 - dockA), () => axis(g, X, axisY, z1, e, t));

  // the 14 lanes: a band while the agent runs, one bar per ten seconds with tool calls
  if (now >= 0 && dockA < 1) A(1 - dockA, () => {
   for (let i = 0; i < N; i++) {
    if (now < START[i]) continue;
    const col = crew(i + 1), xa = X(START[i]), xb = Math.max(xa + 1, X(Math.min(now, ENDT[i]))), y = yc(i) - bh / 2;
    A(mix(.18, .95, e), () => fill(xa, y, xb - xa, bh, col));
    if (e < 1) A(1 - e, () => {
     A(.75, () => fill(xa, y + bh - 1.5, xb - xa, 1.5, col));
     fill(xa, y, 2, bh, col); if (now >= ENDT[i] - 1e-6) fill(xb - 2, y, 2, bh, col);
     const bars = 1 - ease(bw, 10, 28);
     if (bars > 0) A(bars, () => {
      const jn = Math.min(NB - 1, Math.floor(now / 10)), wd = Math.max(1, bw * .72); c.fillStyle = col;
      for (let j = 0; j <= jn; j++) { const k = CALLS[i][j]; if (!k) continue; const hh = (bh - 3) * Math.min(1, Math.sqrt(k / 4)) * ease(now / 10 - j, 0, 9); c.fillRect(X(j * 10) + bw * .14, y + bh - 1.5 - hh, wd, hh) }
     });
     // the recorded start, readable while the axis shows seconds
     if (!sm) A((1 - ease(z1, 0, .25)) * ease(t, tS[i] + .08, tS[i] + .35), () => text(L(START[i].toFixed(1) + ' s', START[i].toFixed(1) + ' 秒'), xa + 9, yc(i), 13, ink, 'left', 'mono', 500))
    })
   }
  });

  // lane heads: the dot of the tree becomes the part's thumbnail
  const headA = 1 - ease(t, T.sum, T.sum + .35);
  if (headA > 0) for (let i = 0; i < N; i++) {
   const d = ease(t, T.morph + .1 + i * .03, T.morph + 1 + i * .03), from = groupPos(2, i, G);
   const cx = g.hx + g.tw / 2, cy = g.top + g.pitch * (i + .5), px = mix(from[0], cx, d), py = mix(from[1], cy, d);
   const run = t >= tS[i] ? ease(t, tS[i], tS[i] + .25) : 0, s = mix(.5, 1, d), w = g.tw * s, h = g.th * s;
   A(headA, () => {
    if (d < .96) A(1 - ease(d, .55, .95), () => dot(px, py, mix(G.gr, g.th / 2, d), crew(i + 1)));
    if (d > .45) A(ease(d, .45, .95) * mix(.78, 1, run), () => thumb(i, px - w / 2, py - h / 2, w, h, sm ? 3 : 4));
    A(run, () => { rr(px - w / 2, py - h / 2, w, h, sm ? 3 : 4); c.strokeStyle = crew(i + 1); c.lineWidth = sm ? 2 : 1.6; c.stroke() });
    if (!sm) A(aIn, () => { text(L(taskEN[i], taskZH[i]), g.nx, cy, 15, '#a3b1be', 'left', 'sans', 500, g.x0 - g.nx - 12); A(run, () => text(L(taskEN[i], taskZH[i]), g.nx, cy, 15, ink, 'left', 'sans', 500, g.x0 - g.nx - 12)) })
   })
  }

  // last start and first finish: the two edges of "all 14 at once"
  const edgeOff = 1 - ease(t, T.sum, T.sum + .3);
  const mA = ease(t, tLastStart + .05, tLastStart + .35) * edgeOff, mB = ease(t, tFirstEnd, tFirstEnd + .3) * edgeOff;
  A(mA * .6, () => vline(X(LAST_START), g.top - 2, g.axisY, ink, 1.2, [4, 4]));
  A(mB * .6, () => vline(X(FIRST_END), g.top - 2, g.axisY, ink, 1.2, [4, 4]));
  A(mA * (1 - ease(z1, 0, .2)), () => { const x = X(LAST_START); fill(x - .8, g.axisY, 1.6, 8, ink); text(fmtSec(LAST_START), x, g.axisY + (sm ? 23 : 20), sm ? 24 : 14, ink, 'center', 'mono', 600) });

  // now-line
  const nl = ease(t, T.starts - .15, T.starts + .1) * (1 - ease(t, T.sweepEnd - .12, T.sweepEnd + .25));
  if (nl > 0) A(nl, () => {
   const x = X(Math.max(0, now));
   vline(x, g.top - 5, g.axisY + 4, ink, sm ? 2 : 1.6);
   if (!sm) { const lab = fmtClock(Math.max(0, now)), w = widthOf(lab, 14, 'mono', 600) + 16, fx = Math.max(g.x0 - 20, Math.min(g.x1 - w + 20, x - w / 2)); rr(fx, g.top - 29, w, 22, 4); c.fillStyle = ink; c.fill(); text(lab, fx + w / 2, g.top - 17.5, 14, bg, 'center', 'mono', 600) }
  });

  // counters: how many run, how many tool calls so far
  let running = 0; for (let i = 0; i < N; i++) if (t >= tS[i] && t < tE[i]) running++;
  const cA = ease(t, T.lanes - .3, T.lanes) * (1 - ease(t, T.sum, T.sum + .3)), runA = 1 - ease(t, T.sweepEnd, T.sweepEnd + .3), br = ease(t, T.bracket + .1, T.bracket + .7) * (1 - ease(t, T.sum, T.sum + .3));
  const callsNow = now < 0 ? 0 : mix(cumCalls[Math.min(NB, Math.floor(now / 10))], cumCalls[Math.min(NB, Math.floor(now / 10) + 1)], (now / 10) % 1);
  if (sm) A(cA * runA, () => {
   const a = String(running), wa = widthOf(a, 28, 'mono', 600);
   text(a, 12, 27, 28, ink, 'left', 'mono', 600);
   text(L('running', '位在工作') + '  ·  ' + fmtClock(Math.max(0, now)), 12 + wa + 9, 27, 24, muted, 'left', 'sans', 500)
  });
  else A(cA, () => {
   const y = g.axisY + 76, a = String(running), wa = widthOf(a, 30, 'mono', 600);
   A(runA, () => { text(a, g.hx, y, 30, ink, 'left', 'mono', 600); text(L('running', '位在工作'), g.hx + wa + 10, y + 1, 17, muted, 'left', 'sans', 500) });
   A(ease(z1, .5, 1), () => {
    const lab = L('tool calls', '次工具调用'), wl = widthOf(lab, 17, 'sans', 500);
    text(lab, g.x1, y + 1, 17, muted, 'right', 'sans', 500); text(thousands(callsNow), g.x1 - wl - 10, y, 30, ink, 'right', 'mono', 600)
   })
  });
  if (sm) A(ease(t, T.morph + .6, T.morph + 1.1) * (1 - ease(t, T.dock, T.dock + .3)), () => text(L('Liftoff · 14 of 62', '升空 · 62 位中的 14 位'), W - 12, 27, 24, muted, 'right', 'sans', 500));

  // the bracket: from the last start to the first finish
  if (br > 0) {
   const xa = X(LAST_START), xb = X(FIRST_END), mid = (xa + xb) / 2, half = (xb - xa) / 2 * ease(br, 0, .8), y = g.top - (sm ? 7 : 9);
   A(.6 * br, () => { fill(g.x0 - 1, g.top, xa - g.x0 + 1, lanesH, bg); fill(xb, g.top, g.x1 - xb + 2, lanesH, bg) });
   A(br, () => {
    fill(mid - half, y, half * 2, 2, ink);
    A(ease(br, .75, 1), () => { fill(xa - 1, y, 2, sm ? 7 : 9, ink); fill(xb - 1, y, 2, sm ? 7 : 9, ink) });
    A(ease(br, .35, .9), () => text(L(fmtClock(OVERLAP) + ', all 14 at once', fmtClock(OVERLAP) + '，14 位同时在工作'), mid, sm ? 27 : y - 15, sm ? 26 : 21, ink, 'center', 'sans', 600))
   })
  }

  // two bars on one scale: the 14 durations end to end, and the clock
  const furn = 1 - dockA;
  if (t >= T.sum + .4 && furn > 0) {
   let landed = 0; for (let i = 0; i < N; i++) landed += DURS[i] * ease(t, T.chain + i * .07, T.chain + .65 + i * .07);
   const line = (x, y, num, about, tail) => {
    const ns = sm ? 28 : 34, ts = sm ? 24 : 18;
    if (about) { text(about, x, y + 1, ts, muted, 'left', 'sans', 500); x += widthOf(about, ts, 'sans', 500) + (sm ? 8 : 9) }
    text(num, x, y, ns, ink, 'left', 'sans', 620); x += widthOf(num, ns, 'sans', 620) + (sm ? 12 : 14);
    text(tail, x, y + 1, ts, muted, 'left', 'sans', 500, g.x1 - x)
   };
   A(ease(t, T.chain + .1, T.chain + .5) * furn, () => line(g.x0, f.titleY, fmtHM(landed), landed > SUM - 1 ? L('about', '约') : '', sm ? L('14 working times, added up', '14 位的时长相加') : L('the 14 agents\u2019 working times, added up', '14 位各自的工作时长，加在一起')));
   A(ease(t, T.sum + .45, T.sum + .8) * furn, () => line(X(SPAN) + (sm ? 14 : 18), mix(g.top + lanesH / 2, f.clkY + f.clkH / 2, e), L('57 min', '57 分'), '', sm ? L('on the clock', '时钟上走过') : L('on the clock, first start to last finish', '时钟上，从第一位开工到最后一位收工')))
  }

  // chain segments, then the tray cells
  if (t >= T.chain) for (let i = 0; i < N; i++) {
   const s = ease(t, T.chain + i * .07, T.chain + .65 + i * .07); if (s <= 0) continue;
   const d0 = T.dock + (i < 7 ? i * .04 : .35 + (i - 7) * .04), d = ease(t, d0, d0 + .8);   // upper row first, then the lower row
   const st = [X(START[i]), f.clkY + stripe * i + stripe * .08, DURS[i] / tB * TW, stripe * .84];
   const ch = [g.x0 + CUM[i] * k2, f.chainY, DURS[i] * k2 - 1.5, f.chainH];
   const cx = tr.margin + (i % 7) * (tr.w + tr.gap), cy = tr.row + Math.floor(i / 7) * (tr.h + tr.gap);
   const ft = [cx + 1, cy + tr.h - tr.foot + 1, tr.w - 2, tr.foot - 2];
   if (d > 0) A(ease(d, .15, .8), () => { fill(cx, cy, tr.w, tr.h, '#0a1622'); fill(cx, cy + tr.h - tr.foot, tr.w, tr.foot, '#071019') });
   const sx = ease(s, .3, 1), sy = ease(s, 0, .6), up = [mix(st[0], ch[0], sx), mix(st[1], ch[1], sy), mix(st[2], ch[2], sx), mix(st[3], ch[3], sy)];
   A(ease(s, 0, .2), () => segment(i, d > 0 ? mixR(ch, ft, d) : up, ease(s, .6, 1)));
   const tw = sm ? 44 : 40, th = tw * .75, c0 = [ch[0] + ch[2] / 2 - tw / 2, f.thumbY, tw, th], ih = tr.h - tr.foot, iw = ih * 4 / 3;
   const q = d > 0 ? mixR(c0, [cx + (tr.w - iw) / 2, cy, iw, ih], d) : c0;
   A(ease(s, .55, 1), () => thumb(i, q[0], q[1], q[2], q[3], mix(3, 0, d)));
   if (d > 0) A(ease(d, .7, 1), () => {
    const w = sm ? 38 : 31, h = sm ? 28 : 24;
    fill(cx, cy, w, h, 'rgba(5,10,17,.9)'); text(String(i + 1).padStart(2, '0'), cx + w / 2, cy + h / 2 + 1, sm ? 24 : 18, ink, 'center', 'mono', 610)
   })
  }
 }
 const fmtSec = s => L(s.toFixed(1) + ' s', s.toFixed(1) + ' 秒');

 // ---- the sentence of the beat ----
 function headline(t) {
  let k = 0; for (let i = 0; i < HEADS.length; i++) if (t >= HEADS[i][0]) k = i;
  const t0 = HEADS[k][0], t1 = k + 1 < HEADS.length ? HEADS[k + 1][0] : DUR + 9;
  return [HEADS[k][ZH ? 2 : 1], Math.min(k ? ease(t, t0, t0 + .12) : 1, 1 - ease(t, t1 - .12, t1))]
 }

 function draw(t) {
  c.clearRect(0, 0, W, H); fill(0, 0, W, H, bg);
  if (t >= T.morph) drawTime(t);
  if (t < T.dock + .4) drawTree(t);
  const h = headline(t);
  if (!sm) A(h[1], () => text(h[0], 44, 46, 26, ink, 'left', 'sans', 560, 730));
  if (capEl.textContent !== h[0]) capEl.textContent = h[0];
  capEl.style.opacity = h[1].toFixed(3)
 }

 // ---- clock, controls ----
 const ICON = { play: '<svg viewBox="0 0 14 14"><path d="M3 1.5v11l9-5.5z"/></svg>', pause: '<svg viewBox="0 0 14 14"><path d="M2.5 1.5h3v11h-3zM8.5 1.5h3v11h-3z"/></svg>' };
 const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
 function render() {
  draw(clock);
  if (document.activeElement !== seek || playing) seek.value = clock;
  timeEl.textContent = mmss(clock) + ' / ' + mmss(DUR);
  pp.innerHTML = playing ? ICON.pause : ICON.play
 }
 function tick(ts) {
  if (!playing) return;
  clock = Math.min(DUR, clock + Math.min(.25, (ts - lastTs) / 1000)); lastTs = ts;
  if (clock >= DUR) playing = false;
  render();
  if (playing) requestAnimationFrame(tick)
 }
 function play() { if (clock >= DUR - .01) clock = 0; playing = true; lastTs = performance.now(); requestAnimationFrame(tick); render() }
 function pause() { playing = false; render() }
 pp.addEventListener('click', () => playing ? pause() : play());
 seek.addEventListener('input', () => { clock = +seek.value; render() });
 addEventListener('keydown', e => { if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); playing ? pause() : play() } });
 addEventListener('resize', resize);

 let started = false;
 function settle() {
  if (pending > 0 || !fontsReady) { if (started) render(); return }
  if (started) { render(); return }
  started = true;
  resize();
  requestAnimationFrame(() => { render(); window.__ready = true; if (!FROZEN) play() })
 }
 seek.max = DUR;
 clock = FROZEN ? Math.max(0, Math.min(DUR, parseFloat(qs.get('t')) || 0)) : 0;
 document.documentElement.lang = ZH ? 'zh-CN' : 'en';
 load('thumbs', LIFT + 'builders/finished.webp');
 for (let g = 0; g < 5; g++) load('scene' + g, LIFT + 'take' + (g + 1) + '.webp');
 load('build', LIFT + 'assembly0.webp');
 const fontsDone = () => { if (!fontsReady) { fontsReady = true; settle() } };
 try {
  Promise.all(['500 20px "DM Sans"', '600 20px "DM Sans"', '500 20px "Geist Mono"', '600 20px "Geist Mono"'].map(f => document.fonts.load(f, ZH ? '中文 0' : 'Ag 0'))).then(fontsDone, fontsDone)
 } catch (err) { fontsDone() }
 setTimeout(fontsDone, 2500)
})();
