/* Done by hand. A pen recorder that follows the hands through three shots of the film. */
(() => {
  'use strict';
  const root = document.querySelector('#hands .hd');
  if (!root || !window.frameClip) return;

  const $ = s => root.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const FPS = 24;

  /* Two scales over the same printed grid of 18 columns: where zero sits, and what one column is worth. */
  const CM = { zero: 9, column: 10, marks: [-80, -60, -40, -20, 0, 20, 40, 60, 80], print: v => Math.abs(v / 10),
    read: v => `${Math.abs(v / 10).toFixed(1)} cm ${v < 0 ? 'forward' : 'aft'}` };
  const DEGREES = { zero: 2, column: 20, marks: [0, 100, 200, 300], print: v => `${v / 10}°`, read: v => `${(v / 10).toFixed(1)}°` };

  /* The numbers that move the hands in the film, one for every frame.
     value  the cloth in millimetres from the middle of the clover, aft positive, or the knob in tenths of a degree
     load   how hard the hand presses, from 0 to 100, which sets the weight of the line
     lines  what happens, from the given frame of the shot, counted from 1
     notes  the same in pencil: frame, column, words, and how they align. title places the name of the shot. */
  const SHOTS = [
    {
      name: 'Roof', film: 278, title: [3, 17.6, 'right'], scale: CM, what: 'Cloth, fore and aft',
      value: [-44, -51, -57, -62, -65, -64, -58, -47, -35, -21, -10, 0, 10, 20, 28, 36, 43, 49, 53, 54, 52, 49, 44, 38, 32, 25, 15, 6, -4, -14, -25, -35, -41, -44, -40, -30, -18, -5, 5, 13, 21, 28, 32, 32, 26, 14, 1, -13, -22, -26, -21, -8, 9, 25, 38, 48, 57, 66, 74, 79, 82, 81, 77, 70, 63, 56, 50, 44, 38, 32, 25, 18, 12, 6, 1, -5, -10, -15, -19, -24, -29, -34, -40],
      load: [46, 48, 50, 52, 54, 58, 64, 71, 78, 85, 90, 93, 94, 94, 93, 92, 89, 84, 80, 78, 79, 83, 87, 91, 94, 96, 98, 97, 95, 92, 88, 84, 80, 76, 71, 65, 60, 54, 50, 46, 42, 39, 38, 40, 45, 53, 62, 71, 80, 86, 91, 94, 97, 97, 96, 92, 87, 80, 73, 66, 60, 55, 49, 44, 40, 36, 34, 33, 34, 37, 42, 46, 50, 53, 55, 56, 58, 60, 61, 62, 63, 64, 65],
      lines: [
        [1, 'The cloth is already moving as the shot begins.'],
        [20, 'Back the other way, with the hardest press of all.'],
        [36, 'The pressure comes off and the strokes shorten.'],
        [50, 'One firm stroke aft.'],
        [61, 'The last stroke is the longest, 12\u00a0cm forward.']
      ],
      notes: [[29, 11.6, 'bears down', 'left'], [44, 13, 'lighter', 'left'], [70, 8.2, 'slow pull', 'right']]
    },
    {
      name: 'Rack', film: 1938, title: [9, .4, 'left'], scale: DEGREES, what: 'Knob, from the start of the shot',
      value: [0, 2, 22, 65, 126, 193, 251, 287, 299, 300, 300, 300, 300, 300, 300, 300, 300, 300, 300, 300, 300, 298, 291, 279, 264, 248, 235, 225, 221, 220, 220, 221, 222, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223],
      load: [41, 55, 70, 82, 87, 85, 75, 61, 46, 34, 25, 19, 16, 15, 15, 15, 16, 18, 21, 26, 32, 40, 47, 52, 54, 52, 47, 40, 32, 26, 21, 18, 16, 15, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14],
      lines: [
        [1, 'The knob turns 30 degrees in a third of a second.'],
        [11, 'The hand stops. The eyes go up to the instrument.'],
        [21, 'Still looking up, the hand takes back eight degrees.'],
        [29, 'A glance at the clock.'],
        [36, 'The eyes return to the knob. The head follows.']
      ],
      notes: [[11, 14.4, '30°', 'right'], [19, 16.2, 'looks up', 'right'], [27, 12.6, '8° back', 'right'], [34, 12.2, 'the clock', 'right'], [43, 12.2, 'looks down', 'right']]
    },
    {
      name: 'Knob', film: 2133, title: [3, 17.6, 'right'], scale: DEGREES, what: 'Knob, from the start of the shot',
      value: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 6, 7, 8, 10, 11, 13, 15, 17, 20, 22, 24, 26, 27, 28, 29, 30, 31, 33, 36, 41, 46, 52, 58, 65, 71, 78, 83, 88, 92, 96, 99, 101, 103, 104, 104, 105, 105, 105, 105, 106, 107, 108, 110, 113, 117, 122, 127, 132, 137, 141, 145, 149, 151, 152, 153, 153, 153, 153, 152, 151, 151, 150, 150, 149, 149, 149, 149, 149, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 148, 149],
      load: [0, 1, 3, 4, 5, 6, 8, 9, 10, 11, 13, 14, 15, 17, 18, 20, 21, 22, 24, 25, 26, 28, 29, 30, 32, 33, 35, 36, 38, 39, 41, 43, 45, 46, 48, 50, 51, 53, 55, 57, 58, 60, 62, 63, 65, 67, 69, 70, 71, 71, 71, 70, 70, 69, 69, 69, 68, 68, 67, 67, 66, 66, 66, 67, 69, 71, 73, 74, 76, 78, 80, 82, 84, 86, 88, 90, 91, 93, 95, 97, 98, 96, 93, 89, 84, 79, 75, 70, 66, 61, 57, 53, 51, 49, 47, 45, 44, 42, 40, 39, 37, 35, 34, 32, 31, 29, 27, 26, 24, 22, 21, 19, 17, 16, 15, 14, 14, 13, 13, 13, 12, 12, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 9, 9, 9, 9, 8, 8, 8, 8, 8, 8, 7, 7],
      lines: [
        [1, 'The fingers take up slack. The knob barely moves.'],
        [25, 'It begins to give.'],
        [44, 'It breaks free and turns 7 degrees in 15 frames.'],
        [59, 'A pause to read the white mark.'],
        [70, 'A last push to 15 degrees.'],
        [83, 'It eases back half a degree, and the hand stays.']
      ],
      notes: [[14, 3.2, 'taking up slack', 'left'], [50, 7.4, 'breaks free', 'left'], [65, 8.4, 'reads the mark', 'left'], [82, 10.8, '15°', 'left'], [104, 10.6, 'holds', 'left']]
    }
  ];
  let count = 0;
  for (const s of SHOTS) { s.start = count; count += s.value.length; }
  const LAST = count - 1;
  const shotAt = f => SHOTS.findLast(s => f >= s.start);

  /* The values are smooth in the film, so the line between two frames is a curve through their neighbours. */
  const between = (list, t) => {
    const i = Math.floor(t), u = t - i, n = list.length - 1;
    const p = k => list[Math.min(n, Math.max(0, k))];
    const a = p(i), b = p(i + 1), from = (b - p(i - 1)) / 2, to = (p(i + 2) - a) / 2;
    return a + u * (from + u * (3 * (b - a) - 2 * from - to + u * (2 * (a - b) + from + to)));
  };

  /* Chart -------------------------------------------------------------------- */

  const canvas = $('canvas'), ctx = canvas.getContext('2d');
  const INK = '#1c2740', RULE = '142,78,50', BAR = 34, LEFT = 54, RIGHT = 28;
  let W = 0, H = 0, D = 1, column = 0, feed = 0, nib = 0, shade = null;

  /* Paper fibres. One small tile, and it moves with the paper. */
  const fibres = document.createElement('canvas');
  fibres.width = fibres.height = 128;
  {
    const g = fibres.getContext('2d'), tile = g.createImageData(128, 128);
    let seed = 1973;
    for (let i = 0; i < tile.data.length; i += 4) {
      seed = seed * 16807 % 2147483647;
      const v = seed / 2147483647;
      tile.data.set(v > .5 ? [255, 250, 236, (v - .5) * 46] : [96, 64, 34, (.5 - v) * 38], i);
    }
    g.putImageData(tile, 0, 0);
  }

  function measure() {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 3);
    if (!w || !h || (w === W && h === H && d === D)) return false;
    W = w; H = h; D = d;
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
    column = (W - LEFT - RIGHT) / 18;
    feed = column / 4;                                  // the squares are square: four frames deep, one column wide
    nib = BAR + Math.round((H - BAR) * .27);
    const fall = (y0, y1, a, b) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(28,15,4,${a})`); g.addColorStop(1, `rgba(28,15,4,${b})`); return g; };
    shade = [[BAR, 26, fall(BAR, BAR + 26, .5, 0)], [H - 70, 70, fall(H - 70, H, 0, .4)]];
    return true;
  }

  const place = (shot, v) => LEFT + (shot.scale.zero + v / shot.scale.column) * column;

  function paper(at) {
    ctx.fillStyle = '#ddd0b0';
    ctx.fillRect(0, BAR, W, H);
    ctx.save();
    ctx.translate(0, at * feed % 128);
    ctx.fillStyle = ctx.createPattern(fibres, 'repeat');
    ctx.fillRect(0, -128, W, H + 256);
    ctx.restore();

    ctx.lineWidth = 1;
    for (let j = 0; j <= 36; j++) {
      const x = LEFT + j * column / 2;
      ctx.strokeStyle = `rgba(${RULE},${j % 2 ? .13 : .3})`;
      ctx.beginPath(); ctx.moveTo(x, BAR); ctx.lineTo(x, H); ctx.stroke();
    }

    ctx.font = '500 9.5px "Geist Mono", ui-monospace, monospace';
    ctx.textAlign = 'right';
    const first = Math.floor(at - (H - nib) / feed) - 1, final = Math.ceil(at + (nib - BAR) / feed) + 1;
    for (let i = first; i <= final; i++) {
      const y = nib + (at - i) * feed, shot = shotAt(Math.max(0, i)), film = shot.film + i - shot.start;
      if (((i % 8) + 8) % 8 === 4) {                    // transport holes
        for (const x of [11, W - 11]) {
          ctx.fillStyle = '#15100b';
          ctx.beginPath(); ctx.arc(x, y, 3.7, 0, 7); ctx.fill();
          ctx.strokeStyle = 'rgba(255,248,228,.5)';
          ctx.beginPath(); ctx.arc(x, y + .4, 4.1, .5, 2.6); ctx.stroke();
        }
      }
      if (film % 2) continue;
      const second = film % 24 === 0;
      ctx.strokeStyle = `rgba(${RULE},${second ? .72 : film % 4 ? .13 : .3})`;
      ctx.beginPath(); ctx.moveTo(second ? LEFT - 5 : LEFT, y); ctx.lineTo(W - RIGHT, y); ctx.stroke();
      if (second) {                                     // the film's own clock, printed once a second
        ctx.fillStyle = `rgba(${RULE},.95)`;
        ctx.fillText(stamp(film / FPS), LEFT - 8, y + 3.2);
      }
    }
  }

  const hand = size => `500 ${size}px Caveat, "Segoe Print", "Bradley Hand", cursive`;

  function record(shot, at) {
    const now = at - shot.start, to = Math.min(shot.value.length - 1, now);
    const y = t => nib + (now - t) * feed;
    if (y(shot.value.length + 6) > H || y(-6) < BAR) return;

    /* The three shots are spliced together, and each carries its name in soft pencil. */
    if (shot.start) {
      const cut = y(-.5);
      ctx.fillStyle = 'rgba(255,251,238,.42)';
      ctx.fillRect(0, cut - 9, W, 18);
      ctx.fillStyle = 'rgba(70,42,20,.6)';
      ctx.fillRect(0, cut - .5, W, 1);
    }
    ctx.font = hand(19);
    ctx.textAlign = shot.title[2];
    ctx.fillStyle = 'rgba(66,52,40,.9)';
    ctx.fillText(shot.name, LEFT + shot.title[1] * column, y(shot.title[0]));

    if (to < 0) return;
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    let px, py;
    for (let t = Math.max(0, Math.floor(now - (H - nib) / feed) - 1); ; t = Math.min(to, t + .25)) {
      const x = place(shot, between(shot.value, t)), h = y(t);
      if (px !== undefined) {
        ctx.lineWidth = .8 + .026 * between(shot.load, t);
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, h); ctx.stroke();
      }
      px = x; py = h;
      if (t >= to) break;
    }

    ctx.font = hand(21);
    for (const [frame, col, words, side] of shot.notes) {
      const age = now - frame + 1;
      if (age <= 0) continue;
      ctx.globalAlpha = calm ? 1 : Math.min(1, age / 4);
      ctx.fillStyle = '#b02f18';
      ctx.textAlign = side;
      ctx.fillText(words, LEFT + col * column, y(frame - 1) + 5);
    }
    ctx.globalAlpha = 1;
  }

  /* The arm comes in from the right, as it does on the recorder in the film. */
  function pen(x) {
    const far = W + 12, rise = (far - x) * .1, end = x + 17;
    const steel = ctx.createLinearGradient(0, nib - 22, 0, nib);
    steel.addColorStop(0, '#aeb6bf'); steel.addColorStop(.45, '#5a636d'); steel.addColorStop(1, '#1b2026');
    ctx.save();
    ctx.shadowColor = 'rgba(34,18,4,.55)';
    ctx.shadowBlur = 7 * D; ctx.shadowOffsetX = 2 * D; ctx.shadowOffsetY = 9 * D;
    ctx.fillStyle = steel;
    ctx.beginPath();
    ctx.moveTo(end, nib - 10.5); ctx.lineTo(far, nib - 12 - rise); ctx.lineTo(far, nib - 3 - rise); ctx.lineTo(end, nib - 5.5);
    ctx.fill();
    ctx.fillStyle = '#15191e';
    ctx.beginPath(); ctx.moveTo(x, nib); ctx.lineTo(x + 9, nib - 9.5); ctx.lineTo(x + 14, nib - 4); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.42)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(end, nib - 9.8); ctx.lineTo(far, nib - 11.2 - rise); ctx.stroke();
    ctx.fillStyle = '#c1954e';
    ctx.beginPath(); ctx.arc(x + 15.5, nib - 8, 4.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#4a3416';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x + 13, nib - 6); ctx.lineTo(x + 18, nib - 10); ctx.stroke();
  }

  function ruler(shot, x) {
    const face = ctx.createLinearGradient(0, 0, 0, BAR);
    face.addColorStop(0, '#2b323b'); face.addColorStop(1, '#171c22');
    ctx.fillStyle = face;
    ctx.fillRect(0, 0, W, BAR);
    ctx.fillStyle = 'rgba(226,231,236,.62)';
    for (let j = 0; j <= 36; j++) ctx.fillRect(LEFT + j * column / 2 - .5, BAR - (j % 2 ? 4 : 7), 1, j % 2 ? 4 : 7);
    ctx.font = '500 10.5px "Geist Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d9dee3';
    for (const v of shot.scale.marks) ctx.fillText(shot.scale.print(v), place(shot, v), 17);
    const point = (at, colour) => {
      ctx.fillStyle = colour;
      ctx.beginPath(); ctx.moveTo(at - 4.5, BAR - 8); ctx.lineTo(at + 4.5, BAR - 8); ctx.lineTo(at, BAR - 1); ctx.fill();
    };
    point(place(shot, 0), '#e0474f');
    point(x, '#ffb65b');
  }

  function chart(at) {
    if (!W && !measure()) return;
    const shot = shotAt(Math.floor(at + .01)), now = Math.min(shot.value.length - 1, at - shot.start);
    const x = place(shot, between(shot.value, now));
    ctx.setTransform(D, 0, 0, D, 0, 0);
    paper(at);
    for (const s of SHOTS) record(s, at);
    for (const [y, h, fill] of shade) { ctx.fillStyle = fill; ctx.fillRect(0, y, W, h); }
    pen(x);
    ruler(shot, x);
  }

  /* Words -------------------------------------------------------------------- */

  const line = $('.hd-line'), what = $('.hd-what'), value = $('.hd-value'), clock = $('.cl-clock');
  const jump = $('.cl-from'), time = $('.cl-from time'), range = $('.cl-range'), scrub = $('.cl-scrub');
  const marks = [...root.querySelectorAll('.cl-marks button')], past = [...root.querySelectorAll('.hd-past p')];
  const say = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  let said = -1;

  function stamp(s) { return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }

  function tell(f) {
    if (f === said) return;
    said = f;
    const shot = shotAt(f), k = SHOTS.indexOf(shot), local = f - shot.start, seconds = (shot.film + local) / FPS;
    const reading = shot.scale.read(shot.value[local]);
    say(line, shot.lines.findLast(l => local + 1 >= l[0])[1]);
    say(what, shot.what);
    say(value, reading);
    say(time, stamp(seconds));
    say(clock, `${stamp(seconds)}.${Math.floor(seconds * 10 % 10)}`);
    jump.dataset.time = seconds.toFixed(3);
    scrub.style.setProperty('--from', shot.start / LAST);
    range.setAttribute('aria-valuetext', `${shot.name}, ${stamp(seconds)} in the film. ${shot.what}: ${reading}`);
    marks.forEach((b, i) => { if (i === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    past.forEach((p, i) => { p.classList.toggle('is-on', i === k); p.inert = i !== k; });
  }

  /* Clip --------------------------------------------------------------------- */

  const clip = window.frameClip(root, {
    last: LAST, rest: 34, auto: true,
    stops: SHOTS.flatMap(s => s.lines.map(l => s.start + l[0] - 1)),
    draw(at, f) { chart(at); tell(f); }
  });

  /* A note in Details can open its own shot. */
  document.querySelectorAll('a[href="#hands"][data-frame]').forEach(a => a.addEventListener('click', () => clip.open(+a.dataset.frame)));

  /* With a mouse the paper itself can be pulled through. On a touch screen it leaves scrolling to the page. */
  let grab = null, pulled = false;
  canvas.addEventListener('pointerdown', e => {
    pulled = false;
    if (e.button || e.pointerType === 'touch') return;
    grab = { y: e.clientY, at: clip.at };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!grab || (!pulled && Math.abs(e.clientY - grab.y) < 4)) return;
    pulled = true;
    clip.go(grab.at + (e.clientY - grab.y) / feed);
  });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { grab = null; });
  canvas.addEventListener('click', () => { if (!pulled) clip.toggle(); });

  new ResizeObserver(() => { if (measure()) chart(clip.at); }).observe(canvas);
  if (document.fonts) Promise.all(['500 21px Caveat', '500 10px "Geist Mono"'].map(f => document.fonts.load(f))).then(() => { if (W) chart(clip.at); }, () => {});
})();
