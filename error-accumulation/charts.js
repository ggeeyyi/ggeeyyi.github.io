/* Small SVG chart helpers for the error-accumulation pages.
 * Line charts with a snapping crosshair + one tooltip listing every series, a legend above the plot,
 * sparse end labels (dropped when they would collide), optional reference lines / bands, and a
 * data-table view under every chart. Colors come from CSS custom properties so light/dark swap in CSS.
 */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const h = (tag, cls, parent, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  };
  const fmt = (v, d) => (v === null || v === undefined || Number.isNaN(v) ? "–" : Number(v).toFixed(d));

  let tip = null;
  function tooltip() {
    if (!tip) {
      tip = h("div", "viz-tip", document.body);
      tip.setAttribute("role", "status");
    }
    return tip;
  }
  function showTip(clientX, clientY, title, rows) {
    const t = tooltip();
    t.textContent = "";
    h("div", "viz-tip-title", t, title);
    for (const r of rows) {
      const row = h("div", "viz-tip-row", t);
      const key = h("span", "viz-tip-key", row);
      key.style.background = r.color;
      if (r.dash) key.classList.add("dash");
      if (r.band) key.classList.add("band");
      h("span", "viz-tip-val", row, r.value);
      h("span", "viz-tip-name", row, r.name);
    }
    t.style.display = "block";
    const w = t.offsetWidth, hh = t.offsetHeight;
    let x = clientX + 14, y = clientY + 14;
    if (x + w > window.innerWidth - 8) x = clientX - w - 14;
    if (y + hh > window.innerHeight - 8) y = clientY - hh - 14;
    t.style.left = x + "px";
    t.style.top = y + "px";
  }
  function hideTip() { if (tip) tip.style.display = "none"; }

  function legend(parent, series) {
    const lg = h("div", "viz-legend", parent);
    for (const s of series) {
      const it = h("span", "viz-legend-item", lg);
      const k = h("span", "viz-legend-key" + (s.dash ? " dash" : "") + (s.kind === "band" ? " band" : ""), it);
      k.style.setProperty("--k", s.color);
      h("span", "", it, s.name);
    }
    return lg;
  }

  function table(parent, spec) {
    const det = h("details", "viz-table", parent);
    h("summary", "", det, spec.tableTitle || "数据表");
    const wrap = h("div", "viz-table-wrap", det);
    const tb = h("table", "", wrap);
    const thead = h("thead", "", tb), tr = h("tr", "", thead);
    h("th", "", tr, spec.x.tableLabel || spec.x.label || "x");
    for (const s of spec.series) h("th", "", tr, s.name);
    for (const r of spec.ranges || []) h("th", "", tr, r.name + "：中位（范围）");
    const xs = [...new Set(spec.series.flatMap((s) => s.points.map((p) => p[0])))].sort((a, b) => a - b);
    const body = h("tbody", "", tb);
    const step = spec.tableStep || 1;
    xs.forEach((x, i) => {
      if (i % step !== 0 && i !== xs.length - 1) return;
      const r = h("tr", "", body);
      h("td", "", r, spec.x.format ? spec.x.format(x) : String(x));
      for (const s of spec.series) {
        const p = s.points.find((q) => q[0] === x);
        h("td", "num", r, p ? (spec.y.format ? spec.y.format(p[1]) : fmt(p[1], 2)) + (p[2] !== undefined && spec.showN ? `（${p[2]}）` : "") : "");
      }
      const f = (v) => (spec.y.format ? spec.y.format(v) : fmt(v, 2));
      for (const rg of spec.ranges || []) {
        const p = rg.points.find((q) => q[0] === x);
        h("td", "num", r, p ? `${f(p[1])}（${f(p[2])} 到 ${f(p[3])}）` : "");
      }
    });
    if (spec.tableNote) h("p", "viz-note", det, spec.tableNote);
  }

  /* spec: {height, x:{min,max,ticks,format,label}, y:{min,max,ticks,format,label},
   *        series:[{name,color,points:[[x,y,n?]],step,dash}], ref:[{y,label}], band:{y0,y1,label},
   *        tipX:fn, tipN:fn, endLabels:bool, showN:bool, tableStep, tableNote} */
  function line(container, spec) {
    container.classList.add("viz");
    container.textContent = "";
    const rangeItems = (spec.ranges || []).map((r) => ({ name: r.name, kind: "band" }));
    if (spec.legend !== false && (spec.series.length > 1 || spec.legend)) legend(container, spec.legendItems || spec.series.concat(rangeItems));
    const box = h("div", "viz-plot", container);
    const H = spec.height || 260;
    const M = { t: 12, r: spec.endLabels ? 74 : 16, b: 40, l: 52 };
    let svg;

    function draw() {
      box.textContent = "";
      const W = Math.max(240, box.clientWidth);
      svg = el("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": spec.aria || "" }, box);
      const pw = W - M.l - M.r, ph = H - M.t - M.b;
      const X = (v) => M.l + ((v - spec.x.min) / (spec.x.max - spec.x.min)) * pw;
      const Y = (v) => M.t + (1 - (v - spec.y.min) / (spec.y.max - spec.y.min)) * ph;
      const g = el("g", {}, svg);
      // grid + y ticks
      for (const t of spec.y.ticks) {
        el("line", { x1: M.l, x2: M.l + pw, y1: Y(t), y2: Y(t), class: "viz-grid" }, g);
        const tx = el("text", { x: M.l - 8, y: Y(t) + 4, class: "viz-tick", "text-anchor": "end" }, g);
        tx.textContent = spec.y.format ? spec.y.format(t) : t;
      }
      // x ticks
      for (const t of spec.x.ticks) {
        const tx = el("text", { x: X(t), y: M.t + ph + 18, class: "viz-tick", "text-anchor": "middle" }, g);
        tx.textContent = spec.x.tickFormat ? spec.x.tickFormat(t) : (spec.x.format ? spec.x.format(t) : t);
      }
      el("line", { x1: M.l, x2: M.l + pw, y1: M.t + ph, y2: M.t + ph, class: "viz-axis" }, g);
      if (spec.x.label) {
        const xl = el("text", { x: M.l + pw, y: H - 4, class: "viz-axis-label", "text-anchor": "end" }, g);
        xl.textContent = spec.x.label;
      }
      // bands + reference lines
      for (const b of spec.bands || []) {
        const x0 = X(b.x0 !== undefined ? b.x0 : spec.x.min), x1 = X(b.x1 !== undefined ? b.x1 : spec.x.max);
        el("rect", { x: x0, width: Math.max(0, x1 - x0), y: Y(b.y1), height: Math.max(0, Y(b.y0) - Y(b.y1)), class: "viz-band" }, g);
        if (b.label) {
          const t = el("text", { x: x1 - 6, y: Y(b.y1) + 13, class: "viz-ref-label", "text-anchor": "end" }, g);
          t.textContent = b.label;
        }
      }
      for (const r of spec.ref || []) {
        el("line", { x1: M.l, x2: M.l + pw, y1: Y(r.y), y2: Y(r.y), class: "viz-ref" }, g);
        if (r.label) {
          const end = r.align === "end";
          const t = el("text", { x: end ? M.l + pw - 6 : M.l + 6, y: Y(r.y) - 5, class: "viz-ref-label", "text-anchor": end ? "end" : "start" }, g);
          t.textContent = r.label;
        }
      }
      // real-video ranges: shaded min-max with a dashed median
      for (const r of spec.ranges || []) {
        const pts = r.points.filter((p) => p[2] !== null && p[3] !== null);
        if (!pts.length) continue;
        const cl = (v) => Y(Math.max(spec.y.min, Math.min(spec.y.max, v)));
        let a = pts.map((p, i) => `${i ? "L" : "M"}${X(p[0])},${cl(p[3])}`).join("");
        a += pts.slice().reverse().map((p) => `L${X(p[0])},${cl(p[2])}`).join("") + "Z";
        el("path", { d: a, class: "viz-range" }, g);
        el("path", { d: pts.map((p, i) => `${i ? "L" : "M"}${X(p[0])},${cl(p[1])}`).join(""), class: "viz-range-mid" }, g);
      }
      // series
      for (const s of spec.series) {
        const pts = s.points.filter((p) => p[1] !== null && p[1] !== undefined);
        if (!pts.length) continue;
        let d = "";
        pts.forEach((p, i) => {
          const x = X(p[0]), y = Y(Math.max(spec.y.min, Math.min(spec.y.max, p[1])));
          if (i === 0) d += `M${x},${y}`;
          else if (s.step) d += `H${x}V${y}`;
          else d += `L${x},${y}`;
        });
        if (s.area) {
          const a = d + `V${Y(spec.y.min)}H${X(pts[0][0])}Z`;
          el("path", { d: a, class: "viz-area", style: `fill:${s.color}` }, g);
        }
        el("path", { d, class: "viz-line" + (s.dash ? " dash" : ""), style: `stroke:${s.color}` }, g);
        if (s.markers) for (const p of pts) el("circle", { cx: X(p[0]), cy: Y(p[1]), r: 4, class: "viz-dot", style: `fill:${s.color}` }, g);
      }
      // end labels: one per series, dropped when two would collide
      if (spec.endLabels) {
        const ends = spec.series.map((s) => {
          const pts = s.points.filter((p) => p[1] !== null);
          const p = pts[pts.length - 1];
          return p ? { s, x: X(p[0]), y: Y(Math.max(spec.y.min, Math.min(spec.y.max, p[1]))) } : null;
        }).filter(Boolean);
        const ys = ends.map((e) => e.y).sort((a, b) => a - b);
        const clash = ys.some((y, i) => i > 0 && y - ys[i - 1] < 14);
        if (!clash) for (const e of ends) {
          const t = el("text", { x: e.x + 8, y: e.y + 4, class: "viz-end-label" }, g);
          t.textContent = e.s.short || e.s.name;
        }
      }
      // crosshair layer
      const xs = [...new Set(spec.series.flatMap((s) => s.points.filter((p) => p[1] !== null).map((p) => p[0])))].sort((a, b) => a - b);
      const cross = el("line", { y1: M.t, y2: M.t + ph, class: "viz-cross", visibility: "hidden" }, svg);
      const dots = spec.series.map((s) => el("circle", { r: 4, class: "viz-dot", style: `fill:${s.color}`, visibility: "hidden" }, svg));
      const hit = el("rect", { x: M.l, y: M.t, width: pw, height: ph, fill: "transparent", tabindex: 0 }, svg);
      let focusIdx = -1;
      function at(xv, cx, cy) {
        let best = xs[0];
        for (const v of xs) if (Math.abs(v - xv) < Math.abs(best - xv)) best = v;
        cross.setAttribute("x1", X(best));
        cross.setAttribute("x2", X(best));
        cross.setAttribute("visibility", "visible");
        const rows = [];
        spec.series.forEach((s, i) => {
          let p = null;
          if (s.step) {
            for (const q of s.points) if (q[0] <= best) p = q;
          } else p = s.points.find((q) => q[0] === best);
          if (p && p[1] !== null) {
            dots[i].setAttribute("cx", X(best));
            dots[i].setAttribute("cy", Y(Math.max(spec.y.min, Math.min(spec.y.max, p[1]))));
            dots[i].setAttribute("visibility", "visible");
            rows.push({ color: s.color, dash: s.dash, name: s.name + (spec.tipN && p[2] !== undefined ? spec.tipN(p[2]) : ""),
                        value: spec.y.format ? spec.y.format(p[1]) : fmt(p[1], 2), v: p[1] });
          } else dots[i].setAttribute("visibility", "hidden");
        });
        rows.sort((a, b) => b.v - a.v);
        const f = (v) => (spec.y.format ? spec.y.format(v) : fmt(v, 2));
        for (const r of spec.ranges || []) {
          const p = r.points.find((q) => q[0] === best);
          if (p) rows.push({ color: "var(--band-ink)", band: true, name: r.name + `（范围 ${f(p[2])} 到 ${f(p[3])}）`, value: f(p[1]), v: -Infinity });
        }
        const rect = svg.getBoundingClientRect();
        showTip(cx !== undefined ? cx : rect.left + X(best), cy !== undefined ? cy : rect.top + M.t,
                spec.tipX ? spec.tipX(best) : String(best), rows);
      }
      function clear() {
        cross.setAttribute("visibility", "hidden");
        dots.forEach((d) => d.setAttribute("visibility", "hidden"));
        hideTip();
      }
      hit.addEventListener("pointermove", (e) => {
        const r = svg.getBoundingClientRect();
        const xv = spec.x.min + ((e.clientX - r.left - M.l) / pw) * (spec.x.max - spec.x.min);
        at(xv, e.clientX, e.clientY);
      });
      hit.addEventListener("pointerleave", clear);
      hit.addEventListener("blur", clear);
      hit.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        focusIdx = Math.max(0, Math.min(xs.length - 1, focusIdx + (e.key === "ArrowRight" ? 1 : -1)));
        at(xs[focusIdx]);
        e.preventDefault();
      });
      hit.addEventListener("focus", () => { if (focusIdx < 0) focusIdx = 0; at(xs[focusIdx]); });
    }
    draw();
    let raf = 0;
    new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }).observe(box);
    if (spec.table !== false) table(container, spec);
  }

  window.Charts = { line, fmt };
})();
