/* Zero-dependency SVG + table chart library for DriftBench-Unified-300s (site_v2_unified).
 * Supports:
 *   - Charts.line(container, spec)       : continuous/step lines (null-gap safe), exact step-post 95% CI ribbons,
 *                                          stationary 5-95% real-video bands, clipPath, crosshair, keyboard/touch, data table.
 *   - Charts.groupedBar(container, spec) : grouped vertical bars with 95% CI whiskers + data table.
 *   - Charts.forestPlot(container, spec) : horizontal paired-difference forest plot with zero line,
 *                                          95% CI whiskers, honest p-label & significance markers + data table.
 *   - Charts.heatmap(container, spec)    : interactive keyboard-accessible Domain x Metric matrix.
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
  const fmt = (v, d) => (isNum(v) ? v.toFixed(d === undefined ? 2 : d) : "–");
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const trunc = (s, maxLen) => {
    const str = String(s || "");
    return str.length > maxLen ? str.slice(0, Math.max(1, maxLen - 1)) + "…" : str;
  };

  let tip = null;
  function tooltip() {
    if (!tip) {
      // Do NOT set role="status" so pointermove never floods screen readers
      tip = h("div", "viz-tip", document.body);
      tip.setAttribute("aria-hidden", "true");
    }
    return tip;
  }
  function showTip(clientX, clientY, title, rows) {
    const t = tooltip();
    t.textContent = "";
    if (title) h("div", "viz-tip-title", t, title);
    for (const r of rows) {
      const row = h("div", "viz-tip-row", t);
      const key = h("span", "viz-tip-key", row);
      if (r.color) key.style.background = r.color;
      if (r.dash) key.classList.add("dash");
      if (r.band) key.classList.add("band");
      h("span", "viz-tip-val", row, r.value);
      h("span", "viz-tip-name", row, r.name);
    }
    t.style.display = "block";
    const w = t.offsetWidth || 180;
    const hh = t.offsetHeight || 60;
    const vw = window.innerWidth || 1024;
    const vh = window.innerHeight || 768;
    let x = clientX + 14;
    let y = clientY + 14;
    if (x + w > vw - 8) x = Math.max(8, clientX - w - 14);
    if (y + hh > vh - 8) y = Math.max(8, clientY - hh - 14);
    t.style.left = x + "px";
    t.style.top = y + "px";
  }
  function hideTip() {
    if (tip) tip.style.display = "none";
  }
  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("scroll", hideTip, { passive: true });
  }

  function disconnectObserver(container) {
    if (container && container._ro) {
      try { container._ro.disconnect(); } catch (_) {}
      container._ro = null;
    }
  }

  function observeWidth(container, box, drawFn) {
    disconnectObserver(container);
    if (typeof ResizeObserver !== "undefined") {
      let lastW = Math.round(box.clientWidth || 0);
      let raf = 0;
      const ro = new ResizeObserver(() => {
        const curW = Math.round(box.clientWidth || 0);
        if (curW === lastW) return;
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
      if (s.color) k.style.setProperty("--k", s.color);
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
      // Preserve tiny steps < 1e-6 cleanly using precision rounding instead of toFixed(6)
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
    h("th", "", tr, spec.x.tableLabel || spec.x.label || "x");
    for (const s of spec.series) h("th", "num", tr, s.name);
    if (spec.stationaryBand) h("th", "num", tr, (spec.stationaryBand.label || "真实视频") + " (p50 [p05–p95])");
    const xs = [...new Set(spec.series.flatMap((s) => (s.points || []).filter((p) => p && isNum(p[0])).map((p) => p[0])))].sort((a, b) => a - b);
    const body = h("tbody", "", tb);
    const step = spec.tableStep || 1;
    const fy = (v) => (spec.y.format ? spec.y.format(v) : fmt(v, 2));
    xs.forEach((x, i) => {
      if (i % step !== 0 && i !== xs.length - 1) return;
      const r = h("tr", "", body);
      h("td", "", r, spec.x.format ? spec.x.format(x) : String(x));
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
      h("div", "viz-empty", container, spec.emptyText || "当前筛选条件下暂无曲线数据");
      return;
    }

    const legendItems = spec.legendItems || validSeries.concat(
      spec.stationaryBand ? [{ name: spec.stationaryBand.label || "真实视频 5–95%", kind: "band" }] : []
    );
    if (spec.legend !== false && (legendItems.length > 1 || spec.legend)) renderLegend(container, legendItems);

    const box = h("div", "viz-plot", container);
    const H = spec.height || 240;
    const M = { t: 12, r: spec.endLabels ? 86 : 16, b: 36, l: spec.marginLeft || 52 };

    // Auto y-range (include CI bounds, stationary band, AND reference lines!)
    let ySpec = spec.y;
    if (!ySpec || !isNum(ySpec.min) || !isNum(ySpec.max)) {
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
      ySpec = Object.assign({}, ySpec || {}, auto);
    }

    const xSpan = Math.max(1e-9, spec.x.max - spec.x.min);
    const ySpan = Math.max(1e-9, ySpec.max - ySpec.min);

    function draw() {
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
      const X = (v) => Number((M.l + ((v - spec.x.min) / xSpan) * pw).toFixed(2));
      const Y = (v) => Number((M.t + (1 - (v - ySpec.min) / ySpan) * ph).toFixed(2));

      const clipId = "viz-clip-" + (++clipCounter);
      const defs = el("defs", {}, svg);
      const cp = el("clipPath", { id: clipId }, defs);
      el("rect", { x: M.l, y: M.t, width: pw, height: ph }, cp);

      const gAxis = el("g", {}, svg);
      const gPlot = el("g", { "clip-path": `url(#${clipId})` }, svg);

      // Horizontal grid + Y ticks
      for (const t of ySpec.ticks || []) {
        const yt = Y(t);
        el("line", { x1: M.l, x2: M.l + pw, y1: yt, y2: yt, class: "viz-grid" }, gAxis);
        const tx = el("text", { x: M.l - 8, y: yt + 4, class: "viz-tick", "text-anchor": "end" }, gAxis);
        tx.textContent = ySpec.format ? ySpec.format(t) : String(t);
      }
      // X ticks
      for (const t of spec.x.ticks || []) {
        const tx = el("text", { x: X(t), y: M.t + ph + 17, class: "viz-tick", "text-anchor": "middle" }, gAxis);
        tx.textContent = spec.x.tickFormat ? spec.x.tickFormat(t) : (spec.x.format ? spec.x.format(t) : String(t));
      }
      el("line", { x1: M.l, x2: M.l + pw, y1: M.t + ph, y2: M.t + ph, class: "viz-axis" }, gAxis);
      if (spec.x.label) {
        const xl = el("text", { x: M.l + pw, y: H - 3, class: "viz-axis-label", "text-anchor": "end" }, gAxis);
        xl.textContent = spec.x.label;
      }

      // Stationary real-video 5-95% control band (if 60s short-horizon on >60s plot, draw solid [0,60] + faded extension)
      if (spec.stationaryBand && isNum(spec.stationaryBand.p05) && isNum(spec.stationaryBand.p95)) {
        const b = spec.stationaryBand;
        const yTop = Y(b.p95);
        const yBot = Y(b.p05);
        const rh = Math.max(1, Math.abs(yBot - yTop));
        const ry = Math.min(yTop, yBot);
        if (b.shortHorizon && spec.x.max > 60 && spec.x.min < 60) {
          const x60 = clamp(X(60), M.l, M.l + pw);
          el("rect", { x: M.l, width: Math.max(1, x60 - M.l), y: ry, height: rh, class: "viz-range" }, gPlot);
          el("rect", { x: x60, width: Math.max(0, M.l + pw - x60), y: ry, height: rh, class: "viz-range", opacity: "0.45" }, gPlot);
        } else {
          el("rect", { x: M.l, width: pw, y: ry, height: rh, class: "viz-range" }, gPlot);
        }
        if (isNum(b.p50)) {
          el("line", { x1: M.l, x2: M.l + pw, y1: Y(b.p50), y2: Y(b.p50), class: "viz-range-mid" }, gPlot);
        }
      }

      // Reference lines
      for (const r of spec.ref || []) {
        if (!r || !isNum(r.y)) continue;
        const yr = Y(r.y);
        el("line", { x1: M.l, x2: M.l + pw, y1: yr, y2: yr, class: "viz-ref" }, gPlot);
        if (r.label) {
          const end = r.align === "end";
          const tx = el("text", {
            x: end ? M.l + pw - 6 : M.l + 6,
            y: yr - 5,
            class: "viz-ref-label",
            "text-anchor": end ? "end" : "start",
          }, gPlot);
          tx.textContent = r.label;
        }
      }

      // Shaded 95% CI ribbons (split on null gaps; exact step-post lower pass for FABLE-A-P0-5!)
      if (spec.showCI !== false) {
        for (const s of validSeries) {
          const segs = splitSegments(s.points, (p) => isNum(p[0]) && isNum(p[1]) && isNum(p[2]) && isNum(p[3]));
          for (const seg of segs) {
            if (seg.length < 2) continue;
            let d = "";
            if (s.step) {
              seg.forEach((p, i) => {
                const x = X(p[0]);
                const yHi = Y(p[3]);
                d += i === 0 ? `M${x},${yHi}` : `H${x}V${yHi}`;
              });
              // Exact reverse of step-post: drop to last lo, then on each [x_i, x_{i+1}] sit at lo_i
              d += `V${Y(seg[seg.length - 1][2])}`;
              for (let i = seg.length - 2; i >= 0; i--) {
                d += `V${Y(seg[i][2])}H${X(seg[i][0])}`;
              }
              d += "Z";
            } else {
              d = seg.map((p, i) => `${i ? "L" : "M"}${X(p[0])},${Y(p[3])}`).join("");
              d += seg.slice().reverse().map((p) => `L${X(p[0])},${Y(p[2])}`).join("") + "Z";
            }
            el("path", { d, class: "viz-ci", style: `fill:${s.color}` }, gPlot);
          }
        }
      }

      // Series lines + markers (split cleanly on null gaps, never bridging gaps!)
      for (const s of validSeries) {
        const segs = splitSegments(s.points, (p) => isNum(p[0]) && isNum(p[1]));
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
            el("path", { d: d + `V${Y(ySpec.min)}H${X(seg[0][0])}Z`, class: "viz-area", style: `fill:${s.color}` }, gPlot);
          }
          if (seg.length >= 2) {
            el("path", { d, class: "viz-line" + (s.dash ? " dash" : ""), style: `stroke:${s.color}` }, gPlot);
          }
          if (s.markers || seg.length === 1) {
            for (const p of seg) el("circle", { cx: X(p[0]), cy: Y(p[1]), r: 3.5, class: "viz-dot", style: `fill:${s.color}` }, gPlot);
          }
        }
      }

      // End labels with greedy non-overlapping placement
      if (spec.endLabels) {
        const ends = validSeries.map((s) => {
          const pts = (s.points || []).filter((p) => p && isNum(p[0]) && isNum(p[1]));
          const p = pts[pts.length - 1];
          return p ? { s, x: clamp(X(p[0]), M.l, M.l + pw), y: clamp(Y(p[1]), M.t + 6, M.t + ph - 6) } : null;
        }).filter(Boolean).sort((a, b) => a.y - b.y);
        let lastY = -Infinity;
        for (const e of ends) {
          if (e.y - lastY < 13) continue;
          lastY = e.y;
          const tx = el("text", { x: e.x + 7, y: e.y + 4, class: "viz-end-label" }, gAxis);
          tx.textContent = trunc(e.s.short || e.s.name, 12);
        }
      }

      // Interactive crosshair (mouse, touch click, and keyboard arrows)
      const xs = [...new Set(validSeries.flatMap((s) => (s.points || []).filter((p) => p && isNum(p[0]) && isNum(p[1])).map((p) => p[0])))].sort((a, b) => a - b);
      if (!xs.length) return;
      const cross = el("line", { y1: M.t, y2: M.t + ph, class: "viz-cross", visibility: "hidden" }, svg);
      const dots = validSeries.map((s) => el("circle", { r: 4, class: "viz-dot", style: `fill:${s.color}`, visibility: "hidden" }, svg));
      const hit = el("rect", {
        x: M.l, y: M.t, width: pw, height: ph, fill: "transparent",
        tabindex: 0, role: "slider", "aria-label": (spec.aria || "曲线") + "（左右方向键查看时间点）",
        "aria-valuemin": xs[0], "aria-valuemax": xs[xs.length - 1],
      }, svg);
      let focusIdx = -1;
      const fy = (v) => (ySpec.format ? ySpec.format(v) : fmt(v, 2));

      function at(xv, cx, cy) {
        let bestIdx = 0;
        for (let i = 1; i < xs.length; i++) {
          if (Math.abs(xs[i] - xv) < Math.abs(xs[bestIdx] - xv)) bestIdx = i;
        }
        focusIdx = bestIdx;
        const best = xs[bestIdx];
        hit.setAttribute("aria-valuenow", String(best));
        hit.setAttribute("aria-valuetext", spec.tipX ? spec.tipX(best) : String(best));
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
        cross.setAttribute("visibility", "hidden");
        dots.forEach((d) => d.setAttribute("visibility", "hidden"));
        hideTip();
      }
      const onPointer = (e) => {
        const r = svg.getBoundingClientRect();
        const xv = spec.x.min + ((e.clientX - r.left - M.l) / pw) * xSpan;
        at(xv, e.clientX, e.clientY);
      };
      hit.addEventListener("pointermove", onPointer);
      hit.addEventListener("pointerdown", onPointer);
      hit.addEventListener("pointerleave", clear);
      hit.addEventListener("blur", clear);
      hit.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const cur = focusIdx < 0 ? 0 : focusIdx;
        focusIdx = clamp(cur + (e.key === "ArrowRight" ? 1 : -1), 0, xs.length - 1);
        at(xs[focusIdx]);
        e.preventDefault();
      });
      hit.addEventListener("focus", () => {
        if (focusIdx < 0) focusIdx = xs.length - 1;
        at(xs[focusIdx]);
      });
    }

    draw();
    observeWidth(container, box, draw);
    if (spec.table !== false) buildLineTable(container, Object.assign({}, spec, { series: validSeries, y: ySpec }));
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
      h("div", "viz-empty", container, spec.emptyText || "当前无柱状图数据");
      return;
    }
    if (spec.legend !== false) renderLegend(container, series.map((s) => ({ name: s.name, color: s.color, kind: "sq" })));

    const box = h("div", "viz-plot", container);
    const H = spec.height || 260;
    const M = { t: 16, r: 16, b: 48, l: spec.marginLeft || 54 };

    let ySpec = spec.y;
    if (!ySpec || !isNum(ySpec.min) || !isNum(ySpec.max)) {
      const vals = [0];
      for (const s of series) {
        for (const v of s.values || []) {
          if (Array.isArray(v)) {
            if (isNum(v[0])) vals.push(v[0]);
            if (spec.showCI !== false && isNum(v[1])) vals.push(v[1]);
            if (spec.showCI !== false && isNum(v[2])) vals.push(v[2]);
          } else if (isNum(v)) vals.push(v);
        }
      }
      const auto = niceTicks(Math.min(...vals), Math.max(...vals), 4);
      ySpec = Object.assign({}, ySpec || {}, auto);
    }
    const ySpan = Math.max(1e-9, ySpec.max - ySpec.min);
    const fy = (v) => (ySpec.format ? ySpec.format(v) : fmt(v, 1));

    function draw() {
      box.textContent = "";
      const W = Math.max(280, box.clientWidth || 640);
      const pw = Math.max(100, W - M.l - M.r);
      const ph = Math.max(80, H - M.t - M.b);
      const svg = el("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": spec.aria || "分组柱状图" }, box);
      const Y = (v) => M.t + (1 - (clamp(v, ySpec.min, ySpec.max) - ySpec.min) / ySpan) * ph;
      const g = el("g", {}, svg);

      for (const t of ySpec.ticks || []) {
        el("line", { x1: M.l, x2: M.l + pw, y1: Y(t), y2: Y(t), class: "viz-grid" }, g);
        const tx = el("text", { x: M.l - 8, y: Y(t) + 4, class: "viz-tick", "text-anchor": "end" }, g);
        tx.textContent = fy(t);
      }
      const baselineY = Y(clamp(0, ySpec.min, ySpec.max));
      el("line", { x1: M.l, x2: M.l + pw, y1: baselineY, y2: baselineY, class: "viz-axis" }, g);

      const groupW = pw / cats.length;
      const padG = Math.min(26, groupW * 0.22);
      const innerW = Math.max(12, groupW - padG);
      const gap = 4;
      const barW = Math.max(6, (innerW - gap * (series.length - 1)) / Math.max(1, series.length));

      cats.forEach((cat, ci) => {
        const gx = M.l + ci * groupW + padG / 2;
        const lbl = el("text", { x: M.l + (ci + 0.5) * groupW, y: M.t + ph + 18, class: "viz-tick", "text-anchor": "middle" }, g);
        lbl.textContent = trunc(cat.label || String(cat), Math.max(10, Math.floor(groupW / 8)));
        if (cat.sub) {
          const sl = el("text", { x: M.l + (ci + 0.5) * groupW, y: M.t + ph + 33, class: "viz-forest-sub", "text-anchor": "middle" }, g);
          sl.textContent = trunc(cat.sub, Math.max(12, Math.floor(groupW / 7)));
        }
        series.forEach((s, si) => {
          const raw = (s.values || [])[ci];
          const val = Array.isArray(raw) ? raw[0] : raw;
          const lo = Array.isArray(raw) ? raw[1] : null;
          const hi = Array.isArray(raw) ? raw[2] : null;
          const nInfo = s.counts ? s.counts[ci] : null;
          if (!isNum(val)) return;
          const bx = gx + si * (barW + gap);
          const y0 = baselineY;
          const yv = Y(val);
          const barH = Math.abs(y0 - yv);
          const rect = el("rect", {
            x: bx,
            y: Math.min(y0, yv),
            width: barW,
            height: barH,
            class: "viz-bar",
            style: `fill:${s.color};opacity:0.86`,
          }, g);
          if (spec.showCI !== false && isNum(lo) && isNum(hi) && hi >= lo) {
            const cx = bx + barW / 2;
            const yHi = Y(hi);
            const yLo = Y(lo);
            el("line", { x1: cx, x2: cx, y1: yHi, y2: yLo, class: "viz-whisker", style: "stroke:var(--ink)" }, g);
            el("line", { x1: cx - 3.5, x2: cx + 3.5, y1: yHi, y2: yHi, class: "viz-whisker", style: "stroke:var(--ink)" }, g);
            el("line", { x1: cx - 3.5, x2: cx + 3.5, y1: yLo, y2: yLo, class: "viz-whisker", style: "stroke:var(--ink)" }, g);
          }
          const onBarPointer = (e) => {
            let vTxt = isNum(lo) && isNum(hi) ? `${fy(val)} [${fy(lo)}, ${fy(hi)}]` : fy(val);
            if (isNum(nInfo)) vTxt += ` (n=${nInfo})`;
            showTip(e.clientX, e.clientY, (cat.label || String(cat)) + (cat.sub ? " · " + cat.sub : ""), [
              { color: s.color, name: s.name, value: vTxt },
            ]);
          };
          rect.addEventListener("pointermove", onBarPointer);
          rect.addEventListener("pointerdown", onBarPointer);
          rect.addEventListener("pointerleave", hideTip);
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
      h("div", "viz-empty", container, spec.emptyText || "当前无配对效应量数据");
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
    const xSpan = Math.max(1e-9, xSpec.max - xSpec.min);
    const maxAbsX = Math.max(1e-9, ...allX.map((v) => Math.abs(v)));
    const autoDec = maxAbsX < 1 ? 3 : maxAbsX < 20 ? 2 : 1;
    const fx = (v) => (spec.format ? spec.format(v) : (v > 0 ? "+" : "") + fmt(v, autoDec));
    const fp = (p) => (!isNum(p) ? "–" : p <= 0 ? "<1e-6" : p < 1e-4 ? p.toExponential(1) : p.toFixed(4));

    function draw() {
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

      for (const t of xSpec.ticks || []) {
        el("line", { x1: X(t), x2: X(t), y1: M.t, y2: M.t + ph, class: t === 0 ? "viz-zero" : "viz-grid" }, g);
        const tx = el("text", { x: X(t), y: M.t + ph + 16, class: "viz-tick", "text-anchor": "middle" }, g);
        tx.textContent = spec.tickFormat ? spec.tickFormat(t) : fmt(t, Math.abs(t) >= 10 ? 0 : 2);
      }
      el("line", { x1: ml, x2: ml + pw, y1: M.t + ph, y2: M.t + ph, class: "viz-axis" }, g);
      if (spec.xLabel) {
        const xl = el("text", { x: ml + pw / 2, y: H - 4, class: "viz-axis-label", "text-anchor": "middle" }, g);
        xl.textContent = spec.xLabel;
      }

      const maxLabChars = Math.max(14, Math.floor((ml - 14) / 8));
      rows.forEach((r, idx) => {
        const cy = M.t + (idx + 0.5) * rowH;
        if (idx % 2 === 1) {
          el("rect", { x: 0, y: M.t + idx * rowH, width: W, height: rowH, fill: "var(--wash)", opacity: "0.45" }, g);
        }
        const lab = el("text", { x: ml - 10, y: cy + (r.sublabel ? -2 : 4), class: "viz-forest-lab", "text-anchor": "end" }, g);
        lab.textContent = trunc(r.label, maxLabChars);
        if (r.sublabel) {
          const sl = el("text", { x: ml - 10, y: cy + 12, class: "viz-forest-sub", "text-anchor": "end" }, g);
          sl.textContent = trunc(r.sublabel, maxLabChars + 6);
        }
        // Neutral significance color (never reusing Model-L's series color!)
        const color = r.color || (r.sig ? "var(--c-ok)" : "var(--ink-3)");
        if (isNum(r.lo) && isNum(r.hi)) {
          el("line", { x1: X(r.lo), x2: X(r.hi), y1: cy, y2: cy, class: "viz-whisker", style: `stroke:${color}` }, g);
          el("line", { x1: X(r.lo), x2: X(r.lo), y1: cy - 4, y2: cy + 4, class: "viz-whisker", style: `stroke:${color}` }, g);
          el("line", { x1: X(r.hi), x2: X(r.hi), y1: cy - 4, y2: cy + 4, class: "viz-whisker", style: `stroke:${color}` }, g);
        }
        el("circle", {
          cx: X(r.diff),
          cy: cy,
          r: r.sig ? 4.8 : 4.2,
          style: r.sig ? `fill:${color};stroke:var(--surface);stroke-width:1.5` : `fill:var(--surface);stroke:${color};stroke-width:2`,
        }, g);

        const ciPart = isNum(r.lo) && isNum(r.hi) ? `[${fx(r.lo)}, ${fx(r.hi)}]` : "";
        const pPrefix = r.pShort || "p";
        const rightTxt = `${fx(r.diff)} ${ciPart} ${pPrefix}=${fp(r.p)}${r.sig ? " ★" : ""}`.replace(/\s+/g, " ").trim();
        const rv = el("text", { x: ml + pw + 10, y: cy + 4, class: "viz-forest-val", "text-anchor": "start" }, g);
        rv.textContent = rightTxt;

        const hit = el("rect", { x: 0, y: M.t + idx * rowH, width: W, height: rowH, fill: "transparent" }, g);
        const onRowPointer = (e) => {
          const valRow = isNum(r.lo) && isNum(r.hi) ? `${fx(r.diff)} [${fx(r.lo)}, ${fx(r.hi)}]` : fx(r.diff);
          const statusStr = r.adjusted
            ? (r.sig ? " (校正后显著)" : " (不显著)")
            : " (未校正，仅供描述)";
          showTip(e.clientX, e.clientY, r.label + (r.sublabel ? " · " + r.sublabel : ""), [
            { color, name: "差值 Δ (95% CI)", value: valRow },
            { color: "var(--ink-3)", name: r.pLabel || "p 值", value: fp(r.p) + statusStr },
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
        const rr = h("tr", "", body);
        h("td", "", rr, r.label);
        h("td", "", rr, r.sublabel || "–");
        h("td", "num", rr, isNum(r.lo) && isNum(r.hi) ? `${fx(r.diff)} [${fx(r.lo)}, ${fx(r.hi)}]` : fx(r.diff));
        h("td", "num", rr, fp(r.p));
        h("td", "", rr, r.pLabel || "p");
        h("td", "", rr, r.adjusted ? (r.sig ? "显著 (校正)" : "不显著") : "描述性（未校正）");
      }
    }
  }

  /* ============================================================ 4. HEATMAP */
  function heatmap(container, spec) {
    if (!container) return;
    hideTip();
    disconnectObserver(container);
    container.textContent = "";
    const rows = spec.rows || [];
    const cols = spec.cols || [];
    if (!rows.length || !cols.length) {
      h("div", "viz-empty", container, spec.emptyText || "当前无热力矩阵数据");
      return;
    }

    const wrap = h("div", "matrix-wrap", container);
    wrap.style.margin = "8px 0 0";
    const tb = h("table", "heat-table", wrap);
    const hr = h("tr", "", h("thead", "", tb));
    h("th", "", hr, spec.rowHeader || "领域");
    for (const c of cols) h("th", "", hr, c.label);

    const colStats = cols.map((c, ci) => {
      const vs = rows.map((r) => (r.cells[ci] ? r.cells[ci].v : null)).filter(isNum);
      if (!vs.length) return { lo: 0, hi: 1, maxAbs: 1 };
      return { lo: Math.min(...vs), hi: Math.max(...vs), maxAbs: Math.max(1e-9, ...vs.map(Math.abs)) };
    });

    const body = h("tbody", "", tb);
    rows.forEach((r) => {
      const tr = h("tr", (spec.onRowClick ? "clickable" : "") + (r.active ? " active-dom" : ""), body);
      const dtd = h("td", "dom-cell", tr, r.label);
      if (r.sub) {
        const sp = h("div", "muted", dtd, r.sub);
        sp.style.fontSize = "11px";
        sp.style.fontWeight = "400";
      }
      if (spec.onRowClick) {
        tr.setAttribute("tabindex", "0");
        tr.setAttribute("role", "button");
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
        const cell = r.cells[ci];
        if (!cell || !isNum(cell.v)) {
          h("td", "heat-cell muted", tr, "–");
          return;
        }
        const td = h("td", "heat-cell" + (cell.best ? " best" : ""), tr);
        const st = colStats[ci];
        if (spec.diverging) {
          const good = c.higherBetter ? cell.v > 0 : cell.v < 0;
          const intensity = clamp(Math.abs(cell.v) / st.maxAbs, 0, 1) * 0.34;
          td.style.setProperty("--heat-rgb", good ? "var(--heat-pos)" : "var(--heat-neg)");
          td.style.setProperty("--a", intensity.toFixed(3));
        } else {
          const span = Math.max(1e-9, st.hi - st.lo);
          let norm = (cell.v - st.lo) / span;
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

  window.Charts = { line, groupedBar, forestPlot, heatmap, fmt, niceTicks };
})();
