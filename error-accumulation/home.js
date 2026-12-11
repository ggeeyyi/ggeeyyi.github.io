/* Front page for DriftBench-Unified-300s: the models, the test set, four findings, and what
 * error accumulation looks like video by video.
 * Reads the same window.DATA as the full report (report.html), plus window.HOME (home_data.js:
 * thumbnail sprites and per-video traces), and draws with window.Charts.
 * Every sentence that carries a number or a verdict is built from the data; a block whose
 * inputs are missing hides itself (and its nav link) instead of showing an empty frame.
 */
(function () {
  "use strict";
  const D = (typeof window !== "undefined" && window.DATA) || {};
  const HM = (typeof window !== "undefined" && window.HOME && typeof window.HOME === "object") ? window.HOME : {};
  const C = (typeof window !== "undefined" && window.Charts) || null;
  const meta = D.meta || {};
  const status = { rendered: [], hidden: [], errors: [] };
  if (typeof window !== "undefined") window.__homeStatus = status;

  const $ = (id) => document.getElementById(id);
  const isNum = (v) => typeof v === "number" && Number.isFinite(v);
  const est = (v) => (Array.isArray(v) ? v[0] : v);
  const minus = (s) => String(s).replace("-", "−");
  const f0 = (v) => (isNum(v) ? minus(Math.round(v)) : "–");
  const f1 = (v) => (isNum(v) ? minus(v.toFixed(1)) : "–");
  const f2 = (v) => (isNum(v) ? minus(v.toFixed(2)) : "–");
  const f3 = (v) => (isNum(v) ? minus(v.toFixed(3)) : "–");
  const pct0 = (v) => (isNum(v) ? Math.round(v * 100) + "%" : "–");
  const signed0 = (v) => (isNum(v) ? (Math.round(v) > 0 ? "+" : "") + f0(v) : "–");

  /* ---- Models: fixed order, colour bound to the model, names from display_labels when present ---- */
  const CORE = ["Model-S", "Model-M", "Model-L", "Model-L-Mem", "LL2", "MG35"];
  const COLORS = {
    "Model-S": "var(--c-s)", "Model-M": "var(--c-m)", "Model-L": "var(--c-l)",
    "Model-L-Mem": "var(--c-lmem)", "LL2": "var(--c-ll2)", "MG35": "var(--c-mg35)",
  };
  const dl = D.display_labels && typeof D.display_labels === "object" ? D.display_labels : {};
  const mInfo = (m) => (dl[m] && typeof dl[m] === "object" ? dl[m] : {});
  const short = (m) => String(mInfo(m).short || m);
  const color = (m) => COLORS[m] || "var(--c-gt)";

  /* ---- Data access ---- */
  const regimes = D.regimes && typeof D.regimes === "object" ? D.regimes : {};
  const NATIVE = regimes.native_i2v ? "native_i2v" : (Object.keys(regimes).find((r) => r.indexOf("native") === 0) || "");
  const slice = (reg, dom) => (((regimes[reg] || {}).domains || {})[dom || "all"]) || {};
  const summary = (reg, dom) => slice(reg, dom).summary || {};
  const cells = Array.isArray((D.factorial_2x3 || {}).cells) ? D.factorial_2x3.cells : [];
  const cell = (reg, m) => cells.find((c) => c && c.regime === reg && c.model === m) || null;
  const rmstOf = (reg, m) => {
    const s = summary(reg)[m];
    if (s && isNum(est(s.rmst300))) return s.rmst300;
    const c = cell(reg, m);
    return c && isNum(est(c.rmst300)) ? c.rmst300 : null;
  };
  const H = isNum(meta.horizon_s) ? meta.horizon_s : 300;
  const horizonOf = (reg, m) => {
    const s = summary(reg)[m];
    const c = cell(reg, m);
    if (s && isNum(s.horizon_s)) return s.horizon_s;
    return c && isNum(c.horizon_s) ? c.horizon_s : H;
  };
  /* core models that have a native survival time, longest first */
  const rankOrder = () => CORE.filter((m) => isNum(est(rmstOf(NATIVE, m))))
    .sort((a, b) => est(rmstOf(NATIVE, b)) - est(rmstOf(NATIVE, a)));
  const p2 = D.phase2 && typeof D.phase2 === "object" ? D.phase2 : {};
  const p2Tests = Array.isArray((p2.family_p2_holm || {}).tests) ? p2.family_p2_holm.tests : [];
  const p2Rmst = (a, b, regA, regB) => p2Tests.find((t) => t && t.model_a === a && t.model_b === b &&
    t.regime_a === (regA || NATIVE) && t.regime_b === (regB || NATIVE) &&
    t.endpoint === "rmst_causal_s" && t.status === "ok" && isNum(t.diff)) || null;
  const ciTxt = (ci) => (Array.isArray(ci) && isNum(ci[0]) && isNum(ci[1]) ? `95% 区间 ${f0(ci[0])} 到 ${f0(ci[1])}` : "");

  /* Scenes that have a native-regime strip for at least one core model */
  const SCENES = (Array.isArray(D.strips) ? D.strips : [])
    .filter((s) => s && s.id && s.regimes && s.regimes[NATIVE] && CORE.some((m) => s.regimes[NATIVE][m] && s.regimes[NATIVE][m].img))
    .map((s) => ({ id: String(s.id), domain: s.domain || "", trajectory: s.trajectory || "", caption: s.caption || "", by: s.regimes[NATIVE], reg: s.regimes }));
  const DOMAIN_LABELS = {
    D1: "D1 · 静态建筑与自然", D2: "D2 · 3D 探索与回访", D3: "D3 · 多物体物理与流体", D4: "D4 · 人物动物与关节动作",
    D5: "D5 · 城市驾驶与机器人", D6: "D6 · 极端光照与细纹理", D7: "D7 · 多事件与光照切换",
  };
  const dLabel = (d) => DOMAIN_LABELS[d] || d || "未分组";
  const MOTION = {
    static_tripod: "固定机位", micro_breathe: "轻微晃动", slow_pan: "平移", pan: "平移", dolly: "推拉", slow_dolly: "推拉",
    loop: "绕圈回访", figure8: "8 字回访", real_pingpong: "往返回访", forward_cruise: "向前行进",
  };
  const REVISIT = { loop: 1, figure8: 1, real_pingpong: 1 };
  const motion = (t) => MOTION[t] || String(t || "未标注");
  const motionGroup = (t) => (REVISIT[t] ? "回访轨迹" : motion(t));
  const ticksTo = (h) => { const out = []; for (let t = 0; t <= h + 1e-6; t += 60) out.push(t); return out; };
  const freezeAt = (info) => (isNum(info.freeze_onset) ? info.freeze_onset : isNum(info.t_freeze) ? info.t_freeze : null);

  /* ---- DOM helpers ---- */
  const mk = (tag, cls, parent, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    if (parent) parent.appendChild(n);
    return n;
  };
  const SVG_NS = "http://www.w3.org/2000/svg";
  const sv = (tag, attrs, parent, text) => {
    const n = document.createElementNS(SVG_NS, tag);
    for (const k in attrs || {}) n.setAttribute(k, String(attrs[k]));
    if (text !== undefined && text !== null) n.textContent = String(text);
    if (parent) parent.appendChild(n);
    return n;
  };
  const setText = (id, text) => { const n = $(id); if (n) n.textContent = text; };
  const points = (id, items) => {
    const ul = $(id);
    if (!ul) return;
    ul.textContent = "";
    const list = items.filter(Boolean);
    for (const t of list) mk("li", "", ul, t);
    if (!list.length) ul.classList.add("is-hidden");
  };
  const hideEl = (id) => { const n = $(id); if (n) n.classList.add("is-hidden"); };
  const hide = (id) => {
    hideEl(id);
    const nav = document.querySelector ? document.querySelector(`.topbar nav a[href="#${id}"]`) : null;
    if (nav) nav.classList.add("is-hidden");
    status.hidden.push(id);
  };
  const run = (id, fn) => {
    try {
      if (fn() === false) hide(id);
      else status.rendered.push(id);
    } catch (e) {
      status.errors.push(`${id}: ${e && e.message ? e.message : e}`);
      if (typeof console !== "undefined") console.error(`[home] ${id}`, e);
      hide(id);
    }
  };
  const pill = (box, text, onClick) => {
    const b = mk("button", "pill", box, text);
    b.type = "button";
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", onClick);
    return b;
  };
  const press = (buttons, idx) => buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === idx ? "true" : "false"));
  const keyDot = (parent, m) => { const k = mk("span", "key", parent); k.style.setProperty("--k", color(m)); return k; };
  const bars = (boxId, rows, opt) => {
    C.groupedBar($(boxId), {
      categories: rows.map((r) => ({ label: short(r.m), sub: r.sub || "", color: color(r.m) })),
      series: [{ name: opt.name, color: "var(--c-gt)", values: rows.map((r) => r.v) }],
      colorBy: "category",
      legend: false,
      height: opt.height || 260,
      y: opt.y,
      valueFormat: opt.fmt,
      catLabel: "模型",
      tableTitle: "查看数值表",
      aria: opt.aria,
    });
  };
  /* Show one cell of a sprite laid out as cols x rows */
  const spriteCss = (el, img, cols, rows, c, r) => {
    el.style.backgroundImage = `url("${img}")`;
    el.style.backgroundSize = `${cols * 100}% ${rows * 100}%`;
    el.style.backgroundPosition = `${cols > 1 ? ((c / (cols - 1)) * 100).toFixed(3) : 0}% ${rows > 1 ? ((r / (rows - 1)) * 100).toFixed(3) : 0}%`;
  };
  const stripSrc = (info) => (String(info.img).indexOf("img/") === 0 ? info.img : "img/" + info.img);

  /* Horizontal bars for a handful of named categories (labels stay readable, values are printed) */
  const hbars = (box, rows) => {
    box.textContent = "";
    const max = Math.max.apply(null, rows.map((r) => r.v));
    const list = mk("div", "hbars", box);
    list.setAttribute("role", "list");
    for (const r of rows) {
      const row = mk("div", "hbar", list);
      row.setAttribute("role", "listitem");
      mk("span", "hbar-label", row, r.label);
      mk("span", "hbar-fill", mk("span", "hbar-track", row)).style.width = (max > 0 ? (r.v / max) * 100 : 0).toFixed(1) + "%";
      mk("span", "hbar-val", row, String(r.v));
    }
  };

  /* ---- Filmstrip rows (shared by the per-video viewer and the examples under findings 2 and 3) ---- */
  function timeToFrac(t, times, maxT) {
    let frac = t / Math.max(1, maxT);
    if (times.length >= 2) {
      let slot = times.length - 1;
      for (let i = 0; i < times.length - 1; i++) {
        if (t <= times[i + 1]) {
          slot = i + Math.max(0, (t - times[i]) / Math.max(1e-6, times[i + 1] - times[i]));
          break;
        }
      }
      frac = Math.max(0.01, Math.min(0.98, (slot + 0.5) / times.length));
    }
    return frac;
  }
  function stripStatus(info) {
    if (info.status === "collapsed" || isNum(info.onset)) return { tag: isNum(info.onset) ? `崩溃 · ${f0(info.onset)} 秒` : "已崩溃", cls: "fail" };
    if (info.status === "frozen") return { tag: isNum(freezeAt(info)) ? `冻结 · ${f0(freezeAt(info))} 秒` : "画面冻结", cls: "warn" };
    if (info.status === "survived") return { tag: "全程存活", cls: "ok" };
    return { tag: "状态未知", cls: "neutral" };
  }
  function openLightbox(src, title) {
    const lb = $("lightbox");
    if (!lb) return;
    setText("lb-title", title);
    const img = $("lb-img");
    if (img) { img.src = src; img.alt = title; }
    lb.classList.add("open");
  }
  /* rows: [{ m, info, label?, sub? }]; a time header is repeated whenever the time stamps change */
  function stripRows(rowsBox, sceneId, rows) {
    rowsBox.textContent = "";
    let prevTimes = "";
    for (const r of rows) {
      const info = r.info;
      if (!info || !info.img) continue;
      const times = Array.isArray(info.strip_times) && info.strip_times.length ? info.strip_times : [];
      const key = times.join(",");
      if (times.length && key !== prevTimes) {
        const bar = mk("div", "times", rowsBox);
        mk("span", "", bar);
        const cols = mk("div", "cols", bar);
        cols.style.setProperty("--n", String(times.length));
        for (const t of times) mk("span", "u", mk("span", "", cols, f0(t)), " 秒");
        prevTimes = key;
      }
      const row = mk("div", "row", rowsBox);
      const lab = mk("div", "lab", row);
      const head = mk("div", "lab-head", lab);
      keyDot(head, r.m);
      mk("span", "", head, r.label || short(r.m));
      if (r.sub) mk("div", "lab-sub", lab, r.sub);
      const stt = stripStatus(info);
      mk("span", `tag ${stt.cls}`, mk("div", "lab-badges", lab), stt.tag);

      const sw = mk("div", "strip-wrap", row);
      const src = stripSrc(info);
      const title = `${sceneId} · ${r.label || short(r.m)}${r.sub ? ` · ${r.sub}` : ""}`;
      const img = mk("img", "", sw);
      img.loading = "lazy";
      img.alt = `${title} ${times.length || 8} 帧样片`;
      img.src = src;
      const maxT = Math.max(isNum(info.horizon_s) ? info.horizon_s : H, times.length ? times[times.length - 1] : 0);
      const pin = (t, cls, label) => {
        const p = mk("div", `onset-pin${cls}`, sw);
        p.style.left = (timeToFrac(t, times, maxT) * 100).toFixed(2) + "%";
        p.setAttribute("data-label", label);
      };
      if (isNum(info.onset) && info.onset <= maxT) pin(info.onset, "", `${f0(info.onset)} 秒`);
      const tf = freezeAt(info);
      if (isNum(tf) && tf <= maxT) pin(tf, " freeze", `冻结 ${f0(tf)} 秒`);
      sw.setAttribute("tabindex", "0");
      sw.setAttribute("role", "button");
      sw.setAttribute("aria-label", `放大查看 ${title} 样片`);
      sw.addEventListener("click", () => openLightbox(src, title));
      sw.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(src, title); }
      });
    }
  }
  /* Example block under a finding: the same scene under a few (regime, model) conditions.
   * Default scene = the one closest to the average outcome of every row, so it is typical
   * rather than hand-picked; the select lets the reader check every other scene. */
  function example(prefix, conds) {
    const sel = $(`${prefix}-scene`), rowsBox = $(`${prefix}-rows`);
    const infoOf = (s, c) => (s.reg[c.reg] || {})[c.m];
    const list = SCENES.filter((s) => conds.every((c) => infoOf(s, c) && infoOf(s, c).img));
    if (!sel || !rowsBox || !list.length) return false;
    const T = (info) => (isNum(info.onset) ? info.onset : isNum(info.horizon_s) ? info.horizon_s : H);
    const means = conds.map((c) => list.reduce((a, s) => a + T(infoOf(s, c)), 0) / list.length);
    const dev = (s) => conds.reduce((a, c, i) => a + Math.abs(T(infoOf(s, c)) - means[i]), 0);
    const typical = list.slice().sort((a, b) => dev(a) - dev(b))[0];
    sel.textContent = "";
    for (const s of list) { const o = mk("option", "", sel, s.id); o.value = s.id; }
    sel.value = typical.id;
    const render = () => {
      const s = list.find((x) => x.id === sel.value) || typical;
      stripRows(rowsBox, s.id, conds.map((c) => ({ m: c.m, info: infoOf(s, c), sub: c.sub })));
    };
    sel.addEventListener("change", render);
    render();
  }

  /* The per-video viewer registers itself here so thumbnails, wall cells and dots can jump to a scene */
  let viewer = null;
  const jumpTo = (sceneId) => { if (viewer) viewer.select(sceneId); };

  /* ---- Hero ---- */
  function hero() {
    const banner = $("preview-banner");
    if (banner && meta.is_final !== true) {
      banner.textContent = "";
      mk("strong", "", banner, "预览版：");
      banner.appendChild(document.createTextNode(meta.preview_note || "数据未定稿，仅供内部核验。"));
      banner.classList.add("show");
    }
    if (meta.generated_at) {
      setText("hero-kicker", `长视频生成误差累积受控基准 · ${meta.generated_at}`);
      setText("footer-meta", `生成于 ${meta.generated_at} · DriftBench-Unified-300s · 纯静态页面，无外部依赖`);
    }
    const nModels = rankOrder().length;
    const nDomains = (Array.isArray(meta.domains) ? meta.domains : []).filter((d) => d !== "all").length;
    if (!nModels || !isNum(meta.n_scenes)) return;
    let lede = `${nModels} 个自回归世界模型，在${nDomains ? ` ${nDomains} 个领域的` : ""} ${meta.n_scenes} 个场景上各连续生成 ${f0(H / 60)} 分钟。`;
    const shrink = shrinkage();
    const sink = p2Rmst("LL2", "Model-M");
    if (isNum(shrink) && shrink >= 0.8 && sink && sink.significant_05 === true && sink.diff > 0) {
      lede += "能撑多久，主要看有没有常驻的锚点和训练出来的注意力汇，不看参数量。";
    }
    setText("home-lede", lede);
  }

  /* ---- Models ----
   * The context strip is a schematic: which kinds of past content a model can still see when it
   * generates the next chunk (pin = always visible, mem = retrieved from history). Cell counts are
   * illustrative, not window sizes. */
  const CTX_N = 12, CTX_WIN = 3;
  const MODEL_DOC = {
    "Model-S": { name: "Model-S · 小尺度", pin: 0, mem: [],
      text: () => "规模最小。只看最近几秒的画面，更早的内容滑出窗口就看不到了。由文本或首帧驱动，不接受相机轨迹。" },
    "Model-M": { name: "Model-M · 中尺度", pin: 0, mem: [],
      text: () => "中等规模。同样只看最近几秒，没有任何常驻内容。由首帧、文本和相机轨迹共同驱动。" },
    "Model-L": { name: "Model-L · 大尺度", pin: 1, mem: [],
      text: () => "规模最大，也是唯一自带锚点的基础模型：首帧和文本作为前缀一直留在上下文里，不随窗口滑走。" },
    "Model-L-Mem": { name: "Model-L-Mem · 大尺度 + 视锥记忆", pin: 1, mem: [3, 5, 7],
      text: () => `与 ${short("Model-L")} 同一个骨干，另外按相机视锥从历史画面里检索几帧作为记忆。` },
    "LL2": { name: "LL2 · 训练态注意力汇", pin: 2, mem: [],
      text: () => "中等规模。训练时就带注意力汇：一小段早期画面始终可以被注意到，专为长时间外推设计。不接受相机轨迹。" },
    "MG35": { name: "MG35 · 3D 空间记忆", pin: 0, mem: [1, 4, 6, 7],
      text: () => "中等规模。带 3D 空间记忆：按相机位置把以前看过的画面检索回来。" },
  };
  function models() {
    const list = CORE.filter((m) => MODEL_DOC[m] && isNum(est(rmstOf(NATIVE, m))));
    const box = $("model-cards");
    if (list.length < 2 || !box) return false;
    box.textContent = "";
    for (const m of list) {
      const doc = MODEL_DOC[m];
      const card = mk("div", "model-card", box);
      card.style.setProperty("--k", color(m));
      mk("div", "mc-name", card, mInfo(m).full_name || doc.name);

      const kinds = [doc.pin ? "锚点" : "", "最近几秒", doc.mem.length ? "检索回来的历史" : ""].filter(Boolean);
      const ctx = mk("div", "ctx-row", card);
      ctx.setAttribute("role", "img");
      ctx.setAttribute("aria-label", `生成下一段时能看到：${kinds.join("、")}`);
      for (let i = 0; i < CTX_N; i++) {
        const cls = i < doc.pin ? "c-pin" : i >= CTX_N - CTX_WIN ? "c-win" : doc.mem.indexOf(i) >= 0 ? "c-mem" : "c-gone";
        mk("i", `ctx-cell ${cls}`, ctx);
      }
      mk("i", "ctx-cell c-next", ctx);
      const axis = mk("div", "ctx-axis", card);
      mk("span", "", axis, "更早");
      mk("span", "", axis, "现在");

      let text = doc.text();
      const h = horizonOf(NATIVE, m);
      if (h < H - 5) text += `最长只能生成 ${f0(h)} 秒。`;
      mk("p", "mc-text", card, text);
      const stat = mk("div", "mc-stat", card);
      mk("span", "", stat, "平均存活 ");
      mk("strong", "", stat, `${f0(est(rmstOf(NATIVE, m)))} 秒`);
    }
  }

  /* ---- Test set ---- */
  function dataset() {
    if (!SCENES.length) return false;
    const domains = [...new Set(SCENES.map((s) => s.domain))].sort();
    const per = domains.map((d) => SCENES.filter((s) => s.domain === d).length);
    const even = per.every((n) => n === per[0]);
    setText("dataset-line", `${SCENES.length} 个场景，分 ${domains.length} 个领域${even && domains.length > 1 ? `，每个领域 ${per[0]} 个` : ""}。每个场景有一张首帧、一段文字描述和一条相机轨迹。`);

    const first = HM.first && typeof HM.first === "object" && HM.first.img && Array.isArray(HM.first.scenes) &&
      Array.isArray(HM.first.cell) && isNum(HM.first.cols) && isNum(HM.first.rows) ? HM.first : null;
    const firstIdx = new Map((first ? first.scenes : []).map((id, i) => [id, i]));
    const list = $("domain-list");
    list.textContent = "";
    for (const d of domains) {
      const scenes = SCENES.filter((s) => s.domain === d);
      const row = mk("div", "domain-row", list);
      const head = mk("div", "dr-head", row);
      mk("strong", "", head, dLabel(d));
      const cnt = {};
      for (const s of scenes) cnt[motionGroup(s.trajectory)] = (cnt[motionGroup(s.trajectory)] || 0) + 1;
      const chips = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).map((k) => `${k} ${cnt[k]}`);
      mk("span", "dr-meta", head, `${scenes.length} 个场景 · ${chips.join(" · ")}`);
      if (first) {
        const thumbs = mk("div", "thumbs", row);
        for (const s of scenes) {
          if (!firstIdx.has(s.id)) continue;
          const i = firstIdx.get(s.id);
          const b = mk("button", "thumb", thumbs);
          b.type = "button";
          spriteCss(b, first.img, first.cols, first.rows, i % first.cols, Math.floor(i / first.cols));
          b.style.aspectRatio = `${first.cell[0]} / ${first.cell[1]}`;
          b.title = `${s.id} · ${motion(s.trajectory)}`;
          b.setAttribute("aria-label", `${s.id}，${motion(s.trajectory)}，点击细看这条视频`);
          b.addEventListener("click", () => jumpTo(s.id));
        }
      }
    }
    if (first) {
      const srcs = [...new Set(Array.isArray(first.source) ? first.source : [])];
      setText("thumb-note", `缩略图是${srcs.length === 1 ? ` ${short(srcs[0])} ` : "各模型"}在第 0 秒生成的画面。点任意一张，跳到这条视频。`);
    } else hideEl("thumb-note");

    // camera motion mix
    const mc = {};
    for (const s of SCENES) mc[motionGroup(s.trajectory)] = (mc[motionGroup(s.trajectory)] || 0) + 1;
    const kinds = Object.keys(mc).sort((a, b) => mc[b] - mc[a]);
    if (kinds.length >= 2) {
      hbars($("chart-motion"), kinds.map((k) => ({ label: k, v: mc[k] })));
    } else hideEl("card-motion");

    // which domains are harder: mean survival per domain x model
    const mods = rankOrder();
    const heatRows = domains.map((d) => ({ d, vals: mods.map((m) => est((summary(NATIVE, d)[m] || {}).rmst300)) }))
      .filter((r) => r.vals.some(isNum));
    const heat = $("domain-heat");
    if (mods.length >= 2 && heatRows.length >= 2 && heat) {
      heat.textContent = "";
      const table = mk("table", "cmp-table heat", heat);
      const htr = mk("tr", "", mk("thead", "", table));
      mk("th", "", htr, "领域");
      for (const m of mods) { const th = mk("th", "num mkey", htr, short(m)); th.style.setProperty("--k", color(m)); }
      const tb = mk("tbody", "", table);
      for (const r of heatRows) {
        const tr = mk("tr", "", tb);
        mk("td", "dom", tr, dLabel(r.d));
        r.vals.forEach((v) => {
          const td = mk("td", "num heat-cell", tr, isNum(v) ? f0(v) : "–");
          if (isNum(v)) td.style.background = `rgba(var(--heat-pos), ${(Math.max(0, Math.min(1, v / H)) * 0.5).toFixed(3)})`;
        });
      }
    } else hideEl("card-heat");
  }

  /* ---- 1. Ranking ---- */
  function rank() {
    const sm = summary(NATIVE);
    const rows = rankOrder().map((m) => ({ m, v: rmstOf(NATIVE, m), h: horizonOf(NATIVE, m), s: sm[m] || {} }));
    if (rows.length < 2 || !C) return false;
    for (const r of rows) r.sub = r.h < H - 5 ? `≤ ${f0(r.h)} 秒` : "";
    bars("chart-rank", rows, { name: "平均存活时间", fmt: f0, y: { min: 0, max: H }, height: 280, aria: "各模型五分钟平均存活时间" });

    const curves = (slice(NATIVE).curves || {}).survival_causal || {};
    const survSeries = rows.map((r) => ({
      name: short(r.m), color: color(r.m), step: true, xEnd: r.h,
      points: (Array.isArray(curves[r.m]) ? curves[r.m] : [])
        .filter((p) => Array.isArray(p) && isNum(p[0]) && isNum(p[1]) && p[0] <= r.h + 1e-6)
        .map((p) => [p[0], p[1]]),
    })).filter((s) => s.points.length >= 2);
    if (survSeries.length >= 2) {
      C.line($("chart-surv"), {
        height: 280,
        legend: true,
        x: { min: 0, max: H, ticks: ticksTo(H), tableLabel: "秒" },
        y: { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], format: pct0 },
        series: survSeries,
        showCI: false,
        tipX: (t) => `第 ${Math.round(t)} 秒`,
        tableStep: 6,
        aria: "各模型还没崩溃的样片比例随时间的变化",
      });
    } else hideEl("card-surv");

    const top = rows[0];
    const bot = rows[rows.length - 1];
    setText("rank-line", `最稳的 ${short(top.m)} 平均撑 ${f0(est(top.v))} 秒，最短的 ${short(bot.m)} 只有 ${f0(est(bot.v))} 秒。`);

    const pick = [rows[0], rows[1], bot].filter((r, i, a) => r && a.indexOf(r) === i && isNum(r.s.surv300));
    const survTxt = pick.length >= 2 ? `撑满全程的样片：${pick.map((r) => `${short(r.m)} ${pct0(r.s.surv300)}`).join("，")}。` : "";

    const st = (slice(NATIVE).stats || []).find((t) => t && t.model_a === "Model-M" && t.model_b === "Model-S" &&
      String(t.endpoint || "").indexOf("rmst") === 0 && isNum(t.diff));
    const msTxt = st && st.significant_05 === false
      ? `${short("Model-M")} 和 ${short("Model-S")} 的差距不显著：${signed0(st.diff)} 秒${ciTxt(st.ci95) ? `，${ciTxt(st.ci95)}` : ""}。`
      : "";

    const capped = rows.filter((r) => r.h < H - 5);
    const capTxt = capped.length
      ? `${capped.map((r) => `${short(r.m)} 最长只能生成 ${f0(r.h)} 秒`).join("；")}，存活时间按这个上限计。`
      : "";
    points("rank-points", [survTxt, msTxt, capTxt]);
  }

  /* ---- 2. Anchor vs scale ---- */
  function shrinkage() {
    const h1 = (D.probes || {}).h1_check || {};
    if (isNum(h1.shrinkage_fraction)) return h1.shrinkage_fraction;
    const nS = est(rmstOf(NATIVE, "Model-S")), nL = est(rmstOf(NATIVE, "Model-L"));
    const uS = est(rmstOf("unanchored", "Model-S")), uL = est(rmstOf("unanchored", "Model-L"));
    if (![nS, nL, uS, uL].every(isNum) || Math.abs(nL - nS) < 1e-9) return null;
    return (nL - nS - (uL - uS)) / (nL - nS);
  }
  function anchor() {
    const S = "Model-S", L = "Model-L";
    const nat = { S: rmstOf(NATIVE, S), L: rmstOf(NATIVE, L) };
    const un = { S: rmstOf("unanchored", S), L: rmstOf("unanchored", L) };
    if (!C || !nat.L || !un.L || !nat.S || !un.S) return false;
    const nOf = (reg) => { const c = cell(reg, L) || {}; return isNum(c.n_prompts) ? `${c.n_prompts} 个场景` : ""; };
    C.groupedBar($("chart-anchor"), {
      categories: [{ label: "原生配置", sub: nOf(NATIVE) }, { label: "拆掉锚点", sub: nOf("unanchored") }],
      series: [
        { name: short(S), color: color(S), values: [nat.S, un.S] },
        { name: short(L), color: color(L), values: [nat.L, un.L] },
      ],
      height: 280,
      y: { min: 0, max: H },
      valueFormat: f0,
      catLabel: "配置",
      tableTitle: "查看数值表",
      aria: "拆掉锚点前后的平均存活时间",
    });

    const sh = shrinkage();
    let line = "";
    if (isNum(sh)) {
      if (sh >= 0.8) line = `拆掉常驻的首帧和文本前缀，${short(L)} 相对 ${short(S)} 的优势就基本消失了。`;
      else if (sh >= 0.3) line = `拆掉常驻的首帧和文本前缀，${short(L)} 相对 ${short(S)} 的优势缩小了约 ${pct0(sh)}。`;
      else line = `拆掉常驻的首帧和文本前缀后，${short(L)} 相对 ${short(S)} 的优势大部分还在。`;
    }
    setText("anchor-line", line);

    const b1 = (Array.isArray(D.family_b) ? D.family_b : []).find((t) => t && (t.id === "B1" || t.test_id === "B1") &&
      String(t.contrast || "").indexOf(L) >= 0 && t.status === "ok" && isNum(t.diff));
    const b1Txt = b1 && isNum(b1.mean_a) && isNum(b1.mean_b)
      ? `${isNum(b1.n_prompts) ? `在同样的 ${b1.n_prompts} 个场景上配对` : "同一批场景配对"}：${short(L)} 有前缀撑 ${f0(b1.mean_a)} 秒，拆掉后 ${f0(b1.mean_b)} 秒，相差 ${f0(b1.diff)} 秒${ciTxt(b1.ci95) ? `（${ciTxt(b1.ci95)}）` : ""}。`
      : "";

    const h1 = (D.probes || {}).h1_check || {};
    const gapTxt = isNum(h1.native_L_minus_S_s) && isNum(h1.unanchored_L_minus_S_s)
      ? `${short(L)} 比 ${short(S)}：原生多撑 ${f0(h1.native_L_minus_S_s)} 秒，拆掉后${h1.unanchored_L_minus_S_s < 0 ? `反而少 ${f0(-h1.unanchored_L_minus_S_s)}` : `只多 ${f0(h1.unanchored_L_minus_S_s)}`} 秒。`
      : "";

    const stab = cell("stabilized", S);
    let stabTxt = "";
    if (stab && isNum(est(stab.rmst300)) && est(stab.rmst300) > est(nat.L)) {
      stabTxt = `反过来，给 ${short(S)} 加上稳定化配置能撑 ${f0(est(stab.rmst300))} 秒，超过原生的 ${short(L)}（${f0(est(nat.L))} 秒）`;
      stabTxt += isNum(stab.freeze_rate) && stab.freeze_rate >= 0.05 ? `，代价是 ${pct0(stab.freeze_rate)} 的样片画面冻结。` : "。";
    }
    points("anchor-points", [b1Txt, gapTxt, stabTxt]);
  }

  /* ---- 3. Three mechanisms ---- */
  function mech() {
    if (!C) return false;
    const stillRows = CORE.map((m) => ({ m, v: rmstOf("stationary", m), h: horizonOf("stationary", m) }))
      .filter((r) => r.v && isNum(est(r.v)))
      .sort((a, b) => est(b.v) - est(a.v));
    for (const r of stillRows) r.sub = r.h < H - 5 ? `≤ ${f0(r.h)} 秒` : "";
    const d2 = ((p2.d2_revisit_and_memory || {}).d2_model_summaries) || {};
    const revRows = CORE.map((m) => ({ m, v: d2[m] && Array.isArray(d2[m].nmr_ci3) ? d2[m].nmr_ci3 : null }))
      .filter((r) => r.v && isNum(est(r.v)))
      .map((r) => ({ m: r.m, v: [r.v[0], isNum(r.v[1]) ? Math.max(0, r.v[1]) : r.v[1], r.v[2]] }))
      .sort((a, b) => est(b.v) - est(a.v));
    const hasStill = stillRows.length >= 2;
    const hasRev = revRows.length >= 2;
    if (!hasStill && !hasRev) return false;
    if (hasStill) bars("chart-still", stillRows, { name: "相机静止时的平均存活时间", fmt: f0, y: { min: 0, max: H }, aria: "相机静止时各模型的平均存活时间" });
    else hideEl("card-still");
    if (hasRev) bars("chart-revisit", revRows, { name: "回访保真度", fmt: f2, aria: "各模型的回访保真度" });
    else hideEl("card-revisit");

    const sink = p2Rmst("LL2", "Model-M");
    const mem3d = p2Rmst("MG35", "Model-M");
    const frustum = p2Rmst("Model-L-Mem", "Model-L");
    const revTop = hasRev ? revRows[0] : null;
    const revNext = hasRev ? revRows[1] : null;
    const mgLeads = revTop && revTop.m === "MG35" && revNext && est(revTop.v) >= 2 * Math.max(est(revNext.v), 1e-9);

    const clauses = [];
    if (sink) clauses.push(sink.significant_05 === true && sink.diff > 0 ? "训练出来的注意力汇防漂移" : "注意力汇的收益不显著");
    if (mgLeads) clauses.push("3D 空间记忆管回访");
    if (frustum) {
      clauses.push(frustum.significant_05 !== true ? "直接检索历史帧的视锥记忆没有带来存活收益"
        : frustum.diff > 0 ? "视锥记忆延长了存活" : "视锥记忆缩短了存活");
    }
    setText("mech-line", clauses.length ? clauses.join("，") + "。" : "");

    const stillOf = (m) => { const r = stillRows.find((x) => x.m === m); return r ? est(r.v) : null; };
    let sinkTxt = "";
    if (sink) {
      sinkTxt = `${short("LL2")} 比同骨干的 ${short("Model-M")} ${sink.diff > 0 ? "多" : "少"}撑 ${f0(Math.abs(sink.diff))} 秒`;
      sinkTxt += isNum(stillOf("LL2")) && isNum(stillOf("Model-M"))
        ? `；相机静止时仍有 ${f0(stillOf("LL2"))} 秒，${short("Model-M")} 只剩 ${f0(stillOf("Model-M"))} 秒。` : "。";
    }

    let memTxt = "";
    if (mgLeads) {
      const others = revRows.slice(1).map((r) => est(r.v));
      memTxt = `${short("MG35")} 的回访保真度 ${f2(est(revTop.v))}，其余模型在 ${f2(Math.min.apply(null, others))} 到 ${f2(Math.max.apply(null, others))} 之间`;
      const mv = (((p2.exp3_stationary || {}).contrasts) || []).find((c) => c && c.model_a === "MG35" && c.model_b === "MG35" &&
        c.regime_b === "stationary" && isNum(c.rate_a) && isNum(c.rate_b));
      memTxt += mv && mv.rate_b > mv.rate_a ? `；但相机静止时它的崩溃率从 ${pct0(mv.rate_a)} 升到 ${pct0(mv.rate_b)}。` : "。";
    } else if (mem3d) {
      memTxt = `${short("MG35")} 比 ${short("Model-M")} ${mem3d.diff > 0 ? "多" : "少"}撑 ${f0(Math.abs(mem3d.diff))} 秒。`;
    }

    let frTxt = "";
    if (frustum) {
      frTxt = `${short("Model-L-Mem")} 对比不带记忆的 ${short("Model-L")}：存活时间差 ${signed0(frustum.diff)} 秒${ciTxt(frustum.ci95) ? `（${ciTxt(frustum.ci95)}）` : ""}`;
      frTxt += frustum.significant_05 === true ? "。" : "，不显著。";
    }
    points("mech-points", [sinkTxt, memTxt, frTxt]);
  }

  /* ---- 4. Short benchmarks ---- */
  const ranks = (vals) => vals.map((v) => 1 + vals.filter((o) => o > v).length);
  const spearman = (a, b) => {
    const ra = ranks(a), rb = ranks(b), n = a.length;
    const ma = ra.reduce((s, v) => s + v, 0) / n, mb = rb.reduce((s, v) => s + v, 0) / n;
    let num = 0, da = 0, db = 0;
    for (let i = 0; i < n; i++) { num += (ra[i] - ma) * (rb[i] - mb); da += (ra[i] - ma) ** 2; db += (rb[i] - mb) ** 2; }
    return da > 0 && db > 0 ? num / Math.sqrt(da * db) : null;
  };
  function shortBench() {
    const vb = D.vbench && typeof D.vbench === "object" ? D.vbench : {};
    const dims = Array.isArray(vb.dimensions) ? vb.dimensions : [];
    const subj = dims.find((d) => d && d.key === "subject_consistency");
    const dyn = dims.find((d) => d && d.key === "dynamic_degree");
    if (!subj) return false;
    const rows = CORE.map((m) => ({ m, c: subj[m], d: dyn ? dyn[m] : null, t: est(rmstOf(NATIVE, m)) }))
      .filter((r) => isNum(r.c) && isNum(r.t))
      .sort((a, b) => b.c - a.c);
    if (rows.length < 3) return false;
    const rc = ranks(rows.map((r) => r.c)), rt = ranks(rows.map((r) => r.t));
    const maxT = Math.max.apply(null, rows.map((r) => r.t));
    const hasDyn = rows.every((r) => isNum(r.d));

    const box = $("short-table");
    box.textContent = "";
    const table = mk("table", "cmp-table", box);
    const htr = mk("tr", "", mk("thead", "", table));
    mk("th", "", htr, "模型");
    mk("th", "num", htr, "主体一致性（5 秒）");
    if (hasDyn) mk("th", "num col-dyn", htr, "动态度（5 秒）");
    mk("th", "num", htr, "存活时间（5 分钟）");
    const tb = mk("tbody", "", table);
    const barCell = (tr, frac, text, rankNo) => {
      const td = mk("td", "num bar-cell", tr);
      const track = mk("span", "mini-track", td);
      const fill = mk("span", "mini-fill", track);
      fill.style.width = (Math.max(0, Math.min(1, frac)) * 100).toFixed(1) + "%";
      mk("span", "mini-val", td, text);
      mk("span", "mini-rank", td, `第 ${rankNo}`);
    };
    rows.forEach((r, i) => {
      const tr = mk("tr", "", tb);
      const nameTd = mk("td", "", tr);
      keyDot(nameTd, r.m);
      mk("span", "", nameTd, " " + short(r.m));
      barCell(tr, r.c, f3(r.c), rc[i]);
      if (hasDyn) mk("td", "num col-dyn", tr, f2(r.d));
      barCell(tr, r.t / maxT, `${f0(r.t)} 秒`, rt[i]);
    });

    const n = rows.length;
    const worstIdx = rt.indexOf(Math.max.apply(null, rt));
    const worst = rows[worstIdx];
    const rho = spearman(rows.map((r) => r.c), rows.map((r) => r.t));
    let line;
    if (rc[worstIdx] <= Math.ceil(n / 2)) {
      line = `只看 5 秒片段，${short(worst.m)} 的主体一致性排第 ${rc[worstIdx]}；看五分钟存活，它排最后。`;
    } else if (isNum(rho) && rho < 0.5) {
      line = "5 秒评测的排序和五分钟存活的排序对不上。";
    } else {
      line = "在这批模型上，5 秒评测的排序和五分钟存活的排序大体一致。";
    }
    setText("short-line", line);

    const cs = rows.map((r) => r.c), ts = rows.map((r) => r.t);
    const spreadTxt = `${n} 个模型的一致性得分挤在 ${f2(Math.min.apply(null, cs))} 到 ${f2(Math.max.apply(null, cs))} 之间，存活时间却从 ${f0(Math.min.apply(null, ts))} 秒到 ${f0(Math.max.apply(null, ts))} 秒。`;

    const ws = summary(NATIVE)[worst.m] || {};
    const frzTxt = rc[worstIdx] <= Math.ceil(n / 2) && isNum(ws.cif_end_freeze) && ws.cif_end_freeze >= 0.1
      ? `${short(worst.m)} 有 ${pct0(ws.cif_end_freeze)} 的样片是先冻结的；画面不动，一致性分反而高${isNum(worst.d) ? `（动态度只有 ${f2(worst.d)}）` : ""}。`
      : "";

    const vlmObj = D.vlm_arena || {};
    const ovSb = vlmObj.overall_slot_bias && typeof vlmObj.overall_slot_bias === "object" ? vlmObj.overall_slot_bias : null;
    const degC = vlmObj.control_diagnostics && typeof vlmObj.control_diagnostics === "object"
      ? vlmObj.control_diagnostics.degraded_positive_control : null;
    const degFail = Boolean(degC && isNum(degC.clean_win_rate) && degC.clean_win_rate < Math.max(0.80, isNum(degC.gate_threshold) ? degC.gate_threshold : 0.80));
    const sbFail = Boolean(ovSb && (ovSb.slot_bias_gate_passed === false || (isNum(ovSb.slot_bias_rate) && ovSb.slot_bias_rate > 0.30)));
    const vlmFailedGate = Boolean(vlmObj.diagnostic_gate_fail_override === true || sbFail || degFail);
    const elo = vlmObj.overall_elo;
    let vlmTxt = "";
    if (vlmFailedGate) {
      const reasons = [];
      if (sbFail && ovSb && isNum(ovSb.slot_bias_rate)) reasons.push(`位置偏置 ${pct0(ovSb.slot_bias_rate)}`);
      if (degFail && degC && isNum(degC.clean_win_rate)) reasons.push(`退化阳性对照胜率 ${pct0(degC.clean_win_rate)}`);
      const rTxt = reasons.length ? `（${reasons.join("，")}）` : "";
      vlmTxt = `本地视觉语言模型盲评未能通过质量门控${rTxt}，长时分差被严重压缩，仅作诊断存档（详见完整报告）。`;
    } else if (elo && typeof elo === "object") {
      const ev = Object.keys(elo).map((k) => elo[k]).filter(isNum);
      const spread = ev.length >= 2 ? Math.max.apply(null, ev) - Math.min.apply(null, ev) : null;
      if (isNum(spread) && spread <= 15) vlmTxt = `让视觉语言模型盲评同样分不开：${ev.length} 个模型的 Elo 相差不到 ${Math.max(1, Math.ceil(spread))} 分。`;
    }
    points("short-points", [spreadTxt, frzTxt, vlmTxt]);
  }

  /* ---- 5a. Wall: every scene at the same moment ---- */
  function wall() {
    const W = HM.wall && typeof HM.wall === "object" ? HM.wall : {};
    const mods = CORE.filter((m) => W[m] && W[m].img && Array.isArray(W[m].scenes) && W[m].scenes.length &&
      isNum(W[m].frames) && W[m].frames >= 1 && Array.isArray(W[m].cell) && isNum(W[m].cell[0]) && isNum(W[m].cell[1]));
    const modelBox = $("wall-models"), timeBox = $("wall-times"), grid = $("wall-grid"), playBtn = $("wall-play");
    if (!mods.length || !SCENES.length || !modelBox || !timeBox || !grid) return false;
    const sceneById = new Map(SCENES.map((s) => [s.id, s]));
    const st = { m: mods[0], k: Math.min(4, W[mods[0]].frames - 1) };
    let cellsNow = [], timeBtns = [], timer = null;

    const timesOf = (spec) => (Array.isArray(spec.times) && spec.times.length === spec.frames && spec.times.every(isNum) ? spec.times : null);
    const stopPlay = () => {
      if (timer !== null && typeof clearInterval === "function") clearInterval(timer);
      timer = null;
      if (playBtn) playBtn.textContent = "▶ 播放";
    };
    const paint = () => {
      const spec = W[st.m];
      const times = timesOf(spec);
      const t = times ? times[st.k] : null;
      const x = spec.frames > 1 ? ((st.k / (spec.frames - 1)) * 100).toFixed(3) : "0";
      let dead = 0;
      for (const c of cellsNow) {
        c.el.style.backgroundPosition = `${x}% ${c.y}%`;
        const isDead = t !== null && c.info && isNum(c.info.onset) && c.info.onset <= t;
        if (isDead) { c.el.classList.add("dead"); dead++; } else c.el.classList.remove("dead");
        c.el.title = isDead ? `${c.id} · 第 ${f0(c.info.onset)} 秒崩溃` : c.id;
      }
      press(timeBtns, st.k);
      setText("wall-meta", t !== null
        ? `${short(st.m)} · 第 ${f0(t)} 秒：${cellsNow.length} 个场景中 ${dead} 个已经崩溃。`
        : `${short(st.m)} · 第 ${st.k + 1} 个时刻`);
    };
    const build = () => {
      const spec = W[st.m];
      const times = timesOf(spec);
      st.k = Math.min(st.k, spec.frames - 1);
      timeBox.textContent = "";
      timeBtns = [];
      for (let k = 0; k < spec.frames; k++) {
        timeBtns.push(pill(timeBox, times ? `${f0(times[k])} 秒` : `${k + 1}`, () => { stopPlay(); st.k = k; paint(); }));
      }
      grid.textContent = "";
      cellsNow = [];
      const n = spec.scenes.length;
      let curDom = null, row = null;
      spec.scenes.forEach((sid, r) => {
        const sc = sceneById.get(sid);
        const dom = sc ? sc.domain : "";
        if (dom !== curDom || !row) {
          curDom = dom;
          const g = mk("div", "wall-dom", grid);
          mk("div", "wall-dom-name", g, dLabel(dom));
          row = mk("div", "wall-row", g);
        }
        const b = mk("button", "wall-cell", row);
        b.type = "button";
        b.style.backgroundImage = `url("${spec.img}")`;
        b.style.backgroundSize = `${spec.frames * 100}% ${n * 100}%`;
        b.style.aspectRatio = `${spec.cell[0]} / ${spec.cell[1]}`;
        b.setAttribute("aria-label", `${sid}，点击细看这条视频`);
        b.addEventListener("click", () => jumpTo(sid));
        cellsNow.push({ el: b, id: sid, y: n > 1 ? ((r / (n - 1)) * 100).toFixed(3) : "0", info: sc ? sc.by[st.m] : null });
      });
      paint();
    };
    const modelBtns = mods.map((m, i) => pill(modelBox, short(m), () => { stopPlay(); st.m = m; press(modelBtns, i); build(); }));
    press(modelBtns, 0);
    if (playBtn) {
      playBtn.addEventListener("click", () => {
        if (timer !== null) { stopPlay(); return; }
        if (typeof setInterval !== "function") return;
        st.k = 0;
        paint();
        playBtn.textContent = "■ 停止";
        timer = setInterval(() => {
          if (st.k >= W[st.m].frames - 1) { stopPlay(); return; }
          st.k += 1;
          paint();
        }, 1100);
      });
    }
    build();
  }

  /* ---- 5b. One dot per video: when does it collapse ---- */
  /* Vertical offsets that keep dots of radius r from overlapping (xs ascending); falls back to a
   * fixed spread once a spot is fuller than the row is tall. */
  const swarm = (xs, r, maxOff) => {
    const placed = [];
    const d = r * 2 + 0.6;
    return xs.map((x, idx) => {
      const near = placed.filter((p) => x - p.x < d);
      let y = null;
      for (let k = 0; k <= maxOff; k++) {
        const cand = k === 0 ? [0] : [k, -k];
        const ok = cand.find((cy) => near.every((p) => (p.x - x) ** 2 + (p.y - cy) ** 2 >= d * d));
        if (ok !== undefined) { y = ok; break; }
      }
      if (y === null) y = (((idx * 7) % 9) - 4) / 4 * maxOff;
      placed.push({ x, y });
      return y;
    });
  };
  function onsets() {
    const box = $("chart-onsets");
    const rows = rankOrder().map((m) => {
      const vids = SCENES.map((s) => ({ id: s.id, info: s.by[m] })).filter((x) => x.info && x.info.img);
      const dead = vids.filter((x) => isNum(x.info.onset)).sort((a, b) => a.info.onset - b.info.onset);
      const frozen = vids.filter((x) => !isNum(x.info.onset) && (x.info.status === "frozen" || isNum(freezeAt(x.info))));
      const alive = vids.filter((x) => !isNum(x.info.onset) && frozen.indexOf(x) < 0);
      return { m, vids, dead, frozen, alive, h: horizonOf(NATIVE, m) };
    }).filter((r) => r.vids.length);
    if (!box || !rows.length || !rows.some((r) => r.dead.length)) return false;

    const draw = () => {
      box.textContent = "";
      const Wd = Math.max(320, box.clientWidth || 780);
      const narrow = Wd < 560;
      const L = narrow ? 70 : 84, R = narrow ? 76 : 112, T = 24, rowH = 56, B = 30, r = narrow ? 2.6 : 3.4;
      const plotW = Math.max(60, Wd - L - R);
      const Ht = T + rows.length * rowH + B;
      const X = (t) => L + (Math.max(0, Math.min(H, t)) / H) * plotW;
      const svg = sv("svg", { width: Wd, height: Ht, viewBox: `0 0 ${Wd} ${Ht}`, role: "img", "aria-label": "每条视频的崩溃时刻，按模型分行" }, box);
      const tip = mk("div", "home-tip", box);
      const dot = (attrs, cls, fill, label, sceneId) => {
        const c = sv("circle", Object.assign({ class: cls, "aria-label": label }, attrs), svg);
        if (fill) c.style.fill = fill;
        c.addEventListener("mouseenter", () => {
          const cx = parseFloat(c.getAttribute("cx"));
          tip.textContent = label;
          tip.className = "home-tip show" + (cx > Wd - 130 ? " right" : cx < 130 ? " left" : "");
          tip.style.left = cx.toFixed(1) + "px";
          tip.style.top = (parseFloat(c.getAttribute("cy")) - 9).toFixed(1) + "px";
        });
        c.addEventListener("mouseleave", () => { tip.className = "home-tip"; });
        c.addEventListener("click", () => jumpTo(sceneId));
      };
      for (const t of ticksTo(H)) {
        sv("line", { x1: X(t), x2: X(t), y1: T - 4, y2: T + rows.length * rowH, class: "viz-grid" }, svg);
        sv("text", { x: X(t), y: Ht - 10, "text-anchor": "middle", class: "viz-tick" }, svg, narrow ? String(t) : `${t} 秒`);
      }
      sv("text", { x: L + plotW + 12, y: 13, class: "viz-tick" }, svg, "撑满全程");
      rows.forEach((row, ri) => {
        const cy = T + ri * rowH + rowH / 2;
        if (ri > 0) sv("line", { x1: 0, x2: Wd, y1: cy - rowH / 2, y2: cy - rowH / 2, class: "onset-sep" }, svg);
        const key = sv("rect", { x: 0, y: cy - 1.5, width: 12, height: 3, rx: 1.5 }, svg);
        key.style.fill = color(row.m);
        sv("text", { x: 17, y: cy + 4.5, class: narrow ? "onset-name sm" : "onset-name" }, svg, short(row.m));
        if (row.h < H - 5) sv("line", { x1: X(row.h), x2: X(row.h), y1: cy - rowH / 2 + 5, y2: cy + rowH / 2 - 5, class: "onset-cap" }, svg);
        const ys = swarm(row.dead.map((x) => X(x.info.onset)), r, Math.floor(rowH / 2 - r - 3));
        row.dead.forEach((x, i) => {
          dot({ cx: X(x.info.onset).toFixed(1), cy: (cy + ys[i]).toFixed(1), r }, "onset-dot", color(row.m),
            `${short(row.m)} · ${x.id} · 第 ${f0(x.info.onset)} 秒崩溃`, x.id);
        });
        row.frozen.forEach((x, i) => {
          const tf = freezeAt(x.info);
          if (!isNum(tf)) return;
          dot({ cx: X(tf).toFixed(1), cy: (cy + (i % 2 ? 9 : -9)).toFixed(1), r: r + 0.6 }, "onset-dot frozen", "",
            `${short(row.m)} · ${x.id} · 第 ${f0(tf)} 秒冻结`, x.id);
        });
        const perCol = 5, gap = narrow ? 5.4 : 7.6;
        row.alive.forEach((x, i) => {
          dot({
            cx: (L + plotW + 15 + Math.floor(i / perCol) * gap).toFixed(1),
            cy: (cy - ((perCol - 1) * gap) / 2 + (i % perCol) * gap).toFixed(1), r: narrow ? 2.1 : 2.9,
          }, "onset-dot alive", color(row.m), `${short(row.m)} · ${x.id} · 撑满全程`, x.id);
        });
        sv("text", { x: Wd - 2, y: cy + 4, "text-anchor": "end", class: "viz-tick" }, svg, narrow ? String(row.alive.length) : `${row.alive.length} 条`);
      });
    };
    draw();
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      let rt = null, lastW = box.clientWidth;
      window.addEventListener("resize", () => {
        if (box.clientWidth === lastW) return;
        lastW = box.clientWidth;
        if (typeof setTimeout !== "function") { draw(); return; }
        if (rt !== null) clearTimeout(rt);
        rt = setTimeout(draw, 150);
      });
    }

    const parts = ["实心点是崩溃时刻"];
    if (rows.some((r) => r.frozen.some((x) => isNum(freezeAt(x.info))))) parts.push("空心环是画面冻结");
    parts.push("右侧一栏是撑满全程的视频");
    if (rows.some((r) => r.h < H - 5)) parts.push("竖虚线是该模型的生成时长上限");
    setText("onsets-note", parts.join("，") + "。点任意一个点，在下方细看这条视频。");

    const tbox = $("onsets-table");
    if (tbox) {
      tbox.textContent = "";
      const det = mk("details", "viz-table", tbox);
      mk("summary", "", det, "查看数值表");
      const table = mk("table", "", mk("div", "viz-table-wrap", det));
      const htr = mk("tr", "", mk("thead", "", table));
      for (const hd of ["模型", "视频数", "崩溃", "冻结", "撑满全程", "崩溃时刻中位数"]) mk("th", "", htr, hd);
      const tb = mk("tbody", "", table);
      for (const row of rows) {
        const tr = mk("tr", "", tb);
        mk("td", "", tr, short(row.m));
        const ts = row.dead.map((x) => x.info.onset);
        const med = ts.length ? (ts.length % 2 ? ts[(ts.length - 1) / 2] : (ts[ts.length / 2 - 1] + ts[ts.length / 2]) / 2) : null;
        for (const v of [row.vids.length, row.dead.length, row.frozen.length, row.alive.length]) mk("td", "", tr, String(v));
        mk("td", "", tr, isNum(med) ? `${f0(med)} 秒` : "–");
      }
    }
  }

  /* ---- 5c. One video in detail: per-video trace + filmstrips ---- */
  const TRACE = {
    musiq: { label: "画质", axis: "画质评分（越高越好）", fmt: f0 },
    lab_swd: { label: "色彩漂移", axis: "色彩漂移（越低越好）", fmt: f1, tick: f0 },
  };
  function strips() {
    const domSel = $("hs-domain"), scSel = $("hs-scene"), rowsBox = $("hs-rows");
    if (!SCENES.length || !domSel || !scSel || !rowsBox) return false;
    const ser = HM.series && typeof HM.series === "object" ? HM.series : {};
    const serScenes = ser.scenes && typeof ser.scenes === "object" ? ser.scenes : {};
    const step = isNum(ser.step_s) && ser.step_s > 0 ? ser.step_s : 5;
    const metrics = (Array.isArray(ser.metrics) ? ser.metrics : []).filter((k) => TRACE[k] &&
      Object.keys(serScenes).some((sid) => Object.keys(serScenes[sid] || {}).some((m) => Array.isArray((serScenes[sid][m] || {})[k]))));
    const st = { metric: metrics[0] || null };

    const domains = [...new Set(SCENES.map((s) => s.domain).filter(Boolean))].sort();
    const addOpt = (sel, value, text) => { const o = mk("option", "", sel, text); o.value = value; };
    addOpt(domSel, "all", "全部领域");
    for (const d of domains) addOpt(domSel, d, dLabel(d));
    domSel.value = "all";

    const renderTrace = (item) => {
      const box = $("chart-trace");
      if (!box) return;
      const tr = serScenes[item.id] || {};
      const series = st.metric && C ? CORE.filter((m) => item.by[m] && tr[m] && Array.isArray(tr[m][st.metric])).map((m) => ({
        name: short(m), color: color(m),
        points: tr[m][st.metric].map((v, i) => [(i + 0.5) * step, v]).filter((p) => isNum(p[1]) && p[0] <= H),
      })).filter((s) => s.points.length >= 2) : [];
      if (!series.length) { box.textContent = ""; box.classList.add("is-hidden"); return; }
      box.classList.remove("is-hidden");
      C.line(box, {
        height: 230,
        legend: true,
        x: { min: 0, max: H, ticks: ticksTo(H), tableLabel: "秒" },
        y: { label: TRACE[st.metric].axis, format: TRACE[st.metric].fmt, tickFormat: TRACE[st.metric].tick || TRACE[st.metric].fmt },
        series,
        showCI: false,
        tipX: (t) => `第 ${Math.round(t)} 秒前后`,
        tableStep: 6,
        aria: `这条视频上各模型的${TRACE[st.metric].label}随时间的变化`,
      });
    };
    const renderRows = () => {
      const item = SCENES.find((s) => s.id === scSel.value) || SCENES[0];
      const cap = item.caption ? (item.caption.length > 150 ? item.caption.slice(0, 150) + "…" : item.caption) : "";
      const pr = $("hs-prompt");
      if (pr) {
        pr.textContent = `相机：${motion(item.trajectory)}${cap ? ` · 场景描述：${cap}` : ""}`;
        pr.title = item.caption || "";
      }
      renderTrace(item);
      stripRows(rowsBox, item.id, CORE.map((m) => ({ m, info: item.by[m] })));
    };
    const fillScenes = (wantId) => {
      const list = SCENES.filter((s) => domSel.value === "all" || s.domain === domSel.value);
      scSel.textContent = "";
      for (const s of list) addOpt(scSel, s.id, s.id);
      scSel.value = wantId && list.some((s) => s.id === wantId) ? wantId : (list.length ? list[0].id : "");
      renderRows();
    };
    domSel.addEventListener("change", () => fillScenes());
    scSel.addEventListener("change", renderRows);

    const wrap = $("hs-metric-wrap"), mbox = $("hs-metric");
    if (metrics.length > 1 && wrap && mbox) {
      const btns = metrics.map((k, i) => pill(mbox, TRACE[k].label, () => { st.metric = k; press(btns, i); renderRows(); }));
      press(btns, 0);
      wrap.classList.remove("is-hidden");
    }
    fillScenes();

    viewer = {
      select: (id) => {
        if (!SCENES.some((s) => s.id === id)) return;
        domSel.value = "all";
        fillScenes(id);
        const el = $("strips");
        if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ behavior: "smooth", block: "start" });
      },
    };

    const lb = $("lightbox");
    if (lb) {
      const close = () => lb.classList.remove("open");
      if ($("lb-close")) $("lb-close").addEventListener("click", close);
      lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    }
  }

  /* ---- 5d. What collapse looks like ---- */
  const FAIL = {
    monochrome_sat: ["单色饱和", "整幅画面染成同一种鲜艳的颜色"],
    clip_glitch: ["结构崩坏", "内容碎成杂乱的形状和纹理"],
    flat_haze: ["灰雾泛平", "细节消失，只剩一片平的色块或雾"],
    banding_stripes: ["条纹伪影", "只剩横向或纵向的条纹"],
    black_crush: ["黑屏坍缩", "画面塌成全黑"],
    white_blowout: ["过曝洗白", "画面过曝成一片白"],
  };
  function fails() {
    const box = $("fail-table");
    const mods = rankOrder();
    const counts = {}, cands = {};
    for (const s of SCENES) {
      for (const m of mods) {
        const info = s.by[m];
        const fm = info && info.fail_mode;
        if (!fm || fm === "none" || !isNum(info.onset)) continue;
        counts[fm] = counts[fm] || {};
        counts[fm][m] = (counts[fm][m] || 0) + 1;
        const times = Array.isArray(info.strip_times) ? info.strip_times : [];
        const last = times[times.length - 1];
        if (info.img && times.length >= 2 && isNum(last) && info.onset <= last - 30) (cands[fm] = cands[fm] || []).push({ m, s, info });
      }
    }
    const total = (fm) => mods.reduce((a, m) => a + (counts[fm][m] || 0), 0);
    const modes = Object.keys(counts).sort((a, b) => total(b) - total(a));
    if (!box || !modes.length || mods.length < 2) return false;
    const maxCount = Math.max.apply(null, modes.map((fm) => Math.max.apply(null, mods.map((m) => counts[fm][m] || 0))));

    box.textContent = "";
    const table = mk("table", "cmp-table heat fail", box);
    const htr = mk("tr", "", mk("thead", "", table));
    mk("th", "", htr, "类型");
    mk("th", "", htr, "例子：开头 → 结尾");
    for (const m of mods) { const th = mk("th", "num mkey", htr, short(m)); th.style.setProperty("--k", color(m)); }
    const tb = mk("tbody", "", table);
    for (const fm of modes) {
      const tr = mk("tr", "", tb);
      const nameTd = mk("td", "fm-name", tr);
      mk("strong", "", nameTd, (FAIL[fm] || [fm])[0]);
      if (FAIL[fm]) mk("span", "fm-desc", nameTd, FAIL[fm][1]);
      const exTd = mk("td", "fm-ex", tr);
      const best = mods.slice().sort((a, b) => (counts[fm][b] || 0) - (counts[fm][a] || 0));
      const ex = (cands[fm] || []).slice().sort((a, b) => (best.indexOf(a.m) - best.indexOf(b.m)) ||
        ((isNum(b.info.bad_frac) ? b.info.bad_frac : 0) - (isNum(a.info.bad_frac) ? a.info.bad_frac : 0)))[0];
      if (ex) {
        const n = ex.info.strip_times.length;
        const btn = mk("button", "fm-pair", exTd);
        btn.type = "button";
        btn.title = `${short(ex.m)} · ${ex.s.id}`;
        btn.setAttribute("aria-label", `${(FAIL[fm] || [fm])[0]}的例子：${short(ex.m)}，${ex.s.id}，点击细看`);
        [0, n - 1].forEach((k, i) => {
          if (i) mk("span", "fm-arrow", btn, "→");
          spriteCss(mk("span", "fm-crop", btn), stripSrc(ex.info), n, 1, k, 0);
        });
        btn.addEventListener("click", () => jumpTo(ex.s.id));
        mk("span", "fm-src", exTd, short(ex.m));
      } else mk("span", "fm-src", exTd, "–");
      for (const m of mods) {
        const v = counts[fm][m] || 0;
        const td = mk("td", "num heat-cell", tr, v ? String(v) : "·");
        if (v) td.style.background = `rgba(var(--heat-neg), ${((v / maxCount) * 0.42).toFixed(3)})`;
      }
    }
  }

  /* ---- Theme toggle (same storage key as the full report, so the choice carries across pages) ---- */
  function theme() {
    const btn = $("theme-btn");
    if (!btn) return;
    try {
      const saved = typeof localStorage !== "undefined" ? localStorage.getItem("driftbench_theme") : null;
      if (saved === "dark" || saved === "light") document.documentElement.setAttribute("data-theme", saved);
    } catch (_) {}
    const cur = () => document.documentElement.getAttribute("data-theme") ||
      (typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const sync = () => { btn.textContent = cur() === "dark" ? "浅色" : "深色"; };
    sync();
    btn.addEventListener("click", () => {
      const next = cur() === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { if (typeof localStorage !== "undefined") localStorage.setItem("driftbench_theme", next); } catch (_) {}
      sync();
    });
  }

  run("theme", theme);
  run("hero", hero);
  run("models", models);
  run("dataset", dataset);
  run("rank", rank);
  run("anchor", anchor);
  run("anchor-eg", () => example("anchor-eg", [
    { reg: NATIVE, m: "Model-L", sub: "原生" },
    { reg: "unanchored", m: "Model-L", sub: "拆掉锚点" },
    { reg: NATIVE, m: "Model-S", sub: "原生" },
  ]));
  run("mech", mech);
  run("mech-eg", () => example("mech-eg", [
    { reg: "stationary", m: "Model-M", sub: "相机静止" },
    { reg: "stationary", m: "LL2", sub: "相机静止" },
    { reg: "stationary", m: "MG35", sub: "相机静止" },
  ]));
  run("short", shortBench);
  run("wall", wall);
  run("onsets", onsets);
  run("strips", strips);
  run("fails", fails);
  if (["wall", "onsets", "strips", "fails"].every((id) => status.hidden.indexOf(id) >= 0)) hide("videos");
})();
