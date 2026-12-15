(function () {
'use strict';
const Q = new URLSearchParams(location.search);
if (Q.get('qa')) {
  window.__err = []; window.addEventListener('error', e => window.__err.push(e.message + '@' + e.lineno));
  window.addEventListener('load', () => setTimeout(() => {
    const d = document.documentElement, w = d.clientWidth, bad = [];
    document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.right > w + 1 && r.width > 0 && !e.closest('svg')) bad.push(e.tagName + '.' + e.className + ':' + Math.round(r.right)); });
    const top = id => Math.round(document.getElementById(id).getBoundingClientRect().top + window.scrollY);
    document.title = 'SIZE ' + d.scrollHeight + ' ' + d.scrollWidth + ' ' + w + ' tops=' + ['shot', 'flow', 'topics', 'assets'].map(top).join(',') + ' err=' + window.__err.join('|') + ' wide=' + bad.slice(0, 6).join('|');
  }, 2500));
}
const T = window.TIDE, P = window.TIDE_PLAN, M = window.TIDE_MOTION;
const $ = s => document.querySelector(s);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const pad = (n, w = 2) => String(n).padStart(w, '0');
const num = n => Number(n).toLocaleString('en-US');
const TOTAL = 9000;
const clockOf = f => { const s = (f - 1) / 60; return Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0'); };
const shotOf = f => T.shots.find(s => f >= s.first && f <= s.last) || T.shots[10];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tris = t => t >= 1e8 ? ['' + (t / 1e8).toFixed(1), '亿'] : [num(Math.round(t / 1e4)), '万'];
const cur = { f: 1, shot: 0, sel: 0, layer: 'clay', hi: null };

/* ---------- assets ---------- */
const KIND = { orig: ['原创模型', 'var(--k-orig)'], base: ['公开基础网格', 'var(--k-base)'], mocap: ['动捕', 'var(--k-mocap)'], tex: ['外部材质', 'var(--k-tex)'], model: ['外部模型', 'var(--k-model)'] };
const astra = d => 'GPT‑6.3 Astra 用 Python 生成，<code>' + d + '</code>';
const PH = 'https://polyhaven.com/a/';
const A = [
  { id: 'isle', k: 'orig', name: '海岛', img: 'design-island', d: '东西约 8 公里的破火山口岛，梯田沿坡弯折，白墙红瓦的村落聚在港湾旁。地形、海床和流域图全由程序算出。', src: astra('departments/island') },
  { id: 'town', k: 'orig', name: '街区', img: 'map03', d: '港湾旁的小镇：屋顶、旧墙、门窗、木箱和爬藤。第 3 镜的四次拾取都发生在这里。', src: astra('departments/town') },
  { id: 'cabin', k: 'orig', name: '货舱', img: 'design-cabin', d: '旧运输机的货舱，红色织网座椅，白色指示灯，尾门可以打开。', src: astra('departments/cabin') },
  { id: 'wing', k: 'orig', name: '翼伞和补给伞', img: 'f006240', d: '带伞绳和气室的翼伞；第 8 镜换成补给伞和可以开盖的箱子。', src: astra('departments/flight') + '、<code>supply</code>' },
  { id: 'car', k: 'orig', name: '短轴车', img: 'car-x0', fit: 1, d: '沙白色短轴车，90 个部件，门、车轮、方向盘都能动。', src: astra('departments/car') },
  { id: 'kit', k: 'orig', name: '小队服装和装备', img: 'design-team', d: '防风短衣、面罩、半盔、背心、背包和编织带。主角铜橙臂带，同伴水绿，对方赭红。', src: astra('departments/kit') },
  { id: 'relic', k: 'orig', name: '光器和能量片', img: 'design-relic', d: '月牙形的发光装置、能量片、烟标和光球，都是虚构的造型，代替现实里的武器。', src: astra('departments/relic') },
  { id: 'yard', k: 'orig', name: '货场', img: 'map07', d: '集装箱、龙门架和防撞墩围出来的近距离场地。', src: astra('departments/yard') },
  { id: 'road', k: 'orig', name: '海岸公路', img: 'map05', d: '沿海的弯道、护栏、标线和路边的岩石。', src: astra('departments/road') },
  { id: 'wild', k: 'orig', name: '野外地表', img: 's10-final', d: '草坡、岩石和林地的地面。上面的树是外部模型，位置和大小由程序撒布。', src: astra('departments/wild') },
  { id: 'veil', k: 'orig', name: '边界光幕', img: 'f004330', d: '向内收拢的琥珀色光膜和雨丝，半透明发光，天色越暗越明显。', src: astra('departments/veil') },
  { id: 'air', k: 'orig', name: '太阳、大气和云', img: 's11-final', d: '全片统一的太阳和天空，约 60 团体积云。', src: astra('departments/air') },
  { id: 'body', k: 'base', name: 'MakeHuman hm08 基础人体', img: 'kit-base-clay', fit: 1, d: '13,380 个顶点，1.78 米。去掉辅助几何后裁出服装、重新蒙皮，成片里看不到皮肤。', src: '<a href="https://github.com/makehumancommunity/makehuman">MakeHuman Community</a>（Data Collection AB、Joel Palmius、Jonas Hauquier），CC0 1.0' },
  { id: 'mocap', k: 'mocap', name: 'The 100STYLE Dataset', canvas: 1, d: '同一名演员的 60 Hz 实录。切出 13 段循环和 3 段单次动作，换轴、镜像、锁脚后重定向到角色。', src: '<a href="https://www.ianxmason.com/100style/">Ian Mason</a>，CC BY 4.0' },
];
const TEX = [
  ['steel', 'Blue Metal Plate', 'blue_metal_plate', 'Rob Tuytel', '面板和旧钢构'],
  ['rust', 'Rusty Painted Metal', 'rusty_painted_metal', 'Amal Kumar', '锈漆'],
  ['cloth', 'Rough Linen', 'rough_linen', 'colormass、Rico Cilliers', '织物'],
  ['asphalt', 'Asphalt 02', 'asphalt_02', 'Rob Tuytel', '地面和公路'],
  ['plaster', 'Rough Plaster Broken', 'rough_plaster_broken', 'Rob Tuytel', '旧墙'],
  ['concrete', 'Cracked Concrete 02', 'cracked_concrete_02', 'Charlotte Baglioni', '楼面、码头、护栏'],
  ['grass', 'Withered Grass', 'withered_grass', 'Charlotte Baglioni', '枯草底层'],
  ['soil', 'Forest Ground 06', 'forest_ground_06', 'Charlotte Baglioni', '泥土底层'],
  ['rock', 'Dark Rock 02', 'dark_rock_02', 'Amal Kumar', '岩石'],
  ['wood', 'Weathered Planks', 'weathered_planks', 'Dario Barresi、Dimitrios Savva', '木料'],
  ['aerial', 'Rocky Terrain 02', 'rocky_terrain_02', 'Amal Kumar', '全岛地表和海岬'],
];
const TEXNAME = {}; TEX.forEach(t => TEXNAME[t[0]] = t[1]);
TEX.forEach(t => A.push({ id: 'tex-' + t[0], k: 'tex', name: t[1], img: 'tex/' + t[0], ball: 'PH.' + t[0], d: '用在' + t[4] + '。调整了颜色、比例和映射后混进原创材质。', src: '<a href="' + PH + t[2] + '">Poly Haven</a>，' + t[3] + '，CC0', shots: T.tex[t[0]] || [] }));
A.push({ id: 'tree-a', k: 'model', name: 'Island Tree 02', img: 'tree-island_tree_02', fit: 1, d: '链接进场景的树木网格，改变大小后成片撒布。', src: '<a href="' + PH + 'island_tree_02">Poly Haven</a>，Rob Tuytel、Rico Cilliers，CC0', shots: T.tree.island_tree_02 });
A.push({ id: 'tree-b', k: 'model', name: 'Pine Tree 01', img: 'tree-pine_tree_01', fit: 1, d: '松林和山坡上的松树，同样是链接网格加程序撒布。', src: '<a href="' + PH + 'pine_tree_01">Poly Haven</a>，Rob Tuytel、Rico Cilliers，CC0', shots: T.tree.pine_tree_01 });
A.forEach(a => { if (!a.shots) a.shots = T.present[a.id] || []; });
const AN = {}; A.forEach(a => AN[a.id] = a);

/* ---------- timeline ---------- */
const film = $('#film'), rail = $('#rail'), strip = $('#strip'), head = $('#head'), headTag = $('#headTag'), peek = $('#peek');
T.shots.forEach(s => {
  const b = el('button', 'seg', '<span class="thumbs"></span><span class="lab"><b>' + pad(s.n) + '</b><span>' + s.name + '</span></span>');
  b.style.flexGrow = s.last - s.first + 1; b.dataset.n = s.n;
  b.setAttribute('aria-label', '第 ' + s.n + ' 镜 ' + s.name);
  b.addEventListener('click', e => { if (e.detail === 0) goShot(s.n); });
  strip.append(b);
});
function fillThumbs() {
  strip.querySelectorAll('.seg').forEach(b => {
    const s = T.shots[b.dataset.n - 1], w = b.clientWidth, k = Math.max(1, Math.ceil(w / (62 * 16 / 9)));
    const t = b.firstChild; t.innerHTML = '';
    const d = (s.last - s.first + 1) / 60, t0 = (s.first - 1) / 60;
    for (let i = 0; i < k; i++) {
      const sec = Math.min(149, Math.floor(t0 + (i + .5) * d / k));
      const sp = el('span'), im = el('i');
      im.style.backgroundPosition = (sec % 15) / 14 * 100 + '% ' + Math.floor(sec / 15) / 9 * 100 + '%';
      sp.append(im); t.append(sp);
    }
  });
}
(function cost() {
  const mx = Math.max.apply(null, T.bins); $('#maxS').textContent = Math.round(Math.max.apply(null, T.shots.map(s => s.max)));
  let d = 'M0 100';
  T.bins.forEach((v, i) => { const y = 100 - v / mx * 96; d += 'L' + i + ' ' + y.toFixed(1) + 'L' + (i + 1) + ' ' + y.toFixed(1); });
  $('#cost').innerHTML = '<path d="' + d + 'L300 100Z" fill="#2F6F78" opacity=".75"/>';
  $('#meanS').textContent = Math.round(T.meanS);
})();
const frameAt = x => { const r = strip.getBoundingClientRect(); return clamp(Math.round(1 + (x - r.left) / r.width * (TOTAL - 1)), 1, TOTAL); };
function setFrame(f, fromVideo) {
  f = clamp(Math.round(f), 1, TOTAL); cur.f = f;
  head.style.left = (f - 1) / (TOTAL - 1) * 100 + '%';
  headTag.textContent = '帧 ' + f + '　' + clockOf(f);
  headTag.style.transform = 'translateX(' + (-(f - 1) / (TOTAL - 1) * 100).toFixed(1) + '%)';
  const s = shotOf(f);
  if (s.n !== cur.shot) { cur.shot = s.n; setPlan(s.n); }
  drawPlan(f);
  if (!fromVideo) { try { film.currentTime = (f - 1) / 60 + 0.001; } catch (e) {} }
}
let dragging = false;
rail.addEventListener('pointerdown', e => { dragging = true; rail.setPointerCapture(e.pointerId); const f = frameAt(e.clientX); setFrame(f); selectShot(shotOf(f).n); peek.hidden = true; });
rail.addEventListener('pointermove', e => {
  const f = frameAt(e.clientX);
  if (dragging) { setFrame(f); if (shotOf(f).n !== cur.sel) selectShot(shotOf(f).n); return; }
  if (e.pointerType !== 'mouse') return;
  const r = rail.getBoundingClientRect(), sec = Math.min(149, Math.floor((f - 1) / 60));
  peek.hidden = false; peek.style.left = clamp(e.clientX - r.left, 80, r.width - 80) + 'px';
  peek.firstChild.style.backgroundPosition = (sec % 15) / 14 * 100 + '% ' + Math.floor(sec / 15) / 9 * 100 + '%';
});
rail.addEventListener('pointerup', () => { dragging = false; });
rail.addEventListener('pointercancel', () => { dragging = false; });
rail.addEventListener('pointerleave', () => { peek.hidden = true; });
function tick() { if (!film.paused && !film.seeking && !dragging) setFrame(film.currentTime * 60 + 1, true); requestAnimationFrame(tick); }
film.addEventListener('seeked', () => { if (!dragging) setFrame(film.currentTime * 60 + 1, true); });
requestAnimationFrame(tick);
function goShot(n, scroll) { selectShot(n); setFrame(T.shots[n - 1].snap); if (scroll) $('#shot').scrollIntoView({ block: 'start' }); }

/* ---------- camera plan ---------- */
const planSvg = $('#planSvg'), planImg = $('#planImg'), planZ = $('#planZ');
let PL = null;
const NS = 'http://www.w3.org/2000/svg';
const sv = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
function setPlan(n) {
  const p = P[n - 1], m = p.map, s = T.shots[n - 1];
  const X = x => ((x - m.cx) / m.size + .5) * 1000, Y = y => (.5 - (y - m.cy) / m.size) * 1000;
  planImg.src = 'img/map' + pad(n) + '.webp';
  planSvg.innerHTML = '';
  const line = (pts, st) => planSvg.append(sv('polyline', Object.assign({ points: pts.map(q => X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1)).join(' '), fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, st)));
  const names = Object.keys(p.actors);
  names.forEach(k => line(p.actors[k].filter(q => q[3]), { stroke: '#7FE0E8', 'stroke-width': 3.5, opacity: .75 }));
  if (p.car.length) line(p.car, { stroke: '#fff', 'stroke-width': 4, 'stroke-dasharray': '10 8', opacity: .9 });
  line(p.cam, { stroke: '#0D1B21', 'stroke-width': 9, opacity: .5 });
  line(p.cam, { stroke: '#F0A02B', 'stroke-width': 5 });
  const wedge = sv('path', { fill: 'rgba(240,160,43,.3)', stroke: '#F0A02B', 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
  planSvg.append(wedge);
  const dots = names.map(k => {
    const g = sv('g', {}); g.append(sv('circle', { r: 9, fill: '#7FE0E8', stroke: '#0D1B21', 'stroke-width': 3 }));
    const t = sv('text', { x: 15, y: 9, 'font-size': 25, fill: '#fff', stroke: '#0D1B21', 'stroke-width': 5, 'paint-order': 'stroke', 'font-family': 'Barlow Condensed, sans-serif', 'font-weight': 600 }); t.textContent = k; g.append(t);
    planSvg.append(g); return g;
  });
  let car = null;
  if (p.car.length) { car = sv('rect', { x: -11, y: -11, width: 22, height: 22, rx: 4, fill: '#fff', stroke: '#0D1B21', 'stroke-width': 3 }); planSvg.append(car); }
  const eye = sv('circle', { r: 11, fill: '#F0A02B', stroke: '#0D1B21', 'stroke-width': 3 }); planSvg.append(eye);
  // scale bar
  const want = m.size * .22, pw = Math.pow(10, Math.floor(Math.log10(want))), nice = [1, 2, 5, 10].map(v => v * pw).filter(v => v <= want).pop();
  const bw = nice / m.size * 1000;
  planSvg.append(sv('path', { d: 'M40 962v-12M40 956h' + bw.toFixed(1) + 'M' + (40 + bw).toFixed(1) + ' 962v-12', stroke: '#fff', 'stroke-width': 4, fill: 'none' }));
  const st = sv('text', { x: 40, y: 936, 'font-size': 27, fill: '#fff', stroke: '#0D1B21', 'stroke-width': 5, 'paint-order': 'stroke', 'font-family': 'Barlow Condensed, sans-serif', 'font-weight': 600 });
  st.textContent = nice >= 1000 ? nice / 1000 + ' km' : nice + ' m'; planSvg.append(st);
  // height curve
  const zs = p.cam.map(c => c[2]); let z0 = Math.min.apply(null, zs), z1 = Math.max.apply(null, zs); if (z1 - z0 < .6) { z1 = z0 + .6; }
  const zx = f => (f - s.first) / (s.last - s.first) * 400, zy = z => 35 - (z - z0) / (z1 - z0) * 31;
  planZ.innerHTML = '<path d="M' + p.f.map((f, i) => zx(f).toFixed(1) + ' ' + zy(zs[i]).toFixed(1)).join('L') + '" fill="none" stroke="#F0A02B" stroke-width="1.6" vector-effect="non-scaling-stroke"/><line id="zNow" y1="0" y2="38" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke"/>';
  $('#planTitle').textContent = '机位图　' + pad(n) + ' ' + s.name;
  $('#legCar').hidden = !p.car.length;
  PL = { p, X, Y, wedge, dots, names, car, eye, zx, zNow: planZ.querySelector('#zNow') };
}
function drawPlan(f) {
  if (!PL) return; const p = PL.p, fr = p.f;
  let i = 0; while (i < fr.length - 2 && fr[i + 1] <= f) i++;
  const t = clamp((f - fr[i]) / (fr[i + 1] - fr[i] || 1), 0, 1), L = (a, b) => a + (b - a) * t;
  const a = p.cam[i], b = p.cam[i + 1], c = a.map((v, k) => L(v, b[k]));
  const ex = PL.X(c[0]), ey = PL.Y(c[1]);
  PL.eye.setAttribute('cx', ex); PL.eye.setAttribute('cy', ey);
  const h = Math.hypot(c[3], c[4]);
  if (h < .08) PL.wedge.setAttribute('d', 'M' + (ex - 46) + ' ' + ey + 'a46 46 0 1 0 92 0a46 46 0 1 0 -92 0');
  else {
    const ang = Math.atan2(-c[4], c[3]), half = Math.atan(18 / c[6]), len = Math.min(520, 150 * Math.max(1, c[6] / 30)) * Math.max(h, .3);
    const q = s => (ex + Math.cos(ang + s * half) * len).toFixed(1) + ' ' + (ey + Math.sin(ang + s * half) * len).toFixed(1);
    PL.wedge.setAttribute('d', 'M' + ex.toFixed(1) + ' ' + ey.toFixed(1) + 'L' + q(-1) + 'L' + q(1) + 'Z');
  }
  PL.names.forEach((k, j) => {
    const u = p.actors[k][i], v = p.actors[k][i + 1], on = (t < .5 ? u : v)[3];
    PL.dots[j].setAttribute('transform', 'translate(' + PL.X(L(u[0], v[0])).toFixed(1) + ',' + PL.Y(L(u[1], v[1])).toFixed(1) + ')');
    PL.dots[j].style.display = on ? '' : 'none';
  });
  if (PL.car) { const u = p.car[i], v = p.car[i + 1]; PL.car.setAttribute('transform', 'translate(' + PL.X(L(u[0], v[0])).toFixed(1) + ',' + PL.Y(L(u[1], v[1])).toFixed(1) + ')'); }
  PL.zNow.setAttribute('x1', PL.zx(f)); PL.zNow.setAttribute('x2', PL.zx(f));
  const z = c[2];
  $('#planMeta').textContent = '相机高 ' + (z >= 100 ? num(Math.round(z)) : z.toFixed(1)) + ' m　焦距 ' + Math.round(c[6]) + ' mm';
}

/* ---------- id masks ---------- */
const idsCache = {};
function loadIds(n) {
  return idsCache[n] || (idsCache[n] = new Promise(res => {
    const im = new Image();
    im.onload = () => { const c = document.createElement('canvas'); c.width = 800; c.height = 450; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); res(x.getImageData(0, 0, 800, 450).data); };
    im.src = 'img/s' + pad(n) + '-ids.png';
  }));
}
async function paintMask(cv, n, ch, match, edge) {
  const ctx = cv.getContext('2d'); const tok = cv._tok = (cv._tok || 0) + 1;
  if (!match) { ctx.clearRect(0, 0, 800, 450); return; }
  const d = await loadIds(n); if (cv._tok !== tok) return;
  const W = 800, H = 450, m = new Uint8Array(W * H), out = ctx.createImageData(W, H), o = out.data;
  for (let i = 0; i < W * H; i++) m[i] = match(d[i * 4 + ch]) ? 1 : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, k = i * 4;
    if (m[i]) { if (edge && ((x > 0 && !m[i - 1]) || (x < W - 1 && !m[i + 1]) || (y > 0 && !m[i - W]) || (y < H - 1 && !m[i + W]))) { o[k] = 240; o[k + 1] = 160; o[k + 2] = 43; o[k + 3] = 255; } }
    else { o[k] = 13; o[k + 1] = 27; o[k + 2] = 33; o[k + 3] = 196; }
  }
  ctx.putImageData(out, 0, 0);
}

/* ---------- shot sheet ---------- */
const viewer = $('#viewer'), LAYER = { board: '阶段一 分镜，960×540，3 采样', prev: '阶段二 预览，960×540', clay: '线框灰模', flat: '均匀光下的材质' };
const CLIPS = [['idle', '站立', 'Neutral_ID'], ['walk', '行走', 'Neutral_FW'], ['run', '跑', 'Neutral_FR'], ['stride', '常速跑', 'Rushed_FR'], ['sprint', '冲刺', 'Rushed_FR'], ['low', '蹲停', 'Crouched_ID'], ['crouch', '蹲走', 'Crouched_FW'], ['left', '左移', 'Neutral_SR'], ['right', '右移', 'Neutral_SR'], ['jump', '小跳', 'TwoFootJump_FW'], ['lunge', '弓步', 'Lunge_FW']];
const CN = {}; CLIPS.forEach(c => CN[c[0]] = c);
function setLayer(l) {
  cur.layer = l; const n = cur.sel, s = T.shots[n - 1];
  $('#layerPick').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l));
  $('#vUnder').src = 'img/s' + pad(n) + '-' + l + '.webp';
  $('#vTagL').textContent = LAYER[l];
  $('#vTagR').textContent = '成片，帧 ' + s.snap;
}
function setHi(id) {
  cur.hi = id; const s = T.shots[cur.sel - 1];
  $('#visChips').querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === id));
  paintMask($('#vMask'), cur.sel, 0, id ? v => s.gid[v] === id : null, true);
}
function selectShot(n) {
  if (n === cur.sel) return; cur.sel = n; const s = T.shots[n - 1];
  strip.querySelectorAll('.seg').forEach(b => b.classList.toggle('on', +b.dataset.n === n));
  $('#shotNum').textContent = pad(n); $('#shotName').textContent = s.name;
  $('#shotWhen').innerHTML = '第 ' + Math.round((s.first - 1) / 60) + '–' + Math.round(s.last / 60) + ' 秒，帧 ' + s.first + '–' + s.last + '。下图取自帧 ' + s.snap + '「' + s.snapName + '」，Astra 为这一刻另存了一份可以直接打开的 Blender 场景。';
  $('#vFinal').src = 'img/s' + pad(n) + '-final.webp';
  setLayer(cur.layer);
  const ch = $('#visChips'); ch.innerHTML = '<span>画面里有</span>';
  s.vis.filter(v => v[1] >= .1).forEach(v => {
    const a = AN[v[0]]; const b = el('button', 'chip', '<i style="background:' + KIND[a.k][1] + '"></i>' + a.name + '<em>' + v[1] + '%</em>');
    b.dataset.a = v[0]; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => setHi(cur.hi === v[0] ? null : v[0])); ch.append(b);
  });
  setHi(null);
  const clips = s.clips.filter(c => CN[c]).map(c => '<button class="chip" data-clip="' + c + '">' + CN[c][1] + '</button>').join(' ');
  $('#facts').innerHTML = '<dl class="spec">' +
    '<div><dt>视角</dt><dd>' + s.view + '；这一帧焦距 ' + s.lens + ' mm</dd></div>' +
    '<div><dt>场景</dt><dd><span class="big">' + num(s.objects) + '</span> 个物体，<span class="big">' + s.materials + '</span> 个材质，约 <span class="big">' + tris(s.tris)[0] + '</span> ' + tris(s.tris)[1] + '个三角面（含重复摆放的树和草）</dd></div>' +
    '<div><dt>渲染</dt><dd>平均每帧 <span class="big">' + Math.round(s.mean) + '</span> 秒，最快 ' + Math.round(s.min) + '、最慢 ' + Math.round(s.max) + ' 秒；这一镜合计 <span class="big">' + s.gpuH.toFixed(1) + '</span> GPU 小时</dd></div>' +
    '<div><dt>代码</dt><dd><code>departments/' + s.dept + '</code>，' + num(s.lines) + ' 行</dd></div>' +
    '<div><dt>动捕片段</dt><dd class="chips" style="margin:0">' + clips + '</dd></div></dl>' +
    '<h3>这一镜要演清楚的操作</h3><ul class="ops">' +
    s.ops.map(o => '<li><b>' + o[0] + '</b><button class="jump" data-f="' + parseInt(o[1], 10) + '" aria-label="从这里播放">帧 ' + o[1] + '</button><p>' + o[2] + '</p></li>').join('') + '</ul>';
  setEvo();
}
$('#facts').addEventListener('click', e => {
  const j = e.target.closest('.jump'), c = e.target.closest('[data-clip]');
  if (j) { setFrame(+j.dataset.f); $('#desk').scrollIntoView({ block: 'start' }); film.play().catch(() => {}); }
  if (c) { openTab('topicTabs', 'tMove'); setClip(c.dataset.clip); $('#topics').scrollIntoView({ block: 'start' }); }
});
$('#layerPick').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setLayer(b.dataset.l); });
$('#prevShot').addEventListener('click', () => goShot((cur.sel + 9) % 11 + 1));
$('#nextShot').addEventListener('click', () => goShot(cur.sel % 11 + 1));
function setX(v) { v = clamp(v, 0, 100); viewer.style.setProperty('--x', v + '%'); viewer.setAttribute('aria-valuenow', Math.round(v)); }
let vdrag = false;
const vx = e => { const r = viewer.getBoundingClientRect(); setX((e.clientX - r.left) / r.width * 100); };
viewer.addEventListener('pointerdown', e => { vdrag = true; viewer.setPointerCapture(e.pointerId); vx(e); });
viewer.addEventListener('pointermove', e => { if (vdrag) vx(e); });
viewer.addEventListener('pointerup', () => { vdrag = false; });
viewer.addEventListener('pointercancel', () => { vdrag = false; });
viewer.addEventListener('keydown', e => { const v = +viewer.getAttribute('aria-valuenow'); if (e.key === 'ArrowLeft') { setX(v - 4); e.preventDefault(); } if (e.key === 'ArrowRight') { setX(v + 4); e.preventDefault(); } });

/* ---------- tabs ---------- */
function openTab(barId, id) {
  const bar = document.getElementById(barId);
  bar.querySelectorAll('button').forEach(b => { const on = b.dataset.t === id; b.setAttribute('aria-selected', on); document.getElementById(b.dataset.t).hidden = !on; });
  if (id === 'tMove') skelResize();
}
['flowTabs', 'topicTabs'].forEach(id => document.getElementById(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) openTab(id, b.dataset.t); }));
function stepper(stack, steps, items) {
  stack.innerHTML = ''; steps.innerHTML = '';
  const set = k => { stack.querySelectorAll('img').forEach((im, i) => im.classList.toggle('on', i <= k)); steps.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === k)); };
  items.forEach((it, i) => {
    const im = el('img'); im.src = 'img/' + it[0] + '.webp'; im.alt = it[1]; im.loading = 'lazy'; stack.append(im);
    const li = el('li'), b = el('button', '', it[1]); b.addEventListener('click', () => set(i)); li.append(b); steps.append(li);
  });
  set(items.length - 1); return set;
}

/* ---------- flow ---------- */
const STAGES = [
  ['阶段零', '环境和动作验证', '17:38–17:45', 7, '#6C7F86', 'ev-bench', '从空场景渲三个测试球，确认 GPU 渲染、降噪和合成都真的生效。再用一段实录跑步做角色动作测试，对着真人侧跑的样子改了两轮。'],
  ['阶段一', '调研、设计、分镜片', '17:45–18:19', 34, '#2F6F78', 's03-board', '分成 15 路并行。看了 19 支公开预告，只学剪辑结构，定下 11 镜和全部原创造型。每镜出首中尾静帧，然后把 9,000 帧全部用 3 采样渲成一部分镜片。'],
  ['阶段二', '定妆和全片预览', '18:19–19:53', 94, '#4E8F6B', 'ev-beauty', '四轮定妆和局部返修，出 8 张 4K 定妆图。全片换精模再渲一遍预览，另外渲四段两秒的 4K 样片，量出每帧要 23 到 77 秒。'],
  ['阶段三', '渲染计划和基准', '19:53–20:07', 14, '#B3862B', 'ev-bench3', '在 11 个镜头里渲 64 张成片规格的基准帧，估出全片约 133 GPU 小时。渲染任务切成很多份，任何一张显卡都能领，中断了能接着跑。'],
  ['阶段四', '正式渲染和交付', '20:07–1:39', 331, '#D9831C', 's11-final', '9,000 帧按 4K、128 采样逐帧渲染。途中发现黑片和长焦遮挡，只重算受影响的帧。逐帧校验后编码，交付成片和 11 份场景文件。'],
];
(function flow() {
  const clock = $('#clock'), st = $('#stages');
  STAGES.forEach(s => {
    const b = el('span', '', s[3] > 60 ? s[0] + '　' + s[3] + ' 分钟' : s[3] > 20 ? s[0] : ''); b.style.flex = s[3] + ' 0 0'; b.style.background = s[4]; b.title = s[0] + ' ' + s[3] + ' 分钟'; clock.append(b);
    const c = el('div', 'stage', '<h3>' + s[0] + '　' + s[1] + '</h3><div class="when">' + s[2] + ' UTC，' + s[3] + ' 分钟</div><img src="img/' + s[5] + '.webp" alt="" loading="lazy"><p>' + s[6] + '</p>');
    c.style.setProperty('--c', s[4]); st.append(c);
  });
  const ax = document.querySelector('.clock-ax'); ax.innerHTML = ''; ax.style.cssText = 'position:relative;height:16px;display:block';
  [['17:38', 0], ['19:00', 82], ['20:00', 142], ['21:00', 202], ['22:00', 262], ['23:00', 322], ['0:00', 382], ['1:39', 481]].forEach((t, i, a) => {
    const sp = el('span', '', t[0]); sp.style.cssText = 'position:absolute;left:' + t[1] / 481 * 100 + '%;transform:translateX(' + (i === 0 ? '0' : i === a.length - 1 ? '-100%' : '-50%') + ')'; ax.append(sp);
  });
  const modes = [['board', 960, 3, '粗模', '阶段一的分镜片，9,000 帧'], ['still', 1280, 16, '粗模', '各镜首中尾静帧'], ['preview', 960, 6, '精模', '阶段二的全片预览，9,000 帧'], ['look', 1280, 40, '精模', '定妆和局部复核'], ['final', 3840, 128, '精模', '成片，9,000 帧']];
  $('#modeRows').innerHTML = modes.map(m => '<tr><td><code>' + m[0] + '</code></td><td><span class="px" style="width:' + m[1] / 80 + 'px;height:' + m[1] / 80 * 9 / 16 + 'px"></span> <span class="num">' + m[1] + '×' + m[1] * 9 / 16 + '</span></td><td class="n">' + m[2] + '</td><td>' + m[3] + '</td><td>' + m[4] + '</td></tr>').join('');
  const G = [
    ['场景和载具', [['island', '海岛'], ['wild', '野外'], ['cabin', '货舱'], ['yard', '货场'], ['town', '街区'], ['car', '车和第 5 镜'], ['flight', '翼伞和第 2 镜'], ['supply', '补给和第 8 镜'], ['road', '公路']]],
    ['角色、装备和动作', [['kit', '服装和装备'], ['relic', '光器'], ['run', '动捕处理', 702], ['stepfit', '步态贴合', 477], ['proportion', '人物比例', 299], ['contest', '第 4、10 镜'], ['lookout', '第 6 镜'], ['body', '基础人体', 116]]],
    ['光和大气', [['air', '太阳、大气和云'], ['streak', '光迹'], ['veil', '边界光幕']]],
    ['检查、性能和调度', [['perf', '性能', 1596], ['tools', '公共工具', 1577], ['review', '复看', 1321], ['audit', '清查', 675], ['checker', '帧检查', 651], ['dispatch', '渲染分配', 513], ['freeze', '版本冻结', 453]]],
  ];
  let sum = 103; const bars = $('#bars');
  G.forEach(g => {
    let tot = 0; const rows = g[1].map(r => { const v = r[2] || T.lines[r[0]]; tot += v; return '<div class="bar"><span><code>' + r[0] + '</code> ' + r[1] + '</span><span><i style="width:' + v / 3421 * 100 + '%"></i></span><em>' + num(v) + '</em></div>'; }).join('');
    sum += tot; bars.append(el('div', 'bargrp', '<h3>' + g[0] + '<span>' + num(tot) + ' 行</span></h3>' + rows));
  });
  $('#lineSum').textContent = num(Math.round(sum / 100) * 100);
  const F = [['F-01', '零', '角色比例偏卡通，只有约 5.4 个头高', '重做成约 7 个头高'], ['F-02', '零', '跑步时手臂几乎不摆', '换一段冲刺实录，镜像补全，摆臂和步幅都变大'], ['F-03', '一', '代替武器的发光装置像个方盒子', '改成双手持握的长弧形光器'], ['F-04', '一', '越肩镜头贴得太近，后背挡住操作', '机位后移、横移'], ['F-05', '一', '分镜片里的角色还是旧造型', '11 镜 23 个人统一比例'], ['F-06', '二', '最后一个对手倒下的过程看不清', '姿态和机位改了四版'], ['F-07', '二', '命中的光环是几圈细环和刻度', '换成不规则的光晕'], ['F-08', '三', '第 6 镜长焦画面右下角有橙色亮斑', '相机略抬高，重渲这一段']];
  $('#fixlist').innerHTML = F.map(f => '<li><b>' + f[0] + '</b><span><s>阶段' + f[1] + '：</s>' + f[2] + '。改法：' + f[3] + '。</span></li>').join('');
})();
let evoSet = null;
function setEvo() { const n = pad(cur.sel); evoSet = stepper($('#evoStack'), $('#evoSteps'), [['s' + n + '-board', '阶段一 分镜'], ['s' + n + '-prev', '阶段二 预览'], ['s' + n + '-final', '阶段四 成片']]); }

/* ---------- topics: island ---------- */
stepper($('#isleStack'), $('#isleSteps'), [['isle-t1', '地形灰模'], ['isle-t2', '地表材质'], ['isle-t3', '树和村落'], ['s11-flat', '海面'], ['s11-final', '大气和云']]);

/* ---------- topics: materials ---------- */
const MG = [['PH.', 'Poly Haven 贴图直接做成的材质'], ['Salt', '街区'], ['IS_', '海岛'], ['WL_', '野外'], ['RD', '公路'], ['Cabin', '货舱'], ['Yard', '货场'], ['FL', '伞和补给箱'], ['kit.', '服装'], ['car.', '车'], ['tree.', '树（外部模型自带）'], ['Tide', '光器'], ['Streak', '光迹']];
function setFam(key) {
  const f = T.fams.find(x => x.key === key); if (!f) return;
  $('#shelf').querySelectorAll('.ball').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === key));
  const best = Object.keys(f.shots).sort((a, b) => f.shots[b] - f.shots[a])[0], s = T.shots[best - 1];
  $('#matImg').src = 'img/s' + pad(best) + '-final.webp';
  $('#matTag').textContent = '第 ' + best + ' 镜 ' + s.name + '，占画面 ' + f.shots[best] + '%';
  const ids = Object.keys(s.fid).filter(k => s.fid[k] === key).map(Number);
  paintMask($('#matMask'), +best, 1, v => ids.indexOf(v) >= 0);
  const tex = f.tex.length ? '用到 Poly Haven 的 ' + f.tex.map(t => TEXNAME[t]).join('、') + '。' : (key.indexOf('tree.') === 0 ? '外部树木模型自带的材质。' : '没有用外部贴图，全部由节点程序生成。');
  $('#matInfo').innerHTML = '<h3><code style="font-size:16px">' + key + '</code></h3><p>' + (f.n > 1 ? f.n + ' 个材质。' : '') + tex + '在第 ' + Object.keys(f.shots).join('、') + ' 镜的取样帧里看得到。</p><div class="minis">' + f.balls.map(b => '<img src="img/ball/' + b + '.webp" alt="" loading="lazy">').join('') + '</div>';
}
(function shelf() {
  const sh = $('#shelf'), used = {};
  MG.forEach(g => {
    const fs = T.fams.filter(f => f.key.indexOf(g[0]) === 0 && !used[f.key]); if (!fs.length) return;
    sh.append(el('h3', '', g[1])); const box = el('div', 'balls');
    fs.forEach(f => { used[f.key] = 1; const b = el('button', 'ball', '<img src="img/ball/' + f.balls[0] + '.webp" alt="' + f.key + '" loading="lazy">' + (f.n > 1 ? '<small>' + f.n + '</small>' : '')); b.dataset.k = f.key; b.title = f.key; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => setFam(f.key)); box.append(b); });
    sh.append(box);
  });
  setFam('PH.steel');
})();

/* ---------- topics: mocap ---------- */
const skel = $('#skel'), sk = { clip: 'sprint', yaw: -1.05, t0: performance.now() };
const BONES = M.bones, JN = M.joints, JI = {}; JN.forEach((n, i) => JI[n] = i);
const clipOf = k => M.clips[k + '_loop'] || M.clips[k + '_take'] || M.clips[k];
function drawSkel(cv, key, fi, yaw, small) {
  const c = clipOf(key), ctx = cv.getContext('2d'), W = cv.width, H = cv.height; fi = Math.max(0, fi); const p = c.p[fi % c.n];
  const S = H / 2.35, cx = W / 2, gy = H * .9, cs = Math.cos(yaw), sn = Math.sin(yaw);
  let ox = 0, oy = 0;
  if (!c.dir) { const a = c.p[0], b = c.p[c.n - 1]; ox = (a[0] + b[0]) / 2000; oy = (a[1] + b[1]) / 2000; }
  const pr = (x, y, z) => { const u = x * cs + y * sn, d = -x * sn + y * cs; return [cx + u * S, gy - z * S - d * S * .22]; };
  const J = i => pr(p[i * 3] / 1000 - ox, p[i * 3 + 1] / 1000 - oy, p[i * 3 + 2] / 1000);
  ctx.clearRect(0, 0, W, H);
  if (!small) {
    const d = c.dir || [0, 1], sp = c.speed || 0, off = (sp * fi / 60) % .5;
    ctx.strokeStyle = '#D5DDDF'; ctx.lineWidth = 1.5;
    for (let k = -7; k <= 7; k++) {
      const m = k * .5 - off; if (Math.abs(m) > 3.2) continue;
      const a = pr(m * d[0] - 3 * d[1], m * d[1] + 3 * d[0], 0), b = pr(m * d[0] + 3 * d[1], m * d[1] - 3 * d[0], 0);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    for (let k = -3; k <= 3; k += 1.5) { const a = pr(-3.2 * d[0] + k * -d[1], -3.2 * d[1] + k * d[0], 0), b = pr(3.2 * d[0] + k * -d[1], 3.2 * d[1] + k * d[0], 0); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    [['llock', 'ltoeend'], ['rlock', 'rtoeend']].forEach(l => {
      if (c[l[0]] && c[l[0]][fi % c.n]) { const i = JI[l[1]], q = pr(p[i * 3] / 1000 - ox, p[i * 3 + 1] / 1000 - oy, 0); ctx.fillStyle = 'rgba(240,160,43,.9)'; ctx.beginPath(); ctx.ellipse(q[0], q[1], 26, 9, 0, 0, 7); ctx.fill(); }
    });
  }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  BONES.forEach(b => {
    const n = JN[b[1]], a = J(b[0]), q = J(b[1]);
    ctx.strokeStyle = n[0] === 'l' ? '#2F6F78' : n[0] === 'r' ? '#14262E' : '#14262E'; ctx.globalAlpha = n[0] === 'l' ? 1 : .92;
    ctx.lineWidth = small ? 5 : (n === 'top' ? 0 : 9);
    if (n === 'top') return;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
  });
  ctx.globalAlpha = 1;
  const hd = J(JI.head), tp = J(JI.top), r = Math.hypot(hd[0] - tp[0], hd[1] - tp[1]) * .62;
  ctx.fillStyle = '#14262E'; ctx.beginPath(); ctx.arc((hd[0] + tp[0]) / 2, (hd[1] + tp[1]) / 2, r, 0, 7); ctx.fill();
  if (!small) { ctx.fillStyle = '#F6F8F7'; JN.forEach((n, i) => { if (n === 'top' || n === 'head') return; const q = J(i); ctx.beginPath(); ctx.arc(q[0], q[1], 3.2, 0, 7); ctx.fill(); }); }
}
function skelResize() { const r = skel.getBoundingClientRect(); if (r.width) { skel.width = Math.round(r.width * 2); skel.height = Math.round(r.width * 1.5); } }
function setClip(k) {
  if (!clipOf(k)) return; sk.clip = k; sk.t0 = performance.now(); const c = clipOf(k), info = CN[k];
  $('#clipbar').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === k));
  const used = T.shots.filter(s => s.clips.indexOf(k) >= 0).map(s => s.n);
  $('#clipinfo').innerHTML = '来源片段 <code>' + info[2] + '.bvh</code>，从第 ' + c.start + ' 帧起取 ' + c.n + ' 帧' + (c.speed ? '，前进速度 ' + c.speed.toFixed(2) + ' 米/秒' : '') + '。用在第 ' + used.join('、') + ' 镜。左右拖动可以转着看。';
}
CLIPS.forEach(c => { const b = el('button', '', c[1]); b.dataset.c = c[0]; b.addEventListener('click', () => setClip(c[0])); $('#clipbar').append(b); });
let sdrag = null;
skel.addEventListener('pointerdown', e => { sdrag = { x: e.clientX, y: sk.yaw }; skel.setPointerCapture(e.pointerId); });
skel.addEventListener('pointermove', e => { if (sdrag) sk.yaw = sdrag.y + (e.clientX - sdrag.x) * .012; });
skel.addEventListener('pointerup', () => { sdrag = null; }); skel.addEventListener('pointercancel', () => { sdrag = null; });
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function skelLoop(now) {
  if (!$('#tMove').hidden && skel.width) { const c = clipOf(sk.clip); drawSkel(skel, sk.clip, still ? Math.floor(c.n / 3) : Math.floor((now - sk.t0) / 1000 * 60), sk.yaw); }
  requestAnimationFrame(skelLoop);
}
setClip('sprint'); requestAnimationFrame(skelLoop);

/* ---------- topics: car ---------- */
(function car() {
  const view = $('#carview'), rng = $('#carRange'), clay = $('#carClay'), ims = [], lab = {};
  for (let i = 0; i < 5; i++) { const im = el('img'); im.src = 'img/car-x' + i + '.webp'; im.alt = ''; view.append(im); ims.push(im); }
  const c0 = el('img'), c4 = el('img'); c0.src = 'img/car-x0-clay.webp'; c4.src = 'img/car-x4-clay.webp'; c0.loading = c4.loading = 'lazy'; view.append(c0, c4);
  const TXT = { door: '驾驶门', spare: '备胎', helm: '方向盘和转向柱', wheel2: '车轮和转向节', roof: '车顶和行李架', front: '前脸' };
  Object.keys(TXT).forEach(k => { const d = el('div', 'carlab' + (k === 'helm' || k === 'front' ? ' lft' : ''), '<span>' + TXT[k] + '</span>'); view.append(d); lab[k] = d; });
  $('#carParts').textContent = T.car.parts;
  function draw() {
    let v = +rng.value; const on = clay.getAttribute('aria-pressed') === 'true';
    if (on) v = v < 2 ? 0 : 4;
    ims.forEach((im, i) => im.style.opacity = on ? 0 : Math.max(0, 1 - Math.abs(v - i)));
    c0.style.opacity = on && v === 0 ? 1 : 0; c4.style.opacity = on && v === 4 ? 1 : 0;
    const i = Math.min(3, Math.floor(v)), t = v - i, a = T.car.labels[i], b = T.car.labels[i + 1];
    const Z = p => (.5 + (p - .5) * 1.3) * 100 + '%';
    Object.keys(lab).forEach(k => { lab[k].style.left = Z(a[k][0] + (b[k][0] - a[k][0]) * t); lab[k].style.top = Z(a[k][1] + (b[k][1] - a[k][1]) * t); lab[k].style.opacity = v >= 1 ? 1 : 0; });
  }
  rng.addEventListener('input', draw);
  clay.addEventListener('click', () => { clay.setAttribute('aria-pressed', clay.getAttribute('aria-pressed') !== 'true'); draw(); });
  draw();
  $('#carFrames').innerHTML = [[3450, '上车'], [3985, '车内，手随方向盘转'], [4180, '过坡'], [4480, '停车下车']].map(f => '<figure><img src="img/f' + pad(f[0], 6) + '.webp" alt="" loading="lazy"><figcaption><span class="num">帧 ' + f[0] + '</span>' + f[1] + '</figcaption></figure>').join('');
})();

/* ---------- asset cards ---------- */
(function assets() {
  const fl = $('#filters'), cards = $('#cards'); let pick = 'all';
  const draw = () => {
    fl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === pick));
    cards.querySelectorAll('.card').forEach(c => c.hidden = !(pick === 'all' || c.dataset.k === pick));
  };
  const all = el('button', '', '全部<em>' + A.length + '</em>'); all.dataset.k = 'all'; fl.append(all);
  Object.keys(KIND).forEach(k => { const b = el('button', '', '<i></i>' + KIND[k][0] + '<em>' + A.filter(a => a.k === k).length + '</em>'); b.dataset.k = k; b.style.setProperty('--c', KIND[k][1]); fl.append(b); });
  fl.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { pick = b.dataset.k; draw(); } });
  A.forEach(a => {
    const c = el('article', 'card'); c.dataset.k = a.k; c.style.setProperty('--c', KIND[a.k][1]);
    let pic = a.canvas ? '<canvas width="540" height="338"></canvas>' : '<img src="img/' + a.img + '.webp" alt="" loading="lazy"' + (a.fit ? ' class="fit"' : '') + '>';
    if (a.ball) { const f = T.fams.find(x => x.key === a.ball); if (f) pic += '<img class="inset" src="img/ball/' + f.balls[0] + '.webp" alt="" loading="lazy">'; }
    c.innerHTML = '<div class="pic">' + pic + '</div><div class="txt"><div class="kind">' + KIND[a.k][0] + '</div><h3>' + a.name + '</h3><p>' + a.d + '</p><div class="src">' + a.src + '</div>' +
      '<div class="use">' + T.shots.map(s => '<button data-n="' + s.n + '"' + (a.shots.indexOf(s.n) >= 0 ? ' class="on"' : '') + ' aria-label="第 ' + s.n + ' 镜' + (a.shots.indexOf(s.n) >= 0 ? '，用到' : '，没用到') + '">' + s.n + '</button>').join('') + '</div></div>';
    cards.append(c);
    if (a.canvas) { const cv = c.querySelector('canvas'); const g = document.createElement('canvas'); g.width = 338 * 4 / 3; g.height = 338; drawSkel(g, 'sprint', 9, -1.05, true); cv.getContext('2d').drawImage(g, (540 - g.width) / 2, 0); }
  });
  cards.addEventListener('click', e => { const b = e.target.closest('.use button'); if (b) goShot(+b.dataset.n, true); });
  draw();
})();

/* ---------- start ---------- */
fillThumbs(); let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { fillThumbs(); skelResize(); }, 150); });
const start = +Q.get('shot') || 5;
selectShot(clamp(start, 1, 11)); setFrame(T.shots[cur.sel - 1].snap, true);
film.addEventListener('loadedmetadata', () => { try { film.currentTime = (cur.f - 1) / 60; } catch (e) {} }, { once: true });
(Q.get('tab') || '').split(',').forEach(t => { if (t && document.getElementById(t)) openTab(t[0] === 'f' ? 'flowTabs' : 'topicTabs', t); });
if (Q.get('layer')) setLayer(Q.get('layer'));
if (Q.get('hi')) setHi(Q.get('hi'));
if (Q.get('x')) setX(+Q.get('x'));
if (Q.get('car')) { $('#carRange').value = Q.get('car'); $('#carRange').dispatchEvent(new Event('input')); }
if (Q.get('fam')) setFam(Q.get('fam'));
if (Q.get('clip')) setClip(Q.get('clip'));
if (Q.get('f')) setFrame(+Q.get('f'), true);
})();
