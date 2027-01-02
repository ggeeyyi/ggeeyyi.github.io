/*
 * charts.js: window.MulticsCharts
 *
 * Dependency-free SVG charts for the Multics dashboard. Runs the same on file:// and http://.
 *
 * Data: measured values are read from window.MULTICS_DATA on every render. SPEC holds the constants that the
 * chart brief fixes but the data schema does not carry (HBM ceiling, gate thresholds, FOV angles, Stage C plan
 * figures). Change them there if the plan changes.
 *
 * Roofline: the chart plots measured TFLOPS per workload against the BF16 peak. It has no operational-intensity
 * axis because the schema carries neither memory bandwidth nor FLOP/byte.
 *
 * Status: checked by reading only, never executed. Run `node --check charts.js`, then open the page in both themes.
 */
(function () {
  "use strict";

  const SPEC = {
    hbmGiB: 141,
    auroc: { lo: 0.4, hi: 1.0, chance: 0.5, gate: 0.6 },
    rhoRef: 0.01,
    fov: { naive: "73.74°", real: "57.62°" },
    clusteredP: "0.03125",
    invalidCell: "core_4p_p10_b2",
    filesVerified: "2,100/2,100",
    first100Overlap: "2391949",
    pod2Match: "2391952",
    frozenGates: "18/18 γ=-4.000",
    stageC: {
      genMin: 162, totalMin: [215, 221],
      students: [["50-step", 1, "1×"], ["8-step", 11.3, "~11.3×"], ["4-step", 20.4, "~20.4×"]],
      fps: "~19 FPS realtime, 8 GPUs",
      gammas: [[-4, "37% overshoot"], [-2, "sweet spot"], [-1, ""]], window: 7, survive: 8, blocks: 14,
      sfmGate: "SfM +20 pp", kpmGate: "Period-3 GeoKPM +5 pp"
    }
  };
  const ROT = "RotErr (rad, 42f sum)";
  const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

  const PALETTE = {
    dark: {
      text: "#E6EBF5", muted: "#A3AFC4", grid: "rgba(163,175,196,.20)", axis: "rgba(163,175,196,.55)", surface: "#131A28", on: "#0B111D",
      blue: "#7AB0FF", teal: "#45CDB8", amber: "#F4BC55", rose: "#F78399", violet: "#B39BFF", slate: "#93A1BA", green: "#72D69A"
    },
    light: {
      text: "#182235", muted: "#4F5D75", grid: "rgba(79,93,117,.20)", axis: "rgba(79,93,117,.55)", surface: "#FFFFFF", on: "#FFFFFF",
      blue: "#2C66C8", teal: "#0F7F70", amber: "#A86A08", rose: "#BE2F4C", violet: "#6A49C8", slate: "#5F6E87", green: "#237A48"
    }
  };

  let C = PALETTE.dark, fontFamily = "system-ui, sans-serif", mctx = null, uid = 0, hid = 0, defs = "";

  function theme() {
    const light = document.documentElement.dataset.theme === "light";
    const t = Object.assign({ light }, light ? PALETTE.light : PALETTE.dark);
    const cs = getComputedStyle(document.documentElement);
    const read = (key, names, re) => {
      for (const n of names) {
        const v = cs.getPropertyValue(n).trim();
        if (re.test(v)) { t[key] = v; return; }
      }
    };
    const color = /^(#[0-9a-f]{3,8}|rgba?\(|hsla?\(|okl)/i;
    read("text", ["--text-primary", "--text", "--fg"], color);
    read("muted", ["--text-secondary", "--text-muted", "--muted"], color);
    read("surface", ["--bg-card", "--card-bg", "--surface", "--card"], /^#[0-9a-f]{6}$/i);
    return t;
  }

  /* ---------- numbers and data ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v) => { const n = typeof v === "number" ? v : parseFloat(v); return Number.isFinite(n) ? n : null; };
  const f = (v, d = 2) => {
    const n = num(v);
    return n == null ? "n/a" : n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  const sg = (v, d = 2) => (num(v) > 0 ? "+" : "") + f(v, d);
  const raw = (v) => { const n = num(v); return n == null ? "n/a" : String(+n.toPrecision(5)); };
  const sraw = (v) => (num(v) > 0 ? "+" : "") + raw(v);
  const any = (v) => (v == null ? null : typeof v === "number" ? raw(v) : String(v));
  const pc = (v) => { const n = num(v); return n == null ? null : Math.abs(n) <= 1 ? n * 100 : n; };
  const sec = (ms) => (num(ms) == null ? "n/a" : `${f(num(ms) / 1000, 2)} s`);
  const need = (p) => {
    const v = p.split(".").reduce((o, k) => (o == null ? undefined : o[k]), window.MULTICS_DATA);
    if (v == null) throw new Error(`window.MULTICS_DATA.${p} is missing`);
    return v;
  };

  /* ---------- text measurement ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tw = (s, size = 12, weight = 400) => {
    if (!mctx) { const cv = document.createElement("canvas"); mctx = cv.getContext ? cv.getContext("2d") : null; }
    if (!mctx) return String(s).length * size * 0.58;
    mctx.font = `${weight} ${size}px ${fontFamily}`;
    return mctx.measureText(String(s)).width;
  };
  const fit = (s, maxW, size = 12, weight = 400) => {
    let t = String(s == null ? "" : s);
    if (tw(t, size, weight) <= maxW) return t;
    while (t.length > 1 && tw(t + "…", size, weight) > maxW) t = t.slice(0, -1);
    return t.trimEnd() + "…";
  };
  const wrap = (s, maxW, size = 12, weight = 400, maxLines = 2) => {
    const lines = [];
    let cur = "";
    for (const word of String(s == null ? "" : s).split(/\s+/).filter(Boolean)) {
      const next = cur ? `${cur} ${word}` : word;
      if (cur && tw(next, size, weight) > maxW) { lines.push(cur); cur = word; } else cur = next;
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) lines.splice(maxLines - 1, lines.length, lines.slice(maxLines - 1).join(" "));
    return lines.map((l) => fit(l, maxW, size, weight));
  };

  /* ---------- SVG primitives (y is always the vertical centre of a text line) ---------- */
  const r = (v) => Math.round(v * 10) / 10;
  const A = (o) => {
    let s = "";
    for (const k in o || {}) if (o[k] != null && o[k] !== false) s += ` ${k}="${o[k]}"`;
    return s;
  };
  const rect = (x, y, w, h, fill, o) => `<rect x="${r(x)}" y="${r(y)}" width="${r(Math.max(0, w))}" height="${r(Math.max(0, h))}" fill="${fill}"${A(o)}/>`;
  const line = (x1, y1, x2, y2, stroke, o) => `<line x1="${r(x1)}" y1="${r(y1)}" x2="${r(x2)}" y2="${r(y2)}" stroke="${stroke}"${A(o)}/>`;
  const path = (d, o) => `<path d="${d}"${A(Object.assign({ fill: "none" }, o))}/>`;
  const circ = (x, y, rad, fill, o) => `<circle cx="${r(x)}" cy="${r(y)}" r="${rad}" fill="${fill}"${A(o)}/>`;
  const group = (x, y, s) => `<g transform="translate(${r(x)} ${r(y)})">${s}</g>`;
  const ANCHOR = { s: "start", m: "middle", e: "end" };
  const txt = (x, y, s, size = 12, fill = C.text, a = "s", weight = 400, o) =>
    `<text x="${r(x)}" y="${r(y + size * 0.35)}" font-size="${size}" fill="${fill}" text-anchor="${ANCHOR[a]}" font-weight="${weight}"${A(o)}>${esc(s)}</text>`;
  const DASH = { "stroke-dasharray": "3 4" };
  const REF = { "stroke-width": 1.5, "stroke-dasharray": "6 4" };

  const pill = (x, y, s, { c = C.muted, a = "s", size = 11 } = {}) => {
    const w = tw(s, size, 700) + 14, h = size + 8, x0 = a === "e" ? x - w : a === "m" ? x - w / 2 : x;
    return rect(x0, y - h / 2, w, h, C.surface, { rx: h / 2 }) +
      rect(x0, y - h / 2, w, h, c, { rx: h / 2, "fill-opacity": 0.15, stroke: c, "stroke-opacity": 0.55 }) +
      txt(x0 + w / 2, y, s, size, c, "m", 700);
  };
  const tri = (x, y, dir, c) => path(`M${r(x)} ${r(y)}${{ r: "l-7 -4v8z", d: "l-4 -7h8z", l: "l7 -4v8z" }[dir]}`, { fill: c });
  const arrow = (x1, y1, x2, y2, c) => line(x1, y1, x2, y2, c, { "stroke-width": 1.6 }) + tri(x2, y2, x1 === x2 ? "d" : x2 > x1 ? "r" : "l", c);
  const hatch = (c) => {
    const id = `mc-hatch-${uid}-${(hid += 1)}`;
    defs += `<pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="${c}" fill-opacity=".10"/><line x1="0" y1="0" x2="0" y2="7" stroke="${c}" stroke-width="2.4" stroke-opacity=".7"/></pattern>`;
    return `url(#${id})`;
  };
  const arc = (cx, cy, R, t0, t1) => {
    const at = (t) => `${r(cx - R * Math.cos(Math.PI * t))} ${r(cy - R * Math.sin(Math.PI * t))}`;
    return `M${at(t0)}A${R} ${R} 0 0 1 ${at(t1)}`;
  };

  /* Tooltip payload, spread into an element's attributes. Empty and n/a rows are dropped. */
  const tip = (title, rows = [], note) => {
    const body = rows.filter((q) => q && q[1] != null && q[1] !== "" && !String(q[1]).startsWith("n/a"))
      .map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("");
    return { class: "mc-mark", "data-mtip": esc(`<b>${esc(title)}</b>${body ? `<table>${body}</table>` : ""}${note ? `<p>${esc(note)}</p>` : ""}`) };
  };

  /* ---------- scales, axes, curves ---------- */
  const lin = (d0, d1, r0, r1) => (v) => { const n = num(v); return r0 + (((n == null ? d0 : n) - d0) / (d1 - d0 || 1)) * (r1 - r0); };
  const ticks = (lo, hi, n = 5) => {
    const rough = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(rough))), m = rough / p;
    const step = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p, out = [];
    for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) out.push(+v.toFixed(10));
    return out;
  };
  const gridX = (sc, ts, y0, y1, fmt, title, x0, x1) =>
    ts.map((t) => line(sc(t), y0, sc(t), y1, C.grid, DASH) + txt(sc(t), y1 + 12, fmt(t), 11, C.muted, "m")).join("") +
    (title ? txt((x0 + x1) / 2, y1 + 30, title, 11, C.muted, "m", 500) : "");
  const gridY = (sc, ts, x0, x1, fmt) =>
    ts.map((t) => line(x0, sc(t), x1, sc(t), C.grid, DASH) + txt(x0 - 8, sc(t), fmt(t), 11, C.muted, "e")).join("");

  /* Monotone cubic interpolation, so smoothing never overshoots the data. */
  function smooth(p) {
    const n = p.length;
    if (n < 3) return `M${p.map((q) => `${r(q[0])} ${r(q[1])}`).join("L")}`;
    const dx = [], m = [], t = [];
    for (let i = 0; i < n - 1; i++) { dx[i] = p[i + 1][0] - p[i][0]; m[i] = (p[i + 1][1] - p[i][1]) / dx[i]; }
    t[0] = m[0]; t[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) {
      t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
    }
    let d = `M${r(p[0][0])} ${r(p[0][1])}`;
    for (let i = 0; i < n - 1; i++) {
      const h = dx[i] / 3;
      d += `C${r(p[i][0] + h)} ${r(p[i][1] + t[i] * h)} ${r(p[i + 1][0] - h)} ${r(p[i + 1][1] - t[i + 1] * h)} ${r(p[i + 1][0])} ${r(p[i + 1][1])}`;
    }
    return d;
  }
  /* Push label positions apart until each pair is at least `gap` away. */
  const spread = (ys, gap) => {
    const o = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y), out = [];
    for (let it = 0; it < 80; it++) {
      for (let k = 1; k < o.length; k++) {
        const d = gap - (o[k].y - o[k - 1].y);
        if (d > 0) { o[k - 1].y -= d / 2; o[k].y += d / 2; }
      }
    }
    o.forEach((q) => { out[q.i] = q.y; });
    return out;
  };

  /* ---------- reusable panels: each returns { s, h } ---------- */
  const head = (w, title, sub) => {
    let y = 9, s = "";
    wrap(title, w, 14, 700, 2).forEach((l) => { s += txt(0, y, l, 14, C.text, "s", 700); y += 18; });
    if (sub) wrap(sub, w, 11.5, 400, 3).forEach((l) => { s += txt(0, y, l, 11.5, C.muted); y += 16; });
    return { s, h: y + 6 };
  };
  const labelW = (rows, cap) => Math.min(cap, Math.max(40, ...rows.map((q) => Math.max(tw(q.label, 12.5, 600), tw(q.sub || "", 10.5)))) + 2);
  const rowLabel = (q, lw, yc) => {
    const a = wrap(q.label, lw, 12.5, 600, 2), b = q.sub ? wrap(q.sub, lw, 10.5, 400, a.length > 1 ? 1 : 2) : [];
    let y = yc - (a.length * 15 + b.length * 13) / 2, s = "";
    a.forEach((l) => { s += txt(0, y + 7.5, l, 12.5, C.text, "s", 600); y += 15; });
    b.forEach((l) => { s += txt(0, y + 6.5, l, 10.5, C.muted); y += 13; });
    return s;
  };

  function dual(W, left, right, ratio = 0.5) {
    const gap = 40;
    if (W < 840) {
      const a = left(W), b = right(W);
      return { s: a.s + group(0, a.h + 28, b.s), h: a.h + 28 + b.h };
    }
    const wl = Math.round((W - gap) * ratio), a = left(wl), b = right(W - gap - wl), h = Math.max(a.h, b.h);
    return { s: a.s + line(wl + gap / 2, 0, wl + gap / 2, h, C.grid) + group(wl + gap, 0, b.s), h };
  }

  function stackPanel({ w, title, sub, rows, cols, fmtTick, fmtSeg, rowH = 54, bh = 26 }) {
    const H = head(w, title, sub), lw = labelW(rows, w * 0.28);
    const cw = cols.map((c, i) => Math.max(tw(c.h, 10.5, 500), ...rows.map((q) => tw(q.cells[i], 12, 700) + (c.pill ? 14 : 0))) + 16);
    const x0 = lw + 14, x1 = w - cw.reduce((a, b) => a + b, 0), yT = H.h + 20, yB = yT + rows.length * rowH;
    const sums = rows.map((q) => q.segs.reduce((a, g) => a + (num(g.v) || 0), 0)), hi = Math.max(1e-9, ...sums), sc = lin(0, hi, x0, x1);
    let s = H.s + gridX(sc, ticks(0, hi, x1 - x0 < 340 ? 3 : 5), yT, yB, fmtTick), cx = x1;
    const ends = cw.map((q) => (cx += q));
    cols.forEach((c, i) => { s += txt(ends[i], H.h + 8, c.h, 10.5, C.muted, "e", 500); });
    rows.forEach((q, i) => {
      const yc = yT + rowH * (i + 0.5);
      let at = 0;
      s += rowLabel(q, lw, yc);
      q.segs.forEach((g) => {
        const v = num(g.v) || 0, a = sc(at), b = sc(at + v), lab = fmtSeg(v);
        at += v;
        s += rect(a, yc - bh / 2, b - a - 1, bh, g.c, { rx: 2, ...tip(`${q.label}: ${g.n}`, [[g.n, `${lab} (${f((v / (sums[i] || 1)) * 100, 1)}%)`], ...q.tip]) });
        if (b - a > tw(lab, 11, 600) + 10) s += txt((a + b) / 2, yc, lab, 11, C.on, "m", 600);
      });
      cols.forEach((c, k) => {
        s += c.pill ? pill(ends[k], yc, q.cells[k], { a: "e", c: c.pill(q), size: 12 }) : txt(ends[k], yc, q.cells[k], 12, C.text, "e", 700);
      });
    });
    return { s, h: yB + 24 };
  }

  function hbars({ w, title, sub, rows, max, refs = [], zone, fmtTick = raw, axis, bh = 18, gap = 26, right = 8, cap = 0.3, nt = 5 }) {
    const H = head(w, title, sub), lw = labelW(rows, w * cap), x0 = lw + 14, x1 = w - right, sc = lin(0, max, x0, x1);
    const yT = H.h + (refs.length ? 20 : 4), pos = [];
    let y = yT + gap / 2;
    rows.forEach((q) => {
      pos.push(q.bars.map((b) => { const h = b.h || bh, p = { y, h, x: sc(b.v) }; y += h + 3; return p; }));
      y += gap - 3;
    });
    const yB = y - gap / 2;
    let s = H.s;
    if (zone != null) s += rect(sc(zone), yT, x1 - sc(zone), yB - yT, C.rose, { "fill-opacity": 0.1 });
    s += gridX(sc, ticks(0, max, nt), yT, yB, fmtTick, axis, x0, x1);
    rows.forEach((q, i) => {
      const P = pos[i], last = P[P.length - 1];
      s += rowLabel(q, lw, (P[0].y + last.y + last.h) / 2);
      q.bars.forEach((b, k) => {
        const p = P[k], yc = p.y + p.h / 2, inside = p.x - x0 > tw(b.t || "", 11, 600) + 14;
        s += rect(x0, p.y, p.x - x0, p.h, b.c, { rx: 2, "fill-opacity": b.o, ...(b.tip || {}) });
        if (b.t) s += inside ? txt(p.x - 7, yc, b.t, 11, b.o != null && b.o < 0.6 ? C.text : C.on, "e", 600) : txt(p.x + 6, yc, b.t, 11, C.text, "s", 600);
      });
    });
    refs.forEach((q) => {
      const x = sc(q.v), half = tw(q.t, 11, 600) / 2;
      s += line(x, yT, x, yB, q.c, REF) + txt(clamp(x, x0 + half, w - half), H.h + 8, q.t, 11, q.c, "m", 600);
    });
    return { s, h: yB + (axis ? 40 : 24), sc, pos, x0, x1, yT, yB };
  }

  function colPanel({ w, h = 220, title, sub, groups, max, fmtTick = raw, pad = 44, maxBar = 46 }) {
    const H = head(w, title, sub), yT = H.h + 30, yB = yT + h, x1 = w - 2, gw = (x1 - pad) / groups.length, sc = lin(0, max, yB, yT);
    let s = H.s + gridY(sc, ticks(0, max, 5), pad, x1, fmtTick), deep = 1;
    groups.forEach((g, i) => {
      const n = g.bars.length, mid = pad + gw * (i + 0.5), bw = Math.min(maxBar, (gw * 0.82) / n), gx = mid - (bw * n) / 2;
      let top = yB;
      g.bars.forEach((b, k) => {
        const x = gx + bw * k, y = sc(b.v), ok = num(b.v) != null;
        top = Math.min(top, y);
        if (ok) s += rect(x + 1, y, bw - 2, yB - y, b.c, { rx: 2, "fill-opacity": b.o, stroke: b.st, ...(b.tip || {}) });
        if (!ok || tw(b.t, 10.5, 600) <= bw + 3) s += txt(x + bw / 2, y - 9, ok ? b.t : "n/a", 10.5, C.text, "m", 600);
      });
      if (g.top) s += pill(mid, top - 29, g.top.t, { a: "m", c: g.top.c });
      const lab = wrap(g.label, gw - 6, 11.5, 600, 2);
      deep = Math.max(deep, lab.length);
      lab.forEach((l, k) => { s += txt(mid, yB + 14 + k * 14, l, 11.5, C.text, "m", 600); });
    });
    return { s: s + line(pad, yB, x1, yB, C.axis), h: yB + 16 + deep * 14 };
  }

  /* ---------- stylesheet, tooltip, mounting ---------- */
  const CSS = `
.mc-root{width:100%;min-width:0;font-size:12px;line-height:1.45}
.mc-root svg{display:block;width:100%;height:auto;font-variant-numeric:tabular-nums}
.mc-root svg text{pointer-events:none}
.mc-mark{transition:opacity .18s ease,filter .18s ease}
.mc-mark:hover{filter:brightness(1.14)}
.mc-root svg:has(.mc-mark:hover) .mc-mark:not(:hover){opacity:.5}
.mc-hit{fill:transparent;transition:fill .15s ease}
.mc-hit:hover{fill:rgba(127,145,175,.16)}
.mc-node{cursor:pointer;outline:none}
.mc-node .mc-box{transition:fill-opacity .18s ease,stroke-width .18s ease}
.mc-node:hover .mc-box,.mc-node:focus-visible .mc-box{fill-opacity:.28;stroke-width:2.6}
.mc-legend{display:flex;flex-wrap:wrap;gap:6px 18px;margin:8px 10px 0}
.mc-legend span{display:inline-flex;align-items:center;gap:7px}
.mc-legend i{flex:none;width:14px;height:10px;border-radius:2px;background:var(--c)}
.mc-legend i.light{opacity:.42}
.mc-legend i.line,.mc-legend i.dash{width:18px;height:0;border-radius:0;background:none;border-top:3px solid var(--c)}
.mc-legend i.dash{border-top:2px dashed var(--c)}
.mc-legend i.hatch{background:repeating-linear-gradient(45deg,var(--c) 0 2px,transparent 2px 5px);outline:1px solid var(--c)}
.mc-note{margin:10px 10px 0;max-width:80ch}
.mc-error{margin:0;padding:24px;text-align:center}
#multics-chart-tooltip{position:fixed;left:0;top:0;pointer-events:none;z-index:9999;width:max-content;max-width:340px;padding:10px 12px;border:1px solid;border-radius:8px;font:12px/1.45 system-ui,sans-serif;opacity:0;transition:opacity .12s ease;box-shadow:0 8px 28px rgba(0,0,0,.28)}
#multics-chart-tooltip b{display:block;margin-bottom:4px;font-size:12.5px;color:inherit}
#multics-chart-tooltip table{width:auto;margin:0;border:0;border-collapse:collapse;background:none;font-variant-numeric:tabular-nums}
#multics-chart-tooltip tr{background:none;border:0}
#multics-chart-tooltip th,#multics-chart-tooltip td{border:0;background:none;color:inherit;font-size:12px;letter-spacing:normal;text-transform:none;vertical-align:top}
#multics-chart-tooltip th{padding:1px 14px 1px 0;text-align:left;font-weight:400;opacity:.78}
#multics-chart-tooltip td{padding:1px 0;text-align:right;font-weight:600}
#multics-chart-tooltip p{margin:6px 0 0;color:inherit;opacity:.88}
@media (prefers-reduced-motion:reduce){.mc-mark,.mc-hit,.mc-node .mc-box,#multics-chart-tooltip{transition:none}}
`;
  function injectCSS() {
    if (document.getElementById("multics-charts-style")) return;
    const st = document.createElement("style");
    st.id = "multics-charts-style";
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  const TIP_ID = "multics-chart-tooltip";
  let tipNode = null;
  function tipEl() {
    let t = document.getElementById(TIP_ID);
    if (!t) {
      t = document.createElement("div");
      t.id = TIP_ID;
      t.setAttribute("role", "tooltip");
      document.body.appendChild(t);
    }
    Object.assign(t.style, { position: "fixed", pointerEvents: "none", zIndex: "9999" });
    return t;
  }
  function hideTip() {
    tipNode = null;
    const t = document.getElementById(TIP_ID);
    if (t) t.style.opacity = "0";
  }
  function moveTip(e) {
    const n = e.target && e.target.closest ? e.target.closest("[data-mtip]") : null;
    if (!n) { if (tipNode) hideTip(); return; }
    const t = tipEl();
    if (n !== tipNode) {
      const k = theme();
      tipNode = n;
      t.innerHTML = n.getAttribute("data-mtip");
      Object.assign(t.style, { background: k.light ? "#FFFFFF" : "#1B2436", color: k.text, borderColor: k.axis, opacity: "1" });
    }
    const w = t.offsetWidth, h = t.offsetHeight;
    let x = e.clientX + 16, y = e.clientY + 16;
    if (x + w > document.documentElement.clientWidth - 8) x = e.clientX - w - 16;
    if (y + h > window.innerHeight - 8) y = e.clientY - h - 16;
    t.style.left = `${Math.max(8, x)}px`;
    t.style.top = `${Math.max(8, y)}px`;
  }
  document.addEventListener("pointermove", moveTip, { passive: true });
  document.addEventListener("pointerdown", moveTip, { passive: true });
  document.documentElement.addEventListener("pointerleave", hideTip);
  window.addEventListener("scroll", hideTip, { passive: true, capture: true });

  const registry = new Map();
  const innerW = (el) => {
    const cs = getComputedStyle(el);
    return el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
  };
  const fitW = (avail, cfg) => cfg.w || Math.round(clamp(avail > 0 ? avail : 900, cfg.min || 640, 1160));
  const alive = (el, rec) => el.isConnected && el.querySelector(`[data-mc="${rec.name}"]`);
  const legendHTML = (items) =>
    `<div class="mc-legend">${items.map(([t, c, k]) => `<span><i class="${k || "box"}" style="--c:${c}"></i>${esc(t)}</span>`).join("")}</div>`;

  const ro = typeof ResizeObserver === "function" ? new ResizeObserver((entries) => {
    entries.forEach((en) => {
      const el = en.target, rec = registry.get(el);
      if (!rec || rec.cfg.w || !alive(el, rec)) return;
      const avail = innerW(el);
      if (avail > 0 && Math.abs(fitW(avail, rec.cfg) - rec.W) > 24) requestAnimationFrame(() => rec.draw());
    });
  }) : null;

  function mount(name, target, opts, build, cfg = {}) {
    const el = typeof target === "string" ? document.getElementById(target) : target;
    if (!el || el.nodeType !== 1) return null;
    injectCSS();
    hideTip();
    C = theme();
    uid += 1;
    defs = "";
    fontFamily = getComputedStyle(el).fontFamily || fontFamily;
    const W = fitW(innerW(el), cfg), P = cfg.w ? 0 : 10;
    let html = "", after = null;
    try {
      const out = build(W - 2 * P, opts || {});
      const h = cfg.h || Math.ceil(out.h + 2 * P);
      after = out.after || null;
      html = `<svg viewBox="0 0 ${W} ${h}" xmlns="http://www.w3.org/2000/svg" data-mc="${name}" role="${after ? "group" : "img"}" aria-label="${esc(out.label || name)}">` +
        `<defs>${defs}</defs>${group(P, P, out.s)}</svg>` +
        (out.legend ? legendHTML(out.legend) : "") + (out.note ? `<p class="mc-note">${esc(out.note)}</p>` : "");
    } catch (err) {
      console.error(`[MulticsCharts] ${name}:`, err);
      html = `<p class="mc-error" data-mc="${name}">Chart unavailable. ${esc(err.message)}</p>`;
    }
    el.innerHTML = `<div class="mc-root" style="color:${C.muted}">${html}</div>`;
    if (after) after(el);
    if (ro && !registry.has(el)) ro.observe(el);
    registry.set(el, { name, W, cfg, draw: () => mount(name, el, opts, build, cfg) });
    return el.querySelector("svg");
  }
  const refresh = () => registry.forEach((rec, el) => { if (alive(el, rec)) rec.draw(); else registry.delete(el); });
  new MutationObserver(refresh).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  /* ---------- Stage A: training step time and VRAM ---------- */
  const isBase = (a) => Math.abs(num(a.speedup) - 1) < 5e-4;
  const armTip = (a) => [
    ["Total step", sec(a.total_ms)],
    ["Fwd / Bwd / Opt", `${f(a.fwd_ms, 0)} / ${f(a.bwd_ms, 0)} / ${f(a.opt_ms, 0)} ms`],
    ["Speedup", `${f(a.speedup, 3)}×`],
    ["loss0", any(a.loss0)],
    ["Peak allocated", `${f(a.alloc_gib)} GiB`],
    ["Peak reserved", `${f(a.reserved_gib)} GiB`],
    ["DP / SP", a.dp != null && a.sp != null ? `${a.dp} / ${a.sp}` : null],
    ["Status", a.status]
  ];
  const stepLegend = () => [["Fwd", C.blue], ["Bwd", C.teal], ["Opt", C.amber]];
  const gain = (q) => (q.good ? C.green : C.muted);
  const stepPanel = (w, d, name) => ({
    ...stackPanel({
      w, title: `${name} training step time`,
      sub: `seq_len ${f(d.seq_len, 0)} · base mean ${sec(d.base_mean_ms)} · A-B-A drift ${f(d.drift_pct, 3)}%`,
      cols: [{ h: "Total" }, { h: "Speedup", pill: gain }],
      fmtTick: (v) => `${raw(v / 1000)} s`, fmtSeg: (v) => `${f(v, 0)} ms`,
      rows: d.arms.map((a) => ({
        label: a.label, sub: a.tag, good: !isBase(a), tip: armTip(a), cells: [sec(a.total_ms), `${f(a.speedup, 3)}×`],
        segs: [{ n: "Fwd", v: a.fwd_ms, c: C.blue }, { n: "Bwd", v: a.bwd_ms, c: C.teal }, { n: "Opt", v: a.opt_ms, c: C.amber }]
      }))
    }),
    legend: stepLegend(), label: `${name} step time split into forward, backward and optimizer`
  });

  const vmax = (arms) => Math.max(SPEC.hbmGiB * 1.16, ...arms.map((a) => (num(a.reserved_gib) || 0) * 1.04));
  const vramRows = (arms, mark) => arms.map((a) => {
    const c = a === mark ? C.green : C.blue;
    return {
      label: a.label, sub: a.tag, bars: [
        { v: a.alloc_gib, t: `${f(a.alloc_gib)} GiB`, c, tip: tip(`${a.label}: allocated`, armTip(a)) },
        { v: a.reserved_gib, t: `${f(a.reserved_gib)} GiB`, c, o: 0.32, h: 15, tip: tip(`${a.label}: reserved`, armTip(a)) }
      ]
    };
  });
  const hbmRef = () => [{ v: SPEC.hbmGiB, t: `${SPEC.hbmGiB} GiB H20-3e ceiling`, c: C.rose }];
  const vramLegend = () => [["Allocated", C.blue], ["Reserved", C.blue, "light"], ["Highlighted arm", C.green], [`${SPEC.hbmGiB} GiB H20-3e ceiling`, C.rose, "dash"]];

  function buildP4(w, o) {
    const d = need("stage_a.p4_w21_aba"), arms = d.arms, save = num(d.vram_2b_saving_gib);
    if (o.mode !== "vram") return stepPanel(w, d, "P4-w21");
    let cut = null;
    arms.forEach((a, i) => arms.forEach((b, j) => {
      const e = Math.abs(num(a.alloc_gib) - num(b.alloc_gib) - save);
      if (i < j && e < 0.05 && (!cut || e < cut.e)) cut = { e, i, j };
    }));
    const p = hbars({
      w, title: "P4-w21 peak VRAM per GPU", sub: `Adding Track 2B lowers allocated memory by ${f(save)} GiB`,
      rows: vramRows(arms, cut && arms[cut.j]), max: vmax(arms), refs: hbmRef(), zone: SPEC.hbmGiB, axis: "Peak VRAM (GiB)", bh: 20, gap: 46, nt: 7
    });
    if (cut) {
      const from = p.pos[cut.i], b = p.pos[cut.j][0], y = b.y - 22;
      p.s += path(`M${r(from[0].x)} ${r(from[1].y + from[1].h + 2)}V${r(y)}H${r(b.x)}V${r(b.y - 6)}`, { stroke: C.green, "stroke-width": 1.8 }) + tri(b.x, b.y - 1, "d", C.green) +
        pill(b.x - 10, y, `-${f(save)} GiB with 2B (${f(arms[cut.i].alloc_gib)} → ${f(arms[cut.j].alloc_gib)} GiB)`, { a: "e", c: C.green, size: 12 });
    }
    return { s: p.s, h: p.h, legend: vramLegend(), label: "P4-w21 peak allocated and reserved VRAM by arm" };
  }

  const kindOf = (a) => {
    const s = `${a.id} ${a.label} ${a.tag || ""}`;
    if (isBase(a)) return "base";
    return /full[\s_-]*stack|\+\s*2b|[_\s]2b|2a2b/i.test(s) && !/(no|without|w\/o)\s*2b/i.test(s) ? "full" : "lossless";
  };
  const cfgOf = (a) => {
    const m = /c(\d+)\s*[/_-]?\s*s(\d+)/i.exec(`${a.label} ${a.tag || ""} ${a.id}`);
    return m ? `c${m[1]}/s${m[2]}` : fit(a.label, 120, 11.5, 600);
  };

  function pareto(w, d, oom) {
    const H = head(w, "P10-w21 peak VRAM against speedup", "Up and to the left is better. Each curve joins the checkpoint settings measured for one stack.");
    const K = { base: ["Base", C.slate], lossless: ["Lossless (2A+2C)", C.blue], full: ["Full stack (2A+2B+2C)", C.amber] };
    const x0 = 48, x1 = w - 4, yT = H.h + 22, yB = yT + 290, hi = vmax(d.arms), X = lin(0, hi, x0, x1), xo = X(SPEC.hbmGiB);
    const top = Math.max(...d.arms.map((a) => num(a.speedup) || 1)) + 0.07, Y = lin(0.95, top, yB, yT), lab = `${SPEC.hbmGiB} GiB H20-3e ceiling`;
    let s = H.s + rect(xo, yT, x1 - xo, yB - yT, C.rose, { "fill-opacity": 0.1 });
    s += gridY(Y, ticks(0.95, top, 5), x0, x1, (v) => `${f(v, 1)}×`) + gridX(X, ticks(0, hi, 7), yT, yB, raw, "Peak allocated VRAM (GiB)", x0, x1);
    s += line(xo, yT, xo, yB, C.rose, REF) + txt(Math.min(xo, w - tw(lab, 11, 600) / 2), yT - 11, lab, 11, C.rose, "m", 600);
    [oom, "OOM"].filter(Boolean).forEach((t, k) => { s += txt((xo + x1) / 2, yB - 34 + k * 15, t, 11.5, C.rose, "m", 700); });
    s += rect(xo, yT, x1 - xo, yB - yT, "transparent", { ...tip("OOM boundary", [], any(d.oom_boundary)), class: "mc-hit" });
    ["lossless", "full"].forEach((k) => {
      const p = d.arms.filter((a) => kindOf(a) === k).sort((a, b) => a.alloc_gib - b.alloc_gib).map((a) => [X(a.alloc_gib), Y(a.speedup)]);
      if (p.length > 1) s += path(smooth(p), { stroke: K[k][1], "stroke-width": 2.6 });
    });
    d.arms.forEach((a) => {
      const k = kindOf(a), x = X(a.alloc_gib), y = Y(a.speedup), cfg = cfgOf(a), t = `${k === "base" ? "Base" : cfg} ${f(a.speedup, 3)}×`, half = tw(t, 11.5, 600) / 2;
      const dy = k === "lossless" ? (/c26/i.test(cfg) ? -15 : 21) : -19;
      s += circ(x, y, 7.5, K[k][1], { stroke: C.surface, "stroke-width": 2, ...tip(a.label, armTip(a)) });
      s += txt(clamp(x, x0 + half + 4, x1 - half), y + dy, t, 11.5, C.text, "m", 600);
    });
    return { s, h: yB + 40, legend: Object.values(K).concat([[lab, C.rose, "dash"]]), label: "P10-w21 speedup against peak allocated VRAM" };
  }

  function buildP10(w, o) {
    const d = need("stage_a.p10_w21_aba"), arms = d.arms, oom = (/c\d+\s*\/\s*s\d+/i.exec(String(d.oom_boundary)) || [""])[0];
    if (o.mode === "pareto") return pareto(w, d, oom);
    if (o.mode !== "vram") return stepPanel(w, d, "P10-w21");
    const base = arms.find(isBase) || arms[0], low = arms.reduce((a, b) => (num(b.alloc_gib) < num(a.alloc_gib) ? b : a));
    const change = `${f(base.alloc_gib)} → ${f(low.alloc_gib)} GiB (${f((num(low.alloc_gib) / num(base.alloc_gib) - 1) * 100, 1)}%)`;
    const p = hbars({
      w, title: "P10-w21 peak VRAM per GPU", sub: `Lowest allocation is ${cfgOf(low)}: ${change}`,
      rows: vramRows(arms, low), max: vmax(arms), refs: hbmRef(), zone: SPEC.hbmGiB, axis: "Peak VRAM (GiB)", bh: 20, gap: 24, nt: 7
    });
    const b = p.pos[arms.indexOf(low)][0], xf = p.sc(base.alloc_gib), xo = p.sc(SPEC.hbmGiB);
    p.s += rect(b.x + 1, b.y, xf - b.x - 1, b.h, C.green, { rx: 2, "fill-opacity": 0.08, stroke: C.green, "stroke-dasharray": "4 3" }) +
      arrow(xf - 6, b.y + b.h / 2, b.x + 8, b.y + b.h / 2, C.green) + pill(xf + 8, b.y + b.h / 2, change, { c: C.green, size: 12 });
    [oom, "OOM"].filter(Boolean).forEach((t, k) => { p.s += txt((xo + p.x1) / 2, p.yB - 32 + k * 15, t, 11.5, C.rose, "m", 700); });
    p.s += rect(xo, p.yB - 44, p.x1 - xo, 44, "transparent", { ...tip("OOM boundary", [], any(d.oom_boundary)), class: "mc-hit" });
    return { s: p.s, h: p.h, legend: vramLegend(), label: "P10-w21 peak allocated and reserved VRAM by arm" };
  }

  /* ---------- Stage A: inference, distillation, frozen metrics ---------- */
  function inferPanel(w, d) {
    const low = Math.min(...d.configs.map((c) => num(c.peak_vram_gib) || Infinity));
    return {
      ...stackPanel({
        w, title: "50-step inference, end to end", sub: "Wall time by stage, with end-to-end speedup and peak VRAM",
        fmtTick: (v) => `${raw(v)} s`, fmtSeg: (v) => `${f(v, 1)} s`,
        cols: [{ h: "E2E" }, { h: "Speedup", pill: gain }, { h: "Peak VRAM", pill: (q) => (q.low ? C.green : C.slate) }],
        rows: d.configs.map((c) => ({
          label: c.label, sub: c.tier, good: num(c.speedup_e2e) > 1.0005, low: num(c.peak_vram_gib) === low,
          cells: [`${f(c.total_e2e_s, 1)} s`, `${f(c.speedup_e2e)}×`, `${f(c.peak_vram_gib)} GiB`],
          segs: [{ n: "DiT", v: c.dit_s, c: C.blue }, { n: "VAE", v: c.vae_s, c: C.teal }, { n: "Other", v: c.other_s, c: C.amber }],
          tip: [["E2E total", `${raw(c.total_e2e_s)} s`], ["Causal rollout", `${raw(c.causal_s)} s`], ["E2E speedup", `${f(c.speedup_e2e)}×`], ["Peak VRAM", `${f(c.peak_vram_gib)} GiB`], ["Tier", any(c.tier)]]
        }))
      }),
      legend: [["DiT", C.blue], ["VAE", C.teal], ["Other", C.amber]], label: "50-step inference time by stage for each configuration"
    };
  }

  function distillPanel(W) {
    const d = need("stage_a.distill_b3"), base = num(d.arms[0].alloc_gib);
    const rows = (a) => [["Cycle", `${f(a.cycle_s)} s`], ["Speedup", `${f(a.speedup, 3)}×`], ["Peak allocated", `${f(a.alloc_gib)} GiB`], ["Peak reserved", `${f(a.reserved_gib)} GiB`]];
    const left = (w) => stackPanel({
      w, title: "Self-Forcing distillation cycle", sub: `Gate 3 σ = ${f(d.gate3_sigma, 3)} · GPU pytest ${d.gpu_pytest}`,
      fmtTick: (v) => `${raw(v)} s`, fmtSeg: (v) => `${f(v, 1)} s`, cols: [{ h: "Cycle" }, { h: "Speedup", pill: gain }],
      rows: d.arms.map((a) => ({
        label: a.label, good: !isBase(a), tip: rows(a), cells: [`${f(a.cycle_s, 1)} s`, `${f(a.speedup, 3)}×`],
        segs: [{ n: "Critic Rollout", v: a.critic_rollout_s, c: C.blue }, { n: "Critic Score", v: a.critic_score_s, c: C.teal }, { n: "Student", v: a.student_s, c: C.amber }]
      }))
    });
    const right = (w) => hbars({
      w, title: "Peak allocated VRAM", sub: `${d.arms.map((a) => f(a.alloc_gib)).join(" → ")} GiB`, bh: 26, gap: 28, nt: 4, axis: "GiB", max: base * 1.08,
      rows: d.arms.map((a, i) => ({
        label: a.label, bars: [{
          v: a.alloc_gib, c: i ? C.violet : C.slate, tip: tip(a.label, rows(a)),
          t: `${f(a.alloc_gib)} GiB${i ? ` (${sg((num(a.alloc_gib) / base - 1) * 100, 1)}%)` : ""}`
        }]
      }))
    });
    return {
      ...dual(W, left, right, 0.58), label: "Distillation cycle breakdown and peak VRAM by arm",
      legend: [["Critic Rollout", C.blue], ["Critic Score", C.teal], ["Student", C.amber], ["Peak allocated VRAM", C.violet]]
    };
  }

  function evalPanel(w, d) {
    const list = d.eval_all_7metrics, flagged = list.some((m) => m.highlight);
    const M = list.map((m) => {
      const unit = String(m.unit || ""), pct = /%|pp/.test(unit), tol = num(m.atol), hot = flagged ? !!m.highlight : /geokpm/i.test(m.metric);
      const val = (v) => (pct ? `${f(v)}%` : raw(v)), dl = (v) => (pct ? `${sg(v)} pp` : `${sraw(v)}${/[a-z]/i.test(unit) ? ` ${unit}` : ""}`);
      const bar = (name, dv, v, c, state) => ({
        name, v, c, t: dl(dv), n: tol && num(dv) != null ? ((m.higher_better ? 1 : -1) * num(dv)) / tol : null,
        state
      });
      return {
        m, hot, val, tol: tol ? raw(tol) : null, label: /[↑↓]/.test(m.metric) ? m.metric : `${m.metric} ${m.higher_better ? "↑" : "↓"}`, sub: `v47 ${val(m.v47_ref)}`,
        bars: [
          bar("Tier B2 paged_plan (FP64 RoPE)", m.delta_tierb, m.tierb_opt, C.blue, "PASS (400-video parity)"),
          bar("Track 2B zero-shot (WAN_FP32_ROPE=1)", m.delta_2b, m.t2b_fp32_rope, C.amber, hot || (tol && Math.abs(num(m.delta_2b)) > tol) ? "CAND_TOL_WARN" : "PASS")
        ]
      };
    });
    const D = clamp(Math.max(...M.flatMap((q) => q.bars.map((b) => Math.abs(b.n || 0)))) * 1.12, 1.6, 4);
    const H = head(w, `${list.length} frozen eval_all metrics against v47`, "Each bar is the change from v47 divided by that metric's tolerance, turned so that right is better. The shaded band is within tolerance.");
    const names = ["Tier B2 Δ", "2B Δ"], cw = names.map((t, k) => Math.max(tw(t, 10.5, 500), ...M.map((q) => tw(q.bars[k].t, 11.5, 700))) + 18);
    const lw = labelW(M, w * 0.26), rowH = 42, x0 = lw + 18, x1 = w - cw[0] - cw[1], yT = H.h + 22, yB = yT + M.length * rowH, X = lin(-D, D, x0, x1);
    const glow = `mc-glow-${uid}`;
    defs += `<filter id="${glow}" x="-5%" y="-60%" width="110%" height="220%"><feGaussianBlur stdDeviation="6"/></filter>`;
    let s = H.s + rect(X(-1), yT, X(1) - X(-1), yB - yT, C.green, { "fill-opacity": 0.1 });
    s += gridX(X, ticks(-D, D, 6), yT, yB, sraw, "Signed change ÷ tolerance (worse ← 0 → better)", x0, x1) + line(X(0), yT, X(0), yB, C.axis, { "stroke-width": 1.4 });
    names.forEach((t, k) => { s += txt(w - (k ? 0 : cw[1]), H.h + 9, t, 10.5, C.muted, "e", 500); });
    M.forEach((q, i) => {
      const y = yT + i * rowH, yc = y + rowH / 2;
      if (q.hot) {
        s += rect(-5, y + 2, w + 10, rowH - 4, C.amber, { rx: 8, "fill-opacity": 0.32, filter: `url(#${glow})` }) +
          rect(-5, y + 2, w + 10, rowH - 4, C.amber, { rx: 8, "fill-opacity": 0.1, stroke: C.amber, "stroke-width": 1.5 });
      }
      s += rowLabel(q, lw, yc);
      q.bars.forEach((b, k) => {
        const yb = yc - 13 + k * 14, e = X(clamp(b.n || 0, -D, D)), z = X(0), off = Math.abs(b.n || 0) > D;
        if (b.n != null) {
          s += rect(Math.min(e, z), yb, Math.max(1.5, Math.abs(e - z)), 12, b.c, {
            rx: 2, ...tip(`${q.m.metric}: ${b.name}`, [["v47 reference", q.val(q.m.v47_ref)], ["Measured", q.val(b.v)], ["Change", b.t], ["Tolerance", q.tol], ["Status", b.state]])
          });
        }
        if (off) s += txt(e + (b.n > 0 ? 3 : -3), yb + 6, b.n > 0 ? "»" : "«", 12, b.c, b.n > 0 ? "s" : "e", 700);
        s += txt(w - (k ? 0 : cw[1]), yc, b.t, 11.5, k && q.hot ? C.amber : C.text, "e", 700);
      });
    });
    let h = yB + 44;
    const hot = M.find((q) => q.hot);
    if (hot) {
      const [t, b] = hot.bars;
      s += rect(0, h, w, 52, C.amber, { rx: 8, "fill-opacity": 0.12, stroke: C.amber }) +
        txt(14, h + 17, `${hot.m.metric} ${b.t} (${hot.val(hot.m.v47_ref)} → ${hot.val(b.v)}, ${b.state})`, 13, C.amber, "s", 700) +
        txt(14, h + 36, `Tier B2 paged_plan on the same metric: ${t.t} (${t.state})`, 11.5, C.text);
      h += 56;
    }
    return {
      s, h, note: typeof d.honest_2b_callout === "string" ? d.honest_2b_callout : "", label: "Change in frozen evaluation metrics against v47",
      legend: [["Tier B2 paged_plan (FP64 RoPE)", C.blue], ["Track 2B zero-shot (WAN_FP32_ROPE=1)", C.amber], ["Within tolerance", C.green, "light"]]
    };
  }

  function buildInfer(w, o) {
    if (o.sub === "distill") return distillPanel(w);
    const d = need("stage_a.infer_50step");
    return o.sub === "eval2b" ? evalPanel(w, d) : inferPanel(w, d);
  }

  /* ---------- Stage A: roofline ---------- */
  function buildRoofline(w) {
    const d = need("stage_a.roofline_2c"), K = d.kernel_comparison, lo = num(d.utilization_pct_min), hi = num(d.utilization_pct_max), peak = num(d.h20_peak_tflops);
    const got = `${f(d.triton_achieved_min, 0)}–${f(d.triton_achieved_max, 0)}`;
    const H = head(w, "H20-3e BF16 roofline utilization", `${d.tile_size} Triton block-sparse FA2 reaches ${got} of ${f(peak, 0)} TFLOPS across the P4, P6 and P10 workloads`);
    const yT = H.h + 22, cx = 112, cy = yT + 110, R = 92;
    let s = H.s + path(arc(cx, cy, R, 0, 1), { stroke: C.grid, "stroke-width": 18 }) + path(arc(cx, cy, R, 0, lo / 100), { stroke: C.teal, "stroke-opacity": 0.4, "stroke-width": 18 }) +
      path(arc(cx, cy, R, lo / 100, hi / 100), { stroke: C.teal, "stroke-width": 26, ...tip("Achieved band", [["Throughput", `${got} TFLOPS`], ["BF16 peak", `${f(peak, 0)} TFLOPS`], ["Utilization", `${f(lo, 0)}–${f(hi, 0)}%`]]) }) +
      txt(cx, cy - 32, `${f(lo, 0)}–${f(hi, 0)}%`, 25, C.text, "m", 700) + txt(cx, cy - 9, "of BF16 peak", 11.5, C.muted, "m") +
      txt(cx - R, cy + 14, "0", 11, C.muted, "m") + txt(cx + R, cy + 14, `${f(peak, 0)} TFLOPS`, 11, C.muted, "m");

    const x0 = 300, x1 = w - 4, vals = K.map((k) => num(k.triton_tflops)).filter((v) => v != null), floor = Math.min(100, Math.floor((Math.min(...vals) - 8) / 10) * 10);
    const Y = lin(floor, peak * 1.05, cy, yT), X = (i) => x0 + ((i + 0.5) * (x1 - x0)) / K.length;
    s += gridY(Y, ticks(floor, peak, 4), x0, x1, raw);
    s += rect(x0, Y(d.triton_achieved_max), x1 - x0, Y(d.triton_achieved_min) - Y(d.triton_achieved_max), C.teal, { "fill-opacity": 0.2 });
    s += line(x0, Y(peak), x1, Y(peak), C.rose, { "stroke-width": 2 }) + txt(x1, Y(peak) - 10, `BF16 peak ${f(peak, 0)} TFLOPS`, 11, C.rose, "e", 600);
    s += path(smooth(K.map((k, i) => [X(i), k.triton_tflops, i]).filter((p) => num(p[1]) != null).map((p) => [p[0], Y(p[1])])), { stroke: C.teal, "stroke-width": 2.4 });
    K.forEach((k, i) => {
      s += txt(X(i), cy + 13, k.cfg, 11, C.muted, "m");
      if (num(k.triton_tflops) == null) return;
      s += circ(X(i), Y(k.triton_tflops), 5.5, C.teal, { stroke: C.surface, "stroke-width": 1.5, ...tip(`${k.cfg}: Triton throughput`, [["TFLOPS", f(k.triton_tflops, 1)], ["Share of peak", `${f((num(k.triton_tflops) / peak) * 100, 1)}%`]]) }) +
        txt(X(i), Y(k.triton_tflops) + 15, f(k.triton_tflops, 1), 10.5, C.text, "m", 600);
    });

    const y2 = cy + 48, series = [["Base FlexAttention", "base_flex_ms", C.slate], ["Unit-1D FlexAttention", "unit1d_flex_ms", C.blue], [`Triton ${d.tile_size}`, "triton_64_ms", C.teal]];
    const g = colPanel({
      w, title: "FA2 kernel time by workload (ms)", sub: `Pills give the speedup of ${d.tile_size} Triton over base FlexAttention`, h: 210,
      max: Math.max(...K.flatMap((k) => series.map((q) => num(k[q[1]]) || 0))) * 1.18,
      groups: K.map((k) => {
        const ac = (d.action_cross_ms_30l || []).find((q) => q.cfg === k.cfg);
        return {
          label: k.cfg, top: { t: `${f(k.speedup_vs_base)}×`, c: C.green },
          bars: series.map(([n, key, c]) => ({
            v: k[key], t: f(k[key], 1), c,
            tip: tip(`${k.cfg}: ${n}`, [["Kernel time", `${f(k[key])} ms`], ["Triton speedup vs base", `${f(k.speedup_vs_base)}×`], ["Triton throughput", `${f(k.triton_tflops, 1)} TFLOPS`],
              ["Action cross, 30L (SDPA / Flex / Triton)", ac ? `${raw(ac.sdpa_ms)} / ${raw(ac.flex_ms)} / ${raw(ac.triton_ms)} ms` : null]])
          }))
        };
      })
    });
    return { s: s + group(0, y2, g.s), h: y2 + g.h, legend: series.map(([n, , c]) => [n, c]).concat([["BF16 peak", C.rose, "line"]]), label: "Roofline utilization and kernel time by workload" };
  }

  /* ---------- Stage A: architecture stack ---------- */
  function buildArch(w, o) {
    const L = need("stage_a.architecture_stack"), rf = window.MULTICS_DATA.stage_a.roofline_2c || {};
    const find = (re) => L.find((l) => re.test(String(l.id))) || L.find((l) => re.test(String(l.layer)));
    const a2 = find(/2a/i), b2 = find(/2b/i), c2 = find(/2c/i), fall = [C.slate, C.blue, C.amber, C.teal, C.violet];
    const flags = (l) => (Array.isArray(l.flags) ? l.flags.join(", ") : any(l.flags) || "");
    const hue = (l) => (l && /^(#|rgb|hsl|var\()/i.test(String(l.color)) ? l.color : fall[Math.max(0, L.indexOf(l)) % fall.length]);
    const node = (l, x, y, bw, bh, body, dash) => {
      const c = hue(l), on = !!l && o.activeLayerId != null && String(l.id) === String(o.activeLayerId);
      const t = l ? tip(l.layer, [["Flags", flags(l)], ["Impact", any(l.impact)]], any(l.mechanism))["data-mtip"] : null;
      return `<g class="mc-node" role="button" tabindex="0" data-layer="${l ? L.indexOf(l) : -1}" aria-pressed="${on}"${A({ "aria-label": l ? esc(l.layer) : null, "data-mtip": t })}>` +
        rect(x, y, bw, bh, c, { class: "mc-box", rx: 8, "fill-opacity": on ? 0.32 : 0.12, stroke: c, "stroke-width": on ? 3 : 1.3, "stroke-dasharray": dash ? "6 4" : null }) + body + "</g>";
    };
    const shard = (x, y, z, seq) => [0, 1, 2, 3].map((k) => (seq
      ? rect(x, y + (k * z) / 4, z, z / 4 - 1.2, C.blue, { "fill-opacity": 1 - k * 0.2 })
      : rect(x + (k * z) / 4, y, z / 4 - 1.2, z, C.blue, { "fill-opacity": 1 - k * 0.2 }))).join("");

    const H = head(w, "How the Stage A tracks compose inside one DiT block", "Solid boxes always run and the dashed box is optional. Select a box to inspect its layer.");
    const cg = 42, bw = (w - 5 * cg) / 4, bh = 84, yF = H.h + 4, yM = yF + 62, yS = yM + bh + 20, yMid = yM + bh / 2;
    const boxes = [
      [a2, "Track 2A", "Ulysses All-to-All", "S/4 shards become H/4 shards"],
      [b2, "Track 2B, optional (N2)", "Fused RMSNorm + FP32 RoPE", "Q/K norm and rotation in one pass", 1],
      [c2, "Track 2C", `${rf.tile_size || "64×64"} Triton Block-Sparse FA2`, `${f(rf.utilization_pct_min, 0)}–${f(rf.utilization_pct_max, 0)}% of BF16 peak`],
      [a2, "Track 2A", "Reverse All-to-All", "H/4 shards become S/4 shards"]
    ];
    let s = H.s + node(a2, 0, yF, w, 36, txt(w / 2, yF + 18, "Track 2A, FSDP2 lane: AllGather this block's parameters while prefetching the next block", 12, C.text, "m", 600));
    boxes.forEach(([l, tag, t, desc, dash], i) => {
      const x = cg + i * (bw + cg);
      s += arrow(x + bw / 2, yF + 38, x + bw / 2, yM - 2, C.muted) + node(l, x, yM, bw, bh,
        txt(x + 10, yM + 15, fit(tag, bw - 20, 10.5, 600), 10.5, C.muted, "s", 600) +
        wrap(t, bw - 20, 12.5, 700, 2).map((q, k) => txt(x + 10, yM + 33 + k * 16, q, 12.5, C.text, "s", 700)).join("") +
        txt(x + 10, yM + bh - 12, fit(desc, bw - 20, 10.5), 10.5, C.muted), dash);
    });
    for (let j = 0; j < 5; j++) {
      const gx = j * (bw + cg), sx = gx + cg / 2, lx = clamp(sx, 52, w - 52), seq = j === 0 || j === 4;
      s += arrow(gx + 3, yMid, gx + cg - 4, yMid, C.muted) + path(`M${r(sx)} ${r(yMid + 7)}V${r(yS - 9)}H${r(lx)}V${r(yS - 2)}`, { stroke: C.axis, ...DASH }) + shard(lx - 14, yS, 28, seq) +
        txt(lx, yS + 42, seq ? "[B, S/4, H, D]" : "[B, H/4, S, D]", 11, C.text, "m", 600, { "font-family": MONO }) +
        txt(lx, yS + 57, seq ? "sequence sharded" : "4D BHSD, heads sharded", 10, C.muted, "m");
    }
    const yC = yS + 98, n = L.length, kw = (w - (n - 1) * 12) / n;
    s += txt(0, yC - 15, "Layers in stacking order", 12, C.text, "s", 700);
    L.forEach((l, i) => {
      const x = i * (kw + 12), T = wrap(l.layer, kw - 20, 12, 700, 2), F = wrap(flags(l), kw - 20, 10, 400, 2);
      s += node(l, x, yC, kw, 76, T.map((q, k) => txt(x + 10, yC + 15 + k * 15, q, 12, C.text, "s", 700)).join("") +
        F.map((q, k) => txt(x + 10, yC + 21 + T.length * 15 + k * 13, q, 10, C.muted)).join(""));
    });
    return {
      s, h: yC + 80, label: "Stage A architecture stack and tensor flow",
      after: (el) => {
        const all = () => Array.from(el.querySelectorAll("[data-layer]"));
        const pick = (g) => {
          const l = L[Number(g.getAttribute("data-layer"))], k = all().indexOf(g);
          if (!l) return;
          API.renderArchStackSVG(el, Object.assign({}, o, { activeLayerId: l.id }));
          const again = all()[k];
          if (again && again.focus) again.focus({ preventScroll: true });
          if (typeof o.onSelectLayer === "function") o.onSelectLayer(l);
        };
        all().forEach((g) => {
          g.addEventListener("click", () => pick(g));
          g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(g); } });
        });
      }
    };
  }

  /* ---------- Stage B, Track 3A: selection funnel and map balance ---------- */
  function buildMaps(W) {
    const d = need("stage_b.track_3a"), v9 = d.val90r, v6 = d.val60r, maps = d.map_distribution;
    const left = (w) => {
      const H = head(w, "Anti-leakage selection", "From every discovered CSV to two held-out validation sets"), half = (w - 14) / 2, mid = w / 2;
      const box = (x, y, bw, bh, c, big, small, t, dash) => {
        const S = small ? wrap(small, bw - 16, 11, 400, 2) : [], top = y + (bh - 17 - S.length * 14) / 2;
        return rect(x, y, bw, bh, c, { rx: 8, "fill-opacity": 0.13, stroke: c, "stroke-dasharray": dash ? "5 4" : null, ...t }) +
          txt(x + bw / 2, top + 8.5, fit(big, bw - 12, 13.5, 700), 13.5, C.text, "m", 700) + S.map((q, k) => txt(x + bw / 2, top + 24 + k * 14, q, 11, C.muted, "m")).join("");
      };
      const y1 = H.h + 2, y2 = y1 + 64, y3 = y2 + 86, y4 = y3 + 64;
      const set = (n, v) => tip(n, [["Rounds", any(v.rounds)], ["Matches", any(v.matches)], ["Rows (clips)", any(v.rows)]]);
      const s = H.s + box(0, y1, w, 42, C.slate, `${d.csv_total} Discovered CSVs`, "", tip("Discovered CSVs", [["Total", any(d.csv_total)]])) + arrow(mid, y1 + 43, mid, y2 - 2, C.muted) +
        box(0, y2, half, 56, C.rose, `-${d.train_csvs} Train CSVs`, `${d.excluded_train_matches} matches`, tip("Excluded: training data", [["CSVs", any(d.train_csvs)], ["Matches", any(d.excluded_train_matches)]]), true) +
        box(half + 14, y2, half, 56, C.rose, "-first100", `overlap ${SPEC.first100Overlap}`, tip("Excluded: first100", [["Overlap match", SPEC.first100Overlap], ["Matches excluded, union", any(d.excluded_union_matches)]]), true) +
        arrow(mid, y2 + 58, mid, y3 - 2, C.muted) + txt(mid + 12, y2 + 70, `${d.excluded_union_matches} matches excluded (union)`, 11, C.muted) +
        box(w * 0.12, y3, w * 0.76, 42, C.blue, `${SPEC.filesVerified} Files Verified`, "", tip("File verification", [["Verified", SPEC.filesVerified]])) +
        arrow(half / 2 + w * 0.06, y3 + 43, half / 2 + w * 0.06, y4 - 2, C.muted) + arrow(w - half / 2 - w * 0.06, y3 + 43, w - half / 2 - w * 0.06, y4 - 2, C.muted) +
        box(0, y4, half, 62, C.teal, "val90r", `${v9.rounds}r / ${v9.matches}m, ${v9.rows} clips`, set("val90r", v9)) + box(half + 14, y4, half, 62, C.violet, "val60r", `${v6.rounds}r / ${v6.matches}m, ${v6.rows} clips`, set("val60r", v6)) +
        pill(mid, y4 + 82, "0 overlap (anti-leakage)", { a: "m", c: C.green, size: 12 });
      return { s, h: y4 + 96 };
    };
    const extra = (m) => (num(m.val90r_clips) || 0) - (num(m.val90r_rounds) || 0), odd = maps.reduce((a, b) => (extra(b) > extra(a) ? b : a));
    const right = (w) => colPanel({
      w, title: "Rounds and clips per map", sub: `${odd.map} carries ${odd.val90r_rounds} rounds but ${odd.val90r_clips} clips in val90r`, h: 236, pad: 30,
      max: Math.max(...maps.flatMap((m) => [m.val90r_rounds, m.val90r_clips, m.val60r_rounds, m.val60r_clips].map((v) => num(v) || 0))) * 1.24,
      groups: maps.map((m) => ({
        label: m.map, top: m === odd && extra(m) > 0 ? { t: `${m.val90r_rounds}r/${m.val90r_clips}c`, c: C.amber } : null,
        bars: [["val90r rounds", m.val90r_rounds, C.teal], ["val90r clips", m.val90r_clips, C.teal, 0.42], ["val60r rounds", m.val60r_rounds, C.violet], ["val60r clips", m.val60r_clips, C.violet, 0.42]].map(([n, v, c, op]) => ({
          v, c, o: op, t: any(v) || "n/a", tip: tip(`${m.map}: ${n}`, [["val90r", `${m.val90r_rounds} rounds, ${m.val90r_clips} clips`], ["val60r", `${m.val60r_rounds} rounds, ${m.val60r_clips} clips`]])
        }))
      }))
    });
    return {
      ...dual(W, left, right, 0.46), label: "Validation set selection funnel and map distribution",
      legend: [["val90r rounds", C.teal], ["val90r clips", C.teal, "light"], ["val60r rounds", C.violet], ["val60r clips", C.violet, "light"], ["Excluded", C.rose, "dash"]]
    };
  }

  /* ---------- Stage B, Track 3B: gate forest plot ---------- */
  const perLayer = (p) => {
    if (p == null) return [];
    const val = (v) => (num(v) == null ? any(v) : f(v, 3));
    if (Array.isArray(p)) return p.map((v, i) => (v && typeof v === "object" ? [`AUROC ${v.layer == null ? i + 1 : v.layer}`, val(v.auroc)] : [`AUROC ${["L6", "L12", "L17", "L23"][i] || i + 1}`, val(v)]));
    if (typeof p === "object") return Object.entries(p).map(([k, v]) => [`AUROC ${/^\d/.test(k) ? `L${k}` : k}`, val(v)]);
    return [["Per-layer AUROC", String(p)]];
  };
  function buildForest(w) {
    const d = need("stage_b.track_3b.part_a_gate"), M = d.models, S = SPEC.auroc, pose = M.find((m) => /pose/i.test(`${m.id} ${m.label}`));
    const ci = (m) => num(m.ci_lo) != null && num(m.ci_hi) != null;
    const val = (m) => f(m.auroc, 3) + (ci(m) ? ` [${f(m.ci_lo, 3)}, ${f(m.ci_hi, 3)}]` : "");
    const verdict = (m) => (!ci(m) ? "point estimate only" : num(m.ci_lo) >= S.gate ? `CI lower bound clears ${f(S.gate)}` : `CI lower bound below ${f(S.gate)}`);
    const H = head(w, "Gate separability: AUROC with 95% CI", any(d.scope));
    const lw = labelW(M.map((m) => ({ label: m.label })), w * 0.25), vw = Math.max(...M.map((m) => Math.max(tw(val(m), 12, 700), tw(verdict(m), 10.5))));
    const x0 = lw + 18, x1 = w - vw - 24, rowH = 52, yT = H.h + 38, yB = yT + M.length * rowH, X = lin(S.lo, S.hi, x0, x1);
    const ref = (v, t, c, y) => line(X(v), y + 9, X(v), yB, c, REF) + txt(clamp(X(v), tw(t, 11, 600) / 2, w - tw(t, 11, 600) / 2), y, t, 11, c, "m", 600);
    let s = H.s + gridX(X, ticks(S.lo, S.hi, 6), yT, yB, (v) => f(v), "AUROC", x0, x1);
    s += ref(S.gate, `${f(S.gate)} pre-registered lower-CI gate`, C.rose, H.h + 6) + ref(S.chance, `${f(S.chance)} chance`, C.muted, H.h + 24);
    if (pose) s += ref(num(pose.auroc), `${f(pose.auroc, 3)} Pose-Only baseline`, C.amber, H.h + 24);
    M.forEach((m, i) => {
      const y = yT + rowH * (i + 0.5), base = m === pose, c = base ? C.amber : C.blue, x = X(clamp(num(m.auroc), S.lo, S.hi));
      let g = rect(x0, y - rowH / 2 + 4, x1 - x0, rowH - 8, "transparent");
      if (ci(m)) {
        const a = X(clamp(num(m.ci_lo), S.lo, S.hi)), b = X(clamp(num(m.ci_hi), S.lo, S.hi));
        g += line(a, y, b, y, c, { "stroke-width": 3 }) + line(a, y - 7, a, y + 7, c, { "stroke-width": 2.4 }) + line(b, y - 7, b, y + 7, c, { "stroke-width": 2.4 });
      }
      g += base ? path(`M${r(x)} ${r(y - 9)}l9 9l-9 9l-9 -9z`, { fill: c, stroke: C.surface, "stroke-width": 1.5 }) : circ(x, y, 6.5, c, { stroke: C.surface, "stroke-width": 1.5 });
      const t = tip(m.label, [["AUROC", f(m.auroc, 3)], ["95% CI", ci(m) ? `[${f(m.ci_lo, 3)}, ${f(m.ci_hi, 3)}]` : null], ["ECE", any(m.ece)], ["Gain", any(m.gain)], ...perLayer(m.per_layer)], any(m.note));
      s += `<g${A(t)}>${g}</g>` + rowLabel({ label: m.label }, lw, y) + txt(w, y - 8, val(m), 12, C.text, "e", 700) +
        txt(w, y + 9, verdict(m), 10.5, ci(m) && num(m.ci_lo) < S.gate ? C.rose : C.muted, "e");
    });
    return {
      s, h: yB + 42, label: "Forest plot of gate AUROC with 95% confidence intervals",
      legend: [["Learned gate, 95% CI", C.blue, "line"], ["Pose-Only baseline", C.amber], ["Pre-registered gate", C.rose, "dash"], ["Chance", C.muted, "dash"]]
    };
  }

  /* ---------- Stage B, Track 3B: CamQKTap across layers ---------- */
  function buildCam(w, o) {
    const d = need("stage_b.track_3b.cam_qk_tap"), L = d.layers, swap = !!o.showSwap;
    const series = [["Team 0", "t0_rho_a", C.blue], ["Team 1", "t1_rho_a", C.amber]]
      .concat(swap ? [["Team 0 swap", "t0_rho_swap", C.blue, true], ["Team 1 swap", "t1_rho_swap", C.amber, true]] : []);
    const gapOf = (a, b) => L.reduce((t, l) => t + Math.abs(num(l[a]) - num(l[b])), 0) / L.length;
    let sub = `ρ_q = ||cam_q|| / ||q|| on Round 0 (r06/f330). Medians: Team 0 ${f(d.team0_median_rho_a, 6)}, Team 1 ${f(d.team1_median_rho_a, 6)}. ${d.gt_1pct_ratio} entries exceed 1.0%.`;
    if (swap) {
      const cross = (gapOf("t0_rho_swap", "t1_rho_a") + gapOf("t1_rho_swap", "t0_rho_a")) / 2, own = (gapOf("t0_rho_swap", "t0_rho_a") + gapOf("t1_rho_swap", "t1_rho_a")) / 2;
      sub += ` Under H1_anchor_swap each team's curve sits ${f(cross, 5)} from the other team's Arm A curve on average, against ${f(own, 5)} from its own.`;
    }
    const H = head(w, `Live CamQKTap ratio across ${L.length} layers`, sub);
    const peak = L.reduce((a, b) => ((num(b.max_rho_a) || 0) > (num(a.max_rho_a) || 0) ? b : a));
    const hi = Math.max(SPEC.rhoRef, ...L.flatMap((l) => series.map((q) => num(l[q[1]]) || 0).concat(num(l.max_rho_a) || 0))) * 1.14;
    const x0 = 48, x1 = w - 104, yT = H.h + 20, yB = yT + 270, last = L[L.length - 1];
    const X = lin(num(L[0].layer), num(last.layer), x0 + 8, x1 - 8), Y = lin(0, hi, yB, yT), refText = `${f(SPEC.rhoRef * 100, 1)}% (${raw(SPEC.rhoRef)})`;
    const pts = (k) => L.filter((l) => num(l[k]) != null).map((l) => [X(l.layer), Y(l[k])]);
    const curve = (k, a) => { const p = pts(k); return p.length > 1 ? path(smooth(p), a) : ""; };
    let s = H.s + gridY(Y, ticks(0, hi, 6), x0, x1, (v) => f(v, 3)) +
      gridX(X, L.map((l) => num(l.layer)).filter((v, i, a) => v % 5 === 0 || i === a.length - 1), yT, yB, (v) => `L${v}`, "DiT layer", x0, x1) +
      line(x0, Y(SPEC.rhoRef), x1, Y(SPEC.rhoRef), C.rose, REF) + curve("max_rho_a", { stroke: C.slate, "stroke-width": 1.4, "stroke-dasharray": "1.5 3.5" });
    series.forEach(([, k, c, dash]) => {
      s += curve(k, { stroke: c, "stroke-width": dash ? 2 : 2.8, "stroke-dasharray": dash ? "7 5" : null });
      if (!dash) s += pts(k).map((p) => circ(p[0], p[1], 2.4, c)).join("");
    });
    const px = X(peak.layer), py = Y(peak.max_rho_a);
    s += circ(px, py, 6, "none", { stroke: C.rose, "stroke-width": 2.4 }) +
      txt(Math.min(px + 40, x1), py - 17, `L${peak.layer}: max ρ_q ${f(d.max_rho_q, 5)}, min κ_q ${f(d.min_kappa_q, 5)}`, 11.5, C.text, "e", 700);
    const marks = series.map(([n, k, c]) => [n, Y(last[k]), c]).concat([[refText, Y(SPEC.rhoRef), C.rose]]);
    spread(marks.map((m) => m[1]), 14).forEach((y, i) => { s += txt(x1 + 6, y, marks[i][0], 11, marks[i][2], "s", 600); });
    const step = (x1 - x0 - 16) / Math.max(1, L.length - 1);
    L.forEach((l) => {
      s += rect(X(l.layer) - step / 2, yT, step, yB - yT, "transparent", {
        ...tip(`Layer ${l.layer}`, [["Team 0 ρ_q, Arm A", f(l.t0_rho_a, 6)], ["Team 1 ρ_q, Arm A", f(l.t1_rho_a, 6)], ["Team 0 ρ_q, swap", f(l.t0_rho_swap, 6)], ["Team 1 ρ_q, swap", f(l.t1_rho_swap, 6)],
          ["Max ρ_q", f(l.max_rho_a, 5)], ["Min κ_q", f(l.min_kappa_a, 5)], ["Entries above 1%", any(l.gt_1pct_count)]]), class: "mc-hit"
      });
    });
    return {
      s, h: yB + 42, label: "Camera query ratio by layer for both teams",
      legend: [["Team 0 (Arm A)", C.blue, "line"], ["Team 1 (Arm A)", C.amber, "line"], ["Per-layer max", C.slate, "dash"], [`${refText} reference`, C.rose, "dash"]]
        .concat(swap ? [["Team 0 (H1_anchor_swap)", C.blue, "dash"], ["Team 1 (H1_anchor_swap)", C.amber, "dash"]] : [])
    };
  }

  /* ---------- Stage B, Track 3B: Part B arms ---------- */
  const isGT = (a) => /(^|[^a-z])gt([^a-z]|$)|ground/i.test(`${a.id} ${a.label}`);
  const armHues = (arms) => {
    const set = [C.slate, C.blue, C.violet, C.teal];
    let k = 0;
    return new Map(arms.map((a) => [a, isGT(a) ? C.text : set[k++ % set.length]]));
  };
  const ratio = (a) => {
    const n = a.sfm_valid_n, p = pc(a.sfm_valid_pct);
    if (typeof n === "string" && n.includes("/")) return n.replace(/\s/g, "");
    return p && num(n) != null ? `${n}/${Math.round((num(n) / p) * 100)}` : "n/a";
  };
  const armRows = (a) => [
    ["SfM valid", `${f(pc(a.sfm_valid_pct), 1)}% (${ratio(a)})`], [`${ROT}, common-valid`, f(a.roterr_common_rad, 3)], [`${ROT}, worst-imputed`, f(a.roterr_worst_rad, 3)],
    ["TransErr, common", raw(a.transerr_common)], ["CamMC, common", raw(a.cammc_common)], ["GeoKPM, all", `${f(pc(a.geokpm_all), 1)}%`],
    ["PSNR", `${f(a.psnr)} dB`], ["LPIPS", f(a.lpips, 4)], ["FVD", num(a.fvd) ? f(a.fvd) : null], ["Action, balanced", raw(a.action_bal)], ["Teacher-forced MSE", raw(a.tf_mse)]
  ];

  function decayPanel(w, labs, arms, hue) {
    const P = arms.filter((a) => Array.isArray(a.periods) && a.periods.length), gt = P.find(isGT), gen = P.filter((a) => !isGT(a)), n = labs.length;
    const range = (i) => { const v = gen.map((a) => pc(a.periods[i])); return `${f(Math.min(...v), 1)}–${f(Math.max(...v), 1)}%`; };
    const H = head(w, "GeoKPM decay over the rollout",
      `${gt ? `GT falls from ${f(pc(gt.periods[0]), 1)}% to ${f(pc(gt.periods[n - 1]), 1)}%. ` : ""}Generated arms fall from ${range(0)} to ${range(n - 1)}.`);
    const hi = Math.max(...P.flatMap((a) => a.periods.map((v) => pc(v) || 0))) * 1.14, x0 = 44, x1 = w - 150, yT = H.h + 18, yB = yT + 270;
    const X = (i) => x0 + 34 + (i * (x1 - x0 - 50)) / Math.max(1, n - 1), Y = lin(0, hi, yB, yT);
    let s = H.s + gridY(Y, ticks(0, hi, 6), x0, x1, (v) => `${raw(v)}%`);
    labs.forEach((t, i) => { s += line(X(i), yT, X(i), yB, C.grid, DASH) + txt(X(i), yB + 14, t, 11, C.muted, "m"); });
    P.forEach((a) => {
      const c = hue.get(a), ref = a === gt, q = a.periods.map((v, i) => [X(i), Y(pc(v))]);
      s += path(smooth(q), { stroke: c, "stroke-width": ref ? 3.2 : 2.2 });
      q.forEach((p, i) => {
        const v = `${f(pc(a.periods[i]), 1)}%`;
        s += circ(p[0], p[1], ref ? 5.5 : 4.5, c, { stroke: C.surface, "stroke-width": 1.5, ...tip(`${a.label}: ${labs[i] || `Period ${i}`}`, [["GeoKPM", v], ["GeoKPM, all periods", `${f(pc(a.geokpm_all), 1)}%`]]) });
        if (ref) s += txt(p[0], p[1] - 15, v, 11, C.text, "m", 700);
      });
    });
    spread(P.map((a) => Y(pc(a.periods[n - 1]))), 15).forEach((y, i) => {
      s += txt(x1 + 2, y, `${fit(P[i].label, 92, 11, 600)} ${f(pc(P[i].periods[n - 1]), 1)}%`, 11, hue.get(P[i]), "s", 600);
    });
    return { s, h: yB + 26, legend: P.map((a) => [a.label, hue.get(a), "line"]), label: "GeoKPM by rollout period for ground truth and each arm" };
  }

  function buildPartB(w, o) {
    const d = need("stage_b.track_3b"), arms = d.part_b_arms, hue = armHues(arms), gen = arms.filter((a) => !isGT(a));
    const axisTitle = (p, title, sub, t) => { p.s += txt(0, head(w, title, sub).h + 12, t, 11, C.muted, "s", 600); return p; };
    if (o.metric === "geokpm_decay") return decayPanel(w, d.period_labels, arms, hue);
    if (o.metric === "roterr") {
      const title = `${ROT}: common-valid and worst-imputed`, sub = "42 帧累计弧度, lower is better. Worst-imputed gives failed registrations the worst-case value.";
      const p = colPanel({
        w, title, sub, h: 250, maxBar: 58, max: Math.max(...arms.flatMap((a) => [num(a.roterr_common_rad) || 0, num(a.roterr_worst_rad) || 0])) * 1.12,
        groups: arms.map((a) => ({
          label: a.label, bars: [
            { v: a.roterr_common_rad, t: f(a.roterr_common_rad), c: hue.get(a), tip: tip(`${a.label}: common-valid`, armRows(a)) },
            { v: a.roterr_worst_rad, t: f(a.roterr_worst_rad), c: hatch(hue.get(a)), st: hue.get(a), tip: tip(`${a.label}: worst-imputed`, armRows(a)) }
          ]
        }))
      });
      return { ...axisTitle(p, title, sub, ROT), legend: [["Common-valid", C.slate], ["Worst-imputed", C.slate, "hatch"]], label: `${ROT} by arm` };
    }
    if (o.metric === "fvd") {
      const rows = arms.filter((a) => num(a.fvd)), ref = gen[0], best = rows.reduce((a, b) => (num(b.fvd) < num(a.fvd) ? b : a));
      const title = "FVD by arm", sub = `Lowest is ${best.label} at ${f(best.fvd)}. Pills give the change from ${ref.label}. PSNR and LPIPS are in the tooltips.`;
      const p = colPanel({
        w, title, sub, h: 250, maxBar: 84, max: Math.max(...rows.map((a) => num(a.fvd))) * 1.2,
        groups: rows.map((a) => {
          const dv = num(a.fvd) - num(ref.fvd);
          return { label: a.label, top: a === ref ? null : { t: sg(dv), c: dv < 0 ? C.green : C.rose }, bars: [{ v: a.fvd, t: f(a.fvd), c: hue.get(a), tip: tip(a.label, armRows(a)) }] };
        })
      });
      return { ...axisTitle(p, title, sub, "FVD ↓"), label: "FVD by arm, lower is better" };
    }
    const fail = gen.map((a) => 100 - pc(a.sfm_valid_pct));
    const p = hbars({
      w, title: "SfM registration rate by arm", sub: `Registration still fails on ${f(Math.min(...fail), 1)}%–${f(Math.max(...fail), 1)}% of generated clips, depending on the arm`,
      max: 100, fmtTick: (v) => `${v}%`, axis: "Clips with a valid SfM solution", bh: 28, gap: 20,
      rows: arms.map((a) => ({ label: a.label, bars: [{ v: pc(a.sfm_valid_pct), t: `${f(pc(a.sfm_valid_pct), 1)}% (${ratio(a)})`, c: hue.get(a), tip: tip(a.label, armRows(a)) }] }))
    });
    const fill = hatch(C.rose);
    const failed = arms.map((a, i) => {
      const q = p.pos[i][0];
      return rect(q.x, q.y, p.x1 - q.x, q.h, fill, { "fill-opacity": 0.5, ...tip(`${a.label}: failed registration`, [["Failed", `${f(100 - pc(a.sfm_valid_pct), 1)}%`], ["Valid", ratio(a)]]) });
    }).join("");
    return { s: failed + p.s, h: p.h, legend: [["Valid registration", C.slate], ["Failed registration", C.rose, "hatch"]], label: "SfM registration rate by arm" };
  }

  /* ---------- Stage B, Track 3C: UE5 dual FOV ---------- */
  function buildUE5(W) {
    const d = need("stage_b.track_3c.pod1_ue5"), N = SPEC.fov.naive, T = SPEC.fov.real, lit = "INVALID (geokpm_valid=false)", lead = `${sg(d.hidden_lead_pp)} pp`;
    const times = `${f(d.sampson_ratio, 1)}×`;
    const left = (w) => {
      const a = hbars({
        w, title: `Sampson error drops ${times} at the true FOV`, sub: "Ground-truth epipolar residual in pixels", bh: 22, gap: 12, max: num(d.sampson_naive_px) * 1.05, fmtTick: (v) => `${raw(v)} px`,
        rows: [[`Naive ${N}`, d.sampson_naive_px, 2, C.slate], [`True ${T}`, d.sampson_true_px, 3, C.teal]].map(([label, v, k, c]) => ({
          label, bars: [{ v, t: `${f(v, k)} px`, c, tip: tip(`Sampson error, ${label}`, [["Error", `${f(v, k)} px`], ["Naive ÷ true", times]]) }]
        }))
      });
      const q = a.pos[1][0];
      a.s += pill(a.x1, q.y + q.h / 2, `${times} lower`, { a: "e", c: C.teal, size: 12 });
      const G = [["Pair-Macro", "pair_macro", ""], ["Match-Clustered", "clustered", SPEC.clusteredP]].map(([n, k, pv]) => ({
        n, pv, lo: d[`gt_geokpm_${k}_naive`], hi: d[`gt_geokpm_${k}_true`], gain: `${sg(d[`gt_geokpm_${k}_gain_pp`])} pp`
      }));
      const b = hbars({
        w, title: "Ground-truth GeoKPM gain by estimator", sub: "Pair-Macro and Match-Clustered are separate estimators. Quote each gain with its name.",
        right: 92, gap: 26, nt: 4, max: Math.max(...G.map((g) => num(g.hi) || 0)) * 1.08, fmtTick: (v) => `${raw(v)}%`,
        rows: G.map((g) => ({
          label: g.n, sub: g.pv ? `p=${g.pv}` : "", bars: [[g.lo, N, C.slate], [g.hi, T, C.teal]].map(([v, at, c]) => ({
            v, c, t: `${f(v)}%`, tip: tip(`GT GeoKPM, ${g.n}, ${at}`, [["GeoKPM", `${f(v)}%`], ["Gain, naive to true", g.gain], ["p-value", g.pv]])
          }))
        }))
      });
      G.forEach((g, i) => { const [u, v] = b.pos[i]; b.s += pill(w, (u.y + v.y + v.h) / 2, g.gain, { a: "e", c: C.teal, size: 12 }); });
      return { s: a.s + group(0, a.h + 16, b.s), h: a.h + 16 + b.h };
    };
    const right = (w) => {
      const cells = d.cells, bad = (c) => c.id === SPEC.invalidCell || c.geokpm_valid === false || c.cal_valid === false;
      const good = cells.filter((c) => !bad(c)).sort((p, q) => pc(q.geokpm_57) - pc(p.geokpm_57)), [one, two] = good;
      const info = (c) => [[`GeoKPM @${N}`, `${f(pc(c.geokpm_73))}%`], [`GeoKPM @${T}`, `${f(pc(c.geokpm_57))}%`], ["PSNR", `${f(c.psnr)} dB`], ["LPIPS", f(c.lpips, 4)], ["LPIPS drift", any(c.drift_lpips)],
        ["IDM, raw", any(c.idm_raw)], ["IDM, balanced", any(c.idm_bal)], ["Steps", any(c.steps)], ["Calibration valid", any(c.cal_valid)]];
      const sub = one && two ? `At ${T}: ${f(pc(one.geokpm_57))}% vs ${f(pc(two.geokpm_57))}%. At ${N} the same gap reads ${sg(pc(one.geokpm_73) - pc(two.geokpm_73))} pp.` : "";
      const g = hbars({
        w, title: `True FOV reveals a hidden ${lead} lead`, sub, right: 96, bh: 22, gap: 42, nt: 4, fmtTick: (v) => `${raw(v)}%`, axis: "Model GeoKPM",
        max: Math.max(1, ...good.flatMap((c) => [pc(c.geokpm_73) || 0, pc(c.geokpm_57) || 0])) * 1.06,
        rows: cells.map((c) => ({
          label: c.label, sub: c.steps != null && !String(c.label).includes(String(c.steps)) ? `step ${c.steps}` : "",
          bars: [[c.geokpm_73, N, C.slate], [c.geokpm_57, T, C.teal]].map(([v, at, k]) => (bad(c) ? { v: 0, t: "", c: "none" } : { v: pc(v), t: `${f(pc(v))}%`, c: k, tip: tip(`${c.label}, ${at}`, info(c)) }))
        }))
      });
      if (one && two) {
        const a = g.pos[cells.indexOf(one)][1], b = g.pos[cells.indexOf(two)][1], x = g.x1 + 8, ya = a.y + a.h / 2, yb = b.y + b.h / 2;
        g.s += path(`M${r(a.x + 4)} ${r(ya)}H${r(x)}V${r(yb)}H${r(b.x + 4)}`, { stroke: C.green, "stroke-width": 1.8 }) + pill(w, (ya + yb) / 2, lead, { a: "e", c: C.green, size: 12 });
      }
      cells.forEach((c, i) => {
        if (!bad(c)) return;
        const [a, b] = g.pos[i], h = b.y + b.h - a.y, cx = (g.x0 + g.x1) / 2, cy = a.y + h / 2;
        g.s += rect(g.x0, a.y, g.x1 - g.x0, h, hatch(C.rose), { rx: 4, stroke: C.rose, ...tip(`${c.label}: ${lit}`, info(c), "UE7B fallback cell. Any GeoKPM value listed here is not comparable with the other cells.") });
        g.s += tw(lit, 11, 700) + 18 < g.x1 - g.x0 ? pill(cx, cy, lit, { a: "m", c: C.rose })
          : pill(cx, cy - 11, "INVALID", { a: "m", c: C.rose }) + pill(cx, cy + 11, "(geokpm_valid=false)", { a: "m", c: C.rose, size: 10 });
        if (c.id === SPEC.invalidCell) g.s += pill(w, cy - 8, `${f(d.ue7b_psnr_drop_db)} dB`, { a: "e", c: C.rose, size: 12 }) + txt(w - 8, cy + 11, "PSNR drop", 10, C.muted, "e");
      });
      return g;
    };
    return { ...dual(W, left, right), legend: [[`Naive ${N}`, C.slate], [`True ${T}`, C.teal], [lit, C.rose, "hatch"]], label: "UE5 dual-FOV calibration, ground truth and model cells" };
  }

  /* ---------- Stage B, Track 3C: long horizon and HierDeltaMem ---------- */
  function buildPod2(W) {
    const d = need("stage_b.track_3c.pod2_n4"), q = d.delta_mem_diag, arms = d.arms, hue = [C.slate, C.blue, C.amber, C.violet];
    const pair = (a, b, k, u = "") => `${f(a, k)}${u} → ${f(b, k)}${u}`;
    const info = (a) => [["LPIPS, chunk 1 → 2", pair(a.c1_lpips, a.c2_lpips, 4)], ["LPIPS drift", sg(a.lpips_drift, 4)], ["PSNR, chunk 1 → 2", pair(a.c1_psnr, a.c2_psnr, 2, " dB")],
      ["GeoKPM, chunk 1 → 2", pair(pc(a.c1_geokpm), pc(a.c2_geokpm), 1, "%")], ["Action, chunk 1 → 2", `${raw(a.c1_action)} → ${raw(a.c2_action)}`],
      ["Wall time", `${f(a.wall_s, 1)} s`], ["Relative cost", `${f(a.rel_cost)}×`], ["Teacher-forced MSE", raw(a.tf_mse)]];
    const left = (w) => {
      const H = head(w, "LPIPS drift from chunk 1 to chunk 2", `One match (${SPEC.pod2Match}, n=1), descriptive only. Lower is better.`);
      const vals = arms.flatMap((a) => [num(a.c1_lpips), num(a.c2_lpips)]).filter((v) => v != null), lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * 0.12 || 0.01;
      const x0 = 56, x1 = w - 160, yT = H.h + 44, yB = yT + 220, Y = lin(lo - pad, hi + pad, yB, yT), ring = { stroke: C.surface, "stroke-width": 1.5 };
      const yl = spread(arms.map((a) => Y(a.c1_lpips)), 15), yr0 = spread(arms.map((a) => Y(a.c2_lpips)), 28), yShift = Math.max(0, yT + 10 - Math.min(...yr0)), yr = yr0.map((y) => y + yShift);
      let s = H.s + line(x0, yT - 12, x0, yB, C.axis) + line(x1, yT - 12, x1, yB, C.axis) + txt(x0, yT - 26, "Chunk 1 (f1–164)", 11, C.muted, "m", 600) + txt(x1, yT - 26, "Chunk 2 (f165–320)", 11, C.muted, "m", 600);
      arms.forEach((a, i) => {
        const c = hue[i % hue.length], y1 = Y(a.c1_lpips), y2 = Y(a.c2_lpips);
        s += `<g${A(tip(a.label, info(a)))}>${line(x0, y1, x1, y2, "transparent", { "stroke-width": 18 })}${line(x0, y1, x1, y2, c, { "stroke-width": 3 })}${circ(x0, y1, 5.5, c, ring)}${circ(x1, y2, 5.5, c, ring)}</g>` +
          txt(x0 - 10, yl[i], f(a.c1_lpips, 3), 11, c, "e", 600) + txt(x1 + 12, yr[i] - 7, fit(a.label, 146, 11.5, 700), 11.5, c, "s", 700) +
          txt(x1 + 12, yr[i] + 8, `${f(a.c2_lpips, 3)} (drift ${sg(a.lpips_drift, 3)})`, 11, C.muted);
      });
      return { s, h: yB + 22 };
    };
    const right = (w) => {
      const floor = num(q.brownian_floor), gate = num(q.active_gate), below = num(q.o_agent_norm) < floor && num(q.q_agent_norm) < floor;
      const p = hbars({
        w, title: "HierDeltaMem cold-start diagnostic", sub: below ? "Both agent RMS ratios sit below the Brownian noise floor, so the memory path is not active yet" : "Agent RMS ratios against the noise floor and the active gate",
        bh: 30, gap: 32, nt: 4, max: gate * 1.12, axis: "RMS ratio", refs: [{ v: floor, t: `Brownian floor ${f(floor, 4)}`, c: C.rose }, { v: gate, t: `active gate ${f(gate, 4)}`, c: C.green }],
        rows: [["o_agent", q.o_agent_norm], ["q_agent", q.q_agent_norm]].map(([n, v]) => ({
          label: n, bars: [{ v, t: f(v, 4), c: C.violet, tip: tip(`${n} RMS ratio`, [["Ratio", f(v, 4)], ["Share of noise floor", `${f((num(v) / floor) * 100, 1)}%`], ["Share of active gate", `${f((num(v) / gate) * 100, 1)}%`]]) }]
        }))
      });
      const zero = num(q.zero_out_delta_mse);
      let x = 0, y = p.h + 14;
      [[`${SPEC.frozenGates} frozen`, C.rose], [`${f(q.cost_multiplier)}× wall-time cost`, C.amber], [`zero-out ΔMSE ${zero == null ? "n/a" : zero.toExponential(2)}`, C.slate]].forEach(([t, c]) => {
        const k = tw(t, 11.5, 700) + 14;
        if (x && x + k > w) { x = 0; y += 26; }
        p.s += pill(x, y, t, { c, size: 11.5 });
        x += k + 8;
      });
      return { s: p.s, h: y + 14 };
    };
    return { ...dual(W, left, right, 0.54), legend: arms.map((a, i) => [a.label, hue[i % hue.length], "line"]).concat([["Agent RMS ratio", C.violet]]), label: "Long-horizon LPIPS drift and HierDeltaMem diagnostic" };
  }

  /* ---------- Stage C schematics, drawn in a fixed 460 × 155 frame ---------- */
  const cTitle = (t) => txt(10, 12, t, 11.5, C.text, "s", 700);
  const cFoot = (t) => txt(10, 146, t, 9, C.muted);
  const cBox = (x, y, w, h, c, lines, o) => rect(x, y, w, h, c, { rx: 6, "fill-opacity": 0.16, stroke: c, ...o }) +
    lines.map((t, i) => txt(x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * 13, fit(t, w - 6, i ? 9 : 10, i ? 400 : 700), i ? 9 : 10, i ? C.muted : C.text, "m", i ? 400 : 700)).join("");

  const SCHEM = {
    C1() {
      const S = SPEC.stageC, g = S.genMin, [t0, t1] = S.totalMin, X = lin(0, t1, 62, 452);
      const seg = (a, b, y, c, t, note) => cBox(X(a) + 0.5, y, X(b) - X(a) - 1, 28, c, [t], tip(t, [], note));
      return cTitle("C1: generation and SfM overlap") + txt(10, 45, "GPU 0–7", 9.5, C.text, "s", 600) + txt(10, 79, "CPU", 9.5, C.text, "s", 600) + txt(10, 91, "32–40w", 9.5, C.muted) +
        seg(0, g, 31, C.blue, `400-clip val90r gen, ${g}m`, `Planned GPU time ${g}m`) + seg(0, g, 71, C.teal, "first100 2× SfM + val90r GT SfM", "Runs on CPU while the GPUs generate") +
        seg(g, t0, 71, C.violet, "val90r v47 SfM", `Needs the generated clips. Finishes at ${t0}–${t1}m.`) + rect(X(t0), 71, X(t1) - X(t0), 28, hatch(C.violet)) +
        line(X(g), 25, X(g), 110, C.axis, DASH) + line(X(0), 110, X(t1), 110, C.axis) + [0, 60, 120, g].map((v) => txt(X(v), 121, `${v}m`, 9, C.muted, "m")).join("") +
        txt(X(t1), 121, `${t0}–${t1}m total`, 9.5, C.text, "e", 700) + cFoot("CPU stage boundaries are schematic.");
    },
    C2() {
      const cols = ["Eval @64", "Eval @32"], rows = [["Arm A", "FP64"], ["Arm B", "FP32"]], hue = [[C.slate, C.blue], [C.amber, C.teal]];
      const role = [["reference", "eval precision only"], ["arm precision only", "both changed"]];
      let s = cTitle("C2: causal precision matrix");
      cols.forEach((t, j) => { s += txt(113 + j * 108, 30, t, 9.5, C.muted, "m", 600); });
      rows.forEach((q, i) => {
        s += txt(10, 55 + i * 48, q[0], 10, C.text, "s", 700) + txt(10, 68 + i * 48, q[1], 9, C.muted);
        cols.forEach((t, j) => { s += cBox(62 + j * 108, 40 + i * 48, 102, 42, hue[i][j], [`${q[0]} ${t.slice(5)}`, role[i][j]], tip(`${q[0]} (${q[1]}), ${t}`, [["Isolates", role[i][j]]])); });
      });
      return s + arrow(276, 85, 312, 85, C.violet) + cBox(314, 56, 136, 58, C.violet, ["D1 FUSE_NORM", "diagnostic fork"], { "stroke-dasharray": "5 4" }) + cFoot("Rows change the arm's precision, columns change the evaluation precision.");
    },
    C3() {
      const S = SPEC.stageC, X = (v) => 52 + (Math.log(v) / Math.log(24)) * 392, Y = [38, 58, 86], lab = [["s", 10, -10], ["m", 0, -16], ["e", 22, 18]];
      let s = cTitle("C3: few-step speedup against quality") + txt(10, 62, "quality ↑", 9, C.muted) + line(52, 120, 446, 120, C.axis) +
        [1, 5, 10, 20].map((v) => line(X(v), 24, X(v), 120, C.grid, DASH) + txt(X(v), 131, `${v}×`, 9, C.muted, "m")).join("") +
        path(smooth(S.students.map((q, i) => [X(q[1]), Y[i]])), { stroke: C.blue, "stroke-width": 2, "stroke-dasharray": "6 4" });
      S.students.forEach(([n, x, t], i) => {
        const [a, dx, dy] = lab[i];
        s += circ(X(x), Y[i], 6, i ? C.teal : C.slate, { stroke: C.surface, "stroke-width": 1.5, ...tip(n, [["Planned speedup", t]]) }) + txt(X(x) + dx, Y[i] + dy, `${n} ${t}`, 10.5, C.text, a, 700);
      });
      return s + pill(66, 98, S.fps, { c: C.green, size: 10.5 }) + cFoot("Speedup is on a log scale. Vertical position is schematic, not a measured score.");
    },
    C4A() {
      const S = SPEC.stageC, X = lin(0, S.blocks, 38, 284), Y = lin(0, 1, 120, 28), hue = [C.rose, C.green, C.slate];
      const keep = (g, lag) => Math.pow(1 - 1 / (1 + Math.exp(-g)), lag), lags = Array.from({ length: S.blocks + 1 }, (_, i) => i);
      let s = cTitle("C4A: memory retention S_t = (1-γ)^lag") + rect(X(0), Y(1), X(S.window) - X(0), Y(0) - Y(1), C.blue, { "fill-opacity": 0.1 }) +
        [0, 0.5, 1].map((v) => line(X(0), Y(v), X(S.blocks), Y(v), C.grid, DASH) + txt(X(0) - 5, Y(v), `${v * 100}%`, 9, C.muted, "e")).join("") +
        [0, S.window, S.survive, S.blocks].map((v) => txt(X(v), 130, String(v), 9, C.muted, "m")).join("") +
        line(X(S.window), Y(1), X(S.window), Y(0), C.blue, REF) + txt(X(S.window / 2), Y(0) - 7, `${S.window}-block window`, 9, C.blue, "m", 600) + txt(300, 27, `Retention at lag ${S.survive}`, 9, C.muted, "s", 600);
      S.gammas.forEach(([g, tag], i) => {
        const v = keep(g, S.survive), y = 44 + i * 32;
        s += path(smooth(lags.map((l) => [X(l), Y(keep(g, l))])), { stroke: hue[i], "stroke-width": 2.2 }) +
          circ(X(S.survive), Y(v), 4.5, hue[i], { stroke: C.surface, "stroke-width": 1.2, ...tip(`γ=${f(g, 1)}`, [[`Retention at lag ${S.survive}`, `${f(v * 100, 1)}%`]], tag) }) +
          txt(300, y, `γ=${f(g, 1)}: ${f(v * 100, 0)}%`, 12, hue[i], "s", 700) + (tag ? txt(300, y + 13, tag, 9, C.muted) : "");
      });
      return s + cFoot("γ values are gate logits, so retention uses sigmoid(γ). Lag is counted in blocks.");
    },
    C4B() {
      const S = SPEC.stageC, wire = (a, b) => path(`M121 ${a}H190V${b}H202`, { stroke: C.muted, "stroke-width": 1.5 }) + tri(206, b, "r", C.muted);
      return cTitle("C4B: three-arm causal isolation") + cBox(10, 32, 110, 38, C.slate, ["Zero-shot v47", "no adaptation"]) + cBox(10, 88, 110, 38, C.blue, ["P4-control", "64s"]) +
        wire(51, 72) + wire(107, 86) + txt(155, 43, "paired sign-flip", 9, C.muted, "m") + txt(155, 116, "paired sign-flip", 9, C.muted, "m") +
        cBox(208, 58, 92, 42, C.teal, ["P10-adapt", "64s"]) + arrow(302, 79, 330, 79, C.muted) +
        cBox(332, 36, 120, 86, C.green, ["Holm gate, m=2", S.sfmGate, S.kpmGate], tip("Success gate", [["SfM validity", S.sfmGate], ["Temporal geometry", S.kpmGate], ["Correction", "Holm, m=2"]])) +
        cFoot("Both contrasts compare against P10-adapt 64s.");
    }
  };
  function buildStageC(w, o) {
    const k = String(o.track || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^TRACK/, "");
    if (!SCHEM[k]) throw new Error(`Unknown Stage C track: ${o.track}`);
    return { s: SCHEM[k](), h: 155, label: `Stage C ${k} schematic` };
  }

  /* ---------- public API ---------- */
  const API = {
    renderStageAP4Chart: (id, opts = {}) => mount("p4", id, opts, buildP4),
    renderStageAP10Chart: (id, opts = {}) => mount("p10", id, opts, buildP10),
    renderInferDistillChart: (id, opts = {}) => mount("infer", id, opts, buildInfer),
    renderRooflineChart: (id, opts = {}) => mount("roofline", id, opts, buildRoofline, { min: 700 }),
    renderArchStackSVG: (id, opts = {}) => mount("arch", id, opts, buildArch, { min: 860 }),
    render3AMapChart: (id, opts = {}) => mount("maps", id, opts, buildMaps),
    render3BGateForest: (id, opts = {}) => mount("forest", id, opts, buildForest, { min: 700 }),
    render3BCamQKChart: (id, opts = {}) => mount("camqk", id, opts, buildCam),
    render3BPartBChart: (id, opts = {}) => mount("partb", id, opts, buildPartB),
    render3CUE5DualFOVChart: (id, opts = {}) => mount("ue5", id, opts, buildUE5),
    render3CPod2LongHorizonChart: (id, opts = {}) => mount("pod2", id, opts, buildPod2),
    renderStageCSchematic: (id, trackId) => mount("stage-c", id, { track: trackId }, buildStageC, { w: 460, h: 155 }),
    refresh
  };
  window.MulticsCharts = API;
})();
