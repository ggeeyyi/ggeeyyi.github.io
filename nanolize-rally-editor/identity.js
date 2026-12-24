window.drawRallyBrand = function (ctx, frame, assets, telemetry) {
  const f = Number(frame) || 0;
  if (f >= 2440) return;

  const WHITE = '#ffffff', BLACK = '#000000', GREEN = '#76b900', LIME = '#a9e516';
  const SLATE = '#5b6672', COOL = '#cbd2d9', MIST = '#e4e8ec';
  const LEAN = 0.25;      // one slant shared by every angled shape
  const M = 30;           // inset from every panel edge
  const RPM_FULL = 7600;
  const SHOTS = [
    [480, 'Chassis'], [780, 'Windshield'], [935, 'Paddle shift'],
    [1072, 'Suspension'], [1278, 'Camera view']
  ];
  const art = assets || {}, data = telemetry || {};

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const unit = (v) => clamp(v, 0, 1);
  const inOut = (t) => t * t * (3 - 2 * t);
  const enter = (start) => 1 - Math.pow(1 - unit((f - start + 1) / 24), 3);
  const num = (key, fallback = 0) => (Number.isFinite(data[key]) ? data[key] : fallback);
  const mix = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';

  // Type: words are placed by their ink edges, figures sit in equal-width cells.
  const font = (weight, size) => {
    ctx.font = Math.min(700, Math.round(weight / 100) * 100) + ' ' + size +
      'px "OpenAI Sans", RallySans, Arial, sans-serif';
    ctx.letterSpacing = (size > 28 ? -0.01 * size : 0) + 'px';
  };
  const ink = (s) => {
    const m = ctx.measureText(s), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight;
    return Number.isFinite(l) && Number.isFinite(r) ? { l: -l, r: r } : { l: 0, r: m.width };
  };
  const capOf = (weight, size, glyph) => {
    font(weight, size);
    return Math.round(ctx.measureText(glyph).actualBoundingBoxAscent || size * 0.71);
  };
  const say = (s, x, y, weight, size, color, align = 0) => { // align: 0 left, 0.5 centre, 1 right
    font(weight, size);
    const b = ink(s), pen = x - b.l - (b.r - b.l) * align;
    ctx.fillStyle = color;
    ctx.fillText(s, pen, y);
    return pen + (align === 1 ? b.l : b.r); // opposite ink edge
  };
  const figures = (s, right, y, weight, size, color) => {
    font(weight, size);
    let cell = 0;
    for (let d = 0; d < 10; d++) cell = Math.max(cell, ctx.measureText(String(d)).width);
    ctx.fillStyle = color;
    for (let i = s.length - 1; i >= 0; i--) {
      const w = ctx.measureText(s[i]).width, step = s[i] >= '0' && s[i] <= '9' ? cell : w;
      right -= step;
      ctx.fillText(s[i], right + (step - w) / 2, y);
    }
    return right; // left edge of the run
  };

  const poly = (pts) => {
    pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    ctx.closePath();
  };
  const shape = (pts, color) => {
    ctx.beginPath();
    poly(pts);
    ctx.fillStyle = color;
    ctx.fill();
  };
  const slab = (x, y, w, h, r, color) => { // leaning bar; x is its bottom-left corner
    const k = h * LEAN, c = [[x + k, y], [x + k + w, y], [x + w, y + h], [x, y + h]];
    ctx.beginPath();
    ctx.moveTo(x + k + w / 2, y);
    for (let i = 1; i < 5; i++) ctx.arcTo(...c[i % 4], ...c[(i + 1) % 4], r);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  const ratio = (img, fallback) => {
    const w = img && (img.naturalWidth || img.width), h = img && (img.naturalHeight || img.height);
    return w > 0 && h > 0 ? w / h : fallback;
  };
  const logo = (img, right, top, h) => {
    const w = h * ratio(img, 0);
    if (w) ctx.drawImage(img, right - w, top, w, h);
  };

  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'none';
  ctx.shadowColor = 'transparent';
  ctx.setLineDash([]);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'butt';
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fontKerning = 'normal';
  ctx.textRendering = 'geometricPrecision';
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.fillStyle = WHITE;
  ctx.fillRect(0, 0, 1920, 90);
  ctx.fillRect(0, 630, 1920, 90);

  // ---------- Upper rail ----------
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 1920, 90);
  ctx.clip();

  // 37px, stepping down only if a wide font would crowd the NVIDIA logo.
  const nvLeft = 960 - M - 28 * ratio(art.nvidia, 5.4);
  let px = 38, span;
  do {
    px -= 1;
    font(500, px);
    span = 30;
    for (const s of ['GPT-6.3 Astra', '+', 'nano-code2video']) {
      const b = ink(s);
      span += b.r - b.l;
    }
  } while (px > 32 && M + span + 104 > nvLeft - 24);

  const cap = capOf(500, px, 'H'), hy = Math.round(45 + cap / 2);
  const slash = (x) => { // cap-height separator; returns where the next word starts
    slab(x + 16, hy - cap, 2.2, cap, 0.5, '#b4bdc6');
    return x + 32.2 + cap * LEAN;
  };

  let x = say('GPT-6.3 Astra', M, hy, 500, px, BLACK);
  x = say('+', x + 15, hy, 400, px, BLACK);
  const brandEnd = say('nano-code2video', x + 15, hy, 600, px, GREEN);
  logo(art.nvidia, 960 - M, hy - cap / 2 - 14, 28);

  if (f < 480) {
    say('GPT-Ada', 960 + M, hy, 500, px, BLACK);
    const h = cap / 0.77; // wordmark capitals match the type; its baseline sits ~78% down the crop
    const wordRight = 1920 - M;
    const wordLeft = wordRight - h * ratio(art.openai, 3.62);
    // The official SVG has a half-width square of ink and equal margins.
    const d = Math.round(cap * 1.34), gap = Math.round(cap * 0.54);
    logo(art.blossom, wordLeft - gap + d / 2, 45 - d, 2 * d);
    logo(art.openai, wordRight, hy - h * 0.78, h);
  } else {
    const p = enter(480);
    ctx.globalAlpha = p;
    logo(art.nvidia, 1920 - M, hy - cap / 2 - 14, 28);

    if (f < 1408) {
      const shot = SHOTS.filter((s) => s[0] <= f).pop(), q = enter(shot[0]);
      const lx = slash(say('Blender', 960 + M - (1 - p) * 20, hy, 500, px, BLACK));
      ctx.globalAlpha = q;
      say(shot[1], lx - (1 - q) * 14, hy, 400, px, SLATE);
      if (shot[1] === 'Suspension') {
        const mm = Math.round(num('suspension')), zero = 1465;
        const pos = zero + clamp(mm * .59, -38, 38);
        say('RL', 1406, hy - 3, 600, 20, SLATE, 1);
        ctx.fillStyle = MIST; ctx.fillRect(zero - 40, 41, 80, 9);
        ctx.fillStyle = GREEN; ctx.fillRect(Math.min(zero, pos), 41, Math.abs(pos - zero), 9);
        ctx.fillStyle = SLATE; ctx.fillRect(zero - 1, 37, 2, 17);
        ctx.fillStyle = GREEN; ctx.fillRect(pos - 2, 36, 4, 19);
        figures((mm >= 0 ? '+' : '') + mm, 1574, hy - 3, 650, 24, BLACK);
        say('mm', 1581, hy - 3, 500, 19, SLATE);
      }
    } else {
      const w = enter(1408), t = inOut(unit((f - 1447) / 32)); // 0 at the click, 1 at f1479
      ctx.globalAlpha = w;
      say('Rainy', slash(brandEnd) - (1 - w) * 14, hy, 500, 24, SLATE);

      const tx = say('Weather', 960 + M - (1 - w) * 20, hy, 500, px, BLACK) + 28;
      const ty = Math.round(45 + capOf(600, 20, 'H') / 2);
      slab(tx, 26, 196, 38, 5, MIST);
      slab(tx + 3.75 + 95 * t, 29, 95, 32, 4, mix([195, 204, 213], [118, 185, 0], t));
      say('Rainy', tx + 55.25, ty, 600, 20, mix([0, 0, 0], [91, 102, 114], t), 0.5);
      say('Sunny', tx + 150.25, ty, 600, 20, mix([91, 102, 114], [0, 0, 0], t), 0.5);

      const out = unit((f - 1459) / 20);
      if (f >= 1414 && out < 1) {
        const go = inOut(unit((f - 1414) / 28));
        const press = f < 1447 ? unit((f - 1443) / 4) : 1 - unit((f - 1447) / 8);
        const ring = unit((f - 1447) / 18), zoom = 1.35 - 0.2 * press;
        if (f >= 1447 && ring < 1) {
          ctx.globalAlpha = 0.45 * (1 - ring);
          ctx.beginPath();
          ctx.arc(tx + 172, 53, 5 + 19 * ring, 0, Math.PI * 2);
          ctx.strokeStyle = BLACK;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.save();
        ctx.globalAlpha = unit((f - 1413) / 8) * (1 - out);
        ctx.translate(tx + 172 + (1 - go) * 130 + out * 22, 53 + (1 - go) * 6 + out * 6);
        ctx.scale(zoom, zoom);
        ctx.beginPath();
        poly([[0, 0], [0, 17], [4, 13.4], [6.7, 19.6], [9.3, 18.5], [6.7, 12.4], [12.2, 12.2]]);
        ctx.strokeStyle = WHITE;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = BLACK;
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = COOL;
  ctx.fillRect(959, 20, 2, 50);
  ctx.restore();

  // ---------- Lower rail: type, gauge, road and car share one baseline ----------
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 630, 1920, 90);
  ctx.clip();

  const nCap = capOf(700, 48, '7'), base = Math.round(675 + nCap / 2);
  const gear = Math.round(num('gear')), rpm = Math.max(0, num('rpm'));

  slab(M, 644, 70, 62, 5, GREEN);
  say(gear > 0 ? String(gear) : gear < 0 ? 'R' : 'N', M + 42.75, base, 800, 48, BLACK, 0.5);

  figures(String(Math.round(Math.max(0, num('kmh')))), 230, base, 700, 48, BLACK);
  say('km/h', 238, base, 600, 18, BLACK);

  for (let i = 0; i < 24; i++) {
    const h = 12 + (nCap - 12) * i / 23, gx = 326 + i * 12;
    slab(gx, base - h, 8, h, 1.2, MIST);
    ctx.globalAlpha = unit(rpm / RPM_FULL * 24 - i);
    slab(gx, base - h, 8, h, 1.2, GREEN);
    ctx.globalAlpha = 1;
  }
  figures(String(Math.round(rpm)), 712, base, 700, 30, BLACK);
  const x0 = Math.round(say('rpm', 719, base, 500, 18, SLATE) + 50);

  let rx = 1920 - M;
  rx = figures(clamp(num('rate', 1), 0, 9).toFixed(3).replace(/0$/, '') + '\u00d7', rx, base, 700, 30, BLACK);
  rx = say('s', rx - 40, base, 500, 18, SLATE, 1);
  rx = figures(Math.max(0, num('sec')).toFixed(2).padStart(5, '0'), rx - 6, base, 700, 30, BLACK);
  const x1 = Math.round(rx - 80);

  // Road: driven part green, lane dashes, chequered finish line.
  const W = x1 - x0, done = unit(num('progress'));
  ctx.fillStyle = COOL;
  ctx.fillRect(x0, base, W, 8);
  ctx.fillStyle = GREEN;
  ctx.fillRect(x0, base, W * done, 8);
  ctx.fillStyle = WHITE;
  for (let d = x0 + 12; d < x1 - 26; d += 24) ctx.fillRect(d, base + 3, 12, 2);
  for (let i = 0; i < 6; i++) {
    const col = i % 3, row = i < 3 ? 0 : 1;
    ctx.fillStyle = (col + row) % 2 ? WHITE : BLACK;
    ctx.fillRect(x1 - 12 + col * 4, base + row * 4, 4, 4);
  }

  // Flag: pinned at the pole, rippling as a pure function of frame.
  const top = base - nCap - 2;
  ctx.fillStyle = BLACK;
  ctx.fillRect(x1 + 1, top, 2, nCap + 10);
  const knot = (c, r) => [x1 + 3 + c * 5.4, top + 1 + r * 5.4 + Math.sin(f * 0.14 - c * 0.9) * 0.32 * c];
  for (let c = 0; c < 5; c++) {
    for (let r = c % 2; r < 3; r += 2) {
      shape([knot(c, r), knot(c + 1, r), knot(c + 1, r + 1), knot(c, r + 1)], BLACK);
    }
  }
  ctx.beginPath();
  poly([0, 1, 2, 3, 4, 5].map((c) => knot(c, 0)).concat([5, 4, 3, 2, 1, 0].map((c) => knot(c, 3))));
  ctx.strokeStyle = BLACK;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Car: tail on the start line at 0, nose on the finish at 1, wheels roll with distance.
  const S = 1.2, travel = (W - 60 * S) * done, spin = travel / (5.4 * S);
  ctx.translate(x0 + travel, base);
  ctx.scale(S, S);
  shape([[-1.4, -24.2], [8.6, -23.4], [8.6, -21.2], [-0.8, -22.2]], BLACK);              // rear wing
  shape([[16.5, -21.9], [21.5, -23.6], [23.5, -21.9]], BLACK);                           // roof scoop
  ctx.beginPath();
  ctx.moveTo(3, -4);
  ctx.lineTo(1, -9.5);
  ctx.quadraticCurveTo(0.8, -12.5, 2.6, -13.6);
  ctx.lineTo(6.6, -20.2);
  ctx.quadraticCurveTo(7.4, -21.4, 9.4, -21.6);
  ctx.quadraticCurveTo(20, -22.6, 28.5, -21);
  ctx.lineTo(38.6, -14.4);
  ctx.quadraticCurveTo(50, -13.4, 56.2, -11);
  ctx.quadraticCurveTo(59.4, -9.6, 59.6, -6.2);
  ctx.lineTo(58.6, -4);
  ctx.closePath();
  ctx.fillStyle = LIME;
  ctx.fill();
  ctx.strokeStyle = '#5f9a00';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  shape([[9.4, -14.8], [12, -19.6], [20, -20.2], [27.4, -19.4], [34.6, -14.8]], BLACK);  // glass
  shape([[20.4, -20.4], [22.2, -20.4], [21.6, -14.6], [19.8, -14.6]], LIME);             // pillar
  shape([[27, -13], [31, -13], [28.9, -4.6], [24.9, -4.6]], BLACK);                      // livery
  shape([[32.6, -13], [34, -13], [31.9, -4.6], [30.5, -4.6]], BLACK);
  shape([[51.4, -12], [57, -10], [54.2, -9.2]], WHITE);                                  // headlight
  shape([[18.5, -5], [41, -5], [41, -3.4], [18.5, -3.4]], BLACK);                        // sill
  shape([[5.8, -4.8], [7, -4.8], [6, -0.9], [4.8, -0.9]], BLACK);                        // mud flaps
  shape([[40.2, -4.8], [41.4, -4.8], [40.4, -0.9], [39.2, -0.9]], BLACK);
  [12.5, 47].forEach((wx) => {
    [[5.4, BLACK], [3.2, MIST]].forEach((d) => {
      ctx.beginPath();
      ctx.arc(wx, -5.4, d[0], 0, Math.PI * 2);
      ctx.fillStyle = d[1];
      ctx.fill();
    });
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = spin + i * Math.PI / 3, dx = Math.cos(a) * 3.2, dy = Math.sin(a) * 3.2;
      ctx.moveTo(wx - dx, -5.4 - dy);
      ctx.lineTo(wx + dx, -5.4 + dy);
    }
    ctx.strokeStyle = BLACK;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  });
  ctx.restore();

  ctx.restore();
};
