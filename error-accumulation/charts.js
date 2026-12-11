/* Zero-dependency SVG + table chart library for DriftBench-Unified-300s (site_v2_unified).
 * Supports:
 *   - Charts.line(container, spec)       : continuous/step lines (null-gap safe), exact step-post 95% CI ribbons,
 *                                          focus emphasis, anti-overlap end-label nudge, stationary 5-95% bands,
 *                                          clipPath, crosshair, keyboard/touch, data table.
 *   - Charts.groupedBar(container, spec) : grouped vertical bars with 95% CI whiskers, per-category color mode,
 *                                          collision-free direct-on-bar value labels + data table.
 *   - Charts.forestPlot(container, spec) : horizontal paired-difference forest plot with zero line,
 *                                          95% CI whiskers, tabular columns, honest adjusted significance + data table.
 *   - Charts.heatmap(container, spec)    : interactive keyboard-accessible Domain x Metric matrix with optional domain.
 */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  let clipCounter = 0;

  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs || {}) {
      if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, String(attrs[k]));
    }
    if (parent) parent.appendChild(n);
    return n;
  };
  const h = (tag, cls, parent, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    if (parent) parent.appendChild(n);
    return n;
  };
  const isNum = (v) => typeof v === "number" && Number.isFinite(v);
  const fmt = (v, d) => {
    if (!isNum(v)) return "–";
    const dec = d === undefined ? 2 : d;
    const s = v.toFixed(dec);
    return Number(s) === 0 ? (0).toFixed(dec) : s.replace("-", "\u2212");
  };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const trunc = (s, maxLen) => {
    const str = String(s || "");
    return str.length > maxLen ? str.slice(0, Math.max(1, maxLen - 1)) + "…" : str;
  };
  const estW = (s, px) => {
    let w = 0;
    for (const ch of String(s)) w += ch.codePointAt(0) > 0x2e7f ? px : px * 0.56;
    return w;
  };
  const truncW = (s, maxPx, px) => {
    const str = String(s || "");
    if (maxPx <= 0) return "";
    if (estW(str, px) <= maxPx) return str;
    let out = "";
    let w = estW("…", px);
    for (const ch of str) {
      const cw = estW(ch, px);
      if (w + cw > maxPx) break;
      out += ch;
      w += cw;
    }
    return out + "…";
  };
  const safeColor = (c) =>
    typeof c === "string" &&
    /^(#[0-9a-f]{3,8}|[a-z]+|var\(--[\w-]+(?:\s*,\s*(?:#[0-9a-f]{3,8}|[a-z]+|var\(--[\w-]+\)))?\)|(rgb|hsl)a?\([\d\s.,%/]+\))$/i.test(c.trim())
      ? c.trim()
      : "currentColor";
  const tickDecimals = (ticks) => {
    const nums = (ticks || []).filter(isNum);
    if (!nums.length) return 0;
    for (let d = 0; d <= 8; d++) {
      if (nums.every((t) => Math.abs(Number(t.toFixed(d)) - t) < 1e-9)) return d;
    }
    return 8;
  };
  const fmtTick = (v, d) => {
    if (!isNum(v)) return "–";
    const s = v.toFixed(d);
    return Number(s) === 0 ? (0).toFixed(d) : s.replace("-", "\u2212");
  };
  const snap = (v) => Math.round(v) + 0.5;

  let tip = null;
  function tooltip() {
    if (!tip) {
      // Do NOT set role="status" so pointermove never floods screen readers
      tip = h("div", "viz-tip", document.body);
      tip.setAttribute("aria-hidden", "true");
    }
    return tip;
  }
  function placeTip(clientX, clientY) {
    if (!tip) return;
    const w = tip.offsetWidth || 180;
    const hh = tip.offsetHeight || 60;
    const vw = window.innerWidth || 1024;
    const vh = window.innerHeight || 768;
    let x = clientX + 14;
    let y = clientY + 14;
    if (x + w > vw - 8) x = Math.max(8, clientX - w - 14);
    if (y + hh > vh - 8) y = Math.max(8, clientY - hh - 14);
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }
  function showTip(clientX, clientY, title, rows) {
    const t = tooltip();
    t.textContent = "";
    if (title) h("div", "viz-tip-title", t, title);
    for (const r of rows) {
      const row = h("div", "viz-tip-row", t);
      const key = h("span", "viz-tip-key", row);
      if (r.color) key.style.background = safeColor(r.color);
      if (r.dash) key.classList.add("dash");
      if (r.band) key.classList.add("band");
      h("span", "viz-tip-val", row, r.value);
      h("span", "viz-tip-name", row, r.name);
    }
    t.style.display = "block";
    placeTip(clientX, clientY);
  }
  function hideTip() {
    if (tip) tip.style.display = "none";
  }
  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("scroll", hideTip, { passive: true, capture: true });
  }

  function disconnectObserver(container) {
    if (container && container._ro) {
      try { container._ro.disconnect(); } catch (_) {}
      container._ro = null;
    }
    if (container) container._redraw = null;
  }

  function observeWidth(container, box, drawFn) {
    disconnectObserver(container);
    container._redraw = drawFn;
    if (typeof ResizeObserver !== "undefined") {
      let lastW = Math.round(box.clientWidth || 0);
      let raf = 0;
      const ro = new ResizeObserver(() => {
        const curW = Math.round(box.clientWidth || 0);
        if (curW === 0 || curW === lastW) return;
        lastW = curW;
        if (typeof cancelAnimationFrame !== "undefined") cancelAnimationFrame(raf);
        if (typeof requestAnimationFrame !== "undefined") raf = requestAnimationFrame(drawFn);
        else drawFn();
      });
      ro.observe(box);
      container._ro = ro;
    }
  }

  function renderLegend(parent, items) {
    const lg = h("div", "viz-legend", parent);
    for (const s of items) {
      const it = h("span", "viz-legend-item", lg);
      const cls = "viz-legend-key" + (s.dash ? " dash" : "") + (s.kind === "band" ? " band" : "") + (s.kind === "sq" ? " sq" : "");
      const k = h("span", cls, it);
      if (s.color) k.style.setProperty("--k", safeColor(s.color));
      h("span", "", it, s.name);
    }
    return lg;
  }

  function niceTicks(lo, hi, count) {
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) return { min: 0, max: 1, ticks: [0, 0.5, 1] };
    if (lo === hi) {
      const pad = lo === 0 ? 1 : Math.abs(lo) * 0.2;
      lo -= pad;
      hi += pad;
    }
    const span = hi - lo;
    const raw = span / Math.max(2, count || 4);
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / pow;
    const step = (norm <= 1.5 ? 1 : norm <= 3 ? 2 : norm <= 7 ? 5 : 10) * pow;
    const min = Math.floor(lo / step) * step;
    const max = Math.ceil(hi / step) * step;
    const ticks = [];
    for (let v = min; v <= max + step * 1e-6; v += step) {
      ticks.push(Math.abs(v) < step * 1e-9 ? 0 : Number(v.toPrecision(10)));
      if (ticks.length > 12) break;
    }
    return { min, max, ticks };
  }

  function splitSegments(points, pred) {
    const segs = [];
    let cur = [];
    for (const p of points || []) {
      if (p && pred(p)) {
        cur.push(p);
      } else if (cur.length) {
        segs.push(cur);
        cur = [];
      }
    }
    if (cur.length) segs.push(cur);
    return segs;
  }

  function lookupPoint(s, x) {
    const pts = s.points || [];
    if (s.step) {
      let lastX = isNum(s.xEnd) ? s.xEnd : -Infinity;
      if (!isNum(s.xEnd)) {
        for (const q of pts) {
          if (q && isNum(q[0]) && isNum(q[1]) && q[0] > lastX) lastX = q[0];
        }
      }
      if (x > lastX + 1e-9) return null;
      let best = null;
      for (const q of pts) {
        if (q && isNum(q[0]) && q[0] <= x) best = q;
      }
      return best;
    }
    return pts.find((q) => q && q[0] === x) || null;
  }

  function buildLineTable(parent, spec) {
    const det = h("details", "viz-table", parent);
    h("summary", "", det, spec.tableTitle || "查看原始数据表");
    const wrap = h("div", "viz-table-wrap", det);
    const tb = h("table", "", wrap);
    const thead = h("thead", "", tb);
    const tr = h("tr", "", thead);
    h("th", "", tr, (spec.x && (spec.x.tableLabel || spec.x.label)) || "x");
    for (const s of spec.series) h("th", "num", tr, s.name);
    if (spec.stationaryBand) h("th", "num", tr, (spec.stationaryBand.label || "真实视频") + " (p50 [p05–p95])");
    const xs = [...new Set(spec.series.flatMap((s) => (s.points || []).filter((p) => p && isNum(p[0])).map((p) => p[0])))].sort((a, b) => a - b);
    const body = h("tbody", "", tb);
    const step = spec.tableStep || 1;
    const fy = (v) => (spec.y && spec.y.format ? spec.y.format(v) : fmt(v, 2));
    xs.forEach((x, i) => {
      if (i % step !== 0 && i !== xs.length - 1) return;
      const r = h("tr", "", body);
      h("td", "", r, spec.x && spec.x.format ? spec.x.format(x) : String(x));
      for (const s of spec.series) {
        const p = lookupPoint(s, x);
        if (!p || !isNum(p[1])) {
          h("td", "num", r, "–");
          continue;
        }
        let txt = fy(p[1]);
        if (spec.showCI !== false && isNum(p[2]) && isNum(p[3])) txt += ` [${fy(p[2])}, ${fy(p[3])}]`;
        if (spec.showN && isNum(p[4])) txt += ` (n=${p[4]})`;
        h("td", "num", r, txt);
      }
      if (spec.stationaryBand) {
        const b = spec.stationaryBand;
        h("td", "num", r, `${fy(b.p50)} [${fy(b.p05)}, ${fy(b.p95)}]`);
      }
    });
    if (spec.tableNote) h("p", "viz-note", det, spec.tableNote);
  }

  /* ============================================================ 1. LINE CHART */
  function line(container, spec) {
    if (!container) return;
    hideTip();
    disconnectObserver(container);
    container.classList.add("viz");
    container.textContent = "";

    const validSeries = (spec.series || []).filter((s) => (s.points || []).some((p) => p && isNum(p[1])));
    if (!validSeries.length) {
      h("div", "viz-empty", container, spec.emptyText || "暂无曲线数据");
      return;
    }

    const focusSet = new Set([].concat(spec.focus || []));
    const isFocus = (s) => Boolean(s.focus) || focusSet.has(s.name) || (s.id !== undefined && focusSet.has(s.id));
    const hasFocus = validSeries.some(isFocus);
    const drawOrder = hasFocus ? validSeries.filter((s) => !isFocus(s)).concat(validSeries.filter(isFocus)) : validSeries;
    const lineStyle = (s) =>
      `stroke:${safeColor(s.color)}` +
      (!hasFocus ? "" : isFocus(s) ? ";stroke-width:2.25px" : ";stroke-width:1.25px;stroke-opacity:.6");

    const legendItems = spec.legendItems || validSeries.concat(
      spec.stationaryBand ? [{ name: spec.stationaryBand.label || "真实视频 5–95%", kind: "band" }] : []
    );
    const H = spec.height || 240;
    const END_GAP = 13;
    const endOn = Boolean(spec.endLabels) && validSeries.length <= Math.floor((Math.max(60, H - 48) - 8) / END_GAP) + 1;
    if ((spec.legend !== false && (legendItems.length > 1 || spec.legend)) || (spec.endLabels && !endOn)) {
      renderLegend(container, legendItems);
    }

    const box = h("div", "viz-plot", container);
    const hasYLab = Boolean(spec.y && spec.y.label);
    const M = {
      t: hasYLab ? 22 : 12,
      r: endOn ? 86 : 16,
      b: spec.x && spec.x.label === "" ? 24 : 36,
      l: spec.marginLeft || 52,
    };

    // Auto x-domain fallback
    let xSpec = spec.x ? Object.assign({}, spec.x) : {};
    if (!isNum(xSpec.min) || !isNum(xSpec.max)) {
      const allX = validSeries.flatMap((s) => (s.points || []).filter((p) => p && isNum(p[0])).map((p) => p[0]));
      const autoX = niceTicks(Math.min(...allX), Math.max(...allX), 5);
      xSpec = Object.assign({}, autoX, xSpec);
    }
    if (!Array.isArray(xSpec.ticks) || !xSpec.ticks.length) {
      const ntx = niceTicks(xSpec.min, xSpec.max, 5);
      xSpec.ticks = ntx.ticks.filter((t) => t >= xSpec.min - 1e-9 && t <= xSpec.max + 1e-9);
    }

    // Auto y-range (include CI bounds, stationary band, AND reference lines!)
    let ySpec = spec.y ? Object.assign({}, spec.y) : {};
    if (!isNum(ySpec.min) || !isNum(ySpec.max)) {
      const vals = [];
      for (const s of validSeries) {
        for (const p of s.points || []) {
          if (!p) continue;
          if (isNum(p[1])) vals.push(p[1]);
          if (spec.showCI !== false && isNum(p[2]) && isNum(p[3])) {
            vals.push(p[2], p[3]);
          }
        }
      }
      if (spec.stationaryBand && isNum(spec.stationaryBand.p05) && isNum(spec.stationaryBand.p95)) {
        vals.push(spec.stationaryBand.p05, spec.stationaryBand.p95);
      }
      for (const r of spec.ref || []) {
        if (r && isNum(r.y)) vals.push(r.y);
      }
      const auto = niceTicks(Math.min(...vals), Math.max(...vals), 4);
      ySpec = Object.assign({}, ySpec, auto);
    }
    if (!Array.isArray(ySpec.ticks) || !ySpec.ticks.length) {
      const nt = niceTicks(ySpec.min, ySpec.max, 4);
      ySpec.ticks = nt.ticks.filter((t) => t >= ySpec.min - 1e-9 && t <= ySpec.max + 1e-9);
    }
    const yDec = tickDecimals(ySpec.ticks);
    const yTick = ySpec.tickFormat || ySpec.format || ((t) => fmtTick(t, yDec));
    const xDec = tickDecimals(xSpec.ticks);
    const xTick = xSpec.tickFormat || xSpec.format || ((t) => fmtTick(t, xDec));

    const xSpan = Math.max(1e-9, xSpec.max - xSpec.min);
    const ySpan = Math.max(1e-9, ySpec.max - ySpec.min);

    function draw() {
      hideTip();
      box.textContent = "";
      const W = Math.max(260, box.clientWidth || 540);
      const pw = Math.max(80, W - M.l - M.r);
      const ph = Math.max(60, H - M.t - M.b);
      const svg = el("svg", {
        width: W,
        height: H,
        viewBox: `0 0 ${W} ${H}`,
        role: "group",
        "aria-label": spec.aria || "时间演化曲线图",
      }, box);
      const X = (v) => Number((M.l + ((v - xSpec.min) / xSpan) * pw).toFixed(2));
      const Y = (v) => Number((M.t + (1 - (v - ySpec.min) / ySpan) * ph).toFixed(2));

      const clipId = "viz-clip-" + (++clipCounter);
      const defs = el("defs", {}, svg);
      const cp = el("clipPath", { id: clipId }, defs);
      el("rect", { x: M.l, y: M.t, width: pw, height: ph }, cp);

      const gAxis = el("g", {}, svg);
      const gPlot = el("g", { "clip-path": `url(#${clipId})` }, svg);
      const gLabels = el("g", { "pointer-events": "none" }, svg);

      // Horizontal-only soft dashed grid + Y ticks
      for (const t of ySpec.ticks || []) {
        const yt = snap(Y(t));
        el("line", { x1: M.l, x2: M.l + pw, y1: yt, y2: yt, class: "viz-grid" }, gAxis);
        const tx = el("text", { x: M.l - 8, y: yt + 3.5, class: "viz-tick", "text-anchor": "end" }, gAxis);
        tx.textContent = yTick(t);
      }
      if (hasYLab) {
        const yl = el("text", { x: M.l, y: 12, class: "viz-axis-label", "text-anchor": "start" }, gAxis);
        yl.textContent = ySpec.label;
      }
      // X ticks
      for (const t of xSpec.ticks || []) {
        const tx = el("text", { x: X(t), y: M.t + ph + 16, class: "viz-tick", "text-anchor": "middle" }, gAxis);
        tx.textContent = xTick(t);
      }
      const axisY = snap(M.t + ph);
      el("line", { x1: M.l, x2: M.l + pw, y1: axisY, y2: axisY, class: "viz-axis" }, gAxis);
      if (xSpec.label) {
        const xl = el("text", { x: M.l + pw, y: H - 3, class: "viz-axis-label", "text-anchor": "end" }, gAxis);
        xl.textContent = xSpec.label;
      }

      // Stationary real-video 5-95% control band
      if (spec.stationaryBand && isNum(spec.stationaryBand.p05) && isNum(spec.stationaryBand.p95)) {
        const b = spec.stationaryBand;
        const yTop = Y(b.p95);
        const yBot = Y(b.p05);
        const rh = Math.max(1, Math.abs(yBot - yTop));
        const ry = Math.min(yTop, yBot);
        const bandXMax = isNum(b.xMax) ? b.xMax : 60;
        if (b.shortHorizon && xSpec.max > bandXMax && xSpec.min < bandXMax) {
          const xCut = clamp(X(bandXMax), M.l, M.l + pw);
          el("rect", { x: M.l, width: Math.max(1, xCut - M.l), y: ry, height: rh, class: "viz-range" }, gPlot);
          el("rect", { x: xCut, width: Math.max(0, M.l + pw - xCut), y: ry, height: rh, class: "viz-range", opacity: "0.45" }, gPlot);
        } else {
          el("rect", { x: M.l, width: pw, y: ry, height: rh, class: "viz-range" }, gPlot);
        }
        if (isNum(b.p50)) {
          const ym = snap(Y(b.p50));
          el("line", { x1: M.l, x2: M.l + pw, y1: ym, y2: ym, class: "viz-range-mid" }, gPlot);
        }
      }

      // Reference lines (labels in unclipped gLabels; flip below if near top!)
      for (const r of spec.ref || []) {
        if (!r || !isNum(r.y)) continue;
        const yr = snap(Y(r.y));
        el("line", { x1: M.l, x2: M.l + pw, y1: yr, y2: yr, class: "viz-ref" }, gPlot);
        if (r.label) {
          const end = r.align === "end";
          const ly = yr < M.t + 14 ? yr + 12 : yr - 5;
          const tx = el("text", {
            x: end ? M.l + pw - 6 : M.l + 6,
            y: ly,
            class: "viz-ref-label",
            "text-anchor": end ? "end" : "start",
          }, gLabels);
          tx.textContent = r.label;
        }
      }

      // Shaded 95% CI ribbons (split on null gaps; exact step-post lower pass; focus-only CI unless ciMode==="all")
      if (spec.showCI !== false) {
        for (const s of drawOrder) {
          if (hasFocus && !isFocus(s) && spec.ciMode !== "all") continue;
          const segs = splitSegments(s.points, (p) => isNum(p[0]) && isNum(p[1]) && isNum(p[2]) && isNum(p[3]));
          const sc = safeColor(s.color);
          for (const seg of segs) {
            if (seg.length < 2) continue;
            let d = "";
            if (s.step) {
              seg.forEach((p, i) => {
                const x = X(p[0]);
                const yHi = Y(p[3]);
                d += i === 0 ? `M${x},${yHi}` : `H${x}V${yHi}`;
              });
              d += `V${Y(seg[seg.length - 1][2])}`;
              for (let i = seg.length - 2; i >= 0; i--) {
                d += `V${Y(seg[i][2])}H${X(seg[i][0])}`;
              }
              d += "Z";
            } else {
              d = seg.map((p, i) => `${i ? "L" : "M"}${X(p[0])},${Y(p[3])}`).join("");
              d += seg.slice().reverse().map((p) => `L${X(p[0])},${Y(p[2])}`).join("") + "Z";
            }
            el("path", { d, class: "viz-ci", style: `fill:${sc}` }, gPlot);
          }
        }
      }

      // Series lines + markers (focus drawn last at 2.25px; muted others at 1.25px / 0.6 opacity)
      for (const s of drawOrder) {
        const segs = splitSegments(s.points, (p) => isNum(p[0]) && isNum(p[1]));
        const sc = safeColor(s.color);
        for (const seg of segs) {
          if (!seg.length) continue;
          let d = "";
          seg.forEach((p, i) => {
            const x = X(p[0]);
            const y = Y(p[1]);
            if (i === 0) d += `M${x},${y}`;
            else if (s.step) d += `H${x}V${y}`;
            else d += `L${x},${y}`;
          });
          if (s.area && seg.length >= 2) {
            el("path", { d: d + `V${Y(ySpec.min)}H${X(seg[0][0])}Z`, class: "viz-area", style: `fill:${sc}` }, gPlot);
          }
          if (seg.length >= 2) {
            el("path", { d, class: "viz-line" + (s.dash ? " dash" : ""), style: lineStyle(s) }, gPlot);
          }
          if (s.markers || seg.length === 1) {
            for (const p of seg) el("circle", { cx: X(p[0]), cy: Y(p[1]), r: 3.5, class: "viz-dot", style: `fill:${sc}` }, gPlot);
          }
        }
      }

      // End labels: 2-pass push-down / pull-up vertical anti-overlap nudge (>= 13px, NEVER dropped!)
      if (endOn) {
        const lo = M.t + 6;
        const hi = M.t + ph - 2;
        const ends = validSeries.map((s) => {
          const pts = (s.points || []).filter((p) => p && isNum(p[0]) && isNum(p[1]));
          const p = pts[pts.length - 1];
          return p ? { s, x: clamp(X(p[0]), M.l, M.l + pw), y: clamp(Y(p[1]), lo, hi) } : null;
        }).filter(Boolean).sort((a, b) => a.y - b.y);
        ends.forEach((e, i) => {
          e.ly = i ? Math.max(e.y, ends[i - 1].ly + END_GAP) : e.y;
        });
        for (let i = ends.length - 1; i >= 0; i--) {
          const cap = i === ends.length - 1 ? hi : ends[i + 1].ly - END_GAP;
          if (ends[i].ly > cap) ends[i].ly = cap;
        }
        for (const e of ends) {
          const tx = el("text", {
            x: e.x + 7,
            y: e.ly + 4,
            class: "viz-end-label" + (isFocus(e.s) ? " focus" : ""),
            style: `fill:${safeColor(e.s.color)}`,
          }, gLabels);
          tx.textContent = truncW(e.s.short || e.s.name, M.r - 10, 11);
        }
      }

      // Interactive crosshair (mouse, touch click, and keyboard arrows)
      const xs = [...new Set(validSeries.flatMap((s) => (s.points || []).filter((p) => p && isNum(p[0]) && isNum(p[1])).map((p) => p[0])))].sort((a, b) => a - b);
      if (!xs.length) return;
      const cross = el("line", { y1: M.t, y2: M.t + ph, class: "viz-cross", visibility: "hidden" }, svg);
      const dots = validSeries.map((s) => el("circle", { r: 4, class: "viz-dot", style: `fill:${safeColor(s.color)}`, visibility: "hidden" }, svg));
      const hit = el("rect", {
        x: M.l, y: M.t, width: pw, height: ph, fill: "transparent",
        tabindex: 0, role: "slider", "aria-label": (spec.aria || "曲线") + "（左右方向键查看时间点）",
        "aria-valuemin": xs[0], "aria-valuemax": xs[xs.length - 1],
      }, svg);
      let focusIdx = -1;
      let pointerActive = false;
      const fy = (v) => (ySpec.format ? ySpec.format(v) : fmt(v, Math.max(2, yDec)));

      function at(xv, cx, cy) {
        let bestIdx = 0;
        for (let i = 1; i < xs.length; i++) {
          if (Math.abs(xs[i] - xv) < Math.abs(xs[bestIdx] - xv)) bestIdx = i;
        }
        if (cx !== undefined && bestIdx === focusIdx && cross.getAttribute("visibility") === "visible" && tip && tip.style.display === "block") {
          placeTip(cx, cy);
          return;
        }
        focusIdx = bestIdx;
        const best = xs[bestIdx];
        hit.setAttribute("aria-valuenow", String(best));
        cross.setAttribute("x1", String(X(best)));
        cross.setAttribute("x2", String(X(best)));
        cross.setAttribute("visibility", "visible");
        const rows = [];
        validSeries.forEach((s, i) => {
          const p = lookupPoint(s, best);
          if (p && isNum(p[1])) {
            dots[i].setAttribute("cx", String(X(best)));
            dots[i].setAttribute("cy", String(clamp(Y(p[1]), M.t, M.t + ph)));
            dots[i].setAttribute("visibility", "visible");
            let valTxt = fy(p[1]);
            if (spec.showCI !== false && isNum(p[2]) && isNum(p[3])) valTxt += ` [${fy(p[2])}, ${fy(p[3])}]`;
            const nSuffix = spec.tipN && isNum(p[4]) ? spec.tipN(p[4]) : "";
            rows.push({ color: s.color, dash: s.dash, name: s.name + nSuffix, value: valTxt, v: p[1] });
          } else {
            dots[i].setAttribute("visibility", "hidden");
          }
        });
        rows.sort((a, b) => b.v - a.v);
        const srVal = rows.map((r) => `${r.name} ${r.value}`).join("，");
        hit.setAttribute("aria-valuetext", (spec.tipX ? spec.tipX(best) : String(best)) + (srVal ? "：" + srVal : ""));
        if (spec.stationaryBand && isNum(spec.stationaryBand.p50)) {
          const b = spec.stationaryBand;
          rows.push({
            color: "var(--band-ink)",
            band: true,
            name: (b.label || "真实视频") + ` (5–95%: ${fy(b.p05)}–${fy(b.p95)})`,
            value: fy(b.p50),
            v: -Infinity,
          });
        }
        const rect = svg.getBoundingClientRect ? svg.getBoundingClientRect() : { left: 0, top: 0 };
        showTip(
          cx !== undefined ? cx : rect.left + X(best),
          cy !== undefined ? cy : rect.top + M.t,
          spec.tipX ? spec.tipX(best) : String(best),
          rows
        );
      }
      function clear() {
        pointerActive = false;
        cross.setAttribute("visibility", "hidden");
        dots.forEach((d) => d.setAttribute("visibility", "hidden"));
        hideTip();
      }
      const onPointer = (e) => {
        pointerActive = true;
        const r = svg.getBoundingClientRect();
        const xv = xSpec.min + ((e.clientX - r.left - M.l) / pw) * xSpan;
        at(xv, e.clientX, e.clientY);
      };
      hit.addEventListener("pointermove", onPointer);
      hit.addEventListener("pointerdown", onPointer);
      hit.addEventListener("pointerleave", clear);
      hit.addEventListener("blur", clear);
      hit.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        pointerActive = false;
        const cur = focusIdx < 0 ? 0 : focusIdx;
        focusIdx = clamp(cur + (e.key === "ArrowRight" ? 1 : -1), 0, xs.length - 1);
        at(xs[focusIdx]);
        e.preventDefault();
      });
      hit.addEventListener("focus", () => {
        if (pointerActive) return;
        if (focusIdx < 0) focusIdx = xs.length - 1;
        at(xs[focusIdx]);
      });
    }

    draw();
    observeWidth(container, box, draw);
    if (spec.table !== false) buildLineTable(container, Object.assign({}, spec, { series: validSeries, x: xSpec, y: ySpec }));
  }

  /* ============================================================ 2. GROUPED BAR CHART */
  function groupedBar(container, spec) {
    if (!container) return;
    hideTip();
    disconnectObserver(container);
    container.classList.add("viz");
    container.textContent = "";

    const cats = spec.categories || [];
    const series = spec.series || [];
    const hasVal = series.some((s) => (s.values || []).some((v) => isNum(Array.isArray(v) ? v[0] : v)));
    if (!cats.length || !hasVal) {
      h("div", "viz-empty", container, spec.emptyText || "暂无柱状图数据");
      return;
    }

    const byCat = spec.colorBy === "category" && series.length === 1;
    const fillOf = (s, cat) => safeColor((byCat && cat && cat.color) || s.color);
    if (spec.legend === true || (spec.legend !== false && series.length > 1)) {
      renderLegend(container, series.map((s) => ({ name: s.name, color: s.color, kind: "sq" })));
    }

    const box = h("div", "viz-plot", container);
    const H = spec.height || 260;
    const hasSub = cats.some((c) => c && c.sub);
    const hasYLab = Boolean(spec.y && spec.y.label);
    const M = { t: hasYLab ? 30 : 24, r: 16, b: hasSub ? 48 : 34, l: spec.marginLeft || 54 };

    let ySpec = spec.y ? Object.assign({}, spec.y) : {};
    if (!isNum(ySpec.min) || !isNum(ySpec.max)) {
      const vals = isNum(spec.refLine) ? [spec.refLine] : (spec.dotPlot ? [] : [0]);
      for (const s of series) {
        for (const v of s.values || []) {
          if (Array.isArray(v)) {
            if (isNum(v[0])) vals.push(v[0]);
            if (spec.showCI !== false && isNum(v[1])) vals.push(v[1]);
            if (spec.showCI !== false && isNum(v[2])) vals.push(v[2]);
          } else if (isNum(v)) vals.push(v);
        }
      }
      if (!vals.length) vals.push(0, 1);
      const auto = niceTicks(Math.min(...vals), Math.max(...vals), 4);
      ySpec = Object.assign({}, ySpec, auto);
    }
    if (!Array.isArray(ySpec.ticks) || !ySpec.ticks.length) {
      const nt = niceTicks(ySpec.min, ySpec.max, 4);
      ySpec.ticks = nt.ticks.filter((t) => t >= ySpec.min - 1e-9 && t <= ySpec.max + 1e-9);
    }
    const ySpan = Math.max(1e-9, ySpec.max - ySpec.min);
    const yDec = tickDecimals(ySpec.ticks);
    const yTick = ySpec.tickFormat || ySpec.format || ((t) => fmtTick(t, yDec));
    const fy = (v) => (ySpec.format ? ySpec.format(v) : fmt(v, yDec + 1));

    function draw() {
      hideTip();
      box.textContent = "";
      const W = Math.max(280, box.clientWidth || 640);
      const pw = Math.max(100, W - M.l - M.r);
      const ph = Math.max(80, H - M.t - M.b);
      const svg = el("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": spec.aria || "分组柱状图" }, box);
      const Y = (v) => M.t + (1 - (clamp(v, ySpec.min, ySpec.max) - ySpec.min) / ySpan) * ph;
      const g = el("g", {}, svg);

      for (const t of ySpec.ticks || []) {
        const yt = snap(Y(t));
        el("line", { x1: M.l, x2: M.l + pw, y1: yt, y2: yt, class: "viz-grid" }, g);
        const tx = el("text", { x: M.l - 8, y: yt + 3.5, class: "viz-tick", "text-anchor": "end" }, g);
        tx.textContent = yTick(t);
      }
      if (hasYLab) {
        const yl = el("text", { x: M.l, y: 12, class: "viz-axis-label", "text-anchor": "start" }, g);
        yl.textContent = ySpec.label;
      }
      const baselineY = snap(spec.dotPlot ? Y(ySpec.min) : Y(clamp(0, ySpec.min, ySpec.max)));
      el("line", { x1: M.l, x2: M.l + pw, y1: baselineY, y2: baselineY, class: "viz-axis" }, g);
      if (isNum(spec.refLine) && spec.refLine >= ySpec.min && spec.refLine <= ySpec.max) {
        const yRef = snap(Y(spec.refLine));
        el("line", { x1: M.l, x2: M.l + pw, y1: yRef, y2: yRef, class: "viz-zero" }, g);
        if (spec.refLabel) {
          const rl = el("text", { x: M.l + pw - 2, y: Math.max(M.t + 10, yRef - 4), class: "viz-forest-sub", "text-anchor": "end" }, g);
          rl.textContent = spec.refLabel;
        }
      }

      const groupW = pw / cats.length;
      const padG = Math.min(26, groupW * 0.22);
      const innerW = Math.max(10, groupW - padG);
      const nSer = Math.max(1, series.length);
      let gap = nSer > 1 ? 4 : 0;
      if (nSer > 1 && (innerW - gap * (nSer - 1)) / nSer < 6) gap = 2;
      if (nSer > 1 && (innerW - gap * (nSer - 1)) / nSer < 4) gap = 1;
      const barW = Math.max(2, Math.min(byCat ? 64 : 56, (innerW - gap * (nSer - 1)) / nSer));
      const totalBarsW = nSer * barW + (nSer - 1) * gap;

      const vfmt = spec.valueFormat || fy;
      const slot = Math.max(barW + gap - 2, byCat ? groupW - 6 : barW + gap - 2);
      let labelsOn = spec.valueLabels !== false && barW >= 22;
      if (labelsOn) {
        outer: for (const s of series) {
          for (const raw of s.values || []) {
            const v = Array.isArray(raw) ? raw[0] : raw;
            if (isNum(v) && estW(vfmt(v), 10.5) > slot) {
              labelsOn = false;
              break outer;
            }
          }
        }
      }
      const gLab = el("g", { "pointer-events": "none" }, svg);

      cats.forEach((cat, ci) => {
        const lbl = el("text", { x: M.l + (ci + 0.5) * groupW, y: M.t + ph + 18, class: "viz-tick", "text-anchor": "middle" }, g);
        lbl.textContent = truncW(cat.label || String(cat), Math.max(36, groupW - 6), 11.5);
        if (cat.sub) {
          const sl = el("text", { x: M.l + (ci + 0.5) * groupW, y: M.t + ph + 33, class: "viz-forest-sub", "text-anchor": "middle" }, g);
          sl.textContent = truncW(cat.sub, Math.max(36, groupW - 6), 10.5);
        }
        const activeEntries = [];
        series.forEach((s, si) => {
          const raw = (s.values || [])[ci];
          const val = Array.isArray(raw) ? raw[0] : raw;
          if (isNum(val)) activeEntries.push({ s, si, raw, val });
        });
        const useCompact = Boolean(spec.compactNulls) && activeEntries.length > 0 && activeEntries.length < nSer;
        const kAct = activeEntries.length;
        const cBarW = useCompact
          ? Math.max(barW, Math.min(Math.max(barW, 24), (innerW - gap * Math.max(0, kAct - 1)) / Math.max(1, kAct)))
          : barW;
        const cTotalW = useCompact ? (kAct * cBarW + Math.max(0, kAct - 1) * gap) : totalBarsW;
        const gx = M.l + ci * groupW + (groupW - cTotalW) / 2;

        activeEntries.forEach(({ s, si, raw, val }, ai) => {
          const lo = Array.isArray(raw) ? raw[1] : null;
          const hi = Array.isArray(raw) ? raw[2] : null;
          const nInfo = s.counts ? s.counts[ci] : null;
          const bx = gx + (useCompact ? ai : si) * (cBarW + gap);
          const cx = bx + cBarW / 2;
          const y0 = baselineY;
          const yv = Y(val);
          const fillC = fillOf(s, cat);
          const ciOn = spec.showCI !== false && isNum(lo) && isNum(hi) && hi >= lo;
          let hitTarget;
          if (spec.dotPlot) {
            if (ciOn) {
              const yHi = clamp(Y(hi), M.t, M.t + ph);
              const yLo = clamp(Y(lo), M.t, M.t + ph);
              el("line", { x1: cx, x2: cx, y1: yHi, y2: yLo, class: "viz-whisker", style: `stroke:${fillC};stroke-width:2` }, g);
              if (hi <= ySpec.max) {
                el("line", { x1: cx - 4, x2: cx + 4, y1: yHi, y2: yHi, class: "viz-whisker", style: `stroke:${fillC};stroke-width:1.8` }, g);
              }
              if (lo >= ySpec.min) {
                el("line", { x1: cx - 4, x2: cx + 4, y1: yLo, y2: yLo, class: "viz-whisker", style: `stroke:${fillC};stroke-width:1.8` }, g);
              }
            }
            el("circle", {
              cx,
              cy: yv,
              r: 5.5,
              class: "viz-dot",
              style: `fill:${fillC};stroke:var(--surface);stroke-width:1.5`,
            }, g);
            const hw = Math.max(24, cBarW);
            hitTarget = el("rect", {
              x: cx - hw / 2,
              y: M.t,
              width: hw,
              height: ph,
              style: "fill:transparent;cursor:pointer",
            }, g);
          } else {
            const barH = Math.abs(y0 - yv);
            hitTarget = el("rect", {
              x: bx,
              y: Math.min(y0, yv),
              width: cBarW,
              height: barH,
              rx: 2,
              class: "viz-bar",
              style: `fill:${fillC};opacity:0.86`,
            }, g);
            if (ciOn) {
              const yHi = clamp(Y(hi), M.t, M.t + ph);
              const yLo = clamp(Y(lo), M.t, M.t + ph);
              el("line", { x1: cx, x2: cx, y1: yHi, y2: yLo, class: "viz-whisker", style: "stroke:var(--ink)" }, g);
              if (hi <= ySpec.max) {
                el("line", { x1: cx - 3.5, x2: cx + 3.5, y1: yHi, y2: yHi, class: "viz-whisker", style: "stroke:var(--ink)" }, g);
              }
              if (lo >= ySpec.min) {
                el("line", { x1: cx - 3.5, x2: cx + 3.5, y1: yLo, y2: yLo, class: "viz-whisker", style: "stroke:var(--ink)" }, g);
              }
            }
          }
          if (labelsOn) {
            const up = spec.dotPlot ? true : val >= 0;
            const edge = spec.dotPlot
              ? Math.min(yv - 3, ciOn ? Y(hi) : yv - 3)
              : (up ? Math.min(yv, ciOn ? Y(hi) : yv) : Math.max(yv, ciOn ? Y(lo) : yv));
            const vt = el("text", {
              x: cx,
              y: up ? Math.max(M.t + 10, edge - 5) : edge + 12,
              class: "viz-bar-val",
              "text-anchor": "middle",
            }, gLab);
            vt.textContent = vfmt(val);
          }
          const onBarPointer = (e) => {
            let vTxt = isNum(lo) && isNum(hi) ? `${fy(val)} [${fy(lo)}, ${fy(hi)}]` : fy(val);
            if (isNum(nInfo)) vTxt += ` · n=${nInfo}`;
            showTip(e.clientX, e.clientY, (cat.label || String(cat)) + (cat.sub ? " · " + cat.sub : ""), [
              { color: fillC, name: byCat ? (cat.label || s.name) : s.name, value: vTxt },
            ]);
          };
          hitTarget.addEventListener("pointermove", onBarPointer);
          hitTarget.addEventListener("pointerdown", onBarPointer);
          hitTarget.addEventListener("pointerleave", hideTip);
        });
      });
    }

    draw();
    observeWidth(container, box, draw);

    if (spec.table !== false) {
      const det = h("details", "viz-table", container);
      h("summary", "", det, spec.tableTitle || "查看分组数值表");
      const wrap = h("div", "viz-table-wrap", det);
      const tb = h("table", "", wrap);
      const tr = h("tr", "", h("thead", "", tb));
      h("th", "", tr, spec.catLabel || "组别");
      for (const s of series) h("th", "num", tr, s.name);
      const body = h("tbody", "", tb);
      cats.forEach((cat, ci) => {
        const r = h("tr", "", body);
        h("td", "", r, (cat.label || String(cat)) + (cat.sub ? ` (${cat.sub})` : ""));
        for (const s of series) {
          const raw = (s.values || [])[ci];
          const val = Array.isArray(raw) ? raw[0] : raw;
          const lo = Array.isArray(raw) ? raw[1] : null;
          const hi = Array.isArray(raw) ? raw[2] : null;
          const nInfo = s.counts ? s.counts[ci] : null;
          let txt = "–";
          if (isNum(val)) {
            txt = isNum(lo) && isNum(hi) ? `${fy(val)} [${fy(lo)}, ${fy(hi)}]` : fy(val);
            if (isNum(nInfo)) txt += ` (n=${nInfo})`;
          }
          h("td", "num", r, txt);
        }
      });
    }
  }

  /* ============================================================ 3. FOREST PLOT */
  function forestPlot(container, spec) {
    if (!container) return;
    hideTip();
    disconnectObserver(container);
    container.classList.add("viz");
    container.textContent = "";

    const rows = (spec.rows || []).filter((r) => r && isNum(r.diff));
    if (!rows.length) {
      h("div", "viz-empty", container, spec.emptyText || "暂无配对效应量数据");
      return;
    }

    const box = h("div", "viz-plot", container);
    const rowH = spec.rowHeight || 36;
    const H = 18 + 38 + rows.length * rowH;

    const allX = [0];
    for (const r of rows) {
      allX.push(r.diff);
      if (isNum(r.lo)) allX.push(r.lo);
      if (isNum(r.hi)) allX.push(r.hi);
    }
    const auto = niceTicks(Math.min(...allX), Math.max(...allX), 4);
    const xSpec = Object.assign({}, auto, spec.x || {});
    if (spec.x && (!Array.isArray(spec.x.ticks) || !spec.x.ticks.length)) {
      const ntx = niceTicks(xSpec.min, xSpec.max, 4);
      xSpec.ticks = ntx.ticks.filter((t) => t >= xSpec.min - 1e-9 && t <= xSpec.max + 1e-9);
    } else if (Array.isArray(xSpec.ticks)) {
      xSpec.ticks = xSpec.ticks.filter((t) => t >= xSpec.min - 1e-9 && t <= xSpec.max + 1e-9);
    }
    const xSpan = Math.max(1e-9, xSpec.max - xSpec.min);
    const xDec = tickDecimals(xSpec.ticks);
    const maxAbsX = Math.max(1e-9, ...allX.map((v) => Math.abs(v)));
    const autoDec = maxAbsX < 1 ? 3 : maxAbsX < 20 ? 2 : 1;
    const fx = (v) => {
      if (spec.format) return spec.format(v);
      if (!isNum(v)) return "–";
      const s = fmt(v, autoDec);
      return Number(v.toFixed(autoDec)) > 0 ? "+" + s : s;
    };
    const fp = (p, floor) => {
      if (!isNum(p)) return "–";
      if (p <= 0) return floor ? `<${floor}` : "<1e-6";
      return p < 1e-4 ? p.toExponential(1) : p.toFixed(4);
    };

    function draw() {
      hideTip();
      box.textContent = "";
      const W = Math.max(700, box.clientWidth || 800);
      const ml = Math.min(spec.marginLeft || 225, Math.floor(W * 0.30));
      const mr = Math.max(255, Math.min(spec.marginRight || 285, Math.floor(W * 0.37)));
      const pw = Math.max(140, W - ml - mr);
      const ph = rows.length * rowH;
      const M = { t: 18, b: 38 };
      const svg = el("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": spec.aria || "配对效应森林图" }, box);
      const X = (v) => ml + ((clamp(v, xSpec.min, xSpec.max) - xSpec.min) / xSpan) * pw;
      const g = el("g", {}, svg);

      // Zero line stays full height; other vertical ticks are crisp 4px bottom axis ticks
      for (const t of xSpec.ticks || []) {
        const xt = snap(X(t));
        el("line", t === 0
          ? { x1: xt, x2: xt, y1: M.t, y2: M.t + ph, class: "viz-zero" }
          : { x1: xt, x2: xt, y1: M.t + ph, y2: M.t + ph + 4, class: "viz-axis" }, g);
        const tx = el("text", { x: xt, y: M.t + ph + 16, class: "viz-tick", "text-anchor": "middle" }, g);
        tx.textContent = spec.tickFormat ? spec.tickFormat(t) : fmtTick(t, xDec);
      }
      const axisY = snap(M.t + ph);
      el("line", { x1: ml, x2: ml + pw, y1: axisY, y2: axisY, class: "viz-axis" }, g);
      if (spec.xLabel) {
        const xl = el("text", { x: ml + pw / 2, y: H - 4, class: "viz-axis-label", "text-anchor": "middle" }, g);
        xl.textContent = spec.xLabel;
      }

      const cEst = ml + pw + 64;
      const cCI = cEst + 12;
      const cP = W - 10;

      rows.forEach((r, idx) => {
        const cy = M.t + (idx + 0.5) * rowH;
        if (idx % 2 === 1) {
          el("rect", { x: 0, y: M.t + idx * rowH, width: W, height: rowH, fill: "var(--wash)", opacity: "0.22" }, g);
        }
        const lab = el("text", { x: ml - 10, y: cy + (r.sublabel ? -2 : 4), class: "viz-forest-lab", "text-anchor": "end" }, g);
        lab.textContent = truncW(r.label, ml - 16, 12);
        if (r.sublabel) {
          const sl = el("text", { x: ml - 10, y: cy + 12, class: "viz-forest-sub", "text-anchor": "end" }, g);
          sl.textContent = truncW(r.sublabel, ml - 16, 10.5);
        }

        // Strict adjusted significance gate everywhere
        const sig = Boolean(r.sig && r.adjusted);
        const color = safeColor(sig ? (r.color || "var(--c-ok)") : "var(--ink-3)");
        if (isNum(r.lo) && isNum(r.hi)) {
          el("line", { x1: X(r.lo), x2: X(r.hi), y1: cy, y2: cy, class: "viz-whisker", style: `stroke:${color}` }, g);
          if (r.lo >= xSpec.min) {
            el("line", { x1: X(r.lo), x2: X(r.lo), y1: cy - 4, y2: cy + 4, class: "viz-whisker", style: `stroke:${color}` }, g);
          }
          if (r.hi <= xSpec.max) {
            el("line", { x1: X(r.hi), x2: X(r.hi), y1: cy - 4, y2: cy + 4, class: "viz-whisker", style: `stroke:${color}` }, g);
          }
        }
        el("circle", {
          cx: X(r.diff),
          cy: cy,
          r: sig ? 4.8 : 4.2,
          style: sig ? `fill:${color};stroke:var(--surface);stroke-width:1.5` : `fill:var(--surface);stroke:${color};stroke-width:2`,
        }, g);

        // Tabular-aligned Δ, [CI], and p columns
        const ps = fp(r.p, r.pFloor);
        const pTxt = (r.pShort || "p") + (ps[0] === "<" ? ps : ps === "–" ? " –" : "=" + ps) + (sig ? " ★" : "");
        const mk = (x, anchor, txt) => {
          const t = el("text", { x, y: cy + 4, class: "viz-forest-val", "text-anchor": anchor }, g);
          t.textContent = txt;
        };
        mk(cEst, "end", fx(r.diff));
        if (isNum(r.lo) && isNum(r.hi)) mk(cCI, "start", `[${fx(r.lo)}, ${fx(r.hi)}]`);
        mk(cP, "end", pTxt);

        const hit = el("rect", { x: 0, y: M.t + idx * rowH, width: W, height: rowH, fill: "transparent" }, g);
        const onRowPointer = (e) => {
          const valRow = isNum(r.lo) && isNum(r.hi) ? `${fx(r.diff)} [${fx(r.lo)}, ${fx(r.hi)}]` : fx(r.diff);
          const statusStr = r.adjusted
            ? (sig ? " (校正后显著)" : " (不显著)")
            : " (未校正，仅供描述)";
          showTip(e.clientX, e.clientY, r.label + (r.sublabel ? " · " + r.sublabel : ""), [
            { color, name: "差值 Δ (95% CI)", value: valRow },
            { color: "var(--ink-3)", name: r.pLabel || "p 值", value: ps + statusStr },
          ].concat(r.note ? [{ color: "var(--ink-3)", name: "备注", value: r.note }] : []));
        };
        hit.addEventListener("pointermove", onRowPointer);
        hit.addEventListener("pointerdown", onRowPointer);
        hit.addEventListener("pointerleave", hideTip);
      });
    }

    draw();
    observeWidth(container, box, draw);

    if (spec.table !== false) {
      const det = h("details", "viz-table", container);
      h("summary", "", det, spec.tableTitle || "查看配对效应表");
      const wrap = h("div", "viz-table-wrap", det);
      const tb = h("table", "", wrap);
      const tr = h("tr", "", h("thead", "", tb));
      const allSameP = rows.length > 0 && rows.every((r) => r.pLabel && r.pLabel === rows[0].pLabel);
      const pHeader = spec.pCol || (allSameP ? rows[0].pLabel : "p 值（见类型）");
      for (const c of ["检验项", "对比", "Δ (95% CI)", pHeader, "p 口径", "结论"]) h("th", "", tr, c);
      const body = h("tbody", "", tb);
      for (const r of rows) {
        const sig = Boolean(r.sig && r.adjusted);
        const rr = h("tr", "", body);
        h("td", "", rr, r.label);
        h("td", "", rr, r.sublabel || "–");
        h("td", "num", rr, isNum(r.lo) && isNum(r.hi) ? `${fx(r.diff)} [${fx(r.lo)}, ${fx(r.hi)}]` : fx(r.diff));
        h("td", "num", rr, fp(r.p, r.pFloor));
        h("td", "", rr, r.pLabel || "p");
        h("td", "", rr, r.adjusted ? (sig ? "显著 (校正)" : "不显著") : "描述性（未校正）");
      }
    }
  }

  /* ============================================================ 4. HEATMAP */
  function heatmap(container, spec) {
    if (!container) return;
    hideTip();
    disconnectObserver(container);
    container.classList.add("viz");
    container.textContent = "";
    const rows = spec.rows || [];
    const cols = spec.cols || [];
    if (!rows.length || !cols.length) {
      h("div", "viz-empty", container, spec.emptyText || "暂无热力矩阵数据");
      return;
    }

    const wrap = h("div", "matrix-wrap", container);
    wrap.style.margin = "8px 0 0";
    const tb = h("table", "heat-table", wrap);
    const hr = h("tr", "", h("thead", "", tb));
    h("th", "", hr, spec.rowHeader || "领域");
    for (const c of cols) h("th", "", hr, c.label);

    const colStats = cols.map((c, ci) => {
      const vs = rows.map((r) => (Array.isArray(r.cells) && r.cells[ci] ? r.cells[ci].v : null)).filter(isNum);
      if (!vs.length) return { lo: 0, hi: 1, maxAbs: 1 };
      return { lo: Math.min(...vs), hi: Math.max(...vs), maxAbs: Math.max(1e-9, ...vs.map(Math.abs)) };
    });

    const body = h("tbody", "", tb);
    rows.forEach((r) => {
      const cells = Array.isArray(r.cells) ? r.cells : [];
      const tr = h("tr", (spec.onRowClick ? "clickable" : "") + (r.active ? " active-dom" : ""), body);
      const dtd = h("td", "dom-cell", tr, r.label);
      if (r.sub) {
        const sp = h("div", "muted", dtd, r.sub);
        sp.style.fontSize = "11px";
        sp.style.fontWeight = "400";
      }
      if (spec.onRowClick) {
        tr.setAttribute("tabindex", "0");
        tr.setAttribute("aria-pressed", String(Boolean(r.active)));
        const activate = () => spec.onRowClick(r.id);
        tr.addEventListener("click", activate);
        tr.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            activate();
          }
        });
      }
      cols.forEach((c, ci) => {
        const cell = cells[ci];
        if (!cell || !isNum(cell.v)) {
          h("td", "heat-cell muted", tr, "–");
          return;
        }
        const td = h("td", "heat-cell" + (cell.best ? " best" : ""), tr);
        const st = colStats[ci];
        if (spec.diverging) {
          const good = c.higherBetter ? cell.v > 0 : cell.v < 0;
          const maxA = Array.isArray(c.domain) && isNum(c.domain[1]) ? Math.max(1e-9, Math.abs(c.domain[1])) : st.maxAbs;
          const intensity = clamp(Math.abs(cell.v) / maxA, 0, 1) * 0.34;
          td.style.setProperty("--heat-rgb", good ? "var(--heat-pos)" : "var(--heat-neg)");
          td.style.setProperty("--a", intensity.toFixed(3));
        } else {
          const lo = Array.isArray(c.domain) && isNum(c.domain[0]) ? c.domain[0] : st.lo;
          const hi = Array.isArray(c.domain) && isNum(c.domain[1]) ? c.domain[1] : st.hi;
          const span = Math.max(1e-9, hi - lo);
          let norm = clamp((cell.v - lo) / span, 0, 1);
          if (!c.higherBetter) norm = 1 - norm;
          td.style.setProperty("--heat-rgb", "var(--heat-pos)");
          td.style.setProperty("--a", (0.04 + norm * 0.28).toFixed(3));
        }
        const vStr = c.format ? c.format(cell.v) : fmt(cell.v, 2);
        td.textContent = vStr;
        if (cell.ci) {
          h("span", "sub-ci", td, cell.ci);
        }
        const onCellPointer = (e) => {
          showTip(e.clientX, e.clientY, `${r.label} · ${c.label}`, [
            { color: "var(--ink)", name: cell.ci ? "点估计 [95% CI]" : (spec.diverging ? "非配对组差值（描述）" : "数值"), value: vStr + (cell.ci ? " " + cell.ci : "") },
          ]);
        };
        td.addEventListener("pointermove", onCellPointer);
        td.addEventListener("pointerdown", onCellPointer);
        td.addEventListener("pointerleave", hideTip);
      });
    });
  }

  window.Charts = { line, groupedBar, forestPlot, heatmap, fmt, niceTicks, tickDecimals, fmtTick, truncW, safeColor };
})();
