/* Front page for DriftBench-Unified-300s: one conclusion, four findings, filmstrips.
 * Reads the same window.DATA as the full report (report.html) and draws with window.Charts.
 * Every sentence that carries a number or a verdict is built from the data; a section whose
 * inputs are missing hides itself (and its nav link) instead of showing an empty frame.
 */
(function () {
  "use strict";
  const D = (typeof window !== "undefined" && window.DATA) || {};
  const C = (typeof window !== "undefined" && window.Charts) || null;
  const meta = D.meta || {};
  const status = { rendered: [], hidden: [], errors: [] };
  if (typeof window !== "undefined") window.__homeStatus = status;

  const $ = (id) => document.getElementById(id);
  const isNum = (v) => typeof v === "number" && Number.isFinite(v);
  const est = (v) => (Array.isArray(v) ? v[0] : v);
  const minus = (s) => String(s).replace("-", "−");
  const f0 = (v) => (isNum(v) ? minus(Math.round(v)) : "–");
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
  const slice = (reg) => (((regimes[reg] || {}).domains || {}).all) || {};
  const summary = (reg) => slice(reg).summary || {};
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
  const p2 = D.phase2 && typeof D.phase2 === "object" ? D.phase2 : {};
  const p2Tests = Array.isArray((p2.family_p2_holm || {}).tests) ? p2.family_p2_holm.tests : [];
  const p2Rmst = (a, b, regA, regB) => p2Tests.find((t) => t && t.model_a === a && t.model_b === b &&
    t.regime_a === (regA || NATIVE) && t.regime_b === (regB || NATIVE) &&
    t.endpoint === "rmst_causal_s" && t.status === "ok" && isNum(t.diff)) || null;
  const ciTxt = (ci) => (Array.isArray(ci) && isNum(ci[0]) && isNum(ci[1]) ? `95% 区间 ${f0(ci[0])} 到 ${f0(ci[1])}` : "");

  /* ---- DOM helpers ---- */
  const mk = (tag, cls, parent, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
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
  const hide = (id) => {
    const sec = $(id);
    if (sec) sec.classList.add("is-hidden");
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
    const sm = summary(NATIVE);
    const nModels = CORE.filter((m) => sm[m]).length;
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

  /* ---- 1. Ranking ---- */
  function rank() {
    const sm = summary(NATIVE);
    const rows = CORE.map((m) => ({ m, v: rmstOf(NATIVE, m), h: horizonOf(NATIVE, m), s: sm[m] || {} }))
      .filter((r) => r.v && isNum(est(r.v)))
      .sort((a, b) => est(b.v) - est(a.v));
    if (rows.length < 2 || !C) return false;
    for (const r of rows) r.sub = r.h < H - 5 ? `上限 ${f0(r.h)} 秒` : "";
    bars("chart-rank", rows, { name: "平均存活时间", fmt: f0, y: { min: 0, max: H }, height: 280, aria: "各模型五分钟平均存活时间" });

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

    const withSpec = CORE.filter((m) => sm[m] && (mInfo(m).full_name || mInfo(m).spec));
    const box = $("model-list");
    if (box && withSpec.length) {
      box.textContent = "";
      for (const m of withSpec) {
        const row = mk("div", "model-row", box);
        const nm = mk("div", "model-name", row);
        const key = mk("span", "key", nm);
        key.style.setProperty("--k", color(m));
        mk("span", "", nm, mInfo(m).full_name || short(m));
        if (mInfo(m).spec) mk("div", "model-spec", row, mInfo(m).spec);
      }
      $("models-drawer").classList.remove("is-hidden");
    }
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
    for (const r of stillRows) r.sub = r.h < H - 5 ? `上限 ${f0(r.h)} 秒` : "";
    const d2 = ((p2.d2_revisit_and_memory || {}).d2_model_summaries) || {};
    const revRows = CORE.map((m) => ({ m, v: d2[m] && Array.isArray(d2[m].nmr_ci3) ? d2[m].nmr_ci3 : null }))
      .filter((r) => r.v && isNum(est(r.v)))
      .map((r) => ({ m: r.m, v: [r.v[0], isNum(r.v[1]) ? Math.max(0, r.v[1]) : r.v[1], r.v[2]] }))
      .sort((a, b) => est(b.v) - est(a.v));
    const hasStill = stillRows.length >= 2;
    const hasRev = revRows.length >= 2;
    if (!hasStill && !hasRev) return false;
    if (hasStill) bars("chart-still", stillRows, { name: "相机静止时的平均存活时间", fmt: f0, y: { min: 0, max: H }, aria: "相机静止时各模型的平均存活时间" });
    else $("card-still").classList.add("is-hidden");
    if (hasRev) bars("chart-revisit", revRows, { name: "回访保真度", fmt: f2, aria: "各模型的回访保真度" });
    else $("card-revisit").classList.add("is-hidden");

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
      const key = mk("span", "key", nameTd);
      key.style.setProperty("--k", color(r.m));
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

    const elo = (D.vlm_arena || {}).overall_elo;
    let vlmTxt = "";
    if (elo && typeof elo === "object") {
      const ev = Object.keys(elo).map((k) => elo[k]).filter(isNum);
      const spread = ev.length >= 2 ? Math.max.apply(null, ev) - Math.min.apply(null, ev) : null;
      if (isNum(spread) && spread <= 15) vlmTxt = `让视觉语言模型盲评同样分不开：${ev.length} 个模型的 Elo 相差不到 ${Math.max(1, Math.ceil(spread))} 分。`;
    }
    points("short-points", [spreadTxt, frzTxt, vlmTxt]);
  }

  /* ---- 5. Filmstrips ---- */
  const DOMAIN_LABELS = {
    D1: "D1 · 静态建筑与自然", D2: "D2 · 3D 探索与回访", D3: "D3 · 多物体物理与流体", D4: "D4 · 人物动物与关节动作",
    D5: "D5 · 城市驾驶与机器人", D6: "D6 · 极端光照与细纹理", D7: "D7 · 多事件与光照切换",
  };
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
    if (info.status === "frozen" || isNum(info.freeze_onset)) return { tag: isNum(info.freeze_onset) ? `冻结 · ${f0(info.freeze_onset)} 秒` : "画面冻结", cls: "warn" };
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
  function strips() {
    const all = (Array.isArray(D.strips) ? D.strips : []).filter((s) => s && s.id && s.regimes && s.regimes[NATIVE] &&
      CORE.some((m) => s.regimes[NATIVE][m] && s.regimes[NATIVE][m].img));
    const domSel = $("hs-domain"), scSel = $("hs-scene"), rowsBox = $("hs-rows");
    if (!all.length || !domSel || !scSel || !rowsBox) return false;

    const domains = [...new Set(all.map((s) => s.domain).filter(Boolean))].sort();
    const addOpt = (sel, value, text) => { const o = mk("option", "", sel, text); o.value = value; };
    addOpt(domSel, "all", "全部领域");
    for (const d of domains) addOpt(domSel, d, DOMAIN_LABELS[d] || d);
    domSel.value = "all";

    const renderRows = () => {
      const item = all.find((s) => s.id === scSel.value) || all[0];
      rowsBox.textContent = "";
      let prevTimes = "";
      for (const m of CORE) {
        const info = item.regimes[NATIVE][m];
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
        const k = mk("span", "key", head);
        k.style.setProperty("--k", color(m));
        mk("span", "", head, short(m));
        const st = stripStatus(info);
        mk("span", `tag ${st.cls}`, mk("div", "lab-badges", lab), st.tag);

        const sw = mk("div", "strip-wrap", row);
        const src = String(info.img).indexOf("img/") === 0 ? info.img : "img/" + info.img;
        const title = `${item.id} · ${short(m)}`;
        const img = mk("img", "", sw);
        img.loading = "lazy";
        img.alt = `${item.id} ${short(m)} 8 帧样片`;
        img.src = src;
        const maxT = Math.max(isNum(info.horizon_s) ? info.horizon_s : H, times.length ? times[times.length - 1] : 0);
        const pin = (t, cls, label) => {
          const p = mk("div", `onset-pin${cls}`, sw);
          p.style.left = (timeToFrac(t, times, maxT) * 100).toFixed(2) + "%";
          p.setAttribute("data-label", label);
        };
        if (isNum(info.onset) && info.onset <= maxT) pin(info.onset, "", `${f0(info.onset)} 秒`);
        if (isNum(info.freeze_onset) && info.freeze_onset <= maxT) pin(info.freeze_onset, " freeze", `冻结 ${f0(info.freeze_onset)} 秒`);
        sw.setAttribute("tabindex", "0");
        sw.setAttribute("role", "button");
        sw.setAttribute("aria-label", `放大查看 ${title} 样片`);
        sw.addEventListener("click", () => openLightbox(src, title));
        sw.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(src, title); }
        });
      }
    };
    const fillScenes = () => {
      const list = all.filter((s) => domSel.value === "all" || s.domain === domSel.value);
      scSel.textContent = "";
      for (const s of list) addOpt(scSel, s.id, s.id);
      scSel.value = list.length ? list[0].id : "";
      renderRows();
    };
    domSel.addEventListener("change", fillScenes);
    scSel.addEventListener("change", renderRows);
    fillScenes();

    const lb = $("lightbox");
    if (lb) {
      const close = () => lb.classList.remove("open");
      if ($("lb-close")) $("lb-close").addEventListener("click", close);
      lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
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
  run("rank", rank);
  run("anchor", anchor);
  run("mech", mech);
  run("short", shortBench);
  run("strips", strips);
})();
