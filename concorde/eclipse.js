/* Baily's beads. The clip is the picture, the canvas explains it, and one frame number drives both. */
(() => {
  'use strict';
  const root = document.querySelector('#eclipse .lu');
  if (!root) return;

  const $ = s => root.querySelector(s);
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const ease = n => n * n * (3 - 2 * n);

  /* contact.mp4 opens on film frame 3434. The first bead is on its frame 56. */
  const FPS = 24, START = 3434, LIGHT = 56, LAST = 193;

  /* The drawing. Degrees run along the Moon's edge from the first valley. Heights start at its floor, and a ridge is about 1. */
  const WEST = -12.6, EAST = 13.85;
  const RISE = .07;       // how far the Sun's edge climbs each second
  const FALL = .0024;     // how it curves away, per degree squared
  const INK = '#06090e';

  /* x puts each valley where its bead sits on the film's limb. t is when it opens, in seconds after
     first light. The first nonzero samples of the three gates are 12, 40 and 89 frames after the first bead.
     walls trace the slopes, as pairs of offset and height above the floor. */
  const VALLEYS = [
    { x: 0, t: 0, glow: 1, walls: [-.64, .45, -.53, .2, -.33, .077, -.22, .031, -.1, .008, .13, .02, .28, .07, .4, .2, .51, .58] },
    { x: 5.61, t: 12/24, glow: .62, walls: [-.4, .55, -.29, .2, -.17, .04, .16, .02, .27, .12, .36, .4] },
    { x: -8.71, t: 40/24, glow: .5, walls: [-.42, .5, -.3, .22, -.15, .035, .1, .02, .21, .15, .33, .38] },
    { x: -3.5, t: 89/24, glow: .34, walls: [-.34, .5, -.22, .24, -.1, .05, .12, .06, .2, .3, .31, .5] },
    { x: 3.15, t: 89/24, glow: .32, walls: [-.3, .55, -.17, .23, -.07, .04, .09, .05, .2, .28, .27, .43] },
    { x: 10.71, t: 89/24, glow: .23, walls: [-.36, .55, -.26, .26, -.16, .09, -.065, .033, .065, .014, .13, .058, .23, .21, .36, .46] }
  ];
  const RIDGES = [
    -13.6, .8, -13.1, .93, -12.7, .9, -12.2, 1.1, -11.8, 1.21, -11.45, 1.16, -11.1, 1, -10.7, 1.05, -10.35, .83, -10, .76, -9.7, .79, -9.4, .6,
    -8.2, .46, -8, .68, -7.7, .72, -7.4, .66, -7.1, .86, -6.75, 1.1, -6.5, 1.36, -6.25, 1.41, -6.05, 1.28, -5.8, 1.31, -5.55, 1.06, -5.25, .92, -4.95, .97, -4.65, .84, -4.4, .86, -4.15, .68, -3.98, .62,
    -3.05, .66, -2.85, .95, -2.6, 1.04, -2.4, 1, -2.15, 1.22, -1.95, 1.27, -1.75, 1.05, -1.5, 1, -1.3, 1.1, -1.12, .86, -.95, .71, -.76, .7,
    .69, .65, .78, .85, .85, 1.19, .98, 1.31, 1.25, 1.26, 1.4, 1.12, 1.6, 1, 1.75, .74, 1.9, .69, 2.1, .82, 2.35, .93, 2.55, .86, 2.72, .7,
    3.55, .62, 3.7, .9, 3.9, 1.02, 4.08, 1.38, 4.25, 1.5, 4.45, 1.46, 4.6, 1.22, 4.85, 1.1, 5.05, .74,
    6.12, .5, 6.35, .76, 6.65, .8, 6.95, 1.05, 7.25, 1.13, 7.5, 1.02, 7.85, 1.05, 8.15, .85, 8.45, .7, 8.8, .74, 9.1, .6, 9.45, .66, 9.8, .9, 10.2, .71, 11.2, .56, 11.45, .85, 11.6, .78, 11.96, .96, 12.35, 1.02, 12.52, .87, 13.05, .76, 13.35, .83, 13.6, .74, 14.2, .9
  ];
  /* Craters in the nearer ground: centre, distance from the edge, two radii, depth. */
  const CRATERS = [[-9.6, .5, 1.9, .17, .5], [-5.3, .34, .9, .08, .34], [2.3, .58, 2.5, .2, .55], [7.7, .4, 1.2, .1, .38], [-2, .83, 1.7, .13, .42]];
  const ROWS = 30;

  /* The profile: ridges and valleys placed by hand, then smaller and smaller crags between them. */
  let seed = 1973;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5;
  const pairs = (list, x = 0, h = 0) => Array.from({ length: list.length / 2 }, (_, i) => [x + list[2 * i], h + list[2 * i + 1]]);
  const crag = (a, b) => {
    const w = b[0] - a[0], h = (a[1] + b[1]) / 2;
    if (w < .05) return [a];
    const mid = [a[0] + w * (.5 + .34 * rnd()), h + (h > .5 ? .46 * w * rnd() : 0)];
    return [...crag(a, mid), ...crag(mid, b)];
  };
  const points = pairs(RIDGES);
  for (const v of VALLEYS) {
    v.floor = RISE * v.t - FALL * v.x * v.x;
    points.push([v.x, v.floor], ...pairs(v.walls, v.x, v.floor));
  }
  points.sort((a, b) => a[0] - b[0]);
  const EDGE = points.slice(1).flatMap((b, i) => crag(points[i], b));

  function height(d) {
    let a = 0, b = EDGE.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (EDGE[m][0] > d) b = m; else a = m;
    }
    const p = EDGE[a], q = EDGE[b];
    return p[1] + (q[1] - p[1]) * (d - p[0]) / (q[0] - p[0]);
  }

  const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j);
    const far = hash(i, j) * (1 - u) + hash(i + 1, j) * u, near = hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u;
    return 2 * (far * (1 - v) + near * v) - 1;
  }

  /* Drawing ------------------------------------------------------------------- */

  const film = $('video'), land = $('.lu-land'), canvas = $('canvas'), ctx = canvas.getContext('2d');
  const moon = document.createElement('canvas'), pen = moon.getContext('2d');
  let W = 0, H = 0, dpr = 1, U = 1, ppd = 1, base = 0, sag = 0, rows = [], ridge, rim, veil;
  let at = 86, mix = 0, goal = 0;          // the poster shows about frame 86

  const X = d => (d - WEST) * ppd;
  const limb = x => base + sag * (x - W / 2) ** 2;
  const trace = list => { const p = new Path2D(); for (const [x, y] of list) p.lineTo(x, y); return p; };
  const wash = (rgb, stops) => {
    const g = pen.createLinearGradient(0, 0, W, 0);
    for (const [x, a] of stops) g.addColorStop(x, `rgba(${rgb},${a.toFixed(3)})`);
    return g;
  };

  function measure() {
    W = land.clientWidth;
    H = land.clientHeight;
    if (W < 40 || H < 40) { W = 0; return false; }
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    for (const c of [canvas, moon]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    ppd = W / (EAST - WEST);
    U = Math.min(H * .18, ppd * 2.6);
    base = H * .57;
    sag = .05 * H / (W / 2) ** 2;
    ridge = trace(EDGE.map(([d, h]) => [X(d), limb(X(d)) - h * U]));
    rim = wash('208,220,234', [[0, 0], [.22, .5], [.78, .5], [1, 0]]);
    veil = wash('6,9,14', [[0, 1], [.16, 0], [.84, 0], [1, 1]]);
    for (const v of VALLEYS) v.mark.style.top = `${limb(X(v.x)) - v.floor * U + 3}px`;

    /* The ground in front of the edge, as fine lines from the horizon towards us.
       They echo the profile at first, then take on hills and craters of their own. */
    const crest = Array.from({ length: Math.ceil(W / 2) + 1 }, (_, i) => height(WEST + 2 * i / ppd));
    rows = Array.from({ length: ROWS }, (_, j) => {
      const z = (j + 1) / ROWS, echo = Math.exp(-j / 6.5), drop = (H - base) * 1.05 * z ** 1.5;
      const h = crest.map((top, i) => {
        const d = WEST + 2 * i / ppd;
        let v = echo * top + (1 - echo) * (.3 + .27 * noise(d * .5 + 9, j * .28) + .1 * noise(d * 1.7, j * .6 + 40));
        for (const [x, y, rx, ry, deep] of CRATERS) {
          const r = Math.hypot((d - x) / rx, (z - y) / ry);
          if (r < 1.7) v += deep * (.4 * Math.exp(-12 * (r - 1) ** 2) - (r < 1 ? .6 * (1 - r * r) : 0));
        }
        return Math.min(v, top + (drop - 1 - j * .5) / U);      // never blocks a valley
      });
      return { z, drop, h };
    });
    /* Lines are brighter on slopes that face left, and fade where they crowd together. */
    rows.forEach((row, j) => {
      const next = rows[j + 1], strength = .42 * Math.min(1, (j + 2) / 5) * (1 - row.z) ** .9 + .03, rough = [], plain = [];
      for (let i = 0; i < row.h.length; i += 4) {
        const x = Math.min(1, 2 * i / W), a = strength * clamp(Math.min(x, 1 - x) / .22, 0, 1);
        const gap = next ? next.drop - row.drop + (row.h[i] - next.h[i]) * U : 7;
        const tilt = ((row.h[i + 2] ?? row.h[i]) - (row.h[i - 2] ?? row.h[i])) * U / 8;
        rough.push([x, a * clamp(gap / 7, .08, 1) * clamp(.6 + .5 * tilt, .2, 1.2)]);
        plain.push([x, a * .55]);
      }
      row.rough = wash('178,194,214', rough);
      row.plain = wash('178,194,214', plain);
    });
    return true;
  }

  /* The Moon alone, kept until its shape changes. Each line hides whatever lies behind it. */
  function carve() {
    const m = ease(mix), k = U * (1 - m);
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.clearRect(0, 0, W, H);
    pen.fillStyle = INK;
    pen.lineWidth = .9;
    pen.lineJoin = 'round';
    const lay = (list, inks) => {
      const line = trace(list), body = new Path2D(line);
      body.lineTo(W + 9, H + 9);
      body.lineTo(-9, H + 9);
      body.closePath();
      pen.globalAlpha = 1;
      pen.fill(body);
      for (const [ink, a] of inks) if (a > 0) { pen.globalAlpha = a; pen.strokeStyle = ink; pen.stroke(line); }
    };
    lay(EDGE.map(([d, h]) => [X(d), limb(X(d)) - h * k]), [[rim, 1]]);
    for (const row of rows) lay(row.h.map((h, i) => [2 * i, limb(2 * i) + row.drop - h * k]), [[row.rough, 1 - m], [row.plain, m]]);
  }

  /* Soft light with no rays, in the colours of the film's flare. */
  function halo(x, y, r, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,250,244,${a})`);
    g.addColorStop(.1, `rgba(255,236,220,${a * .62})`);
    g.addColorStop(.32, `rgba(232,156,128,${a * .2})`);
    g.addColorStop(1, 'rgba(200,104,84,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  function draw() {
    if (!W) return;
    const t = (at - LIGHT) / FPS, lift = RISE * t, m = ease(mix), x0 = X(0);

    /* The Sun's edge is one large circle, so a single gradient paints the Sun, its red rim and the corona. */
    const dip = U * FALL / ppd ** 2, bend = sag + dip, cx = (sag * W / 2 + dip * x0) / bend, R = .5 / bend;
    const top = base + sag * (cx - W / 2) ** 2 + dip * (cx - x0) ** 2 - U * lift;
    const sky = ctx.createRadialGradient(cx, top + R, R - 1, cx, top + R, R + top);
    for (const [px, ink] of [[0, '#fffaf4'], [1, '#fff0e4'], [2.4, '#ec4a5d'], [.13 * U, '#bd4a61'], [.42 * U, '#8f9cae'], [1.2 * U, '#616f85'], [2.2 * U, '#2c374a'], [top + 1, INK]]) {
      sky.addColorStop(clamp(px / (top + 1), 0, 1), ink);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W + 1, H + 1);
    ctx.restore();
    ctx.drawImage(moon, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    /* Where the Sun's edge runs behind the Moon. */
    ctx.beginPath();
    ctx.arc(cx, top + R, R, -Math.PI / 2 - W / R, -Math.PI / 2 + W / R);
    ctx.setLineDash([1, 4]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,182,91,.75)';
    ctx.stroke();
    ctx.setLineDash([]);

    /* On the smooth Moon the mountains stay as a trace, to compare. */
    if (m > 0) {
      ctx.globalAlpha = .3 * m;
      ctx.strokeStyle = '#c8d4e2';
      ctx.lineWidth = .8;
      ctx.stroke(ridge);
      ctx.globalAlpha = 1;
    }

    ctx.globalCompositeOperation = 'lighter';
    if (m < 1) for (const v of VALLEYS) {
      if (t + .0001 < v.t) continue;
      let lit = 0;
      for (let d = v.x - .8; d < v.x + .8; d += .04) lit += Math.max(0, lift - FALL * d * d - height(d));
      const reveal = v.t ? ease(clamp((t - v.t + .05) / .85, 0, 1)) : 1;
      const p = Math.min(1, Math.sqrt(lit / 8)) * v.glow, x = X(v.x), y = limb(x) - U * (v.floor + RISE * (t - v.t) / 2);
      halo(x, y, U * (.3 + 1.5 * p), (1 - m) * (.55 + .45 * p) * reveal);
      const glint = ctx.createRadialGradient(x, y, 0, x, y, U * (.4 + 1.2 * p));
      glint.addColorStop(0, `rgba(255,238,224,${.9 * (1 - m) * reveal})`);
      glint.addColorStop(1, 'rgba(255,214,190,0)');
      ctx.strokeStyle = glint;
      ctx.lineWidth = 1.2;
      ctx.stroke(ridge);
    }
    if (m > 0 && t >= 0) {
      ctx.save();
      ctx.translate(x0, limb(x0) - U * lift / 2);
      ctx.scale(Math.max(.3, Math.sqrt(lift / FALL) * ppd / U), 1);
      halo(0, 0, U, .6 * m);
      ctx.restore();
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, W + 1, H + 1);
  }

  /* Time ---------------------------------------------------------------------- */

  const range = $('.lu-range'), scrub = $('.lu-scrub'), play = $('.lu-play'), clock = $('.lu-clock');
  const jump = $('.lu-from'), stamp = $('.lu-from time'), line = $('.lu-status');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const saver = !!navigator.connection?.saveData, auto = !calm && !saver;
  let playing = false, touched = false, fresh = auto, loading = false, raf = 0, last = 0, said = '';

  const request = () => { if (!raf) raf = requestAnimationFrame(frame); };

  let prevMix = -1, prevFrame = -1;
  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
    last = now;
    if (playing) {
      if (film.error) at += dt * FPS;                 // no clip: the diagram keeps its own time
      else if (film.readyState > 1 && !film.seeking) at = film.currentTime * FPS;
      if (film.ended || at >= LAST + .95) { at = LAST; stop(); }
    }
    if (mix !== goal) {
      mix = calm ? goal : clamp(mix + Math.sign(goal - mix) * dt / .7, 0, 1);
      if (W) carve();
    }
    if (mix !== prevMix || Math.floor(at) !== prevFrame || !playing) draw();
    prevMix = mix; prevFrame = Math.floor(at);
    tell();
    if (playing || mix !== goal) request(); else last = 0;
  }

  function load() {
    if (loading) return;
    loading = true;
    film.preload = 'auto';
    film.load();
  }

  /* Aim for the middle of a frame, one seek at a time, and finish on the newest request. */
  function cue() {
    if (film.error) return;
    if (film.readyState < 1) { load(); return; }
    const to = (Math.floor(at) + .5) / FPS;
    if (!film.seeking && Math.floor(film.currentTime * FPS) !== Math.floor(at)) film.currentTime = to;
  }

  function face() {
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    play.querySelector('use').setAttribute('href', playing ? '#i-pause' : '#i-play');
  }

  function start() {
    if (at >= LAST - 1) { at = 0; cue(); }
    playing = true;
    face();
    load();
    if (!film.error) film.play().catch(e => { if (e.name === 'NotAllowedError') stop(); });
    request();
  }

  function stop() {
    if (!playing) return;
    playing = false;
    film.pause();
    at = clamp(Math.floor(at + .01), 0, LAST);
    face();
    request();
  }

  function touch() {
    if (!touched) line.setAttribute('aria-live', 'polite');
    touched = true;
    fresh = false;
  }

  function toggle() {
    touch();
    if (playing) stop(); else start();
  }

  function go(f) {
    touch();
    stop();
    at = clamp(Math.round(f), 0, LAST);
    cue();
    tell();
    request();
  }

  const COUNT = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];

  function tell() {
    const f = clamp(Math.floor(at + .01), 0, LAST), key = `${f}/${goal}`;
    if (key === said) return;
    said = key;
    const t = (f - LIGHT) / FPS, size = Math.abs(t).toFixed(2), seconds = (START + f) / FPS;
    const open = VALLEYS.filter(v => t >= v.t).length;
    if (+range.value !== f) range.value = f;
    range.setAttribute('aria-valuetext', `${size} seconds ${t < 0 ? 'before' : 'after'} first light`);
    scrub.style.setProperty('--at', f / LAST);
    clock.textContent = `${t < 0 && +size ? '−' : '+'}${size} s`;
    jump.dataset.time = seconds.toFixed(3);
    stamp.textContent = `02:${Math.floor(seconds - 120)}`;
    for (const v of VALLEYS) for (const el of [v.mark, v.tick]) el.classList.toggle('is-open', t >= v.t);
    const words = !open ? 'Totality. The corona and a red rim remain.'
      : goal ? 'No valleys, no beads. Just one thin line.'
      : open === 1 ? 'First light. The lowest valley opens.'
       : open === 6 ? "The last three valleys open together." : `${COUNT[open]} valleys open, ${COUNT[open].toLowerCase()} beads of light.`;
    if (line.textContent !== words) line.textContent = words;
  }

  /* Controls ------------------------------------------------------------------ */

  VALLEYS.forEach((v, i) => {
    v.tick = document.createElement('i');
    v.tick.style.setProperty('--x', (LIGHT + v.t * FPS) / LAST);
    $('.lu-ticks').append(v.tick);
    v.mark = document.createElement('button');
    v.mark.type = 'button';
    v.mark.textContent = i + 1;
    v.mark.setAttribute('aria-label', `Valley ${i + 1}, ${i ? `opens ${v.t.toFixed(1)} seconds after the first` : 'first light'}`);
    v.mark.style.left = `${(v.x - WEST) / (EAST - WEST) * 100}%`;
    v.mark.addEventListener('click', () => go(LIGHT + Math.ceil(v.t * FPS)));
    $('.lu-marks').append(v.mark);
  });

  play.addEventListener('click', toggle);
  range.addEventListener('input', () => go(+range.value));
  range.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); toggle(); } });
  jump.addEventListener('click', () => { touch(); stop(); });       // app.js opens the film from data-time
  root.querySelectorAll('.lu-edge input').forEach(choice => choice.addEventListener('change', () => {
    touch();
    goal = choice.value === 'smooth' ? 1 : 0;
    root.classList.toggle('is-smooth', goal === 1);
    request();
  }));

  /* Drag either picture sideways to move through time. Tap to play or pause. */
  root.querySelectorAll('[data-drag]').forEach(el => {
    let grab = null;
    el.addEventListener('pointerdown', e => {
      if (e.button || e.target.closest('button')) return;
      grab = { x: e.clientX, at: Math.floor(at), moved: false };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', e => {
      if (!grab) return;
      const dx = e.clientX - grab.x;
      if (!grab.moved && Math.abs(dx) < 4) return;
      grab.moved = true;
      go(grab.at + dx / el.clientWidth * LAST);
    });
    el.addEventListener('pointerup', () => { if (grab && !grab.moved) toggle(); grab = null; });
    el.addEventListener('pointercancel', () => { grab = null; });
  });

  film.addEventListener('loadedmetadata', () => {
    if (fresh) { fresh = false; at = 0; request(); }
    cue();
  });
  film.addEventListener('seeked', () => { if (!playing) cue(); });

  film.controls = false;
  film.muted = true;
  root.classList.add('is-live');
  $('.lu-time').hidden = $('.lu-edge').hidden = false;
  scrub.style.setProperty('--light', LIGHT / LAST);
  tell();

  new ResizeObserver(() => { if (measure()) { carve(); draw(); } }).observe(land);

  /* Load shortly before it is needed, then let the light return once by itself. */
  const near = new IntersectionObserver(list => {
    if (!list.some(e => e.isIntersecting)) return;
    near.disconnect();
    if (!saver) load();
  }, { rootMargin: '700px 0px' });
  near.observe(root);

  new IntersectionObserver(list => {
    const e = list[list.length - 1];
    if (!e.isIntersecting) stop();
    else if (e.intersectionRatio > .5 && auto && !touched && !playing && at < LAST) start();
  }, { threshold: [0, .55] }).observe($('.lu-frame'));
})();
