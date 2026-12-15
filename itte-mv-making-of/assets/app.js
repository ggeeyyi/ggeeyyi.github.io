/* Explainer page for the itte-mv remake. Plain script, works from file:// (data comes from data.js). */
(function () {
'use strict';
const D = window.DATA, N = D.frames, G = 'assets/gen/';
const $ = (q, r) => (r || document).querySelector(q);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const fmt = n => Number(n).toLocaleString('en-US');
const fix = (x, n) => Number(x).toFixed(n);

function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) e.append(kid);
  return e;
}
function s(tag, attrs, ...kids) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  if (attrs) for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
  for (const kid of kids.flat()) if (kid != null) e.append(kid);
  return e;
}
function tc(f) {                       // time of a frame, m:ss.ss
  const t = f / 30, m = Math.floor(t / 60), r = t - m * 60;
  return m + ':' + (r < 10 ? '0' : '') + r.toFixed(2);
}
const ICON = {
  ok: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.6l3.2 3.2L13 4.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  no: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
};
function status(ok, yes, no) {
  return h('span', { class: 'st ' + (ok ? 'ok' : 'no'), html: ICON[ok ? 'ok' : 'no'] }, h('span', { text: ok ? (yes || '通过') : (no || '未过') }));
}
function mark(ok) { return h('span', { class: 'mark st ' + (ok ? 'ok' : 'no'), html: ICON[ok ? 'ok' : 'no'], title: ok ? '通过' : '未过' }); }
function seg(items, value, onpick, label) {       // segmented buttons; items: [[key, text], ...]
  const box = h('div', { class: 'seg', role: 'group', 'aria-label': label });
  const set = v => { for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.k === String(v)); };
  for (const [k, t] of items) box.append(h('button', { type: 'button', 'data-k': k, text: t, onclick: () => { set(k); onpick(k); } }));
  set(value); box.set = set;
  return box;
}

/* shots of the acceptance check: [start, end, mean, min, passed, worst, low, missed, extra, cam, text, passed20, mean20] */
const SH = D.shots;
const sid = k => 's' + String(k).padStart(4, '0');
function shotAt(f) { let a = 0, b = SH.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (SH[m][0] <= f) a = m; else b = m - 1; } return a; }

/* one tooltip for the whole page */
const tip = $('#tip');
function showTip(ev, kids) {
  tip.replaceChildren(...kids); tip.style.display = 'block';
  const r = tip.getBoundingClientRect();
  let x = ev.clientX + 14, y = ev.clientY + 16;
  if (x + r.width > innerWidth - 8) x = ev.clientX - r.width - 14;
  if (y + r.height > innerHeight - 8) y = ev.clientY - r.height - 14;
  tip.style.left = Math.max(4, x) + 'px'; tip.style.top = Math.max(4, y) + 'px';
}
function hideTip() { tip.style.display = 'none'; }
const tl = (text, cls) => h('div', { class: cls, text });
function tv(color, value, label) {
  return h('div', null, color ? h('span', { class: 'k', style: { borderColor: color } }) : null, h('b', { text: value }), ' ', h('span', { class: 'dimt', text: label }));
}
function fitCanvas(cv, cssH) {          // size a canvas to its box, return [ctx, width, height] in css px
  const w = Math.max(50, Math.round(cv.parentElement.clientWidth)), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.style.height = cssH + 'px'; cv.width = Math.round(w * dpr); cv.height = Math.round(cssH * dpr);
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [c, w, cssH];
}
const FONT = getComputedStyle(document.body).fontFamily;
const redraws = [];
let rz = 0;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => redraws.forEach(f => f()), 120); });

/* ------------------------------------------------------------------ player */
const Player = (function () {
  const panel = $('#playerpanel'), PW = 852, PH = 480, NAMES = ['原片', 'V20', 'V101'];
  let mode = '0-2', split = 0.5, frame = 0, ready = false, pending = 0, VW = PW, VH = PH;   // VW × VH: one panel in the video file
  const subs = [];
  const SRC = (D.video && D.video.src) || 'assets/trio.mp4';
  const video = h('video', { src: SRC, preload: 'auto', playsinline: true });
  const canvas = h('canvas', { width: PW, height: PH });
  const ctx = canvas.getContext('2d');
  const tagA = h('span', { class: 'tag' }), tagB = h('span', { class: 'tag r' });
  const splitEl = h('div', { class: 'split', role: 'slider', 'aria-label': '分界线', tabindex: 0 });
  const msg = h('div', { class: 'msg', text: '正在载入对照视频…' });
  const screen = h('div', { class: 'screen' }, canvas, tagA, tagB, splitEl, msg);
  const playBtn = h('button', { type: 'button', class: 'btn', text: '播放', onclick: toggle });
  const readout = h('span', { class: 'readout' });
  const modes = seg([['0-2', '原片 | V101'], ['0-1', '原片 | V20'], ['1-2', 'V20 | V101'], ['trio', '三联并排']], mode, k => { mode = k; layout(); draw(); }, '对比方式');
  const speed = seg([['1', '1×'], ['0.5', '½×'], ['0.25', '¼×']], '1', k => { video.playbackRate = Number(k); }, '播放速度');
  const sound = h('input', { type: 'checkbox', checked: true, onchange: () => { video.muted = !sound.checked; } });
  panel.append(
    h('div', { class: 'bar' }, modes, h('span', { class: 'grow' }), h('span', { class: 'lab', text: '← → 逐帧，空格播放' })),
    screen,
    h('div', { class: 'bar', style: { borderBottom: '0', borderTop: '1px solid rgba(255,255,255,.1)' } },
      playBtn,
      h('button', { type: 'button', class: 'btn', text: '上一个切点', onclick: () => cut(-1) }),
      h('button', { type: 'button', class: 'btn icon', text: '−1', title: '后退一帧', onclick: () => step(-1) }),
      h('button', { type: 'button', class: 'btn icon', text: '+1', title: '前进一帧', onclick: () => step(1) }),
      h('button', { type: 'button', class: 'btn', text: '下一个切点', onclick: () => cut(1) }),
      speed, h('label', { class: 'chk' }, sound, '声音'), h('span', { class: 'grow' }), readout));
  panel.tabIndex = 0;

  function layout() {
    const trio = mode === 'trio';
    canvas.width = trio ? PW * 3 : PW;
    splitEl.style.display = trio ? 'none' : '';
    tagA.style.display = tagB.style.display = trio ? 'none' : '';
    if (!trio) { const [a, b] = mode.split('-'); tagA.textContent = NAMES[a]; tagB.textContent = NAMES[b]; splitEl.style.left = split * 100 + '%'; }
  }
  function draw() {
    if (!ready) return;
    if (mode === 'trio') {
      ctx.drawImage(video, 0, 0, PW * 3, PH);
      ctx.font = '600 22px ' + FONT; ctx.textBaseline = 'top';
      NAMES.forEach((n, i) => { const w = ctx.measureText(n).width; ctx.fillStyle = 'rgba(7,11,22,.72)'; ctx.fillRect(i * PW + 14, 12, w + 20, 34); ctx.fillStyle = '#fff'; ctx.fillText(n, i * PW + 24, 18); });
      return;
    }
    const [a, b] = mode.split('-').map(Number), sx = Math.round(split * PW), k = VW / PW;
    if (sx > 0) ctx.drawImage(video, a * VW, 0, sx * k, VH, 0, 0, sx, PH);
    if (sx < PW) ctx.drawImage(video, b * VW + sx * k, 0, (PW - sx) * k, VH, sx, 0, PW - sx, PH);
  }
  const cur = () => clamp(Math.floor(video.currentTime * 30 + 1e-3), 0, N - 1);
  function emit() {
    const k = shotAt(frame), sh = SH[k];
    readout.textContent = '第 ' + fmt(frame) + ' 帧　' + tc(frame) + '　镜头 ' + sid(k) + '（第 ' + sh[0] + '–' + (sh[1] - 1) + ' 帧）';
    subs.forEach(f => f(frame));
  }
  const rvfc = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
  function loop(now, meta) {
    frame = meta ? clamp(Math.round(meta.mediaTime * 30), 0, N - 1) : cur();
    draw(); emit();
    if (!video.paused && !video.ended) { if (rvfc) video.requestVideoFrameCallback(loop); else requestAnimationFrame(() => loop()); }
  }
  function seek(f, opt) {
    f = clamp(Math.round(f), 0, N - 1);
    if (opt && opt.scroll) $('#time').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (!ready) { pending = f; frame = f; emit(); return; }
    if (!video.paused) video.pause();
    video.currentTime = (f + 0.5) / 30;
    frame = f; emit();
  }
  function step(d) { seek(frame + d); }
  function cut(d) {
    const c = D.cuts; let t;
    if (d > 0) { t = c.find(x => x > frame); if (t == null) t = N - 1; }
    else { t = 0; for (const x of c) { if (x < frame) t = x; else break; } }
    seek(t);
  }
  function toggle() { if (!ready) return; if (video.paused) video.play(); else video.pause(); }
  video.addEventListener('loadeddata', () => {
    ready = true; msg.remove(); VW = video.videoWidth / 3; VH = video.videoHeight;
    if (D.video && D.video.note) panel.append(h('p', { class: 'lite', text: D.video.note }));
    layout(); video.currentTime = (pending + 0.5) / 30;
  });
  video.addEventListener('seeked', () => { frame = cur(); draw(); emit(); });
  video.addEventListener('play', () => { playBtn.textContent = '暂停'; loop(); });
  video.addEventListener('pause', () => { playBtn.textContent = '播放'; });
  video.addEventListener('error', () => { msg.textContent = '对照视频没有载入（' + SRC + '），逐帧对照放不了；页面其余部分不受影响。'; });
  panel.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowLeft') { step(e.shiftKey ? -10 : -1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { step(e.shiftKey ? 10 : 1); e.preventDefault(); }
    else if (e.key === ' ' && e.target === panel) { toggle(); e.preventDefault(); }
  });
  let drag = false;
  const setSplit = e => { const r = screen.getBoundingClientRect(); split = clamp((e.clientX - r.left) / r.width, 0, 1); splitEl.style.left = split * 100 + '%'; draw(); };
  screen.addEventListener('pointerdown', e => { if (mode === 'trio') return; drag = true; screen.setPointerCapture(e.pointerId); setSplit(e); });
  screen.addEventListener('pointermove', e => { if (drag) setSplit(e); });
  screen.addEventListener('pointerup', () => { drag = false; });
  splitEl.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { split = clamp(split + (e.key === 'ArrowLeft' ? -0.02 : 0.02), 0, 1); splitEl.style.left = split * 100 + '%'; draw(); e.preventDefault(); e.stopPropagation(); }
  });
  layout(); emit();
  return { seek, on: f => subs.push(f), get frame() { return frame; } };
})();
const openFrame = f => Player.seek(f, { scroll: true });

/* ------------------------------------------------------------------ hero: three film strips */
(function () {
  const fig = $('#strips');
  const rows = h('div', { class: 'rows' });
  const names = [['bar-ref.jpg', '原片'], ['bar-v20.jpg', 'V20'], ['bar-v101.jpg', 'V101']];
  let first;
  for (const [f, n] of names) { const img = h('img', { src: G + f, alt: n + ' 全片色带' }); first = first || img; rows.append(h('div', { class: 'row' }, h('span', { text: n }), img)); }
  const cv = h('canvas');
  rows.append(h('div', { class: 'row' }, h('span', { text: '切点' }), h('div', null, cv)));
  const hair = h('div', { class: 'hair' }); rows.append(hair);
  const axis = h('div');
  for (let m = 0; m <= 4; m++) axis.append(h('i', { text: m + ':00', style: { left: (m * 1800 / N * 100) + '%' } }));
  fig.append(rows, h('div', { class: 'axis' }, h('span'), axis),
    h('figcaption', { text: '整部片压成三条色带，每一列是一帧画面横向压成的一竖条；第四行是 278 个切点。点一下，在逐帧对照里打开那一帧。' }));
  function ticks() {
    const [c, w, hh] = fitCanvas(cv, 16);
    c.clearRect(0, 0, w, hh); c.fillStyle = 'rgba(233,238,248,.8)';
    for (const x of D.cuts) c.fillRect(Math.round(x / N * w), 2, 1, 12);
  }
  ticks(); redraws.push(ticks);
  const at = e => { const r = first.getBoundingClientRect(); return [clamp(Math.floor((e.clientX - r.left) / r.width * N), 0, N - 1), r]; };
  rows.addEventListener('pointermove', e => {
    const [f, r] = at(e), k = shotAt(f), rr = rows.getBoundingClientRect();
    hair.style.display = 'block'; hair.style.left = (clamp(e.clientX, r.left, r.right) - rr.left) + 'px';
    showTip(e, [tl('第 ' + fmt(f) + ' 帧　' + tc(f)), tl('镜头 ' + sid(k) + '，人物项' + (SH[k][4] ? '通过' : '未过'), 'dimt')]);
  });
  rows.addEventListener('pointerleave', () => { hair.style.display = 'none'; hideTip(); });
  rows.addEventListener('click', e => openFrame(at(e)[0]));

  const a = D.sum101, items = [['文件规格', a.file], ['声音', a.sound], ['切点', a.cuts.passed], ['相机与换画', a.motion], ['人物', a.figure.passed], ['构图与影调', a.color.passed], ['文字', a.text.passed], ['盲测', a.blind.passed]];
  const ol = $('#verdict');
  items.forEach(([t, ok], i) => ol.append(h('li', null, h('div', { class: 'n', text: '第 ' + (i + 1) + ' 项' }), h('div', { class: 't', text: t }), status(ok))));
})();

/* ------------------------------------------------------------------ one shot, four steps */
let openShot = () => {};
(function () {
  const panel = $('#shotpanel');
  const INFO = { 1330: ['公寓外墙', '栏杆后面的人'], 1000: ['坡道', '人物近景'], 7170: ['楼梯间', '片名和字幕'], 300: ['门厅', '站在门前'] };
  const KIND = { parallax: '带视差的规则网格', silk: '规则网格（silk）', linen: '规则网格（linen）' };
  const STEP = {
    plate: ['布景', '网格按这一帧的机位投影出来'],
    before: ['人物后面的补画', '美术模块先画在人物后面的部分'],
    cels: ['人物画稿', '矢量画稿：底色、墨线、阴影'],
    paint: ['人物画稿', '美术模块按帧号画出底色、墨线和阴影'],
    cue: ['转场', '和相邻画面混合'],
    titles: ['片名和画面文字', '矢量字形'],
    expose: ['镜头和印刷处理', '自写的光学配方：线条边缘的色边、颗粒'],
    filter: ['第一阶段的修订', ''],
    after: ['前景遮挡', '把挡在人物前面的东西再画一遍'],
    letters: ['字幕', '日文、中文各一行，矢量字形'],
    finish: ['第二阶段修订', ''],
  };
  const S = { i: 0, stage: 0, sub: 'set', f: 0, wire: true, step: 1, lmode: 'comp', focus: true, fin: '2', plateRef: false, timer: 0 };
  const cur = () => D.detail[S.i];
  const dir = () => G + 'shot-' + cur().frame + '/';
  const body = h('div', { class: 'stage' });
  const shots = h('div', { class: 'shots' });
  D.detail.forEach((d, i) => {
    const [n, sub] = INFO[d.frame] || [d.id, ''];
    shots.append(h('button', { type: 'button', class: 'shotbtn', 'aria-pressed': i === 0, onclick: () => pick(i) },
      h('img', { src: G + 'shot-' + d.frame + '/film-ref.jpg', alt: '' }), h('span', null, n, h('small', { text: sub + '，第 ' + d.frame + ' 帧' }))));
  });
  const stages = h('div', { class: 'steps', role: 'group', 'aria-label': '步骤' });
  ['原片', '机位和布景', '人物、遮挡、字幕', '成片'].forEach((t, i) => stages.append(h('button', { type: 'button', text: t, 'aria-pressed': i === 0, onclick: () => go(i) })));
  panel.append(h('div', { class: 'bar' }, shots), h('div', { class: 'bar' }, stages, h('span', { class: 'grow' }),
    h('button', { type: 'button', class: 'btn', text: '上一步', onclick: () => go(Math.max(0, S.stage - 1)) }),
    h('button', { type: 'button', class: 'btn', text: '下一步', onclick: () => go(Math.min(3, S.stage + 1)) })), body);

  function pick(i) {
    S.i = i; S.f = cur().frame; S.step = 1; S.lmode = 'comp'; S.sub = 'set'; S.plateRef = false; stop();
    [...shots.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    render();
  }
  function go(k) { S.stage = k; stop(); [...stages.children].forEach((b, j) => b.setAttribute('aria-pressed', j === k)); render(); }
  function stop() { if (S.timer) { clearInterval(S.timer); S.timer = 0; } }
  const dl = rows => h('dl', null, rows.flatMap(([a, b]) => [h('dt', { text: a }), h('dd', { text: b })]));
  const P = t => h('p', { text: t });
  const img = (src, alt) => h('img', { src, alt: alt || '' });

  function render() {
    const d = cur(), view = h('div', { class: 'view' }), side = h('div', { class: 'side' }), tools = h('div', { class: 'tools' });
    const [name] = INFO[d.frame] || [d.id];
    if (S.stage === 0) {
      view.append(img(dir() + 'film-ref.jpg', '原片第 ' + d.frame + ' 帧'), h('span', { class: 'tag', text: '原片　第 ' + d.frame + ' 帧' }));
      side.append(h('h3', { text: name }),
        dl([['镜头', '第 ' + d.start + '–' + (d.end - 1) + ' 帧'], ['长度', (d.end - d.start) + ' 帧'], ['这一帧', tc(d.frame)], ['制作分段', d.id]]),
        P('原片在这里只用来测量机位、取色和比对，渲染时不读原片的帧。'),
        h('div', { class: 'ctrl' }, h('button', { type: 'button', class: 'link', text: '在逐帧对照里看这个镜头', onclick: () => openFrame(d.frame) })));
    } else if (S.stage === 1) stageSet(d, view, side, tools);
    else if (S.stage === 2) stageLayers(d, view, side, tools);
    else stageFinal(d, view, side, tools);
    body.replaceChildren(tools, view, side);
  }

  /* 2: camera registration and the fitted set */
  function stageSet(d, view, side, tools) {
    const z = d.zoom.levels, items = [['set', '整块布景和机位'], ['plate', '这一帧的布景'], ['z0', '放大 ' + Math.round(z[0].zoom) + ' 倍'], ['z1', '放大 ' + Math.round(z[1].zoom) + ' 倍']];
    tools.append(seg(items, S.sub, k => { S.sub = k; stop(); render(); }, '布景视图'));
    const mesh = d.mesh, meshText = mesh.kind === 'cloth'
      ? '这块布景是一张' + (KIND[d.profile] || '规则网格') + '：' + fmt(mesh.vertices) + ' 个顶点，间距 ' + fix(mesh.pitch, 2) + ' px（按 960 × 540 的画面算）。每个顶点存一个从原片量出来的颜色，三角形内部由三个顶点插值，没有贴图。'
      : '这块布景是一张不规则三角网格：' + fmt(mesh.vertices) + ' 个顶点，' + fmt(mesh.triangles) + ' 个三角形。每个顶点存一个从原片量出来的颜色，三角形内部由三个顶点插值，没有贴图。';
    if (S.sub === 'set') {
      const st = d.set, ar = st.w / st.h, box = h('div', { style: { position: 'relative', aspectRatio: st.w + ' / ' + st.h, width: Math.min(100, ar / (16 / 9) * 100) + '%' } });
      const sv = s('svg', { viewBox: '0 0 ' + st.w + ' ' + st.h, preserveAspectRatio: 'none', style: 'position:absolute;inset:0;width:100%;height:100%' });
      const pts = q => q[0] + ',' + q[1] + ' ' + q[2] + ',' + q[3] + ' ' + q[4] + ',' + q[5] + ' ' + q[6] + ',' + q[7];
      const every = Math.max(1, Math.round(st.quads.length / 90));
      st.quads.forEach((q, i) => { if (i % every === 0) sv.append(s('polygon', { points: pts(q), fill: 'none', stroke: 'rgba(255,255,255,.22)', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' })); });
      const now = s('polygon', { fill: 'rgba(92,192,255,.16)', stroke: '#6cc6ff', 'stroke-width': 2.5, 'vector-effect': 'non-scaling-stroke' });
      sv.append(now); box.append(img(dir() + 'set.jpg', '整块布景'), sv); view.append(box);
      const lab = h('p'), range = h('input', { type: 'range', min: d.start, max: d.end - 1, step: 1, value: S.f, 'aria-label': '镜头里的帧' });
      const put = () => { now.setAttribute('points', pts(st.quads[S.f - d.start])); range.value = S.f; lab.replaceChildren(h('b', { text: '第 ' + S.f + ' 帧' }), '　镜头里的第 ' + (S.f - d.start + 1) + ' / ' + (d.end - d.start) + ' 帧'); };
      range.addEventListener('input', () => { S.f = Number(range.value); put(); });
      const play = h('button', { type: 'button', class: 'btn', text: '播放机位' });
      play.addEventListener('click', () => {
        if (S.timer) { stop(); play.textContent = '播放机位'; return; }
        play.textContent = '停'; S.timer = setInterval(() => { S.f = S.f + 1 >= d.end ? d.start : S.f + 1; put(); }, 33);
      });
      put();
      side.append(h('h3', { text: '每一帧一个机位' }),
        P('一个 2 × 3 的矩阵把布景上的一块投到画面上。亮框是这一帧拍到的范围，淡框是这个镜头其余各帧。这个镜头 ' + (d.end - d.start) + ' 帧，就有 ' + (d.end - d.start) + ' 个机位。'),
        lab, range, h('div', { class: 'ctrl' }, play));
      if (d.zones) {
        const zs = []; for (let i = 0; i + 1 < d.zones.length; i++) zs.push('第 ' + d.zones[i] + '–' + (d.zones[i + 1] - 1) + ' 帧');
        side.append(P('这条路的布景分 ' + zs.length + ' 段拟合（' + zs.join('、') + '），所以图上并排着 ' + zs.length + ' 份。拖动滑块能看到机位从一份跳到下一份。'));
      }
    } else if (S.sub === 'plate') {
      view.append(img(dir() + (S.plateRef ? 'film-ref.jpg' : '0-plate.jpg')), h('span', { class: 'tag', text: S.plateRef ? '原片' : '只有布景' }));
      tools.append(seg([['0', '只有布景'], ['1', '对照原片']], S.plateRef ? '1' : '0', k => { S.plateRef = k === '1'; render(); }, '对照'));
      side.append(h('h3', { text: '按这一帧的机位投出来的布景' }), P(meshText), P('拟合时没把人物和文字完全剔除，有的布景上留着它们的淡影。'));
    } else {
      const lv = z[S.sub === 'z0' ? 0 : 1], cv = h('canvas', { width: 1920, height: 1080 });
      view.append(img(dir() + lv.file, '布景放大'), cv, h('span', { class: 'tag', text: '布景放大 ' + Math.round(lv.zoom) + ' 倍' }));
      const paint = () => {
        const c = cv.getContext('2d'); c.clearRect(0, 0, 1920, 1080);
        if (!S.wire) return;
        c.lineWidth = lv.e.length > 3000 ? 0.7 : 1.6; c.strokeStyle = lv.e.length > 3000 ? 'rgba(255,255,255,.42)' : 'rgba(255,255,255,.75)';
        c.beginPath();
        for (const [a, b] of lv.e) { const p = lv.v[a], q = lv.v[b]; c.moveTo(p[0] * 2, p[1] * 2); c.lineTo(q[0] * 2, q[1] * 2); }
        c.stroke();
        if (lv.v.length < 1200) for (const p of lv.v) {
          c.beginPath(); c.arc(p[0] * 2, p[1] * 2, 9, 0, 6.3); c.fillStyle = 'rgb(' + p[2] + ',' + p[3] + ',' + p[4] + ')'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke();
        }
      };
      paint();
      const chk = h('input', { type: 'checkbox', checked: S.wire, onchange: () => { S.wire = chk.checked; paint(); } });
      const fx = d.zoom.frame_xy[0] / 960 * 100, fy = d.zoom.frame_xy[1] / 540 * 100;
      const inset = h('div', { style: { position: 'relative', borderRadius: '6px', overflow: 'hidden', flex: 'none' } }, img(dir() + '0-plate.jpg'),
        h('div', { style: { position: 'absolute', border: '2px solid #fff', boxShadow: '0 0 0 1px rgba(0,0,0,.6)', left: (fx - 50 / lv.zoom) + '%', top: (fy - 50 / lv.zoom) + '%', width: 100 / lv.zoom + '%', height: 100 / lv.zoom + '%' } }),
        lv.zoom > 20 ? h('div', { style: { position: 'absolute', left: fx + '%', top: fy + '%', width: '30px', height: '30px', margin: '-15px 0 0 -15px', border: '2px solid #fff', borderRadius: '50%', boxShadow: '0 0 0 1px rgba(0,0,0,.6)' } }) : null);
      side.append(h('h3', { text: '放大了看，布景是一张上了色的网' }), P(meshText),
        inset, P(lv.zoom > 20 ? '白圈中心是放大的位置。' : '白框是放大的位置。'));
      tools.append(h('label', { class: 'chk' }, chk, '画出网格线' + (lv.v.length < 1200 ? '和顶点颜色' : '')));
    }
  }

  /* 3: character, occlusion and captions, one render step at a time */
  function stepName(st) {
    const [t, sub] = STEP[st.kind] || [st.kind, ''];
    if (st.kind === 'finish') return [t + ' #' + st.num, st.mod];
    if (st.kind === 'filter') return [t, st.mod];
    return [t, sub];
  }
  function stageLayers(d, view, side, tools) {
    const st = d.steps[S.step] || d.steps[0], [t, sub] = stepName(st), vec = st.kind === 'cels' && d.cels.length;
    if (S.step === 0 || (S.lmode === 'vec' && !vec) || (S.lmode === 'only' && !st.layer)) S.lmode = 'comp';
    if (S.lmode === 'comp') {
      view.append(img(dir() + st.file));
      if (S.focus && st.focus) view.append(img(dir() + st.focus));
      view.append(h('span', { class: 'tag', text: '合成到：' + t }));
    } else if (S.lmode === 'only') {
      view.classList.add('backdrop'); view.append(img(dir() + st.layer), h('span', { class: 'tag', text: '只看这一步画上去的：' + t }));
    } else {
      view.classList.add('backdrop'); view.append(vector(d.cels), h('span', { class: 'tag', text: '矢量画稿和它的点' }));
    }
    const modes = [['comp', '合成结果']]; if (st.layer) modes.push(['only', '只看这一步']); if (vec) modes.push(['vec', '矢量点']);
    const chk = h('input', { type: 'checkbox', checked: S.focus, onchange: () => { S.focus = chk.checked; render(); } });
    const list = h('ol', { class: 'layerlist' });
    d.steps.forEach((x, i) => {
      const [a, b] = stepName(x);
      list.append(h('li', null, h('button', { type: 'button', 'aria-pressed': i === S.step, onclick: () => { S.step = i; render(); } },
        h('span', { text: a }), h('i', { text: i ? '改动 ' + fix(x.changed * 100, 1) + '%' : '整幅' }), b ? h('small', { text: b }) : null)));
    });
    tools.append(...[seg(modes, S.lmode, k => { S.lmode = k; render(); }, '看法'), S.lmode === 'comp' && S.step ? h('label', { class: 'chk' }, chk, '压暗这一步没改动的地方') : null,
      h('span', { class: 'lab', text: '右边从上到下是渲染的先后，点一行看合成到那一步的画面' })].filter(Boolean));
    side.append(list);
    if (vec && S.lmode === 'vec') {
      const c = d.cels[0], n = a => a.reduce((x, y) => x + y.length, 0);
      side.append(P('这张画稿：轮廓 ' + c.outline.length + ' 条、填色 ' + c.fills.length + ' 块、线 ' + c.strokes.length + ' 条，共 ' + (n(c.outline) + n(c.fills) + n(c.strokes)) + ' 个点，用在第 ' + c.start + '–' + (c.end - 1) + ' 帧。'));
    }
    requestAnimationFrame(() => { const on = list.querySelector('[aria-pressed="true"]'); if (on) side.scrollTop = Math.max(0, on.offsetTop - 120); });
  }
  function vector(cels) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const c of cels) for (const p of c.outline) for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    let w = (x1 - x0) * 1.25, hh = (y1 - y0) * 1.25; if (w / hh < 16 / 9) w = hh * 16 / 9; else hh = w * 9 / 16;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, sv = s('svg', { viewBox: (cx - w / 2) + ' ' + (cy - hh / 2) + ' ' + w + ' ' + hh });
    const rgb = a => 'rgb(' + a.join(',') + ')', r = w / 520;
    for (const c of cels) {
      const path = (ps, close) => ps.map(p => 'M' + p.map(q => q[0] + ' ' + q[1]).join('L') + (close ? 'Z' : '')).join('');
      sv.append(s('path', { d: path(c.outline, true), fill: rgb(c.paper), stroke: rgb(c.ink), 'stroke-width': c.width, 'stroke-linejoin': 'round' }));
      sv.append(s('path', { d: path(c.fills, true), fill: rgb(c.ink) }));
      sv.append(s('path', { d: path(c.strokes, false), fill: 'none', stroke: rgb(c.ink), 'stroke-width': c.width * 0.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      for (const ps of [c.outline, c.fills, c.strokes]) for (const p of ps) for (const [x, y] of p) sv.append(s('circle', { cx: x, cy: y, r, fill: '#ffd24a', stroke: '#14152b', 'stroke-width': r / 3 }));
    }
    return sv;
  }

  /* 4: the delivered frame against the original */
  function stageFinal(d, view, side, tools) {
    const files = ['film-ref.jpg', 'film-v20.jpg', 'film-v101.jpg', 'mask.png'], names = ['原片', 'V20', 'V101', '人物遮罩'];
    view.append(img(dir() + files[S.fin]), h('span', { class: 'tag', text: names[S.fin] + '　第 ' + d.frame + ' 帧' }));
    const p = d.pick, k = shotAt(d.frame), sh = SH[k];
    tools.append(seg(names.map((n, i) => [String(i), n]), S.fin, v => { S.fin = v; render(); }, '看哪一版'));
    side.append(h('h3', { text: '这一帧的读数' }),
      dl([['人物 IoU，V20', fix(p.iou20, 3)], ['人物 IoU，V101', fix(p.iou, 3)], ['SSIM，V101', fix(p.ssim, 3)], ['色差 ΔE00，V101', fix(p.de, 2)], ['镜头人物均值，V20', fix(sh[12], 3)], ['镜头人物均值，V101', fix(sh[2], 3)]]),
      P('要求：人物 IoU 每帧不低于 0.80、镜头平均不低于 0.90，SSIM 不低于 0.85，色差不超过 6。'),
      h('div', { class: 'ctrl' }, status(!!sh[4], '这个镜头人物项通过', '这个镜头人物项未过')));
    if (S.fin === '3') side.append(maskLegend(), P(MASKNOTE));
    side.append(h('div', { class: 'ctrl' }, h('button', { type: 'button', class: 'link', text: '在逐帧对照里看这个镜头', onclick: () => openFrame(d.frame) })));
  }
  S.f = cur().frame; render();
  openShot = (frame, stage, sub) => {
    const i = D.detail.findIndex(d => d.frame === frame); if (i >= 0) pick(i);
    if (sub) S.sub = sub; go(stage); panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
})();
const MASKNOTE = '遮罩是验片器自动检出的人物范围，亮的天空和窗框有时也会被算进去。';
function maskLegend() {
  return h('div', { class: 'legend' }, h('span', null, h('i', { style: { background: '#e8ecf0' } }), '两边都有'),
    h('span', null, h('i', { style: { background: '#d28e05' } }), '只有原片有'), h('span', null, h('i', { style: { background: '#9887ef' } }), '只有重制有'));
}

/* ------------------------------------------------------------------ assets */
(function () {
  const panel = $('#assetpanel'), I = D.inv, T = I.totals; panel.classList.add('dark');
  $('#totalbytes').textContent = fix(T.bytes / 1e9, 2) + ' GB';
  const body = h('div');
  const tabs = [['sets', '布景 ' + I.segs.length], ['cels', '人物画稿 ' + fmt(I.celsTotal)], ['type', '字幕 ' + I.titles.length + ' 行'], ['cam', '机位 ' + fmt(N)],
    ['prog', '美术和修订程序 ' + (I.program.patches.length + I.program.legacy.length + I.program.finish.length)], ['size', '数据体积']];
  let tab = 'sets';
  panel.append(h('div', { class: 'bar' }, seg(tabs, tab, k => { tab = k; render(); }, '资产类别')), body);
  const KN = { parallax: ['parallax 网格', '规则网格，另带 11 × 7 个视差控制点'], silk: ['silk 网格', '规则网格'], linen: ['linen 网格', '规则网格'], mesh: ['三角面布景', '不规则三角网格，第一阶段沿用'] };
  const dl = rows => h('dl', null, rows.flatMap(([a, b]) => [h('dt', { text: a }), h('dd', { text: b })]));
  const jump = f => h('div', { class: 'ctrl' }, h('button', { type: 'button', class: 'link', text: '在逐帧对照里看第 ' + f + ' 帧', onclick: () => openFrame(f) }));

  function sheet(file, cols, rows, n, ratio, onpick, first, gcols) {
    const box = h('div', { class: 'sheet', style: { gridTemplateColumns: 'repeat(' + (gcols || cols) + ',1fr)' } });
    for (let i = 0; i < n; i++) {
      const b = h('button', { type: 'button', 'aria-label': '第 ' + (i + 1) + ' 个', style: { aspectRatio: ratio, backgroundImage: 'url(' + G + 'assets/' + file + ')', backgroundSize: cols * 100 + '% ' + rows * 100 + '%',
        backgroundPosition: (cols > 1 ? (i % cols) / (cols - 1) * 100 : 0) + '% ' + (rows > 1 ? Math.floor(i / cols) / (rows - 1) * 100 : 0) + '%' } });
      const sel = () => { const o = box.querySelector('.on'); if (o) o.classList.remove('on'); b.classList.add('on'); onpick(i); };
      b.addEventListener('pointerenter', sel); b.addEventListener('focus', sel);
      box.append(b);
    }
    requestAnimationFrame(() => { if (box.children[first || 0]) { box.children[first || 0].classList.add('on'); onpick(first || 0); } });
    return box;
  }
  function preview(file, cols, rows, i, ratio) {
    return h('div', { class: 'preview', style: { aspectRatio: ratio, backgroundImage: 'url(' + G + 'assets/' + file + ')', backgroundSize: cols * 100 + '% ' + rows * 100 + '%',
      backgroundPosition: (cols > 1 ? (i % cols) / (cols - 1) * 100 : 0) + '% ' + (rows > 1 ? Math.floor(i / cols) / (rows - 1) * 100 : 0) + '%' } });
  }

  function render() {
    body.replaceChildren(); hideTip();
    if (tab === 'sets') {
      const cols = I.sheet.cols, rows = Math.ceil(I.segs.length / cols), side = h('div', { class: 'side' });
      let filter = 'all';
      const grid = sheet('sets.jpg', cols, rows, I.segs.length, '16 / 9', i => {
        const g = I.segs[i];
        side.replaceChildren(preview('sets.jpg', cols, rows, i, '16 / 9'), h('h3', { text: '布景 ' + g[0] }),
          dl([['用在', '第 ' + g[1] + '–' + (g[2] - 1) + ' 帧'], ['类型', KN[g[3]][0]], ['顶点', fmt(g[4])], ['人物画稿', g[5] + ' 张'], ['数据', fix(g[8] / 1e6, 2) + ' MB']]), jump(g[1]));
      }, 16, 21);
      grid.addEventListener('click', e => { const i = [...grid.children].indexOf(e.target); if (i >= 0) openFrame(I.segs[i][1]); });
      const kinds = [['all', '全部 ' + I.segs.length]].concat(['parallax', 'silk', 'linen', 'mesh'].map(k => [k, KN[k][0] + ' ' + I.kinds[k].n]));
      const pickKind = k => { filter = k; [...grid.children].forEach((b, i) => b.classList.toggle('dim', k !== 'all' && I.segs[i][3] !== k)); };
      body.append(h('div', { class: 'bar' }, seg(kinds, filter, pickKind, '布景类型'), h('span', { class: 'grow' }),
        h('span', { class: 'lab', text: '共 ' + fmt(T.vertices) + ' 个顶点；每张图是布景单独渲染的样子，点一下跳到那一段' })),
        h('div', { class: 'sheetwrap' }, grid, side));
    } else if (tab === 'cels') {
      const cols = I.celsGrid.cols, n = I.celsSheet.length, rows = Math.ceil(n / cols), side = h('div', { class: 'side' });
      const grid = sheet('cels.jpg', cols, rows, n, '1 / 1', i => {
        const c = I.celsSheet[i];
        side.replaceChildren(preview('cels.jpg', cols, rows, i, '1 / 1'), h('h3', { text: '画稿，布景 ' + c.id }),
          dl([['用在', c.end - c.start > 1 ? '第 ' + c.start + '–' + (c.end - 1) + ' 帧' : '第 ' + c.start + ' 帧'], ['矢量点', fmt(c.points)]]), jump(c.start));
      }, 7);
      grid.addEventListener('click', e => { const i = [...grid.children].indexOf(e.target); if (i >= 0) openFrame(I.celsSheet[i].start); });
      body.append(h('div', { class: 'bar' }, h('span', { class: 'lab', text: fmt(I.celsTotal) + ' 张矢量画稿，共 ' + fmt(T.points) + ' 个点，这里抽了 ' + n + ' 张。门厅、坡道、外景等镜头的人物另由 ' + I.program.patches.length + ' 个美术模块按帧号画出，不在这个数里。' })),
        h('div', { class: 'sheetwrap' }, grid, side));
    } else if (tab === 'type') {
      const cols = I.titlesGrid.cols, n = I.titles.length, rows = Math.ceil(n / cols), side = h('div', { class: 'side' });
      const grid = sheet('titles.jpg', cols, rows, n, '10 / 1', i => {
        const c = I.titles[i];
        side.replaceChildren(preview('titles.jpg', cols, rows, i, '10 / 1'), h('h3', { text: '第 ' + (i + 1) + ' 行' }),
          dl([['出现', '第 ' + c.start + '–' + (c.end - 1) + ' 帧'], ['时间', tc(c.start) + ' – ' + tc(c.end)], ['矢量点', fmt(c.points)]]), jump(c.start));
      }, 2);
      grid.addEventListener('click', e => { const i = [...grid.children].indexOf(e.target); if (i >= 0) openFrame(I.titles[i].start); });
      body.append(h('div', { class: 'bar' }, h('span', { class: 'lab', text: '日中字幕 ' + n / 2 + ' 组、' + n + ' 行，每行是一组矢量字形轮廓，共 ' + fmt(T.titlePoints) + ' 个点。片名、气泡和实景里的小字另画。' })),
        h('div', { class: 'sheetwrap' }, grid, side));
    } else if (tab === 'cam') camera();
    else if (tab === 'prog') program();
    else sizes();
  }

  function camera() {
    const wrap = h('div', { class: 'tl', style: { background: 'transparent' } }), cv = h('canvas'), hov = h('div', { class: 'hover', style: { background: '#fff' } });
    wrap.append(cv, hov);
    body.append(h('div', { class: 'bar' }, h('span', { class: 'lab', text: '每一帧都有自己的机位。上：相邻两帧之间画面中心移动了多少（px，按 960 宽）；下：缩放。超过 8 px 的画到顶；换镜头时的跳变不算。' })), wrap);
    const GUT = 64, PR = 14, sp = I.cam.speed, sc = I.cam.scale;
    let W = 0;
    const X = f => GUT + f / N * (W - GUT - PR);
    function draw() {
      const [c, w, hh] = fitCanvas(cv, 300); W = w; c.clearRect(0, 0, w, hh);
      c.font = '12px ' + FONT; c.textBaseline = 'middle';
      const n = w - GUT - PR, rowsDef = [[sp, 16, 120, 0, 8, [0, 4, 8], '位移 px'], [sc, 168, 100, 0.94, 1.08, [0.95, 1, 1.05], '缩放']];
      for (const [arr, y0, hgt, lo, hi, ticks, name] of rowsDef) {
        const Y = v => y0 + hgt - (clamp(v, lo, hi) - lo) / (hi - lo) * hgt;
        c.fillStyle = '#9aa6c2'; c.textAlign = 'right';
        for (const t of ticks) { c.fillText(String(t), GUT - 8, Y(t)); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(GUT, Math.round(Y(t)), n, 1); c.fillStyle = '#9aa6c2'; }
        c.textAlign = 'left'; c.fillText(name, 4, y0 - 6);
        c.fillStyle = '#338ced';
        for (let i = 0; i < n; i++) {
          const f0 = Math.floor(i / n * N), f1 = Math.max(f0 + 1, Math.floor((i + 1) / n * N)); let lo2 = 1e9, hi2 = -1e9;
          for (let f = f0; f < f1; f++) { lo2 = Math.min(lo2, arr[f]); hi2 = Math.max(hi2, arr[f]); }
          if (arr === sp) { const y = Y(hi2); c.fillRect(GUT + i, y, 1, y0 + hgt - y); }
          else { const a = Y(hi2), b = Y(lo2); c.fillRect(GUT + i, a - 0.75, 1, Math.max(1.5, b - a + 1.5)); }
        }
      }
      c.fillStyle = '#9aa6c2'; c.textAlign = 'center'; c.textBaseline = 'top';
      for (let m = 0; m <= 4; m++) c.fillText(m + ':00', X(m * 1800), 280);
    }
    draw(); redraws.push(() => { if (cv.isConnected) draw(); });
    const at = e => { const r = cv.getBoundingClientRect(); return clamp(Math.floor((e.clientX - r.left - GUT) / (W - GUT - PR) * N), 0, N - 1); };
    wrap.addEventListener('pointermove', e => { const f = at(e); hov.style.display = 'block'; hov.style.left = X(f) + 'px';
      showTip(e, [tl('第 ' + fmt(f) + ' 帧　' + tc(f)), tv('#338ced', fix(sp[f], 2) + ' px', '比上一帧的位移'), tv('#338ced', fix(sc[f], 4), '缩放')]); });
    wrap.addEventListener('pointerleave', () => { hov.style.display = 'none'; hideTip(); });
    wrap.addEventListener('click', e => openFrame(at(e)));
  }

  function program() {
    const AREA = { opening: '开头', hall: '门厅', street: '坡道', stairs: '楼梯', heads: '头部特写', outside: '外景', dance: '舞蹈' };
    const groups = [['美术模块：按帧号画人物和遮挡', I.program.patches, 17, x => AREA[x.name] || x.name], ['第一阶段的修订', I.program.legacy, 6, x => x.name], ['第二阶段的修订，按加入的先后从上到下', I.program.finish, 3, x => '#' + x.num + ' ' + x.name]];
    const wrap = h('div', { class: 'tl', style: { background: 'transparent' } }), cv = h('canvas'), hov = h('div', { class: 'hover', style: { background: '#fff' } });
    wrap.append(cv, hov);
    body.append(h('div', { class: 'bar' }, h('span', { class: 'lab', text: '每一行是一个程序，横条是它生效的帧段。第二阶段的 ' + I.program.finish.length + ' 个修订各自只改几个镜头，叠在第一阶段的画面上。' })), wrap);
    const GUT = 76, PR = 14, rows = [];
    let y = 26;
    for (const [title, list, pitch, name] of groups) { const y0 = y; list.forEach((x, i) => rows.push({ y: y0 + i * pitch, h: pitch, x, label: name(x), first: i === 0 ? title : null })); y = y0 + list.length * pitch + 30; }
    const H = y - 6;
    let W = 0;
    const X = f => GUT + f / N * (W - GUT - PR);
    function draw() {
      const [c, w] = fitCanvas(cv, H); W = w; c.clearRect(0, 0, w, H); c.font = '12px ' + FONT;
      for (const r of rows) {
        if (r.first) { c.fillStyle = '#e9eef8'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(r.first, GUT, r.y - 8); }
        if (r.h >= 12) { c.fillStyle = '#9aa6c2'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(r.label, GUT - 8, r.y + (r.h - 5) / 2); }
        c.fillStyle = r.h >= 12 ? '#338ced' : '#8fc1f6';
        for (const [a, b] of r.x.spans) c.fillRect(X(a), r.y, Math.max(1, X(b) - X(a)), r.h >= 12 ? r.h - 5 : r.h - 1);
      }
      c.fillStyle = 'rgba(255,255,255,.12)';
      for (const x of D.cuts) c.fillRect(Math.round(X(x)), H - 22, 1, 6);
      c.fillStyle = '#9aa6c2'; c.textAlign = 'center'; c.textBaseline = 'top';
      for (let m = 0; m <= 4; m++) c.fillText(m + ':00', X(m * 1800), H - 14);
    }
    draw(); redraws.push(() => { if (cv.isConnected) draw(); });
    const at = e => { const r = cv.getBoundingClientRect(); return [clamp(Math.floor((e.clientX - r.left - GUT) / (W - GUT - PR) * N), 0, N - 1), e.clientY - r.top]; };
    wrap.addEventListener('pointermove', e => {
      const [f, yy] = at(e), r = rows.find(q => yy >= q.y && yy < q.y + q.h);
      hov.style.display = 'block'; hov.style.left = X(f) + 'px';
      const kids = [tl('第 ' + fmt(f) + ' 帧　' + tc(f))];
      if (r) { const on = r.x.spans.some(([a, b]) => f >= a && f < b); kids.push(tv(null, r.label, '共 ' + fmt(r.x.frames) + ' 帧，' + r.x.spans.length + ' 段' + (on ? '，这一帧生效' : ''))); }
      const live = rows.filter(q => q.x.spans.some(([a, b]) => f >= a && f < b)).length; kids.push(tl('这一帧共有 ' + live + ' 个程序生效', 'dimt'));
      showTip(e, kids);
    });
    wrap.addEventListener('pointerleave', () => { hov.style.display = 'none'; hideTip(); });
    wrap.addEventListener('click', e => openFrame(at(e)[0]));
  }

  function sizes() {
    const WHAT = { 'bricks.npz': ['规则网格的顶点颜色', '370 段'], 'stage.npz': ['网格的几何、颜料和颗粒', '420 段'], 'scene.json': ['机位、照度、矢量画稿和镜头设置', '420 段'],
      art: ['美术模块和它们的画稿数据', ''], finish: ['第二阶段的修订程序', ''], type: ['字幕字形', '66 行'], 'index.json': ['分段表和时间标', ''], 'release-program.json': ['每个程序在哪些帧生效', ''], 'parallax.json': ['视差设置', ''] };
    const rows = Object.entries(I.sizes).sort((a, b) => b[1] - a[1]), max = rows[0][1];
    const grid = h('div', { class: 'sizes' });
    for (const [k, v] of rows) {
      const w = WHAT[k] || [k, ''];
      grid.append(h('div', null, w[0], h('small', { text: k + (w[1] ? '，' + w[1] : ''), style: { color: '#9aa6c2' } })),
        h('div', { class: 'track' }, h('div', { class: 'fill', style: { width: (v / max * 100) + '%', background: '#338ced' }, title: fmt(v) + ' 字节' })),
        h('div', { text: v >= 1e6 ? fix(v / 1e6, 1) + ' MB' : fix(v / 1e3, 1) + ' KB', style: { textAlign: 'right' } }));
    }
    body.append(h('div', { class: 'bar' }, h('span', { class: 'lab', text: 'scenes/v101 里重新生成全片要用的数据，共 ' + fix(T.bytes / 1e9, 2) + ' GB。最大的一块是网格的顶点颜色。' })), h('div', { class: 'pad' }, grid));
  }
  render();
})();

/* ------------------------------------------------------------------ timeline under the player */
(function () {
  const host = $('#tlpanel');
  const M = {
    iou: { name: '人物 IoU', div: 1000, lo: 0, hi: 1, ticks: [0, 0.4, 0.8, 1], th: 0.8, bad: v => v < 0.8, d: 3, rule: '要求每帧 ≥ 0.80' },
    ssim: { name: 'SSIM', div: 1000, lo: 0.6, hi: 1, ticks: [0.6, 0.7, 0.85, 1], th: 0.85, bad: v => v < 0.85, d: 3, rule: '要求每帧 ≥ 0.85' },
    de: { name: '色差 ΔE00', div: 100, lo: 0, hi: 12, ticks: [0, 3, 6, 12], th: 6, bad: v => v > 6, d: 2, rule: '要求每帧 ≤ 6' },
  };
  let metric = 'iou', zoom = 'all', view = [0, N], W = 0, lastShot = -1;
  const C101 = '#257de0', C20 = '#f47230', INK = '#14152b', INK2 = '#51566d', INK3 = '#868ca1', BAD = '#dc3c3d', OKC = '#bfe3c5';
  const GUT = 138, PR = 16;
  const R = { bar: [10, 22], cuts: [42, 12], s20: [66, 10], s101: [82, 10], chart: [116, 150], r20: [282, 8], r101: [296, 8], dref: [322, 8], dmiss: [336, 8], dext: [350, 8], text: [376, 10] }, H = 418;
  const cv = h('canvas'), head = h('div', { class: 'head' }), hov = h('div', { class: 'hover' }), wrap = h('div', { class: 'tl' }, cv, head, hov);
  const ok = () => h('span', { class: 'st ok', html: ICON.ok }), no = () => h('span', { class: 'st no', html: ICON.no });
  host.append(h('div', { class: 'bar' },
    seg([['iou', '人物 IoU'], ['ssim', 'SSIM'], ['de', '色差 ΔE']], metric, k => { metric = k; draw(); }, '读数'),
    seg([['all', '全片'], ['shot', '当前镜头']], zoom, k => { zoom = k; lastShot = -1; follow(Player.frame, true); }, '时间范围'),
    h('span', { class: 'grow' }),
    h('div', { class: 'legend' }, h('span', null, h('i', { class: 'ln', style: { borderColor: C101 } }), 'V101'), h('span', null, h('i', { class: 'ln', style: { borderColor: C20 } }), 'V20'),
      h('span', null, h('i', { class: 'dash' }), '门槛'), h('span', null, h('i', { style: { background: BAD } }), no(), '未过的镜头'), h('span', null, h('i', { style: { background: OKC } }), ok(), '通过的镜头'))),
    wrap,
    h('div', { class: 'pad', style: { paddingTop: '8px' } }, h('p', { class: 'note', style: { margin: 0 }, text: '全片视图里曲线的每一点是几帧的平均，曲线下面的两行细条标出其中有没有不合格的帧；切到「当前镜头」后是逐帧的值。' })));
  const bar = new Image(); bar.src = G + 'bar-ref.jpg'; bar.onload = () => draw();
  const X = f => GUT + (f - view[0]) / (view[1] - view[0]) * (W - GUT - PR);

  function draw() {
    const [c, w] = fitCanvas(cv, H); W = w; const n = w - GUT - PR, [a, b] = view, m = M[metric];
    c.clearRect(0, 0, w, H); c.font = '12px ' + FONT; c.textBaseline = 'middle';
    const label = (t, r, col) => { c.fillStyle = col || INK2; c.textAlign = 'left'; c.fillText(t, 10, r[0] + r[1] / 2); };
    c.save(); c.beginPath(); c.rect(GUT, 0, n, H); c.clip();
    if (bar.complete && bar.naturalWidth) c.drawImage(bar, a / N * bar.naturalWidth, 0, (b - a) / N * bar.naturalWidth, bar.naturalHeight, GUT, R.bar[0], n, R.bar[1]);
    c.fillStyle = INK;
    for (const x of D.cuts) if (x >= a && x <= b) c.fillRect(Math.round(X(x)), R.cuts[0], 1, R.cuts[1]);
    for (const sh of SH) {
      if (sh[1] < a || sh[0] > b) continue;
      const x0 = X(sh[0]), ww = Math.max(1, X(sh[1]) - x0 - 1);
      c.fillStyle = sh[11] ? OKC : BAD; c.fillRect(x0, R.s20[0], ww, R.s20[1]);
      c.fillStyle = sh[4] ? OKC : BAD; c.fillRect(x0, R.s101[0], ww, R.s101[1]);
    }
    // chart
    const [y0, hh] = R.chart, Y = v => y0 + hh - (clamp(v, m.lo, m.hi) - m.lo) / (m.hi - m.lo) * hh;
    c.fillStyle = '#e9ecf2'; for (const t of m.ticks) c.fillRect(GUT, Math.round(Y(t)), n, 1);
    c.strokeStyle = INK2; c.lineWidth = 1.2; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(GUT, Y(m.th)); c.lineTo(GUT + n, Y(m.th)); c.stroke(); c.setLineDash([]);
    const thText = '门槛 ' + m.th, thW = c.measureText(thText).width + 10, below = metric !== 'de';
    const fpp = (b - a) / n;
    for (const [arr, col, rug] of [[D.v20[metric], C20, R.r20], [D.v101[metric], C101, R.r101]]) {
      c.strokeStyle = col; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath();
      let pen = false;
      if (fpp > 1) {
        for (let i = 0; i < n; i++) {
          const f0 = Math.max(0, Math.floor(a + i * fpp)), f1 = Math.min(N, Math.max(f0 + 1, Math.floor(a + (i + 1) * fpp)));
          let sum = 0, cnt = 0, bad = false;
          for (let f = f0; f < f1; f++) { const v = arr[f] / m.div; sum += v; cnt++; if (m.bad(v)) bad = true; }
          if (!cnt) continue;
          const y = Y(sum / cnt); if (pen) c.lineTo(GUT + i + 0.5, y); else { c.moveTo(GUT + i + 0.5, y); pen = true; }
          if (bad) { c.fillStyle = col; c.fillRect(GUT + i, rug[0], 1, rug[1]); }
        }
      } else {
        for (let f = Math.max(0, Math.floor(a)); f < Math.min(N, Math.ceil(b)); f++) {
          const v = arr[f] / m.div, x = X(f + 0.5), y = Y(v);
          if (pen) c.lineTo(x, y); else { c.moveTo(x, y); pen = true; }
          if (m.bad(v)) { c.fillStyle = col; c.fillRect(X(f), rug[0], Math.max(1, X(f + 1) - X(f) - 0.5), rug[1]); }
        }
      }
      c.stroke();
    }
    const tick = (list, r, col) => { c.fillStyle = col; for (const x of list) if (x >= a && x <= b) c.fillRect(Math.round(X(x + 0.5)), r[0], Math.max(1, Math.min(3, 1 / fpp)), r[1]); };
    tick(D.drawings.ref, R.dref, '#c3c8d6'); tick(D.drawings.missing, R.dmiss, INK); tick(D.drawings.extra, R.dext, INK);
    for (const [f, dice, bad] of D.text) if (f >= a && f <= b) { c.fillStyle = bad ? BAD : INK3; c.fillRect(Math.round(X(f + 0.5)) - 1, R.text[0], 2, R.text[1]); }
    c.restore();
    // labels in the gutter
    c.fillStyle = 'rgba(255,255,255,.88)'; c.fillRect(GUT + n - thW - 2, Y(m.th) + (below ? 4 : -20), thW, 16);
    c.fillStyle = INK2; c.textAlign = 'right'; c.fillText(thText, GUT + n - 7, Y(m.th) + (below ? 12 : -12));
    label('原片色带', R.bar); label('切点 ' + D.cuts.length, R.cuts); label('人物项 V20', R.s20); label('人物项 V101', R.s101);
    c.fillStyle = INK; c.textAlign = 'left'; c.fillText(m.name, 10, y0 + 8); c.fillStyle = INK2; c.fillText('逐帧', 10, y0 + 26);
    c.textAlign = 'right'; for (const t of m.ticks) c.fillText(String(t), GUT - 8, Y(t));
    label('不合格帧 V20', R.r20); label('不合格帧 V101', R.r101);
    label('原片换画 ' + fmt(D.drawings.ref.length), R.dref, INK3); label('V101 漏 ' + D.drawings.missing.length, R.dmiss); label('V101 多 ' + D.drawings.extra.length, R.dext);
    label('文字事件 ' + D.text.length, R.text);
    c.fillStyle = INK2; c.textAlign = 'center'; c.textBaseline = 'top';
    const span = b - a, stepF = span > 5400 ? 1800 : span > 1800 ? 600 : span > 600 ? 150 : span > 150 ? 30 : 10;
    for (let f = Math.ceil(a / stepF) * stepF; f <= b; f += stepF) c.fillText(span > 1800 ? tc(f).slice(0, -3) : '第 ' + f + ' 帧', X(f), H - 20);
    place(Player.frame);
  }
  function place(f) { const x = X(f + 0.5); head.style.display = f >= view[0] && f <= view[1] ? 'block' : 'none'; head.style.left = x + 'px'; }
  function follow(f, force) {
    if (zoom === 'shot') {
      const k = shotAt(f);
      if (k !== lastShot || force) { lastShot = k; const sh = SH[k], len = Math.max(40, sh[1] - sh[0]), pad = Math.round(len * 0.12); view = [Math.max(0, sh[0] - pad), Math.min(N, sh[0] + len + pad)]; draw(); return; }
    } else if (view[0] !== 0 || view[1] !== N || force) { view = [0, N]; draw(); return; }
    place(f);
  }
  Player.on(f => follow(f));
  draw(); redraws.push(draw);
  const at = e => { const r = cv.getBoundingClientRect(); return clamp(Math.floor(view[0] + (e.clientX - r.left - GUT) / (W - GUT - PR) * (view[1] - view[0])), 0, N - 1); };
  wrap.addEventListener('pointermove', e => {
    const f = at(e), k = shotAt(f), sh = SH[k], m = M[metric];
    hov.style.display = 'block'; hov.style.left = X(f + 0.5) + 'px';
    showTip(e, [tl('第 ' + fmt(f) + ' 帧　' + tc(f)), tv(C101, fix(D.v101[metric][f] / m.div, m.d), 'V101　' + m.name), tv(C20, fix(D.v20[metric][f] / m.div, m.d), 'V20'),
      tl(m.rule, 'dimt'), tl('镜头 ' + sid(k) + '：第 ' + sh[0] + '–' + (sh[1] - 1) + ' 帧，人物均值 ' + fix(sh[2], 3) + '，' + sh[6] + ' 帧低于 0.80，' + (sh[4] ? '通过' : '未过'), 'dimt')]);
  });
  wrap.addEventListener('pointerleave', () => { hov.style.display = 'none'; hideTip(); });
  wrap.addEventListener('click', e => Player.seek(at(e)));
})();

/* ------------------------------------------------------------------ sound */
(function () {
  const host = $('#soundpanel'), wv = D.wave, snd = D.sound, wrap = h('div', { class: 'tl', style: { cursor: 'default' } }), cv = h('canvas');
  wrap.append(cv);
  const C = '#257de0', GUT = 16, PR = 16;
  function draw() {
    const [c, w] = fitCanvas(cv, 214), n = w - GUT - PR, total = D.seconds, X = t => GUT + t / total * n, top = 30, bot = 182, mid = (top + bot) / 2, amp = (bot - top) / 2 - 4;
    c.clearRect(0, 0, w, 214); c.font = '12px ' + FONT;
    for (const win of snd.windows) {
      const x0 = X(win.start_sample / 48000), x1 = X(win.stop_sample / 48000);
      c.fillStyle = '#e2eff9'; c.fillRect(x0, top, x1 - x0, bot - top);
      c.fillStyle = '#14152b'; c.textBaseline = 'top'; c.textAlign = win.section === 'tail' ? 'right' : win.section === 'head' ? 'left' : 'center';
      const name = { head: '开头', middle: '中间', tail: '结尾' }[win.section];
      c.fillText(name + ' 12 秒：偏移 ' + win.lag_samples + ' 个采样', win.section === 'tail' ? x1 : win.section === 'head' ? x0 : (x0 + x1) / 2, 8);
    }
    const end = X(wv.seconds), per = (end - GUT) / wv.peak.length;
    for (let i = 0; i < wv.peak.length; i++) {
      const x = GUT + i * per, p = wv.peak[i] / 1000 * amp, r = wv.rms[i] / 1000 * amp;
      c.fillStyle = 'rgba(37,125,224,.35)'; c.fillRect(x, mid - p, Math.max(0.6, per - 0.3), p * 2 || 1);
      c.fillStyle = C; c.fillRect(x, mid - r, Math.max(0.6, per - 0.3), r * 2 || 1);
    }
    c.fillStyle = '#51566d'; c.fillRect(Math.round(end), top, 1, bot - top);
    c.textAlign = 'center'; c.textBaseline = 'top';
    for (let m = 0; m <= 4; m++) c.fillText(m + ':00', X(m * 60), 192);
  }
  const li = (big, text) => h('li', null, mark(true), h('b', { text: big }), h('span', { text }));
  host.append(
    h('div', { class: 'bar' }, h('div', { class: 'legend' }, h('span', null, h('i', { style: { background: 'rgba(37,125,224,.35)' } }), '峰值'), h('span', null, h('i', { style: { background: C } }), '均方根'),
      h('span', null, h('i', { style: { background: '#e2eff9', border: '1px solid #b9d6ee' } }), '测偏移的三段'))),
    wrap,
    h('ul', { class: 'checks' },
      li('11,355 / 11,355', 'AAC 压缩包的内容、顺序和时间戳逐包相同'),
      li(fmt(snd.mismatch_samples), '每声道 ' + fmt(snd.compared_range_samples[1]) + ' 个解码采样里不一样的个数'),
      li(fix(snd.correlation, 8), '全长波形的相关系数，要求不低于 0.99'),
      li(snd.windows.map(x => x.lag_samples).join('　'), '开头、中间、结尾的偏移（采样），要求不超过 1 毫秒')),
    h('div', { class: 'pad' }, h('p', { class: 'note', style: { margin: 0 }, text: '波形最右的竖线是音轨结束的位置：画面比声音长 0.93 秒，原片本来就是这样，没有补静音。反过来把音轨挪 10 毫秒去测，验片器在三段都量出 10 毫秒，判不通过。' })));
  draw(); redraws.push(draw);
})();

/* ------------------------------------------------------------------ acceptance table */
(function () {
  const a = D.sum101, b = D.sum20, host = $('#acceptpanel');
  const go = (f, t) => h('button', { type: 'button', class: 'link', text: t || '看第 ' + f + ' 帧', onclick: () => openFrame(f) });
  const worst = D.fails[0];
  const rows = [
    ['文件规格', '3840 × 2160，帧率、帧数和时长与原片相同，能完整解码', [b.file, '规格相符'], [a.file, '7,295 帧全部解出，时间戳不符 0 帧'], null],
    ['声音', '互相关峰值在零偏移，误差不超过 1 毫秒；全长相关系数不低于 0.99', [b.sound, '偏移 ' + b.sound_lags.join('、') + ' 采样'], [a.sound, '偏移 ' + a.sound_lags.join('、') + ' 采样，相关系数 1'], null],
    ['切点', '原片的每个切点落在成片的同一帧，成片没有多出来的切点', [b.cuts.passed, b.cuts.cand + ' 对 ' + b.cuts.ref + '，漏 ' + b.cuts.missing + '、多 ' + b.cuts.extra], [a.cuts.passed, a.cuts.cand + ' 对 ' + a.cuts.ref + '，漏 0、多 0'], null],
    ['相机与换画', '任何一帧的位移和缩放偏差不超过画宽的 1 %（9.6 px）；人物换画的帧误差不超过 1 帧',
      [b.motion, '相机超限 ' + b.camera.failed + ' 帧，最大 ' + fix(b.camera.max, 1) + ' px；换画漏 ' + b.drawings.missing + '、多 ' + b.drawings.extra],
      [a.motion, '相机超限 0 帧，最大 ' + fix(a.camera.max, 2) + ' px；换画漏 ' + a.drawings.missing + '、多 ' + a.drawings.extra], go(2800, '看相机偏差最大的第 2800 帧')],
    ['人物', '人物遮罩和原片的交并比：每个镜头平均不低于 0.90，任何一帧不低于 0.80',
      [b.figure.passed, b.figure.failed_shots + ' / ' + b.figure.shots + ' 镜不合格，' + fmt(b.figure.failed_frames) + ' 帧低于 0.80，全片均值 ' + fix(b.figure.mean, 3)],
      [a.figure.passed, a.figure.failed_shots + ' / ' + a.figure.shots + ' 镜不合格，' + fmt(a.figure.failed_frames) + ' 帧低于 0.80，全片均值 ' + fix(a.figure.mean, 3)], go(worst.frame, '看低分帧最多的镜头')],
    ['构图与影调', '缩到 160 × 90 后每一帧 SSIM 不低于 0.85，平均色差 ΔE2000 不超过 6',
      [b.color.passed, b.color.failed + ' 帧超限，SSIM 最低 ' + fix(b.color.min_ssim, 3) + '，色差最高 ' + fix(b.color.max_de, 2)],
      [a.color.passed, '0 帧超限，SSIM 最低 ' + fix(a.color.min_ssim, 3) + '，色差最高 ' + fix(a.color.max_de, 2)], go(2921, '看 SSIM 最低的第 2921 帧')],
    ['文字', '画面里的文字，内容、位置、出现和消失的帧与原片一致，误差不超过 1 帧',
      [b.text.passed, '笔迹报警 ' + b.text.issues.inspect_glyphs + '，时间 ' + (b.text.issues.timing || 0) + '，位置 ' + (b.text.issues.position || 0) + '；未配对 ' + (b.text.missing + b.text.extra)],
      [a.text.passed, '笔迹报警 ' + a.text.issues.inspect_glyphs + '，时间 0，位置 0；未配对 ' + (a.text.missing + a.text.extra)], go(1985, '看笔迹差得最多的第 1985 帧附近')],
    ['盲测', '没参与制作的 subagent 看 60 对画面指出哪张是原片，同一版连续两轮都不超过 36 / 60',
      [b.blind.passed, '第 6 轮 60 / 60'], [a.blind.passed, '第 11 轮 60 / 60'], null],
  ];
  const tb = h('tbody');
  rows.forEach((r, i) => tb.append(h('tr', null, h('td', { class: 'c', text: i + 1 }),
    h('td', null, h('div', { style: { fontWeight: '600' }, text: r[0] }), h('div', { class: 'req', text: r[1] })),
    h('td', null, status(r[2][0]), h('div', { class: 'req', text: r[2][1] })),
    h('td', null, status(r[3][0]), h('div', { class: 'req', style: { color: 'var(--ink)' }, text: r[3][1] }), r[4] ? h('div', { style: { marginTop: '4px', fontSize: '13.5px' } }, r[4]) : null))));
  host.append(h('div', { class: 'tablescroll' }, h('table', null, h('thead', null, h('tr', null, h('th', { class: 'c', text: '项' }), h('th', { text: '要求' }), h('th', { text: 'V20（第一阶段成片）' }), h('th', { text: 'V101（交付）' }))), tb)));
})();

/* ------------------------------------------------------------------ failing shots */
(function () {
  const host = $('#failpanel'), F = D.fails; let i = 0, mk = 'mask';
  const row = h('div', { class: 'failrow' }), info = h('div', { class: 'pad', style: { fontSize: '14.5px' } }), picks = h('div', { class: 'failpick', role: 'group', 'aria-label': '镜头' });
  F.forEach((f, k) => picks.append(h('button', { type: 'button', 'aria-pressed': k === 0, onclick: () => { i = k; [...picks.children].forEach((b, j) => b.setAttribute('aria-pressed', j === k)); render(); } },
    '镜头 ' + sid(f.shot), h('small', { text: f.low + ' 帧低分' }))));
  host.append(h('div', { class: 'bar' }, picks, h('span', { class: 'grow' }), seg([['mask', '遮罩：V101'], ['mask20', '遮罩：V20']], mk, k => { mk = k; render(); }, '遮罩版本')), row, info);
  function render() {
    const f = F[i], sh = SH[f.shot], fig = (file, cap) => h('figure', null, h('img', { src: G + 'fail-' + f.shot + '-' + file, alt: cap, loading: 'lazy' }), h('figcaption', { text: cap }));
    row.replaceChildren(fig('ref.jpg', '原片'), fig('v20.jpg', 'V20'), fig('v101.jpg', 'V101'), fig(mk + '.png', mk === 'mask' ? '人物遮罩 V101 对原片' : '人物遮罩 V20 对原片'));
    info.replaceChildren(
      h('div', null, h('b', { text: '第 ' + f.frame + ' 帧' }), '，这一帧的人物 IoU：V20 ' + fix(f.iou_v20, 3) + '，V101 ' + fix(f.iou_v101, 3) + '。镜头是第 ' + f.start + '–' + (f.end - 1) + ' 帧，V101 的均值 ' + fix(sh[2], 3) + '（V20 ' + fix(sh[12], 3) + '，要求 0.90），' + f.low + ' 帧低于 0.80，换画漏 ' + sh[7] + '、多 ' + sh[8] + '。　',
        h('button', { type: 'button', class: 'link', text: '在逐帧对照里看', onclick: () => openFrame(f.frame) })),
      h('div', { style: { marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '6px 18px', alignItems: 'center' } }, maskLegend(), h('span', { style: { color: 'var(--onnight2)', fontSize: '13px' }, text: MASKNOTE })));
  }
  render();
})();

/* ------------------------------------------------------------------ verifier self-test */
(function () {
  const c = D.controls, host = $('#controlpanel'), ITEMS = ['文件', '声音', '切点', '运动', '人物', '影调', '文字', '盲测'], keys = ['1_file', '2_sound', '3_cuts', '4_motion', '5_figure', '6_color', '7_text', '8_blind'];
  const sn = c.scale_numbers;
  const rows = [
    ['原片对原片', '八项全过', keys.map(k => c.identity[k]), '8 / 8', Object.values(c.identity).every(Boolean)],
    ['原片只放大到 3840 × 2160 再编码', '前七项全过', keys.map(k => k === '8_blind' ? null : c.scale[k]), '7 / 7。相机偏差最大 ' + fix(sn.cam_max, 2) + ' px，人物 IoU 最低 ' + fix(sn.min_iou, 3) + '，SSIM 最低 ' + fix(sn.min_ssim, 4) + '，色差最高 ' + fix(sn.max_de, 2), Object.values(c.scale).every(Boolean)],
    ['画面整体错开一帧', '判不通过', keys.map(k => k === '3_cuts' ? false : null), '切点漏 ' + c.delay.missing + ' 个、多 ' + c.delay.extra + ' 个', c.delay.rejected],
    ['音轨挪 10 毫秒', '判不通过', keys.map(k => k === '2_sound' ? false : null), '开头、中间、结尾各量出 ' + c.audio.lags_ms.map(x => fix(x, 0)).join('、') + ' 毫秒', c.audio.rejected],
    ['换掉第 ' + c.swap.bounds[0] + '–' + (c.swap.bounds[1] - 1) + ' 帧这一镜', '判不通过', keys.map(k => k === '3_cuts' ? false : null), '漏掉第 ' + c.swap.missing.join('、') + ' 帧的切点', c.swap.rejected],
  ];
  const tb = h('tbody');
  for (const r of rows) tb.append(h('tr', null, h('td', null, h('div', { style: { fontWeight: '600' }, text: r[0] }), h('div', { class: 'req', text: '应该：' + r[1] })),
    r[2].map(v => h('td', { class: 'c' }, v == null ? h('span', { style: { color: 'var(--ink3)' }, text: '·' }) : mark(v))),
    h('td', null, h('div', { class: 'req', style: { color: 'var(--ink)' }, text: r[3] })), h('td', null, status(r[4], '符合', '不符合'))));
  host.append(h('div', { class: 'tablescroll' }, h('table', null, h('thead', null, h('tr', null, h('th', { text: '拿去测的输入' }), ITEMS.map((t, i) => h('th', { class: 'c', text: (i + 1) + ' ' + t })), h('th', { text: '实测' }), h('th', { text: '和预期' }))), tb)),
    h('div', { class: 'pad', style: { borderTop: '1px solid var(--rule2)' } }, h('p', { class: 'note', style: { margin: 0 }, text: '后三行只标出报出问题的那一项，其余各项没有单独记录。第二阶段修过第 3、4、5、7 项的检测方法，八项的门槛没有动。' })));
})();

/* ------------------------------------------------------------------ version readings */
(function () {
  const host = $('#versionpanel'), V = D.versions, n = V.length, C = '#257de0', INK2 = '#51566d';
  const name = v => v === 'p2base' ? 'V20' : 'V' + v.replace('uhd', '');
  const idx = v => V.findIndex(x => x.v === v), deliver = idx('uhd101');
  const defs = [
    { k: 'cam', t: '相机超限的帧', sub: '第 4 项，V30 起为 0' },
    { k: 'draw', t: '没对上的换画', sub: '第 4 项，漏加多', stop: D.stops['4'] },
    { k: 'tone', t: '构图或影调超限的帧', sub: '第 6 项，V24 起为 0' },
    { k: 'fig_shots', t: '人物不合格的镜头', sub: '第 5 项，共 279 镜', stop: D.stops['5'] },
    { k: 'fig', t: '人物低于 0.80 的帧', sub: '第 5 项', stop: D.stops['5'] },
    { k: 'txt', t: '文字报警和未配对', sub: '第 7 项', stop: D.stops['7'] },
  ];
  const W = 380, Hh = 170, L = 8, Rr = 44, Tt = 14, B = 26, X = i => L + i / (n - 1) * (W - L - Rr);
  const grid = h('div', { class: 'multi' }), hairs = [];
  for (const d of defs) {
    const vals = V.map(x => x[d.k]), max = Math.max(...vals), Y = v => Tt + (1 - v / (max || 1)) * (Hh - Tt - B);
    const sv = s('svg', { viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': d.t + '：从 ' + vals[0] + ' 到 ' + vals[n - 1] });
    sv.append(s('line', { x1: L, x2: W - Rr, y1: Y(0), y2: Y(0), stroke: '#c2c6d2' }));
    for (const lab of [0, 19, 39, 59, 83]) { const t = s('text', { x: X(lab), y: Hh - 8, 'text-anchor': lab === 0 ? 'start' : lab === 83 ? 'end' : 'middle' }); t.textContent = name(V[lab].v); sv.append(t); }
    if (d.stop) { const i = idx(d.stop); sv.append(s('line', { x1: X(i), x2: X(i), y1: Tt - 4, y2: Y(0), stroke: INK2, 'stroke-dasharray': '4 3' })); const t = s('text', { x: X(i) + (i > n - 12 ? -5 : 5), y: Y(0) - 7, 'text-anchor': i > n - 12 ? 'end' : 'start' }); t.textContent = name(d.stop) + ' 连续三版没改善'; sv.append(t); }
    sv.append(s('path', { d: vals.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(''), fill: 'none', stroke: C, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
    sv.append(s('circle', { cx: X(deliver), cy: Y(vals[deliver]), r: 4.5, fill: C, stroke: '#fff', 'stroke-width': 2 }));
    const t0 = s('text', { x: X(0) + 6, y: Y(vals[0]) + 4, style: 'fill:#14152b;font-weight:600' }); t0.textContent = fmt(vals[0]); sv.append(t0);
    const t1 = s('text', { x: W - Rr + 8, y: Y(vals[deliver]) + 4, style: 'fill:#14152b;font-weight:600' }); t1.textContent = fmt(vals[deliver]); sv.append(t1);
    const hair = s('line', { y1: Tt - 4, y2: Y(0), stroke: '#14152b', 'stroke-width': 1, visibility: 'hidden' }); sv.append(hair); hairs.push(hair);
    sv.addEventListener('pointermove', e => { const r = sv.getBoundingClientRect(), i = clamp(Math.round(((e.clientX - r.left) / r.width * W - L) / (W - L - Rr) * (n - 1)), 0, n - 1);
      hairs.forEach(q => { q.setAttribute('x1', X(i)); q.setAttribute('x2', X(i)); q.setAttribute('visibility', 'visible'); });
      showTip(e, [tl(name(V[i].v) + (i === deliver ? '（交付）' : i === 0 ? '（第一阶段成片）' : ''))].concat(defs.map(q => tv(q === d ? C : null, fmt(V[i][q.k]), q.t)))); });
    sv.addEventListener('pointerleave', () => { hairs.forEach(q => q.setAttribute('visibility', 'hidden')); hideTip(); });
    grid.append(h('div', null, h('h3', { text: d.t }), h('p', { text: d.sub }), sv));
  }
  // blind test rounds
  const Bl = D.blind, bw = 380, bh = 170, bx = i => 26 + i / (Bl.length - 1) * (bw - 26 - 60), by = v => 14 + (1 - v / 60) * (bh - 14 - 26);
  const tested = {}; V.forEach(x => { if (x.blind) tested[Number(x.blind.split('@')[0])] = name(x.v); });
  const sv = s('svg', { viewBox: '0 0 ' + bw + ' ' + bh, role: 'img', 'aria-label': '盲测各轮的正确数' });
  sv.append(s('line', { x1: 26, x2: bw - 60, y1: by(0), y2: by(0), stroke: '#c2c6d2' }), s('line', { x1: 26, x2: bw - 60, y1: by(36), y2: by(36), stroke: INK2, 'stroke-dasharray': '5 4' }));
  for (const [v, t] of [[0, '0'], [36, '36'], [60, '60']]) { const e = s('text', { x: 20, y: by(v) + 4, 'text-anchor': 'end' }); e.textContent = t; sv.append(e); }
  const cap = s('text', { x: bw - 56, y: by(36) + 4 }); cap.textContent = '要求 ≤ 36'; sv.append(cap);
  Bl.forEach((r, i) => {
    const g = s('g', { tabindex: 0 }); g.append(s('circle', { cx: bx(i), cy: by(r.correct), r: 12, fill: 'transparent' }), s('circle', { cx: bx(i), cy: by(r.correct), r: 4.5, fill: C, stroke: '#fff', 'stroke-width': 2 }));
    const e = s('text', { x: bx(i), y: bh - 8, 'text-anchor': 'middle' }); e.textContent = r.round; sv.append(e);
    g.addEventListener('pointermove', ev => showTip(ev, [tl('第 ' + r.round + ' 轮' + (tested[r.round] ? '，测的是 ' + tested[r.round] : '')), tv(C, r.correct + ' / ' + r.count, '指对了原片')]));
    g.addEventListener('pointerleave', hideTip); sv.append(g);
  });
  grid.append(h('div', null, h('h3', { text: '盲测指对原片的次数' }), h('p', { text: '第 8 项，共 11 轮，每轮 60 对画面' }), sv),
    h('div', { style: { gridColumn: 'span 2' } }, h('h3', { text: '怎么读这些图' }),
      h('p', { style: { marginTop: '6px', lineHeight: '1.75', maxWidth: '44em' }, text: '横轴是版本，从第一阶段的成片 V20 到 V104；纵轴都从 0 起，数越小越好。圆点是交付的 V101，旁边的数字是它的读数，左边的数字是 V20 的。虚线是这一项连续三版没有改善、停止投入的那一版；人物一项一直做到 V104 才停，V102–V104 没有再变好。盲测 11 轮里每一轮都被认出 59 或 60 次。' })));
  host.append(grid);
})();
/* ------------------------------------------------------------------ how it was made: what flows from the original into the film */
(function () {
  const host = $('#flowpanel'); if (!host) return;
  const I = D.inv, T = I.totals, Pg = I.program, nprog = Pg.patches.length + Pg.legacy.length + Pg.finish.length;
  const wan = n => fix(n / 1e4, 1) + ' 万';
  const item = (src, title, text, take, hot, stack) => h('div', { class: 'item' + (src ? (stack ? ' stack' : '') : ' plain') },
    src ? h('div', { class: 'th', style: { backgroundImage: 'url(' + src + ')' } }) : null,
    h('div', null, h('b', null, title, take ? h('em', { class: 'take' + (hot ? ' hot' : ''), text: take }) : null), h('span', { text })));
  const link = (text, fn) => h('button', { type: 'button', class: 'link', text, onclick: fn });
  const to = id => () => document.getElementById(id).scrollIntoView({ behavior: 'smooth', block: 'start' });
  const col = (title, sub, kids, foot) => h('div', { class: 'col' }, h('h3', { text: title }), h('p', { class: 'colsub', text: sub }), kids, foot ? h('p', { class: 'foot' }, foot) : null);
  host.append(h('div', { class: 'flow' },
    col('原片', '只在制作时读', [
      item(G + 'shot-1330/film-ref.jpg', '画面', '852 × 480，每秒 30 帧，共 ' + fmt(N) + ' 帧', null, false, true),
      item(null, '声音', '一条 AAC 音轨'),
    ]),
    col('从原片量出来的数', '测量、反求相机、描线、取色', [
      item(null, '切点', '278 个切点，把全片切成 ' + I.segs.length + ' 个制作分段', '取时间'),
      item(null, '机位', '每帧一个 2 × 3 矩阵，共 ' + fmt(N) + ' 个；30 块布景每帧另有 11 × 7 个视差控制点', '取运动'),
      item(null, '明暗', '每帧一个 3 × 4 的颜色矩阵', '取明暗'),
      item(null, '布景颜色', '每段最多取 89 帧，按机位对齐、挡掉人物和文字后求平均，解出每个顶点的颜色', '取颜色', true),
      item(null, '人物', '把原片里的人物描成轮廓，简化成折线；阴影和色边写成参数', '取轮廓'),
      item(null, '字', '从同一行字的多帧里估出字形轮廓', '取轮廓'),
    ], [link('“取颜色”这一步算不算照抄', to('copy'))]),
    col('存下来的东西', 'scenes/v101，' + fix(T.bytes / 1e9, 2) + ' GB，渲染只读这些', [
      item(G + 'shot-1330/mesh-b.jpg', '布景网格', I.segs.length + ' 块，' + wan(T.vertices) + '个顶点颜色，没有贴图'),
      item(G + 'fig/1330/03.jpg', '人物画稿', fmt(T.drawings) + ' 张矢量画稿，' + wan(T.points) + '个点；另有 7 个美术模块按帧号直接画'),
      item(null, '字幕', I.titles.length + ' 行矢量字形，' + fmt(T.titlePoints) + ' 个点'),
      item(null, '程序', nprog + ' 个美术和修订程序，各在指定的帧号生效'),
    ], [link('看全部资产', to('assets'))]),
    col('渲染和成片', '一张 GPU，逐帧', [
      item(G + 'shot-1330/film-v101.jpg', '渲染', '布景投影 → 人物 → 遮挡 → 字幕 → 镜头和印刷处理 → 修订', null, false, true),
      item(null, '成片', '3840 × 2160，' + fmt(N) + ' 帧；原 AAC 流原样合入'),
      item(null, '验片', '8 项验收，第二阶段做了 84 版，交付 V101，通过 4 项'),
    ], [link('看一个镜头的机位和布景', () => openShot(1000, 1, 'set')), '　', link('看分层', () => openShot(1330, 2))])));
})();

/* ------------------------------------------------------------------ how a character is drawn */
(function () {
  const host = $('#figpanel'); if (!host || !D.fig || !D.fig.length) return;
  const NAME = { 1000: ['坡道上的近景', '美术模块按帧号画'], 1330: ['阳台上的人', '描线画稿'], 7170: ['楼梯间', '描线画稿'] };
  const S = { i: 0, k: 0, ref: false, pts: false, timer: 0 };
  const cur = () => D.fig[S.i], dir = () => G + 'fig/' + cur().frame + '/';
  const chip = c => h('i', { class: 'chip', style: { background: 'rgb(' + c.join(',') + ')' } });
  const picks = h('div', { class: 'shots' }), body = h('div', { class: 'stage' }), extra = h('div');
  D.fig.forEach((m, i) => {
    const [n, sub] = NAME[m.frame] || [m.id, ''];
    picks.append(h('button', { type: 'button', class: 'shotbtn', 'aria-pressed': i === 0, onclick: () => pick(i) },
      h('img', { src: G + 'fig/' + m.frame + '/ref.jpg', alt: '' }), h('span', null, n, h('small', { text: sub + '，第 ' + m.frame + ' 帧' }))));
  });
  host.append(h('div', { class: 'bar' }, picks), body, extra);
  function stop() { if (S.timer) { clearInterval(S.timer); S.timer = 0; } }
  function pick(i) {
    stop(); S.i = i; S.k = 0; S.ref = false; [...picks.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    cur().steps.forEach(st => { const im = new Image(); im.src = dir() + st.file; });
    render(); sheet();
  }
  function caption(m, st, k) {            // [title, nodes...]
    const paths = m.steps.filter(x => x.kind === 'path').length;
    switch (st.kind) {
      case 'set': return ['只有布景', m.frame === 1000 ? '人物还没画。右下那块暗色是布景上的补丁：人物一直挡着那里，原片里量不到背景。' : '人物还没画。'];
      case 'path': return ['第 ' + k + ' 笔，共 ' + paths + ' 笔', st.fill ? ['填色 ', chip(st.fill)] : '不填色', st.shade ? ['；斜线以下换成阴影色 ', chip(st.shade)] : '', '；描 ' + fix(st.width, 2) + ' px 的墨线 ', chip(st.edge), '，' + st.points + ' 个点。'];
      case 'ink': return ['墨线和墨块', st.shapes + ' 条闭合的墨迹一次填成深色，共 ' + fmt(st.points) + ' 个点。头发、五官和衣褶都在这里。'];
      case 'soft': return ['把边缘柔化', '整张画稿做一次 σ = ' + fix(st.blur, 2) + ' px 的模糊，线条不再是硬边。' + (st.cast ? '顶部再加一层天光的蓝。' : '')];
      case 'fringe': return ['贴到布景上', '贴的时候红、蓝两个通道各往两边错开不到 2 px，得到原片那种红青色边。'];
      case 'paper': return ['纸色的底', st.paths + ' 条闭合轮廓填成纸色 ', chip(st.color), '，' + st.points + ' 个点。'];
      case 'outline': return ['轮廓墨线', '沿同一条轮廓描 ' + fix(st.width, 2) + ' px 的线 ', chip(st.color), '。'];
      case 'wash': return ['色块', st.layers + ' 层平涂的色块。'];
      case 'blocks': return ['墨块', st.paths + ' 块填成墨色，共 ' + st.points + ' 个点：头发、眼睛、衣服上的黑。'];
      case 'lines': return ['细线', st.paths + ' 条不闭合的线，共 ' + st.points + ' 个点。'];
      case 'expose': return ['镜头和印刷处理', '整幅画面过一遍自写的光学配方：色边、柔焦、颗粒。'];
      case 'occlude': return ['前景遮挡', '把挡在人物前面的栏杆再画一遍，人物就到了栏杆后面。'];
      case 'final': return ['成片里的样子', '再经过后面的修订程序，就是交付的这一帧。'];
    }
    return [st.kind, ''];
  }
  function overlay(m) {
    const [l, t, b, d] = m.box, sc = m.basis / 960, sv = s('svg', { viewBox: (l / sc) + ' ' + (t / sc) + ' ' + ((b - l) / sc) + ' ' + ((d - t) / sc), preserveAspectRatio: 'none' });
    const r = (b - l) / sc / (m.vec ? 260 : 420), lines = [];
    if (m.vec) for (const v of m.vec) lines.push([v.pts, !!v.fill]);
    else {
      const det = D.detail.find(x => x.frame === m.frame);
      if (det) for (const c of det.cels) { for (const p of c.outline) lines.push([p, true]); for (const p of c.fills) lines.push([p, true]); for (const p of c.strokes) lines.push([p, false]); }
    }
    for (const [pts, closed] of lines) {
      sv.append(s('path', { d: 'M' + pts.map(q => q[0] + ' ' + q[1]).join('L') + (closed ? 'Z' : ''), fill: 'none', stroke: '#ffd24a', 'stroke-width': r * 0.9, 'stroke-linejoin': 'round' }));
      for (const [x, y] of pts) sv.append(s('circle', { cx: x, cy: y, r: r * 1.3, fill: '#ffd24a', stroke: '#14152b', 'stroke-width': r * 0.4 }));
    }
    return sv;
  }
  function render() {
    const m = cur(), st = m.steps[S.k], view = h('div', { class: 'view', style: { aspectRatio: m.size[0] + ' / ' + m.size[1] } }), side = h('div', { class: 'side' }), tools = h('div', { class: 'tools' });
    view.append(h('img', { src: dir() + (S.ref ? 'ref.jpg' : st.file), alt: '' }));
    if (S.pts) view.append(overlay(m));
    view.append(h('span', { class: 'tag', text: S.ref ? '原片　第 ' + m.frame + ' 帧' : '画到第 ' + S.k + ' 步' }));
    const chk = h('input', { type: 'checkbox', checked: S.pts, onchange: () => { S.pts = chk.checked; render(); } });
    tools.append(seg([['0', '重制的这一步'], ['1', '原片同一处']], S.ref ? '1' : '0', k => { S.ref = k === '1'; render(); }, '对照'),
      h('label', { class: 'chk' }, chk, '叠上画稿的点'), h('span', { class: 'lab', text: '点叠在原片上，可以看到画稿是沿着原片的轮廓描的' }));
    const [title, ...text] = caption(m, st, S.k);
    const range = h('input', { type: 'range', min: 0, max: m.steps.length - 1, step: 1, value: S.k, 'aria-label': '画到第几步' });
    range.addEventListener('input', () => { S.k = Number(range.value); S.ref = false; render(); });
    const play = h('button', { type: 'button', class: 'btn', text: S.timer ? '停' : '从头播放' });
    play.addEventListener('click', () => {
      if (S.timer) { stop(); render(); return; }
      S.k = 0; S.ref = false; S.timer = setInterval(() => { if (S.k + 1 >= m.steps.length) { stop(); } else S.k++; render(); }, 420); render();
    });
    const prev = h('button', { type: 'button', class: 'btn icon', text: '‹', 'aria-label': '上一步', onclick: () => { stop(); S.k = Math.max(0, S.k - 1); S.ref = false; render(); } });
    const next = h('button', { type: 'button', class: 'btn icon', text: '›', 'aria-label': '下一步', onclick: () => { stop(); S.k = Math.min(m.steps.length - 1, S.k + 1); S.ref = false; render(); } });
    side.append(h('h3', { text: title }), h('p', null, text.flat()), h('p', null, h('b', { text: '第 ' + S.k + ' 步' }), '，共 ' + (m.steps.length - 1) + ' 步'), range, h('div', { class: 'ctrl' }, prev, next, play));
    if (m.frame === 1000) side.append(h('p', { text: '画的程序是 ' + m.module + ' 里的 ' + m.function + '()：这一帧用关键画稿 ' + m.key + '，' + m.paths + ' 笔带描边的路径加一组墨迹，共 ' + fmt(m.points) + ' 个点，再用一个 2 × 3 矩阵摆到画面里。函数里还有按帧号写死的微调，比如第 996 帧把画稿挪 (−2, 7) 像素。' }));
    else side.append(h('p', { text: '这张画稿是从原片描下来的一条轮廓、几块墨色和几条线，共 ' + fmt(m.points) + ' 个点，由 ' + m.module + ' 画出来；用在第 ' + m.drawing.start + '–' + (m.drawing.end - 1) + ' 帧，每帧一个 2 × 3 矩阵。' }));
    body.replaceChildren(tools, view, side);
    if (document.activeElement === document.body) { /* keep focus where it was */ }
  }
  function keyThumb(paths) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const q of paths) for (const [x, y] of q.pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const pad = 6, sv = s('svg', { viewBox: (x0 - pad) + ' ' + (y0 - pad) + ' ' + (x1 - x0 + 2 * pad) + ' ' + (y1 - y0 + 2 * pad), class: 'keythumb' });
    const rgb = a => 'rgb(' + a.join(',') + ')';
    for (const q of paths) {
      const d = 'M' + q.pts.map(p => p[0] + ' ' + p[1]).join('L');
      if (q.width > 0) sv.append(s('path', { d: d + (q.fill ? 'Z' : ''), fill: q.fill ? rgb(q.fill) : 'none', stroke: q.edge ? rgb(q.edge) : 'none', 'stroke-width': Math.max(1.2, q.width), 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      else sv.append(s('path', { d: d + 'Z', fill: 'rgb(22,20,42)' }));
    }
    return sv;
  }
  function sheet() {
    const m = cur(); extra.replaceChildren();
    if (!m.sheet || !m.keys) return;
    const ids = Object.keys(m.keys), a = m.sheet.start, n = m.sheet.end - a, used = {}; ids.forEach(k => used[k] = 0);
    m.sheet.keys.forEach(k => { if (k != null && used[k] != null) used[k]++; });
    const W = 1000, RH = 16, GX = 0, sv = s('svg', { viewBox: '0 0 ' + W + ' ' + (ids.length * RH), preserveAspectRatio: 'none', class: 'keystrip', style: 'height:' + (ids.length * RH) + 'px', role: 'img', 'aria-label': '每一帧用哪一张关键画稿' });
    ids.forEach((k, r) => {
      sv.append(s('rect', { x: GX, y: r * RH + 2, width: W - GX, height: RH - 4, fill: 'rgba(255,255,255,.05)' }));
      let run = null;
      for (let f = 0; f <= n; f++) {
        const on = f < n && String(m.sheet.keys[f]) === k;
        if (on && run == null) run = f;
        if (!on && run != null) { sv.append(s('rect', { x: GX + run / n * (W - GX), y: r * RH + 2, width: Math.max(1.5, (f - run) / n * (W - GX) - 0.6), height: RH - 4, fill: String(m.key) === k ? '#ffd24a' : '#e9eef8' })); run = null; }
      }
    });
    const x = GX + (m.frame - a + 0.5) / n * (W - GX);
    sv.append(s('line', { x1: x, x2: x, y1: 0, y2: ids.length * RH, stroke: '#fff', 'stroke-width': 1.5, 'vector-effect': 'non-scaling-stroke' }));
    const rows = h('div', { class: 'keyrows' });
    ids.forEach(k => rows.append(h('div', { class: 'keyrow' + (String(m.key) === k ? ' on' : '') }, keyThumb(m.keys[k]), h('span', null, h('b', { text: '画稿 ' + k }), h('small', { text: m.keys[k].length + ' 条路径，用了 ' + used[k] + ' 帧' })))));
    extra.append(h('div', { class: 'pad keys' }, h('h3', { text: '这个镜头 ' + n + ' 帧，人物只有 ' + ids.length + ' 张关键画稿' }),
      h('p', { class: 'dimp', text: '每一帧用哪一张、怎么摆，记在一张曝光表里。下面每一行是一张画稿，亮的格子是用到它的帧，黄色是上面这一帧用的那张，白线是第 ' + m.frame + ' 帧。空着的帧由别的函数画（转身、起身的过渡）。' }),
      rows, h('div', { class: 'keyaxis' }, h('div', { class: 'lab' }, ids.map(k => h('span', { text: k }))), h('div', null, sv, h('div', { class: 'ax' }, h('span', { text: '第 ' + a + ' 帧' }), h('span', { text: '第 ' + (m.sheet.end - 1) + ' 帧' }))))));
  }
  pick(0);
})();

/* ------------------------------------------------------------------ copied or fitted? */
(function () {
  const C = D.copy; if (!C || !$('#copypanel')) return;
  const inp = C.inputs, sh = C.share, pct = v => Math.round(v * 100) + '%';
  const S0 = C.shots['1000'] || {}, ratio = S0.sparse && S0.grid ? S0.grid / S0.sparse : 0;
  /* the answer */
  const whole = inp && inp.whole, same = inp ? fmt(inp.identical) + ' / ' + fmt(inp.frames) : '';
  $('#copyanswer').append(
    h('b', { text: '没有直接用原片的帧，但布景等于把原片的背景重新采样了一遍。' }),
    '渲染时不读原片：把原片、解码缓存和验片数据全部遮住再渲染' + (whole ? '全片' : '抽出的') + ' ' + (inp ? fmt(inp.frames) : '') + ' 帧，' + (inp ? fmt(inp.identical) : '') + ' 帧和正常渲染逐位相同' + (inp && inp.identical < inp.frames ? '（其余 ' + (inp.frames - inp.identical) + ' 帧缺的是旧版场景文件，不是原片）' : '') + '。人物和字幕是照着原片描下来再重画的矢量图形。布景没有重画，也没有重新建模：每块布景的颜色从原片解出来，交付版有 ' + pct(sh.ge09) + ' 的帧大约每个原片像素一个顶点，连原片镜头的色边都带了过来。这种做法在 12 月 14 日被问过一次，裁定是允许；裁定之后网格从“十几到几十个像素一个顶点”加密到了现在的密度。');
  /* three columns */
  const li = (text, src) => h('li', null, text, src ? h('span', { class: 'src', text: '　' + src }) : null);
  const s13 = C.shots['1330'], s30 = C.shots['300'], s71 = C.shots['7170'];
  const med = a => { const b = a.filter(x => x != null).sort((x, y) => x - y); return b.length ? b[(b.length - 1) >> 1] : 0; };
  const setMed = Object.values(C.shots).map(v => med(v.series.map(r => r[1]))), nextMed = Object.values(C.shots).map(v => med(v.series.map(r => r[3])));
  const range2 = a => fix(Math.min(...a), 1) + '–' + fix(Math.max(...a), 1);
  $('#copythree').append(h('div', { class: 'three' },
    h('div', null, h('h3', { text: '当时允许的做法' }), h('ul', null,
      li('原片可以用来测量、反求相机、描线、取色和比对。', '任务书'),
      li('不允许：成片画面里出现原片的像素；把原片的帧当贴图、底板或背景；靠转码、放大或逐帧处理原片得到画面。', '任务书'),
      li('把多帧对齐后的平均图拟合成逐顶点的颜色，不算越界，可以继续用，也可以加密。', '12 月 14 日的裁定，issue.md F001'),
      li('声音不重做，原曲原样合入。', '任务书'))),
    h('div', null, h('h3', { text: '核验到的事实' }), h('ul', null,
      inp ? li('渲染' + (whole ? '全片' : ' ' + fmt(inp.frames) + ' 帧') + '时，程序没有打开过原片、解码缓存、验片数据和成片目录里的任何文件。遮住它们重渲染，' + same + ' 帧逐位相同。') : null,
      C.scan ? li('交付的场景数据里没有图片或视频文件，' + C.scan.json + ' 个 JSON 里没有像素表。') : null,
      C.film ? li('成片就是渲染器的输出：两帧 4K 渲染结果对成片里的同一帧，' + fix(C.film['1330'].psnr, 1) + ' dB 和 ' + fix(C.film['7170'].psnr, 1) + ' dB，差别来自视频编码。') : null,
      li('布景是多帧拟合出来的，不是某一帧的拷贝：四个样例里，布景和所在镜头各帧的差（中位数）是 ' + range2(setMed) + '（满分 255），没有哪一帧特别贴合；原片相邻两帧只差 ' + range2(nextMed) + '。'),
      li('布景很密：全片 ' + pct(sh.ge09) + ' 的帧，布景每个原片像素约一个顶点；' + pct(sh.mid) + ' 的帧是 0.2–0.9 个；' + pct(sh.low) + ' 的帧不到 0.2 个。' + (ratio ? '坡道那块布景从裁定时的 ' + fmt(S0.sparse) + ' 个顶点加到了 ' + fmt(S0.grid) + ' 个。' : '')),
      li('人物和字幕是矢量数据：' + fmt(D.inv.totals.drawings) + ' 张画稿、' + fix(D.inv.totals.points / 1e4, 0) + ' 万个点，' + D.inv.titles.length + ' 行字。'),
      C.code ? li('人物和修订是对着原片逐帧调出来的：美术模块和修订程序共 ' + fix(C.code.lines / 1e4, 1) + ' 万行，里面约有 ' + fmt(Math.round(C.code.frameTests / 10) * 10) + ' 处按帧号写死的判断，例如“第 996 帧把画稿挪 (−2, 7) 像素”。这在允许的测量和比对之内，但不是一套通用的画法。') : null,
      li('布景上有原片前景的残影：四个样例都有，第 7170 帧的片名整个留在布景里。'))),
    h('div', null, h('h3', { text: '仍无法排除的情况' }), h('ul', null,
      li('一个像素一个顶点的颜色网格，算不算“原片的像素进了成片”，是规则怎么解释的问题，量不出来。裁定说不算；只看效果，它和一张底图的差别在存法。'),
      li(D.inv.segs.length + ' 块布景里有多少块带着人物或文字的残影，没有逐块统计。'),
      li('成片和渲染输出只比了两帧，没有逐帧比。'),
      li('只核对了交付的 V101。之前 83 个版本各自怎么做的，没有查。'),
      inp && inp.other && inp.other.length ? li('scenes/v101 自己不完整：渲染还读了 ' + inp.other.length + ' 个旧版场景文件（机位、网格、字形）。它们同样是量出来的数据，不是原片，但不在交付的那个目录里。') : null))));

  /* the panel */
  const host = $('#copypanel'), body = h('div');
  const ORDER = ['1330', '300', '1000', '7170'].filter(k => C.shots[k]), NAME = { 1330: '公寓外墙', 300: '门厅', 1000: '坡道', 7170: '楼梯间' };
  const S = { tab: 'split', shot: ORDER[0], view: 'full', gview: 'set', big: null };
  const tabs = [['split', '两种做法拆开看'], ['dense', '顶点有多密'], ['inputs', '渲染时读了什么'], ['ghost', '布景上的残影']];
  host.append(h('div', { class: 'bar' }, seg(tabs, S.tab, k => { S.tab = k; render(); }, '核对内容')), body);
  const dirOf = k => G + 'shot-' + k + '/';
  const shotPicker = () => {
    const box = h('div', { class: 'shots' });
    ORDER.forEach(k => box.append(h('button', { type: 'button', class: 'shotbtn', 'aria-pressed': k === S.shot, onclick: () => { S.shot = k; render(); } },
      h('img', { src: dirOf(k) + 'ref960.jpg', alt: '' }), h('span', null, NAME[k], h('small', { text: '第 ' + k + ' 帧' })))));
    return box;
  };
  const GHOST = {
    300: [[44.5, 21, 11, 68, '人物站过的位置，一道淡影']],
    1000: [[31, 61, 32, 39, '人物一直挡着，布景上是暗色补丁']],
    1330: [[42, 17.5, 7, 16, '人物被挡掉后留下的模糊']],
    7170: [[24, 26, 11.5, 42, '人物的残影'], [53.5, 40, 43, 30, '原片的片名留在布景里']],
  };
  const ghosts = k => (GHOST[k] || []).map(([l, t, w, hh, text]) => h('div', { class: 'ghost', style: { left: l + '%', top: t + '%', width: w + '%', height: hh + '%' } }, h('span', { text })));

  function split() {
    const v = C.shots[S.shot], at = v.at, d = dirOf(S.shot), n = v.series.length;
    const tiles = [
      { key: 'ref', name: '原片这一帧', sub: '直接用原帧，画面就是这张', full: 'ref960.jpg', diff: null, val: 0 },
      { key: 'avg', name: '多帧对齐后的中位图', sub: '本页按项目存的机位和明暗重算，取 ' + n + ' 帧，不挡人物', full: 'avg.jpg', diff: 'd-avg-ref.png', val: at.avg_ref },
    ];
    if (v.crops.includes('sparse')) tiles.push({ key: 'sparse', name: '旧的稀疏网格', sub: fmt(v.sparse) + ' 个顶点，第一阶段的做法', full: 'sparse960.jpg', diff: 'd-sparse-ref.png', val: at.sparse_ref });
    tiles.push({ key: 'dense', name: '交付的网格布景', sub: v.grid ? fmt(v.grid) + ' 个顶点，间距 ' + fix(v.pitch * 852 / 960, 2) + ' 个原片像素' : fmt(D.copy.dens.find(r => r[0] === v.id)[5]) + ' 个顶点的三角网格，沿用第一阶段', full: 'set960.jpg', diff: 'd-set-ref.png', val: at.set_ref, ghost: true });
    tiles.push({ key: 'final', name: '成片这一帧', sub: '加上人物、字幕和镜头处理', full: 'film960.jpg', diff: 'd-film-ref.png', val: at.film_ref });
    const grid = h('div', { class: 'cmp', style: { gridTemplateColumns: 'repeat(' + tiles.length + ',minmax(0,1fr))' } });
    const [cx, cy, cw, ch] = v.crop; let bigView = null;
    for (const t of tiles) {
      const pic = h('div', { class: 'pic' });
      if (S.view === 'full') {
        pic.append(h('img', { src: d + t.full, alt: t.name, loading: 'lazy' }), h('div', { class: 'cropbox', style: { left: cx / 9.6 + '%', top: cy / 5.4 + '%', width: cw / 9.6 + '%', height: ch / 5.4 + '%' } }));
      } else if (S.view === 'zoom') pic.append(h('img', { src: d + 'crop-' + t.key + '.png', alt: t.name + '，放大', class: 'px', loading: 'lazy' }));
      else if (t.diff) pic.append(h('img', { src: d + t.diff, alt: t.name + '和原片之差', loading: 'lazy' }));
      else pic.append(h('div', { class: 'zero', text: '和自己的差是 0' }));
      const src = S.view === 'full' ? d + t.full : S.view === 'zoom' ? d + 'crop-' + t.key + '.png' : t.diff ? d + t.diff : null;
      if (src) { pic.tabIndex = 0; pic.setAttribute('role', 'button'); pic.setAttribute('aria-label', '放大看：' + t.name); pic.classList.add('can'); const open = () => { S.big = S.big === t.key ? null : t.key; render(); }; pic.addEventListener('click', open); pic.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }); }
      if (S.big === t.key && src) bigView = h('div', { class: 'view bigview' }, h('img', { src, alt: t.name, class: S.view === 'zoom' ? 'px' : null }), h('span', { class: 'tag', text: t.name + '　' + ({ full: '整帧', zoom: '放大 6 倍', diff: '和原片之差 × 8' })[S.view] }), h('button', { type: 'button', class: 'btn closebig', text: '收起', onclick: () => { S.big = null; render(); } }));
      grid.append(h('figure', { class: S.big === t.key ? 'on' : null }, pic, h('figcaption', null, h('b', { text: t.name }), h('small', { text: t.sub }),
        h('span', { class: 'v' }, t.key === 'ref' ? '差 0' : ['和原片这一帧差 ', h('b', { text: fix(t.val, 2) })]))));
    }
    const sv = seriesChart(v);
    const setM = med(v.series.map(r => r[1])), setMin = Math.min(...v.series.map(r => r[1]).filter(x => x != null)), nextM = med(v.series.map(r => r[3]));
    const read = h('div', { class: 'read' },
      h('h3', { text: '怎么读这一排' }),
      h('p', null, '差是两张图逐像素相减后的平均绝对值，满分 255，只算背景（人物、字幕和它们周围 8 px 不算）。'),
      h('p', null, '如果直接用原帧，布景和那一帧的差是 0。这块布景和镜头里各帧的差，中位数是 ', h('b', { text: fix(setM, 2) }), '，最小也有 ', h('b', { text: fix(setMin, 2) }), '；原片自己相邻两帧只差 ', h('b', { text: fix(nextM, 2) }), '。所以它不是哪一帧的拷贝，而是对很多帧的拟合。曲线两端的尖峰是换画的那一帧。'),
      at.sparse_ref != null ? h('p', null, '加密让布景更贴近原片：稀疏网格差 ', h('b', { text: fix(at.sparse_ref, 2) }), '，交付的密网格差 ', h('b', { text: fix(at.set_ref, 2) }), '。放大看，密网格把原片镜头的红青色边和虚化都量了进去。') : h('p', null, '这块布景沿用了第一阶段的稀疏网格，没有加密。'),
      at.set_avg != null && at.set_avg < at.set_ref ? h('p', null, '布景离多帧中位图（差 ', h('b', { text: fix(at.set_avg, 2) }), '）比离这一帧更近。') : null);
    body.append(...[h('div', { class: 'bar' }, shotPicker(), h('span', { class: 'grow' }), seg([['full', '整帧'], ['zoom', '放大 6 倍'], ['diff', '和原片之差 × 8']], S.view, k => { S.view = k; render(); }, '看法')),
      bigView, grid, h('div', { class: 'hint', text: '点任意一张放大看。白框是“放大 6 倍”取的位置。' }), h('div', { class: 'under' }, h('div', { class: 'chartbox' }, h('h3', { text: '镜头里每一帧：布景离原片多远' }), sv,
        h('div', { class: 'legend' }, h('span', null, h('i', { class: 'ln', style: { borderColor: '#338ced' } }), '只有布景，对原片的同一帧'), h('span', null, h('i', { class: 'ln', style: { borderColor: '#9aa6c2' } }), '原片，对它自己的下一帧'))), read)].filter(Boolean));
  }
  function seriesChart(v) {
    const W = 620, H = 220, L = 34, R = 14, Tt = 12, B = 26, rows = v.series, a = rows[0][0], b = rows[rows.length - 1][0], YM = 8;
    const X = f => L + (f - a) / Math.max(1, b - a) * (W - L - R), Y = y => Tt + (1 - Math.min(y, YM) / YM) * (H - Tt - B);
    const sv = s('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart dark', role: 'img', 'aria-label': '镜头里每一帧布景和原片的差' });
    for (const y of [0, 2, 4, 6, 8]) {
      sv.append(s('line', { x1: L, x2: W - R, y1: Y(y), y2: Y(y), stroke: 'rgba(255,255,255,' + (y ? .09 : .3) + ')' }));
      const t = s('text', { x: L - 6, y: Y(y) + 4, 'text-anchor': 'end' }); t.textContent = y; sv.append(t);
    }
    const tx = (f, anchor) => { const t = s('text', { x: X(f), y: H - 8, 'text-anchor': anchor }); t.textContent = '第 ' + f + ' 帧'; sv.append(t); };
    tx(a, 'start'); tx(b, 'end');
    const line = (k, color, w, name, dy) => {
      const pts = rows.filter(r => r[k] != null);
      sv.append(s('path', { d: 'M' + pts.map(r => X(r[0]) + ' ' + Y(r[k])).join('L'), fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linejoin': 'round' }));
      for (const r of pts) if (r[k] > YM) { const t = s('text', { x: X(r[0]) + (r[0] === a ? 6 : -6), y: Y(YM) + dy, 'text-anchor': r[0] === a ? 'start' : 'end', class: 'clip' }); t.textContent = '↑ ' + name + ' ' + fix(r[k], 1); sv.append(t); }
    };
    line(3, '#9aa6c2', 1.5, '下一帧', 24); line(1, '#338ced', 2, '布景', 11);
    const mark = s('circle', { cx: X(Number(S.shot)), cy: Y((rows.find(r => r[0] === Number(S.shot)) || [0, 0])[1]), r: 4.5, fill: '#338ced', stroke: '#0e1528', 'stroke-width': 2 }); sv.append(mark);
    const hair = s('line', { y1: Tt, y2: H - B, stroke: 'rgba(255,255,255,.5)', style: 'display:none' }); sv.append(hair);
    sv.addEventListener('pointermove', e => {
      const r = sv.getBoundingClientRect(), fx = a + ((e.clientX - r.left) / r.width * W - L) / (W - L - R) * (b - a);
      let best = rows[0]; for (const q of rows) if (Math.abs(q[0] - fx) < Math.abs(best[0] - fx)) best = q;
      hair.setAttribute('x1', X(best[0])); hair.setAttribute('x2', X(best[0])); hair.style.display = '';
      showTip(e, [tl('第 ' + best[0] + ' 帧'), tv('#338ced', best[1] == null ? '—' : fix(best[1], 2), '只有布景，对原片'), tv('#9aa6c2', best[3] == null ? '—' : fix(best[3], 2), '原片，对下一帧'), tv(null, best[2] == null ? '—' : fix(best[2], 2), '成片，对原片')]);
    });
    sv.addEventListener('pointerleave', () => { hair.style.display = 'none'; hideTip(); });
    return sv;
  }

  function dense() {
    const rows = C.dens, wrap = h('div', { class: 'tl dk' }), cv = h('canvas'); wrap.append(cv);
    const GUT = 44, PR = 16, Hh = 250, TOP = 18, BOT = 28, YM = 1.15;
    let W = 0;
    const X = f => GUT + f / N * (W - GUT - PR), Y = v => TOP + (1 - v / YM) * (Hh - TOP - BOT);
    function draw() {
      const [c, w] = fitCanvas(cv, Hh); W = w; c.clearRect(0, 0, w, Hh); c.font = '11.5px ' + FONT; c.textBaseline = 'middle';
      for (const y of [0, 0.25, 0.5, 0.75, 1]) {
        c.strokeStyle = y === 1 ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,' + (y ? .08 : .3) + ')'; c.setLineDash(y === 1 ? [5, 4] : []); c.beginPath(); c.moveTo(GUT, Y(y) + .5); c.lineTo(w - PR, Y(y) + .5); c.stroke();
        c.fillStyle = '#9aa6c2'; c.textAlign = 'right'; c.fillText(String(y), GUT - 6, Y(y));
      }
      c.setLineDash([]); c.textAlign = 'left'; c.fillStyle = '#e9eef8'; c.fillText('每个原片像素一个顶点', GUT + 6, Y(1) - 12);
      const step = (k, color, lw) => { c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); let first = true; for (const r of rows) { const y = Y(Math.min(r[k], YM)); if (first) { c.moveTo(X(r[1]), y); first = false; } else c.lineTo(X(r[1]), y); c.lineTo(X(r[2]), y); } c.stroke(); };
      step(3, '#e76624', 1.6); step(4, '#338ced', 2);
      c.fillStyle = '#9aa6c2'; c.textAlign = 'center';
      for (let t = 0; t <= 240; t += 30) { const x = X(t * 30); c.fillText(Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'), x, Hh - 10); }
    }
    const at = e => { const r = cv.getBoundingClientRect(); return clamp(Math.floor((e.clientX - r.left - GUT) / (W - GUT - PR) * N), 0, N - 1); };
    wrap.addEventListener('pointermove', e => {
      const f = at(e), r = rows.find(q => q[1] <= f && f < q[2]); if (!r) return;
      showTip(e, [tl('分段 ' + r[0] + '，第 ' + r[1] + '–' + (r[2] - 1) + ' 帧'), tv('#338ced', fix(r[4], 2), '交付的布景，每个原片像素的顶点数'), tv('#e76624', fix(r[3], 3), '同一目录里旧的稀疏网格'),
        tl(r[6] ? fmt(r[5]) + ' → ' + fmt(r[6]) + ' 个顶点' + (r[8] ? '，带每帧视差' : '') : fmt(r[5]) + ' 个顶点，没有加密', 'dimt')]);
    });
    wrap.addEventListener('pointerleave', hideTip);
    wrap.addEventListener('click', e => openFrame(at(e)));
    const tile = (big, text) => h('div', null, h('b', { text: big }), h('small', { text }));
    body.append(h('div', { class: 'pad' }, h('h3', { text: '布景网格有多密：每个原片像素对应几个顶点' }),
      h('p', { class: 'dimp', text: '横轴是全片的时间。蓝线是交付的布景，橙线是同一个目录里留着的旧稀疏网格（第一阶段的做法，12 月 14 日裁定时就是这种）。线贴着 1，就是一个原片像素一个颜色。点任何位置跳到那一帧。' }),
      h('div', { class: 'legend' }, h('span', null, h('i', { class: 'ln', style: { borderColor: '#338ced' } }), '交付的布景'), h('span', null, h('i', { class: 'ln', style: { borderColor: '#e76624' } }), '旧的稀疏网格'))),
      wrap,
      h('div', { class: 'kinds dk' }, tile(pct(sh.ge09), '的帧：约一个原片像素一个顶点（间距 1.12–1.18 px，另带每帧 11 × 7 个视差控制点）'), tile(pct(sh.mid), '的帧：每个原片像素 0.2–0.9 个顶点'),
        tile(pct(sh.low), '的帧：不到 0.2 个，多数是没加密的旧网格'), tile(ratio ? '× ' + fix(ratio, 1) : fix(C.new_median / C.old_median, 0) + ' 倍', ratio ? '坡道那块布景：' + fmt(S0.sparse) + ' → ' + fmt(S0.grid) + ' 个顶点' : '中位密度的变化')),
      h('div', { class: 'pad' }, h('p', { class: 'dimp', text: '除了布景颜色，每一帧还从原片量进来这些数：机位 6 个、明暗 12 个；带视差的布景每帧再加 154 个。原片一帧是 852 × 480 = 408,960 个像素。' })));
    draw(); redraws.push(() => { if (cv.isConnected) draw(); });
  }

  function inputs() {
    const light = h('div', { class: 'lightblock' });
    if (inp && inp.groups) {
      const g = inp.groups, older = Object.keys(g).filter(k => /^scenes\/v\d+$/.test(k) && k !== 'scenes/v101');
      const rows = [['交付的场景数据', 'scenes/v101', g['scenes/v101'] || 0], ['渲染程序', 'tools/', g.tools || 0], ['旧版场景', older.map(k => k.replace('scenes/', '')).join('、') || '无', older.reduce((a, k) => a + g[k], 0)],
        ['原片', 'refs/', g.refs || 0], ['解码缓存和中间文件', 'work/', g.work || 0], ['验片数据', 'review/', g.review || 0], ['成片', 'film/', g.film || 0]];
      const mx = Math.max(...rows.map(r => r[2]));
      const files = h('div', { class: 'files' });
      for (const [name, path, n] of rows) files.append(h('div', null, name, h('small', { text: path })), h('div', { class: 'track' }, h('div', { class: 'fill', style: { width: (n / mx * 100) + '%' } })), h('div', { class: n ? '' : 'zero', text: fmt(n) + ' 个文件' }));
      light.append(h('div', { class: 'pad' }, h('h3', { text: '渲染全片时，程序打开过项目里的哪些文件' }),
        h('p', { class: 'note', text: '用 strace 记下渲染 ' + fmt(inp.frames) + ' 帧过程中每一次成功的文件打开，按目录归类。Python 环境（.venv，' + fmt(g['.venv'] || 0) + ' 个文件）没有列。' }), h('div', { style: { height: '14px' } }), files));
    }
    const li = (ok, big, text) => h('li', null, mark(ok), h('b', { text: big }), h('span', { text }));
    const ul = h('ul', { class: 'checks' });
    if (inp) ul.append(li(inp.identical === inp.frames, fmt(inp.identical) + ' / ' + fmt(inp.frames) + ' 帧逐位相同', '把原片 refs/、解码缓存 work/、验片数据 review/、成片 film/ 和其余场景版本都换成空目录，再渲染' + (inp.whole ? '全片' : '这些帧') + '，和正常渲染比每一帧的 SHA-256。' + (inp.identical < inp.frames ? '不同的 ' + (inp.frames - inp.identical) + ' 帧是因为缺旧版场景文件而报错。' : '')));
    if (C.scan) ul.append(li(C.scan.pictures === 0 && C.scan.byteTables === 0, C.scan.pictures + ' 个图片或视频文件', 'scenes/v101 里只有网格（npz）、JSON 和 Python。' + C.scan.json + ' 个 JSON 里没有 0–255 的像素表；最大的规则数表是 22 张 27 × 48 的不透明度控制表，用在叠化的那几帧。'));
    if (C.film) ul.append(li(true, fix(C.film['1330'].psnr, 1) + ' dB，' + fix(C.film['7170'].psnr, 1) + ' dB', '第 1330、7170 帧：渲染器输出的 3840 × 2160 画面对成片里的同一帧。差别是 H.264 编码造成的。'));
    if (inp && inp.other && inp.other.length) ul.append(li(false, '交付目录不完整：还要 ' + inp.other.length + ' 个旧文件', 'scenes/v101 之外，渲染还读了旧版场景里的机位、网格和字形（共 ' + fix(inp.otherBytes / 1e6, 1) + ' MB）。它们是量出来的数据，不是原片；缺了它们，换画和片名的那些帧渲染不出来。'));
    light.append(ul);
    if (inp && inp.other && inp.other.length) light.append(h('div', { class: 'pad' }, h('p', { class: 'note', text: '读到的旧版场景文件：' }), h('p', { class: 'filelist', text: inp.other.join('　') })));
    body.append(light);
  }

  function ghost() {
    const k = S.shot, d = dirOf(k), view = h('div', { class: 'view' }), side = h('div', { class: 'side' }), tools = h('div', { class: 'tools' });
    const file = { set: 'set960.jpg', ref: 'ref960.jpg', film: 'film960.jpg' }[S.gview], name = { set: '只有布景', ref: '原片', film: '成片' }[S.gview];
    view.append(h('img', { src: d + file, alt: name }), ...ghosts(k), h('span', { class: 'tag', text: name + '　第 ' + k + ' 帧' }));
    tools.append(shotPicker(), h('span', { style: { flex: 1 } }), seg([['set', '只有布景'], ['ref', '原片'], ['film', '成片']], S.gview, x => { S.gview = x; render(); }, '看哪一张'));
    const SAME = '布景的颜色是从原片多帧平均出来的。原片里一直待在同一位置的东西，挡不干净就会一起被量进去。这是布景来自原片的直接痕迹，也是这种做法里最接近“把原片画面带进成片”的地方。';
    const TEXT = {
      300: ['布景上留着原片的前景', '门前有一道竖的淡影，是人物站过的位置。拟合时人物被挡掉了，那里只能靠周围和少数几帧补出来。', SAME],
      1000: ['原片里看不到的地方，布景上是空的', '右下是一块暗色补丁。这个镜头里人物一直挡着那里，原片没有可量的背景，布景上就空着。成片里人物正好盖住它。', '布景只知道原片露出来的部分。它不是另外搭的场景，是从原片量下来的。'],
      1330: ['布景上留着原片的前景', '阳台栏杆上有一小块模糊，是把人物挡掉以后留下的。成片里矢量画的人物盖在上面，栏杆再画一遍压在人物前面。', SAME],
      7170: ['布景上留着原片的前景', '原片的片名“言って”整个留在布景里，左边还有人物的残影。渲染时矢量的片名和人物又在同一位置画了一遍，盖在这些残影上面。', SAME],
    };
    const [head, p1, p2] = TEXT[k] || ['', '', ''];
    side.append(h('h3', { text: head }), h('p', { text: p1 }), h('p', { text: p2 }), h('p', { text: '黄色虚线框标出位置。切到“原片”和“成片”可以对照。' }));
    body.append(h('div', { class: 'stage' }, tools, view, side));
  }

  function render() { body.replaceChildren(); hideTip(); ({ split, dense, inputs, ghost })[S.tab](); }
  render();
})();

})();
