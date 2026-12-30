/* One unbroken build-up that reads as a crowd.
   One clock in seconds. Every frame is a pure function of that clock, so it can be
   paused, scrubbed or frozen (?t=SECONDS). One blue dot is one agent from start to end.
   Green appears once, on the scene that is chosen as the example. */
const SITE = '/nano-code2video-harness-blog/';
(() => {
 'use strict';
 const LIFT = SITE + 'assets/lift/';
 const query = new URLSearchParams(location.search), zh = query.get('lang') === 'zh';
 const L = p => Array.isArray(p) ? p[zh ? 1 : 0] : p;
 const stage = document.getElementById('stage'), canvas = stage.querySelector('canvas'), c = canvas.getContext('2d');
 const playButton = document.getElementById('play'), seek = document.getElementById('seek'), stamp = document.getElementById('time'), say = document.getElementById('say');

 // ---------------------------------------------------------------- data
 // Names, counts and the three examples per scene: taskEN, reelNames, run.builders, samples, crewViews, crewCrops in lift.js.
 const SCENES = [['Pad 39A', '发射台'], ['Ignition', '点火'], ['Liftoff', '升空'], ['Ascent', '爬升'], ['Separation', '级间分离']];
 const CREW = [12, 14, 14, 11, 11];
 const PARTS = [['Launch site', '场地与潟湖'], ['Launch deck', '发射平台'], ['Tower steel', '塔架钢构'], ['Tower crown', '塔顶'], ['Swing arms', '摆臂'], ['Saturn V', '土星五号'], ['Fin B', '尾翼 B'],
  ['F-1 nozzles', 'F-1 喷管'], ['Exhaust', '尾焰'], ['Water spray', '喷水'], ['Cold vapor', '冷凝蒸汽'], ['South plume', '南侧烟云'], ['North plume', '北侧烟云'], ['Falling ice', '落冰']];
 // scene -> builder number -> [still, centre u, centre v, zoom]
 const EXAMPLES = [
  {9: ['r109', .26, .61, 1.85], 10: ['r110', .54, .27, 2.22], 11: ['task1', .668, .60, 3.1]},
  {2: ['r202', .36, .68, 1.94], 11: ['task2', .45, .365, 1.8], 10: ['r210', .50, .86, 2.4]},
  {},
  {8: ['r408', .457, .568, 2.26], 4: ['task4', .526, .373, 2.94], 3: ['r403', .346, .797, 2.17]},
  {5: ['r505', .17, .911, 2.57], 4: ['task5', .414, .319, 2.17], 10: ['r510', .57, .69, 2.42]}
 ];
 // Start second of each Liftoff builder: intervals[i][0] in lift.js. They land in this rhythm, 37 s drawn as 3 s.
 const STARTS = [0, .29, 6.31, 6.56, 7.2, 8.85, 10.1, 23.84, 25.56, 34.06, 34.67, 7.84, 35.4, 36.16];
 // From the last start (36.16 s) to the first end (3012.20 s) all 14 are at work: 2,976 s.
 const SHARED = 3012.20 - 36.16;
 // calls in lift.js (one count per 10 s, one clock for all 14), summed into 40 equal slices of that shared window. A count belongs to the slice its middle falls in.
 const CALLS = [
  [10,8,3,4,4,9,4,0,9,4,5,4,1,9,6,2,8,11,11,8,6,4,9,8,4,0,12,9,8,8,7,11,8,7,8,9,8,7,7,7],
  [9,4,3,2,9,7,3,6,7,5,4,7,1,9,8,9,2,10,7,7,0,13,11,7,7,7,8,8,6,7,4,9,6,10,8,8,6,7,7,5],
  [7,3,3,3,2,2,2,5,3,3,4,3,3,2,3,0,8,2,4,3,3,5,5,3,4,4,2,2,2,1,11,5,4,8,3,6,8,4,4,1],
  [5,1,5,3,3,4,3,2,4,3,1,4,0,3,2,6,5,5,4,3,7,5,4,3,2,2,9,6,3,6,5,6,5,5,3,5,3,7,5,5],
  [7,3,1,3,4,2,5,8,3,0,5,2,0,3,4,2,4,6,4,5,6,1,3,4,2,3,7,9,2,9,7,6,6,7,2,4,5,3,1,4],
  [10,2,10,4,4,8,6,1,9,6,4,10,9,8,11,6,3,7,3,7,5,3,11,9,0,4,11,12,7,13,5,10,8,13,2,10,9,6,12,7],
  [10,5,7,3,6,4,9,3,6,7,5,8,8,11,6,6,8,7,4,8,8,6,8,1,14,7,10,7,3,9,7,10,10,9,10,10,6,3,6,5],
  [11,4,9,2,6,9,3,8,9,2,8,7,1,8,4,8,8,5,5,7,6,3,8,1,9,9,9,9,6,8,11,10,9,8,15,11,8,6,11,10],
  [15,12,5,3,4,4,4,2,5,8,4,10,4,6,5,3,0,5,3,4,3,1,6,4,3,3,3,2,4,5,3,5,1,10,9,10,11,10,12,9],
  [16,9,8,3,4,5,6,0,1,5,3,6,4,6,1,3,2,7,6,3,2,0,7,1,11,8,7,12,7,11,7,9,9,8,5,0,4,9,4,5],
  [12,10,5,2,13,8,11,8,7,8,2,11,7,10,6,7,2,6,2,5,5,2,2,0,2,6,2,1,5,1,3,5,0,7,3,5,14,10,15,7],
  [11,9,8,5,2,9,5,4,3,2,3,2,5,2,8,5,0,3,3,2,7,5,2,2,3,7,7,1,2,0,4,8,4,1,3,5,4,3,5,6],
  [16,7,10,6,7,8,4,4,5,6,7,6,7,4,2,4,0,1,2,0,3,2,2,7,6,5,4,2,2,7,5,10,5,7,6,6,4,13,12,12],
  [15,8,6,1,4,9,7,5,9,7,5,5,6,8,4,6,7,7,10,6,6,1,15,9,11,7,5,10,4,9,7,12,6,11,9,10,9,9,11,7]
 ];
 // Where each part sits in the last frame of the opening shot (prologueParts in lift.js, checked on that frame).
 const PINS = {1: [.285, .862], 2: [.547, .822], 3: [.543, .551], 4: [.5365, .405], 5: [.5245, .465], 6: [.4925, .30], 7: [.4835, .478], 8: [.494, .512], 9: [.4965, .66], 10: [.478, .775], 11: [.549, .625], 12: [.115, .50], 13: [.795, .60], 14: [.4875, .39]};
 // Where the agent's dot stands: beside the rocket (left), beside the tower (right), or on the part itself.
 const DOCKS = {6: [.441, .300, -1], 14: [.441, .385, -1], 7: [.441, .470, -1], 8: [.441, .555, -1], 9: [.441, .640, -1], 10: [.441, .745, -1],
  4: [.583, .365, 1], 5: [.583, .450, 1], 3: [.583, .535, 1], 11: [.583, .620, 1], 2: [.583, .790, 1], 12: [.115, .50, 1], 13: [.795, .60, 1], 1: [.285, .862, 1]};
 const RIDERS = {6: 1, 7: 1, 8: 1, 14: 1, 9: .5};

 // ---------------------------------------------------------------- time
 const T = {
  fold: [.45, 1.3], film: [2.35, 3.1], cut: [3.0, 3.45], split: [2.3, 3.2], lead: 3.5, up: [5.0, 6.0],
  land: 5.85, landFor: 3.0, pics: 10.95, grid: [12.2, 13.25], grow: [15.9, 18.0], panels: [19.5, 20.5], roll: 20.05, choose: 23.15, expand: [23.45, 24.5], ride: 23.45
 };
 const RATE = .8, END = 28;
 const BEATS = [
  {at: 0, unit: ['agent', '个智能体'], line: [['The showrunner splits the brief in five.'], ['总导演把提示词拆成五场戏。']],
   say: ['A showrunner agent splits the brief in five.', '一个总导演智能体把提示词拆成五场戏。']},
  {at: 3.3, unit: ['agents', '个智能体'], line: [['Each scene lead splits', 'a scene into parts.'], ['每位场景导演', '再把一场戏拆成部件。']],
   say: ['Five scene leads split the scenes into parts.', '五位场景导演各把一场戏拆成部件。']},
  {at: 6.1, unit: ['agents', '个智能体'], line: [['Each builder agent', 'makes one part.'], ['每位搭建智能体', '做一个部件。']],
   say: ['62 builder agents each make one part.', '62 位搭建智能体，每位做一个部件。']},
  {at: 8.9, unit: ['agents', '个智能体'], line: [['plan and build', 'one film.'], ['一起规划、搭建', '一部影片。']],
   say: ['68 agents plan and build one film.', '68 个智能体一起规划、搭建一部影片。'], note: ['Plus camera, light, sound and review agents.', '另有负责镜头、灯光、声音和评审的智能体。']},
  {at: 12.2, n: 14, unit: ['of the 62 builders', '位搭建智能体（共 62 位）'], line: [['make Liftoff,', 'the scene you saw first.'], ['负责“升空”，', '也就是开头看到的那一场。']],
   say: ['14 of the 62 make Liftoff, the scene you saw first.', '62 位中有 14 位负责“升空”，也就是开头看到的那一场。']},
  {at: 15.9, n: 14, unit: ['at work at the same time', '位同时在做'], clock: true, line: [[''], ['']],
   say: ['All 14 work at the same time, for 49\u00a0min\u00a036\u00a0s.', '14 位同时在做，重叠了 49 分 36 秒。'], note: ['Bars: recorded tool calls. Growth: illustrative.', '条形是工具调用的真实记录，生长过程为示意。']},
  {at: 19.5, till: 23.65, n: 62, unit: ['builder agents', '位搭建智能体'], line: [['Five scenes at the same time.'], ['五场戏同时进行。']],
   say: ['Five scenes, built at the same time.', '五场戏同时搭建。']},
  {at: 24.2, n: 14, unit: ['of the 62 made Liftoff', '位做出了“升空”这一场'], line: [['This is one of its five shots.'], ['这是其中一个镜头，全场共五个。']],
   say: ['These 14 made Liftoff. This is one of its five shots.', '这 14 位做出了“升空”。这是全场五个镜头中的一个。']}
 ];

 // ---------------------------------------------------------------- helpers
 const W = 1600, H = 900;
 const BLUE = '#69b6e6', INK = '#f6f8f9', MUTED = '#b9c5d1', BG = '#06080b', LIME = '#b9e769';
 const clamp = v => Math.max(0, Math.min(1, v)), mix = (a, b, u) => a + (b - a) * u;
 const smooth = x => { x = clamp(x); return x * x * x * (10 + x * (-15 + 6 * x)); };
 const ease = (t, a, b) => smooth((t - a) / (b - a));
 const span = (t, [a, b]) => ease(t, a, b);
 const pop = p => { p = clamp(p) - 1; return 1 + 2.5 * p * p * p + 1.5 * p * p; };
 const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
 const mixR = (a, b, u) => a.map((v, i) => mix(v, b[i], u));
 const over = (a, fn) => { if (a <= .003) return; c.save(); c.globalAlpha *= Math.min(1, a); fn(); c.restore(); };
 let sm = false;
 const z = (desk, phone) => sm ? phone * W / 366 : desk; // stage units; the second value is in pixels of a 366 px wide phone picture
 const face = (size, wt = 500, f = 'sans') => {
  c.font = (f === 'serif' && !zh ? 'italic ' : '') + wt + ' ' + size + 'px ' + ({sans: '"DM Sans"', mono: '"Geist Mono"', serif: '"Source Serif"'})[f] + ',"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif';
 };
 function text(str, x, y, size, {col = INK, align = 'left', wt = 500, f = 'sans', base = 'alphabetic', max} = {}) {
  face(size, wt, f); c.textAlign = align; c.textBaseline = base; c.fillStyle = col;
  if (max) { const w = c.measureText(str).width; if (w > max) face(size * max / w, wt, f); }
  c.fillText(str, x, y);
 }
 const widthOf = (str, size, wt, f) => { face(size, wt, f); return c.measureText(str).width; };
 const box = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
 // Fill rectangle r with a picture (source area s), centred on u, v.
 function cover(img, r, u = .5, v = .5, zoom = 1, s) {
  const [sx, sy, sw, sh] = s || [0, 0, img.naturalWidth || img.videoWidth || img.width, img.naturalHeight || img.videoHeight || img.height];
  if (!sw) return;
  const k = Math.max(r[2] / sw, r[3] / sh) * zoom, w = r[2] / k, h = r[3] / k;
  c.drawImage(img, sx + clamp(u - w / sw / 2 < 0 ? 0 : Math.min(u - w / sw / 2, 1 - w / sw)) * sw, sy + clamp(v - h / sh / 2 < 0 ? 0 : Math.min(v - h / sh / 2, 1 - h / sh)) * sh, w, h, ...r);
 }

 // ---------------------------------------------------------------- media
 const pics = {}, atlas = [];
 const load = (key, src) => new Promise(done => {
  const img = pics[key] = new Image(); img.onload = async () => { try { await img.decode(); } catch { /* drawn when ready */ } done(img); }; img.onerror = () => { console.error('missing ' + src); done(img); }; img.src = src;
 });
 const clips = [0, 1, 2, 3, 4, 5].map(i => {
  const v = document.createElement('video');
  v.muted = v.defaultMuted = v.playsInline = true; v.preload = 'auto'; v.src = LIFT + (i < 5 ? 'rushes.mp4' : 'steam.mp4');
  return v;
 });
 // rushes.mp4 holds 60 frames (2.5 s) per scene. steam.mp4 is the opening shot, the finished pass in its top left quarter.
 const clipTime = (i, t) => i < 5 ? i * 2.5 + clamp((t - T.roll) * RATE / 2.46) * 2.46 + .02 : clamp((t - T.ride) * RATE / 2.5) * 2.5 + .02;
 const clipOn = (i, t) => i < 5 ? t > T.panels[0] - 1.2 && t < T.expand[1] : t > T.expand[0] - 1.5;
 const clipRolls = (i, t) => i < 5 ? t >= T.roll && t < T.roll + 2.46 / RATE : t >= T.ride && t < T.ride + 2.5 / RATE;
 const usable = v => v.readyState >= 2 && !v.seeking && v.videoWidth;

 // ---------------------------------------------------------------- people
 const cx = i => 160 + 320 * i;
 const rowOf = j => Math.floor(j / 3);
 // The crowd: rows of three, packed like balls, under each scene.
 function crowdSpot(i, j) {
  const p = 84, row = rowOf(j), last = Math.ceil(CREW[i] / 3) - 1, inRow = row === last ? CREW[i] - 3 * last : 3;
  const shift = row % 2 ? .25 : -.25;
  let col = j % 3 - 1; if (inRow === 2) col = j % 3 - (row % 2 ? 1 : 0);
  return [cx(i) + (col + shift) * p, 446 + row * p * .87];
 }
 const people = [];
 // The 14 Liftoff builders land in the rhythm of their recorded starts. No starts are published for the
 // other 48, so they simply fill the gaps, scene by scene, and the total climbs evenly.
 const slots = Array.from({length: 62}, (_, k) => Math.pow(k / 61, .92)), left = slots.slice();
 for (const s of STARTS) left.splice(left.reduce((best, v, k) => Math.abs(v - s / 36.16) < Math.abs(left[best] - s / 36.16) ? k : best, 0), 1);
 const filled = [0, 0, 14, 0, 0], times = [[], [], [], [], []];
 for (const v of left) { // always to the scene that lags most
  const i = [0, 1, 3, 4].filter(k => filled[k] < CREW[k]).reduce((m, k) => (filled[k] + .5) / CREW[k] < (filled[m] + .5) / CREW[m] - 1e-9 ? k : m, [0, 1, 3, 4].find(k => filled[k] < CREW[k]));
  times[i].push(v); filled[i]++;
 }
 CREW.forEach((n, i) => {
  for (let j = 0; j < n; j++) {
   const seat = i === 2 ? STARTS.filter(s => s < STARTS[j]).length : j;
   people.push({i, j, id: j + 1, land: T.land + T.landFor * (i === 2 ? STARTS[j] / 36.16 : times[i][j]), seed: i * 20 + j + 3, home: crowdSpot(i, seat), pic: EXAMPLES[i][j + 1]});
  }
 });
 const leadLands = i => T.lead + .06 * Math.abs(i - 2) + .015 * i;
 const FIRST = Math.min(...[0, 1, 2, 3, 4].map(leadLands));
 const counted = t => 1 + CREW.reduce((a, _, i) => a + (t >= leadLands(i)), 0) + people.reduce((a, p) => a + (t >= p.land), 0);

 // A dot is an agent. While it works, code is typed inside it.
 function disc(x, y, r, a = 1, work = 0, seed = 0) {
  if (r <= .3 || a <= .003) return;
  c.save(); c.globalAlpha *= a;
  const shade = c.createRadialGradient(x - .35 * r, y - .45 * r, .1 * r, x, y, r * 1.05);
  shade.addColorStop(0, '#86c8f0'); shade.addColorStop(1, '#5eaadb');
  c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fillStyle = shade; c.fill();
  work *= ease(r * canvas.width / W, 8, 13);
  if (work > .01) {
   const base = c.globalAlpha, u = clock * (1.15 + .65 * rnd(seed)) + 40 * rnd(seed + 7), n = Math.floor(u), f = u - n, up = smooth(f / .26);
   c.lineCap = 'round'; c.lineWidth = r * .115;
   for (let k = 0; k < 4; k++) {
    const id = n - k, yy = .33 - .33 * k + .33 * (1 - up), fade = 1 - ease(Math.abs(yy), .38, .64);
    if (fade <= 0) continue;
    const indent = .2 * Math.floor(3 * rnd(id * 7.3 + seed)), word = .16 + .2 * rnd(id * 5.7 + seed * 2.3), rest = .22 + .42 * rnd(id * 3.1 + seed * 1.7);
    const typed = (word + .19 + rest) * (k ? 1 : clamp((f - .2) / .72)), x0 = x - .55 * r + indent * r, end = v => Math.min(x + .6 * r, x0 + v * r), yl = y + yy * r;
    c.strokeStyle = '#06202f';
    if (typed > .02) { c.globalAlpha = base * fade * work * .86; c.beginPath(); c.moveTo(x0, yl); c.lineTo(end(Math.min(typed, word)), yl); c.stroke(); }
    if (typed > word + .2) { c.globalAlpha = base * fade * work * .46; c.beginPath(); c.moveTo(end(word + .19), yl); c.lineTo(end(typed), yl); c.stroke(); }
    if (!k) { c.globalAlpha = base * work * fade; c.fillStyle = '#f2fbff'; const cw = .075 * r, xc = end(typed) + (typed > .02 ? .13 * r : 0); c.fillRect(xc, yl - .15 * r, cw, .3 * r); }
   }
  }
  c.restore();
 }
 const cubic = (p, u) => [0, 1].map(k => { const v = 1 - u; return v * v * v * p[0][k] + 3 * v * v * u * p[1][k] + 3 * v * u * u * p[2][k] + u * u * u * p[3][k]; });
 function curve(p, u, col, lw) {
  c.beginPath(); c.moveTo(...p[0]);
  for (let k = 1; k <= 28; k++) c.lineTo(...cubic(p, u * k / 28));
  c.strokeStyle = col; c.lineWidth = lw; c.stroke();
 }

 // ---------------------------------------------------------------- layout over time
 const stripY = {two: 700, three: 318, get four() { return z(206, 44); }};
 function sceneRect(i, t) {
  const x = cx(i);
  let r = mixR([320 * i, stripY.two, 320, 112], [x - 146, stripY.two, 292, 112], span(t, T.cut));
  r = mixR(r, [x - 146, stripY.three, 292, 68], span(t, T.up));
  r = mixR(r, [x - 146, stripY.four, 292, z(56, 13.6)], span(t, T.grid));
  r = mixR(r, [x - 150, stripY.four, 300, z(530, 122)], ease(t, T.panels[0] + .04 * Math.abs(i - 2), T.panels[1] + .04 * Math.abs(i - 2)));
  if (i === 2) r = mixR(r, [0, 0, W, H], span(t, T.expand));
  return r;
 }
 const rootAt = t => { const u = span(t, T.split), v = span(t, T.up), w = ease(t, T.grid[0], T.grid[0] + .7);
  return [800, mix(mix(mix(505, 330, u), 108, v), -60, w), mix(mix(150, 66, u), 38, v)]; };
 const leadHome = (i, t) => { const v = span(t, T.up); return [cx(i), mix(612, 262, v), mix(66, 38, v)]; };
 const smallR = () => z(13, 3.6), smallP = () => z(35, 9);
 // Compact rows of seven, once the crowd has made room.
 function compact(i, j, y) { const n = CREW[i], row = Math.floor(j / 7), inRow = row ? n - 7 : 7; return [cx(i) + (j % 7 - (inRow - 1) / 2) * smallP(), y + row * smallP()]; }
 const tileBox = j => {
  const w = z(206, 46.5), h = w * .75, pitch = 220, col = j % 7 - 3, row = Math.floor(j / 7);
  return [800 + col * pitch, z(410, 79.5) + h / 2 + row * (h + z(80, 26.6)), w, h];
 };
 // The opening shot: its rocket climbs, so the dots on the rocket climb with it (heights measured on frames 0, 30 and 60).
 const climb = f => .139 - .001883 * f - 7.22e-6 * f * f;
 function pinAt(id, t) {
  const f = clamp((t - T.ride) * RATE / 2.5) * 60, [u, v] = PINS[id], ride = RIDERS[id] || 0, left = 1 - f / 60;
  if (id === 12) return sm ? [.058 * W, .47 * H] : [(u + .025 * left) * W, (v + .09 * left) * H];
  if (id === 13) return [(u - .012 * left) * W, (v + (sm ? .01 : .05) * left) * H];
  return [(u - (ride ? .004 * left : 0)) * W, (v + ride * climb(f)) * H];
 }

 // The last arrival completes the total: one soft ripple runs from the showrunner through everybody.
 const swell = (t, x, y) => { const s = (t - T.land - T.landFor - .1 - Math.hypot(x - 800, y - 108) / 1700) / .5; return s > 0 && s < 1 ? 1 + .075 * Math.sin(Math.PI * s) : 1; };
 // Everybody makes a little room when a newcomer lands.
 function nudge(p, t) {
  let dx = 0, dy = 0;
  if (t < T.land || t > T.land + T.landFor + 1) return [0, 0];
  for (const q of people) if (q.i === p.i && q !== p && q.land < t && q.land > t - .8) {
   const ax = p.home[0] - q.home[0], ay = p.home[1] - q.home[1], d = Math.hypot(ax, ay); if (d > 200) continue;
   const s = t - q.land, k = 9 * Math.exp(-d / 95) * Math.exp(-4 * s) * Math.sin(Math.min(1, s / .55) * Math.PI);
   dx += ax / d * k; dy += ay / d * k;
  }
  return [dx, dy];
 }

 // ---------------------------------------------------------------- picture
 let clock = 0;
 function draw() {
  const t = clock;
  c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  c.globalAlpha = 1; c.fillStyle = BG; c.fillRect(0, 0, W, H);
  const glow = c.createRadialGradient(800, 560, 0, 800, 560, 980);
  glow.addColorStop(0, '#0c1826'); glow.addColorStop(1, '#06080b00'); c.fillStyle = glow; c.fillRect(0, 0, W, H);

  const fold = span(t, T.fold), grid = span(t, T.grid), panels = span(t, T.panels), expand = span(t, T.expand);
  // The opening ends on the quote over the dimmed shot. Start from that picture.
  over(.34 * (1 - ease(t, .5, 1.5)), () => cover(pics.last, [0, 0, W, H]));

  // Five scenes: one strip of film, cut in five.
  const film = span(t, T.film);
  if (film > 0) {
   const order = [0, 1, 3, 4, 2];
   for (const i of order) {
    const r = sceneRect(i, t);
    if (i !== 2 && expand >= 1) continue;
    c.save();
    if (film < 1) { c.beginPath(); c.rect(800 - 800 * film, 0, 1600 * film, H); c.clip(); }
    drawScene(i, r, t, {grid, panels, expand});
    c.restore();
   }
  }

  // Text and the waiting 48 stay readable on the shot.
  over(ease(t, T.expand[0] + .1, T.expand[1]), () => {
   const shade = (y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([p, a]) => g.addColorStop(p, 'rgba(3,8,13,' + a + ')')); c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0); };
   shade(0, 340, [[0, .84], [.5, .6], [1, 0]]); shade(730, H, [[0, 0], [.55, .62], [1, .8]]);
  });

  // Who hands work to whom: showrunner to leads.
  const [rx, ry, rr] = rootAt(t), lines = 1 - ease(t, T.grid[0], T.grid[0] + .5);
  for (let i = 0; i < 5; i++) {
   const [lx, ly] = leadHome(i, t), go = leadLands(i) - .62, u = ease(t, go, leadLands(i));
   if (u > 0) over(lines, () => curve([[rx, ry], [rx, mix(ry, ly, .84)], [lx, mix(ry, ly, .46)], [lx, ly]], u, '#69b6e659', 2.2));
  }

  // 14 of the 62: a bracket from the Liftoff strip to the enlarged builders.
  const tie = ease(t, T.grid[1] - .35, T.grid[1] + .15) * (1 - ease(t, T.panels[0] - .15, T.panels[0] + .15));
  if (tie > 0) over(.9, () => {
   const s = sceneRect(2, t), y0 = s[1] + s[3] + 5, y1 = z(384, 76.6), half = 763 * tie, foot = z(13, 1.6);
   c.strokeStyle = '#8fc6ea'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(800, y0); c.lineTo(800, mix(y0, y1, Math.min(1, tie * 2))); c.stroke();
   c.beginPath(); c.moveTo(800 - half, y1 + foot * tie); c.lineTo(800 - half, y1); c.lineTo(800 + half, y1); c.lineTo(800 + half, y1 + foot * tie); c.stroke();
  });
  drawBuilders(t, {grid, panels, expand});
  drawLeads(t, {grid, panels, expand});

  // The showrunner: the brief folds into it.
  over(1 - grid, () => {
   const beat = 1 + .08 * Math.sin(Math.PI * clamp((t - FIRST + .75) / .45));
   if (fold < 1) {
    const w = mix(1240, 2 * rr, fold), h = mix(250, 2 * rr, fold), y = mix(465, ry, fold);
    box(rx - w / 2, y - h / 2, w, h, mix(12, rr, Math.pow(fold, 1.4)));
    c.save(); over(ease(t, .5, 1.05), () => { c.fillStyle = BLUE; c.fill(); });
    over(ease(t, .1, .45), () => { c.strokeStyle = BLUE; c.lineWidth = 2.5; c.stroke(); });
    c.clip();
    over(1 - ease(t, .62, 1.02), () => {
     c.translate(rx, y); c.scale(w / 1240, mix(1, h / 250, fold));
     const q = zh ? ['“拍下火箭缓缓升空的最初几秒，', '还有塔架摆臂向后收起的瞬间。”'] : ['“the slow first seconds of the rise,', 'the arms of the tower swinging back”'];
     text(q[0], 0, -44, zh ? 62 : 74, {align: 'center', f: 'serif', wt: 445, base: 'middle'});
     text(q[1], 0, 44, zh ? 62 : 74, {align: 'center', f: 'serif', wt: 445, base: 'middle'});
    });
    c.restore();
   } else disc(rx, ry, rr * beat, 1, ease(t, 1.25, 1.6), 1);
  });

  header(t);
  const foot = (a, k) => { if (!sm) over(a, () => text(L(BEATS[k].note), 800, 880, 23, {col: '#90a0ae', align: 'center'})); }; // under the sentence on a phone
  foot(ease(t, 9.0, 9.4) * (1 - ease(t, T.grid[0] - .2, T.grid[0] + .1)), 3);
  foot(ease(t, T.grow[0], T.grow[0] + .4) * (1 - ease(t, T.panels[0] - .3, T.panels[0])), 5);
 }

 function drawScene(i, r, t, {grid, panels, expand}) {
  const still = pics['take' + (i + 1)], [x, y, w, h] = r, u = [.6, .5, .47, .52, .5][i], v = [.45, .3, .47, .45, .3][i];
  const lit = i === 2 ? grid : 0, others = i === 2 ? 0 : grid * (1 - panels);
  c.save(); box(x, y, w, h, 6 * (1 - expand)); c.clip();
  cover(still, r, mix(.5, u, panels), v);
  const rolling = ease(t, T.roll - .35, T.roll + .05);
  if (rolling > 0 && usable(clips[i])) over(rolling, () => cover(clips[i], r, u, .5));
  if (i === 2 && t > T.ride - .4 && usable(clips[5])) over(ease(t, T.ride - .38, T.ride - .04), () => cover(clips[5], r, .5, .5, 1, [0, 0, clips[5].videoWidth / 2, clips[5].videoHeight / 2]));
  // Names stay readable on the picture.
  c.fillStyle = 'rgba(4,9,14,' + mix(mix(.46, i === 2 ? .3 : .66, grid), 0, panels) + ')'; c.fillRect(x, y, w, h);
  over(panels * (1 - expand), () => { const g = c.createLinearGradient(0, y, 0, y + 130); g.addColorStop(0, 'rgba(3,8,13,.82)'); g.addColorStop(1, 'rgba(3,8,13,0)'); c.fillStyle = g; c.fillRect(x, y, w, 130); });
  // The lead cuts the scene into as many parts as it has builders.
  const cuts = ease(t, T.up[1] - .5, T.up[1] - .1) * (1 - ease(t, 8.9, 9.6));
  over(cuts * .8, () => { c.fillStyle = BG; for (let k = 1; k < CREW[i]; k++) c.fillRect(x + w * k / CREW[i] - 1.2, y, 2.4, h); });
  c.restore();
  if (lit * (1 - panels) > 0) over(lit * (1 - panels), () => { box(x, y, w, h, 6); c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke(); });
  if (i === 2) over(ease(t, T.choose, T.choose + .25) * (1 - ease(t, T.expand[1] - .35, T.expand[1])), () => { box(x, y, w, h, 6 * (1 - expand)); c.strokeStyle = LIME; c.lineWidth = 6; c.stroke(); });
  // Name. After the build-up the lead's dot stands in front of it.
  const size = mix(mix(z(42, 12.5), z(33, 11.5), span(t, T.up)), z(30, 11.5), grid), name = L(SCENES[i]);
  const shown = ease(t, T.cut[1] - .15 + .05 * i, T.cut[1] + .3 + .05 * i) * (1 - (i === 2 ? ease(t, T.expand[0], T.expand[0] + .4) : expand));
  const pad = grid * (z(13, 3.7) + z(7, 2));
  const ty = mix(y + h / 2, y + z(36, 11), panels);
  over(shown, () => { c.shadowColor = '#02060ad9'; c.shadowBlur = 10 * canvas.width / W; text(name, x + w / 2 + pad, ty + size * .03, size, {align: 'center', wt: 600, base: 'middle'}); });
  nameAt[i] = [x + w / 2 + pad - widthOf(name, size, 600) / 2, ty];
 }
 const nameAt = [];

 function drawLeads(t, {grid, expand}) {
  for (let i = 0; i < 5; i++) {
   const at = leadLands(i), go = at - .62; if (t < go) continue;
   const [rx, ry] = rootAt(t), [lx, ly, lr] = leadHome(i, t), u = ease(t, go, at);
   let [x, y] = u < 1 ? cubic([[rx, ry], [rx, mix(ry, ly, .84)], [lx, mix(ry, ly, .46)], [lx, ly]], u) : [lx, ly], r = lr * mix(.75, 1, u);
   if (grid > 0 && nameAt[i]) { const n = nameAt[i]; x = mix(x, n[0] - z(13, 3.7) - z(9, 3), grid); y = mix(y, n[1], grid); r = mix(r, smallR(), grid); }
   disc(x, y, r * swell(t, x, y), 1 - (i === 2 ? ease(t, T.expand[0], T.expand[0] + .4) : expand), ease(t, at - .1, at + .3) * (1 - grid), 101 + i);
   ring(x, y, r, (t - at) / .7);
  }
 }
 function ring(x, y, r, u) { if (u > 0 && u < 1) over(.8 * (1 - u), () => { c.beginPath(); c.arc(x, y, r + (5 + r * .16) * smooth(u), 0, 7); c.strokeStyle = BLUE; c.lineWidth = 2.4; c.stroke(); }); }

 function cell(j, k, x, y, w, h) {
  const img = atlas[j] || pics['b' + (j + 1)]; if (!img || !(img.width || img.naturalWidth)) return;
  const fw = 152, fh = 114, n = Math.floor(k), one = m => c.drawImage(img, (m % 12) * fw + 1, Math.floor(m / 12) * fh + 1, fw - 2, fh - 2, x, y, w, h);
  one(n); if (n < 95 && k - n > .02) over(k - n, () => one(n + 1));
 }
 function drawBuilders(t, {grid, panels, expand}) {
  const grow = clamp((t - T.grow[0]) / (T.grow[1] - T.grow[0]));
  const chips = [], tags = [];
  for (const p of [...people.filter(p => p.i !== 2), ...people.filter(p => p.i === 2)]) {
   const {i, j, id, land, seed} = p, star = i === 2, strip = sceneRect(i, t);
   if (t < land - .5) continue;
   const [nx, ny] = nudge(p, t), hx = p.home[0] + nx, hy = p.home[1] + ny;
   if (t < land) { chips.push([p, strip, hx, hy]); continue; }
   const age = t - land, breathe = 1 + .014 * Math.sin(2 * Math.PI * (t * .45 + rnd(seed)));
   let x = hx, y = hy, r = 38 * pop(age / .42) * breathe * swell(t, hx, hy), a = 1;
   const g = ease(t, T.grid[0] + (star ? .02 * j : .008 * j), T.grid[1] - .28 + (star ? .02 * j : .008 * j));
   const side = .04 * Math.abs(i - 2), q = ease(t, T.panels[0] + side, T.panels[1] + side);
   const picture = (star ? 1 : 1 - g) * ease(t, T.pics + .035 * (star ? j : id), T.pics + .45 + .035 * (star ? j : id)) * (star || p.pic ? 1 : 0);
   const low = compact(i, j, mix(z(784, 178), z(845, 190.5), expand));
   if (!star) {
    const near = compact(i, j, z(296, 62.2)); [x, y] = [mix(x, near[0], g), mix(y, near[1], g)]; r = mix(r, smallR(), g);
    [x, y] = [mix(x, low[0], q), mix(y, low[1], q)];
    disc(x, y, r, a * (1 - .3 * expand), (1 - picture) * (1 - g), seed);
    if (picture > 0) { c.save(); c.beginPath(); c.arc(x, y, (r - 3.5) * picture, 0, 7); c.clip(); const [k, u, v, m] = p.pic; cover(pics[k], [x - r, y - r, 2 * r, 2 * r], u, v, m * .8); c.restore(); }
    ring(x, y, r, age / .7); continue;
   }
   // Liftoff: the dot travels to its place and opens there on the part this agent makes. It closes again before it leaves.
   const [tx, ty, tw, th] = tileBox(j), d = .02 * j, shut = ease(t, T.panels[0] + .5 * d, T.panels[0] + .52 + .5 * d);
   const open = ease(t, T.grid[0] + .4 + d, T.grid[1] - .02 + d) * (1 - shut);
   x = mix(mix(x, tx, g), low[0], q); y = mix(mix(y, ty, g), low[1], q); r = mix(mix(r, 38, g), smallR(), q);
   const w = mix(2 * r, tw, open), h = mix(2 * r, th, open), rad = mix(r, 9, open);
   const e = ease(t, T.expand[0] + .04 * j, T.expand[1] + .1 + .04 * j);
   if (e > 0) { over(.8 * ease(e, .1, .4), () => { c.beginPath(); c.arc(low[0], low[1], smallR() - 1, 0, 7); c.strokeStyle = BLUE; c.lineWidth = z(1.8, .6); c.stroke(); }); tags.push([p, e, low]); continue; }
   const wash = ease(shut, .1, .75);
   if (open < .02) disc(x, y, r, 1, (1 - picture) * (1 - q), seed);
   else { box(x - w / 2, y - h / 2, w, h, rad); c.fillStyle = BLUE; c.fill(); }
   if (picture > 0 && wash < 1) {
    const pace = clamp(grow * (1.02 + .2 * rnd(seed + 50))), stageOf = mix(9 + 5 * rnd(seed + 9), 95, .75 * pace + .25 * smooth(pace));
    const edge = mix(3.5, 3, open), iw = (w - 2 * edge) * picture, ih = (h - 2 * edge) * picture;
    c.save(); box(x - iw / 2, y - ih / 2, iw, ih, Math.max(0, rad - edge)); c.clip();
    const ph = Math.max(h, w * .75), pw = ph / .75; cell(j, stageOf, x - pw / 2, y - ph / 2, pw, ph);
    // Work in progress is blue. The part gets its own colours when it is done.
    over(1 - ease(stageOf, 74, 95), () => { c.globalCompositeOperation = 'color'; c.fillStyle = BLUE; c.fillRect(x - w / 2, y - h / 2, w, h); });
    const bars = open * ease(t, T.grow[0], T.grow[0] + .25);
    over(bars, () => {
     const bh = h * .25, g2 = c.createLinearGradient(0, y + h / 2 - bh * 1.5, 0, y + h / 2); g2.addColorStop(0, 'rgba(3,9,15,0)'); g2.addColorStop(.45, 'rgba(3,9,15,.86)'); g2.addColorStop(1, 'rgba(3,9,15,.95)');
     c.fillStyle = g2; c.fillRect(x - w / 2, y + h / 2 - bh * 1.5, w, bh * 1.5);
     const n = sm ? 20 : 40, bw = (w - 16) / n; c.fillStyle = '#a9dcfb';
     for (let k = 0; k < n && k < grow * n; k++) { const v = sm ? (CALLS[j][2 * k] + CALLS[j][2 * k + 1]) / 2 : CALLS[j][k], bar = Math.max(1.5, v / 16 * bh * .86) * clamp(grow * n - k); c.fillRect(x - w / 2 + 8 + k * bw, y + h / 2 - 7 - bar, bw * .68, bar); }
    });
    over(wash, () => { c.fillStyle = BLUE; c.fillRect(x - w / 2, y - h / 2, w, h); });
    c.restore();
   }
   const named = ease(t, T.grid[1] - .3 + .02 * j, T.grid[1] + .1 + .02 * j) * (1 - ease(t, T.panels[0] - .05, T.panels[0] + .25));
   over(named, () => {
    const name = L(PARTS[j]), size = z(29, 11.2), top = y + h / 2 + z(29, 10.6);
    const cutAt = zh ? (name.length > 4 ? (name.includes(' ') ? name.indexOf(' ') : 3) : -1) : name.indexOf(' ');
    if (sm && cutAt > 0) { text(name.slice(0, cutAt).trim(), x, top, size, {align: 'center'}); text(name.slice(cutAt).trim(), x, top + z(30, 11.2), size, {align: 'center'}); }
    else text(name, x, top + z(3, 0), size, {align: 'center', max: 214});
   });
   ring(x, y, r, age / .7);
  }
  for (const g of tags) drawTag(...g, t);
  // A slice of the scene falls to where the next builder starts.
  for (const [p, strip, hx, hy] of chips) {
   const u = clamp((t - p.land + .5) / .5), sx = strip[0] + strip[2] * (p.j + .5) / CREW[p.i], sy = strip[1] + strip[3];
   const x = mix(sx, hx, smooth(u)), y = mix(sy, hy, Math.pow(u, 1.8)), w = mix(strip[2] / CREW[p.i] - 3, 24, ease(u, 0, .5)), h = mix(46, 30, u);
   over(.5 * ease(u, 0, .3), () => { const g = c.createLinearGradient(0, y - 90, 0, y); g.addColorStop(0, '#8fd0f600'); g.addColorStop(1, '#8fd0f6'); c.fillStyle = g; c.fillRect(x - 1.5, Math.max(sy, y - 90), 3, Math.min(90, y - sy)); });
   over(ease(u, 0, .15), () => { box(x - w / 2, y - h / 2, w, h, 4); c.save(); c.clip(); const img = pics['take' + (p.i + 1)], n = CREW[p.i], sw = img.naturalWidth; c.drawImage(img, sw * p.j / n, img.naturalHeight * .28, sw / n, sw / n * 1.5, x - w / 2, y - h / 2, w, h); c.restore(); box(x - w / 2, y - h / 2, w, h, 4); c.strokeStyle = '#d7f0ff'; c.lineWidth = 2; c.stroke(); });
  }
  // How many in each scene. It counts with the dots.
  const count = ease(t, T.land, T.land + .4) * (1 - ease(t, T.grid[0], T.grid[0] + .35)), again = ease(t, T.panels[1] - .2, T.panels[1] + .3) * (1 - ease(t, T.expand[0], T.expand[0] + .4));
  for (let i = 0; i < 5; i++) {
   const n = people.reduce((a, p) => a + (p.i === i && p.land <= t), 0);
   if (n) over(count, () => text(String(n), cx(i), z(836, 192), z(34, 13), {col: BLUE, align: 'center', wt: 600, f: 'mono'}));
   over(again * (sm ? 0 : 1), () => text(String(CREW[i]), cx(i), 872, 27, {col: BLUE, align: 'center', wt: 600, f: 'mono'}));
  }
 }

 // The closing shot: every dot stands beside the part it made, with a line that follows the part.
 function drawTag({id, j, seed}, e, low, t) {
  const [du, dv, side] = DOCKS[id], [px, py] = pinAt(id, t), own = Math.hypot(DOCKS[id][0] - PINS[id][0], DOCKS[id][1] - PINS[id][1]) < .01;
  const tx = own ? px : du * W, ty = own ? py : dv * H, r = mix(smallR(), z(16, 4.7), e);
  const x = mix(low[0], tx, e), y = mix(low[1], ty, e) - 70 * Math.sin(Math.PI * e);
  const at = T.expand[1] + .1 + .04 * j, line = ease(t, at - .15, at + .25), tag = ease(t, at + .05, at + .45);
  if (!own) over(line, () => {
   const ex = mix(x, px, line), ey = mix(y, py, line);
   for (const [col, lw] of [['#04090eb3', z(5, 1.6)], ['#d7efff', z(2, .7)]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); }
   c.beginPath(); c.arc(ex, ey, z(5, 1.5), 0, 7); c.fillStyle = '#d7efff'; c.fill();
  });
  const name = L(PARTS[id - 1]), size = z(25, 11), pad = z(11, 3.4), w = (r + pad * 2.1 + widthOf(name, size, 560)) * tag, h = 2 * r + z(9, 5.4);
  over(ease(e, .5, 1), () => { box(side > 0 ? x - h / 2 : x + h / 2 - w - h / 2, y - h / 2, w + h / 2, h, h / 2); c.fillStyle = 'rgba(5,12,19,.8)'; c.fill(); });
  over(ease(tag, .55, 1), () => text(name, x + side * (r + pad), y + size * .04, size, {align: side > 0 ? 'left' : 'right', wt: 560, base: 'middle'}));
  disc(x, y, r, 1, 0, seed);
 }

 function header(t) {
  const size = z(190, 43), x0 = z(50, 10), base = z(172, 38), wt = 600, gap = z(30, 7), big = z(56, 18.5), unitY = z(84, 38);
  const digits = n => widthOf(String(n), size, wt), out = k => BEATS[k - 1].till || BEATS[k].at, swap = k => ease(t, out(k) - .2, out(k) + .04), enter = k => ease(t, BEATS[k].at + .02, BEATS[k].at + .36);
  const lines = (b, x, a, dy) => {
   if (b.clock) return over(a, () => { const s = Math.round(SHARED * clamp((t - T.grow[0]) / (T.grow[1] - T.grow[0]))), m = Math.floor(s / 60), ss = String(s % 60).padStart(2, '0'); text(zh ? m + ' 分 ' + ss + ' 秒' : m + ' min ' + ss + ' s', x, z(156, 38) + dy, z(58, 17.5), {wt: 560, col: BLUE}); });
   const l = L(b.line), two = l.length > 1;
   if (!sm) over(a, () => l.forEach((s, q) => text(s, x, (two ? 129 : 142) + 42 * q + dy, two ? 35 : 39, {col: '#d5dee7', wt: 460})));
  };
  // First four beats: one running total. It is the number of blue dots on the screen.
  const live = 1 - swap(4);
  over(live, () => {
   const n = counted(t), full = T.land + T.landFor, hit = 1 + .06 * Math.sin(Math.PI * clamp((t - full + .02) / .45));
   const right = x0 + mix(mix(digits(1), digits(6), ease(t, FIRST - .25, FIRST + .05)), digits(68), ease(t, T.land - .45, T.land + .02)), tx = right + gap;
   c.save(); c.translate(right, base); c.scale(hit, hit); text(String(n), 0, 0, size, {col: BLUE, align: 'right', wt}); c.restore();
   const unit = L(BEATS[0].unit); text(unit, tx, unitY, big, {wt});
   if (!zh) over(ease(t, FIRST - .05, FIRST + .2), () => { const at = tx + widthOf('agent', big, wt); text('s', at, unitY, big, {wt}); });
   for (let k = 0; k < 4; k++) { const come = k ? enter(k) : 1, go = k < 3 ? swap(k + 1) : 0; lines(BEATS[k], tx, come * (1 - go), 14 * (1 - come) - 10 * go); }
  });
  for (let k = 4; k < BEATS.length; k++) {
   const b = BEATS[k], come = enter(k), go = BEATS[k + 1] ? swap(k + 1) : 0, a = come * (1 - go); if (a <= 0) continue;
   // 14 stays where it is while its sentence changes.
   const stays = k === 5, leaves = k === 4, na = stays ? (t < b.at ? 0 : 1 - go) : leaves ? (t < BEATS[5].at ? come : 0) : a, dy = 14 * (1 - come) - 10 * go;
   const edge = x0 + digits(b.n);
   over(na, () => text(String(b.n), edge, base + (stays || leaves ? (leaves ? 14 * (1 - come) : -10 * go) : dy), size, {col: BLUE, align: 'right', wt}));
   over(a, () => text(L(b.unit), edge + gap, (b.clock ? z(84, 19) : unitY) + dy, b.clock ? z(56, 17.5) : big, {wt}));
   lines(b, edge + gap, a, dy);
  }
  // The sum: every row arrives with its dots.
  const off = 1 - ease(t, T.grid[0] - .1, T.grid[0] + .3), ls = z(33, 11.5), rows = [[1, ['showrunner', '总导演'], 0], [counted(Math.min(t, 5)) - 1, ['scene leads', '场景导演'], FIRST - .1], [people.reduce((a, p) => a + (p.land <= t), 0), ['builders', '搭建智能体'], people.reduce((a, p) => Math.min(a, p.land), 99) - .1]];
  const lw = Math.max(...rows.map(r => widthOf(L(r[1]), ls, 500))), xr = W - z(52, 9) - lw;
  rows.forEach(([v, name, at], k) => over(off * (k ? ease(t, at, at + .35) : 1), () => { const y = z(72, 15) + k * z(48, 13.2); text(String(v), xr - z(14, 5), y, ls, {col: BLUE, align: 'right', wt: 600, f: 'mono'}); text(L(name), xr, y, ls, {col: '#d5dee7'}); }));
 }

 // ---------------------------------------------------------------- clock
 let playing = false, prior = 0, raf = 0, spoken = -1;
 const frozen = query.has('t');
 function chrome() {
  const f = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  seek.value = clock / END * 100; seek.style.setProperty('--p', clock / END * 100 + '%'); stamp.textContent = f(clock) + ' / ' + f(Math.ceil(END));
  playButton.dataset.on = playing ? 1 : 0;
  let k = 0; BEATS.forEach((b, i) => { if (clock >= b.at) k = i; });
  if (k !== spoken) { spoken = k; say.textContent = L(BEATS[k].say); if (BEATS[k].note) say.append(Object.assign(document.createElement('small'), {textContent: L(BEATS[k].note)})); }
 }
 function syncClips(exact) {
  clips.forEach((v, i) => {
   if (v.readyState < 1) return;
   const on = clipOn(i, clock), want = clipTime(i, clock), roll = playing && on && clipRolls(i, clock);
   if (!on) { if (!v.paused) v.pause(); return; }
   if (roll) { v.playbackRate = RATE; if (v.paused) v.play().catch(() => {}); if (Math.abs(v.currentTime - want) > .16 && !v.seeking) v.currentTime = want; }
   else { if (!v.paused) v.pause(); if (Math.abs(v.currentTime - want) > (exact ? .004 : .03) && !v.seeking) v.currentTime = want; }
  });
 }
 function size() {
  const r = stage.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); sm = r.width < 620; document.body.classList.toggle('sm', sm);
 }
 function show() { syncClips(!playing); draw(); chrome(); }
 function tick(now) {
  if (!playing) return;
  const dt = Math.min(.1, (now - prior) / 1000); prior = now;
  const waiting = clock > T.roll - .1 && clock < T.roll + .1 && clips.slice(0, 5).some(v => v.readyState < 2) && now - tick.held < 4000;
  if (!waiting) { clock += dt; tick.held = now; }
  if (clock >= END) { clock = END; playing = false; }
  show(); if (playing) raf = requestAnimationFrame(tick);
 }
 tick.held = 0;
 function play(on) { if (on && clock >= END - .01) clock = 0; playing = on; cancelAnimationFrame(raf); if (on) { prior = performance.now(); raf = requestAnimationFrame(tick); } show(); }
 playButton.onclick = () => play(!playing); stage.onclick = () => play(!playing);
 seek.oninput = () => { const was = playing; playing = false; clock = seek.value / 100 * END; show(); if (was) play(true); };
 addEventListener('keydown', e => { if (e.target === seek || e.target === playButton) return; if (e.key === ' ') { e.preventDefault(); play(!playing); } if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { clock = Math.max(0, Math.min(END, clock + (e.key === 'ArrowRight' ? 1 : -1))); show(); } });
 new ResizeObserver(() => { size(); draw(); }).observe(stage);
 for (const v of clips) for (const n of ['seeked', 'loadeddata']) v.addEventListener(n, () => { if (!playing) draw(); });
 window.__clock = () => clock;

 const settled = v => new Promise(done => {
  const end = performance.now() + 5000;
  (function look() { if ((usable(v) && Math.abs(v.currentTime - v._want) < .03) || performance.now() > end) return setTimeout(done, 60); setTimeout(look, 25); })();
 });
 (async () => {
  document.documentElement.lang = zh ? 'zh-CN' : 'en';
  size();
  const files = [load('last', LIFT + 'revised61.webp')];
  for (let i = 1; i <= 5; i++) files.push(load('take' + i, LIFT + 'take' + i + '.webp'));
  for (const s of EXAMPLES) for (const k in s) files.push(load(s[k][0], LIFT + s[k][0] + '.webp'));
  const strips = PARTS.map((_, j) => load('b' + (j + 1), LIFT + 'builders/' + String(j + 1).padStart(2, '0') + '.webp').then(async img => { try { atlas[j] = await createImageBitmap(img); } catch { /* the image itself is drawn */ } }));
  const fonts = ['600 40px "DM Sans"', '460 40px "DM Sans"', '500 40px "DM Sans"', '600 40px "Geist Mono"', 'italic 445 40px "Source Serif"', '445 40px "Source Serif"'].map(f => document.fonts.load(f).catch(() => {}));
  await Promise.all([...files, ...strips, ...fonts]);
  if (!frozen) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) { clock = 10; show(); } else play(true); window.__ready = true; return; }
  clock = Math.max(0, Math.min(END, +query.get('t') || 0));
  const need = clips.filter((_, i) => clipOn(i, clock));
  await Promise.all(need.map(v => new Promise(r => v.readyState >= 1 ? r() : v.addEventListener('loadedmetadata', r, {once: true}))));
  clips.forEach((v, i) => { if (clipOn(i, clock)) { v._want = clipTime(i, clock); v.currentTime = v._want; } });
  await Promise.all(need.map(settled));
  show(); requestAnimationFrame(() => { draw(); requestAnimationFrame(() => { window.__ready = true; }); });
 })();
})();
