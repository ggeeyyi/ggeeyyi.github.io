/* Baily's beads. One edge profile drives the strip, the rim and the timeline. */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var INK = '#06090e';

  /* Taken from the film scene. Arcseconds, seconds and radians. */
  var RATE = 0.081;                        // the Moon's edge draws back this far each second
  var SUN_ARC = 943.2;                     // radius of the Sun
  var MOON_X = -0.045, MOON_Y = 0.064;     // centre of the Moon at first light, in solar radii
  var OFFSET = Math.sqrt(MOON_X * MOON_X + MOON_Y * MOON_Y);
  var MOON_R = 1 + OFFSET;
  var CONTACT = Math.atan2(-MOON_Y, -MOON_X);
  var BOW = SUN_ARC * OFFSET / 2;          // the two round edges part by this much per radian squared

  // The first valley. Position along the edge, then height above its floor.
  var PASS = [
    [-3.23, 1.64], [-2.82, 1.97], [-2.39, 1.93], [-2.12, 1.51], [-1.89, 1.29], [-1.53, 1.31],
    [-1.28, 0.82], [-1.06, 0.37], [-0.67, 0.14], [-0.44, 0.056], [-0.21, 0.014], [0, 0],
    [0.26, 0.038], [0.56, 0.13], [0.81, 0.36], [1.02, 1.08], [1.38, 1.18], [1.56, 1.54],
    [1.69, 2.17], [1.96, 2.38], [2.56, 2.31], [2.79, 2.06], [3.19, 1.84], [3.45, 1.35],
    [3.67, 1.22], [3.83, 1.43], [4.08, 1.31]
  ];

  // a, lo, hi and g are the film's angle, slope widths and light for each valley.
  // s is its place on the strip, where the long ridges are shortened. t is when it opens.
  var VALLEYS = [
    { a: -0.152, lo: 1.30, hi: 3.05, g: 0.86, s: -12.4, t: 4.2 },
    { a: -0.061, lo: 4.69, hi: 1.09, g: 0.77, s: -5.45, t: 7.0 },
    { a: 0, pass: true, g: 1, s: 0, t: 0 },
    { a: 0.055, lo: 0.86, hi: 2.56, g: 0.58, s: 5.9, t: 7.8 },
    { a: 0.098, lo: 3.92, hi: 0.94, g: 1, s: 12.2, t: 2.0 },
    { a: 0.187, lo: 0.76, hi: 1.61, g: 0.38, s: 17, t: 8.8 }
  ];

  var FIRST = -2, LAST = 13.9;             // the scrub, in seconds from first light
  var LEAD = -0.7, REST = 5.8;             // the opening run ends where the film cuts at 02:31
  var SPREAD = 1.5;                        // opens the dots out along the rim
  var KEY = 30;                            // room for the caption under the strip

  /* Small helpers ---------------------------------------------------------- */

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function ease(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

  function random(seed) {
    return function () {
      var t = seed += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function normal(rnd) { return Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(TAU * rnd()); }

  function hash(i, k) {
    var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function wave(x, k) {
    var i = Math.floor(x), f = x - i;
    f = f * f * (3 - 2 * f);
    return 2 * mix(hash(i, k), hash(i + 1, k), f) - 1;
  }

  function sheet(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  /* The edge --------------------------------------------------------------- */

  // A smooth rising curve through every valley, from strip position to angle.
  function through(xs, ys) {
    var n = xs.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    m.push(d[0]);
    for (i = 1; i < n - 1; i++) m.push(2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    m.push(d[n - 2]);
    return function (x) {
      if (x <= xs[0]) return ys[0] + m[0] * (x - xs[0]);
      if (x >= xs[n - 1]) return ys[n - 1] + m[n - 1] * (x - xs[n - 1]);
      var j = 0;
      while (x > xs[j + 1]) j++;
      var h = xs[j + 1] - xs[j], t = (x - xs[j]) / h, t2 = t * t, t3 = t2 * t;
      return ys[j] * (2 * t3 - 3 * t2 + 1) + h * m[j] * (t3 - 2 * t2 + t) +
        ys[j + 1] * (3 * t2 - 2 * t3) + h * m[j + 1] * (t3 - t2);
    };
  }

  var angleAt = through(
    VALLEYS.map(function (v) { return v.s; }),
    VALLEYS.map(function (v) { return v.a; })
  );

  // How far the Sun's edge sits below its highest point.
  function fall(s) { var a = angleAt(s); return BOW * a * a; }

  // A valley floor is as high as the Sun's edge at the moment it opens.
  VALLEYS.forEach(function (v) { v.b = RATE * v.t - BOW * v.a * v.a; });

  function crest(s) {
    var h = 1.8 + 0.42 * wave(s * 0.41, 1) + 0.27 * wave(s * 1.07, 2) + 0.15 * wave(s * 2.7, 3);
    h = Math.max(h, 1.36 + 0.06 * wave(s * 3.1, 4));
    VALLEYS.forEach(function (v) {
      if (v.pass) return;
      var u = s - v.s, q = u / (0.45 * Math.pow(u < 0 ? v.lo : v.hi, 0.62));
      h = Math.min(h, v.b + 0.17 * q * q + 0.06 * Math.min(1, Math.abs(q)) * (1 + wave(s * 5.3, 5)));
    });
    return h;
  }

  var RIDGE = (function () {
    var rnd = random(1973), list = [], s = -110, near;
    var left = PASS[0][0] - 0.16, right = PASS[PASS.length - 1][0] + 0.16;
    function closest(at) {
      return VALLEYS.reduce(function (d, v) { return v.pass ? d : Math.min(d, Math.abs(at - v.s)); }, 99);
    }
    while (s < 110) {
      near = closest(s);
      if ((s < left || s > right) && near > 0.1) list.push([s, crest(s)]);
      s += near < 1.7 ? 0.17 + 0.17 * rnd() : 0.3 + 0.46 * rnd();
    }
    PASS.forEach(function (p) { list.push(p); });
    VALLEYS.forEach(function (v) { if (!v.pass) list.push([v.s, v.b]); });
    return list.sort(function (a, b) { return a[0] - b[0]; });
  })();

  // The same edge on an even grid, for measuring how much light gets through.
  var GRID = 0.04, SIDE = 24, COUNT = Math.round(2 * SIDE / GRID) + 1;
  var LAND = new Float32Array(COUNT), DROP = new Float32Array(COUNT);

  (function () {
    var i, j = 0, s, a, b;
    for (i = 0; i < COUNT; i++) {
      s = -SIDE + i * GRID;
      while (j < RIDGE.length - 2 && RIDGE[j + 1][0] < s) j++;
      a = RIDGE[j];
      b = RIDGE[j + 1];
      LAND[i] = mix(a[1], b[1], clamp((s - a[0]) / (b[0] - a[0]), 0, 1));
      DROP[i] = fall(s);
    }
    VALLEYS.forEach(function (v, k) {
      var from = k ? (VALLEYS[k - 1].s + v.s) / 2 : v.s - 4;
      var to = k < VALLEYS.length - 1 ? (VALLEYS[k + 1].s + v.s) / 2 : v.s + 4;
      v.from = Math.round((from + SIDE) / GRID);
      v.to = Math.round((to + SIDE) / GRID);
      v.light = 0;
      v.depth = 0;
    });
  })();

  function area(v, t) {
    var lift = RATE * t, sum = 0, i, gap;
    for (i = v.from; i < v.to; i++) {
      gap = lift - DROP[i] - LAND[i];
      if (gap > 0) sum += gap;
    }
    return sum * GRID;
  }

  var FULL = area(VALLEYS[2], LAST);

  function openValleys(t) {
    VALLEYS.forEach(function (v) {
      v.depth = Math.max(0, RATE * (t - v.t));
      v.light = v.depth ? Math.pow(Math.min(1, area(v, t) * v.g * (v.pass ? 1 : 0.2) / FULL), 0.38) : 0;
    });
  }

  /* The corona ------------------------------------------------------------- */

  var SPAN = 3.1;                          // solar radii from the centre to the side of the image
  var TN = 8192, MASK = TN - 1, RN = 1024, R0 = 0.9;

  // Direction in degrees, width, strength, pull towards the axis.
  var STREAMERS = [
    [202, 11, 1.5, 0.8], [231, 5.5, 1.9, 1], [22, 13, 1.35, 0.8], [354, 7, 1, 0.6],
    [168, 8, 0.9, 0.7], [262, 6, 0.8, 0.5], [68, 3, 0.85, 0], [128, 4, 0.55, 0],
    [331, 6, 0.4, 0], [292, 18, 0.22, 0], [108, 20, 0.22, 0]
  ];

  // Count, narrowest and widest in degrees, reach, strength, hold on the streamers.
  var RAYS = [
    [720, 0.11, 0.20, 0.09, 0.62, 0.35], [560, 0.11, 0.26, 0.16, 0.52, 0.55],
    [380, 0.12, 0.36, 0.28, 0.42, 0.75], [220, 0.14, 0.55, 0.47, 0.30, 0.92],
    [110, 0.20, 0.90, 0.80, 0.17, 1], [44, 0.30, 1.40, 1.30, 0.085, 1]
  ];

  var tables = null;

  function coronaTables() {
    if (tables) return tables;
    var rnd = random(51), per = TN / 360, i, j, k, n, deg, off, e, lean;
    var env = new Float32Array(TN), hush = new Float32Array(TN), pull = new Float32Array(TN);
    var strands = [], bends = [], fades = [];

    for (i = 0; i < TN; i++) {
      deg = i / per;
      e = 0.18;
      lean = 0.2 * Math.sin(2 * (deg - 22) * Math.PI / 180);
      for (k = 0; k < STREAMERS.length; k++) {
        n = STREAMERS[k];
        off = (deg - n[0] + 540) % 360 - 180;
        e += n[2] * Math.exp(-0.5 * (off / n[1]) * (off / n[1]));
        lean += n[3] * off * Math.PI / 180 * Math.exp(-Math.pow(off / (2.4 * n[1]), 2));
      }
      env[i] = e;
      pull[i] = lean;
      off = (deg - 305 + 540) % 360 - 180;
      hush[i] = 1.15 * (1 - 0.6 * Math.exp(-0.5 * Math.pow(off / 25, 2)));
    }

    RAYS.forEach(function (ray, index) {
      var strand = new Float32Array(TN), bend = new Float32Array(TN), fade = new Float32Array(RN);
      var phase = TAU * rnd(), sum = 0, centre, sd, amp, r, x;
      for (j = 0; j < ray[0]; j++) {
        centre = rnd() * TN;
        sd = mix(ray[1], ray[2], Math.pow(rnd(), 2)) * per;
        amp = Math.exp(0.8 * normal(rnd));
        for (i = Math.ceil(centre - 3 * sd); i <= centre + 3 * sd; i++) {
          x = (i - centre) / sd;
          strand[(i + TN) & MASK] += amp * Math.exp(-0.5 * x * x);
        }
      }
      for (i = 0; i < TN; i++) sum += strand[i];
      for (i = 0; i < TN; i++) {
        strand[i] *= TN / sum * mix(1, env[i], ray[5]);
        bend[i] = (pull[i] + 0.045 * Math.sin((index + 3) * i * TAU / TN + phase)) * TN / TAU;
      }
      for (i = 0; i < RN; i++) {
        r = R0 + (SPAN - R0) * i / (RN - 1);
        fade[i] = ray[4] * Math.exp(-Math.max(0, r - 1) / ray[3]) * (1 - ease(1.9, SPAN - 0.04, r));
      }
      strands.push(strand);
      bends.push(bend);
      fades.push(fade);
    });

    tables = { env: env, hush: hush, pull: pull, strands: strands, bends: bends, fades: fades };
    return tables;
  }

  // Works in light, then exposes it once at the end. Short slices keep the page responsive.
  function drawCorona(size, done) {
    var T = coronaTables(), image = sheet(size, size), g = image.getContext('2d');
    var img = g.createImageData(size, size), px = img.data;
    var glow = new Float32Array(RN), near = new Float32Array(RN), far = new Float32Array(RN), part = new Float32Array(RN);
    var LN = 4095, LS = LN / 6, red = new Float32Array(LN + 1), green = new Float32Array(LN + 1), blue = new Float32Array(LN + 1);
    var speck = new Float32Array(4096), rnd = random(7), turn = TN / TAU, half = size / 2, step = SPAN / half;
    var scale = (RN - 1) / (SPAN - R0), i, r, h, edge, y = 0, gi = 0;

    for (i = 0; i < RN; i++) {
      r = R0 + (SPAN - R0) * i / (RN - 1);
      h = Math.max(0, r - 1);
      edge = 1 - ease(1.9, SPAN - 0.04, r);
      glow[i] = 1.25 * Math.exp(-h / 0.055);
      near[i] = 0.4 * Math.exp(-h / 0.22) * edge;
      far[i] = 0.11 * Math.exp(-h / 0.8) * edge;
      part[i] = 1 - Math.pow(Math.max(1, r), -1.6);
    }
    for (i = 0; i <= LN; i++) {
      red[i] = 255 * (1 - Math.exp(-0.86 * i / LS));
      green[i] = 255 * (1 - Math.exp(-0.94 * i / LS));
      blue[i] = 255 * (1 - Math.exp(-1.08 * i / LS));
    }
    for (i = 0; i < 4096; i++) speck[i] = rnd() - 0.5;

    function row(v, p) {
      var x, u, rr, ri, a, ai, g0, ci, b, j, f, q, qi, qf, strand, li, n;
      for (x = 0; x < size; x++, p += 4) {
        px[p + 3] = 255;
        u = (x + 0.5 - half) * step;
        rr = Math.sqrt(u * u + v * v);
        if (rr < 0.93 || rr > SPAN - 0.03) continue;
        ri = ((rr - R0) * scale) | 0;
        a = Math.atan2(v, u) * turn + TN;
        ai = (a | 0) & MASK;
        g0 = part[ri];
        ci = ((a + g0 * T.pull[ai] * turn) | 0) & MASK;
        b = glow[ri] + near[ri] * (0.5 + 0.5 * T.env[ci]) + far[ri] * T.env[ci];
        for (j = 0; j < 6; j++) {
          f = T.fades[j][ri];
          if (f < 0.0004) continue;
          q = a + g0 * T.bends[j][ai];
          qi = q | 0;
          qf = q - qi;
          strand = T.strands[j];
          b += f * (strand[qi & MASK] * (1 - qf) + strand[(qi + 1) & MASK] * qf);
        }
        li = (b * T.hush[ai] * LS) | 0;
        if (li > LN) li = LN;
        gi = (gi + 1) & 4095;
        n = speck[gi];
        px[p] = red[li] + n;
        px[p + 1] = green[li] + n;
        px[p + 2] = blue[li] + n;
      }
    }

    (function slice() {
      var until = performance.now() + 9;
      while (y < size && performance.now() < until) {
        gi = (gi + 1777 * y) & 4095;
        row((half - y - 0.5) * step, y * size * 4);
        y++;
      }
      if (y < size) {
        setTimeout(slice, 0);
      } else {
        g.putImageData(img, 0, 0);
        done(image);
      }
    })();
  }

  /* Pieces of light -------------------------------------------------------- */

  function disc(size, look) {
    var c = sheet(size, size), g = c.getContext('2d'), m = size / 2, i, x, k;
    var f = g.createRadialGradient(m, m, 0, m, m, m);
    for (i = 0; i <= 24; i++) {
      x = Math.pow(i / 24, 2);
      k = look(x);
      f.addColorStop(x, 'rgba(' + (k[0] | 0) + ',' + (k[1] | 0) + ',' + (k[2] | 0) + ',' + clamp(k[3], 0, 1).toFixed(4) + ')');
    }
    g.fillStyle = f;
    g.fillRect(0, 0, size, size);
    return c;
  }

  // Fine uneven rays from the polish of a cabin window.
  function rays(size) {
    var c = sheet(size, size), g = c.getContext('2d'), img = g.createImageData(size, size), px = img.data;
    var rnd = random(1939), M = 2048, table = new Float32Array(M), half = size / 2;
    var i, j, k, at, sd, amp, lop, ang, x, y, p = 0, u, v, r, a, qi, qf, light;
    for (i = 0; i < 96; i++) {
      ang = i < 48 ? 1.74 + 0.185 * normal(rnd) : -0.155 + 0.53 * normal(rnd);
      sd = Math.max(1.3, mix(0.012, 0.072, rnd()) * 0.5 * M / TAU);
      amp = Math.exp(0.9 * normal(rnd));
      lop = clamp(0.32 * normal(rnd), -0.54, 0.54);
      for (k = 0; k < 2; k++) {
        at = (ang + k * Math.PI) / TAU * M;
        for (j = Math.ceil(at - 3 * sd); j <= at + 3 * sd; j++) {
          table[((j % M) + M) % M] += amp * (k ? 1 - lop : 1 + lop) * Math.exp(-0.5 * (j - at) * (j - at) / (sd * sd));
        }
      }
    }
    for (y = 0; y < size; y++) {
      for (x = 0; x < size; x++, p += 4) {
        u = (x + 0.5 - half) / half;
        v = (half - y - 0.5) / half;
        r = Math.sqrt(u * u + v * v);
        if (r >= 1) continue;
        a = (Math.atan2(v, u) / TAU + 1) * M;
        qi = a | 0;
        qf = a - qi;
        light = mix(table[qi % M], table[(qi + 1) % M], qf);
        light *= 0.34 * Math.exp(-3.4 * r) / (1 + Math.pow(r / 0.17, 2)) * (1 - r) * (1 - r);
        px[p] = 255;
        px[p + 1] = 240;
        px[p + 2] = 216;
        px[p + 3] = 255 * (1 - Math.exp(-1.5 * light));
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  var DOT, HALO, EMBER, VEIL, STAR, GRAIN;

  function makeLight() {
    if (DOT) return;
    DOT = disc(96, function (x) { return [255, 253, 247, 1 - ease(0.42, 1, x)]; });
    HALO = disc(256, function (x) {
      var w = ease(0, 0.3, x);
      return [255, mix(251, 194, w), mix(242, 118, w), 1 / (1 + Math.pow(x / 0.06, 2)) * (1 - x * x)];
    });
    EMBER = disc(256, function (x) { return [255, mix(206, 158, x), mix(140, 78, x), Math.pow(1 - x, 2.3)]; });
    VEIL = disc(512, function (x) { return [255, 228, 196, Math.pow(1 - x, 2) * Math.exp(-2.2 * x)]; });
    STAR = rays(512);

    var tile = sheet(160, 160), g = tile.getContext('2d'), img = g.createImageData(160, 160), rnd = random(3), i, w;
    for (i = 0; i < img.data.length; i += 4) {
      w = rnd() < 0.5 ? 0 : 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = w;
      img.data[i + 3] = rnd() * 6 | 0;
    }
    g.putImageData(img, 0, 0);
    GRAIN = g.createPattern(tile, 'repeat');
  }

  function glow(c, image, x, y, r, a) {
    if (a <= 0.004) return;
    c.globalAlpha = Math.min(1, a);
    c.drawImage(image, x - r, y - r, 2 * r, 2 * r);
  }

  /* The section ------------------------------------------------------------ */

  function start() {
    var root = document.getElementById('eclipse');
    if (!root || root.hasAttribute('data-live')) return;

    var find = function (q) { return root.querySelector(q); };
    var scene = find('.bb-scene'), canvas = find('.bb-canvas'), moonBox = find('.bb-moon'), stripBox = find('.bb-strip');
    var input = find('.bb-input'), playButton = find('.bb-play'), clock = find('.bb-clock'), tickBox = find('.bb-ticks');
    var zeroLabel = find('.bb-zero'), statusLine = find('.bb-status');
    var ctx = canvas && canvas.getContext('2d');
    if (!ctx) return;
    root.setAttribute('data-live', '');

    var W = 0, H = 0, dpr = 1, unit = 1;
    var moonX = 0, moonY = 0, moonR = 1, sunX = 0, sunY = 0, sunR = 1;
    var floorY = 0, originX = 0, sx = 1, sy = 1, lane = 0;
    var sunLine = [], peaks = [], crestInk = null;
    var base = null, haze = null, hazeTop = 0, hazeH = 0;
    var corona = null, coronaSize = 0, coronaMix = 0;

    function X(s) { return originX + s * sx; }
    function Y(h) { return floorY - (h + 1) * sy; }

    function onRim(angle, out) {
      var a = CONTACT + SPREAD * angle;
      return { x: moonX + Math.cos(a) * (moonR + out), y: moonY - Math.sin(a) * (moonR + out), nx: Math.cos(a), ny: -Math.sin(a) };
    }

    /* Layout and the parts that hold still. */

    function measure() {
      var box = scene.getBoundingClientRect(), m, r, x, i, mid;
      W = Math.round(box.width);
      H = Math.round(box.height);
      m = moonBox.getBoundingClientRect();
      r = stripBox.getBoundingClientRect();
      if (W < 60 || H < 60 || m.width < 20 || r.height < KEY + 20) return false;

      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (W * H * dpr * dpr > 7.5e6) dpr = Math.sqrt(7.5e6 / (W * H));

      moonR = m.width / 2;
      moonX = m.left - box.left + moonR;
      moonY = m.top - box.top + m.height / 2;
      sunR = moonR / MOON_R;
      sunX = moonX - MOON_X * sunR;
      sunY = moonY + MOON_Y * sunR;
      unit = Math.max(0.66, moonR / 214);

      floorY = r.bottom - box.top - KEY;
      sy = (r.height - KEY) / 3.75;
      originX = W >= 1100 ? moonX + Math.cos(CONTACT) * moonR - W * 0.115 : W * (W < 700 ? 0.432 : 0.47);
      sx = Math.min((W - originX - 6) / 19.4, (originX - 4) / 14.6, 36);
      lane = mix(moonY + moonR, Y(2.4), 0.55);

      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      base = sheet(W * dpr, H * dpr);

      sunLine = [];
      for (x = -6; x <= W + 6; x += 4) sunLine.push([x, Y(-fall((x - originX) / sx))]);

      peaks = [];
      for (i = 0; i < RIDGE.length; i++) {
        if (i + 1 < RIDGE.length && X(RIDGE[i + 1][0]) < -2) continue;
        if (i && X(RIDGE[i - 1][0]) > W + 2) break;
        peaks.push([X(RIDGE[i][0]), RIDGE[i][1]]);
      }

      mid = clamp(originX / W, 0.1, 0.9);
      crestInk = ctx.createLinearGradient(0, 0, W, 0);
      crestInk.addColorStop(0, 'rgba(172,184,200,.05)');
      crestInk.addColorStop(mid * 0.45, 'rgba(172,184,200,.24)');
      crestInk.addColorStop(mid, 'rgba(255,224,214,.72)');
      crestInk.addColorStop(mid + (1 - mid) * 0.6, 'rgba(236,210,208,.5)');
      crestInk.addColorStop(1, 'rgba(172,184,200,.14)');

      paintHaze();
      paintBase();
      growCorona();
      return true;
    }

    // The red layer above the Sun's edge. It moves with the Sun, so it is drawn once and slid.
    function paintHaze() {
      var g, rnd = random(61), i, j, reach, x, y, h, lean, half, tint;
      hazeTop = Math.floor(Y(4.2));
      hazeH = Math.ceil(floorY + 1.4 * sy) - hazeTop;
      haze = sheet(W * dpr, hazeH * dpr);
      g = haze.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, -hazeTop * dpr);
      g.globalCompositeOperation = 'lighter';

      for (j = 1; j <= 20; j++) {
        reach = 3.5 * Math.pow(j / 20, 1.9);
        g.fillStyle = reach < 0.9 ? 'rgba(255,64,60,.066)' : reach < 2 ? 'rgba(224,104,104,.05)' : 'rgba(110,128,180,.045)';
        g.beginPath();
        for (i = 0; i < sunLine.length; i++) g.lineTo(sunLine[i][0], sunLine[i][1] + 2);
        for (i = sunLine.length - 1; i >= 0; i--) g.lineTo(sunLine[i][0], sunLine[i][1] - reach * sy);
        g.closePath();
        g.fill();
      }

      for (x = -4; x < W + 4; x += 1.2 + 2.4 * rnd()) {
        y = Y(-fall((x - originX) / sx));
        h = (0.3 + 1.5 * Math.pow(rnd(), 2.3)) * sy;
        lean = (rnd() - 0.5) * 0.42 * h;
        half = 0.5 + 0.9 * rnd();
        tint = rnd();
        if (y > floorY + sy) continue;
        g.fillStyle = tint < 0.5 ? 'rgba(255,82,82,.24)' : 'rgba(255,128,110,.16)';
        g.beginPath();
        g.moveTo(x - half, y + 3);
        g.quadraticCurveTo(x - half * 0.4 + lean * 0.25, y - h * 0.55, x + lean, y - h);
        g.quadraticCurveTo(x + half * 0.4 + lean * 0.25, y - h * 0.55, x + half, y + 3);
        g.fill();
      }
    }

    function flame(g, deg, high, wide, lean) {
      var a = CONTACT + deg * Math.PI / 180, nx = Math.cos(a), ny = -Math.sin(a), i, f, p, q, e;
      function at(u, v) {
        return [sunX + (nx * (1 + v) - ny * u) * sunR, sunY + (ny * (1 + v) + nx * u) * sunR];
      }
      for (i = 0; i < 5; i++) {
        f = i / 4 - 0.5;
        p = at(wide * f, -0.01);
        q = at(wide * f * 0.5 + lean * 0.2, high * 0.8);
        e = at(lean + wide * f * 0.9, high * (0.7 + 0.3 * Math.cos(f * 4)));
        g.beginPath();
        g.moveTo(p[0], p[1]);
        g.quadraticCurveTo(q[0], q[1], e[0], e[1]);
        g.stroke();
      }
    }

    function paintBase() {
      var g = base.getContext('2d'), f, k;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      g.fillStyle = INK;
      g.fillRect(0, 0, W, H);

      f = g.createRadialGradient(sunX, sunY, sunR, sunX, sunY, sunR * 4.4);
      f.addColorStop(0, 'rgba(25,55,122,.92)');
      f.addColorStop(0.2, 'rgba(17,40,94,.8)');
      f.addColorStop(0.5, 'rgba(10,23,56,.56)');
      f.addColorStop(1, 'rgba(6,9,14,0)');
      g.fillStyle = f;
      g.fillRect(0, 0, W, H);

      g.globalCompositeOperation = 'lighter';
      if (coronaMix < 1) {
        f = g.createRadialGradient(sunX, sunY, sunR, sunX, sunY, sunR * 2.1);
        f.addColorStop(0, 'rgba(236,242,255,.9)');
        f.addColorStop(0.12, 'rgba(206,218,244,.55)');
        f.addColorStop(0.4, 'rgba(120,142,190,.2)');
        f.addColorStop(1, 'rgba(60,80,130,0)');
        g.globalAlpha = 1 - coronaMix;
        g.fillStyle = f;
        g.fillRect(0, 0, W, H);
      }
      if (corona && coronaMix > 0) {
        k = SPAN * sunR;
        g.globalAlpha = coronaMix;
        g.drawImage(corona, sunX - k, sunY - k, 2 * k, 2 * k);
      }
      g.globalAlpha = 1;

      g.strokeStyle = 'rgba(255,74,92,.9)';
      g.lineWidth = Math.max(1.5, sunR * 0.011);
      g.beginPath();
      g.arc(sunX, sunY, sunR * 1.004, 0, TAU);
      g.stroke();
      g.strokeStyle = 'rgba(255,92,108,.5)';
      g.lineWidth = Math.max(0.8, sunR * 0.0045);
      flame(g, -47, 0.062, 0.05, 0.03);
      flame(g, -29, 0.036, 0.035, -0.012);
      flame(g, 26, 0.044, 0.04, 0.02);
      flame(g, 52, 0.07, 0.034, -0.026);

      g.globalCompositeOperation = 'source-over';
      f = g.createRadialGradient(moonX, moonY, 0, moonX, moonY, moonR);
      f.addColorStop(0, '#05070c');
      f.addColorStop(0.86, '#030509');
      f.addColorStop(1, '#010204');
      g.fillStyle = f;
      g.beginPath();
      g.arc(moonX, moonY, moonR, 0, TAU);
      g.fill();

      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = GRAIN;
      g.fillRect(0, 0, base.width, base.height);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (W >= 900) {
        k = Math.max(20, (W - 1180) / 2);
        f = g.createLinearGradient(k, 0, k + 540, 0);
        f.addColorStop(0, 'rgba(6,9,14,.6)');
        f.addColorStop(0.55, 'rgba(6,9,14,.4)');
        f.addColorStop(1, 'rgba(6,9,14,0)');
        g.fillStyle = f;
        g.fillRect(0, 0, k + 540, H);
      }

      k = Math.min(130, H * 0.16);
      f = g.createLinearGradient(0, 0, 0, k);
      f.addColorStop(0, INK);
      f.addColorStop(0.4, 'rgba(6,9,14,.62)');
      f.addColorStop(1, 'rgba(6,9,14,0)');
      g.fillStyle = f;
      g.fillRect(0, 0, W, k);
    }

    function growCorona() {
      var size = Math.round(clamp(2 * SPAN * sunR * dpr, 760, W < 700 ? 1040 : 1440));
      if (coronaSize >= size * 0.8) return;
      coronaSize = size;
      drawCorona(size, function (image) {
        corona = image;
        if (coronaMix >= 1) paintBase();
        if (wantIntro) intro();
        wake(true);
      });
    }

    /* The parts that move. */

    function paintRim(c, m) {
      var lift = RATE * shown, u = unit, i, f, w, p, reach, wide, power;
      c.globalCompositeOperation = 'lighter';

      if (m < 1) VALLEYS.forEach(function (v) {
        var q = v.light, on = (1 - m) * Math.min(1, q / 0.06), at;
        if (on <= 0) return;
        at = onRim(v.a, 0.4 * u);
        if (v.pass) {
          glow(c, VEIL, at.x, at.y, 2.2 * moonR, on * 0.2 * q);
          glow(c, HALO, at.x, at.y, (36 + 150 * q) * u, on * (0.4 + 0.5 * q));
          c.save();
          c.translate(at.x, at.y);
          c.rotate(-CONTACT);
          glow(c, STAR, 0, 0, (44 + 176 * q) * u, on * (0.35 + 0.6 * q));
          c.restore();
          glow(c, DOT, at.x, at.y, (3 + 8.5 * q) * u, on);
        } else {
          glow(c, HALO, at.x, at.y, (11 + 46 * q) * u, on * (0.45 + 0.5 * q));
          glow(c, DOT, at.x, at.y, (1.9 + 5.4 * q) * u, on);
        }
      });

      if (m > 0 && lift > 0) {
        power = Math.sqrt(lift / (RATE * LAST));
        reach = Math.sqrt(lift / BOW);
        wide = (0.8 + 3.2 * power) * u;
        c.globalAlpha = m;
        c.fillStyle = '#fff7e8';
        c.beginPath();
        for (i = 0; i <= 28; i++) {
          f = i / 14 - 1;
          p = onRim(f * reach, wide * (1 - f * f));
          c.lineTo(p.x, p.y);
        }
        for (i = 28; i >= 0; i--) {
          p = onRim((i / 14 - 1) * reach, -0.6);
          c.lineTo(p.x, p.y);
        }
        c.closePath();
        c.fill();
        for (i = 1; i < 12; i++) {
          f = i / 6 - 1;
          w = 1 - f * f;
          p = onRim(f * reach, wide * w * 0.5);
          glow(c, HALO, p.x, p.y, (12 + 60 * w * power) * u, m * 0.3 * w);
        }
        p = onRim(0, 0);
        glow(c, VEIL, p.x, p.y, 2.2 * moonR, m * 0.2 * power);
      }
      c.globalAlpha = 1;
    }

    function sunPath(c, up) {
      for (var i = 0; i < sunLine.length; i++) c.lineTo(sunLine[i][0], sunLine[i][1] - up);
    }

    function ridgePath(c, m) {
      for (var i = 0; i < peaks.length; i++) c.lineTo(peaks[i][0], Y(peaks[i][1] * (1 - m)));
    }

    function pool(c, m, size, strength) {
      if (m < 1) VALLEYS.forEach(function (v) {
        var d = Math.min(1, v.depth / 0.9);
        if (d > 0) glow(c, EMBER, X(v.s), Y(v.b + v.depth * 0.6), (0.45 + size * d) * sy, (1 - m) * strength * Math.min(1, d * 12) * (0.6 + 0.4 * d));
      });
      if (m > 0 && shown > 0) glow(c, EMBER, X(0), Y(RATE * shown * 0.4), (0.6 + 2 * shown / LAST) * sy, m * strength);
    }

    function paintStrip(c, m) {
      var up = RATE * shown * sy;

      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      c.drawImage(haze, 0, hazeTop - up, W, hazeH);
      c.globalCompositeOperation = 'lighter';
      pool(c, m, 1.9, 0.75);

      // The Sun, then the Moon in front of it.
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      c.beginPath();
      sunPath(c, up);
      c.lineTo(W + 8, H + 900);
      c.lineTo(-8, H + 900);
      c.closePath();
      c.fillStyle = '#fff4de';
      c.fill();
      c.beginPath();
      sunPath(c, up);
      c.strokeStyle = '#ffb65b';
      c.lineWidth = 2;
      c.stroke();

      c.beginPath();
      c.moveTo(-10, H + 10);
      ridgePath(c, m);
      c.lineTo(W + 10, H + 10);
      c.closePath();
      c.fillStyle = INK;
      c.fill();
      c.beginPath();
      ridgePath(c, m);
      c.strokeStyle = crestInk;
      c.lineWidth = 1;
      c.lineJoin = 'round';
      c.stroke();

      c.globalCompositeOperation = 'lighter';
      pool(c, m, 1.1, 0.34);

      // The part of the Sun's edge that the Moon still hides.
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      c.save();
      c.beginPath();
      c.rect(0, 0, W, floorY + 3);
      c.clip();
      c.beginPath();
      sunPath(c, up);
      c.setLineDash([3, 5]);
      c.strokeStyle = 'rgba(255,182,91,.62)';
      c.lineWidth = 1.2;
      c.stroke();
      c.restore();
    }

    // One line from each valley to its dot on the rim.
    function paintLinks(c, m) {
      if (m >= 1) return;
      c.globalCompositeOperation = 'source-over';
      c.lineWidth = 1;
      VALLEYS.forEach(function (v) {
        var q = v.light, p = onRim(v.a, (v.pass ? 8 + 12 * q : 5 + 7 * q) * unit);
        var x = X(v.s), y = Y(v.b + v.depth) - 11;
        // Each line crosses in the gap between the Moon and the highest peaks.
        var reach = Math.max(16, (lane - p.y) * 0.85), qy = p.y + p.ny * reach;
        var rise = clamp((8 * lane - y - p.y - 3 * qy) / 3, moonY + moonR * 0.9, y - 24);
        c.globalAlpha = (1 - m) * (q > 0 ? 0.4 + 0.45 * Math.min(1, q / 0.3) : 0.15);
        c.strokeStyle = q > 0 ? '#ffd29c' : '#acb8c8';
        c.beginPath();
        c.moveTo(x, y);
        c.bezierCurveTo(x, rise, p.x + p.nx * reach, qy, p.x, p.y);
        c.stroke();
      });
      c.globalAlpha = 1;
    }

    function paint() {
      var m = ease(0, 1, flat);
      openValleys(shown);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.drawImage(base, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintRim(ctx, m);
      paintStrip(ctx, m);
      paintLinks(ctx, m);
    }

    /* Time. Frames are only asked for while something is moving. */

    var calm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    var watched = 'IntersectionObserver' in window;
    var time = watched && !calm.matches ? LEAD : REST, shown = time;
    var flat = 0, flatGoal = 0, playing = false, stopAt = LAST;
    var raf = 0, last = 0, seen = !watched, ready = false, stale = true, touched = false, wantIntro = false;

    function wake(force) {
      if (!raf && ready && (seen || force)) raf = requestAnimationFrame(frame);
    }

    function frame(now) {
      var dt = last ? Math.min(0.08, (now - last) / 1000) : 0, busy = false, quick = calm.matches;
      raf = 0;
      last = now;
      if (stale) {
        if (!measure()) { last = 0; return; }
        stale = false;
      }
      if (playing) {
        time = Math.min(stopAt, time + dt);
        if (time >= stopAt) setPlaying(false); else busy = true;
        shown = time;
      } else if (time !== shown) {
        shown = quick ? time : shown + (time - shown) * (1 - Math.exp(-dt * 18));
        if (Math.abs(time - shown) < 0.004) shown = time; else busy = true;
      }
      if (flat !== flatGoal) {
        flat = quick ? flatGoal : flatGoal > flat ? Math.min(1, flat + dt / 0.9) : Math.max(0, flat - dt / 0.9);
        if (flat !== flatGoal) busy = true;
      }
      if (corona && coronaMix < 1) {
        coronaMix = quick ? 1 : Math.min(1, coronaMix + dt / 0.6);
        paintBase();
        if (coronaMix < 1) busy = true;
      }
      paint();
      tell();
      if (busy) wake();
      if (!raf) last = 0;
    }

    function setPlaying(on) {
      if (playing === on) return;
      playing = on;
      playButton.classList.toggle('is-on', on);
      playButton.setAttribute('aria-label', on ? 'Pause' : 'Play');
    }

    function takeOver() {
      if (!touched) statusLine.setAttribute('aria-live', 'polite');
      touched = true;
      wantIntro = false;
      stopAt = LAST;
      setPlaying(false);
    }

    function toggle() {
      var was = playing;
      takeOver();
      if (!was) {
        if (time > LAST - 0.05) time = shown = LEAD;
        setPlaying(true);
      }
      wake();
    }

    // The light returns once by itself when the scene first comes into view.
    function intro() {
      if (touched || calm.matches) return;
      if (!corona) { wantIntro = true; return; }
      wantIntro = false;
      stopAt = REST;
      setPlaying(true);
      wake();
    }

    /* Words and controls. */

    var NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
    var said = '', stamped = '';

    function along(t) { return 'calc(9px + (100% - 18px) * ' + ((t - FIRST) / (LAST - FIRST)).toFixed(4) + ')'; }

    var ticks = VALLEYS.slice().sort(function (a, b) { return a.t - b.t; }).map(function (v) {
      var i = document.createElement('i');
      i.style.left = along(v.t);
      tickBox.appendChild(i);
      return { el: i, t: v.t };
    });
    zeroLabel.style.left = along(0);
    input.style.setProperty('--z', along(0));

    function sentence(open) {
      if (!open) return 'The Sun is covered. The red glow is its chromosphere.';
      if (flatGoal) return 'With a smooth edge, the light comes back as one thin line.';
      if (open === 1) return 'First light. One pass is open and one dot shows on the rim.';
      if (open === 6) return 'Six valleys, six beads. The ridges between them still block the Sun.';
      return NUMBERS[open] + ' valleys are open. ' + NUMBERS[open] + ' dots show on the rim.';
    }

    function tell() {
      var size = Math.abs(time).toFixed(1), before = time < 0 && size !== '0.0', open = 0, words;
      ticks.forEach(function (k) {
        var lit = time > k.t;
        if (lit) open++;
        k.el.classList.toggle('is-lit', lit);
      });
      words = (before ? '\u2212' : '+') + size + ' s';
      if (words !== stamped) {
        stamped = words;
        clock.textContent = words;
        input.style.setProperty('--e', along(Math.max(0, time)));
        if (parseFloat(input.value).toFixed(1) !== time.toFixed(1)) input.value = time.toFixed(1);
        input.setAttribute('aria-valuetext', size + ' seconds ' + (before ? 'before' : 'after') + ' first light' +
          (flatGoal ? '' : ', ' + open + (open === 1 ? ' bead' : ' beads')));
      }
      words = sentence(open);
      if (words !== said) {
        said = words;
        statusLine.textContent = words;
      }
    }

    input.addEventListener('input', function () {
      takeOver();
      time = parseFloat(input.value);
      wake();
    });

    input.addEventListener('pointerdown', takeOver);

    input.addEventListener('keydown', function (e) {
      if (e.key !== ' ' && e.key !== 'Spacebar') return;
      e.preventDefault();
      toggle();
    });

    playButton.addEventListener('click', toggle);

    root.querySelectorAll('.bb-edge input').forEach(function (choice) {
      choice.addEventListener('change', function () {
        if (!choice.checked) return;
        flatGoal = choice.value === 'smooth' ? 1 : 0;
        root.classList.toggle('is-smooth', flatGoal === 1);
        stamped = '';
        wake();
      });
    });

    // The strip can be dragged sideways as well.
    var drag = null;

    stripBox.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      takeOver();
      drag = { id: e.pointerId, x: e.clientX, t: time, pace: Math.min(60, W / 16) };
      if (stripBox.setPointerCapture) stripBox.setPointerCapture(e.pointerId);
    });

    stripBox.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      time = clamp(drag.t + (e.clientX - drag.x) / drag.pace, FIRST, LAST);
      wake();
    });

    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (name) {
      stripBox.addEventListener(name, function () { drag = null; });
    });

    /* Out to the film. */

    find('.bb-go').addEventListener('click', function () {
      takeOver();
      if (typeof window.playFilm === 'function') window.playFilm(parseFloat(this.getAttribute('data-film')));
    });

    find('.bb-still').addEventListener('click', function (e) {
      if (typeof window.openStill !== 'function' || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      window.openStill(this.getAttribute('href'), this.getAttribute('data-caption'));
    });

    /* Coming and going. */

    function prepare() {
      if (ready) return;
      ready = true;
      makeLight();
      wake(true);
    }

    function resized() {
      stale = true;
      wake();
    }

    if ('ResizeObserver' in window) new ResizeObserver(resized).observe(scene);
    else window.addEventListener('resize', resized);

    tell();

    if (!watched) {
      prepare();
      return;
    }

    var ahead = new IntersectionObserver(function (list) {
      if (!list.some(function (e) { return e.isIntersecting; })) return;
      ahead.disconnect();
      prepare();
    }, { rootMargin: '900px 0px' });
    ahead.observe(scene);

    new IntersectionObserver(function (list) {
      seen = list[list.length - 1].isIntersecting;
      last = 0;
      if (seen) { prepare(); wake(); }
    }).observe(scene);

    var arrive = new IntersectionObserver(function (list) {
      if (!list.some(function (e) { return e.isIntersecting; })) return;
      arrive.disconnect();
      intro();
    }, { threshold: 0.6 });
    arrive.observe(moonBox);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
