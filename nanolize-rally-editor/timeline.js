window.createRallyTimeline = function (host, callbacks) {
  'use strict';
  const FPS = 24,
    LAST = 2511,
    FILM_END = 384,
    THUMBS = 48;
  const LIME = '#b0ef54',
    BG = '#151718';
  const FONT =
    '500 11px ui-sans-serif, system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
  // [起始帧, 结束帧(不含), 名称, 窄屏名称, 底色, 顶边色]
  const SEQS = [
    [384, 480, '参考画面', '参考', '#212425', '#5a6063'],
    [480, 1408, '三维场景', '三维', '#1f2321', '#5c6f45'],
    [1408, 1480, '转场', '转', '#242321', '#6d6657'],
    [1480, 2440, '天气变化', '天气', '#1e2224', '#4d626c'],
    [2440, 2512, '片尾标志', '片尾', '#232324', '#66686a'],
  ];
  // 刻度档位（帧）：[主刻度, 次刻度]
  const STEPS = [
    [1, 1],
    [2, 1],
    [6, 1],
    [12, 2],
    [24, 6],
    [48, 12],
    [120, 24],
    [240, 48],
    [720, 120],
    [1440, 240],
  ];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const root = document.createElement('div');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', '关键帧时间线');
  root.style.cssText =
    'position:relative;width:100%;height:100%;overflow:hidden;background:' +
    BG +
    ';touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent';
  if (host.clientHeight < 40) root.style.height = '210px';
  // 三层画布：底层（标尺/胶片/网格）、曲线层、交互层，仅在各自内容变化时重绘
  const layers = [0, 1, 2].map(() => {
    const el = document.createElement('canvas');
    el.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none';
    root.appendChild(el);
    return el.getContext('2d');
  });
  const [base, curve, over] = layers;
  host.appendChild(root);

  let S = { frame: 0, start: 0, end: 383, keys: [], selected: '' };
  let W = 0,
    H = 0,
    D = 1,
    g = null,
    ready = false,
    raf = 0,
    dead = false;
  let baseSig = '',
    curveSig = '',
    thumbURL = '',
    img = null,
    imgRev = 0,
    hover = '',
    drag = null;

  const span = () => Math.max(1, S.end - S.start);
  const X = (f) => g.l + ((f - S.start) / span()) * g.w;
  const Y = (v) => g.gb - (clamp(v, 0, 100) / 100) * (g.gb - g.gt);
  const frameAt = (x) =>
    clamp(Math.round(S.start + ((x - g.l) / g.w) * span()), Math.max(0, S.start), Math.min(LAST, S.end));
  const snap = (v) => Math.round(v * D) / D;
  const hair = () => Math.max(1, Math.round(D)) / D;
  const vline = (c, x, y0, y1, color) => {
    c.fillStyle = color;
    c.fillRect(snap(x - hair() / 2), y0, hair(), y1 - y0);
  };
  const hline = (c, y, x0, x1, color) => {
    c.fillStyle = color;
    c.fillRect(x0, snap(y - hair() / 2), x1 - x0, hair());
  };

  function layout() {
    const w = root.clientWidth,
      h = root.clientHeight,
      d = Math.max(1, window.devicePixelRatio || 1);
    if (!w || !h) {
      g = null;
      return;
    }
    if (g && w === W && h === H && d === D) return;
    W = w;
    H = h;
    D = d;
    for (const c of layers) {
      c.canvas.width = Math.round(W * D);
      c.canvas.height = Math.round(H * D);
    }
    const small = W < 520,
      l = small ? 39 : 46,
      r = W - (small ? 12 : 18),
      ruler = H < 170 ? 22 : 26;
    const ft = ruler + 2,
      fb = ft + clamp(Math.round(H * 0.23), 22, 50),
      gt = fb + 16;
    g = { l, r, w: Math.max(1, r - l), ruler, ft, fb, gt, gb: Math.max(gt + 20, H - 14) };
    baseSig = curveSig = '';
  }
  function begin(c) {
    c.setTransform(D, 0, 0, D, 0, 0);
    c.clearRect(0, 0, W, H);
    c.font = FONT;
    c.textBaseline = 'middle';
  }
  function timeLabel(f, withFrames) {
    const s = Math.floor(f / FPS),
      p = (n) => String(n).padStart(2, '0');
    return p(Math.floor(s / 60)) + ':' + p(s % 60) + (withFrames ? ':' + p(f % FPS) : '');
  }

  function paintFilm(c) {
    const h = g.fb - g.ft,
      x384 = X(FILM_END),
      full = S.end > FILM_END;
    c.save();
    c.beginPath();
    if (c.roundRect) c.roundRect(g.l, g.ft, g.w, h, 3);
    else c.rect(g.l, g.ft, g.w, h);
    c.clip();
    c.fillStyle = '#1d2021';
    c.fillRect(g.l, g.ft, g.w, h);
    if (img && full) {
      const count = 96,
        w = img.naturalWidth / count,
        h0 = img.naturalHeight;
      const n = Math.max(5, Math.round(g.w / (h * 1.85)));
      for (let j = 0; j < n; j++) {
        const a = snap(g.l + (j * g.w) / n),
          b = snap(g.l + ((j + 1) * g.w) / n);
        const i = Math.floor(((j + 0.5) / n) * count);
        const scale = Math.max((b - a) / w, h / h0),
          sw = (b - a) / scale,
          sh = h / scale;
        c.drawImage(img, i * w + (w - sw) / 2, (h0 - sh) / 2, sw, sh, a, g.ft, b - a, h);
        c.fillStyle = 'rgba(0,0,0,.5)';
        c.fillRect(b - 1, g.ft, 1, h);
      }
      c.fillStyle = 'rgba(10,12,13,.22)';
      c.fillRect(g.l, g.ft, g.w, h);
    } else if (img && S.start < FILM_END) {
      const tile = (h * 16) / 9,
        thumbPx = (8 / span()) * g.w,
        k = Math.max(1, Math.round(tile / thumbPx));
      const sw = img.naturalWidth / THUMBS,
        sh = img.naturalHeight;
      c.imageSmoothingQuality = 'high';
      for (let i = 0; i < THUMBS; i += k) {
        const x0 = X(i * 8),
          x1 = Math.min(x384, X((i + k) * 8));
        if (x1 <= g.l || x0 >= g.r) continue;
        const idx = Math.min(THUMBS - 1, i + (k >> 1)),
          n = Math.max(1, Math.round((x1 - x0) / tile)),
          tw = (x1 - x0) / n;
        const scale = Math.max(tw / sw, h / sh),
          cw = tw / scale,
          ch = h / scale;
        for (let j = 0; j < n; j++) {
          const a = snap(x0 + j * tw),
            b = snap(x0 + (j + 1) * tw);
          if (b > g.l && a < g.r)
            c.drawImage(img, idx * sw + (sw - cw) / 2, (sh - ch) / 2, cw, ch, a, g.ft, b - a, h);
        }
        c.fillStyle = 'rgba(0,0,0,.45)';
        c.fillRect(snap(x1) - hair(), g.ft, hair(), h);
      }
      c.fillStyle = 'rgba(17,19,20,.24)';
      c.fillRect(g.l, g.ft, Math.min(x384, g.r) - g.l, h);
    }
    c.textAlign = 'center';
    for (const [f0, f1, name, short, fill, edge] of SEQS) {
      const a = Math.max(g.l, snap(X(f0))),
        b = Math.min(g.r, snap(X(f1)));
      if (b <= a) continue;
      c.fillStyle = img ? 'rgba(12,15,16,.12)' : fill;
      c.fillRect(a, g.ft, b - a, h);
      c.fillStyle = edge;
      c.fillRect(a, g.ft, b - a, 2);
      c.fillStyle = BG;
      c.fillRect(a, g.ft, hair(), h);
      const text = [name, short].find((t) => c.measureText(t).width + 8 <= b - a);
      if (text) {
        const tw = c.measureText(text).width + 8;
        c.fillStyle = 'rgba(9,12,13,.78)';
        c.fillRect((a + b - tw) / 2, g.ft + 3, tw, 16);
        c.fillStyle = '#e2e6e5';
        c.fillText(text, (a + b) / 2, g.ft + 11);
      }
    }
    c.restore();
  }

  function paintBase() {
    const c = base,
      ppf = g.w / span();
    begin(c);
    c.fillStyle = '#121415';
    c.fillRect(g.l, g.gt, g.w, g.gb - g.gt);
    const [major, minor] = STEPS.find((s) => s[0] * ppf >= (s[0] < FPS ? 80 : 60)) || STEPS[STEPS.length - 1];
    c.textAlign = 'left';
    for (let f = Math.ceil(S.start / minor) * minor; f <= Math.min(S.end, LAST); f += minor) {
      const x = X(f),
        isMajor = f % major === 0;
      vline(c, x, isMajor ? 9 : g.ruler - 5, g.ruler - 1, isMajor ? '#4a5053' : '#323739');
      if (!isMajor) continue;
      vline(c, x, g.gt, g.gb, '#1f2324');
      const text = timeLabel(f, major < FPS);
      if (x + 8 + c.measureText(text).width <= W - 2) {
        c.fillStyle = '#8b9194';
        c.fillText(text, x + 8, g.ruler / 2);
      }
    }
    for (const v of [0, 25, 50, 75, 100]) hline(c, Y(v), g.l, g.r, v % 100 ? '#1f2324' : '#2b3032');
    c.textAlign = 'right';
    c.fillStyle = '#90979a';
    c.fillText(S.light ? '150%' : '100%', g.l - 7, Y(100));
    c.fillText(S.light ? '50%' : '0%', g.l - 7, Y(0));
    const x384 = X(FILM_END);
    if (!S.light && x384 < g.r) {
      // 曲线范围之外
      const a = Math.max(g.l, x384);
      c.fillStyle = 'rgba(21,23,24,.62)';
      c.fillRect(a, g.gt - 1, g.r - a, g.gb - g.gt + 2);
      if (x384 > g.l) vline(c, x384, g.gt, g.gb, '#373d3f');
    }
    paintFilm(c);
    for (const t of S.titles || []) {
      if (t.tin > S.end || t.tout < S.start) continue;
      const l = Math.max(g.l, X(t.tin)),
        r = Math.min(g.r, X(t.tout));
      c.fillStyle = '#cba5f2';
      c.fillRect(l, g.fb + 3, Math.max(2, r - l), 3);
    }
  }

  function paintCurve() {
    const c = curve,
      a = Math.max(0, Math.floor(S.start)),
      b = Math.min(S.light ? LAST : FILM_END, Math.ceil(S.end));
    begin(c);
    if (b <= a) return;
    const line = new Path2D(),
      area = new Path2D();
    area.moveTo(X(a), g.gb);
    for (let f = a; f <= b; f++) {
      const x = X(f),
        y = Y(+callbacks.sample(f) || 0);
      if (f === a) line.moveTo(x, y);
      else line.lineTo(x, y);
      area.lineTo(x, y);
    }
    area.lineTo(X(b), g.gb);
    area.closePath();
    c.save();
    c.beginPath();
    c.rect(g.l, g.gt - 3, g.w, g.gb - g.gt + 6);
    c.clip();
    const grad = c.createLinearGradient(0, g.gt, 0, g.gb);
    grad.addColorStop(0, 'rgba(176,239,84,.13)');
    grad.addColorStop(1, 'rgba(176,239,84,.01)');
    c.fillStyle = grad;
    c.fill(area);
    c.strokeStyle = LIME;
    c.lineWidth = 1.75;
    c.lineJoin = c.lineCap = 'round';
    c.stroke(line);
    c.restore();
  }

  const visible = (k) => k.frame >= S.start - 0.5 && k.frame <= S.end + 0.5;
  function paintOver() {
    const c = over;
    begin(c);
    if (S.frame >= S.start && S.frame <= S.end) {
      const x = snap(X(S.frame) - hair() / 2) + hair() / 2;
      c.fillStyle = 'rgba(0,0,0,.35)';
      c.fillRect(x - hair() * 1.5, 8, hair() * 3, g.gb - 8);
      vline(c, x, 8, g.gb, '#fff');
      c.beginPath();
      c.moveTo(x - 5.5, 1);
      c.lineTo(x + 5.5, 1);
      c.lineTo(x + 5.5, 7);
      c.lineTo(x, 13);
      c.lineTo(x - 5.5, 7);
      c.closePath();
      c.fillStyle = '#fff';
      c.fill();
    }
    const ordered = S.keys
      .filter((k) => visible(k) && k.id !== S.selected)
      .concat(S.keys.filter((k) => visible(k) && k.id === S.selected));
    for (const k of ordered) {
      const x = X(k.frame),
        y = Y(k.value),
        on = k.id === S.selected,
        r = (on ? 6 : 5.5) + (k.id === hover ? 1 : 0);
      if (on) {
        c.beginPath();
        c.arc(x, y, 12, 0, Math.PI * 2);
        c.fillStyle = 'rgba(176,239,84,.18)';
        c.fill();
      }
      c.beginPath();
      c.moveTo(x, y - r);
      c.lineTo(x + r, y);
      c.lineTo(x, y + r);
      c.lineTo(x - r, y);
      c.closePath();
      c.lineWidth = on ? 3 : 4.5;
      c.strokeStyle = BG;
      c.stroke();
      c.fillStyle = on ? LIME : BG;
      c.fill();
      if (!on) {
        c.lineWidth = 1.5;
        c.strokeStyle = k.id === hover ? '#d6ff96' : LIME;
        c.stroke();
      }
    }
  }

  function paint() {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (dead || !ready) return;
    layout();
    if (!g) return;
    const view = S.start + '|' + S.end + '|' + S.light,
      bs = view + '|' + imgRev + '|' + (S.titles || []).map((t) => t.tin + '-' + t.tout).join(',');
    let cs = view + '|' + S.keys.map((k) => k.id + ',' + k.frame + ',' + k.value).join(';');
    for (let i = 0; i <= 16; i++) cs += '|' + callbacks.sample(Math.round((i * (FILM_END - 1)) / 16)); // 探测缓动变化
    if (bs !== baseSig) {
      baseSig = bs;
      paintBase();
    }
    if (cs !== curveSig) {
      curveSig = cs;
      paintCurve();
    }
    paintOver();
  }
  const schedule = () => {
    if (!raf && !dead)
      raf = requestAnimationFrame(() => {
        raf = 0;
        paint();
      });
  };

  function locate(e) {
    const b = root.getBoundingClientRect();
    return { x: ((e.clientX - b.left) * W) / (b.width || 1), y: ((e.clientY - b.top) * H) / (b.height || 1) };
  }
  function hit(p, type) {
    if (p.y <= g.fb) return null;
    let best = null,
      dist = type === 'touch' ? 22 : type === 'pen' ? 15 : 11;
    for (const k of S.keys) {
      const d = visible(k)
        ? Math.hypot(X(k.frame) - p.x, Y(k.value) - p.y) - (k.id === S.selected ? 1 : 0)
        : Infinity;
      if (d <= dist) {
        dist = d;
        best = k;
      }
    }
    return best;
  }
  function setHover(p, type) {
    const k = p && type !== 'touch' ? hit(p, type) : null,
      id = k ? k.id : '';
    root.style.cursor = drag
      ? drag.key
        ? 'grabbing'
        : 'ew-resize'
      : k
        ? 'grab'
        : p && p.y <= g.fb
          ? 'ew-resize'
          : 'default';
    if (id !== hover) {
      hover = id;
      schedule();
    }
  }
  function track(e) {
    const p = locate(e),
      d = drag;
    if (!d.key) {
      const f = frameAt(p.x);
      if (f !== d.frame) {
        d.frame = f;
        callbacks.seek(f);
      }
      return;
    }
    let dx = p.x - d.x,
      dy = p.y - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 3) return;
    d.moved = true;
    if (e.shiftKey) {
      if (Math.abs(dx) > Math.abs(dy)) dy = 0;
      else dx = 0;
    } // Shift 锁定单轴
    const f = dx ? frameAt(d.kx + dx) : d.f0;
    const v = dy ? Math.round(clamp(((g.gb - d.ky - dy) / (g.gb - g.gt)) * 100, 0, 100) * 10) / 10 : d.v0;
    if (f !== d.frame || v !== d.value) {
      d.frame = f;
      d.value = v;
      callbacks.move(d.key, f, v);
    }
  }
  function onDown(e) {
    if (drag || !g || !ready || !e.isPrimary || e.button !== 0) return;
    const p = locate(e),
      k = hit(p, e.pointerType);
    try {
      root.setPointerCapture(e.pointerId);
    } catch (_) {
      /* 指针已失效 */
    }
    if (k) {
      drag = {
        id: e.pointerId,
        key: k.id,
        x: p.x,
        y: p.y,
        kx: X(k.frame),
        ky: Y(k.value),
        f0: k.frame,
        v0: k.value,
        frame: k.frame,
        value: k.value,
      };
      callbacks.begin();
      callbacks.select(k.id);
    } else {
      drag = { id: e.pointerId, key: null, frame: NaN };
      track(e);
    }
    setHover(p, e.pointerType);
  }
  function onMove(e) {
    if (!g || !ready) return;
    if (!drag) setHover(locate(e), e.pointerType);
    else if (e.pointerId === drag.id) track(e);
  }
  function onEnd(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.type === 'pointerup' && g) track(e);
    const wasKey = drag.key;
    drag = null;
    if (root.hasPointerCapture(e.pointerId)) root.releasePointerCapture(e.pointerId);
    if (wasKey) callbacks.commit();
    if (g) setHover(locate(e), e.pointerType);
  }
  const onLeave = () => {
    if (!drag) setHover(null);
  };
  const onMenu = (e) => {
    if (drag) e.preventDefault();
  };
  const events = {
    pointerdown: onDown,
    pointermove: onMove,
    pointerup: onEnd,
    pointercancel: onEnd,
    lostpointercapture: onEnd,
    pointerleave: onLeave,
    contextmenu: onMenu,
  };
  for (const n in events) root.addEventListener(n, events[n]);
  const observer = new ResizeObserver(paint);
  observer.observe(root);
  window.addEventListener('resize', schedule);

  function loadThumb(url) {
    thumbURL = url;
    img = null;
    imgRev++;
    if (!url) return;
    const im = new Image();
    im.onload = () => {
      if (!dead && thumbURL === url) {
        img = im;
        imgRev++;
        schedule();
      }
    };
    im.src = url;
  }
  return {
    update(state) {
      if (dead) return;
      S = {
        frame: state.frame,
        light: !!state.light,
        titles: state.titles,
        start: state.start,
        end: state.end,
        selected: state.selected,
        keys: state.keys.map((k) => ({ id: k.id, frame: k.frame, value: k.value })),
      };
      if ((state.thumb || '') !== thumbURL) loadThumb(state.thumb || '');
      ready = true;
      schedule();
    },
    destroy() {
      dead = true;
      drag = null;
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('resize', schedule);
      for (const n in events) root.removeEventListener(n, events[n]);
      root.remove();
    },
  };
};
