/* sky.js: a slowly turning picture of light points in space, drawn on a 2D canvas with its own perspective
   projection. No library, no WebGL. It keeps the look of the nanolize overview's sky: additive light, a
   pre-rendered glow for each color, far points first, brightness for the state and size for the depth, a
   camera that looks down a little, a pointer that stops the turning.

     const sky = NgSky.mount(canvas, {
       data: {nodes: [{id, x, y, z, size, state, label}], links: [[a, b], ...]},
       looks: {done: "#76B900", open: {color: "#E6ECFF", a: .5, g: .7}},      // state -> color, or a whole look
       onHover(hit) {}, onChoose(hit) {}                                       // hit: {id, x, y, node} or null
     });
     sky.states({E07: "pass"});   sky.emphasize(["E01", "E02"]);   sky.live(["E07"]);   sky.freeze(12);

   A node: id; x, y, z in any unit (y is up; the picture is centered and scaled to the stage); size (1 a leaf,
   1.4 a group, 2.4 the root); state (a name of `looks`); optional label, sats (small stars round it, 40 at
   most), ring (true: a thin yellow ring, "cannot be settled"), live (true: it beats), named (true or false:
   whether its label is written; by default the larger points' are). A link [a, b] is drawn in the look of b.
   NgSky.arrange(data, seed) gives places to nodes that have none (a plain tree round its root).

   The canvas needs a size from the page's stylesheet (width and height, for example 100% of a box); the view
   sets its pixel size (the device's ratio, 2 at most) and follows its resizing. */
(function (root) {
  "use strict";

  const TAU = Math.PI * 2, GOLD = Math.PI * (3 - Math.sqrt(5)), RAD = Math.PI / 180;
  const SPIN = .07;                 // radians a second: one turn in about 90 seconds
  const ROT0 = .55;                 // the turn the picture opens at
  const TILT = 17;                  // degrees the eye stands above the picture; a tall stage adds up to 21, a handful of points up to 16
  const EYE = 3.1;                  // the eye's distance in scene radii: a point at depth z is drawn EYE / (EYE - z) times as large
  const REACH = 22;                 // px within which the pointer picks a point
  const LOOK_DUR = .7;              // seconds a point takes to change its look
  const BEAT = 2.6;                 // seconds of a live point's pulse
  const FAINT = .16;                // what is left of a point that is not emphasized
  const DEPTH = [.5, 1.2];          // brightness by distance alone: the farthest point, the nearest
  const RADIUS = 2.5;               // px of a point of size 1 at the usual scale
  const GLOW = [36, 56];            // px: the widest glow of a point of size 1 and of size 2.4 (a lone star is not a floodlight)
  const SIZE = 1.1;                 // how much of the perspective a point's size shows: depth is told by size
  const THICK = [.65, .75, .85, .94, 1.04, 1.14];      // a line is finer far from the eye and broader near it
  const DUSTS = 190, SATS = 1200, PER = 40, NAMES = 20;

  /* The light: the one place colors are written as values (a canvas reads no stylesheet). The nanolize sky's. */
  const LIGHT = {star: "230,236,255", dim: "206,214,232", green: "118,185,0", moss: "70,118,8", t5: "187,220,128",
    t7: "214,234,178", fail: "230,54,78", ring: "253,213,6", ice: "122,182,255"};
  /* A state's look. color: its light; core: a whiter heart; a: how bright; g: how wide its glow; d: how much of
     its distance shows in that brightness; line, la: the ink and strength of a line that ends at it; sa: the
     strength of its small stars; over, oa: a second ink laid on its line; halo: a soft band along it; ghost:
     drawn as a faint ring of that strength and no light; name: the ink of its label; last: drawn over the rest.
     The seven of nanolize: a point goes dim white -> brighter white -> dark green -> bright green. */
  const LOOKS = {
    cloud: {color: LIGHT.star, a: .95, g: 1, d: 1, line: LIGHT.dim, la: .3, sa: .46, name: LIGHT.dim},
    dim: {color: LIGHT.dim, a: .5, g: .7, line: LIGHT.dim, la: .19, sa: .2, name: LIGHT.dim},
    ready: {color: LIGHT.star, a: 1, g: 1.3, line: LIGHT.star, la: .6, halo: .07, sa: .52, name: LIGHT.star},
    wrote: {color: LIGHT.moss, a: .6, g: .8, line: LIGHT.moss, la: .34, sa: .26, name: LIGHT.green},
    pass: {color: LIGHT.green, core: LIGHT.t5, a: 1, g: 1.4, line: LIGHT.green, la: .66, over: LIGHT.t5, oa: .3, halo: .13, sa: .54, name: LIGHT.t7},
    fail: {color: LIGHT.fail, a: 1, g: 1.1, line: LIGHT.fail, la: .46, sa: .4, name: LIGHT.dim, last: true},
    kept: {color: LIGHT.ice, a: .86, g: 1, line: LIGHT.ice, la: .4, sa: .34, name: LIGHT.ice},
    out: {color: LIGHT.dim, a: 0, ghost: .5, line: LIGHT.dim, la: .12, sa: 0, name: LIGHT.dim}
  };

  const clamp = (value, low, high) => value < low ? low : value > high ? high : value;
  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (6 * t - 15) + 10);
  const num = (value, otherwise) => typeof value === "number" && isFinite(value) ? value : otherwise;
  const bare = () => Object.create(null);
  function hash(text) {
    const s = String(text);
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return h >>> 0;
  }
  function dice(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  // A color as "r,g,b": from that, from #rgb or #rrggbb, from rgb(...), or from [r, g, b].
  function rgb(value) {
    if (Array.isArray(value)) return value.slice(0, 3).map(part => Math.round(num(+part, 0))).join(",");
    const s = String(value == null ? "" : value).trim();
    let m = /^#([0-9a-f]{3})$/i.exec(s);
    if (m) return m[1].split("").map(part => parseInt(part + part, 16)).join(",");
    m = /^#([0-9a-f]{6})$/i.exec(s);
    if (m) return [0, 2, 4].map(at => parseInt(m[1].slice(at, at + 2), 16)).join(",");
    m = /^(?:rgba?\()?\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i.exec(s);
    return m ? m.slice(1, 4).map(Number).join(",") : LIGHT.dim;
  }
  // A whole look from a color alone or from a part of one.
  function lookOf(spec) {
    const given = spec && typeof spec === "object" && !Array.isArray(spec) ? spec : {color: spec};
    const color = rgb(given.color), a = num(given.a, 1);
    return {color, core: given.core ? rgb(given.core) : null, a, g: num(given.g, 1), d: num(given.d, .3),
      line: given.line ? rgb(given.line) : color, la: num(given.la, .4 * Math.max(a, .3)), sa: num(given.sa, .45 * a),
      over: given.over ? rgb(given.over) : null, oa: num(given.oa, .3), halo: num(given.halo, 0), ghost: num(given.ghost, 0),
      name: given.name ? rgb(given.name) : color, last: given.last === true};
  }
  // How much of its distance a look shows: all of it in a look with d 1, a part in its point, more in its lines.
  const shade = (look, b, soft) => 1 + (b - 1) * (soft ? (1 + look.d) / 2 : look.d);
  function padOf(value) {
    if (typeof value === "number") return {top: value, right: value, bottom: value, left: value};
    const p = value && typeof value === "object" ? value : {};
    return {top: num(p.top, 28), right: num(p.right, 28), bottom: num(p.bottom, 28), left: num(p.left, 28)};
  }

  /* Places for the nodes that have none: a tree round its root. A link [a, b] makes b a child of a (the first
     link that names b); what no link reaches is a root. A root's children stand round it, a child's fan out
     away from it, each generation nearer its parent and a little higher. Plain on purpose: nanolize's own
     layout (a disc for a wide stage, a spindle for a tall one, pairs eased apart on the screen) is not copied. */
  function arrange(data, seed) {
    const nodes = data && Array.isArray(data.nodes) ? data.nodes : [], links = data && Array.isArray(data.links) ? data.links : [];
    const by = bare(), kids = bare(), child = bare(), at = bare(), r = dice(hash(seed == null ? "sky" : seed));
    for (const node of nodes) if (node && node.id != null) { by[node.id] = node; kids[node.id] = []; }
    for (const pair of links) {
      if (!pair || !by[pair[0]] || !by[pair[1]] || pair[0] === pair[1] || child[pair[1]]) continue;
      kids[pair[0]].push(pair[1]); child[pair[1]] = true;
    }
    function place(id, x, y, z, reach, depth, turn) {
      at[id] = [x, y, z];
      const list = kids[id].filter(kid => !at[kid]), m = list.length, fan = depth ? Math.min(TAU * .75, .9 + .32 * m) : TAU;
      list.forEach((kid, i) => {
        if (at[kid]) return;
        const a = turn + (depth ? (m > 1 ? (i / (m - 1) - .5) * fan : 0) : i * TAU / m) + (r() - .5) * .3, far = reach * (.75 + .5 * r());
        place(kid, x + far * Math.cos(a), y + reach * (.12 + .3 * r()), z + far * Math.sin(a), reach * .45, depth + 1, a);
      });
    }
    const tops = nodes.filter(node => node && node.id != null && !child[node.id]);
    tops.forEach((node, i) => {
      const a = i * GOLD, far = tops.length > 1 ? .9 * Math.sqrt((i + .5) / tops.length) : 0;
      if (!at[node.id]) place(node.id, far * Math.cos(a), 0, far * Math.sin(a), tops.length > 1 ? .34 : .7, 0, a);
    });
    for (const node of nodes) if (node && node.id != null && !at[node.id]) place(node.id, r() - .5, 0, r() - .5, .3, 0, r() * TAU);      // (a ring of links with no root)
    return {nodes: nodes.map(node => !node || node.id == null || (num(node.x, null) !== null && num(node.y, null) !== null && num(node.z, null) !== null) ? node
      : Object.assign({}, node, {x: at[node.id][0], y: at[node.id][1], z: at[node.id][2]})), links};
  }

  /* mount(canvas, options) -> the view. options, all optional: data; looks (state -> color or look, added to
     the built-in ones); onHover, onChoose; spin (radians a second; .07; 0: it stands); tilt (degrees; 17); pad
     (px kept free at the stage's edges: a number or {top, right, bottom, left}; 28); names (false: no labels);
     dust (false: no far specks); reduced (true or false instead of the visitor's prefers-reduced-motion);
     auto (false: no loop until play()). */
  function mount(canvas, options) {
    const opt = options || {}, ctx = canvas && typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
    const doc = (canvas && canvas.ownerDocument) || root.document, win = (doc && doc.defaultView) || root;
    const looks = bare(), sprites = bare(), lots = new Map(), offs = [];
    for (const name in LOOKS) looks[name] = lookOf(LOOKS[name]);
    for (const name in (opt.looks || {})) looks[name] = lookOf(opt.looks[name]);
    const white = lookOf(LIGHT.star), speed = num(opt.spin, SPIN), near = EYE - .9;      // near: no point is drawn nearer the eye than this
    // The dust: far specks round and beyond the picture, each a place in space and how bright; they turn with it.
    const dust = new Float32Array(opt.dust === false ? 0 : 4 * DUSTS);
    for (let i = 0, r = dice(7); i < dust.length; i += 4) {
      const far = 1.1 + Math.sqrt(r()), a = r() * TAU, y = (r() * 2 - 1) * .8;
      dust[i] = far * Math.cos(a); dust[i + 1] = y * far * .7; dust[i + 2] = far * Math.sin(a); dust[i + 3] = r() * r();
    }
    let recs = [], byId = bare(), links = [], order = [];
    let W = 0, H = 0, dpr = 1, tilt = TILT * RAD, font = "11px monospace", fit = {s: 1, cx: 0, cy: 0, crowd: 1};
    let T = 0, step = 0, last = 0, raf = 0, running = opt.auto !== false, dead = false, spin = 0, phase = 0, dragged = 0;
    let hovered = null, pinned = false, drag = null, lit = null, watcher = null;

    const calm = () => opt.reduced != null ? !!opt.reduced
      : !!(typeof win.matchMedia === "function" && win.matchMedia("(prefers-reduced-motion: reduce)").matches);

    /* The glow of a color, drawn once on a small canvas of its own and stamped at any size: a bright point with a
       wide skirt, whiter at its heart where the look has one. `firm`: the same light as a disc with a short soft
       edge, the heart that tells a point from the small stars round it. */
    function sprite(look, firm) {
      const slot = look.color + "/" + (look.core || "") + (firm ? "." : "");
      if (slot in sprites) return sprites[slot];
      const rim = look.color.split(","), core = (look.core || look.color).split(",");
      let made = null;
      try {
        made = doc.createElement("canvas"); made.width = made.height = 64;
        const g = made.getContext("2d"), fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        const stops = firm ? [[0, 1], [.42, 1], [.7, .45], [1, 0]] : [[0, 1], [.11, .74], [.26, .27], [.5, .07], [1, 0]];
        for (const [at, alpha] of stops) {
          const t = Math.min(1, at / .3);       // the heart's color gives way to the rim's three tenths of the way out
          fill.addColorStop(at, "rgba(" + core.map((c, i) => Math.round(+c + (+rim[i] - +c) * t)).join(",") + "," + alpha + ")");
        }
        g.fillStyle = fill; g.fillRect(0, 0, 64, 64);
      } catch (error) { made = null; }          // no second canvas to be had: stamp() draws plain discs
      return sprites[slot] = made;
    }
    function stamp(look, x, y, half, alpha, firm) {
      if (!(alpha >= .004) || !(half > .15)) return;
      const img = sprite(look, firm);
      ctx.globalAlpha = Math.min(1, alpha);
      if (img) { ctx.drawImage(img, x - half, y - half, half * 2, half * 2); return; }
      ctx.fillStyle = "rgb(" + look.color + ")"; ctx.beginPath(); ctx.arc(x, y, Math.max(.5, half * .2), 0, TAU); ctx.fill();
    }
    /* Lines are gathered by ink, strength and width, and each lot is stroked once: 0 a straight line, 1 a bowed
       one, 2 a ring. */
    function pen(ink, alpha, wide) {
      const level = Math.round(clamp(alpha, 0, 1) * 40);
      if (level < 1) return null;
      const key = ink + "|" + level + "|" + Math.round(wide * 100);
      let lot = lots.get(key);
      if (!lot) lots.set(key, lot = {ink, alpha: level / 40, wide, data: []});
      return lot.data;
    }
    function stroke() {
      ctx.globalAlpha = 1;
      for (const lot of lots.values()) {
        const d = lot.data;
        if (!d.length) continue;
        ctx.strokeStyle = "rgba(" + lot.ink + "," + lot.alpha + ")"; ctx.lineWidth = lot.wide; ctx.beginPath();
        for (let i = 0; i < d.length;) {
          if (d[i] === 0) { ctx.moveTo(d[i + 1], d[i + 2]); ctx.lineTo(d[i + 3], d[i + 4]); i += 5; }
          else if (d[i] === 1) { ctx.moveTo(d[i + 1], d[i + 2]); ctx.quadraticCurveTo(d[i + 3], d[i + 4], d[i + 5], d[i + 6]); i += 7; }
          else { ctx.moveTo(d[i + 1] + d[i + 3], d[i + 2]); ctx.arc(d[i + 1], d[i + 2], d[i + 3], 0, TAU); i += 4; }
        }
        ctx.stroke(); d.length = 0;
      }
    }

    // The canvas's size in pixels, from the size the page's sheet gives it. True when it changed.
    function measure() {
      if (!canvas || typeof canvas.getBoundingClientRect !== "function") return false;
      const box = canvas.getBoundingClientRect(), w = Math.round(box.width), h = Math.round(box.height);
      const ratio = clamp(num(win.devicePixelRatio, 1), 1, 2);
      if (w === W && h === H && ratio === dpr) return false;
      W = w; H = h; dpr = ratio;
      canvas.width = Math.max(1, Math.round(W * dpr)); canvas.height = Math.max(1, Math.round(H * dpr));
      // A canvas the sheet gives no size takes the size of its pixels, and would grow with every measure: hold it.
      const now = canvas.getBoundingClientRect();
      if (canvas.style && (Math.round(now.width) !== W || Math.round(now.height) !== H)) { canvas.style.width = W + "px"; canvas.style.height = H + "px"; }
      let mono = "";
      try { mono = win.getComputedStyle(canvas).getPropertyValue("--mono").trim(); } catch (error) { mono = ""; }
      font = "11px " + (mono || "ui-monospace, monospace");
      for (const rec of recs) rec.tw = -1;
      return true;
    }
    /* The scale and the middle at which the picture fills the stage whichever way it is turned. What it reaches
       upward and downward over a whole turn is not alike (what is near the eye is drawn larger and, seen from
       above, lower): the middle of that reach stands at the middle of the stage. A handful of points is a small
       figure in the middle, not three points at the edges; many points are drawn smaller (crowd). */
    function refit() {
      const pad = padOf(opt.pad), aw = Math.max(40, W - pad.left - pad.right), ah = Math.max(40, H - pad.top - pad.bottom), many = Math.max(1, recs.length);
      tilt = (num(opt.tilt, TILT) + (W > 0 ? 21 * clamp((H / W - 1) / .8, 0, 1) : 0) + 16 * clamp((9 - many) / 3, 0, 1)) * RAD;
      const ct = Math.cos(tilt), st = Math.sin(tilt);
      let wide = .08, up = .08, down = .08;
      for (const rec of recs) {
        const x = rec.u[0], y = rec.u[1], z = rec.u[2], halo = rec.reach;
        for (let j = 0; j < 16; j++) {
          const a = j * TAU / 16, c = Math.cos(a), s = Math.sin(a), xr = x * c + z * s, zr = -x * s + z * c;
          const yt = y * ct - zr * st, k = EYE / (EYE - Math.min(near - .2, y * st + zr * ct));
          wide = Math.max(wide, (Math.abs(xr) + halo) * k); up = Math.max(up, (yt + halo) * k); down = Math.max(down, (halo - yt) * k);
        }
      }
      const side = Math.min(aw, ah), lift = (up - down) / 2;
      const most = many >= 20 ? Infinity : many === 1 ? .42 * side : Math.max(130, (.24 + .018 * many) * side);
      const s = Math.min(aw / 2 / wide, ah / (up + down), side * .95, most);
      fit = {s, cx: pad.left + aw / 2, cy: pad.top + ah / 2 + lift * s,
        crowd: many < 48 ? Math.min(2.2, Math.pow(48 / many, .45)) : Math.max(.6, Math.pow(48 / many, .3))};
    }

    /* The scene. A node that was there before keeps its record: a new state comes in over LOOK_DUR, nothing jumps. */
    function set(data) {
      const src = data && Array.isArray(data.nodes) ? data.nodes : [], was = byId, still = calm();
      recs = []; byId = bare();
      for (const item of src) {
        if (!item || item.id == null || byId[item.id]) continue;
        const old = was[item.id], name = looks[item.state] ? item.state : "dim";
        const rec = {id: item.id, item, label: item.label == null ? "" : String(item.label), named: item.named,
          x: num(item.x, 0), y: num(item.y, 0), z: num(item.z, 0), size: item.size > 0 ? +item.size : 1,
          sats: clamp(Math.floor(num(item.sats, 0)), 0, PER), ring: item.ring === true, live: item.live ? 1 : 0,
          lookA: old ? old.lookB : name, lookB: name, lt: old && old.lookB !== name && !still && running ? T : -1e9, mix: 1, em: old ? old.em : 1,
          beat: hash(item.id) % 628 / 100, tw: -1, u: [0, 0, 0], so: null, reach: .02,
          px: 0, py: 0, r: 0, cx: 0, cy: 0, cz: 0, k: 1, near: 1, b: 1};
        recs.push(rec); byId[rec.id] = rec;
      }
      order = recs.slice();
      links = [];
      for (const pair of (data && Array.isArray(data.links) ? data.links : [])) {
        const a = pair ? byId[pair[0]] : null, b = pair ? byId[pair[1]] : null;
        if (a && b && a !== b) links.push({a, b, bow: (hash(a.id + ">" + b.id) % 200 / 100 - 1) * .07});
      }
      /* The picture turns round the middle of its light, seen from above (each point once, and a little more
         for each of its small stars), and is scaled so that its farthest point is 1 from there. */
      let mx = 0, mz = 0, mass = 0, low = Infinity, high = -Infinity, extent = 0;
      for (const rec of recs) { const w = 1 + .15 * rec.sats; mx += rec.x * w; mz += rec.z * w; mass += w; low = Math.min(low, rec.y); high = Math.max(high, rec.y); }
      mx = mass ? mx / mass : 0; mz = mass ? mz / mass : 0;
      const my = recs.length ? (low + high) / 2 : 0;
      for (const rec of recs) extent = Math.max(extent, Math.hypot(rec.x - mx, rec.y - my, rec.z - mz));
      extent = extent > 1e-9 ? extent : 1;
      for (const rec of recs) rec.u = [(rec.x - mx) / extent, (rec.y - my) / extent, (rec.z - mz) / extent];
      // The small stars: a tuft round each point that has some, no farther out than halfway to its nearest neighbor.
      let all = 0;
      for (const rec of recs) all += rec.sats;
      const share = all > SATS ? SATS / all : 1;
      for (const rec of recs) {
        const n = Math.floor(rec.sats * share);
        rec.sats = n;
        if (!n) continue;
        let room = Infinity;
        for (const other of recs) if (other !== rec) room = Math.min(room, Math.hypot(other.u[0] - rec.u[0], other.u[1] - rec.u[1], other.u[2] - rec.u[2]));
        rec.reach = clamp(room * .45, .03, .13); rec.so = new Float32Array(3 * n);
        for (let j = 0; j < n; j++) {
          const y = 1 - 2 * (j + .5) / n, flat = Math.sqrt(1 - y * y), a = j * GOLD + rec.beat, out = rec.reach * (.55 + .45 * ((j * 7) % 5) / 4);
          rec.so[3 * j] = out * flat * Math.cos(a); rec.so[3 * j + 1] = out * y; rec.so[3 * j + 2] = out * flat * Math.sin(a);
        }
      }
      if (hovered !== null && !byId[hovered]) hovered = null;
      measure(); refit(); refresh();
      return api;
    }

    function draw() {
      if (!ctx || W < 2 || H < 2) return;
      const still = calm(), turn = ROT0 + phase + dragged, cr = Math.cos(turn), sr = Math.sin(turn), ct = Math.cos(tilt), st = Math.sin(tilt);
      const S = fit.s, CX = fit.cx, CY = fit.cy, unit = clamp(S / 330, .75, 1.4) * fit.crowd;
      const hair = dpr < 1.5 ? 1.2 : 1, thin = clamp(fit.crowd, .68, 1);      // a crowded picture's lines are fainter, as its points are smaller
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = "lighter";      // light adds up: where glows cross it is brighter

      // The dust, three strengths, each lot one fill.
      for (let lot = 0; lot < 3; lot++) {
        ctx.fillStyle = "rgba(" + LIGHT.dim + "," + (.1 + .09 * lot) + ")"; ctx.beginPath();
        for (let i = lot * 4; i < dust.length; i += 12) {
          const x = dust[i], y = dust[i + 1], z = dust[i + 2], xr = x * cr + z * sr, zr = -x * sr + z * cr, yt = y * ct - zr * st, zt = y * st + zr * ct;
          const k = EYE / (EYE - Math.min(near, zt)), size = (.8 + .9 * dust[i + 3]) * Math.min(1.6, Math.sqrt(k));
          ctx.rect(CX + xr * S * k - size / 2, CY - yt * S * k - size / 2, size, size);
        }
        ctx.fill();
      }

      /* Every point: turned round the vertical axis, tilted toward the eye, then the perspective. Where it is on
         the stage, how near (0 the farthest, 1 the nearest), how bright by its distance alone, how large. */
      for (const rec of recs) {
        const x = rec.u[0], y = rec.u[1], z = rec.u[2], xr = x * cr + z * sr, zr = -x * sr + z * cr, yt = y * ct - zr * st, zt = y * st + zr * ct;
        const k = EYE / (EYE - Math.min(near, zt));
        rec.cx = xr; rec.cy = yt; rec.cz = zt; rec.k = k; rec.px = CX + xr * S * k; rec.py = CY - yt * S * k;
        rec.near = clamp(.5 + zt * .5, 0, 1); rec.b = DEPTH[0] + (DEPTH[1] - DEPTH[0]) * rec.near;
        rec.r = RADIUS * rec.size * unit * (1 + (k - 1) * SIZE);
        rec.mix = ease(clamp((T - rec.lt) / LOOK_DUR, 0, 1));
        const want = !lit || lit.has(rec.id) ? 1 : FAINT;
        rec.em += (want - rec.em) * (step > 0 ? Math.min(1, step * 9) : 1);
      }

      // The lines, each in the look of the point it ends at: a gentle curve, finer and fainter far from the eye.
      for (const link of links) {
        const a = link.a, b = link.b, base = Math.min(a.em, b.em), far = (a.b + b.b) / 2;
        if (base < .01) continue;
        const thick = THICK[clamp(Math.round((far - DEPTH[0]) / (DEPTH[1] - DEPTH[0]) * (THICK.length - 1)), 0, THICK.length - 1)];
        const dx = b.px - a.px, dy = b.py - a.py, qx = (a.px + b.px) / 2 - dy * link.bow, qy = (a.py + b.py) / 2 + dx * link.bow;
        const wide = (b.size >= 2 ? 1.9 : b.size >= 1.3 ? 1.25 : .8) * thick * hair;
        for (let side = 0; side < 2; side++) {
          const weight = side ? b.mix : 1 - b.mix, look = looks[side ? b.lookB : b.lookA];
          if (weight < .01 || !look) continue;
          const depth = shade(look, far, true) * thin, main = pen(look.line, look.la * base * weight * depth, wide);
          if (main) main.push(1, a.px, a.py, qx, qy, b.px, b.py);
          const band = look.halo ? pen(look.line, look.halo * base * weight * depth, 4.5) : null;
          if (band) band.push(1, a.px, a.py, qx, qy, b.px, b.py);
          const over = look.over ? pen(look.over, look.oa * base * weight * depth, wide) : null;
          if (over) over.push(1, a.px, a.py, qx, qy, b.px, b.py);
        }
      }

      // The small stars, each on a hairline from its point; each flickers a little, at its own pace.
      for (const rec of recs) {
        if (!rec.sats || !rec.so || rec.em < .02) continue;
        for (let j = 0; j < rec.sats; j++) {
          const q = 3 * j, dx = rec.so[q], dy = rec.so[q + 1], dz = rec.so[q + 2];
          const xr = rec.cx + dx * cr + dz * sr, zr = -dx * sr + dz * cr, yt = rec.cy + dy * ct - zr * st, zt = rec.cz + dy * st + zr * ct;
          const k = EYE / (EYE - Math.min(near, zt)), sx = CX + xr * S * k, sy = CY - yt * S * k;
          const twinkle = still ? 1 : 1 + .2 * Math.sin(T * (1.1 + (j % 7) * .17) + j * 2.4 + rec.beat);
          const size = (j % 3 ? 4.6 : 6) * unit * k, strength = rec.em * twinkle;
          for (let side = 0; side < 2; side++) {
            const weight = side ? rec.mix : 1 - rec.mix, look = looks[side ? rec.lookB : rec.lookA];
            if (weight < .01 || !look || !look.sa) continue;
            const light = strength * weight * shade(look, rec.b, true), d = pen(look.line, Math.min(.3, look.la) * .42 * light, .55 * hair);
            if (d) d.push(0, rec.px, rec.py, sx, sy);
            stamp(look, sx, sy, size, look.sa * light);
          }
        }
      }

      // The rings: a thin yellow one round a point that cannot be settled, a faint one for a ghost, a white one
      // round the point under the pointer.
      for (const rec of recs) {
        if (rec.em < .03) continue;
        if (rec.ring) { const d = pen(LIGHT.ring, .5 * rec.em, .55 * hair); if (d) d.push(2, rec.px, rec.py, rec.r + 3 * Math.min(1.3, unit)); }
        for (let side = 0; side < 2; side++) {
          const weight = side ? rec.mix : 1 - rec.mix, look = looks[side ? rec.lookB : rec.lookA];
          if (weight < .01 || !look || !look.ghost) continue;
          const d = pen(look.color, look.ghost * weight * rec.em * (.7 + .3 * rec.near), .55 * hair);
          if (d) d.push(2, rec.px, rec.py, Math.max(1.9, rec.r * .85));
        }
        if (rec.id === hovered) { const d = pen(LIGHT.star, .55, .8 * hair); if (d) d.push(2, rec.px, rec.py, rec.r + 7 * Math.min(1.3, unit)); }
      }
      stroke();

      /* The points themselves, the far ones first; a look with `last` (a failure) over all the others. A glow is
         narrower where there are many points, and on a small picture it reaches no farther than the nearest
         other point, so two that pass each other as the picture turns do not burn into one patch. */
      order.sort((p, q) => (looks[p.lookB].last ? 1 : 0) - (looks[q.lookB].last ? 1 : 0) || p.cz - q.cz);
      const slim = clamp(Math.pow(150 / Math.max(1, recs.length), .3), .62, 1), few = recs.length <= 80;
      for (const rec of order) {
        if (rec.em < .01) continue;
        const live = still ? 0 : rec.live, beat = live ? .5 + .5 * Math.sin(T * TAU / BEAT + rec.beat) : 0;
        let room = Infinity;
        if (few) for (const other of order) if (other !== rec) room = Math.min(room, Math.hypot(other.px - rec.px, other.py - rec.py));
        const most = GLOW[0] + (GLOW[1] - GLOW[0]) * clamp((rec.size - 1) / 1.4, 0, 1);
        const half = Math.min(rec.r * 6.5 * slim, Math.max(rec.r * 3, room), most);
        for (let side = 0; side < 2; side++) {
          const weight = side ? rec.mix : 1 - rec.mix, look = looks[side ? rec.lookB : rec.lookA];
          if (weight < .01 || !look || look.ghost) continue;
          const alpha = Math.min(1, look.a * shade(look, rec.b)) * rec.em * weight * (1 + live * (.5 * beat - .2)), wide = half * look.g * (1 + live * .18 * beat);
          stamp(look, rec.px, rec.py, wide, alpha);
          if (rec.size >= 1.3) stamp(look, rec.px, rec.py, wide * .5, alpha * .7);            // a group and the root have a fuller heart
          else stamp(look, rec.px, rec.py, rec.r * 1.3, alpha * .5, true);                    // a leaf a firm one
          if (live > .02) stamp(look, rec.px, rec.py, wide * (1.15 + .4 * beat), alpha * .3 * live * beat);
        }
        if (rec.id === hovered) stamp(white, rec.px, rec.py, half * 1.4, .22);
      }

      /* The labels: the point under the pointer first, then the larger points, the nearest first; each beside its
         point, on the side that has room, and only where it lies over no other label. (nanolize's sky also keeps
         labels clear of stars and lines and lets them fade as they move; this does not.) */
      ctx.globalCompositeOperation = "source-over";
      if (opt.names !== false) {
        const named = recs.filter(rec => rec.label && rec.em > .5 && (rec.id === hovered || rec.named === true || (rec.named !== false && rec.size >= 1.3)));
        named.sort((p, q) => (q.id === hovered ? 1 : 0) - (p.id === hovered ? 1 : 0) || q.size - p.size || q.cz - p.cz);
        const boxes = [];
        ctx.font = font; ctx.textBaseline = "middle"; ctx.textAlign = "left";
        for (const rec of named) {
          if (boxes.length >= NAMES) break;
          if (rec.tw < 0) rec.tw = ctx.measureText(rec.label).width;
          const gap = rec.r + 7, right = rec.px + gap + rec.tw <= W - 4, x = right ? rec.px + gap : rec.px - gap - rec.tw, y = rec.py;
          const box = [x - 5, y - 9, x + rec.tw + 5, y + 9];
          if (box[0] < 0 || box[2] > W || box[1] < 0 || box[3] > H || boxes.some(o => box[0] < o[2] && box[2] > o[0] && box[1] < o[3] && box[3] > o[1])) continue;
          boxes.push(box);
          ctx.globalAlpha = (rec.id === hovered ? 1 : .5 + .4 * rec.near) * rec.em;
          ctx.fillStyle = "rgb(" + looks[rec.lookB].name + ")";
          ctx.fillText(rec.label, x, y);
        }
      }
      ctx.globalAlpha = 1;
    }

    /* The loop: one frame for each the browser gives, none while the page is hidden, and none to spare for a
       visitor who asked for less motion (a frame then follows a change and nothing else). The pointer on a point
       stops the turning: quick to rest, slow to start again. */
    function tick(ms) {
      raf = 0;
      if (!running || dead || (doc && doc.hidden)) return;
      if (W < 2 || H < 2) { if (measure()) refit(); }
      step = last ? clamp((ms - last) / 1000, 0, .1) : 0; last = ms;
      const still = calm(), held = still || hovered !== null || !!drag;
      spin += ((held ? 0 : speed) - spin) * (step ? 1 - Math.exp(-step / (held ? .14 : .6)) : still ? 1 : 0);
      phase += spin * step; T += step;
      draw();
      if (still && !drag) { last = 0; return; }
      raf = win.requestAnimationFrame(tick);
    }
    function kick() { if (running && !raf && !dead && typeof win.requestAnimationFrame === "function" && !(doc && doc.hidden)) raf = win.requestAnimationFrame(tick); }
    function refresh() { if (running) kick(); else { step = 0; draw(); } }
    function halt() { running = false; if (raf && typeof win.cancelAnimationFrame === "function") win.cancelAnimationFrame(raf); raf = 0; last = 0; }

    // The point nearest (x, y), CSS px from the canvas's corner, within reach; of two as near, the one nearer the eye.
    function pick(x, y, reach) {
      let best = null, least = Infinity;
      for (const rec of recs) {
        if (rec.em < .5) continue;
        const far = Math.hypot(x - rec.px, y - rec.py);
        if (far > Math.max(num(reach, REACH), rec.r + 8)) continue;
        if (far < least - .01 || (far < least + .01 && best && rec.cz > best.cz)) { best = rec; least = far; }
      }
      return best ? best.id : null;
    }
    const told = id => { const rec = id == null ? null : byId[id]; return rec ? {id: rec.id, x: rec.px, y: rec.py, r: rec.r, state: rec.lookB, node: rec.item} : null; };
    function hover(id) {
      if (id === hovered) return;
      hovered = id;
      if (canvas.style) canvas.style.cursor = id == null ? "" : "pointer";
      if (typeof opt.onHover === "function") opt.onHover(told(id));
    }
    const listen = (target, type, fn, how) => {
      if (!target || typeof target.addEventListener !== "function") return;
      target.addEventListener(type, fn, how);
      offs.push(() => target.removeEventListener(type, fn, how));
    };
    const spot = event => { const box = canvas.getBoundingClientRect(); return [event.clientX - box.left, event.clientY - box.top]; };
    listen(canvas, "pointerdown", event => {
      if (event.button > 0) return;
      const [x, y] = spot(event);
      drag = {x, y, turn: dragged, moved: false, touch: event.pointerType === "touch"};
      try { canvas.setPointerCapture(event.pointerId); } catch (error) { /* a pointer that cannot be held still drags while it is over the canvas */ }
    });
    listen(canvas, "pointermove", event => {
      const [x, y] = spot(event);
      if (drag) {
        if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) > 5) drag.moved = true;
        if (drag.moved) dragged = drag.turn + (x - drag.x) * .0075;      // dragging turns the picture by hand
      } else if (event.pointerType !== "touch") { pinned = false; hover(pick(x, y)); }
      refresh();
    });
    const lift = event => {
      if (!drag) return;
      const was = drag;
      drag = null;
      try { canvas.releasePointerCapture(event.pointerId); } catch (error) { /* it was not held */ }
      if (!was.moved && event.type === "pointerup") {
        const [x, y] = spot(event), id = pick(x, y, was.touch ? 30 : REACH);
        if (was.touch) { pinned = id !== null; hover(id); }      // a finger has no hover: a tap shows the point's card
        if (typeof opt.onChoose === "function") opt.onChoose(told(id));
      }
      refresh();
    };
    listen(canvas, "pointerup", lift); listen(canvas, "pointercancel", lift);
    listen(canvas, "pointerleave", () => { if (!drag && !pinned) hover(null); refresh(); });
    listen(doc, "visibilitychange", () => { last = 0; kick(); });
    const resized = () => { if (measure()) { refit(); refresh(); } };
    if (typeof win.ResizeObserver === "function" && canvas) { watcher = new win.ResizeObserver(resized); watcher.observe(canvas); }
    else listen(win, "resize", resized);

    function setState(id, state) {
      const rec = byId[id], name = looks[state] ? state : "dim";
      if (!rec || rec.lookB === name) return;
      if (rec.mix >= .5) rec.lookA = rec.lookB;      // (a change in the middle of a change starts from the nearer of the two)
      rec.lookB = name; rec.lt = calm() || !running ? -1e9 : T; rec.mix = 0;      // (a picture that stands still changes at once)
    }
    const api = {
      set,
      // {id: state, ...}: those points change their look, over LOOK_DUR; the others stay as they are.
      states(map) { for (const id in (map || {})) setState(id, map[id]); refresh(); return api; },
      // A look for a state, added or replaced: a color or a whole look (see LOOKS).
      look(name, spec) { looks[name] = lookOf(spec); refresh(); return api; },
      // Keep these points lit and let every other one go faint; null: all of them again.
      emphasize(ids) { lit = ids == null ? null : new Set(ids); refresh(); return api; },
      // The points somebody works on right now: they beat slowly.
      live(ids) { const on = new Set(ids || []); for (const rec of recs) rec.live = on.has(rec.id) ? 1 : 0; refresh(); return api; },
      pick,
      // Where a point is drawn now: {id, x, y, r, state, node}, CSS px from the canvas's corner; null for none.
      place: told,
      // The picture as after that many seconds of turning, standing still: for a screenshot or a test.
      freeze(seconds) {
        halt(); spin = 0; dragged = 0; T = num(seconds, 0); phase = calm() ? 0 : speed * T;
        for (const rec of recs) rec.lt = -1e9;
        measure(); refit(); step = 0; draw();
        return api;
      },
      play() { if (!dead) { running = true; kick(); } return api; },
      stop() { halt(); return api; },
      destroy() { halt(); dead = true; if (watcher) watcher.disconnect(); for (const off of offs.splice(0)) off(); }
    };
    if (opt.data) set(opt.data); else { measure(); refit(); refresh(); }
    return api;
  }

  const NgSky = {mount, arrange, lookOf, LIGHT, LOOKS};
  if (typeof module === "object" && module && module.exports) module.exports = NgSky;
  else root.NgSky = NgSky;
})(typeof window !== "undefined" ? window : globalThis);
