/* Prototype m-scale: the merged display of agent scaling.
   A  count 1 -> 5 -> 62 on the hand-over frame of the opening (designs/m-open/pull.js, t = 13)
   B  an amber frame picks Liftoff's 14, they become the heads of 14 lanes
   C  the lanes on the recorded time axis: 40 s view, ONE zoom-out to 57 min, the overlap bracket
   D  two bars: added up / on the clock
   E  into the tray of the Build chapter
   One clock in seconds. ?t=SECONDS freezes, ?lang=zh switches every text. */
const SITE = '/nano-code2video-harness-blog/';

(function () {
 'use strict';
 const LIFT = SITE + 'assets/lift/';
 const qs = new URLSearchParams(location.search);
 const ZH = qs.get('lang') === 'zh';
 const L = (a, b) => ZH ? b : a;
 const FROZEN = qs.has('t');
 const DUR = 27.8;

 // ---- time constants (seconds of this prototype) ----
 const T = {
  head: 1.0,        // the headline of the opening shrinks into the first tally
  briefs: 1.6,      // five briefs leave the showrunner
  undim: 2.2,       // the five cards come back up, with their names
  count: 3.8,       // builder dots light, one step every cstep, in all five columns at once
  cstep: .15,
  pick: 8.5,        // amber frame on Liftoff
  morph: 9.3,       // 14 dots -> 14 lane heads; frame -> chip
  lanes: 10.3,      // lanes, names and axis are in place
  starts: 10.5,     // now-line sweeps the first 40 s
  startsEnd: 11.9,
  zoom: 12.2,       // the one zoom-out; the now-line keeps running to the last finish
  sweepEnd: 17.2,
  bracket: 17.4,    // overlap bracket
  sum: 20.4,        // the lanes fold into the clock bar
  chain: 21.1,      // the 14 durations line up end to end
  dock: 24.4,       // the chain folds into two rows of seven
  land: 25.2,       // the two rows land in the Build tray
  grow: 25.9        // the 14 tiles gain colour together (illustrative)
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
 // one column per minute for the small versions of a lane (chain segment, tray foot)
 const AGG = CALLS.map((row, i) => {
  const j0 = Math.floor(START[i] / 10), j1 = Math.ceil(ENDT[i] / 10), out = [];
  for (let j = j0; j < j1; j += 6) { let s = 0, n = 0; for (let k = j; k < Math.min(j1, j + 6); k++) { s += row[k] || 0; n++ } out.push(s / n) }
  return out
 });
 const V1 = 3480;   // right edge of the axis after the zoom: 58 min

 // ---- words ----
 const taskEN = ['Launch site', 'Launch deck', 'Tower steel', 'Tower crown', 'Swing arms', 'Saturn V', 'Fin B', 'F-1 nozzles', 'Exhaust', 'Water spray', 'Cold vapor', 'South plume', 'North plume', 'Falling ice'];
 const taskZH = ['场地与潟湖', '发射平台', '塔架钢构', '塔顶', '摆臂', '土星五号', '尾翼 B', 'F-1 喷管', '尾焰', '喷水', '冷凝蒸汽', '南侧烟云', '北侧烟云', '落冰'];
 const sceneEN = ['Pad 39A', 'Ignition', 'Liftoff', 'Ascent', 'Separation'], sceneZH = ['发射台', '点火', '升空', '爬升', '级间分离'];
 const SC = [12, 14, 14, 11, 11];
 const HEADS = [
  [0, '1 Showrunner agent reads the brief.', '1 位总导演智能体，先读这段提示词。'],
  [1.4, 'Five briefs, five scene-lead agents.', '五份分场任务书，交给五位场景导演智能体。'],
  [3.7, 'The program sends each agent one task.', '调度程序按导演的方案，给每位智能体分派一项任务。'],
  [T.pick - .15, '14 of the 62 built Liftoff.', '62 位里有 14 位，负责搭建「升空」。'],
  [T.lanes, 'All 14 start within 37 seconds.', '14 位在 37 秒内全部开工。'],
  [T.zoom + .1, 'Building Liftoff took 57 minutes.', '拉远看：搭建「升空」用了 57 分钟。'],
  [14.6, 'Each bar: one agent\u2019s tool calls in 10 seconds.', '每根竖条：一位智能体 10 秒内的工具调用次数。'],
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
 const fmtSec = s => L(s.toFixed(1) + ' s', s.toFixed(1) + ' 秒');
 const thousands = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');

 // ---- maths ----
 const clamp = v => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a + (b - a) * t;
 const smooth = x => { x = clamp(x); return x * x * x * (10 + x * (-15 + 6 * x)) };
 const ease = (t, a, b) => smooth((t - a) / (b - a));
 const backOut = u => { u = clamp(u) - 1; return u * u * (2.4 * u + 1.4) + 1 };
 const outCubic = x => 1 - Math.pow(1 - clamp(x), 3);
 // ease in, constant speed, ease out
 const trap = (u, a) => { u = clamp(u); const v = 1 / (1 - a); return u < a ? v * u * u / (2 * a) : u > 1 - a ? 1 - v * (1 - u) * (1 - u) / (2 * a) : v * (u - a / 2) };
 const mixR = (a, b, t) => a.map((v, k) => mix(v, b[k], t));

 // The now-line. 40 s view first; then it runs on, without a stop, while the view zooms out once.
 const ZT = T.sweepEnd - T.zoom;
 const NOWTAB = (() => {
  const n = Math.round(ZT * 240), out = [0]; let s = 0;
  for (let k = 0; k < n; k++) { const tau = (k + .5) / 240; s += smooth(tau / 1.4) * (1 - smooth((tau - (ZT - .45)) / .45)); out.push(s) }
  return out.map(v => 40 + (SPAN - 40) * v / s)
 })();
 function jobNow(t) {     // job-relative second the now-line stands on
  if (t < T.starts) return -1;
  if (t < T.startsEnd) return 40 * trap((t - T.starts) / (T.startsEnd - T.starts), .15);
  if (t < T.zoom) return 40;
  const x = (t - T.zoom) * 240, k = Math.floor(x);
  return k >= NOWTAB.length - 1 ? SPAN : mix(NOWTAB[k], NOWTAB[k + 1], x - k)
 }
 // Right edge of the axis in job seconds. The now-line never falls below 42 % of the width, so the chart is never empty.
 function viewB(t) {
  if (t < T.zoom) return 40;
  const fr = mix(1, .42, ease(t, T.zoom, T.zoom + 1.1)), x = jobNow(t) / (fr * V1);
  return Math.max(40, V1 * x / Math.pow(1 + Math.pow(x, 6), 1 / 6))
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
 // colours of the opening: green = brief and showrunner, blue = one builder agent; amber = what is picked
 const bg = '#02080d', ink = '#f6f8f9', muted = '#b9c5d1', lime = '#b9e769', blue = '#69b6e6', sky = '#8fcdf3', amber = '#ffca85';
 let W = 1200, H = 675, sm = false, clock = 0, playing = false, lastTs = 0;
 window.__clock = () => clock;

 function resize() {
  const b = stage.getBoundingClientRect(); if (!b.width) return;
  sm = b.width < 760; W = sm ? 784 : 1200; H = W * 9 / 16;      // the same switch as the opening
  document.body.classList.toggle('sm', sm);
  const dpr = Math.min(window.devicePixelRatio || 1, 3), k = b.width * dpr / W;
  cv.width = Math.round(b.width * dpr); cv.height = Math.round(b.width * dpr * 9 / 16);
  c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  render()
 }
 const fill = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h) };
 const dot = (x, y, r, col) => { if (r <= 0) return; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill() };
 const ring = (x, y, r, col, lw) => { if (r <= 0) return; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.strokeStyle = col; c.lineWidth = lw; c.stroke() };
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
 function flare(x, y, r, col, power) {
  if (power <= 0 || r < 1) return;
  const s = c.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, col); s.addColorStop(1, col + '00');
  A(power, () => fill(x - r, y - r, r * 2, r * 2, s))
 }
 // the bead of the opening: one blue dot is one builder agent
 function sprite(R, stops, dy) {
  const x = document.createElement('canvas'); x.width = x.height = 2 * R;
  const q = x.getContext('2d'), s = q.createRadialGradient(R, R + (dy || 0) * R, 0, R, R, R);
  for (const st of stops) s.addColorStop(st[0], st[1]);
  q.fillStyle = s; q.beginPath(); q.arc(R, R, R, 0, 6.2832); q.fill(); return x
 }
 const BEAD = sprite(64, [[0, '#d6eefd'], [.45, '#8fcdf3'], [1, '#5fb0e4']], -.45);
 const HALO = sprite(64, [[0, '#69b6e6b0'], [.3, '#69b6e670'], [.62, '#69b6e61c'], [1, '#69b6e600']]);
 function bead(x, y, r, a, glow) {
  if (r < .3 || a <= .004) return;
  c.save(); c.globalAlpha *= Math.min(1, a);
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= clamp(glow); c.drawImage(HALO, x - r * 2.7, y - r * 2.7, r * 5.4, r * 5.4); c.restore();
  c.drawImage(BEAD, x - r, y - r, 2 * r, 2 * r); c.restore()
 }

 // ---- pictures ----
 const img = {}; let pending = 0, fontsReady = false;
 function load(key, src) { const im = new Image(); pending++; im.onload = im.onerror = () => { pending--; settle() }; im.src = src; img[key] = im }
 const ok = im => im && im.complete && im.naturalWidth > 0;
 function coverIn(im, x, y, w, h) {
  if (!ok(im)) return;
  const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / k, sh = h / k;
  c.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, w, h)
 }
 // frame fr (0..95) of part i's growth strip: 12 x 8 cells of 152 x 114
 function cell(i, fr, x, y, w, h) {
  const im = img['b' + i]; fill(x, y, w, h, '#0a1622');
  if (ok(im)) c.drawImage(im, (fr % 12) * 152 + 1, Math.floor(fr / 12) * 114 + 1, 150, 112, x, y, w, h)
 }

 // ---- geometry ----
 // The hand-over frame of the opening (designs/m-open/pull.js): cards, beads, showrunner, headline.
 const gapc = () => sm ? 5 : 8, column = () => (W - 4 * gapc()) / 5;
 const cardR = i => { const w = column(), h = w * 9 / 16; return [i * (w + gapc()), H * (sm ? .543 : .527) - h / 2, w, h] };
 const BEADG = () => sm ? { pitch: 34, r: 12, first: 30 } : { pitch: 49, r: 17, first: 44 };
 const slot = (g, k) => { const r = cardR(g), b = BEADG(); return [r[0] + r[2] / 2 + (k % 4 - 1.5) * b.pitch, r[1] + r[3] + b.first + Math.floor(k / 4) * b.pitch] };
 const KIT = () => sm
  ? { num: 100, f1: ZH ? 36 : 40, f2: 28, space: 16, y: 54, l1: 35, l2: 74, small: 24, mark: 110, root: 158, R: 11, fl: 34,
      root2: 118, tn: 46, tl: 24, ty: 40, tx: 12, tg: 8, off: 7, leadR: 10, leadUp: 20, sy: 0 }
  : { num: 134, f1: ZH ? 42 : 46, f2: 30, space: 24, y: 84, l1: 62, l2: 109, small: 17, mark: 153, root: 206, R: 14, fl: 50,
      root2: 182, tn: 64, tl: 24, ty: 62, tx: 44, tg: 12, off: 12, leadR: 11, leadUp: 24, sy: 128 };
 function frameRect() {     // the amber frame: Liftoff's lead, card and column
  const r = cardR(2), b = BEADG(), K = KIT(), p = sm ? 3.5 : 5.5, top = r[1] - K.leadUp - K.leadR - (sm ? 8 : 9);
  return [r[0] - p, top, r[2] + 2 * p, r[1] + r[3] + b.first + 3 * b.pitch + b.r + (sm ? 9 : 12) - top]
 }
 const LANES = () => sm
  ? { x0: 196, x1: 772, top: 54, pitch: 25, band: 17, hx: 21, hr: 10.5, nx: 38, ns: 24, axisY: 406, fs: 24 }
  : { x0: 222, x1: 1156, top: 134, pitch: 29, band: 19, hx: 54, hr: 9.5, nx: 74, ns: 16, axisY: 546, fs: 14 };
 const SUMG = () => sm
  ? { x0: 12, titleY: 104, chainY: 130, chainH: 34, clkY: 250, clkH: 34 }
  : { x0: 44, titleY: 196, chainY: 236, chainH: 52, clkY: 392, clkH: 52 };
 const TRAY = () => {    // the tray of the Build chapter (workbench() in lift.js)
  const gap = sm ? 6 : 7, margin = sm ? 11 : 20, w = (W - margin * 2 - gap * 6) / 7, h = sm ? 72 : 86;
  return { gap, margin, w, h, foot: sm ? 12 : 13, row: H - 2 * h - gap - (sm ? 8 : 10) }
 };
 function chipRect() {
  const fs = sm ? 24 : 17, hh = sm ? 40 : 34, w = widthOf(L('Liftoff · 14 of 62', '升空 · 62 位中的 14 位'), fs, 'sans', 560) + (sm ? 50 : 46);
  return sm ? [10, 8, w, hh] : [W - 44 - w, 29, w, hh]
 }
 function curvePt(a, b, u) {
  const my = (a[1] + b[1]) / 2, v = 1 - u;
  return [v * v * v * a[0] + 3 * v * v * u * a[0] + 3 * v * u * u * b[0] + u * u * u * b[0], v * v * v * a[1] + 3 * v * v * u * my + 3 * v * u * u * my + u * u * u * b[1]]
 }
 function dotted(a, b, f, col, lw) {     // a thin dotted path, not a solid line from person to person
  c.save(); c.beginPath(); c.setLineDash(sm ? [2.5, 7] : [2, 6]); c.lineCap = 'round';
  for (let k = 0; k <= 30; k++) { const q = curvePt(a, b, f * k / 30); if (k) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]) }
  c.strokeStyle = col; c.lineWidth = lw; c.stroke(); c.restore()
 }

 // ---- A and B: 1 -> 5 -> 62, then the frame on Liftoff ----
 function drawCount(t) {
  const aA = 1 - ease(t, T.morph, T.morph + .5); if (aA <= .004) return;
  const b = BEADG(), K = KIT(), hm = ease(t, T.head, T.head + .7), undim = ease(t, T.undim, T.undim + .8), pick = ease(t, T.pick, T.pick + .45);
  const sr = [W / 2, mix(K.root, K.root2, hm)], ly = cardR(0)[1] - K.leadUp;
  let leads = 0, lit62 = 0;
  A(aA, () => {
   // builders: dim until the program has sent them a task
   for (let g = 0; g < 5; g++) {
    const r = cardR(g), cx = r[0] + r[2] / 2, floor = r[1] + r[3], n = SC[g]; let sum = 0;
    for (let k = 0; k < n; k++) sum += ease(t, T.count + k * T.cstep, T.count + k * T.cstep + .22);
    c.save(); c.translate(cx, floor + b.first + b.pitch); c.scale(1, .62); flare(0, 0, column() * .95, '#1d5f8f', .42 * mix(.48, 1, sum / n)); c.restore();
    for (let k = 0; k < n; k++) {
     const tl = T.count + k * T.cstep, l = ease(t, tl, tl + .22), p = slot(g, k);
     if (t >= tl + .1) lit62++;
     if (g === 2 && t >= T.morph) continue;        // from here on they are the lane heads
     bead(p[0], p[1], b.r, mix(.48, 1, l), .5 + .16 * Math.sin(6.2832 * (t * .62 + (g * 14 + k) * .37)));
     const pe = (t - tl) / .45; if (pe > 0 && pe < 1) A(.5 * (1 - pe), () => ring(p[0], p[1], b.r + b.pitch * .24 * outCubic(pe), '#a9daf8', 1.4));
     const u = (t - tl + .3) / .3;                 // the task, out of the scene and into the dot
     if (u > 0 && u < 1) { const s = sm ? 8 : 7, x = mix(cx, p[0], smooth(u)), y = mix(floor + 3, p[1], u * u); A(Math.min(1, u * 5), () => { rr(x - s / 2, y - s / 2, s, s, 2); c.fillStyle = '#d6eefd'; c.fill() }) }
    }
    const tn = T.count + (n - 1) * T.cstep;         // the scene's number, once its column is complete
    A(ease(t, tn + .08, tn + .3), () => text(String(n), cx + b.pitch, floor + b.first + 3 * b.pitch + 1, sm ? 26 : 24, ink, 'center', 'mono', 600))
   }
   // the five scene cards
   for (let g = 0; g < 5; g++) {
    const r = cardR(g), rad = sm ? 5.6 : 8;
    c.save(); rr(r[0], r[1], r[2], r[3], rad); c.clip(); fill(r[0], r[1], r[2], r[3], '#0c1824'); coverIn(img['scene' + g], r[0], r[1], r[2], r[3]);
    A(undim, () => {
     const y0 = r[1] + r[3] * .46, s = c.createLinearGradient(0, y0, 0, r[1] + r[3]); s.addColorStop(0, 'rgba(2,8,13,0)'); s.addColorStop(1, 'rgba(2,8,13,.9)');
     fill(r[0], y0, r[2], r[3] * .54, s);
     text(L(sceneEN[g], sceneZH[g]), r[0] + (sm ? 8 : 12), r[1] + r[3] - (sm ? 16 : 15), sm ? 24 : 17, ink, 'left', 'sans', 560, r[2] - 14)
    });
    A(mix(.52, .06, undim), () => fill(r[0], r[1], r[2], r[3], bg));
    c.restore();
    rr(r[0], r[1], r[2], r[3], rad); c.strokeStyle = 'rgba(246,248,249,.16)'; c.lineWidth = 1; c.stroke()
   }
   // showrunner -> five scene leads: a brief travels along each dotted path
   for (let g = 0; g < 5; g++) {
    const t0 = T.briefs + g * .1, f = ease(t, t0, t0 + .7); if (f <= 0) continue;
    const r = cardR(g), lx = r[0] + r[2] / 2, a = [sr[0], sr[1] + K.R + 5], q1 = [lx, ly - K.leadR - 5];
    A(mix(.62, .3, ease(t, t0 + .7, t0 + 1.4)), () => dotted(a, q1, f, lime, sm ? 2 : 1.5));
    if (f < 1) { const q = curvePt(a, q1, f), w = sm ? 12 : 10, h = sm ? 15 : 13; A(Math.min(1, f * 8), () => { rr(q[0] - w / 2, q[1] - h / 2, w, h, 2); c.fillStyle = lime; c.fill() }) }
    const t1 = t0 + .64; if (t < t1) continue;
    leads++;
    const k = backOut((t - t1) / .32), pe = (t - t1) / .6;
    if (pe > 0 && pe < 1) A(.7 * (1 - pe), () => ring(lx, ly, K.leadR + (sm ? 12 : 16) * outCubic(pe), lime, 1.6));
    ring(lx, ly, K.leadR * k, ink, sm ? 2.2 : 1.9); dot(lx, ly, K.leadR * .46 * k, ink)
   }
   // the showrunner, as the opening leaves it
   flare(sr[0], sr[1], K.fl, lime, .3); ring(sr[0], sr[1], K.R, lime, 1.6); dot(sr[0], sr[1], K.R * .5, lime);
   // B: everything but Liftoff steps back
   if (pick > 0) {
    const F = frameRect(), vy = sm ? 72 : 150;
    A(.68 * pick, () => { fill(0, vy, F[0] - 3, H - vy, bg); fill(F[0] + F[2] + 3, vy, W - F[0] - F[2] - 3, H - vy, bg) })
   }
   // the three tallies. The first is the headline of the opening, made small.
   const s1 = L('Showrunner agent', '位总导演智能体'), s3 = L('reads ', '先读'), s4 = L('the brief', '这段提示词');
   const nw = widthOf('1', K.num, 'sans', 580), w1 = widthOf(s1, K.f1, 'sans', 560), w3 = widthOf(s3, K.f2, 'sans', 470), w4 = widthOf(s4, K.f2, 'sans', 560);
   const hx0 = (W - nw - K.space - Math.max(w1, w3 + w4)) / 2, htx = hx0 + nw + K.space;
   text('1', mix(hx0, K.tx, hm), mix(K.y, K.ty, hm), mix(K.num, K.tn, hm), lime, 'left', 'sans', 580);
   text(s1, mix(htx, K.tx + widthOf('1', K.tn, 'sans', 580) + K.tg, hm), mix(K.l1, K.ty + K.off, hm), mix(K.f1, K.tl, hm), ink, 'left', 'sans', 560);
   A(1 - ease(hm, 0, .45), () => {
    text(s3, htx, K.l2, K.f2, muted, 'left', 'sans', 470); text(s4, htx + w3, K.l2, K.f2, lime, 'left', 'sans', 560);
    text(L('THE WRITTEN BRIEF', '输入提示词'), W / 2, K.mark, K.small, lime, 'center', 'mono', 540);
    const y0 = K.mark + (sm ? 16 : 14), y1 = K.root - K.R - (sm ? 4 : 6), h = sm ? 5 : 6;
    c.beginPath(); c.moveTo(W / 2, y0); c.lineTo(W / 2, y1); c.moveTo(W / 2 - h, y1 - h); c.lineTo(W / 2, y1); c.lineTo(W / 2 + h, y1 - h); c.strokeStyle = lime; c.lineWidth = sm ? 2.2 : 2; c.stroke()
   });
   const tally = (num, ref, lab, col, mid, a) => A(a, () => {
    const wn = widthOf(ref, K.tn, 'sans', 580), tot = wn + K.tg + widthOf(lab, K.tl, 'sans', 560), x = mid ? (W - tot) / 2 : W - K.tx - tot;
    text(num, x + wn, K.ty, K.tn, col, 'right', 'sans', 580); text(lab, x + wn + K.tg, K.ty + K.off, K.tl, ink, 'left', 'sans', 560)
   });
   tally(String(Math.max(1, leads)), '5', L('Scene-lead agents', '位场景导演智能体'), ink, true, ease(t, T.briefs + .64, T.briefs + .9));
   tally(String(Math.max(5, lit62)), '62', L('Builder agents', '位搭建智能体'), blue, false, ease(t, T.count + .1, T.count + .35))
  })
 }

 // ---- the reminder that stays: the amber frame becomes a chip ----
 function chip(t) {
  const pick = ease(t, T.pick, T.pick + .45); if (pick <= 0) return;
  const m = ease(t, T.morph, T.morph + .9), F = frameRect(), C1 = chipRect(), r = mixR(F, C1, m), on = ease(t, T.morph + .3, T.morph + .75);
  A(on * .72, () => { rr(r[0], r[1], r[2], r[3], r[3] / 2); c.fillStyle = bg; c.fill() });
  A(pick, () => {
   // the frame draws itself from the top centre, both ways round
   const lw = mix(sm ? 3.2 : 2.8, sm ? 2.2 : 1.7, m), rad = mix(sm ? 8 : 11, C1[3] / 2, m);
   c.save(); rr(r[0], r[1], r[2], r[3], rad); c.strokeStyle = amber; c.lineWidth = lw;
   if (pick < 1) { const per = 2 * (r[2] + r[3]); c.setLineDash([per * pick, per]); }
   c.stroke(); c.restore()
  });
  A(on, () => {
   const cy = r[1] + r[3] / 2, fs = sm ? 24 : 17;
   bead(r[0] + (sm ? 20 : 18), cy, sm ? 8.5 : 6.5, 1, .4);
   text(L('Liftoff · 14 of 62', '升空 · 62 位中的 14 位'), r[0] + (sm ? 36 : 32), cy + 1, fs, ink, 'left', 'sans', 560)
  })
 }

 // ---- C, D, E: lanes, the two bars, the tray ----
 function segment(i, r, cols) {     // a lane in small: band, baseline, one column per minute
  const x = r[0], y = r[1], w = r[2], h = r[3];
  A(.26, () => fill(x, y, w, h, blue)); A(.85, () => fill(x, y + h - 1.2, w, 1.2, blue));
  if (cols > 0 && h > 4) A(cols, () => {
   c.fillStyle = sky; const a = AGG[i], cw = Math.max(.9, w / a.length * .74);
   for (let k = 0; k < a.length; k++) { const hh = (h - 2.5) * Math.min(1, Math.sqrt(a[k] / 2.2)); if (hh > .3) c.fillRect(x + w * k / a.length, y + h - 1.2 - hh, cw, hh) }
  })
 }
 const STEPS = [10, 30, 60, 300, 600];
 function tickLabel(v) {
  if (v < 60) return sm ? L(v + 's', v + ' 秒') : L(v + ' s', v + ' 秒');
  if (v % 60) return null;
  return sm ? L(v / 60 + 'm', v / 60 + ' 分') : L(v / 60 + ' min', v / 60 + ' 分')
 }
 // The axis. Every label carries its unit, so the change of scale reads as seconds -> minutes, not as a new clock.
 function axis(g, X, tB, t) {
  const y = g.axisY, TW = g.x1 - g.x0, fs = g.fs, ly = y + (sm ? 20 : 20), lo = sm ? 70 : 56, hi = sm ? 90 : 74;
  fill(g.x0, y, TW, 1.2, 'rgba(246,248,249,.42)');
  const tick = (x, h, a, lab, strong) => {
   if (x > g.x1 + 1 || a <= .004) return;
   A(a, () => {
    fill(x - .6, y, 1.2, h, strong ? ink : 'rgba(246,248,249,.6)');
    if (lab) { const w = widthOf(lab, fs, 'mono', strong ? 600 : 450); text(lab, Math.min(x, W - 6 - w / 2), ly, fs, strong ? ink : muted, 'center', 'mono', strong ? 600 : 450) }
   })
  };
  const al = STEPS.map(S => clamp((S / tB * TW - lo) / (hi - lo)));
  let s0 = al.findIndex(a => a > 0); if (s0 < 0) s0 = STEPS.length - 1;
  const aEnd = ease(t, T.sweepEnd - .3, T.sweepEnd - .05), a40 = 1 - ease(t, tLastStart, tLastStart + .3) * (t < T.zoom + .4 ? 1 : 0);
  for (let v = STEPS[s0]; v <= tB + 1; v += STEPS[s0]) {
   let a = 0; for (let k = s0; k < STEPS.length; k++) if (v % STEPS[k] === 0) a = Math.max(a, al[k]);
   if (v > SPAN - (sm ? (ZH ? 1100 : 700) : 420)) a *= 1 - aEnd;
   const lab = tickLabel(v);
   tick(X(v), lab ? 6 : 4, lab ? a : a * .6, sm && v === 40 && a40 < 1 ? null : lab)
  }
  // the last second on record: where the clock stops
  if (aEnd > 0) tick(X(SPAN), 8, aEnd, fmtClock(SPAN), true);
  text('0', g.x0, ly, fs, muted, 'center', 'mono', 450)
 }

 function drawTime(t) {
  const g = LANES(), f = SUMG(), tr = TRAY(), b = BEADG(), TW = g.x1 - g.x0;
  const aIn = ease(t, T.morph + .15, T.morph + .85), e = ease(t, T.sum, T.sum + 1), dockA = ease(t, T.dock, T.dock + .4);
  const tB = viewB(t), now = jobNow(t), zoomed = ease(tB, 60, 400);
  // D: no second zoom of the axis. The block of lanes itself shrinks to the scale of the chain.
  const x0 = mix(g.x0, f.x0, e), k2 = (g.x1 - f.x0) / SUM, pps = Math.exp(mix(Math.log(TW / tB), Math.log(k2), e));
  const X = s => x0 + s * pps, bw = 10 * pps;
  const lanesH = g.pitch * N, stripe = f.clkH / N;
  const yc = i => mix(g.top + g.pitch * (i + .5), f.clkY + stripe * (i + .5), e), bh = mix(g.band, stripe * .84, e);

  // not a black chart: the finished shot, far back; later the first frame of Build
  const ba = ease(t, T.land + .1, T.land + 1);
  A(.15 * ease(t, T.morph + .1, T.morph + .8) * mix(1, .8, e) * (1 - ease(t, T.dock + .5, T.land + .5)), () => coverIn(img.film, 0, 0, W, H));
  if (ba > 0) {
   const top = sm ? 52 : 0, h = tr.row - top - 6, w = h * 16 / 9;
   if (ok(img.build)) A(.62 * ba, () => c.drawImage(img.build, (W - w) / 2, top, w, h));
   if (!sm) A(ba, () => { const s = c.createLinearGradient(0, 0, 0, 104); s.addColorStop(0, 'rgba(2,8,13,.95)'); s.addColorStop(1, 'rgba(2,8,13,0)'); fill(0, 0, W, 104, s) })
  }

  // lane rows and the axis
  A(aIn * (1 - ease(e, 0, .4)), () => { for (let i = 0; i <= N; i++) fill(g.x0, g.top + g.pitch * i - .5, TW, 1, 'rgba(246,248,249,.11)') });
  A(aIn * (1 - ease(e, 0, .14)), () => axis(g, X, tB, t));

  // the 14 lanes: a band while the agent runs, one bar per ten seconds with tool calls
  if (now >= 0 && dockA < 1) A(1 - dockA, () => {
   for (let i = 0; i < N; i++) {
    if (now < START[i]) continue;
    const xa = X(START[i]), xb = Math.max(xa + 1, X(Math.min(now, ENDT[i]))), y = yc(i) - bh / 2;
    A(mix(.24, .95, e), () => fill(xa, y, xb - xa, bh, blue));
    if (e < 1) A(1 - e, () => {
     A(.8, () => fill(xa, y + bh - 1.5, xb - xa, 1.5, blue));
     fill(xa, y, 2, bh, sky); if (now >= ENDT[i] - 1e-6) fill(xb - 2, y, 2, bh, sky);
     const bars = 1 - ease(bw, 10, 28);
     if (bars > 0) A(bars, () => {
      const jn = Math.min(NB - 1, Math.floor(now / 10)), wd = Math.max(1, bw * .72); c.fillStyle = sky;
      for (let j = 0; j <= jn; j++) { const k = CALLS[i][j]; if (!k) continue; const hh = (bh - 3) * Math.min(1, Math.sqrt(k / 4)) * ease(now / 10 - j, 0, 9); c.fillRect(X(j * 10) + bw * .14, y + bh - 1.5 - hh, wd, hh) }
     });
     // the recorded start, readable while the axis shows seconds
     A((1 - zoomed) * ease(t, tS[i] + .08, tS[i] + .35), () => {
      const left = START[i] > (sm ? 24 : 33);
      text(fmtSec(START[i]), left ? xa - (sm ? 8 : 9) : xa + (sm ? 9 : 9), yc(i) + 1, sm ? 24 : 13, ink, left ? 'right' : 'left', 'mono', 500)
     })
    })
   }
  });

  // lane heads: the blue dot of the count, and the name of its part
  const headA = 1 - ease(t, T.sum, T.sum + .35);
  if (headA > 0) for (let i = 0; i < N; i++) {
   const d = ease(t, T.morph + .05 + i * .03, T.morph + .9 + i * .03), from = slot(2, i), cy = g.top + g.pitch * (i + .5);
   const px = mix(from[0], g.hx, d), py = mix(from[1], cy, d), run = t >= tS[i] ? ease(t, tS[i], tS[i] + .25) : 0;
   A(headA, () => {
    bead(px, py, mix(b.r, g.hr, d), 1, mix(.6, .3, d));
    const pe = (t - tS[i]) / .5; if (pe > 0 && pe < 1) A(.6 * (1 - pe), () => ring(px, py, g.hr + (sm ? 8 : 9) * outCubic(pe), '#a9daf8', 1.5));
    A(ease(d, .8, 1), () => text(L(taskEN[i], taskZH[i]), g.nx, cy + 1, g.ns, run > .5 ? ink : '#aab7c3', 'left', 'sans', 500, g.x0 - g.nx - 10))
   })
  }

  // last start and first finish: the two edges of "all 14 at once"
  const edgeOff = 1 - ease(t, T.sum, T.sum + .3);
  const mA = ease(t, tLastStart + .05, tLastStart + .35) * edgeOff, mB = ease(t, tFirstEnd, tFirstEnd + .3) * edgeOff;
  A(mA * .7, () => vline(X(LAST_START), g.top - 2, g.axisY, amber, 1.3, [4, 4]));
  A(mB * .7, () => vline(X(FIRST_END), g.top - 2, g.axisY, amber, 1.3, [4, 4]));
  A(mA * (1 - ease(t, T.zoom, T.zoom + .25)), () => { const x = X(LAST_START); fill(x - .8, g.axisY, 1.6, 8, ink); text(fmtSec(LAST_START), x, g.axisY + 20, g.fs, ink, 'center', 'mono', 600) });

  // now-line
  const nl = ease(t, T.starts - .15, T.starts + .1) * (1 - ease(t, T.sweepEnd - .1, T.sweepEnd + .25));
  if (nl > 0) A(nl, () => {
   const x = X(Math.max(0, now));
   vline(x, g.top - 5, g.axisY + 4, ink, sm ? 2 : 1.6);
   if (!sm) { const lab = fmtClock(Math.max(0, now)), w = widthOf(lab, 14, 'mono', 600) + 16, fx = Math.max(g.x0 - 20, Math.min(g.x1 - w + 20, x - w / 2)); rr(fx, g.top - 29, w, 22, 4); c.fillStyle = ink; c.fill(); text(lab, fx + w / 2, g.top - 17.5, 14, bg, 'center', 'mono', 600) }
  });

  // counters: how many run, how many tool calls so far
  let running = 0; for (let i = 0; i < N; i++) if (t >= tS[i] && t < tE[i]) running++;
  const cA = ease(t, T.lanes - .3, T.lanes) * (1 - ease(t, T.sum, T.sum + .3)), runA = 1 - ease(t, T.sweepEnd, T.sweepEnd + .3), br = ease(t, T.bracket + .1, T.bracket + .7) * (1 - ease(t, T.sum, T.sum + .3));
  const callsNow = now < 0 ? 0 : mix(cumCalls[Math.min(NB, Math.floor(now / 10))], cumCalls[Math.min(NB, Math.floor(now / 10) + 1)], (now / 10) % 1);
  if (sm) A(cA * runA, () => text(running + L(' running', ' 位在工作') + '  ·  ' + fmtClock(Math.max(0, now)), W - 12, 28, 24, muted, 'right', 'sans', 500));
  else A(cA, () => {
   const y = g.axisY + 72, a = String(running), wa = widthOf(a, 30, 'mono', 600);
   A(runA, () => { text(a, 44, y, 30, ink, 'left', 'mono', 600); text(L('running', '位在工作'), 44 + wa + 10, y + 1, 17, muted, 'left', 'sans', 500) });
   A(zoomed * ease(callsNow, 100, 180), () => {
    const lab = L('tool calls', '次工具调用'), wl = widthOf(lab, 17, 'sans', 500);
    text(lab, g.x1, y + 1, 17, muted, 'right', 'sans', 500); text(thousands(callsNow), g.x1 - wl - 10, y, 30, ink, 'right', 'mono', 600)
   })
  });

  // the bracket: from the last start to the first finish, and the number in large type
  if (br > 0) {
   const xa = X(LAST_START), xb = X(FIRST_END), mid = (xa + xb) / 2, half = (xb - xa) / 2 * ease(br, 0, .8), y = g.top - (sm ? 7 : 10);
   A(.62 * br, () => { fill(g.x0 - 1, g.top, xa - g.x0 + 1, lanesH, bg); fill(xb, g.top, g.x1 - xb + 2, lanesH, bg) });
   A(br, () => {
    fill(mid - half, y, half * 2, sm ? 2.6 : 2.4, amber);
    A(ease(br, .75, 1), () => { fill(xa - 1.2, y, 2.4, sm ? 7 : 10, amber); fill(xb - 1.2, y, 2.4, sm ? 7 : 10, amber) });
    A(ease(br, .3, .85), () => {
     const n1 = fmtClock(OVERLAP), n2 = L(', all 14 at once', '，14 位同时在工作'), s1 = sm ? 32 : 42, s2 = sm ? 26 : 28;
     const wa = widthOf(n1, s1, 'sans', 640), wb = widthOf(n2, s2, 'sans', 560), x = sm ? W - 12 - wa - wb : mid - (wa + wb) / 2, yy = sm ? 28 : y - 32;
     text(n1, x, yy, s1, amber, 'left', 'sans', 640); text(n2, x + wa, yy + (sm ? 2 : 5), s2, ink, 'left', 'sans', 560)
    })
   })
  }

  // two bars on one scale: the 14 durations end to end, and the clock
  const furn = 1 - dockA;
  if (t >= T.sum + .4 && furn > 0) {
   let landed = 0; for (let i = 0; i < N; i++) landed += DURS[i] * ease(t, T.chain + i * .07, T.chain + .65 + i * .07);
   const line = (x, y, num, about, tail) => {
    const ns = sm ? 34 : 46, ts = sm ? 24 : 21;
    if (about) { text(about, x, y + 1, ts, muted, 'left', 'sans', 500); x += widthOf(about, ts, 'sans', 500) + (sm ? 8 : 9) }
    text(num, x, y, ns, ink, 'left', 'sans', 620); x += widthOf(num, ns, 'sans', 620) + (sm ? 12 : 14);
    text(tail, x, y + 1, ts, muted, 'left', 'sans', 500, g.x1 - x)
   };
   A(ease(t, T.chain + .1, T.chain + .5) * furn, () => line(f.x0, f.titleY, fmtHM(landed), landed > SUM - 1 ? L('Added up: about', '加起来约') : L('Added up:', '加起来'), sm ? L('14 working times', '14 位的工作时长') : L('the 14 agents\u2019 working times, end to end', '14 位各自的工作时长，首尾相接')));
   A(ease(t, T.sum + .45, T.sum + .8) * furn, () => line(X(SPAN) + (sm ? 14 : 18), mix(g.top + lanesH / 2, f.clkY + f.clkH / 2, e), L('57 min', '57 分'), L('On the clock:', '时钟上：'), sm ? '' : L('first start to last finish', '从第一位开工到最后一位收工')))
  }

  // chain segments; then two rows of seven; then the tray
  if (t >= T.chain) {
   const fo = ease(t, T.dock, T.dock + .75), d = ease(t, T.land, T.land + .9), gr = ease(t, T.grow, T.grow + 1.5), fr = Math.round(mix(5, 95, gr));
   for (let i = 0; i < N; i++) {
    const s = ease(t, T.chain + i * .07, T.chain + .65 + i * .07); if (s <= 0) continue;
    const st = [X(START[i]), f.clkY + stripe * i + stripe * .08, DURS[i] * pps, stripe * .84];
    const ch = [f.x0 + CUM[i] * k2, f.chainY, DURS[i] * k2 - 1.5, f.chainH], low = i >= 7;
    const fd = [ch[0] - (low ? CUM[7] * k2 * fo : 0), ch[1] + (low ? (f.chainH + 8) * fo : 0), ch[2], ch[3]];
    const cx = tr.margin + (i % 7) * (tr.w + tr.gap), cy = tr.row + Math.floor(i / 7) * (tr.h + tr.gap);
    const ft = [cx + 1, cy + tr.h - tr.foot + 1, tr.w - 2, tr.foot - 2];
    if (d > 0) A(ease(d, .1, .7), () => { fill(cx, cy, tr.w, tr.h, '#0a1622'); fill(cx, cy + tr.h - tr.foot, tr.w, tr.foot, '#071019') });
    const sx = ease(s, .3, 1), sy = ease(s, 0, .6), up = [mix(st[0], ch[0], sx), mix(st[1], ch[1], sy), mix(st[2], ch[2], sx), mix(st[3], ch[3], sy)];
    A(ease(s, 0, .2), () => segment(i, t >= T.dock ? mixR(fd, ft, d) : up, ease(s, .6, 1)));
    if (d > 0) {
     const ih = tr.h - tr.foot, iw = ih * 4 / 3, px = cx + (tr.w - iw) / 2;
     A(ease(d, .5, 1), () => {
      cell(i, fr, px, cy, iw, ih);
      // work in progress is blue; the part gets its own colours as it is finished
      A(1 - ease(gr, .62, 1), () => { c.globalCompositeOperation = 'color'; fill(px, cy, iw, ih, blue) });
      const w = sm ? 38 : 31, h = sm ? 28 : 24;
      fill(cx, cy, w, h, 'rgba(5,10,17,.9)'); text(String(i + 1).padStart(2, '0'), cx + w / 2, cy + h / 2 + 1, sm ? 24 : 18, ink, 'center', 'mono', 610)
     })
    }
   }
   A(ease(t, T.grow - .25, T.grow + .15), () => {
    const s = L('Bars: recorded tool calls. Growth: illustrative.', '竖条是工具调用的真实记录，生长过程为示意。'), fs = sm ? 24 : 14, w = widthOf(s, fs, 'sans', 500), y = tr.row - (sm ? 21 : 17);
    A(.78, () => { rr(W - tr.margin - w - 16, y - fs * .72, w + 16, fs * 1.44, 5); c.fillStyle = bg; c.fill() });
    text(s, W - tr.margin - 8, y + 1, fs, muted, 'right', 'sans', 500)
   })
  }
 }

 // ---- the sentence of the beat ----
 function headline(t) {
  let k = 0; for (let i = 0; i < HEADS.length; i++) if (t >= HEADS[i][0]) k = i;
  const t0 = HEADS[k][0], t1 = k + 1 < HEADS.length ? HEADS[k + 1][0] : DUR + 9;
  return [HEADS[k][ZH ? 2 : 1], Math.min(k ? ease(t, t0, t0 + .14) : 1, 1 - ease(t, t1 - .14, t1)), k]
 }

 function draw(t) {
  c.clearRect(0, 0, W, H); fill(0, 0, W, H, bg);
  if (t >= T.morph) drawTime(t);
  drawCount(t);
  chip(t);
  const h = headline(t);
  // desktop: the sentence stands in the picture. In A and B under the tallies, from C on at the top left.
  if (!sm && h[2] > 0) A(h[1], () => {
   if (h[2] < 4) {      // the sentence of B rides up to the place the sentences of C will take
    const m = h[2] === 3 ? ease(t, T.morph + .25, T.morph + .8) : 0, fs = mix(24, 26, m);
    text(h[0], mix((W - widthOf(h[0], fs, 'sans', 540)) / 2, 44, m), mix(KIT().sy, 46, m), fs, ink, 'left', 'sans', 540)
   }
   else text(h[0], 44, 46, 26, ink, 'left', 'sans', 560, chipRect()[0] - 44 - 24)
  });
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
 for (let g = 0; g < 5; g++) load('scene' + g, LIFT + 'take' + (g + 1) + '.webp');
 for (let i = 0; i < N; i++) load('b' + i, LIFT + 'builders/' + String(i + 1).padStart(2, '0') + '.webp');
 load('film', SITE + 'assets/launch.webp');
 load('build', LIFT + 'assembly0.webp');
 const fontsDone = () => { if (!fontsReady) { fontsReady = true; settle() } };
 try {
  Promise.all(['500 20px "DM Sans"', '600 20px "DM Sans"', '500 20px "Geist Mono"', '600 20px "Geist Mono"'].map(f => document.fonts.load(f, ZH ? '中文 0' : 'Ag 0'))).then(fontsDone, fontsDone)
 } catch (err) { fontsDone() }
 setTimeout(fontsDone, 2500)
})();
