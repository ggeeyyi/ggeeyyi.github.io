/* Reactive page controller for DriftBench-Unified-300s (site_v2_unified).
 * Consumes window.DATA built by build_unified_site.py and window.Charts from charts.js.
 */
(function () {
  "use strict";
  const D = window.DATA || {};
  const C = window.Charts;
  window.__SITE_ERRORS = [];
  const $ = (id) => document.getElementById(id);
  const isNum = (v) => typeof v === "number" && Number.isFinite(v);
  const esc = (s) =>
    String(s === undefined || s === null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  const pct = (v) => (isNum(v) ? (v * 100).toFixed(1) + "%" : "–");
  const pct0 = (v) => (isNum(v) ? Math.round(v * 100) + "%" : "–");
  const f1 = (v) => (isNum(v) ? v.toFixed(1) : "–");
  const f2 = (v) => (isNum(v) ? v.toFixed(2) : "–");
  const f3 = (v) => (isNum(v) ? v.toFixed(3) : "–");
  const signed = (v, fn) => (!isNum(v) ? "–" : (v > 0 ? "+" : "") + (fn || f2)(v));
  const fp = (p) => (!isNum(p) ? "–" : p <= 0 ? "<1e-6" : p < 1e-4 ? p.toExponential(1) : p.toFixed(4));
  const ciVal = (arr) => (Array.isArray(arr) ? arr[0] : arr);
  const ciStr = (arr, fn) => {
    const f = fn || f2;
    if (!Array.isArray(arr) || !isNum(arr[0])) return "";
    return isNum(arr[1]) && isNum(arr[2]) ? `[${f(arr[1])}, ${f(arr[2])}]` : "";
  };
  const fmtKmMed = (str) => {
    if (!str || String(str).trim() === "–" || String(str).trim() === "-") return "–";
    const s = String(str).trim();
    return /s$/i.test(s) ? s : `${s} s`;
  };
  const fmtSig2 = (v) => {
    if (!isNum(v)) return "–";
    if (Math.abs(v) < 1e-9) return "0";
    const a = Math.abs(v);
    const d = a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : a >= 0.1 ? 2 : 3;
    const s = v.toFixed(d);
    return Number(s) === 0 ? "0" : s.replace("-", "\u2212");
  };

  function safeHref(url) {
    if (typeof url !== "string") return "";
    const u = url.trim();
    if (!u) return "";
    if (u.startsWith("#") || u.startsWith("https://") || u.startsWith("http://")) return u;
    return "";
  }

  function horizonTicks(h) {
    if (!isNum(h) || h <= 0) return null;
    if (h === 60) return [0, 15, 30, 45, 60];
    if (h === 240) return [0, 60, 120, 180, 240];
    if (h === 300) return [0, 60, 120, 180, 240, 300];
    return [0, Math.round(h * 0.25), Math.round(h * 0.5), Math.round(h * 0.75), Math.round(h)];
  }

  function secAxis(h, label) {
    return {
      min: 0,
      max: h,
      ticks: horizonTicks(h),
      label: label || undefined,
      tickFormat: (v) => String(Math.round(v)),
      format: (v) => f1(v) + " s",
    };
  }

  /* 1-line data-bound takeaway above a chart container (no new IDs; safe no-op on stub DOM) */
  function setTakeaway(chartId, text) {
    const el = $(chartId);
    if (!el || !el.parentNode || typeof el.parentNode.insertBefore !== "function") return;
    let t = typeof el.parentNode.querySelector === "function"
      ? el.parentNode.querySelector(`.viz-takeaway[data-for="${chartId}"]`)
      : null;
    if (!text) {
      if (t && typeof t.remove === "function") t.remove();
      return;
    }
    if (!t) {
      t = document.createElement("p");
      t.className = "viz-takeaway";
      if (t.dataset) t.dataset.for = chartId;
      t.setAttribute("data-for", chartId);
      el.parentNode.insertBefore(t, el);
    }
    t.textContent = text;
  }

  /* Single canonical p-value provenance resolver (never mislabels raw/null p as p_Holm!) */
  function resolvePVal(row) {
    if (!row || typeof row !== "object") {
      return { p: null, kind: "p", short: "p", adjusted: false, sig: false, alpha: 0.05 };
    }
    const alpha = isNum(row.alpha) && row.alpha > 0 && row.alpha < 1 ? row.alpha : 0.05;
    if (isNum(row.p_holm)) {
      const hasFlag = row.significant_05 !== undefined && row.significant_05 !== null;
      const sig = hasFlag ? Boolean(row.significant_05) && row.p_holm < alpha : row.p_holm < alpha;
      return { p: row.p_holm, kind: "p_Holm", short: "p_H", adjusted: true, sig, alpha };
    }
    if (isNum(row.q_fdr)) {
      const hasFdr = row.significant_fdr_05 !== undefined && row.significant_fdr_05 !== null;
      const hasSig = row.significant_05 !== undefined && row.significant_05 !== null;
      const sig = hasFdr
        ? Boolean(row.significant_fdr_05) && row.q_fdr < alpha
        : (hasSig ? Boolean(row.significant_05) && row.q_fdr < alpha : row.q_fdr < alpha);
      return { p: row.q_fdr, kind: "q_FDR", short: "q", adjusted: true, sig, alpha };
    }
    if (isNum(row.p_perm)) {
      return { p: row.p_perm, kind: "p_perm (未校正)", short: "p_perm", adjusted: false, sig: false, alpha };
    }
    if (isNum(row.p_raw)) {
      return { p: row.p_raw, kind: "p_raw (未校正)", short: "p_raw", adjusted: false, sig: false, alpha };
    }
    if (isNum(row.p)) {
      return { p: row.p, kind: "p_raw (未校正)", short: "p_raw", adjusted: false, sig: false, alpha };
    }
    if (isNum(row.p_value)) {
      return { p: row.p_value, kind: "p_raw (未校正)", short: "p_raw", adjusted: false, sig: false, alpha };
    }
    return { p: null, kind: "描述性", short: "p", adjusted: false, sig: false, alpha };
  }

  /* Unified 5-state Holm/FDR verdict engine (pending / degenerate / underpowered / significant / ns).
   * Whitelists status, evaluates design power strictly BEFORE sig, and fails closed on missing n / unknown modality! */
  const OK_VERDICT_STATUSES = new Set(["", "ok"]);
  function computeVerdict(row, defaultFamilySize) {
    const pv = resolvePVal(row);
    const st = row && typeof row.status === "string" ? row.status.trim() : "";
    const isPage = Boolean(row && row.test_type === "pages_L");
    const isDegen = st === "insufficient_data_or_constant";
    const isUnknownSt = st !== "" && !OK_VERDICT_STATUSES.has(st) && !isDegen;
    const isPend = !row || isUnknownSt || (!isDegen && ((!isPage && !isNum(row.diff)) || (isPage && !isNum(row.L_stat))));
    const n = row ? (isNum(row.n_paired) ? row.n_paired : row.n_prompts) : null;
    const missingN = !isNum(n) || n <= 0;
    const m = Math.max(
      row && isNum(row.family_size) ? row.family_size : 0,
      row && isNum(row.family_size_prereg) ? row.family_size_prereg : 0,
      defaultFamilySize || 1
    );

    const modGate = row && typeof row.modality_gate === "string" ? row.modality_gate : (row && row.cross_modality ? "cross" : null);
    const minDesignTooSmall = !isPage && !missingN && n < 6;
    const firstStepUnpowered = !isPage && !missingN && (2 / Math.pow(2, n) > pv.alpha / m);
    const pageTooSmall = isPage && !missingN && (n < 3 || (1 / Math.pow(6, n) > pv.alpha / m));
    const flagUnder = Boolean(row && row.underpowered);
    const flagDesc = Boolean(row && row.descriptive_only);
    const holmUnachievable = Boolean(row && (row.holm_achievable_prereg === false || row.holm_achievable_nonzero === false));

    const designLowPower = missingN || minDesignTooSmall || firstStepUnpowered || pageTooSmall || flagUnder || holmUnachievable;
    const underpowered = !isPend && !isDegen && (designLowPower || flagDesc);
    const sig = !isPend && !isDegen && !underpowered && !modGate && pv.adjusted && pv.sig;

    let stateKind = "ns";
    let badgeHtml = '<span class="tag ns">不显著</span>';
    if (isPend) {
      stateKind = "pending";
      const pendLbl = st === "awaiting_revisit_nmr"
        ? "待测 · 回访记忆"
        : st === "awaiting_vlm_arena"
        ? "待测 · VLM 盲评"
        : (st === "awaiting_data" || st === "missing_data" || st === "")
        ? "待补数据"
        : "待核验";
      const titleAttr = st && st !== "awaiting_data" && st !== "missing_data" ? ` title="${esc(st)}"` : "";
      badgeHtml = `<span class="tag neutral"${titleAttr}>${esc(pendLbl)}</span>`;
    } else if (isDegen) {
      stateKind = "degenerate";
      badgeHtml = '<span class="tag neutral">样本不足或特征常量</span>';
    } else if (modGate === "unknown") {
      stateKind = "underpowered";
      badgeHtml = '<span class="tag warn">模态未知 · 仅描述</span>';
    } else if (modGate === "conflict") {
      stateKind = "underpowered";
      badgeHtml = '<span class="tag warn">模态冲突 · 仅描述</span>';
    } else if (modGate === "cross") {
      stateKind = "underpowered";
      badgeHtml = '<span class="tag warn">跨模态 · 仅描述</span>';
    } else if (underpowered) {
      stateKind = "underpowered";
      const lbl = missingN
        ? "缺样本数 · 仅描述"
        : (!designLowPower && flagDesc)
        ? "仅描述（预设）"
        : (minDesignTooSmall || pageTooSmall || firstStepUnpowered || flagUnder || (row && row.holm_achievable_prereg === false))
        ? `仅描述 · n=${n}`
        : `仅描述 · 低非零对 (n=${n})`;
      badgeHtml = `<span class="tag warn">${esc(lbl)}</span>`;
    } else if (sig) {
      stateKind = "significant";
      badgeHtml = `<span class="tag sig">显著 · ${esc(pv.short)}&lt;${esc(pv.alpha)}</span>`;
    } else if (!pv.adjusted) {
      stateKind = "ns";
      badgeHtml = isNum(pv.p) && pv.p < pv.alpha
        ? `<span class="tag warn">未校正 p&lt;${esc(pv.alpha)}</span>`
        : '<span class="tag neutral">未校正</span>';
    }
    return { pv, state: stateKind, isMiss: isPend || isDegen, isDegen, underpowered: underpowered || Boolean(modGate), sig, familySize: m, badgeHtml };
  }

  /* Isolated per-section renderer: logs + shows visible error box without killing sibling sections */
  function safeRender(name, fn, errorContainerId) {
    try {
      fn();
    } catch (err) {
      window.__SITE_ERRORS.push({ section: name, message: String(err && err.message ? err.message : err) });
      if (typeof console !== "undefined" && console.error) {
        console.error(`[site_v2_unified] ${name} failed:`, err);
      }
      const box = errorContainerId ? $(errorContainerId) : null;
      if (box) {
        box.innerHTML = `<div class="viz-empty">模块渲染异常（${esc(name)}）</div>`;
      }
    }
  }

  const MODEL_ORDER = ["Model-S", "Model-S-T2V", "Model-M", "Model-M-C2", "Model-M-Sink3", "Model-L", "Model-L-Mem", "LL2", "MG35"];
  const orderModels = (keys) => {
    const arr = [...new Set(keys || [])];
    return MODEL_ORDER.filter((m) => arr.includes(m)).concat(arr.filter((m) => !MODEL_ORDER.includes(m)));
  };

  const MODEL_META = {
    "Model-S": { label: "Model-S", short: "Model-S", color: "var(--c-s)", dash: false },
    "Model-S-T2V": { label: "Model-S (T2V)", short: "S-T2V", color: "var(--c-st2v)", dash: true, noCameraInput: true },
    "Model-M": { label: "Model-M", short: "Model-M", color: "var(--c-m)", dash: false },
    "Model-M-C2": { label: "Model-M (C2)", short: "Model-M-C2", color: "var(--c-mc2)", dash: true },
    "Model-M-Sink3": { label: "Model-M (Sink3)", short: "Model-M-Sink3", color: "var(--c-msink, var(--c-warn))", dash: false },
    "Model-L": { label: "Model-L", short: "Model-L", color: "var(--c-l)", dash: false },
    "Model-L-Mem": { label: "Model-L-Mem", short: "Model-L-Mem", color: "var(--c-lmem)", dash: false },
    "MG35": { label: "MG35", short: "MG35", color: "var(--c-mg35)", dash: false },
    "LL2": { label: "LL2", short: "LL2", color: "var(--c-ll2)", dash: true, noCameraInput: true },
  };
  const mMeta = (m) => (m && MODEL_META[m]) || { label: String(m || "–"), short: String(m || "–"), color: "var(--c-gt)", dash: false };
  const isNoCameraModel = (m) => Boolean(m && MODEL_META[m] && MODEL_META[m].noCameraInput);

  /* Single-pass alternation regex with replacer function: zero partial matches, zero chaining, zero $& injection */
  const REMAP_TOKEN_RE = /(^|[^A-Za-z0-9_-])(Model-S\/M|Model-L-Mem|Model-M-Sink3|Model-M-C2|Model-S-T2V|Model-S|Model-M|Model-L|MG35|LL2)(?![A-Za-z0-9_-])/g;
  function remapText(str) {
    if (str === undefined || str === null) return "";
    const out = String(str);
    if (!D.display_labels || typeof D.display_labels !== "object") return out;
    return out.replace(REMAP_TOKEN_RE, (_m, lead, tok) => {
      if (tok === "Model-S/M") return `${lead}${mMeta("Model-S").short}/${mMeta("Model-M").short}`;
      return `${lead}${mMeta(tok).short}`;
    });
  }
  const T = (s) => remapText(s === undefined || s === null ? "" : String(s));

  function initDisplayLabels() {
    const dl = D.display_labels;
    if (!dl || typeof dl !== "object") return;
    for (const m of MODEL_ORDER) {
      const ov = dl[m];
      if (!ov || typeof ov !== "object") continue;
      const cur = MODEL_META[m];
      if (ov.label) cur.label = String(ov.label);
      if (ov.short) cur.short = String(ov.short);
      if (ov.full_name) cur.full_name = String(ov.full_name);
      if (ov.spec) cur.spec = String(ov.spec);
      if (ov.desc) cur.desc = String(ov.desc);
      const card = $("model-card-" + m);
      if (card) {
        const nm = card.querySelector(".m-name");
        const sp = card.querySelector(".spec");
        const p = card.querySelector("p");
        if (nm && (ov.full_name || ov.label)) nm.textContent = ov.full_name || ov.label;
        if (sp && ov.spec) sp.textContent = ov.spec;
        if (p && ov.desc) p.textContent = ov.desc;
      }
    }
    const hmBox = $("ctrl-heat-mode");
    if (hmBox) {
      for (const b of hmBox.children) {
        const hm = b.dataset && b.dataset.hmode;
        if (hm === "Model-L") b.textContent = mMeta("Model-L").short;
        else if (hm === "Model-M") b.textContent = mMeta("Model-M").short;
        else if (hm === "Model-S") b.textContent = mMeta("Model-S").short;
        else if (hm === "L-S") b.textContent = `${mMeta("Model-L").short} − ${mMeta("Model-S").short}`;
        else if (hm === "L-M") b.textContent = `${mMeta("Model-L").short} − ${mMeta("Model-M").short}`;
      }
    }
    const dcBox = $("ctrl-dom-contrast");
    if (dcBox) {
      for (const b of dcBox.children) {
        const dc = b.dataset && b.dataset.dfc;
        if (dc === "Model-L - Model-S") b.textContent = `${mMeta("Model-L").short} − ${mMeta("Model-S").short}`;
        else if (dc === "Model-L - Model-M") b.textContent = `${mMeta("Model-L").short} − ${mMeta("Model-M").short}`;
        else if (dc === "Model-M - Model-S") b.textContent = `${mMeta("Model-M").short} − ${mMeta("Model-S").short}`;
      }
    }
    if (dl.page_title && typeof document !== "undefined") {
      try { document.title = String(dl.page_title); } catch (_) {}
    }
    if (dl.hero_title && typeof document.querySelector === "function") {
      const h1 = document.querySelector("header.hero h1");
      if (h1) h1.textContent = String(dl.hero_title);
    }
    if (dl.hero_lede && typeof document.querySelector === "function") {
      const lede = document.querySelector("header.hero .lede");
      if (lede) lede.textContent = String(dl.hero_lede);
    }
    const c1 = $("c1-callout");
    if (c1) {
      const p = c1.querySelector("p");
      const tgt = p || c1;
      tgt.innerHTML = `原生部署中 ${esc(mMeta("Model-L").short)} 内置<strong>常驻首帧+文本前缀</strong>，而 ${esc(mMeta("Model-S").short)}/${esc(mMeta("Model-M").short)} 默认无常驻锚点。本节将三者放入对齐的<strong>无锚点滑动窗口</strong>（检验纯参数规模），并列对比<strong>各尺度最优稳定上限</strong>与<strong>静止相机 <code>c2w = I</code> 对照</strong>。`;
    }
    const remapTextPreserveChildren = (node) => {
      if (!node) return;
      if (node.childNodes && node.childNodes.length) {
        for (const cn of [...node.childNodes]) {
          if (cn.nodeType === 3 && cn.nodeValue) cn.nodeValue = T(cn.nodeValue);
          else if (cn.nodeType === 1) remapTextPreserveChildren(cn);
        }
      } else if (node.textContent) {
        node.textContent = T(node.textContent);
      }
    };
    for (const id of ["title-prefix-split", "p2-lede", "p2-h3-ablation", "title-p2-frustum", "p2-expl-cross-sub", "p2-d2-sub"]) {
      remapTextPreserveChildren($(id));
    }
    if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
      for (const hint of document.querySelectorAll("details.tech-drawer > summary .td-hint")) {
        if (hint && hint.textContent) hint.textContent = T(hint.textContent);
      }
    }
  }

  const REGIME_LABELS = {
    native_i2v: { name: "Exp 1 · 原生多域 (I2V)", short: "原生多域", desc: "三个尺度在各自原生部署形态下的主基准对比（10 s 有限窗口截断不变判据，场景聚类检验）。", group: "native" },
    native_t2v: { name: "模态对照 · Model-S (T2V)", short: "T2V 对照", desc: "Model-S 文本驱动（无首帧 I2V）对照队列，核验 I2V 与 T2V 模态差异。", group: "other" },
    native: { name: "Exp 1 · 原生多域 (I2V)", short: "原生多域", desc: "三个尺度在各自原生部署形态下的主基准对比。", group: "native" },
    scale_unanchored: { name: "Exp 2a · 无锚点对齐", short: "去前缀", desc: "剥离 Model-L 常驻前缀并对齐滑动相对位置窗口，隔离纯参数规模效应。", group: "unanchored" },
    unanchored: { name: "Exp 2a · 无锚点对齐（去前缀隔离）", short: "去前缀", desc: "剥离 Model-L 常驻前缀并与同场景无锚点 Model-S/M 对齐，直接量化常驻前缀混杂（Confound C1）。", group: "unanchored" },
    exp2_unanchored: { name: "Exp 2a · 无锚点对齐", short: "去前缀", desc: "剥离 Model-L 常驻前缀并对齐滑动相对位置窗口。", group: "unanchored" },
    r20_native_check: { name: "配对子集 · Model-L 原生前缀核验", short: "原生核验", desc: "与去前缀实验严格配对的 Model-L 原生常驻前缀复验对照组。", group: "stabilized" },
    stabilized_ceiling: { name: "Exp 2a · 稳定上限（各尺度最优防漂）", short: "稳定上限", desc: "各尺度启用已知非冻结稳态方案（展示各尺度工程上限）。", group: "stabilized" },
    stabilized: { name: "Exp 2a · 稳定上限（各尺度最优防漂）", short: "稳定上限", desc: "各尺度启用已知非冻结稳态方案。", group: "stabilized" },
    exp2_stabilized: { name: "Exp 2a · 稳定上限", short: "稳定上限", desc: "各尺度启用已知非冻结稳态方案。", group: "stabilized" },
    onlyimg_from6: { name: "Exp 2b · 仅首帧图像前缀", short: "仅首帧前缀", desc: "Model-L 仅保留首帧图像前缀（剥离文本与音频前缀），分离视觉盆地深度贡献。", group: "other" },
    noimg_from6: { name: "Exp 2b · 仅文本+音频前缀", short: "仅文本前缀", desc: "Model-L 仅保留文本与音频前缀（剥离首帧图像），分离崩溃后自恢复与色彩稳定贡献。", group: "other" },
    plain_sink3: { name: "Exp 2c · 纯注意力汇 (Sink3)", short: "纯汇 Sink3", desc: "Model-M 仅开启三帧纯注意力汇（不含 C2 分布重整稳定化），作为原生滑窗与完整稳定化的中间对照。", group: "other" },
    stationary_id: { name: "Exp 3 · 静止相机 (c2w=I)", short: "静止相机", desc: "配对静止相机对照（零位移/零旋转），消除相机控制不对称与穿墙混杂。", group: "stationary" },
    stationary: { name: "Exp 3 · 静止相机 (c2w=I)", short: "静止相机", desc: "配对静止相机对照（零位移/零旋转）。", group: "stationary" },
    exp3_static: { name: "Exp 3 · 静止相机 (c2w=I)", short: "静止相机", desc: "配对静止相机对照（零位移/零旋转）。", group: "stationary" },
    "vel_x0.5": { name: "Exp 4B · 0.5× 慢速斜坡", short: "0.5× 慢速", desc: "低相机运动速率（0.5×）斜坡对照，与 2.0× 联合检验速率诱导漂移与停滞陷阱。", group: "other" },
    "vel_x2.0": { name: "Exp 4B · 2.0× 快速斜坡", short: "2.0× 快速", desc: "高相机运动速率（2.0×）斜坡对照，检验等弧长条件下的速率诱导误差放大。", group: "other" },
    pilot_60s: { name: "先导实测 · 60 s 全轴评测", short: "先导 60 s", desc: "短时长实测队列（匹配物理 Δt=0.125 s），完整输出全轴时间曲线与 8 帧样片。", group: "pilot" },
    pilot_240s: { name: "先导实测 · 240 s 全轴评测", short: "先导 240 s", desc: "长时长实测队列，完整输出全轴时间曲线与 8 帧样片。", group: "pilot" },
    legacy_v3: { name: "Exp 0 · 历史基线复评", short: "历史基线", desc: "使用统一 DriftBench-300 + 官方 GPU VBench 复评历史基线队列。", group: "legacy" },
    default: { name: "默认实验条件", short: "默认条件", desc: "统一长程基准汇总。", group: "native" },
  };
  const rLabel = (r) => T(REGIME_LABELS[r] ? REGIME_LABELS[r].name : r);
  const rShort = (r) => T(REGIME_LABELS[r] ? REGIME_LABELS[r].short : r);
  const rDesc = (r) => T(REGIME_LABELS[r] ? REGIME_LABELS[r].desc : "");
  const rGroup = (r) => (REGIME_LABELS[r] ? REGIME_LABELS[r].group : "other");
  const isStationaryRegime = (r) => rGroup(r) === "stationary";
  const staticCaveatText = (m, reg) => (isNoCameraModel(m) && isStationaryRegime(reg)) ? "无 c2w 相机输入（文本静态构图对照）" : "";
  const staticCaveatBadge = (m, reg) => {
    const txt = staticCaveatText(m, reg);
    return txt ? ` <span class="tag neutral">${esc(txt)}</span>` : "";
  };
  function parseSeedInts(arr) {
    if (!Array.isArray(arr)) return [];
    const out = [];
    for (const v of arr) {
      if (typeof v === "boolean" || v === null || v === undefined || v === "") continue;
      const n = typeof v === "number" ? v : Number(String(v).trim());
      if (Number.isInteger(n) && n >= 0 && !out.includes(n)) out.push(n);
    }
    return out;
  }
  function getKnownSeeds() {
    const mSeeds = parseSeedInts(D.meta && D.meta.seeds);
    if (mSeeds.length) return mSeeds;
    const p2 = D.phase2 && typeof D.phase2 === "object" ? D.phase2 : null;
    const w3Seeds = parseSeedInts(p2 && p2.family_p2_w3_holm && p2.family_p2_w3_holm.target_seeds);
    if (w3Seeds.length) return w3Seeds;
    const p2Seeds = parseSeedInts(p2 && p2.target_seeds);
    if (p2Seeds.length) return p2Seeds;
    return parseSeedInts(p2 && p2.target_seed !== undefined ? [p2.target_seed] : []);
  }

  const DOMAIN_LABELS = {
    all: "全部领域 (All)",
    D1: "D1 · 静态建筑与自然",
    D2: "D2 · 3D 探索与回访",
    D3: "D3 · 多物体物理与流体",
    D4: "D4 · 人物动物与关节动作",
    D5: "D5 · 城市驾驶与机器人",
    D6: "D6 · 极端光照与细纹理",
    D7: "D7 · 多事件与光照切换",
    legacy_static: "历史静态场景",
    unknown: "历史 12 场景汇总",
  };
  const dLabel = (d) => DOMAIN_LABELS[d] || d;

  const ENDPOINT_LABELS = {
    rmst_causal_s: "存活时间 RMST (s)",
    qast_healthy_motion_s: "健康运动存活 QAST-HM (s)",
    qast_musiq_s: "画质加权存活 QAST-MUSIQ (s)",
    qast_clipiqa_s: "画质加权存活 QAST-CLIPIQA (s)",
    qast_clean_s: "无坏帧存活 QAST-Clean (s)",
    audc_lab_swd_itt: "色彩漂移 SWD",
    audc_d_clipt_itt: "提示词偏移 ΔCLIP-T",
    audc_fft_hf_itt: "高频噪声占比",
    revisit_nmr: "3D 回访记忆 NMR",
    revisit_nmr_itt: "3D 回访记忆 NMR (全样本 ITT)",
    revisit_nmr_joint_alive: "3D 回访记忆 NMR (共同存活配对)",
    revisit_nmr_all_frames: "3D 回访记忆 NMR (全帧敏感性)",
    revisit_nmr_worst_floor: "3D 回访记忆 NMR (最差下界)",
  };
  const epLabel = (ep) => ENDPOINT_LABELS[ep] || ep;

  const FAIL_MODE_LABELS = {
    none: "无异常",
    black_crush: "黑屏坍缩",
    white_blowout: "过曝洗白",
    white_wash: "过曝洗白",
    flat_haze: "灰雾泛平",
    banding_stripes: "条纹伪影",
    monochrome_sat: "单色饱和",
    clip_glitch: "结构崩坏",
    rainbow_grid: "彩虹网格",
    hf_noise: "高频噪点",
    freeze: "画面冻结",
    static_freeze: "静止冻结",
    blur: "细节糊化",
    exposure_drift: "亮度漂移",
    flicker: "剧烈闪烁",
    color_shift: "严重偏色",
  };
  const fmLabel = (m) => FAIL_MODE_LABELS[m] || m;

  const meta = D.meta || {};
  const regimes = (meta.regimes && meta.regimes.length ? meta.regimes : Object.keys(D.regimes || {}));
  const domainsAll = (meta.domains && meta.domains.length ? meta.domains : ["all"]);
  const defaultHorizon = isNum(meta.horizon_s) ? meta.horizon_s : 300;
  const CORE6_ORDER = ["Model-S", "Model-M", "Model-L", "Model-L-Mem", "LL2", "MG35"];
  const presentCoreModels = (() => {
    const seen = new Set();
    for (const m of (meta.models || [])) {
      if (CORE6_ORDER.includes(m)) seen.add(m);
    }
    for (const r of regimes) {
      const sum = (D.regimes && D.regimes[r] && D.regimes[r].domains && D.regimes[r].domains.all && D.regimes[r].domains.all.summary) || {};
      for (const m of Object.keys(sum)) {
        if (CORE6_ORDER.includes(m)) seen.add(m);
      }
    }
    return CORE6_ORDER.filter((m) => seen.has(m));
  })();
  const isMerged6 = presentCoreModels.length >= 4;

  const state = {
    regime: regimes.includes("native_i2v") ? "native_i2v" : (regimes[0] || "default"),
    domain: "all",
    estimator: "itt",
    showCI: true,
    showRef: true,
    factMetric: "rmst300",
    heatMode: isMerged6 ? "all6" : "L-S",
    domForestMetric: "rmst_causal_s",
    domForestContrast: "Model-L - Model-S",
    statFilter: "all",
    expDomain: "all",
    expScene: "",
    expRegime: regimes.includes("native_i2v") ? "native_i2v" : (regimes[0] || "default"),
    expCohort: "primary",
    cp1Domain: "D1",
    p2MechMetric: "rmst_causal_s",
    p2TrackFilter: "all",
    p2ExpDomain: "all",
    p2ExpScene: "",
    p2ExpRegime: "",
  };

  function getRegimeObj(reg) {
    return (D.regimes || {})[reg || state.regime] || null;
  }

  function getSlice(reg, dom) {
    const rObj = getRegimeObj(reg);
    if (!rObj || !rObj.domains) return null;
    return rObj.domains[dom || state.domain] || rObj.domains.all || null;
  }

  function getRegimeHorizon(reg) {
    const rKey = reg || state.regime;
    const rObj = getRegimeObj(rKey);
    if (rObj && isNum(rObj.horizon_s) && rObj.horizon_s > 0) return rObj.horizon_s;
    const rh = meta.regime_horizons && meta.regime_horizons[rKey];
    if (isNum(rh) && rh > 0) return rh;
    const m = /^pilot_(\d+)s$/i.exec(String(rKey));
    if (m) return Number(m[1]);
    return defaultHorizon;
  }

  function getTimeAxis(reg) {
    const h = getRegimeHorizon(reg);
    const ticks = horizonTicks(h) || [0, h];
    return {
      min: 0,
      max: h,
      ticks,
      label: "时间（秒）",
      tableLabel: "时间（秒）",
      tickFormat: (t) => String(Math.round(t)),
      format: (t) => `${Math.round(t)} s`,
    };
  }

  /* ---- Preview banner, Hero metadata & Data-bound TL;DR ---- */
  function initHero() {
    // Fail-closed preview banner: ALWAYS show unless meta.is_final === true!
    const banner = $("preview-banner");
    if (banner && meta.is_final !== true) {
      banner.textContent = "";
      const st = document.createElement("strong");
      st.textContent = "预览版：";
      banner.appendChild(st);
      banner.appendChild(document.createTextNode(meta.preview_note || "数据未定稿，仅供内部核验。"));
      banner.classList.add("show");
    }
    if ($("hero-kicker")) {
      $("hero-kicker").textContent = meta.generated_at
        ? `长视频生成误差累积受控基准 · DriftBench-Unified-300s · ${meta.generated_at}`
        : "长视频生成误差累积受控基准 · DriftBench-Unified-300s";
    }
    if ($("footer-meta")) {
      const genPart = meta.generated_at ? `生成于 ${String(meta.generated_at)} · ` : "";
      $("footer-meta").textContent = `${genPart}DriftBench-300 Schema v${D.version || 2} · 零外部依赖静态研究站点`;
    }

    // Executive KPI cards
    const nDom = domainsAll.filter((d) => d !== "all").length;
    const natRegInit = regimes.includes("native_i2v") ? "native_i2v" : regimes[0];
    const natSumInit = ((getSlice(natRegInit, "all") || {}).summary) || {};
    const natCoreInit = presentCoreModels.filter((m) => natSumInit[m]);
    const knownSeedsInit = getKnownSeeds();
    const allCoreMultiSeedInit = isMerged6 && natCoreInit.length >= 4 && natCoreInit.every(
      (m) => isNum(natSumInit[m].n_runs) && isNum(natSumInit[m].n_prompts) && natSumInit[m].n_runs >= Math.max(2, knownSeedsInit.length) * natSumInit[m].n_prompts
    );
    const seedCovLabelInit = allCoreMultiSeedInit
      ? (knownSeedsInit.length >= 2 ? `双种子 ${knownSeedsInit.join("+")} · ` : "多种子对称 · ")
      : "";
    $("ec-coverage").textContent = `${meta.n_runs || 0} 条 / ${meta.n_scenes || 0} 场景`;
    $("ec-coverage-sub").textContent = `${isMerged6 ? `${presentCoreModels.length} 架构 · ` : ""}${seedCovLabelInit}${nDom || 1} 领域 · ${regimes.length} 实验条件 · 主时长 ${defaultHorizon} s`;

    const fbList = D.family_b || D.family_b_confound_holm || (D.factorial_2x3 && D.factorial_2x3.family_b) || [];
    const b1Raw = fbList.find((r) => (r.id === "B1" || r.test_id === "B1") && isNum(r.diff));
    const core3 = D.anchor_isolation || null;
    const b1 = b1Raw || (core3 && core3.b1_row && isNum(core3.b1_row.diff) ? core3.b1_row : null);
    const fCells = (D.factorial_2x3 && D.factorial_2x3.cells) || [];
    const lUn = fCells.find((c) => c.model === "Model-L" && rGroup(c.regime) === "unanchored");
    const sUn = lUn
      ? fCells.find((c) => c.model === "Model-S" && c.regime === lUn.regime && c.n_prompts === lUn.n_prompts)
      : null;
    if (b1) {
      const vd = computeVerdict(b1, fbList.length || b1.family_size || 6);
      const ci = Array.isArray(b1.ci95) && isNum(b1.ci95[0]) && isNum(b1.ci95[1]) ? ` [${f1(b1.ci95[0])}, ${f1(b1.ci95[1])}]` : "";
      $("ec-isolation").textContent = `前缀效应 ${signed(b1.diff, f1)} s`;
      let unStr = "";
      if (sUn && lUn && isNum(ciVal(lUn.rmst300)) && isNum(ciVal(sUn.rmst300))) {
        unStr = ` · 无锚点 ${mMeta("Model-L").short} ${f1(ciVal(lUn.rmst300))} vs ${mMeta("Model-S").short} ${f1(ciVal(sUn.rmst300))} s`;
      } else if (core3 && isNum(core3.anchor_confound_shrinkage_pct)) {
        unStr = ` · 混杂收缩 ${f1(core3.anchor_confound_shrinkage_pct)}%`;
      }
      const statPart = vd.underpowered
        ? `仅描述${ci}`
        : `${vd.pv.short}=${fp(vd.pv.p)}${ci}`;
      $("ec-isolation-sub").textContent = `B1 配对 n=${b1.n_prompts ?? "–"} · ${statPart}${unStr}`;
    } else {
      $("ec-isolation").textContent = "待配对 B1 数据";
      $("ec-isolation-sub").textContent = "暂无场景配对前缀隔离结果";
    }

    const natReg = regimes.includes("native_i2v") ? "native_i2v" : regimes[0];
    const natAll = getSlice(natReg, "all");
    let holmSigN = 0;
    let holmTotN = 0;
    if (natAll && Array.isArray(natAll.stats) && natAll.stats.length) {
      const holmRows = natAll.stats.filter((r) => isNum(r.p_holm));
      holmTotN = holmRows.length;
      holmSigN = holmRows.filter((r) => computeVerdict(r, holmRows.length).sig).length;
      $("ec-holm").textContent = holmTotN ? `${holmSigN} / ${holmTotN} 显著` : "无校正 p";
      $("ec-holm-sub").textContent = "主终点 · Holm 校正 α=0.05";
    }
    if (natAll && natAll.summary) {
      if (isMerged6) {
        const hmList = presentCoreModels
          .map((m) => ({ m, v: natAll.summary[m] ? ciVal(natAll.summary[m].qast_healthy_motion) : null }))
          .filter((x) => isNum(x.v));
        const mqList = presentCoreModels
          .map((m) => ({ m, v: natAll.summary[m] ? ciVal(natAll.summary[m].qast_musiq) : null }))
          .filter((x) => isNum(x.v));
        const useHm6 = hmList.length >= 4;
        const activeList = useHm6 ? hmList : mqList;
        if (activeList.length) {
          const sorted = activeList.slice().sort((a, b) => a.v - b.v);
          const lo = sorted[0], hi = sorted[sorted.length - 1];
          $("ec-qast").textContent = `${f1(lo.v)}–${f1(hi.v)} s`;
          $("ec-qast-sub").textContent = useHm6
            ? `${activeList.length} 架构健康运动存活（最高 ${mMeta(hi.m).short} ${f1(hi.v)} s · 最低 ${mMeta(lo.m).short} ${f1(lo.v)} s）`
            : `${activeList.length} 架构画质存活 QAST（最高 ${mMeta(hi.m).short} ${f1(hi.v)} s · 最低 ${mMeta(lo.m).short} ${f1(lo.v)} s）`;
        }
      } else {
        const s = natAll.summary["Model-S"], m = natAll.summary["Model-M"], l = natAll.summary["Model-L"];
        const hmVals = [s, m, l].map((x) => (x ? ciVal(x.qast_healthy_motion) : null));
        const mqVals = [s, m, l].map((x) => (x ? ciVal(x.qast_musiq) : null));
        const useHm = hmVals.every(isNum);
        const vals = useHm ? hmVals : mqVals;
        if (vals.some(isNum)) {
          const hNat = getRegimeHorizon(natReg);
          $("ec-qast").textContent = `${f1(vals[0])} / ${f1(vals[1])} / ${f1(vals[2])} s`;
          const lbl = `${mMeta("Model-S").short} / ${mMeta("Model-M").short} / ${mMeta("Model-L").short}`;
          $("ec-qast-sub").textContent = useHm
            ? `${lbl} 健康运动存活（QAST-MUSIQ ${f1(mqVals[0])}/${f1(mqVals[1])}/${f1(mqVals[2])} s）`
            : `${lbl} 画质存活 QAST（时长 ${hNat} s）`;
        }
      }
    }

    // Data-bound TL;DR 3-Law enrichment when --final build has real verified stats
    if (meta.is_final === true) {
      const l1 = $("tldr-law-1");
      const l2 = $("tldr-law-2");
      const l3 = $("tldr-law-3");
      if (l1 && b1) {
        const vdB1 = computeVerdict(b1, fbList.length || 6);
        const lS = mMeta("Model-L").short;
        const sS = mMeta("Model-S").short;
        const pTxt = vdB1.sig ? `，${vdB1.pv.short}=${fp(vdB1.pv.p)} 显著` : "";
        const unPart = (sUn && lUn && isNum(ciVal(lUn.rmst300)) && isNum(ciVal(sUn.rmst300)))
          ? `；剥离前缀后 ${lS}（${f1(ciVal(lUn.rmst300))} s）不再高于 ${sS}（${f1(ciVal(sUn.rmst300))} s）`
          : "";
        l1.innerHTML = `<strong>常驻前缀主导长程存活</strong>${esc(lS)} 配对前缀效应 ${esc(signed(b1.diff, f1))} s（n=${esc(b1.n_prompts ?? "–")}${esc(pTxt)}）${esc(unPart)}。<a href="#isolation">§1 →</a>`;
      }
      if (l2 && natAll && natAll.summary && natAll.summary["Model-S"] && natAll.summary["Model-L"]) {
        const sFrz = natAll.summary["Model-S"].cif_end_freeze;
        const mFrz = natAll.summary["Model-M"] ? natAll.summary["Model-M"].cif_end_freeze : null;
        const sHm = ciVal(natAll.summary["Model-S"].qast_healthy_motion);
        const lHm = ciVal(natAll.summary["Model-L"].qast_healthy_motion);
        if (isNum(sFrz) && isNum(sHm) && isNum(lHm)) {
          l2.innerHTML = `<strong>不动，不算稳</strong>${esc(mMeta("Model-S").short)} 冻结占比 ${esc(pct(sFrz))}${isNum(mFrz) ? `（${esc(mMeta("Model-M").short)} ${esc(pct(mFrz))}）` : ""}，健康运动存活 QAST-HM 区分度达 ${esc(f1(sHm))} vs ${esc(f1(lHm))} s（Family A ${esc(holmSigN)}/${esc(holmTotN)} 显著）。<a href="#survival">§3 →</a>`;
        }
      }
      if (l3 && D.phase2 && D.phase2.family_p2_holm && Array.isArray(D.phase2.family_p2_holm.tests)) {
        const p2t = D.phase2.family_p2_holm.tests;
        const mPre = D.phase2.family_p2_holm.family_size_prereg || p2t.length;
        const p2Sig = p2t.filter((r) => computeVerdict(r, mPre).sig).length;
        const t3a = p2t.find((r) => r.test_id === "P2-3a" && r.status === "ok");
        const t2a = p2t.find((r) => r.test_id === "P2-2a" && r.status === "ok");
        const d2s = (D.phase2.d2_revisit_and_memory && D.phase2.d2_revisit_and_memory.d2_model_summaries) || {};
        const mgNmr = d2s["MG35"] ? ciVal(d2s["MG35"].nmr_ci3) : null;
        if (t3a && t2a) {
          l3.innerHTML = `<strong>显式记忆三轴解耦</strong>Family P2 ${esc(p2Sig)}/${esc(mPre)} 项显著：${esc(mMeta("LL2").short)} 存活 ${esc(signed(t3a.diff, f1))} s，${esc(mMeta("MG35").short)} 兼顾存活（${esc(signed(t2a.diff, f1))} s，245 s 上限）${isNum(mgNmr) ? `与 D2 3D 回访（NMR ${esc(f3(mgNmr))}）` : ""}，未过滤视锥记忆引入扰动回声。<a href="#phase2">§P2 →</a>`;
        }
      }
    }
  }

  /* ---- Controls wiring ---- */
  function initControls() {
    const regBox = $("ctrl-regime");
    regBox.textContent = "";
    for (const r of regimes) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pill";
      b.textContent = rShort(r);
      b.title = rLabel(r);
      b.setAttribute("aria-pressed", String(r === state.regime));
      b.addEventListener("click", () => {
        state.regime = r;
        [...regBox.children].forEach((el, idx) => el.setAttribute("aria-pressed", String(regimes[idx] === r)));
        syncDomainSelect();
        renderAllDynamic();
      });
      regBox.appendChild(b);
    }

    syncDomainSelect();
    $("ctrl-domain").addEventListener("change", (e) => {
      state.domain = e.target.value;
      renderAllDynamic();
    });

    const estBox = $("ctrl-estimator");
    [...estBox.querySelectorAll("button")].forEach((b) => {
      b.addEventListener("click", () => {
        state.estimator = b.dataset.est;
        [...estBox.querySelectorAll("button")].forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        safeRender("renderAxes", renderAxes, "chart-ax-musiq");
      });
    });

    $("ctrl-ci").addEventListener("change", (e) => {
      state.showCI = e.target.checked;
      renderAllDynamic();
      safeRender("renderAnchorIsolation", renderAnchorIsolation, "chart-core3-bar");
      safeRender("renderIsolation", renderIsolation, "chart-factorial");
      renderPhase2All();
    });
    $("ctrl-ref").addEventListener("change", (e) => {
      state.showRef = e.target.checked;
      safeRender("renderAxes", renderAxes, "chart-ax-musiq");
    });

    // Dynamically populate heatmap mode buttons when 4-6 models are present (preserving Model-L/M/S for validation!)
    const hmBox = $("ctrl-heat-mode");
    if (hmBox && isMerged6) {
      hmBox.textContent = "";
      const heatBtns = [
        { mode: "all6", text: presentCoreModels.length === 6 ? "六模型总览 (RMST)" : "全架构总览 (RMST)" },
      ];
      for (const m of ["Model-L", "Model-M", "Model-S", "Model-L-Mem", "LL2", "MG35"]) {
        if (m === "Model-L" || m === "Model-M" || m === "Model-S" || presentCoreModels.includes(m)) {
          heatBtns.push({ mode: m, text: mMeta(m).short });
        }
      }
      heatBtns.push({ mode: "L-S", text: `${mMeta("Model-L").short} − ${mMeta("Model-S").short}` });
      heatBtns.push({ mode: "L-M", text: `${mMeta("Model-L").short} − ${mMeta("Model-M").short}` });
      for (const cfg of heatBtns) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pill";
        b.dataset.hmode = cfg.mode;
        b.textContent = cfg.text;
        b.setAttribute("aria-pressed", String(cfg.mode === state.heatMode));
        hmBox.appendChild(b);
      }
    }

    const bindPills = (id, key, cb, errId) => {
      const box = $(id);
      if (!box) return;
      [...box.querySelectorAll("button")].forEach((b) => {
        b.addEventListener("click", () => {
          state[key] = b.dataset.fmetric || b.dataset.hmode || b.dataset.dfm || b.dataset.dfc || b.dataset.sf || b.dataset.pmetric || b.dataset.ptrack;
          [...box.querySelectorAll("button")].forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          safeRender(id, cb, errId);
        });
      });
    };
    bindPills("ctrl-fact-metric", "factMetric", renderFactorial, "chart-factorial");
    bindPills("ctrl-heat-mode", "heatMode", renderDomainHeatmap, "chart-heatmap");
    bindPills("ctrl-dom-forest", "domForestMetric", renderDomainForest, "chart-domain-forest");
    bindPills("ctrl-dom-contrast", "domForestContrast", renderDomainForest, "chart-domain-forest");
    bindPills("ctrl-stat-filter", "statFilter", renderPrimaryStatsTable, "table-primary-stats");
    bindPills("ctrl-p2-mech-metric", "p2MechMetric", renderPhase2MechChart, "chart-p2-mech");
    bindPills("ctrl-p2-track-filter", "p2TrackFilter", () => {
      safeRender("renderPhase2Family", renderPhase2Family, "table-p2-family");
      safeRender("renderPhase2Wave3", renderPhase2Wave3, "table-p2-w3-family");
    }, "table-p2-family");
  }

  function syncDomainSelect() {
    const sel = $("ctrl-domain");
    const rObj = getRegimeObj();
    const avail = rObj && rObj.domains ? Object.keys(rObj.domains) : ["all"];
    const ordered = ["all"].concat(avail.filter((d) => d !== "all").sort());
    sel.textContent = "";
    for (const d of ordered) {
      const opt = document.createElement("option");
      opt.value = d;
      opt.textContent = dLabel(d);
      sel.appendChild(opt);
    }
    if (!ordered.includes(state.domain)) state.domain = "all";
    sel.value = state.domain;
  }

  /* ---- 0. KPI Tiles (non-double-counted competing risks, fail-first, freeze-unmeasured & small-n guards) ---- */
  function classifyTileStatus(s) {
    if (!s || (!isNum(s.collapse_rate) && !isNum(s.cif_end_collapse))) {
      return { text: "数据缺失", cls: "neutral" };
    }
    const nRuns = isNum(s.n_runs) ? s.n_runs : 0;
    const hasCif = isNum(s.cif_end_collapse) && isNum(s.cif_end_freeze);
    if (!hasCif) {
      if (isNum(s.collapse_rate) && s.collapse_rate > 0.45) return { text: "高崩溃", cls: "fail" };
      return { text: "冻结未测", cls: "neutral" };
    }
    const totalFail = s.cif_end_collapse + s.cif_end_freeze;
    if (totalFail > 0.45) {
      return { text: s.cif_end_collapse >= s.cif_end_freeze ? "高崩溃" : "高冻结", cls: "fail" };
    }
    if (s.cif_end_freeze >= 0.15) {
      return { text: "冻结风险", cls: "warn" };
    }
    if (nRuns < 6) {
      return { text: `小样本 (n=${nRuns})`, cls: "neutral" };
    }
    if (totalFail <= 0.15) return { text: "高稳态", cls: "ok" };
    return { text: "中等风险", cls: "warn" };
  }

  function initOverviewModelCards() {
    for (const m of ["Model-L-Mem", "LL2", "MG35"]) {
      const card = $("model-card-" + m);
      if (!card) continue;
      if (presentCoreModels.includes(m)) card.classList.remove("is-hidden");
      else card.classList.add("is-hidden");
    }
    if (!isMerged6) return;
    const ovTitle = $("overview-title");
    if (ovTitle) {
      ovTitle.textContent = presentCoreModels.length === 6
        ? "总览：六大架构，一眼看完"
        : `总览：${presentCoreModels.length} 大架构，一眼看完`;
    }
    const drTitle = $("models-drawer-title");
    if (drTitle) {
      drTitle.textContent = presentCoreModels.length === 6 ? "六大参测架构一览" : "参测架构一览";
    }
    const drHint = $("models-drawer-hint");
    if (drHint) {
      drHint.textContent = `${presentCoreModels.map((m) => mMeta(m).short).join(" · ")} 窗口、锚点与显式记忆配置`;
    }
  }

  function renderOverviewTiles() {
    const sl = getSlice();
    const hCur = getRegimeHorizon();
    const sum = (sl && sl.summary) || {};
    const tilesRoot = $("kpi-tiles");
    const core3 = ["Model-S", "Model-M", "Model-L"];
    const presentInSlice = orderModels(Object.keys(sum));
    let displayModels;
    if (isMerged6) {
      const primaryHere = CORE6_ORDER.filter((m) => sum[m]);
      const extraHere = presentInSlice.filter((m) => !CORE6_ORDER.includes(m));
      displayModels = primaryHere.length ? primaryHere.concat(extraHere) : (extraHere.length ? extraHere : core3);
    } else {
      const extraModels = orderModels(Object.keys(sum).filter((m) => !core3.includes(m)));
      displayModels = core3.some((m) => sum[m]) ? core3.concat(extraModels) : extraModels.length ? extraModels : core3;
    }
    const hasMultiSeed = Object.values(sum).some(
      (x) => x && isNum(x.n_runs) && isNum(x.n_prompts) && x.n_runs > x.n_prompts
    );
    const knownSeeds = getKnownSeeds();
    const coreInSlice = displayModels.filter((m) => CORE6_ORDER.includes(m) && sum[m]);
    const allCoreMultiSeed = coreInSlice.length >= 4 && coreInSlice.every(
      (m) => isNum(sum[m].n_runs) && isNum(sum[m].n_prompts) && sum[m].n_runs >= Math.max(2, knownSeeds.length) * sum[m].n_prompts
    );
    const multiSeedTxt = knownSeeds.length >= 2 ? `双种子 ${knownSeeds.join("+")} 对称覆盖` : "多种子对称覆盖";
    const singleSeedLbl = knownSeeds.length ? `Seed ${knownSeeds[0]}` : "单种子";
    const isStatRegime = isStationaryRegime(state.regime);
    const regSuffixBits = [];
    if (allCoreMultiSeed) regSuffixBits.push(multiSeedTxt);
    const noCamInStat = isStatRegime ? displayModels.filter((m) => sum[m] && isNoCameraModel(m)) : [];
    if (noCamInStat.length) {
      regSuffixBits.push(`注：${noCamInStat.map((m) => mMeta(m).short).join(" / ")} ${staticCaveatText(noCamInStat[0], state.regime)}`);
    }
    const regDescRaw = rDesc(state.regime);
    const regDesc = isMerged6 && displayModels.length >= 4 && state.regime === "native_i2v"
      ? regDescRaw.replace("三个尺度", `${displayModels.length} 大架构`)
      : regDescRaw;
    $("regime-desc").textContent = `${rLabel(state.regime)}（时长 ${hCur} s） · ${dLabel(state.domain)} — ${regDesc}${regSuffixBits.length ? " · " + regSuffixBits.join(" · ") : ""}`;

    if (tilesRoot) {
      tilesRoot.textContent = "";
      for (const m of displayModels) {
        const tile = document.createElement("div");
        tile.className = "tile";
        tile.id = "tile-" + m;
        const s = sum[m];
        const st = s ? classifyTileStatus(s) : { text: "当前条件未含", cls: "neutral" };
        if (!s) {
          tile.innerHTML = `<div class="t-label"><span class="t-label-left"><span class="key" style="--k:${mMeta(m).color}"></span>${esc(mMeta(m).label)}</span><span class="tag ${st.cls}" data-role="badge">${esc(st.text)}</span></div>
            <div class="t-value">–</div>
            <div class="t-ci">当前实验条件无此尺度</div>
            <div class="t-sub"></div>`;
        } else {
          const rmst = ciVal(s.rmst300);
          const rmCi = ciStr(s.rmst300, f1);
          const mH = isNum(s.horizon_s) && s.horizon_s > 0 ? s.horizon_s : hCur;
          const isShortH = mH < hCur - 5;
          const hSub = isShortH ? f1(mH) : String(Math.round(hCur));
          const isSingleSeed = hasMultiSeed && isNum(s.n_runs) && isNum(s.n_prompts) && s.n_runs === s.n_prompts;
          const statCav = staticCaveatText(m, state.regime);
          const collStr = isNum(s.collapsed_causal) && isNum(s.n_runs) ? `${s.collapsed_causal}/${s.n_runs}` : "–";
          const kmStr = fmtKmMed(s.t_fail_km_median_str);
          const extraTip = `KM 中位 ${kmStr} · QAST-MUSIQ ${f1(ciVal(s.qast_musiq))} s` + (isShortH ? ` · 上限 ${f1(mH)} s` : "") + (isSingleSeed ? ` · ${singleSeedLbl}` : (allCoreMultiSeed ? ` · ${multiSeedTxt}` : "")) + (statCav ? ` · ${statCav}` : "") + (isNum(s.b6_rate) ? ` · B6 回访 ${pct0(s.b6_rate)}` : "");
          tile.title = extraTip;
          const ciParts = [
            rmCi ? `95% CI ${rmCi}` : `KM 中位 ${kmStr}`,
            isShortH ? `上限 ${f1(mH)} s` : "",
            isSingleSeed ? singleSeedLbl : "",
            statCav,
          ].filter(Boolean);
          tile.innerHTML = `<div class="t-label"><span class="t-label-left"><span class="key" style="--k:${mMeta(m).color}"></span>${esc(mMeta(m).label)}</span><span class="tag ${st.cls}" data-role="badge">${esc(st.text)}</span></div>
            <div class="t-value">RMST<sub>${esc(hSub)}</sub> ${esc(f1(rmst))} s</div>
            <div class="t-ci">${esc(ciParts.join(" · "))}</div>
            <div class="t-sub">崩溃 ${esc(collStr)} · 冻结 ${esc(pct(s.cif_end_freeze))} · 健康运动 ${esc(f1(ciVal(s.qast_healthy_motion)))} s</div>`;
        }
        tilesRoot.appendChild(tile);
      }
    }
  }

  /* ---- 1. 2x3 Isolation & Family B ---- */
  function renderFactorial() {
    const cells = (D.factorial_2x3 && D.factorial_2x3.cells) || [];
    const fk = state.factMetric;
    const regHorizons = [...new Set(cells.map((c) => getRegimeHorizon(c.regime)))];
    const hFact = regHorizons.length ? Math.max(...regHorizons) : defaultHorizon;
    const ySpec = {
      rmst300: secAxis(hFact, "秒 (s)"),
      qast_musiq: secAxis(hFact, "秒 (s)"),
      qast_healthy_motion: secAxis(hFact, "秒 (s)"),
      lab_swd: { format: f2 },
    }[fk] || { format: f2 };

    const groupRank = { unanchored: 0, native: 1, stabilized: 2, stationary: 3, legacy: 4, pilot: 5, other: 6 };
    const uniqRegs = [...new Set(cells.map((c) => c.regime))].sort(
      (a, b) => (groupRank[rGroup(a)] ?? 9) - (groupRank[rGroup(b)] ?? 9) || a.localeCompare(b)
    );
    const cats = uniqRegs.map((r) => {
      const ns = [...new Set(cells.filter((c) => c.regime === r && isNum(c.n_prompts)).map((c) => c.n_prompts))];
      const nTag = ns.length === 1 ? `n=${ns[0]}` : ns.length > 1 ? `n=${Math.min(...ns)}–${Math.max(...ns)}` : "";
      return { id: r, label: rShort(r), sub: nTag };
    });

    const presentFactModels = orderModels([...new Set(cells.map((c) => c.model))].filter((m) => CORE6_ORDER.includes(m)));
    const models = presentFactModels.length ? presentFactModels : ["Model-S", "Model-M", "Model-L"];
    const factTitle = $("factorial-title");
    if (factTitle) {
      factTitle.textContent = models.length >= 4
        ? (models.length === 6 ? "六大架构 × 各实验条件" : `${models.length} 大架构 × 各实验条件`)
        : "三个尺度 × 各实验条件";
    }
    const shortHorizonNotes = [];
    const series = models.map((m) => {
      const mCells = cells.filter((c) => c.model === m);
      const mHs = mCells.map((c) => c.horizon_s).filter((h) => isNum(h) && h > 0);
      const minMH = mHs.length ? Math.min(...mHs) : hFact;
      const maxMH = mHs.length ? Math.max(...mHs) : hFact;
      if (minMH < hFact - 5) {
        shortHorizonNotes.push(`${mMeta(m).short} 上限 ${f1(minMH)} s`);
      }
      const sName = maxMH < hFact - 5 ? `${mMeta(m).short} (≤${f1(maxMH)}s)` : mMeta(m).short;
      return {
        name: sName,
        color: mMeta(m).color,
        values: cats.map((cat) => {
          const cell = cells.find((c) => c.regime === cat.id && c.model === m);
          return cell ? cell[fk] : null;
        }),
        counts: cats.map((cat) => {
          const cell = cells.find((c) => c.regime === cat.id && c.model === m);
          return cell && isNum(cell.n_prompts) ? cell.n_prompts : null;
        }),
      };
    });

    const factSub = $("factorial-sub");
    if (factSub) {
      if (models.length >= 4) {
        const statModelsFact = [...new Set(cells.filter((c) => isStationaryRegime(c.regime) && CORE6_ORDER.includes(c.model)).map((c) => c.model))];
        const noCamStat = statModelsFact.filter(isNoCameraModel);
        const noCamNote = noCamStat.length ? `，含 ${noCamStat.map((m) => mMeta(m).short).join(" / ")} ${staticCaveatText(noCamStat[0], "stationary")}` : "";
        const statPart = statModelsFact.length > 0 ? `与静止相机（${statModelsFact.length} 架构${noCamNote}）` : "";
        const hWarnPart = (fk !== "lab_swd" && shortHorizonNotes.length)
          ? ` 注：${shortHorizonNotes.join("、")}，与 ${Math.round(hFact)} s 架构不可直接比较未截断绝对值。`
          : "";
        factSub.innerHTML = `柱高为估计值，须线为按场景聚类的 95% 区间。原生多域（${esc(models.length)} 架构）${esc(statPart)}覆盖统一评测集；去前缀、稳定上限与前缀拆分为 Phase-1 因果消融子集。${esc(hWarnPart)}悬停或展开数据表可查看各组场景数 <code>n</code>。`;
      } else {
        factSub.innerHTML = `柱高为估计值，须线为按场景聚类的 95% 区间。悬停或展开数据表可查看各组场景数 <code>n</code>。`;
      }
    }

    C.groupedBar($("chart-factorial"), {
      height: models.length >= 4 ? 290 : 275,
      categories: cats,
      series,
      compactNulls: models.length >= 4,
      showCI: state.showCI,
      y: ySpec,
      catLabel: "实验条件",
      aria: models.length >= 4 ? `${models.length} 大架构与各实验条件对比` : "2x3 锚点与尺度析因对比",
    });
  }

  const SECONDS_ENDPOINTS = new Set([
    "rmst_causal_s", "qast_healthy_motion_s", "qast_musiq_s", "qast_clipiqa_s", "qast_clean_s",
  ]);
  function isSecondsEndpoint(row) {
    if (!row || typeof row !== "object") return false;
    if (typeof row.unit === "string" && row.unit.trim()) return row.unit.trim() === "s";
    const ep = String(row.endpoint || "").trim().toLowerCase();
    if (ep) return SECONDS_ENDPOINTS.has(ep);
    return false;
  }

  function renderFamilyB() {
    const fb = D.family_b || D.family_b_confound_holm || (D.factorial_2x3 && D.factorial_2x3.family_b) || [];
    const famSize = fb.length || 6;
    const pairedRows = fb
      .filter((r) => r && r.test_type !== "pages_L" && isNum(r.diff) && isSecondsEndpoint(r))
      .map((r) => {
        const vd = computeVerdict(r, famSize);
        const nTag = isNum(r.n_prompts) ? `n=${r.n_prompts}` : "缺 n";
        return {
          label: T(r.label || r.test_id || r.id || "Contrast"),
          sublabel: [T(r.contrast), nTag].filter(Boolean).join(" · "),
          diff: r.diff,
          lo: Array.isArray(r.ci95) ? r.ci95[0] : r.lo,
          hi: Array.isArray(r.ci95) ? r.ci95[1] : r.hi,
          p: vd.pv.p,
          pLabel: vd.pv.kind,
          pShort: vd.pv.short,
          adjusted: vd.pv.adjusted && !vd.underpowered,
          sig: vd.sig,
          color: vd.sig ? "var(--c-ok)" : "var(--ink-3)",
          note: r.note ? T(r.note) : "",
        };
      });

    if (pairedRows.length) {
      const sigRows = pairedRows.filter((r) => r.sig && r.adjusted);
      if (sigRows.length) {
        const top = sigRows.slice().sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))[0];
        setTakeaway("chart-family-b", `Family B：${sigRows.length}/${pairedRows.length} 项校正后显著；最大效应 ${top.label} ${signed(top.diff, f1)} s`);
      } else {
        setTakeaway("chart-family-b", `Family B：${pairedRows.length} 项时间配对均未达校正后显著，仅作描述`);
      }
    } else {
      setTakeaway("chart-family-b", "");
    }

    C.forestPlot($("chart-family-b"), {
      rows: pairedRows,
      xLabel: "配对差值 Δ（秒）· 虚线 = 无差异",
      emptyText: "暂无数据 · Family B 配对混杂隔离检验",
      aria: "Family B 混杂隔离效应森林图",
    });

    const tb = $("table-family-b");
    if (tb) {
      if (!fb.length) {
        tb.innerHTML = `<tbody><tr><td class="muted" style="text-align:center;padding:12px">暂无数据 · Family B 混杂隔离检验</td></tr></tbody>`;
      } else {
        tb.innerHTML = `<thead><tr><th>检验</th><th>方法</th><th class="num">n</th><th class="num">效应</th><th class="num">p</th><th>校正</th><th>结论</th></tr></thead><tbody></tbody>`;
        const body = tb.querySelector("tbody");
        for (const r of fb) {
          const isPage = r.test_type === "pages_L";
          const vd = computeVerdict(r, famSize);
          let statStr = "–";
          if (!vd.isMiss) {
            if (isPage) {
              const ms = Array.isArray(r.means) ? ` [${r.means.map((x) => f2(x)).join(" → ")}]` : "";
              statStr = `L=${f1(r.L_stat)} · W=${f3(r.kendall_W)}${ms}`;
            } else {
              const ci = Array.isArray(r.ci95) && isNum(r.ci95[0]) && isNum(r.ci95[1]) ? ` [${f2(r.ci95[0])}, ${f2(r.ci95[1])}]` : "";
              statStr = `Δ=${signed(r.diff, f2)}${ci}`;
            }
          }
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><strong>${esc(T(r.label || r.test_id || r.id))}</strong>${r.contrast ? `<div class="small muted">${esc(T(r.contrast))}</div>` : ""}${r.note ? `<div class="small muted">${esc(T(r.note))}</div>` : ""}</td>
            <td>${isPage ? "Page's L 趋势" : "配对置换"}</td>
            <td class="num">${esc(r.n_prompts ?? "–")}</td>
            <td class="num">${esc(statStr)}</td>
            <td class="num"><strong>${esc(fp(vd.pv.p))}</strong></td>
            <td class="small muted">${esc(vd.pv.kind)} (m=${esc(vd.familySize)})</td>
            <td>${vd.badgeHtml}</td>`;
          body.appendChild(tr);
        }
      }
    }
  }

  function renderIsolation() {
    renderFactorial();
    renderFamilyB();
  }

  /* ---- 2. Domain Heatmap & Domain Forest ---- */
  function renderDomainHeatmap() {
    const rObj = getRegimeObj();
    if (!rObj || !rObj.domains) {
      C.heatmap($("chart-heatmap"), { rows: [], cols: [], emptyText: "当前实验条件暂无分领域数据" });
      return;
    }
    const doms = Object.keys(rObj.domains).filter((d) => d !== "all").sort();
    const hCur = getRegimeHorizon();
    const allSum = (rObj.domains.all && rObj.domains.all.summary) || {};
    const mode = String(state.heatMode || (isMerged6 ? "all6" : "L-S"));
    const subEl = $("heatmap-sub");

    if (mode === "all6") {
      const domModels = CORE6_ORDER.filter((m) =>
        doms.some((d) => rObj.domains[d] && rObj.domains[d].summary && rObj.domains[d].summary[m])
      );
      const useModels = domModels.length ? domModels : presentCoreModels;
      const cols = useModels.map((m) => {
        const mInfo = allSum[m] || doms.map((d) => rObj.domains[d] && rObj.domains[d].summary && rObj.domains[d].summary[m]).find(Boolean);
        const mH = mInfo && isNum(mInfo.horizon_s) && mInfo.horizon_s > 0 ? mInfo.horizon_s : hCur;
        const lbl = mH < hCur - 5 ? `${mMeta(m).short} (≤${f1(mH)}s) ↑` : `${mMeta(m).short} ↑`;
        return { key: m, label: lbl, higherBetter: true, format: f1, domain: [0, hCur] };
      });
      if (subEl) {
        subEl.textContent = `${useModels.length} 架构分领域存活时间 RMST（秒）总览${state.showCI ? "与 95% 场景聚类 CI" : ""} · 统一量纲 [0, ${Math.round(hCur)} s] 着色 · 点击某领域行可筛选；上限不足 ${Math.round(hCur)} s 的架构已在列标题注明`;
      }
      const rows = doms.map((d) => {
        const sum = (rObj.domains[d] && rObj.domains[d].summary) || {};
        const nSc = (useModels.map((m) => sum[m]).find((x) => x && isNum(x.n_prompts)) || {}).n_prompts;
        return {
          id: d,
          label: dLabel(d),
          sub: nSc ? `${nSc} 场景` : "",
          active: d === state.domain,
          cells: cols.map((c) => {
            const raw = sum[c.key] ? sum[c.key].rmst300 : null;
            if (!isNum(ciVal(raw))) return null;
            return { v: ciVal(raw), ci: state.showCI ? ciStr(raw, f1) : "" };
          }),
        };
      });
      C.heatmap($("chart-heatmap"), {
        rows,
        cols,
        diverging: false,
        rowHeader: "领域（点击筛选）",
        emptyText: "当前实验条件暂无分领域汇总数据",
        onRowClick: (domId) => {
          state.domain = state.domain === domId ? "all" : domId;
          $("ctrl-domain").value = state.domain;
          renderAllDynamic();
        },
      });
      return;
    }

    const isDiff = /^[SML]-[SML]$/.test(mode);
    const [mA, mB] = isDiff ? mode.split("-").map((x) => "Model-" + x) : [mode, null];
    const mAInfo = !isDiff ? (allSum[mA] || doms.map((d) => rObj.domains[d] && rObj.domains[d].summary && rObj.domains[d].summary[mA]).find(Boolean)) : null;
    const mAH = mAInfo && isNum(mAInfo.horizon_s) && mAInfo.horizon_s > 0 ? mAInfo.horizon_s : hCur;
    const rmstHdr = !isDiff && mAH < hCur - 5 ? `RMST (${f1(mAH)}s) ↑` : `RMST (${Math.round(hCur)}s) ↑`;
    const cols = [
      { key: "rmst300", label: rmstHdr, higherBetter: true, format: f1 },
      { key: "qast_musiq", label: "QAST 画质 ↑", higherBetter: true, format: f1 },
      { key: "lab_swd", label: "色彩漂移 SWD ↓", higherBetter: false, format: f2 },
      { key: "clip_t_delta", label: "ΔCLIP-T ↑", higherBetter: true, format: f3 },
      { key: "qast_healthy_motion", label: "健康运动 (s) ↑", higherBetter: true, format: f1 },
      { key: "bad_frac", label: "坏帧占比 ↓", higherBetter: false, format: pct },
    ];

    if (subEl) {
      subEl.textContent = isDiff
        ? `${mMeta(mA).short} − ${mMeta(mB).short} 组均值差（非配对，仅描述）· 按列着色 · D7 不计 SWD`
        : `${mMeta(mA).label} 单模型得分${state.showCI ? "与 95% 场景聚类 CI" : ""}${mAH < hCur - 5 ? `（上限 ${f1(mAH)} s）` : ""} · 按列着色 · D7 不计 SWD`;
    }

    const rows = doms.map((d) => {
      const sum = (rObj.domains[d] && rObj.domains[d].summary) || {};
      const nSc = (sum[mA] || sum["Model-L"] || sum["Model-M"] || sum["Model-S"] || {}).n_prompts;
      return {
        id: d,
        label: dLabel(d),
        sub: nSc ? `${nSc} 场景` : "",
        active: d === state.domain,
        cells: cols.map((c) => {
          if (d === "D7" && c.key === "lab_swd") return null;
          if (isDiff) {
            const va = sum[mA] ? ciVal(sum[mA][c.key]) : null;
            const vb = sum[mB] ? ciVal(sum[mB][c.key]) : null;
            if (!isNum(va) || !isNum(vb)) return null;
            return { v: va - vb };
          }
          const raw = sum[mA] ? sum[mA][c.key] : null;
          if (!isNum(ciVal(raw))) return null;
          return { v: ciVal(raw), ci: state.showCI ? ciStr(raw, c.format) : "" };
        }),
      };
    });

    C.heatmap($("chart-heatmap"), {
      rows,
      cols,
      diverging: isDiff,
      rowHeader: "领域（点击筛选）",
      emptyText: "当前实验条件暂无分领域汇总数据",
      onRowClick: (domId) => {
        state.domain = state.domain === domId ? "all" : domId;
        $("ctrl-domain").value = state.domain;
        renderAllDynamic();
      },
    });
  }

  /* Strict exact endpoint === ep match only (no cross-endpoint fallback) */
  function renderDomainForest() {
    const rObj = getRegimeObj();
    if (!rObj || !rObj.domains) {
      setTakeaway("chart-domain-forest", "");
      C.forestPlot($("chart-domain-forest"), { rows: [], emptyText: "当前实验条件暂无分领域配对检验数据" });
      return;
    }
    const doms = Object.keys(rObj.domains).filter((d) => d !== "all").sort();
    const ep = state.domForestMetric;
    const con = state.domForestContrast;
    const rows = [];
    let skippedD7 = false;

    for (const d of doms) {
      if (d === "D7" && ep === "audc_lab_swd_itt") {
        skippedD7 = true;
        continue;
      }
      const stList = (rObj.domains[d] && rObj.domains[d].stats) || [];
      const hit = stList.find((x) => x && x.contrast === con && x.endpoint === ep);
      if (!hit) continue;
      const famM = isNum(hit.family_size) ? hit.family_size : stList.filter((x) => isNum(x.p_holm)).length || 1;
      const vd = computeVerdict(hit, famM);
      rows.push({
        label: dLabel(d),
        sublabel: `n=${hit.n_prompts ?? "–"} 场景`,
        diff: hit.diff,
        lo: Array.isArray(hit.ci95) ? hit.ci95[0] : null,
        hi: Array.isArray(hit.ci95) ? hit.ci95[1] : null,
        p: vd.pv.p,
        pLabel: `${vd.pv.kind} (域内 m=${vd.familySize})`,
        pShort: vd.pv.short,
        adjusted: vd.pv.adjusted && !vd.underpowered,
        sig: vd.sig,
        color: vd.sig ? "var(--c-ok)" : "var(--ink-3)",
        note: "",
      });
    }

    const epDisp = epLabel(ep);
    const conDisp = T(con);
    const sub = $("dom-forest-sub");
    if (sub) {
      const d7Note = skippedD7 ? " · 已排除 D7 合法光照切换" : "";
      sub.textContent = `${epDisp} · ${conDisp} · 各领域内单独校正${d7Note}`;
    }
    if (rows.length) {
      const sigN = rows.filter((r) => r.sig && r.adjusted).length;
      setTakeaway("chart-domain-forest", sigN > 0
        ? `${conDisp} 在 ${sigN}/${rows.length} 个领域校正后显著`
        : `${conDisp} 在 ${rows.length} 个领域均未达校正后显著，仅作描述`);
    } else {
      setTakeaway("chart-domain-forest", "");
    }

    C.forestPlot($("chart-domain-forest"), {
      rows,
      xLabel: `${conDisp} · ${epDisp} 配对差值 Δ · 虚线 = 无差异`,
      emptyText: `暂无数据 · ${conDisp} (${epDisp})`,
      aria: "分领域配对效应森林图",
    });
  }

  /* ---- 3. Survival & Competing Risks ---- */
  function renderSurvival() {
    const sl = getSlice();
    const curves = (sl && sl.curves) || {};
    const sum = (sl && sl.summary) || {};
    const models = orderModels(Object.keys(curves.survival_causal || {}));
    const tAxis = getTimeAxis();
    const hCur = getRegimeHorizon();
    const modelHorizon = (m) => {
      const mh = sum[m] && isNum(sum[m].horizon_s) && sum[m].horizon_s > 0 ? sum[m].horizon_s : tAxis.max;
      return Math.min(tAxis.max, mh);
    };
    const clampToHorizon = (pts, mH) => {
      if (!Array.isArray(pts) || !pts.length) return pts;
      const kept = pts.filter((p) => p && isNum(p[0]) && p[0] <= mH + 1e-6);
      const base = kept.length ? kept : pts.slice(0, 1);
      const last = base[base.length - 1];
      if (last && isNum(last[0]) && last[0] < mH - 1e-6) {
        return base.concat([[mH].concat(last.slice(1))]);
      }
      return base;
    };
    const mkSeries = (map, stepFlag) =>
      models
        .filter((m) => map && map[m] && map[m].length)
        .map((m) => {
          const mH = modelHorizon(m);
          return {
            name: mMeta(m).label,
            short: mMeta(m).short,
            color: mMeta(m).color,
            dash: mMeta(m).dash,
            step: stepFlag,
            xEnd: stepFlag ? mH : undefined,
            points: stepFlag ? clampToHorizon(map[m], mH) : map[m],
          };
        });

    const survSeries = mkSeries(curves.survival_causal, true);
    if (survSeries.length) {
      const endParts = survSeries.map((s) => {
        const pts = (s.points || []).filter((p) => p && isNum(p[1]));
        const last = pts[pts.length - 1];
        if (!last) return null;
        const shortH = isNum(s.xEnd) && s.xEnd < hCur - 5;
        return `${s.short} ${pct0(last[1])}${shortH ? ` (@${f1(s.xEnd)}s)` : ""}`;
      }).filter(Boolean);
      setTakeaway("chart-survival", endParts.length ? `到 ${Math.round(hCur)} s 仍存活：${endParts.join(" · ")}` : "");
    } else {
      setTakeaway("chart-survival", "");
    }

    C.line($("chart-survival"), {
      height: 265,
      legend: false,
      x: tAxis,
      y: { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], format: pct0 },
      series: survSeries,
      showCI: state.showCI,
      endLabels: true,
      tipX: (t) => `t = ${Math.round(t)} s`,
      tableStep: 6,
      aria: "10 s 有限窗口截断不变 Kaplan-Meier 存活曲线",
    });

    const legBox = $("cif-legend");
    if (legBox) legBox.textContent = "";

    C.line($("chart-cif-collapse"), {
      height: 215,
      legend: false,
      endLabels: true,
      x: tAxis,
      y: { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], format: pct0 },
      series: mkSeries(curves.cif_collapse, true),
      showCI: false,
      tipX: (t) => `t = ${Math.round(t)} s`,
      tableStep: 6,
      aria: "累积视觉崩溃概率 CIF",
    });

    C.line($("chart-cif-freeze"), {
      height: 215,
      legend: false,
      endLabels: true,
      x: tAxis,
      y: { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], format: pct0 },
      series: mkSeries(curves.cif_freeze, true),
      showCI: false,
      tipX: (t) => `t = ${Math.round(t)} s`,
      tableStep: 6,
      aria: "累积运动冻结概率 CIF",
    });

    const tb = $("table-survival-stats");
    if (!tb) return;
    tb.textContent = "";
    const cons = (sl && sl.survival_contrasts) || [];
    tb.innerHTML = `<thead><tr>
      <th>模型 / 对比</th><th class="num">崩溃数 / N</th><th class="num">RMST<sub>${esc(hCur)}</sub> (95% CI)</th>
      <th class="num">KM 中位</th><th class="num">Weibull k (形态)</th><th class="num">终态 崩溃 / 冻结 / 健康</th>
    </tr></thead><tbody></tbody>`;
    const body = tb.querySelector("tbody");
    for (const m of models) {
      const s = sum[m];
      if (!s) continue;
      const rmCi = ciStr(s.rmst300, f1);
      const mH = modelHorizon(m);
      const hTag = mH < hCur - 5 ? ` <span class="tag neutral">≤${esc(f1(mH))} s</span>` : "";
      const tr = document.createElement("tr");
      tr.innerHTML = `<td><span class="key" style="--k:${mMeta(m).color};margin-right:7px"></span><strong>${esc(mMeta(m).label)}</strong>${hTag}</td>
        <td class="num">${esc(s.collapsed_causal)} / ${esc(s.n_runs)} (${esc(pct0(s.collapse_rate))})</td>
        <td class="num">${esc(f1(ciVal(s.rmst300)))} s${rmCi ? ` <span class="muted">${esc(rmCi)}</span>` : ""}</td>
        <td class="num">${esc(fmtKmMed(s.t_fail_km_median_str))}</td>
        <td class="num">${isNum(s.weibull_k) ? esc(f2(s.weibull_k)) : "–"} <span class="muted">${esc(s.weibull_regime || "")}</span></td>
        <td class="num">${esc(pct0(s.cif_end_collapse))} / ${esc(pct0(s.cif_end_freeze))} / ${esc(pct0(s.cif_end_healthy))}</td>`;
      body.appendChild(tr);
    }
    if (cons.length) {
      const hr = document.createElement("tr");
      hr.className = "cat-row";
      hr.innerHTML = `<td colspan="6">配对分层存活检验（Stratified Log-Rank &amp; Exact McNemar）</td>`;
      body.appendChild(hr);
      const subH = document.createElement("tr");
      subH.className = "cat-row";
      subH.innerHTML = `<td>对比</td><td class="num">配对场景</td><td class="num">Z</td><td class="num">Log-Rank p</td><td class="num">McNemar p</td><td class="num">结论</td>`;
      body.appendChild(subH);
      for (const c of cons) {
        const lr = c.stratified_logrank || {};
        const mc = c.mcnemar_collapse || {};
        const lrPv = resolvePVal(lr);
        const mcPv = resolvePVal(mc);
        const lowN = !isNum(lr.n_strata) || lr.n_strata < 6;
        let tagHtml = '<span class="tag ns">不显著</span>';
        if (lowN) tagHtml = `<span class="tag warn">仅描述 · n=${esc(lr.n_strata ?? "–")}</span>`;
        else if (lrPv.adjusted && lrPv.sig) tagHtml = `<span class="tag sig">显著 · ${esc(lrPv.short)}&lt;0.05</span>`;
        else if (isNum(lrPv.p) && lrPv.p < 0.05) tagHtml = '<span class="tag warn">未校正 p&lt;0.05</span>';
        const cH = isNum(c.horizon_s) && c.horizon_s > 0 ? c.horizon_s : null;
        const cHTag = cH !== null && cH < hCur - 5 ? ` <span class="tag neutral">≤${esc(f1(cH))} s</span>` : "";
        const tr = document.createElement("tr");
        tr.innerHTML = `<td>${esc(T(c.contrast))}${cHTag}</td>
          <td class="num">${esc(lr.n_strata ?? "–")}</td>
          <td class="num">${esc(f2(lr.z))}</td>
          <td class="num">${esc(fp(lrPv.p))} <span class="small muted">${esc(lrPv.short)}</span></td>
          <td class="num">${esc(fp(mcPv.p))} <span class="small muted">${esc(mcPv.short)}</span></td>
          <td class="num">${tagHtml}</td>`;
        body.appendChild(tr);
      }
    }
  }

  /* ---- 4. Multi-Axis Time-Resolved Curves ---- */
  function renderAxes() {
    const sl = getSlice();
    const curves = (sl && sl.curves && sl.curves[state.estimator]) || {};
    const refAll = D.reference_band || {};
    const models = orderModels(Object.keys((sl && sl.summary) || {}));
    const tAxis = getTimeAxis();
    const hCur = getRegimeHorizon();
    const smallXAxis = Object.assign({}, tAxis, { label: "" });
    const bandLabel = `60 s 参考带（非 ${Math.round(hCur)} s 真值）`;

    const panels = [
      { grp: "legend-axes-1", id: "chart-ax-musiq", titleId: "title-ax-musiq", key: "musiq", fb: "clip_iqa", label: "画质 MUSIQ ↑", fbLabel: "画质 CLIP-IQA ↑", fmt: f2 },
      { grp: "legend-axes-1", id: "chart-ax-laion", titleId: "title-ax-laion", key: "laion", fb: "aesthetic_clip", label: "美学 LAION ↑", fbLabel: "美学 CLIP ↑", fmt: f2 },
      { grp: "legend-axes-1", id: "chart-ax-fft-hf", titleId: "title-ax-fft-hf", key: "fft_hf", label: "高频占比 FFT ↓", fmt: f3 },
      { grp: "legend-axes-1", id: "chart-ax-fft-nyq", titleId: "title-ax-fft-nyq", key: "fft_nyq", label: "Nyquist 网格 ↓", fmt: f3 },
      { grp: "legend-axes-2", id: "chart-ax-lab-swd", titleId: "title-ax-lab-swd", key: "lab_swd", label: "色彩漂移 SWD ↓", fmt: f2 },
      { grp: "legend-axes-2", id: "chart-ax-lab-dl", titleId: "title-ax-lab-dl", key: "lab_dL", label: "亮度偏移 ΔL*（0=无偏）", fmt: (v) => signed(v, f1), ref0: 0 },
      { grp: "legend-axes-3", id: "chart-ax-clipt", titleId: "title-ax-clipt", key: "d_clip_t", fb: "clip_t", label: "提示词偏移 ΔCLIP-T ↑", fbLabel: "提示词对齐 CLIP-T ↑", fmt: f3, ref0OnlyKey: "d_clip_t" },
      { grp: "legend-axes-3", id: "chart-ax-dino5", titleId: "title-ax-dino5", key: "dino_5s", label: "DINOv2 5 s 一致性 ↑", fmt: f3 },
      { grp: "legend-axes-3", id: "chart-ax-dino15", titleId: "title-ax-dino15", key: "dino_15s", label: "DINOv2 15 s 一致性 ↑", fmt: f3 },
      { grp: "legend-axes-4", id: "chart-ax-flow", titleId: "title-ax-flow", key: "raft_flow", label: "光流幅值 p95（%H/s）", fmt: (v) => f1(v) + "%" },
      { grp: "legend-axes-4", id: "chart-ax-camr2", titleId: "title-ax-camr2", key: "cam_r2", label: "相机运动拟合 R² ↑", fmt: f2 },
      { grp: "legend-axes-4", id: "chart-ax-ewarp", titleId: "title-ax-ewarp", key: "e_warp", label: "扭曲误差 E_warp ↓", fmt: f3 },
      { grp: "legend-axes-4", id: "chart-ax-smooth", titleId: "title-ax-smooth", key: "motion_smooth", label: "运动平滑度 ↑", fmt: f3 },
    ];

    const sumAxes = (sl && sl.summary) || {};
    const axModelH = (m) => {
      const mh = sumAxes[m] && isNum(sumAxes[m].horizon_s) && sumAxes[m].horizon_s > 0 ? sumAxes[m].horizon_s : tAxis.max;
      return Math.min(tAxis.max, mh);
    };
    const drawnByGrp = {};
    const bandInGrp = {};

    for (const p of panels) {
      const hasPrimary = curves[p.key] && Object.keys(curves[p.key]).length > 0;
      const kUse = hasPrimary ? p.key : (p.fb && curves[p.fb] && Object.keys(curves[p.fb]).length > 0 ? p.fb : null);
      const titleEl = p.titleId ? $(p.titleId) : null;
      const effLabel = !hasPrimary && kUse && p.fbLabel ? p.fbLabel : p.label;
      if (titleEl) titleEl.textContent = effLabel;

      const cMap = kUse ? curves[kUse] : null;
      const drawnModels = cMap ? models.filter((m) => cMap[m] && cMap[m].length) : [];
      if (!drawnByGrp[p.grp]) drawnByGrp[p.grp] = new Set();
      drawnModels.forEach((m) => drawnByGrp[p.grp].add(m));

      const series = drawnModels.map((m) => {
        const mH = axModelH(m);
        const pts = (cMap[m] || []).filter((pt) => pt && isNum(pt[0]) && pt[0] <= mH + 0.5);
        return {
          name: mMeta(m).label,
          short: mMeta(m).short,
          color: mMeta(m).color,
          dash: mMeta(m).dash,
          points: pts.length ? pts : cMap[m],
        };
      });

      const showBand = state.showRef && hCur > 60 && kUse && refAll[kUse];
      const refBand = showBand
        ? Object.assign({}, refAll[kUse], { label: bandLabel, shortHorizon: true, xMax: 60 })
        : null;
      if (refBand) bandInGrp[p.grp] = true;

      const refs = [];
      if (p.ref0 !== undefined) refs.push({ y: p.ref0 });
      if (p.ref0OnlyKey && kUse === p.ref0OnlyKey) refs.push({ y: 0 });

      C.line($(p.id), {
        height: 205,
        legend: false,
        x: smallXAxis,
        y: { format: p.fmt, tickFormat: fmtSig2 },
        series,
        stationaryBand: refBand,
        ref: refs,
        showCI: state.showCI,
        showN: state.estimator === "alive",
        tipX: (t) => `t ≈ ${Math.round(t)} s`,
        tipN: state.estimator === "alive" ? (n) => ` · n=${n}` : undefined,
        tableStep: 2,
        aria: effLabel,
      });
    }

    for (const lid of ["legend-axes-1", "legend-axes-2", "legend-axes-3", "legend-axes-4"]) {
      const box = $(lid);
      if (!box) continue;
      box.textContent = "";
      const grpModels = orderModels([...(drawnByGrp[lid] || [])]);
      for (const m of grpModels) {
        const it = document.createElement("span");
        it.className = "viz-legend-item";
        it.innerHTML = `<span class="viz-legend-key${mMeta(m).dash ? " dash" : ""}" style="--k:${mMeta(m).color}"></span>${esc(mMeta(m).short)}`;
        box.appendChild(it);
      }
      if (lid === "legend-axes-1" && bandInGrp[lid]) {
        const it = document.createElement("span");
        it.className = "viz-legend-item";
        it.innerHTML = `<span class="viz-legend-key band"></span>${esc(bandLabel)}`;
        box.appendChild(it);
      }
    }
  }

  /* ---- 5. Shared Interactive Filmstrip Explorer (Phase-1 & Phase-2) ---- */
  function resolveStripStatus(info, regHorizon) {
    if (!info || typeof info !== "object") return { tag: "状态未知", cls: "neutral" };
    if (info.status === "collapsed" || isNum(info.onset)) {
      return { tag: isNum(info.onset) ? `崩溃 · ${Math.round(info.onset)} s` : "已崩溃", cls: "fail" };
    }
    if (info.status === "frozen" || isNum(info.freeze_onset)) {
      return { tag: isNum(info.freeze_onset) ? `冻结 · ${Math.round(info.freeze_onset)} s` : "运动冻结", cls: "warn" };
    }
    if (info.status === "survived") {
      if (isNum(info.duration_s) && isNum(regHorizon) && info.duration_s < regHorizon - 10) {
        return { tag: `截断 · ${Math.round(info.duration_s)} s`, cls: "neutral" };
      }
      return { tag: "全程存活", cls: "ok" };
    }
    return { tag: "状态未知", cls: "neutral" };
  }

  function defaultStripTimes(h) {
    if (h <= 65) return [0, 8, 17, 25, 34, 42, 51, 59];
    if (h <= 245) return [0, 15, 30, 60, 105, 150, 195, 235];
    return [0, 15, 30, 60, 120, 180, 240, 295];
  }

  function timeToFrac(tVal, rowTimes, maxStripT) {
    let frac = tVal / Math.max(1, maxStripT);
    if (rowTimes.length >= 2) {
      let slot = rowTimes.length - 1;
      for (let i = 0; i < rowTimes.length - 1; i++) {
        if (tVal <= rowTimes[i + 1]) {
          const seg = Math.max(1e-6, rowTimes[i + 1] - rowTimes[i]);
          slot = i + Math.max(0, (tVal - rowTimes[i]) / seg);
          break;
        }
      }
      frac = Math.max(0.01, Math.min(0.98, (slot + 0.5) / rowTimes.length));
    }
    return frac;
  }

  let cachedStripAR = "";
  let lbCtx = { items: [], idx: 0, stepScene: null };

  function injectSceneNavButtons(countEl, stepFn) {
    if (!countEl || countEl._navInjected || !countEl.parentNode || typeof countEl.parentNode.insertBefore !== "function") return;
    countEl._navInjected = true;
    const mkBtn = (txt, aria, dir) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "exp-nav-btn";
      b.textContent = txt;
      b.setAttribute("aria-label", aria);
      b.addEventListener("click", () => stepFn(dir));
      return b;
    };
    const prev = mkBtn("←", "上一场景", -1);
    const next = mkBtn("→", "下一场景", 1);
    countEl.parentNode.insertBefore(prev, countEl);
    countEl.parentNode.insertBefore(next, countEl);
  }

  function renderStripRows(cfg) {
    const rowsBox = $(cfg.rowsId);
    const metaBox = $(cfg.metaId);
    const timesEl = $(cfg.timesId);
    if (!rowsBox || !metaBox) return;
    rowsBox.textContent = "";

    const item = cfg.item;
    const regKey = cfg.regime;
    if (!item || !item.regimes || !item.regimes[regKey]) {
      metaBox.textContent = "暂无数据 · 样片";
      rowsBox.innerHTML = `<div class="viz-empty">当前筛选组合暂无样片</div>`;
      return;
    }
    const byM = item.regimes[regKey];
    const firstM = Object.values(byM)[0];
    const regH = cfg.regHorizon;
    if (regH === null) {
      metaBox.textContent = "缺少有效时长 horizon_s，暂不渲染时间轴样片";
      rowsBox.innerHTML = `<div class="viz-empty">缺少有效时长 horizon_s，暂不渲染样片</div>`;
      return;
    }

    const domTxt = cfg.domainLabel(item.domain);
    metaBox.innerHTML = `<strong>${esc(item.id)}</strong> · ${esc(domTxt)}${item.trajectory ? ` · 轨迹 <code>${esc(item.trajectory)}</code>` : ""}${item.note ? `<div class="small" style="margin-top:3px;color:var(--ink-2)">${esc(T(item.note))}</div>` : ""}${item.caption ? `<div class="muted small" style="margin-top:3px">${esc(item.caption)}</div>` : ""}`;

    const mOrder = cfg.modelPriority.filter((m) => byM[m]).concat(Object.keys(byM).filter((m) => !cfg.modelPriority.includes(m)));
    const refM = mOrder
      .map((m) => byM[m])
      .find((x) => x && x.strip_times && x.strip_times.length && (!isNum(x.horizon_s) || Math.abs(x.horizon_s - regH) <= 5)) || firstM;
    const times = (refM && refM.strip_times && refM.strip_times.length) ? refM.strip_times : defaultStripTimes(regH);
    const colsEl = timesEl ? timesEl.querySelector(".cols") : null;
    if (colsEl) {
      colsEl.style.setProperty("--n", String(times.length));
      colsEl.textContent = "";
      for (const t of times) {
        const sp = document.createElement("span");
        sp.textContent = `${Math.round(t)} s`;
        colsEl.appendChild(sp);
      }
    }

    const lbList = [];
    for (const m of mOrder) {
      const info = byM[m] || {};
      const rowTimes = (info.strip_times && info.strip_times.length) ? info.strip_times : times;
      const mDisp = cfg.modelLabel(m, regKey);
      const timesDiffer = rowTimes.length !== times.length
        || rowTimes.some((t, idx) => !isNum(times[idx]) || Math.abs(t - times[idx]) > 2);
      if (timesDiffer && rowTimes.length) {
        const rtBar = document.createElement("div");
        rtBar.className = "times p2-row-times";
        const rtSp = document.createElement("span");
        rtSp.innerHTML = `<span class="muted small">${esc(mDisp)}</span>`;
        const rtCols = document.createElement("div");
        rtCols.className = "cols";
        rtCols.style.setProperty("--n", String(rowTimes.length));
        for (const t of rowTimes) {
          const sp = document.createElement("span");
          sp.textContent = `${Math.round(t)} s`;
          rtCols.appendChild(sp);
        }
        rtBar.appendChild(rtSp);
        rtBar.appendChild(rtCols);
        rowsBox.appendChild(rtBar);
      }

      const row = document.createElement("div");
      row.className = "row";

      const lab = document.createElement("div");
      lab.className = "lab";
      const rowH = isNum(info.horizon_s) && info.horizon_s > 0 ? info.horizon_s : regH;
      const maxStripT = Math.max(rowH, (rowTimes[rowTimes.length - 1] || 0));
      const st = resolveStripStatus(info, rowH);
      const hBadge = Math.abs(rowH - regH) > 5 ? `<span class="tag neutral">上限 ${esc(Math.round(rowH))} s</span>` : "";
      const statBits = [];
      if (info.fail_mode && info.fail_mode !== "none") statBits.push(fmLabel(info.fail_mode));
      if (isNum(info.qast_musiq)) statBits.push(`QAST ${f1(info.qast_musiq)} s`);
      else if (isNum(info.qast_clean)) statBits.push(`QAST ${f1(info.qast_clean)} s`);
      if (isNum(info.bad_frac)) statBits.push(`坏帧 ${pct0(info.bad_frac)}`);

      lab.innerHTML = `<div class="lab-head"><span class="key" style="--k:${mMeta(m).color}"></span>${esc(mDisp)}</div>
        <div class="lab-badges"><span class="tag ${st.cls}">${esc(st.tag)}</span>${hBadge}</div>
        ${statBits.length ? `<div class="lab-stat">${esc(statBits.join(" · "))}</div>` : ""}`;

      const sw = document.createElement("div");
      sw.className = "strip-wrap";
      if (cachedStripAR) sw.style.aspectRatio = cachedStripAR;
      const rawImg = typeof info.img === "string" ? info.img.trim() : "";
      if (!rawImg) {
        sw.innerHTML = `<div class="viz-empty" style="padding:12px">样片缺失</div>`;
      } else {
        const imgSrc = rawImg.startsWith("img/") ? rawImg : "img/" + rawImg;
        const lbTitle = `${cfg.prefix ? cfg.prefix + " · " : ""}${item.id} · ${mDisp} · ${rShort(regKey)} (seed ${info.seed ?? "–"})`;
        const lbIdx = lbList.length;
        lbList.push({ src: imgSrc, title: lbTitle, el: sw });

        const img = document.createElement("img");
        img.loading = "lazy";
        img.alt = `${item.id} ${mDisp} 8 帧时序样片`;
        img.onload = () => {
          if (!cachedStripAR && img.naturalWidth > 0 && img.naturalHeight > 0) {
            cachedStripAR = `${img.naturalWidth} / ${img.naturalHeight}`;
            sw.style.aspectRatio = cachedStripAR;
          }
        };
        const openFn = () => {
          lbCtx = { items: lbList, idx: lbIdx, stepScene: cfg.stepScene || null };
          openLightbox(imgSrc, lbTitle, sw);
        };
        const keyFn = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openFn();
          }
        };
        img.onerror = () => {
          sw.removeAttribute("tabindex");
          sw.removeAttribute("role");
          sw.removeAttribute("aria-label");
          sw.removeEventListener("click", openFn);
          sw.removeEventListener("keydown", keyFn);
          sw.innerHTML = `<div class="viz-empty" style="padding:12px">无法加载样片</div>`;
        };
        img.src = imgSrc;
        sw.appendChild(img);

        if (isNum(info.onset) && info.onset <= maxStripT) {
          const frac = timeToFrac(info.onset, rowTimes, maxStripT);
          const shade = document.createElement("div");
          shade.className = "onset-shade";
          shade.style.left = (frac * 100).toFixed(2) + "%";
          sw.appendChild(shade);
          const pin = document.createElement("div");
          pin.className = "onset-pin";
          pin.style.left = (frac * 100).toFixed(2) + "%";
          pin.setAttribute("data-label", `${Math.round(info.onset)} s`);
          sw.appendChild(pin);
        }
        if (isNum(info.freeze_onset) && info.freeze_onset <= maxStripT) {
          const fFrac = timeToFrac(info.freeze_onset, rowTimes, maxStripT);
          if (!isNum(info.onset)) {
            const fShade = document.createElement("div");
            fShade.className = "onset-shade freeze";
            fShade.style.left = (fFrac * 100).toFixed(2) + "%";
            sw.appendChild(fShade);
          }
          const fPin = document.createElement("div");
          fPin.className = "onset-pin freeze";
          fPin.style.left = (fFrac * 100).toFixed(2) + "%";
          fPin.setAttribute("data-label", `冻结 ${Math.round(info.freeze_onset)} s`);
          sw.appendChild(fPin);
        }

        sw.setAttribute("tabindex", "0");
        sw.setAttribute("role", "button");
        sw.setAttribute("aria-label", `放大查看 ${item.id} ${mDisp} 样片`);
        sw.addEventListener("click", openFn);
        sw.addEventListener("keydown", keyFn);
      }
      row.appendChild(lab);
      row.appendChild(sw);
      rowsBox.appendChild(row);
    }
  }

  function initExplorer() {
    const primaryStrips = Array.isArray(D.strips) ? D.strips : [];
    const earlyStrips = (D.early_wave1 && Array.isArray(D.early_wave1.strips)) ? D.early_wave1.strips : [];
    const domSel = $("exp-domain");
    const scSel = $("exp-scene");
    const regSel = $("exp-regime");
    if (!domSel || !scSel || !regSel) return;

    const cohorts = [{ id: "primary", label: `主队列（${primaryStrips.length}）`, strips: primaryStrips }];
    if (earlyStrips.length) {
      cohorts.push({ id: "early_wave1", label: `新 7 域首批（${earlyStrips.length}）`, strips: earlyStrips });
    }
    const cohortWrap = $("exp-cohort-wrap");
    const cohortBox = $("ctrl-exp-cohort");
    if (cohortWrap && cohortBox) {
      if (cohorts.length > 1) {
        cohortWrap.classList.remove("is-hidden");
        cohortBox.textContent = "";
        for (const coh of cohorts) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "pill";
          b.dataset.cohort = coh.id;
          b.textContent = coh.label;
          b.setAttribute("aria-pressed", String(coh.id === state.expCohort));
          b.addEventListener("click", () => {
            state.expCohort = coh.id;
            state.expDomain = "all";
            state.expScene = "";
            for (const el of cohortBox.children) {
              el.setAttribute("aria-pressed", String((el.dataset && el.dataset.cohort) === coh.id));
            }
            rebuildDomains();
          });
          cohortBox.appendChild(b);
        }
      } else {
        cohortWrap.classList.add("is-hidden");
      }
    }

    function activeStrips() {
      const found = cohorts.find((c) => c.id === state.expCohort);
      return found ? found.strips : primaryStrips;
    }

    function stepScene(dir) {
      const opts = [...scSel.children].filter((c) => c.tagName === "OPTION");
      if (!opts.length) return;
      const cur = opts.findIndex((o) => o.value === state.expScene);
      const next = (cur + dir + opts.length) % opts.length;
      state.expScene = opts[next].value;
      scSel.value = state.expScene;
      refreshRegimes();
    }

    function rebuildDomains() {
      const strips = activeStrips();
      const doms = ["all"].concat([...new Set(strips.map((s) => s.domain))].sort());
      domSel.textContent = "";
      for (const d of doms) {
        const o = document.createElement("option");
        o.value = d;
        o.textContent = dLabel(d);
        domSel.appendChild(o);
      }
      if (!doms.includes(state.expDomain)) state.expDomain = "all";
      domSel.value = state.expDomain;
      refreshScenes();
    }

    function refreshScenes() {
      const strips = activeStrips();
      const filtered = (state.expDomain === "all" ? strips : strips.filter((s) => s.domain === state.expDomain))
        .slice().sort((a, b) => String(a.domain || "").localeCompare(String(b.domain || "")) || String(a.id || "").localeCompare(String(b.id || "")));
      scSel.textContent = "";
      for (const s of filtered) {
        const o = document.createElement("option");
        o.value = s.id;
        const prefix = state.expDomain === "all" && s.domain ? `${s.domain} · ` : "";
        o.textContent = `${prefix}${s.id}${s.trajectory ? " · " + s.trajectory : ""}`;
        scSel.appendChild(o);
      }
      if (!filtered.some((s) => s.id === state.expScene)) {
        state.expScene = filtered[0] ? filtered[0].id : "";
      }
      scSel.value = state.expScene;
      const cntEl = $("exp-count");
      if (cntEl) {
        cntEl.textContent = `${filtered.length} 个场景`;
        injectSceneNavButtons(cntEl, stepScene);
      }
      refreshRegimes();
    }

    function refreshRegimes() {
      const strips = activeStrips();
      const item = strips.find((s) => s.id === state.expScene);
      const rList = item && item.regimes ? Object.keys(item.regimes) : [];
      regSel.textContent = "";
      for (const r of rList) {
        const o = document.createElement("option");
        o.value = r;
        o.textContent = rShort(r);
        regSel.appendChild(o);
      }
      if (!rList.includes(state.expRegime)) state.expRegime = rList[0] || "";
      regSel.value = state.expRegime;
      renderExplorerRows();
    }

    function renderExplorerRows() {
      const strips = activeStrips();
      const item = strips.find((s) => s.id === state.expScene);
      renderStripRows({
        rowsId: "exp-rows",
        metaId: "exp-meta",
        timesId: "exp-times",
        item,
        regime: state.expRegime,
        regHorizon: getRegimeHorizon(state.expRegime),
        modelPriority: ["Model-S", "Model-S-T2V", "Model-M", "Model-M-C2", "Model-M-Sink3", "Model-L", "Model-L-Mem", "LL2", "MG35"],
        domainLabel: dLabel,
        modelLabel: (m) => mMeta(m).label,
        prefix: "",
        stepScene,
      });
    }

    domSel.addEventListener("change", (e) => { state.expDomain = e.target.value; refreshScenes(); });
    scSel.addEventListener("change", (e) => { state.expScene = e.target.value; refreshRegimes(); });
    regSel.addEventListener("change", (e) => { state.expRegime = e.target.value; renderExplorerRows(); });
    rebuildDomains();
  }

  /* ---- Lightbox with focus restore & keyboard navigation (↑/↓ models, ←/→ scenes) ---- */
  let lastFocusEl = null;
  function openLightbox(src, title, triggerEl) {
    const lb = $("lightbox");
    if (!lb) return;
    lastFocusEl = triggerEl || (typeof document !== "undefined" ? document.activeElement : null) || null;
    if ($("lb-title")) $("lb-title").textContent = title;
    if ($("lb-img")) {
      $("lb-img").src = src;
      $("lb-img").alt = title;
    }
    lb.classList.add("open");
    if ($("lb-close") && typeof $("lb-close").focus === "function") $("lb-close").focus();
  }
  function initLightbox() {
    const lb = $("lightbox");
    if (!lb) return;
    const close = () => {
      lb.classList.remove("open");
      if (lastFocusEl && typeof lastFocusEl.focus === "function") lastFocusEl.focus();
      lastFocusEl = null;
    };
    const closeBtn = $("lb-close");
    if (closeBtn) closeBtn.addEventListener("click", close);
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") { close(); return; }
      if ((e.key === "ArrowUp" || e.key === "ArrowDown") && lbCtx.items && lbCtx.items.length > 1) {
        e.preventDefault();
        const dir = e.key === "ArrowDown" ? 1 : -1;
        lbCtx.idx = (lbCtx.idx + dir + lbCtx.items.length) % lbCtx.items.length;
        const it = lbCtx.items[lbCtx.idx];
        if ($("lb-title")) $("lb-title").textContent = it.title;
        if ($("lb-img")) { $("lb-img").src = it.src; $("lb-img").alt = it.title; }
      } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && typeof lbCtx.stepScene === "function") {
        e.preventDefault();
        lbCtx.stepScene(e.key === "ArrowRight" ? 1 : -1);
        close();
      }
    });
  }

  /* ---- 6. Exp 4 Probes, Official GPU VBench, VLM Arena & R11 Parity (4 isolated renderers) ---- */
  function renderExp4Probes() {
    const pr = D.probes || {};
    const ops = Array.isArray(pr.operators) ? pr.operators.filter((o) => o && typeof o === "object") : [];
    const probeRegLabel = (reg) => ({
      unanchored: "无锚点滑窗",
      native: "原生部署",
      native_i2v: "原生部署 (I2V)",
      native_prefix: "原生常驻前缀",
      memory_on: "显式视锥记忆开",
      native_sink: "原生注意力汇",
      sink_off_la24: "关汇等滑窗",
      sink_off: "关汇扩滑窗",
      mosaic_on: "3D 记忆开",
      mosaic_off: "3D 记忆关",
    }[reg] || rShort(reg));

    const w3Arms = Array.isArray(pr.all_arms) ? pr.all_arms.filter((a) => a && typeof a === "object") : [];
    const w3Ctrls = Array.isArray(pr.controls) ? pr.controls.filter((c) => c && typeof c === "object") : [];
    const w3ZhBase = Array.isArray(pr.zero_hook_checks) ? pr.zero_hook_checks.filter((z) => z && typeof z === "object") : [];
    const w3ZhCtrl = w3Ctrls.flatMap((c) =>
      (Array.isArray(c.zero_hook_checks) ? c.zero_hook_checks : [])
        .filter((z) => z && typeof z === "object")
        .map((z) => Object.assign({ label: c.label }, z))
    );
    const w3ZhAll = w3ZhBase.concat(w3ZhCtrl);
    const hasWave3Probes = w3Arms.some((a) =>
      ["Model-L-Mem", "LL2", "MG35"].includes(a.model)
      || ["native_sink", "sink_off_la24", "sink_off", "mosaic_on", "mosaic_off", "memory_on"].includes(a.regime)
    ) || w3Ctrls.length > 0 || w3ZhAll.length > 0;

    let seriesCount = 0;
    if (ops.length) {
      const cats = ops.map((o) => ({ label: T(o.label), sub: o.unit || "" }));
      const series = ["Model-S", "Model-M", "Model-L"].map((m) => ({
        name: mMeta(m).short,
        color: mMeta(m).color,
        values: ops.map((o) => o[m]),
      }));
      const p2Exp4 = D.phase2 && D.phase2.exp4_memory_operators;
      const p2Ops = p2Exp4 && p2Exp4.operators && typeof p2Exp4.operators === "object" ? p2Exp4.operators : null;
      const lmemDirect = ops.some((o) => isNum(ciVal(o["Model-L-Mem"])));
      const lmemVals = ops.map((o) => {
        if (o["Model-L-Mem"] !== undefined && o["Model-L-Mem"] !== null) return o["Model-L-Mem"];
        if (!p2Ops) return null;
        if (o.metric_key === "lambda_slow" && p2Ops.lambda_drift && isNum(p2Ops.lambda_drift.mem_on_mean)) {
          return p2Ops.lambda_drift.mem_on_mean;
        }
        if (o.metric_key === "Lambda_1_x10" && p2Ops.Lambda_1 && isNum(p2Ops.Lambda_1.mem_on_mean)) {
          return p2Ops.Lambda_1.mem_on_mean * 10;
        }
        if (!o.metric_key) {
          const lbl = String(o.label || "");
          if ((lbl.includes("慢色漂") || lbl.includes("λ_slow") || lbl.includes("lambda_drift")) && p2Ops.lambda_drift && isNum(p2Ops.lambda_drift.mem_on_mean)) {
            return p2Ops.lambda_drift.mem_on_mean;
          }
          if ((lbl.includes("Λ₁") || lbl.includes("Lambda")) && p2Ops.Lambda_1 && isNum(p2Ops.Lambda_1.mem_on_mean)) {
            const scale = lbl.includes("×10") || String(o.unit || "").includes("0.1/s") ? 10 : 1;
            return p2Ops.Lambda_1.mem_on_mean * scale;
          }
        }
        return null;
      });
      const hasLmemOps = lmemVals.some((v) => isNum(ciVal(v)));
      if (hasLmemOps) {
        const nP2Ops = !lmemDirect && p2Exp4 && isNum(p2Exp4.n_paired_scenes) ? ` (n=${p2Exp4.n_paired_scenes})` : "";
        series.push({
          name: `${mMeta("Model-L-Mem").short}${nP2Ops}`,
          color: mMeta("Model-L-Mem").color,
          values: lmemVals,
        });
      }
      for (const extraM of ["LL2", "MG35"]) {
        const vals = ops.map((o) => (o[extraM] !== undefined ? o[extraM] : null));
        if (vals.some((v) => isNum(ciVal(v)))) {
          series.push({
            name: mMeta(extraM).short,
            color: mMeta(extraM).color,
            values: vals,
          });
        }
      }
      seriesCount = series.length;
      C.groupedBar($("chart-probes-bar"), {
        height: series.length <= 3 ? 230 : (series.length >= 5 ? 255 : 235),
        categories: cats,
        series,
        compactNulls: series.length >= 4,
        showCI: state.showCI,
        aria: `${series.length >= 5 ? "全架构" : "跨尺度"}动力学算子${pr.regime ? " (" + rShort(pr.regime) + ")" : ""}`,
      });
    } else {
      C.groupedBar($("chart-probes-bar"), { categories: [], series: [], emptyText: "暂无数据 · 动力学探针" });
    }

    const prHint = $("probes-drawer-hint");
    if (prHint) {
      prHint.textContent = hasWave3Probes
        ? "阻尼 λ · 混沌 Λ₁ · 全架构与机制消融 · 前缀分解 · 跨尺度弹性"
        : "阻尼 λ · 混沌 Λ₁ · 前缀分解 · 跨尺度弹性";
    }
    const prH3 = $("probes-h3-title");
    if (prH3) {
      prH3.textContent = (hasWave3Probes || seriesCount >= 4)
        ? "动力学探针（Exp 4）：全架构算子与跨尺度弹性"
        : "动力学探针（Exp 4）：跨尺度算子与弹性";
    }

    const ps = Array.isArray(pr.prefix_split) ? pr.prefix_split.filter((x) => x && typeof x === "object") : [];
    if (ps.length) {
      const hP = isNum(pr.horizon_s) ? pr.horizon_s : defaultHorizon;
      C.groupedBar($("chart-prefix-split"), {
        height: 230,
        categories: ps.map((x) => ({ label: T(x.arm), sub: T(x.note || "") })),
        series: [
          { name: `RMST (${hP}s)`, color: "var(--c-metric-1, var(--ink-2))", values: ps.map((x) => x.rmst300) },
          { name: "QAST-MUSIQ (s)", color: "var(--c-metric-2, var(--ink-3))", values: ps.map((x) => x.qast_musiq) },
        ],
        showCI: state.showCI,
        y: secAxis(hP, "秒 (s)"),
        aria: `${mMeta("Model-L").short} 前缀分解`,
      });
    } else {
      C.groupedBar($("chart-prefix-split"), { categories: [], series: [], emptyText: `暂无数据 · ${mMeta("Model-L").short} 前缀分解` });
    }

    const vBox = $("probes-verdicts");
    if (vBox) {
      vBox.textContent = "";
      if (pr.regime) {
        const regTag = document.createElement("span");
        regTag.className = "tag neutral";
        regTag.textContent = `三尺度对照条件：${rShort(pr.regime)}`;
        vBox.appendChild(regTag);
      }
      const opRegs = (pr.operator_regimes && typeof pr.operator_regimes === "object") ? pr.operator_regimes : {};
      let addedExtraReg = false;
      for (const em of ["Model-L-Mem", "LL2", "MG35"]) {
        if (opRegs[em]) {
          addedExtraReg = true;
          const sp = document.createElement("span");
          sp.className = "tag neutral";
          sp.textContent = `${mMeta(em).short}：${probeRegLabel(opRegs[em])}`;
          vBox.appendChild(sp);
        }
      }
      if (addedExtraReg && hasWave3Probes) {
        const unitTag = document.createElement("span");
        unitTag.className = "tag neutral";
        unitTag.textContent = "柱图 λ 为每块口径，跨块长连续时间 λ_1s 见下方全架构表";
        vBox.appendChild(unitTag);
      }
      const vd = pr.verdicts || {};
      const entries = [
        ["H1 锚点 vs 规模", vd.H1_scale_vs_anchor],
        ["H9 动力学算子", vd.H9_dynamical_operators],
        ["H10 前缀键-值分解", vd.H10_prefix_decomposition || vd.H10_prefix_key_vs_value],
      ];
      for (const [vlbl, vval] of entries) {
        if (!vval) continue;
        const st = String(vval);
        const cls = st === "SUPPORTED" ? "ok" : st === "FALSIFIED" || st === "FALSIFIED_OR_WEAK" ? "fail" : "warn";
        const zh = st === "SUPPORTED" ? "支持" : st === "FALSIFIED" || st === "FALSIFIED_OR_WEAK" ? "证伪" : "证据不足";
        const sp = document.createElement("span");
        sp.className = "tag " + cls;
        sp.title = st;
        sp.textContent = `${vlbl}：${zh}`;
        vBox.appendChild(sp);
      }
    }

    const ptb = $("table-probes");
    if (ptb) {
      const elas = Array.isArray(pr.elasticity) ? pr.elasticity.filter((r) => r && typeof r === "object") : [];
      if (elas.length) {
        ptb.innerHTML = `<thead><tr><th>动力学量</th><th>层级</th><th class="num">${esc(mMeta("Model-S").short)}</th><th class="num">${esc(mMeta("Model-M").short)}</th><th class="num">${esc(mMeta("Model-L").short)}</th><th class="num">Page's L p</th><th>解读</th></tr></thead><tbody></tbody>`;
        const b = ptb.querySelector("tbody");
        for (const r of elas) {
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><strong>${esc(T(r.metric))}</strong></td><td>${esc(r.layer || "–")}</td>
            <td class="num">${esc(r.s_str || f3(r["Model-S"]))}</td><td class="num">${esc(r.m_str || f3(r["Model-M"]))}</td><td class="num">${esc(r.l_str || f3(r["Model-L"]))}</td>
            <td class="num">${esc(fp(r.page_L_p))}</td><td class="small muted">${esc(T(r.note || ""))}</td>`;
          b.appendChild(tr);
        }
      } else {
        ptb.innerHTML = `<tbody><tr><td class="muted" style="text-align:center;padding:16px">暂无数据 · 跨尺度弹性表</td></tr></tbody>`;
      }
    }

    const w3ProbeCard = $("card-probes-w3-ablations");
    const isZhPass = (z) => Boolean(z && (z.passed === true || (z.passed !== false && ["pass", "passed", "ok"].includes(String(z.status || "").toLowerCase()))));
    if (w3ProbeCard) {
      if (!hasWave3Probes) {
        w3ProbeCard.classList.add("is-hidden");
      } else {
        w3ProbeCard.classList.remove("is-hidden");
        const pillsBox = $("probes-w3-meta-pills");
        if (pillsBox) {
          const uniqArch = [...new Set(w3Arms.map((a) => a.model).filter(Boolean))];
          const chips = [
            `<span class="qc-pill">覆盖架构：<strong>${esc(uniqArch.length)}</strong></span>`,
            `<span class="qc-pill">探针机制臂：<strong>${esc(w3Arms.length)}</strong></span>`,
          ];
          if (w3Ctrls.length) {
            chips.push(`<span class="qc-pill">敏感性对照：<strong>${esc(w3Ctrls.length)}</strong> 组</span>`);
          }
          if (w3ZhAll.length) {
            const passedZh = w3ZhAll.filter(isZhPass).length;
            const anyFailZh = w3ZhAll.some((z) => z.passed === false);
            const zhCls = anyFailZh ? "fail" : (passedZh === w3ZhAll.length ? "ok" : "warn");
            chips.push(`<span class="tag ${zhCls}">零挂钩校验：${esc(passedZh)}/${esc(w3ZhAll.length)} 通过</span>`);
          }
          pillsBox.innerHTML = chips.join("");
        }

        const fmtOpCell = (v, fn) => {
          const val = ciVal(v);
          if (!isNum(val)) return "–";
          const ci = ciStr(v, fn);
          return ci ? `${esc(fn(val))} <span class="muted">${esc(ci)}</span>` : esc(fn(val));
        };

        const ablTb = $("table-probes-w3-ablations");
        if (ablTb) {
          ablTb.innerHTML = `<thead><tr>
            <th>架构与机制臂</th><th>驱逐窗 / 块长</th><th class="num">n</th>
            <th class="num">λ<sub>slow</sub> (/blk)</th><th class="num">λ<sub>1s</sub> (/s)</th><th class="num">τ<sub>u</sub> (s)</th>
            <th class="num">出窗留存</th><th class="num">λ<sub>unnat</sub></th><th class="num">Λ₁ (/s)</th>
          </tr></thead><tbody></tbody>`;
          const b = ablTb.querySelector("tbody");
          for (const a of w3Arms) {
            const winParts = [];
            if (isNum(a.window_blocks)) winParts.push(`窗=${a.window_blocks} blk`);
            if (isNum(a.dt_block_s)) winParts.push(`Δt=${f2(a.dt_block_s)}s`);
            const winStr = winParts.length ? winParts.join(" · ") : "–";
            const nBits = [];
            if (isNum(a.n_runs_imp)) nBits.push(String(a.n_runs_imp));
            else if (isNum(a.n_runs_chaos)) nBits.push(String(a.n_runs_chaos));
            if (isNum(a.n_exact_pairs) && a.n_exact_pairs > 0) nBits.push(`精确配对 ${a.n_exact_pairs}`);
            const descTag = a.descriptive_only === true ? ' <span class="tag warn">仅描述</span>' : "";
            const satTag = isNum(a.n_saturated_in_1blk) && a.n_saturated_in_1blk > 0
              ? ` <span class="tag warn">1块饱和 ${esc(a.n_saturated_in_1blk)}</span>` : "";
            const tr = document.createElement("tr");
            tr.innerHTML = `<td><span class="key" style="--k:${mMeta(a.model).color};margin-right:6px"></span><strong>${esc(mMeta(a.model).short)}</strong> · ${esc(probeRegLabel(a.regime))}${descTag}${satTag}${a.evict_note ? `<div class="small muted">${esc(a.evict_note)}</div>` : ""}</td>
              <td class="small muted">${esc(winStr)}</td>
              <td class="num">${esc(nBits.length ? nBits.join(" / ") : "–")}</td>
              <td class="num"><strong>${fmtOpCell(a.lambda_slow, f3)}</strong></td>
              <td class="num">${fmtOpCell(a.lambda_1s_slow, f3)}</td>
              <td class="num">${fmtOpCell(a.tau_s_slow, f1)}</td>
              <td class="num">${fmtOpCell(a.post_evict_retention, f3)}</td>
              <td class="num">${fmtOpCell(a.lambda_unnat, f3)}</td>
              <td class="num"><strong>${fmtOpCell(a.Lambda_1, f3)}</strong></td>`;
            b.appendChild(tr);
          }
        }

        const ctrlWrap = $("probes-w3-controls-wrap");
        const ctrlTb = $("table-probes-w3-controls");
        const ctrlRows = [];
        for (const c of w3Ctrls) {
          const cArms = Array.isArray(c.arms) ? c.arms.filter((a) => a && typeof a === "object") : [];
          for (const a of cArms) ctrlRows.push({ label: c.label, arm: a });
        }
        if (ctrlWrap && ctrlTb) {
          if (!ctrlRows.length) {
            ctrlWrap.classList.add("is-hidden");
          } else {
            ctrlWrap.classList.remove("is-hidden");
            ctrlTb.innerHTML = `<thead><tr>
              <th>敏感性对照项</th><th>模型与臂</th><th class="num">n</th>
              <th class="num">λ<sub>slow</sub></th><th class="num">Δλ<sub>slow</sub> (vs 主臂)</th>
              <th class="num">出窗留存</th><th class="num">Λ₁ (/s)</th><th class="num">ΔΛ₁ (vs 主臂)</th>
            </tr></thead><tbody></tbody>`;
            const cb = ctrlTb.querySelector("tbody");
            for (const { label, arm: a } of ctrlRows) {
              const refArm = w3Arms.find((x) => x.model === a.model && x.regime === a.regime) || null;
              const slowVal = ciVal(a.lambda_slow);
              const refSlow = refArm ? ciVal(refArm.lambda_slow) : null;
              const dSlow = isNum(slowVal) && isNum(refSlow) ? slowVal - refSlow : null;
              const l1Val = ciVal(a.Lambda_1);
              const refL1 = refArm ? ciVal(refArm.Lambda_1) : null;
              const dL1 = isNum(l1Val) && isNum(refL1) ? l1Val - refL1 : null;
              const nC = a.n_runs_imp ?? a.n_runs_chaos;
              const descNote = isNum(nC) && nC < 6 ? ' <span class="tag warn">仅描述</span>' : "";
              const tr = document.createElement("tr");
              tr.innerHTML = `<td><strong>${esc(T(label))}</strong>${descNote}</td>
                <td><span class="key" style="--k:${mMeta(a.model).color};margin-right:6px"></span>${esc(mMeta(a.model).short)} · ${esc(probeRegLabel(a.regime))}</td>
                <td class="num">${esc(nC ?? "–")}</td>
                <td class="num">${fmtOpCell(a.lambda_slow, f3)}</td>
                <td class="num">${isNum(dSlow) ? esc(signed(dSlow, f3)) : '<span class="muted">–</span>'}</td>
                <td class="num">${fmtOpCell(a.post_evict_retention, f3)}</td>
                <td class="num">${fmtOpCell(a.Lambda_1, f3)}</td>
                <td class="num">${isNum(dL1) ? esc(signed(dL1, f3)) : '<span class="muted">–</span>'}</td>`;
              cb.appendChild(tr);
            }
          }
        }

        const zhWrap = $("probes-w3-zerohook-wrap");
        const zhTb = $("table-probes-w3-zerohook");
        if (zhWrap && zhTb) {
          if (!w3ZhAll.length) {
            zhWrap.classList.add("is-hidden");
          } else {
            zhWrap.classList.remove("is-hidden");
            zhTb.innerHTML = `<thead><tr><th>校验项</th><th>模型与臂</th><th class="num">校验数</th><th class="num">最大数值偏差</th><th>状态</th><th>说明</th></tr></thead><tbody></tbody>`;
            const zb = zhTb.querySelector("tbody");
            for (const z of w3ZhAll) {
              const okZ = isZhPass(z);
              const failZ = z.passed === false;
              const stCls = failZ ? "fail" : (okZ ? "ok" : "warn");
              const stTxt = failZ ? "未通过" : (okZ ? "通过" : String(z.status || "待核验"));
              const diffStr = isNum(z.max_abs_diff)
                ? `max|Δ|=${z.max_abs_diff.toExponential(1)}`
                : (isNum(z.mae) ? `MAE=${z.mae.toExponential(1)}` : "–");
              const tr = document.createElement("tr");
              tr.innerHTML = `<td><strong>${esc(T(z.label || z.case_id || "Zero-Hook"))}</strong></td>
                <td>${z.model ? `<span class="key" style="--k:${mMeta(z.model).color};margin-right:6px"></span>${esc(mMeta(z.model).short)}` : "–"}${z.regime ? ` · ${esc(probeRegLabel(z.regime))}` : ""}</td>
                <td class="num">${esc(z.n_checks ?? "–")}</td>
                <td class="num">${esc(diffStr)}</td>
                <td><span class="tag ${stCls}">${esc(stTxt)}</span></td>
                <td class="small muted">${esc(z.note ? T(z.note) : "–")}</td>`;
              zb.appendChild(tr);
            }
          }
        }
      }
    }
  }

  function renderVBenchSection() {
    const vb = D.vbench || {};
    const vbDims = Array.isArray(vb.dimensions) ? vb.dimensions.filter((d) => d && typeof d === "object") : [];
    const vbTitle = $("title-vbench");
    if (vbTitle) {
      vbTitle.textContent = `官方 GPU VBench 维度得分（${vb.scope || "主基准"} · 崩溃前 5 s 切片）`;
    }
    if (vbDims.length) {
      const vbModels = CORE6_ORDER.filter((m) => vbDims.some((d) => isNum(ciVal(d[m]))));
      const plotModels = vbModels.length ? vbModels : ["Model-S", "Model-M", "Model-L"];
      const vbMax = Math.max(
        1,
        ...vbDims.flatMap((d) => plotModels.map((m) => ciVal(d[m])).filter(isNum))
      );
      const vbY = vbMax <= 1.05 ? { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], format: f2 } : { format: f1 };
      C.groupedBar($("chart-vbench"), {
        height: plotModels.length >= 5 ? 255 : 235,
        categories: vbDims.map((d) => ({ label: d.label })),
        series: plotModels.map((m) => ({
          name: mMeta(m).short,
          color: mMeta(m).color,
          values: vbDims.map((d) => d[m]),
        })),
        y: vbY,
        showCI: state.showCI,
        aria: "官方 GPU VBench 维度得分",
      });
    } else {
      C.groupedBar($("chart-vbench"), { categories: [], series: [], emptyText: "暂无数据 · 官方 GPU VBench" });
    }
  }

  /* Atomic single-object VLM Arena scope resolver: NEVER mixes global Elo with another regime's CIs or diagnostics! */
  function resolveVlmScope(vlm, activeRegime) {
    if (!vlm || typeof vlm !== "object") return { key: null, entry: null, isFallback: true };
    const byReg = (vlm.by_regime && typeof vlm.by_regime === "object") ? vlm.by_regime : {};
    const hasContent = (ent) => Boolean(
      ent && typeof ent === "object" && (
        (Array.isArray(ent.dimensions) && ent.dimensions.length)
        || (ent.overall_elo && Object.keys(ent.overall_elo).length)
      )
    );
    if (hasContent(byReg[activeRegime])) {
      return { key: activeRegime, entry: byReg[activeRegime], isFallback: false };
    }
    const EXACT_ALIAS = {
      stationary_id: "stationary",
      stationary: "stationary_id",
      native: "native_i2v",
      native_i2v: "native",
    };
    const altKey = EXACT_ALIAS[activeRegime];
    if (altKey && hasContent(byReg[altKey])) {
      return { key: altKey, entry: byReg[altKey], isFallback: false };
    }
    const pKey = vlm.primary_regime && hasContent(byReg[vlm.primary_regime])
      ? vlm.primary_regime
      : Object.keys(byReg).find((k) => hasContent(byReg[k])) || null;
    if (pKey) {
      return { key: pKey, entry: byReg[pKey], isFallback: true };
    }
    if (hasContent(vlm)) {
      const k0 = vlm.primary_regime || "default";
      return { key: k0, entry: vlm, isFallback: activeRegime !== k0 };
    }
    return { key: null, entry: null, isFallback: true };
  }

  function renderVlmArenaSection() {
    const vlm = D.vlm_arena || {};
    const scope = resolveVlmScope(vlm, state.regime);
    const ent = scope.entry || {};
    const vlmDims = Array.isArray(ent.dimensions) ? ent.dimensions.filter((d) => d && typeof d === "object") : [];
    const vlmElo = (ent.overall_elo && typeof ent.overall_elo === "object") ? ent.overall_elo : null;
    const vlmBt = (ent.overall_bt && typeof ent.overall_bt === "object") ? ent.overall_bt : {};
    const vlmScopeName = scope.key ? rShort(scope.key) : "主基准";
    const vlmModels = CORE6_ORDER.filter((m) =>
      (vlmElo && isNum(vlmElo[m])) || vlmDims.some((d) => isNum(ciVal(d[m])))
    );
    const plotVlmModels = vlmModels.length ? vlmModels : ["Model-S", "Model-M", "Model-L"];
    const isUnified6Vlm = Boolean(
      vlm.mode === "unified6" || vlm.schema === "driftbench300_vlm_arena_v2" || plotVlmModels.length >= 4
    );

    const vlmTitle = $("title-vlm");
    if (vlmTitle) {
      const jPart = vlm.judge_alias ? ` · ${vlm.judge_alias}` : "";
      const fbPart = scope.isFallback && scope.key ? ` · 当前条件无独立盲评，展示 ${vlmScopeName}` : "";
      vlmTitle.textContent = isUnified6Vlm
        ? `盲评 VLM Arena 分维胜率（${vlmScopeName}${jPart} · ${plotVlmModels.length} 架构${fbPart}）`
        : `盲评 VLM Arena 胜率（${vlmScopeName}${fbPart}）`;
    }

    const eloBox = $("vlm-elo-summary");
    if (eloBox) eloBox.textContent = "";
    if (vlmDims.length) {
      C.groupedBar($("chart-vlm"), {
        height: plotVlmModels.length >= 5 ? 255 : 235,
        categories: vlmDims.map((d) => ({ label: d.label })),
        series: plotVlmModels.map((m) => ({
          name: mMeta(m).short,
          color: mMeta(m).color,
          values: vlmDims.map((d) => d[m]),
        })),
        compactNulls: plotVlmModels.length >= 4,
        y: { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], format: pct0 },
        showCI: state.showCI,
        aria: "盲评 VLM Arena 胜率",
      });
      // Show compact summary line ONLY in legacy Wave-2 mode (unified6 has dedicated Elo dot-plot + table below)
      if (!isUnified6Vlm && eloBox && vlmElo) {
        const sortedEloModels = plotVlmModels.filter((m) => isNum(vlmElo[m]));
        const validElos = sortedEloModels.map((m) => vlmElo[m]);
        const parts = sortedEloModels.map((m) => `${mMeta(m).short} ${Math.round(vlmElo[m])}`);
        if (parts.length) {
          const nPairs = isNum(ent.n_pairs) ? ent.n_pairs : (isNum(vlm.n_total_pairs) ? vlm.n_total_pairs : null);
          const nTxt = nPairs ? `，n=${nPairs} 对` : "";
          const spread = validElos.length >= 2 ? Math.max(...validElos) - Math.min(...validElos) : null;
          const tieNote = isNum(spread) && spread <= 15 ? " · 三者差距 ≤15 分，未见分离" : "";
          const p2Vlm = D.phase2 && (D.phase2.vlm_arenas || (D.phase2.external_eval && D.phase2.external_eval.vlm_arenas));
          const hasP2Vlm = Boolean(p2Vlm && Array.isArray(p2Vlm.tournaments) && p2Vlm.tournaments.length);
          const baseTxt = `Elo（${vlmScopeName}${nTxt}）：${parts.join(" · ")}${tieNote}`;
          if (hasP2Vlm) {
            const p2Pairs = isNum(p2Vlm.n_total_pairs) ? `，${p2Vlm.n_total_pairs} 对` : "";
            eloBox.innerHTML = `${esc(baseTxt)}<div class="small muted mt-xs">Phase-2 三组锦标赛（${esc(mMeta("Model-L-Mem").short)} / ${esc(mMeta("LL2").short)} / ${esc(mMeta("MG35").short)}${esc(p2Pairs)}）见 <a href="#p2-external-card">§P2 外部评测 →</a></div>`;
          } else {
            eloBox.textContent = baseTxt;
          }
        }
      }
    } else {
      C.groupedBar($("chart-vlm"), { categories: [], series: [], emptyText: "暂无数据 · 盲评 VLM Arena" });
    }

    const u6Wrap = $("vlm-unified6-wrap");
    const eloChartEl = $("chart-vlm-elo");
    const eloTbl = $("table-vlm-elo");
    const u6Pills = $("vlm-u6-pills");
    const gateWarnEl = $("vlm-u6-gate-warn");
    const h2hNoteEl = $("vlm-u6-h2h-note");
    const rankedU6 = isUnified6Vlm && vlmElo
      ? plotVlmModels.filter((m) => isNum(vlmElo[m])).slice().sort((a, b) => vlmElo[b] - vlmElo[a])
      : [];

    if (!isUnified6Vlm || !rankedU6.length) {
      if (u6Wrap) {
        u6Wrap.classList.add("is-hidden");
        u6Wrap.classList.remove("vlm-gate-failed");
      }
      if (gateWarnEl) gateWarnEl.classList.add("is-hidden");
      if (h2hNoteEl) { h2hNoteEl.classList.add("is-hidden"); h2hNoteEl.textContent = ""; }
      if (eloChartEl) C.groupedBar(eloChartEl, { categories: [], series: [], emptyText: "全架构统一 VLM Arena 启用后展示" });
    } else {
      if (u6Wrap) u6Wrap.classList.remove("is-hidden");
      const u6Title = $("title-vlm-u6");
      const timesArr = Array.isArray(vlm.extract_times_s) && vlm.extract_times_s.length ? vlm.extract_times_s : null;
      const tSpanTxt = timesArr ? ` · ${Math.round(timesArr[0])}–${Math.round(timesArr[timesArr.length - 1])} s 匹配 2×4 双图` : "";
      const fbSuffix = scope.isFallback ? ` · 当前条件无独立盲评` : "";
      if (u6Title) {
        u6Title.textContent = `全架构统一盲评排行榜（${vlmScopeName} · Bradley–Terry Elo${tSpanTxt}${fbSuffix}）`;
      }

      const failedGates = [];
      const pills = [];
      if (scope.isFallback && scope.key) {
        pills.push(`<span class="tag warn">当前条件（${esc(rShort(state.regime))}）无独立盲评 · 展示 ${esc(vlmScopeName)}</span>`);
      }
      if (vlm.judge_alias) pills.push(`<span class="qc-pill">裁判：<strong>${esc(vlm.judge_alias)}</strong></span>`);
      const regPairs = isNum(ent.n_pairs) ? ent.n_pairs : null;
      const regPrompts = isNum(ent.n_prompts) ? ` · ${ent.n_prompts} 场景` : "";
      if (isNum(regPairs)) pills.push(`<span class="qc-pill">${esc(vlmScopeName)}：<strong>${esc(regPairs)} 对</strong>${esc(regPrompts)}</span>`);

      const sb = (ent.slot_bias && typeof ent.slot_bias === "object") ? ent.slot_bias : null;
      if (sb && isNum(sb.slot_bias_rate)) {
        const sbThrNum = isNum(sb.slot_bias_gate_threshold) ? Math.min(0.30, sb.slot_bias_gate_threshold) : 0.30;
        const sbFail = sb.slot_bias_gate_passed === false || sb.slot_bias_rate > 0.30;
        const sbPass = !sbFail && sb.slot_bias_gate_passed === true;
        const sbCls = sbPass ? "ok" : sbFail ? "fail" : "neutral";
        const sbGate = sbPass ? "通过" : sbFail ? "未通过" : "观察";
        pills.push(`<span class="tag ${sbCls}">位置偏置 ${esc(pct(sb.slot_bias_rate))} (${sbGate} ≤${esc(pct0(sbThrNum))})</span>`);
        if (sbFail) failedGates.push(`位置偏置 ${pct(sb.slot_bias_rate)} 超过门控阈值 (≤${pct0(sbThrNum)})`);
      }
      const ovSb = (vlm.overall_slot_bias && typeof vlm.overall_slot_bias === "object") ? vlm.overall_slot_bias : null;
      if (ovSb && isNum(ovSb.slot_bias_rate)) {
        const ovSbFail = ovSb.slot_bias_gate_passed === false || ovSb.slot_bias_rate > 0.30;
        if (ovSbFail && !failedGates.some((g) => g.includes("位置偏置"))) {
          failedGates.push(`全局位置偏置 ${pct(ovSb.slot_bias_rate)} 超过门控阈值 (≤30%)`);
        }
      }
      if (isNum(vlm.json_parse_fail_rate)) {
        const jpCls = vlm.json_parse_fail_gate_passed === true ? "ok" : vlm.json_parse_fail_gate_passed === false ? "fail" : "neutral";
        pills.push(`<span class="tag ${jpCls}">解析失败 ${esc(pct(vlm.json_parse_fail_rate))}</span>`);
        if (vlm.json_parse_fail_gate_passed === false) failedGates.push(`JSON 解析失败率 ${pct(vlm.json_parse_fail_rate)} 未达标`);
      }
      const btDiag = (ent.overall_bt_diag && typeof ent.overall_bt_diag === "object") ? ent.overall_bt_diag : null;
      if (btDiag && btDiag.bfgs_converged === false) {
        pills.push('<span class="tag fail">BT 拟合未收敛</span>');
        failedGates.push("Bradley–Terry BFGS 未收敛");
      }
      const rs = (ent.ridge_sensitivity && typeof ent.ridge_sensitivity === "object") ? ent.ridge_sensitivity : null;
      if (rs) {
        const stCls = rs.rank_order_stable === true ? "ok" : rs.rank_order_stable === false ? "warn" : "neutral";
        const rBase = btDiag && isNum(btDiag.ridge) ? btDiag.ridge : null;
        const rAlt = isNum(rs.ridge_alt) ? rs.ridge_alt : null;
        const ridgeLbl = (rBase !== null && rAlt !== null) ? `岭回归 ${rAlt}/${rBase}` : "岭回归稳健性";
        const deltaTxt = isNum(rs.max_abs_elo_delta) ? ` (max|Δ|=${f1(rs.max_abs_elo_delta)})` : "";
        const stTxt = rs.rank_order_stable === true ? "排序一致" : rs.rank_order_stable === false ? "排序微调" : "待核验";
        pills.push(`<span class="tag ${stCls}">${esc(ridgeLbl)} ${stTxt}${esc(deltaTxt)}</span>`);
      }
      const cd = (vlm.control_diagnostics && typeof vlm.control_diagnostics === "object") ? vlm.control_diagnostics : null;
      if (cd) {
        const idc = cd.identity_control;
        const degc = cd.degraded_positive_control;
        if (idc && isNum(idc.reconciled_tie_rate)) {
          const idThr = Math.max(0.85, isNum(idc.gate_threshold) ? idc.gate_threshold : 0.85);
          const idOk = idc.reconciled_tie_rate >= idThr;
          pills.push(`<span class="tag ${idOk ? "ok" : "fail"}">恒等对照平局 ${esc(pct(idc.reconciled_tie_rate))} (≥${esc(pct0(idThr))})</span>`);
          if (!idOk) failedGates.push(`恒等对照平局率 ${pct(idc.reconciled_tie_rate)} < ${pct0(idThr)}`);
        }
        if (degc && isNum(degc.clean_win_rate)) {
          const dgThr = Math.max(0.80, isNum(degc.gate_threshold) ? degc.gate_threshold : 0.80);
          const dgOk = degc.clean_win_rate >= dgThr;
          pills.push(`<span class="tag ${dgOk ? "ok" : "fail"}">退化阳性对照胜率 ${esc(pct(degc.clean_win_rate))} (≥${esc(pct0(dgThr))})</span>`);
          if (!dgOk) failedGates.push(`退化阳性对照胜率 ${pct(degc.clean_win_rate)} < ${pct0(dgThr)}`);
        }
      }
      const h2hList = Array.isArray(ent.overall_head_to_head) ? ent.overall_head_to_head.filter((h) => h && typeof h === "object") : [];
      const h2hSig = h2hList.filter((h) => isNum(h.p_holm) && h.p_holm < 0.05);
      if (h2hList.length) {
        pills.push(`<span class="tag ${h2hSig.length > 0 ? "ok" : "neutral"}">成对显著：${esc(h2hSig.length)}/${esc(h2hList.length)} 对 (p<sub>Holm</sub>&lt;0.05)</span>`);
      }
      const noCamU6 = isStationaryRegime(scope.key) ? rankedU6.filter(isNoCameraModel) : [];
      if (noCamU6.length) {
        pills.push(`<span class="tag neutral">${esc(noCamU6.map((m) => mMeta(m).short).join("/"))}：${esc(staticCaveatText(noCamU6[0], scope.key))}</span>`);
      }
      if (u6Pills) u6Pills.innerHTML = pills.join("");

      if (vlm.diagnostic_gate_fail_override === true && !failedGates.length) {
        failedGates.push("存在未达标 VLM 裁判门控（诊断披露模式已激活）");
      }
      if (failedGates.length) {
        if (u6Wrap) u6Wrap.classList.add("vlm-gate-failed");
        if (gateWarnEl) {
          gateWarnEl.classList.remove("is-hidden");
          const diagNote = vlm.diagnostic_gate_fail_override === true
            ? "（诊断披露模式：本面板仅作裁判退化负结果存档，不可作确认性排序）"
            : "（结果仅供诊断，不可作确认性排序）";
          gateWarnEl.innerHTML = `<div class="c-title">质量门控未通过${diagNote}</div><p class="no-mb">未达标门控：${esc(failedGates.join("；"))}。</p>`;
        }
      } else {
        if (u6Wrap) u6Wrap.classList.remove("vlm-gate-failed");
        if (gateWarnEl) gateWarnEl.classList.add("is-hidden");
      }

      const eloCats = rankedU6.map((m) => {
        const btm = vlmBt[m] || {};
        const subBits = [];
        if (isNum(btm.win_rate)) subBits.push(`胜率 ${pct(btm.win_rate)}`);
        if (isStationaryRegime(scope.key) && isNoCameraModel(m)) subBits.push("无 c2w");
        return {
          label: mMeta(m).short,
          sub: subBits.join(" · "),
          color: mMeta(m).color,
        };
      });
      const eloVals = rankedU6.map((m) => {
        const e = vlmElo[m];
        const ci = vlmBt[m] && Array.isArray(vlmBt[m].elo_ci95) ? vlmBt[m].elo_ci95 : null;
        return ci && isNum(ci[0]) && isNum(ci[1]) ? [e, ci[0], ci[1]] : e;
      });
      const eloNums = eloVals.flatMap((v) => (Array.isArray(v) ? v : [v])).filter(isNum);
      const eloMin = Math.floor((Math.min(1480, ...eloNums) - 10) / 10) * 10;
      const eloMax = Math.ceil((Math.max(1520, ...eloNums) + 10) / 10) * 10;
      if (eloChartEl) {
        C.groupedBar(eloChartEl, {
          height: 235,
          dotPlot: true,
          refLine: 1500,
          refLabel: "基准 1500",
          colorBy: "category",
          legend: false,
          categories: eloCats,
          series: [{ name: "Bradley–Terry Elo", color: "var(--ink-2)", values: eloVals }],
          showCI: state.showCI,
          y: { min: eloMin, max: eloMax, format: f1, label: "Bradley–Terry Elo（条件内独立居中 1500）" },
          catLabel: "参测架构",
          aria: `全架构统一盲评 Bradley-Terry Elo (${vlmScopeName})`,
        });
      }
      if (eloTbl) {
        eloTbl.innerHTML = `<thead><tr>
          <th>位次（边际 95% CI 描述）</th><th>架构</th><th class="num">Bradley–Terry Elo (95% CI)</th>
          <th class="num">综合胜率 (95% CI)</th><th class="num">有效比较次</th>
        </tr></thead><tbody></tbody>`;
        const eb = eloTbl.querySelector("tbody");
        const cis = rankedU6.map((m) => {
          const ci = vlmBt[m] && Array.isArray(vlmBt[m].elo_ci95) ? vlmBt[m].elo_ci95 : null;
          return ci && isNum(ci[0]) && isNum(ci[1]) ? [ci[0], ci[1]] : null;
        });
        rankedU6.forEach((m, idx) => {
          const btm = vlmBt[m] || {};
          const curCi = cis[idx];
          let tierHtml = `<strong>#${esc(idx + 1)}</strong>`;
          if (curCi) {
            let minR = idx + 1;
            let maxR = idx + 1;
            cis.forEach((oCi, j) => {
              if (!oCi) return;
              if (curCi[0] <= oCi[1] && oCi[0] <= curCi[1]) {
                minR = Math.min(minR, j + 1);
                maxR = Math.max(maxR, j + 1);
              }
            });
            tierHtml = minR === maxR
              ? `<strong>#${esc(idx + 1)}</strong> <span class="tag neutral">CI 独立（描述）</span>`
              : `<strong>#${esc(idx + 1)}</strong> <span class="small muted">(CI 重叠 ${esc(minR)}–${esc(maxR)}，描述)</span>`;
          }
          const eCi = curCi ? `[${f1(curCi[0])}, ${f1(curCi[1])}]` : "";
          const wCi = Array.isArray(btm.win_rate_ci95) && isNum(btm.win_rate_ci95[0]) && isNum(btm.win_rate_ci95[1])
            ? `[${pct(btm.win_rate_ci95[0])}, ${pct(btm.win_rate_ci95[1])}]` : "";
          const cavBadge = staticCaveatBadge(m, scope.key);
          const tr = document.createElement("tr");
          tr.innerHTML = `<td>${tierHtml}</td>
            <td><span class="key" style="--k:${mMeta(m).color};margin-right:6px"></span><strong>${esc(mMeta(m).label)}</strong>${cavBadge}</td>
            <td class="num"><strong>${esc(f1(vlmElo[m]))}</strong>${eCi ? ` <span class="muted">${esc(eCi)}</span>` : ""}</td>
            <td class="num">${isNum(btm.win_rate) ? esc(pct(btm.win_rate)) : "–"}${wCi ? ` <span class="muted">${esc(wCi)}</span>` : ""}</td>
            <td class="num">${esc(btm.n_comparisons ?? "–")}</td>`;
          eb.appendChild(tr);
        });
      }
      if (h2hNoteEl) {
        if (!h2hList.length) {
          h2hNoteEl.classList.add("is-hidden");
          h2hNoteEl.textContent = "";
        } else {
          h2hNoteEl.classList.remove("is-hidden");
          const topSig = h2hSig
            .slice()
            .sort((a, b) => a.p_holm - b.p_holm)
            .slice(0, 6)
            .map((h) => {
              const wr = isNum(h.win_rate) ? h.win_rate : null;
              const aWins = wr === null || wr >= 0.5;
              const wM = aWins ? h.model_a : h.model_b;
              const lM = aWins ? h.model_b : h.model_a;
              const wPct = wr !== null ? pct(aWins ? wr : 1 - wr) : "–";
              return `${mMeta(wM).short} > ${mMeta(lM).short} (${wPct}, p_Holm=${fp(h.p_holm)})`;
            });
          const tail = topSig.length
            ? `：${topSig.join("；")}${h2hSig.length > topSig.length ? ` 等共 ${h2hSig.length} 对` : ""}。`
            : "：未见成对校正后显著分离。";
          h2hNoteEl.textContent = `成对置换检验（Holm 校正，M=${h2hList.length}）：${h2hSig.length} / ${h2hList.length} 对达 p_Holm < 0.05${tail}`;
        }
      }
    }
  }

  function renderResParitySection() {
    const rtb = $("table-res-parity");
    if (!rtb) return;
    const rp = Array.isArray(D.res_parity) ? D.res_parity.filter((r) => r && typeof r === "object") : [];
    const p2R11Obj = D.phase2 && (D.phase2.r11_sensitivity || D.phase2.r11_resolution_fps_sensitivity);
    const p2R11Models = p2R11Obj && p2R11Obj.models && typeof p2R11Obj.models === "object" ? p2R11Obj.models : null;
    const p2R11Keys = p2R11Models
      ? ["Model-L-Mem", "LL2", "MG35"].filter((m) => p2R11Models[m] && Array.isArray(p2R11Models[m].rows) && p2R11Models[m].rows.some((r) => r && typeof r === "object"))
      : [];
    if (rp.length || p2R11Keys.length) {
      const multiR11 = p2R11Keys.length > 0;
      const natHdr = multiR11 ? "原生输出" : `${mMeta("Model-L").short} 原生`;
      const dsHdr = multiR11 ? "480p@16fps 降采样" : `${mMeta("Model-L").short} 480p 降采样`;
      rtb.innerHTML = `<thead><tr><th>R11 带宽核验项</th><th class="num">${esc(natHdr)}</th><th class="num">${esc(dsHdr)}</th><th class="num">偏差 Δ</th><th>排序稳定性 / 敏感度</th></tr></thead><tbody></tbody>`;
      const b = rtb.querySelector("tbody");
      if (rp.length) {
        if (multiR11) {
          const p1N = rp.map((x) => x.n_pairs).filter(isNum);
          const p1NTxt = p1N.length ? ` (n=${Math.max(...p1N)} 对)` : "";
          const hr = document.createElement("tr");
          hr.className = "cat-row";
          hr.innerHTML = `<td colspan="5"><span class="key" style="--k:${mMeta("Model-L").color};margin-right:6px"></span><strong>${esc(mMeta("Model-L").short)}</strong> · 原生高带宽 → 480p@16fps${esc(p1NTxt)}</td>`;
          b.appendChild(hr);
        }
        for (const r of rp) {
          let stHtml = '<span class="tag neutral">–</span>';
          if (r.rank_preserved === true) stHtml = '<span class="tag ok">排序不变</span>';
          else if (r.rank_preserved === false) stHtml = '<span class="tag fail">排序变化</span>';
          else if (isNum(r.rel_delta_pct)) stHtml = `<span class="tag neutral">${esc(signed(r.rel_delta_pct, f1))}%${isNum(r.n_pairs) ? ` (n=${esc(r.n_pairs)})` : ""}</span>`;
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><strong>${esc(T(r.metric))}</strong></td><td class="num">${esc(f3(r.native))}</td><td class="num">${esc(f3(r.matched))}</td>
            <td class="num">${esc(signed(r.delta, f3))}</td><td>${stHtml}</td>`;
          b.appendChild(tr);
        }
      }
      for (const m of p2R11Keys) {
        const mo = p2R11Models[m];
        const mRows = mo.rows.filter((r) => r && typeof r === "object");
        const sensSet = new Set(Array.isArray(mo.bandwidth_sensitive_metrics) ? mo.bandwidth_sensitive_metrics : []);
        const hr = document.createElement("tr");
        hr.className = "cat-row";
        const specTxt = mo.native_spec ? ` · ${mo.native_spec} → ${mo.match_spec || "480p@16fps"}` : "";
        const nTxt = isNum(mo.n_paired_runs) ? ` (n=${mo.n_paired_runs} 对)` : "";
        hr.innerHTML = `<td colspan="5"><span class="key" style="--k:${mMeta(m).color};margin-right:6px"></span><strong>${esc(mMeta(m).short)}</strong>${esc(specTxt)}${esc(nTxt)}</td>`;
        b.appendChild(hr);
        for (const r of mRows) {
          const isSens = sensSet.has(r.metric);
          const relPct = isNum(r.rel_shift_frac) ? `${(r.rel_shift_frac * 100).toFixed(1)}%` : "–";
          const rhoTxt = isNum(r.rank_spearman_rho) ? `ρ=${f3(r.rank_spearman_rho)}` : "";
          const stHtml = isSens
            ? `<span class="tag warn">带宽敏感 ${esc(relPct)}${rhoTxt ? ` · ${esc(rhoTxt)}` : ""}</span>`
            : `<span class="tag ok">${esc(rhoTxt ? `${rhoTxt} · ` : "")}偏移 ${esc(relPct)}</span>`;
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><strong>${esc(T(r.label || r.metric))}</strong></td><td class="num">${esc(f3(r.native_mean))}</td><td class="num">${esc(f3(r.downsampled_mean))}</td>
            <td class="num">${esc(signed(r.delta_native_minus_ds, f3))}</td><td>${stHtml}</td>`;
          b.appendChild(tr);
        }
      }
    } else {
      rtb.innerHTML = `<tbody><tr><td class="muted" style="text-align:center;padding:14px">暂无数据 · R11 分辨率/帧率核验</td></tr></tbody>`;
    }
  }

  /* ---- 7. Primary Confirmatory Stats Table & Family L2 / D7 Table ---- */
  function renderPrimaryStatsTable() {
    const tb = $("table-primary-stats");
    if (!tb) return;
    const sl = getSlice();
    const allRows = (sl && sl.stats) || [];
    const famSize = allRows.filter((r) => isNum(r.p_holm)).length || allRows.length || 1;
    let rows = allRows;
    if (state.statFilter === "sig") rows = rows.filter((r) => computeVerdict(r, famSize).sig);
    tb.innerHTML = `<thead><tr>
      <th>主终点</th><th>对比</th><th class="num">n</th><th class="num">均值 A</th><th class="num">均值 B</th>
      <th class="num">差值 Δ (95% CI)</th><th class="num">g<sub>z</sub></th><th class="num">p<sub>perm</sub></th>
      <th class="num">校正 p</th><th class="num">Page's L p</th><th>结论</th>
    </tr></thead><tbody></tbody>`;
    const body = tb.querySelector("tbody");
    if (!rows.length) {
      body.innerHTML = `<tr><td colspan="11" class="muted" style="text-align:center;padding:16px">当前筛选下无检验记录</td></tr>`;
      return;
    }
    for (const r of rows) {
      const vd = computeVerdict(r, famSize);
      const nf = isSecondsEndpoint(r) ? f1 : f3;
      const ci = Array.isArray(r.ci95) && isNum(r.ci95[0]) && isNum(r.ci95[1]) ? `[${nf(r.ci95[0])}, ${nf(r.ci95[1])}]` : "–";
      const epTag = r.is_fallback || (r.endpoint && r.endpoint_requested && r.endpoint !== r.endpoint_requested)
        ? ` <span class="tag warn">替代：${esc(epLabel(r.endpoint))}</span>`
        : "";
      const scopeTag = r.domain_scope ? ` <span class="tag neutral">${esc(r.domain_scope)}</span>` : "";
      const adjP = vd.pv.adjusted ? `${fp(vd.pv.p)} <span class="small muted">${esc(vd.pv.short)}</span>` : "–";

      const tr = document.createElement("tr");
      tr.innerHTML = `<td><strong>${esc(T(r.label || epLabel(r.endpoint)))}</strong>${scopeTag}${epTag}</td>
        <td>${esc(T(r.contrast))}</td>
        <td class="num">${esc(r.n_prompts ?? "–")}</td>
        <td class="num">${esc(nf(r.mean_a))}</td>
        <td class="num">${esc(nf(r.mean_b))}</td>
        <td class="num">${esc(signed(r.diff, nf))} <span class="muted">${esc(ci)}</span></td>
        <td class="num">${esc(f2(r.hedges_gz))}</td>
        <td class="num">${esc(fp(r.p_perm))}</td>
        <td class="num"><strong>${adjP}</strong></td>
        <td class="num">${esc(fp(r.page_L_p))}</td>
        <td>${vd.badgeHtml}</td>`;
      body.appendChild(tr);
    }
  }

  /* Independent dynamic step for Family L2 / D7 (routed strictly via resolvePVal) */
  function renderFamilyL2Table() {
    const tb = $("table-family-l2");
    if (!tb) return;
    const sl = getSlice();
    const l2Raw = (sl && (sl.family_l2_holm || sl.family_l2)) || (D.family_l2_layer2_holm && D.family_l2_layer2_holm[state.regime]) || D.family_l2 || D.family_l2_holm || [];
    const l2Rows = Array.isArray(l2Raw) ? l2Raw : [];
    const psRows = Array.isArray(sl && sl.jointly_alive_principal_stratum) ? sl.jointly_alive_principal_stratum : [];
    const d7Src = (sl && sl.d7_transition_compliance) || (D.d7_transition_compliance && (Array.isArray(D.d7_transition_compliance) ? D.d7_transition_compliance : D.d7_transition_compliance[state.regime])) || [];
    const d7Rows = Array.isArray(d7Src) ? d7Src : (d7Src && typeof d7Src === "object" ? Object.entries(d7Src).map(([m, v]) => Object.assign({ model: m }, v)) : []);

    if (!l2Rows.length && !psRows.length && !d7Rows.length) {
      tb.innerHTML = `<tbody><tr><td class="muted" style="text-align:center;padding:14px">暂无数据 · Family L2 与 D7 专项汇总</td></tr></tbody>`;
      return;
    }
    tb.innerHTML = `<thead><tr><th>专项检验</th><th>对比</th><th class="num">n</th><th class="num">差值 Δ (95% CI)</th><th class="num">p</th><th>校正</th><th>结论</th></tr></thead><tbody></tbody>`;
    const body = tb.querySelector("tbody");
    const appendStatRows = (rows, defM) => {
      for (const r of rows) {
        const vd = computeVerdict(r, defM);
        const ci = Array.isArray(r.ci95) && isNum(r.ci95[0]) && isNum(r.ci95[1]) ? `[${f3(r.ci95[0])}, ${f3(r.ci95[1])}]` : "";
        const tr = document.createElement("tr");
        const deltaCell = vd.isMiss
          ? "–"
          : isNum(r.win_rate)
          ? `${esc(pct(r.win_rate))} <span class="muted">(Δ ${esc(signed(r.diff, f3))}${ci ? `, CI ${esc(ci)}` : ""})</span>`
          : `${esc(signed(r.diff, f3))}${ci ? ` <span class="muted">${esc(ci)}</span>` : ""}`;
        tr.innerHTML = `<td><strong>${esc(T(r.label || epLabel(r.endpoint)))}</strong>${r.domain_scope ? ` <span class="tag neutral">${esc(r.domain_scope)}</span>` : ""}${r.estimator ? ` <span class="tag neutral">${esc(r.estimator)}</span>` : ""}</td>
          <td>${esc(T(r.contrast || "–"))}</td>
          <td class="num">${esc(r.n_prompts ?? "–")}</td>
          <td class="num">${deltaCell}</td>
          <td class="num"><strong>${esc(fp(vd.pv.p))}</strong></td>
          <td class="small muted">${esc(vd.pv.kind)} (m=${esc(vd.familySize)})</td>
          <td>${vd.badgeHtml}</td>`;
        body.appendChild(tr);
      }
    };
    appendStatRows(l2Rows, l2Rows.length || 3);
    if (psRows.length) {
      const hr = document.createElement("tr");
      hr.className = "cat-row";
      hr.innerHTML = `<td colspan="7">共同存活窗口 [2, min(T_A, T_B)] 配对检验</td>`;
      body.appendChild(hr);
      appendStatRows(psRows, psRows.length || 3);
    }
    if (d7Rows.length) {
      const hr = document.createElement("tr");
      hr.className = "cat-row";
      hr.innerHTML = `<td colspan="7">D7 合法全局光照/天气切换达标度（不计入 D1–D6 色彩漂移）</td>`;
      body.appendChild(hr);
      for (const d of d7Rows) {
        const pv = resolvePVal(d);
        const dTitle = d.label ? T(d.label) : (d.model ? mMeta(d.model).short : "D7");
        const tr = document.createElement("tr");
        tr.innerHTML = `<td><strong>${esc(dTitle)}</strong></td>
          <td>${esc(T(d.metric || "ΔL* / Phase CLIP-T"))}</td>
          <td class="num">${esc(d.n_prompts || d.n_runs || "–")}</td>
          <td class="num">${esc(d.value_str || f3(d.value ?? d.lab_dL_arc_max))}</td>
          <td class="num">${esc(fp(pv.p))}</td>
          <td class="small muted">${esc(pv.kind)}</td>
          <td><span class="tag neutral">${esc(T(d.note || "合法切换核验"))}</span></td>`;
        body.appendChild(tr);
      }
    }
  }

  /* ---- Step-1 Live Research Record Renderers (Graceful No-Op when Absent) ---- */
  function renderRoadmap() {
    const sec = $("roadmap");
    const navRm = $("nav-roadmap");
    const rm = D.roadmap;
    if (!sec) return;
    if (!rm || !Array.isArray(rm.items) || !rm.items.length) {
      sec.classList.add("is-hidden");
      if (navRm) navRm.classList.add("is-hidden");
      return;
    }
    sec.classList.remove("is-hidden");
    if (navRm) navRm.classList.remove("is-hidden");
    const ov = $("overview");
    if (ov) ov.classList.remove("first");

    const doneN = rm.items.filter((x) => x.status === "done").length;
    const runN = rm.items.filter((x) => x.status === "running").length;
    const pendN = rm.items.length - doneN - runN;
    const pctDone = Math.round((doneN / Math.max(1, rm.items.length)) * 100);

    const sumBox = $("roadmap-summary");
    if (sumBox) {
      sumBox.innerHTML = `
        <div class="rm-progress-wrap">
          <div class="rm-progress-head">
            <span>统一基准路线图完成度</span>
            <strong>${esc(doneN)} / ${esc(rm.items.length)} 项已完成 (${esc(pctDone)}%)</strong>
          </div>
          <div class="rm-track"><div class="rm-fill" style="width:${esc(pctDone)}%"></div></div>
        </div>
        <div class="rm-counts">
          <span class="tag ok">✅ 已完成 ${esc(doneN)}</span>
          <span class="tag warn">⏳ 运行中 ${esc(runN)}</span>
          ${pendN > 0 ? `<span class="tag neutral">待运行 ${esc(pendN)}</span>` : ""}
          ${rm.updated_at ? `<span class="tag neutral">更新 ${esc(rm.updated_at)}</span>` : ""}
        </div>`;
    }

    const grid = $("roadmap-grid");
    if (grid) {
      grid.textContent = "";
      const stZh = { done: "已完成", running: "运行中", pending: "待运行" };
      for (const it of rm.items) {
        const st = it.status === "done" ? "done" : it.status === "running" ? "running" : "pending";
        const tagCls = st === "done" ? "ok" : st === "running" ? "warn" : "neutral";
        const card = document.createElement("div");
        card.className = "rm-card " + st;
        const hls = (Array.isArray(it.highlights) ? it.highlights : [])
          .map((h) => `<span class="rm-chip">${esc(T(h))}</span>`)
          .join("");
        const hrefOk = safeHref(it.href);
        const jumpHtml = hrefOk
          ? `<a href="${esc(hrefOk)}">${st === "done" ? "查看数据 →" : "查看占位 →"}</a>`
          : "";
        card.innerHTML = `
          <div class="rm-head">
            <span class="rm-code">${esc(it.code || it.id)}</span>
            <span class="tag ${tagCls}"><span class="rm-dot ${st}"></span>${esc(it.status_label || stZh[st])}</span>
          </div>
          <div class="rm-title">${esc(T(it.title || ""))}</div>
          <p class="rm-scope">${esc(T(it.scope || ""))}</p>
          ${hls ? `<div class="rm-hl">${hls}</div>` : ""}
          <div class="rm-foot">
            <span>目标规模：${esc(T(it.target_n || "–"))}</span>
            ${jumpHtml}
          </div>`;
        grid.appendChild(card);
      }
    }
  }

  function renderPendingSlot(elId, slotKey) {
    const el = $(elId);
    if (!el) return;
    const slots = D.pending_slots || {};
    const s = slots[slotKey];
    if (!s || typeof s !== "object") {
      el.classList.add("is-hidden");
      return;
    }
    el.classList.remove("is-hidden");
    const chips = (Array.isArray(s.metrics) ? s.metrics : [])
      .map((m) => `<span class="pending-chip">${esc(T(m))}</span>`)
      .join("");
    el.innerHTML = `
      <div class="pending-head">
        <div class="pending-title">${esc(T(s.title || slotKey))}</div>
        <span class="tag warn">${esc(s.status_label || "⏳ 进行中 · 待回填")}</span>
      </div>
      <p class="pending-detail">${esc(T(s.detail || ""))} ${s.target_n ? `<strong>目标样本量：${esc(T(s.target_n))}</strong>` : ""}</p>
      ${chips ? `<div class="pending-chips">${chips}</div>` : ""}`;
  }

  function renderAnchorIsolation() {
    const card = $("card-anchor-core3");
    const iso = D.anchor_isolation;
    const barEl = $("chart-core3-bar");
    if (!card || !iso || !iso.cells) {
      if (card) card.classList.add("is-hidden");
      if (barEl) C.groupedBar(barEl, { categories: [], series: [], emptyText: "暂无数据 · Core-3 隔离附录" });
      return;
    }
    card.classList.remove("is-hidden");

    const ribbon = $("core3-delta-ribbon");
    const b1 = iso.b1_row || {};
    const lShort = mMeta("Model-L").short;
    const sShort = mMeta("Model-S").short;
    const hIso = isNum(iso.horizon_s) && iso.horizon_s > 0 ? iso.horizon_s : defaultHorizon;
    const natCell = iso.cells["Model-L_Native_Prefix_Core3"] || null;
    const nopCell = iso.cells["Model-L_NoPrefix_r20h3nopre_Core3"] || null;
    const badgeEl = $("core3-status-badge");
    if (badgeEl) {
      const nCell = natCell && isNum(natCell.n) ? `n = ${natCell.n} 条/组` : "配对子集";
      badgeEl.className = "tag ok";
      badgeEl.textContent = `Core-3 实测（${nCell}）`;
    }
    if (ribbon) {
      const b1Diff = isNum(b1.diff) ? `${signed(b1.diff, f1)} s` : "–";
      const b1Ci = Array.isArray(b1.ci95) && isNum(b1.ci95[0]) && isNum(b1.ci95[1]) ? `[${f1(b1.ci95[0])}, ${f1(b1.ci95[1])}] s` : "";
      const shrink = isNum(iso.anchor_confound_shrinkage_pct) ? `${f1(iso.anchor_confound_shrinkage_pct)}%` : "–";
      const natGap = isNum(iso.rmst_gap_native_L_minus_S_s) ? `${signed(iso.rmst_gap_native_L_minus_S_s, f1)} s` : "–";
      const unGap = isNum(iso.rmst_gap_unanch_L_minus_S_s) ? `${signed(iso.rmst_gap_unanch_L_minus_S_s, f1)} s` : "–";
      const wkStr = natCell && nopCell && isNum(natCell.weibull_k) && isNum(nopCell.weibull_k)
        ? `${f2(natCell.weibull_k)} → ${f2(nopCell.weibull_k)}`
        : "–";
      const rmShift = natCell && nopCell && isNum(natCell.rmst300_s) && isNum(nopCell.rmst300_s)
        ? `${f1(natCell.rmst300_s)} s → ${f1(nopCell.rmst300_s)} s`
        : "–";
      const collShift = natCell && nopCell && isNum(natCell.collapsed_causal) && isNum(natCell.n) && isNum(nopCell.collapsed_causal) && isNum(nopCell.n)
        ? `${natCell.collapsed_causal}/${natCell.n} → ${nopCell.collapsed_causal}/${nopCell.n} (${pct0(nopCell.collapsed_causal / Math.max(1, nopCell.n))})`
        : "–";
      ribbon.innerHTML = `
        <div class="delta-item accent">
          <div class="delta-k">B1 配对前缀效应（${esc(lShort)} 原生 − 去前缀）</div>
          <div class="delta-v">${esc(b1Diff)}</div>
          <div class="delta-s">Core-3 配对 n=${esc(b1.n_prompts ?? "–")}${b1Ci ? `（${esc(b1Ci)}）` : ""} · 仅描述</div>
        </div>
        <div class="delta-item accent">
          <div class="delta-k">常驻锚点混杂收缩比例（Confound C1）</div>
          <div class="delta-v">${esc(shrink)}</div>
          <div class="delta-s">${esc(lShort)}−${esc(sShort)} 差距由原生 ${esc(natGap)} 变为无锚点 ${esc(unGap)}</div>
        </div>
        <div class="delta-item">
          <div class="delta-k">去前缀后失效率形态（Weibull k）</div>
          <div class="delta-v">${esc(wkStr)}</div>
          <div class="delta-s">${esc(lShort)} RMST ${esc(rmShift)} · 崩溃 ${esc(collShift)}</div>
        </div>`;
    }

    const order = [
      "Model-L_Native_Prefix_Core3",
      "Model-L_NoPrefix_r20h3nopre_Core3",
      "Model-M_Native_Unanch_Core3",
      "Model-S_I2V_Unanch_Core3",
      "Model-S_T2V_Unanch_Core3",
    ].filter((k) => iso.cells[k]);

    const labelFor = (k) => {
      if (k.includes("Model-L_Native")) return { label: `${lShort} 原生`, sub: "常驻前缀" };
      if (k.includes("Model-L_NoPrefix")) return { label: `${lShort} 去前缀`, sub: "无锚点" };
      if (k.includes("Model-M")) return { label: `${mMeta("Model-M").short} 原生`, sub: "无锚点" };
      if (k.includes("Model-S_I2V")) return { label: `${sShort} I2V`, sub: "无锚点" };
      if (k.includes("Model-S_T2V")) return { label: `${mMeta("Model-S-T2V").short}`, sub: "无锚点" };
      return { label: T(k), sub: "" };
    };

    if (barEl && order.length) {
      const cats = order.map((k) => labelFor(k));
      const rmstVals = order.map((k) => {
        const c = iso.cells[k];
        return Array.isArray(c.rmst300_ci95) ? [c.rmst300_s, c.rmst300_ci95[0], c.rmst300_ci95[1]] : c.rmst300_s;
      });
      const qastVals = order.map((k) => iso.cells[k].qast_clean_mean_s);
      C.groupedBar(barEl, {
        height: 245,
        categories: cats,
        series: [
          { name: `存活时间 RMST_${Math.round(hIso)} (s)`, color: "var(--c-metric-1, var(--ink-2))", values: rmstVals },
          { name: "无坏帧存活 QAST_clean (s)", color: "var(--c-metric-2, var(--ink-3))", values: qastVals },
        ],
        showCI: state.showCI,
        y: secAxis(hIso, "秒 (s)"),
        catLabel: "Core-3 对照组",
        aria: "Core-3 常驻前缀剥离隔离对比",
      });
    }

    const tb = $("table-core3-summary");
    if (tb && order.length) {
      tb.innerHTML = `<thead><tr><th>Core-3 对照组</th><th class="num">崩溃</th><th class="num">KM 中位</th><th class="num">RMST<sub>${esc(Math.round(hIso))}</sub> (95% CI)</th><th class="num">QAST<sub>clean</sub></th><th class="num">坏帧</th><th class="num">Weibull k</th></tr></thead><tbody></tbody>`;
      const body = tb.querySelector("tbody");
      for (const k of order) {
        const c = iso.cells[k];
        const ci = Array.isArray(c.rmst300_ci95) ? `[${f1(c.rmst300_ci95[0])}, ${f1(c.rmst300_ci95[1])}]` : "";
        const lf = labelFor(k);
        const tr = document.createElement("tr");
        tr.innerHTML = `<td><strong>${esc(lf.label)}</strong>${lf.sub ? ` <span class="small muted">${esc(lf.sub)}</span>` : ""}</td>
          <td class="num">${esc(c.collapsed_causal)}/${esc(c.n)}</td>
          <td class="num">${esc(fmtKmMed(c.km_median_causal_s))}</td>
          <td class="num"><strong>${esc(f1(c.rmst300_s))} s</strong> <span class="muted">${esc(ci)}</span></td>
          <td class="num">${esc(f1(c.qast_clean_mean_s))} s</td>
          <td class="num">${esc(pct(c.bad_frac_mean))}</td>
          <td class="num">${esc(f2(c.weibull_k))}</td>`;
        body.appendChild(tr);
      }
    }
  }

  function renderJointlyAlive() {
    const card = $("card-jointly-alive");
    const tb = $("table-jointly-alive");
    if (!card || !tb) return;
    const sl = getSlice();
    const psRows = Array.isArray(sl && sl.jointly_alive_principal_stratum) ? sl.jointly_alive_principal_stratum : [];
    if (!psRows.length) {
      card.classList.add("is-hidden");
      return;
    }
    card.classList.remove("is-hidden");
    const jaBadge = $("ja-status-badge");
    if (jaBadge) {
      const nVals = psRows.map((r) => r.n_prompts ?? r.n_paired).filter(isNum);
      const nTxt = nVals.length ? `n=${Math.max(...nVals)}` : `${psRows.length} 项`;
      jaBadge.className = "tag ok";
      jaBadge.textContent = `${rShort(state.regime)} · ${nTxt}`;
    }
    tb.innerHTML = `<thead><tr><th>崩溃前漂移终点（共同存活窗口）</th><th>对比</th><th class="num">n</th><th class="num">均值 A</th><th class="num">均值 B</th><th class="num">差值 Δ (95% CI)</th><th class="num">p<sub>perm</sub></th><th class="num">校正 p</th><th>校正</th><th>结论</th></tr></thead><tbody></tbody>`;
    const body = tb.querySelector("tbody");
    for (const r of psRows) {
      const vd = computeVerdict(r, psRows.length);
      const ci = Array.isArray(r.ci95) && isNum(r.ci95[0]) && isNum(r.ci95[1]) ? `[${f3(r.ci95[0])}, ${f3(r.ci95[1])}]` : "–";
      const tr = document.createElement("tr");
      tr.innerHTML = `<td><strong>${esc(T(r.label || epLabel(r.endpoint)))}</strong></td>
        <td>${esc(T(r.contrast || "–"))}</td>
        <td class="num">${esc(r.n_prompts ?? r.n_paired ?? "–")}</td>
        <td class="num">${esc(f3(r.mean_a))}</td>
        <td class="num">${esc(f3(r.mean_b))}</td>
        <td class="num">${esc(signed(r.diff, f3))} <span class="muted">${esc(ci)}</span></td>
        <td class="num">${esc(fp(r.p_perm))}</td>
        <td class="num"><strong>${esc(fp(vd.pv.p))}</strong></td>
        <td class="small muted">${esc(vd.pv.kind)}</td>
        <td>${vd.badgeHtml}</td>`;
      body.appendChild(tr);
    }
  }

  function renderVBenchLoophole() {
    const card = $("card-vbench-loophole");
    const box = $("vbench-loophole-strip");
    if (!card || !box) return;
    const vbDims = (D.vbench && Array.isArray(D.vbench.dimensions)) ? D.vbench.dimensions : [];
    const sl = getSlice();
    const sum = (sl && sl.summary) || {};
    const getDim = (k) => vbDims.find((d) => (d.key || d.label || "").toLowerCase().includes(k));
    const subD = getDim("subject");
    const bgD = getDim("background");
    const smD = getDim("smooth");
    const dynD = getDim("dynamic");
    const ms = subD ? CORE6_ORDER.filter((m) => sum[m] && isNum(ciVal(subD[m]))) : [];
    if (!vbDims.length || !subD || !dynD || ms.length < 2) {
      card.classList.add("is-hidden");
      return;
    }
    card.classList.remove("is-hidden");
    const vbBadge = $("vbench-loophole-badge");
    if (vbBadge) {
      vbBadge.textContent = `VBench（${(D.vbench && D.vbench.scope) || "全局"}）vs ${rShort(state.regime)} 冻结 CIF`;
    }
    const hCur = getRegimeHorizon();
    const topSubM = ms.slice().sort((a, b) => (ciVal(subD[b]) ?? -Infinity) - (ciVal(subD[a]) ?? -Infinity))[0];
    const topQhmM = ms.slice().sort((a, b) => (ciVal(sum[b].qast_healthy_motion) ?? -Infinity) - (ciVal(sum[a].qast_healthy_motion) ?? -Infinity))[0];
    box.textContent = "";
    for (const m of ms) {
      const s = sum[m] || {};
      const freeze = s.cif_end_freeze;
      const mH = isNum(s.horizon_s) && s.horizon_s > 0 ? s.horizon_s : hCur;
      const qhmHNote = mH < hCur - 5 ? ` (≤${f1(mH)} s)` : "";
      const isHighFreeze = isNum(freeze) && freeze >= 0.2;
      const isAlert = isHighFreeze && m === topSubM;
      const c = document.createElement("div");
      c.className = "lh-card" + (isAlert ? " alert" : "");
      let badge;
      if (isAlert) {
        badge = `<span class="tag fail">VBench 主体第 1（冻结 ${esc(pct(freeze))}）</span>`;
      } else if (isHighFreeze) {
        badge = `<span class="tag warn">高冻结（${esc(pct(freeze))}）</span>`;
      } else if (m === topQhmM && isNum(ciVal(s.qast_healthy_motion))) {
        badge = `<span class="tag ok">QAST-HM 第 1（健康存活 ${esc(pct(s.cif_end_healthy))}）</span>`;
      } else if (!isNum(freeze)) {
        badge = `<span class="tag neutral">冻结未测</span>`;
      } else if (freeze < 0.01) {
        badge = `<span class="tag neutral">低冻结 (${esc(pct(freeze))})</span>`;
      } else {
        badge = `<span class="tag neutral">冻结 ${esc(pct(freeze))}</span>`;
      }
      c.innerHTML = `
        <div class="lh-head"><span><span class="key" style="--k:${mMeta(m).color};margin-right:6px"></span>${esc(mMeta(m).label)}</span>${badge}</div>
        <div class="lh-row"><span>VBench 主体 / 背景</span><strong>${esc(f3(ciVal(subD[m])))} / ${esc(f3(bgD ? ciVal(bgD[m]) : null))}</strong></div>
        <div class="lh-row"><span>VBench 平滑度</span><strong>${esc(f3(smD ? ciVal(smD[m]) : null))}</strong></div>
        <div class="lh-row"><span>VBench 动态度</span><strong>${esc(f3(ciVal(dynD[m])))}</strong></div>
        <div class="lh-row"><span>冻结概率 CIF<sub>freeze</sub></span><strong>${esc(pct(freeze))}</strong></div>
        <div class="lh-row"><span>健康运动存活 QAST-HM</span><strong>${esc(f1(ciVal(s.qast_healthy_motion)))} s${esc(qhmHNote)}</strong></div>`;
      box.appendChild(c);
    }
  }

  function renderBenchmarkGallery() {
    const card = $("benchmark-gallery");
    const bg = D.benchmark_gallery;
    if (!card) return;
    if (!bg || !Array.isArray(bg.domains) || !bg.domains.length) {
      card.classList.add("is-hidden");
      return;
    }
    card.classList.remove("is-hidden");
    const qcBox = $("cp1-qc-stats");
    if (qcBox) {
      const org = bg.origins || {};
      qcBox.innerHTML = `
        <span class="qc-pill">总计 <strong>${esc(bg.total_cases ?? "–")}</strong> 场景（主测 <strong>${esc(bg.compact70 ?? "–")}</strong> + 备用 <strong>${esc(bg.reserve ?? "–")}</strong>）</span>
        <span class="qc-pill">真实视频对照 <strong>${esc(bg.real_gt_ref ?? "–")}</strong> × 60 s</span>
        <span class="qc-pill">来源：真实 <strong>${esc(org.real_video ?? "–")}</strong> / 3D <strong>${esc(org.synthetic_3d ?? "–")}</strong> / 游戏 <strong>${esc(org.game_cgi ?? "–")}</strong></span>
        <span class="qc-pill">16/24 fps 同步误差 <strong>${esc(bg.sync_err || "–")}</strong></span>
        <span class="qc-pill">质检拦截：掩膜 ${esc(bg.rejected_seg_mask ?? "–")} · 重复 ${esc(bg.rejected_scenario_dup ?? "–")} · 去重 ${esc(bg.rejected_dedup ?? "–")}</span>`;
    }

    const ctrl = $("ctrl-cp1-domain");
    const stage = $("cp1-gallery-view");
    if (!ctrl || !stage) return;

    function showDomain(domId) {
      state.cp1Domain = domId;
      for (const b of ctrl.children) {
        b.setAttribute("aria-pressed", String((b.dataset && b.dataset.cp1) === domId));
      }
      const item = bg.domains.find((x) => x.id === domId) || bg.domains[0];
      stage.textContent = "";
      if (!item) return;
      const wrap = document.createElement("div");
      wrap.className = "gallery-img-wrap";
      wrap.setAttribute("tabindex", "0");
      wrap.setAttribute("role", "button");
      wrap.setAttribute("aria-label", `放大查看 ${item.id} ${item.name} 12 场景联络图`);
      const imgSrc = String(item.img || "").startsWith("img/") ? item.img : "img/" + item.img;
      const img = document.createElement("img");
      img.className = "gallery-img";
      img.loading = "lazy";
      img.src = imgSrc;
      img.alt = `${item.id} ${item.name} 12 场景视觉质检联络图`;
      wrap.appendChild(img);
      const cap = document.createElement("div");
      cap.className = "gallery-meta";
      cap.innerHTML = `<span><strong>${esc(item.id)} · ${esc(item.name)}</strong>（主测 ${esc(item.count_primary || 10)} + 备用 ${esc((item.count_total || 12) - (item.count_primary || 10))}）— ${esc(item.highlights || "")}</span><span class="tag neutral">点击放大</span>`;
      wrap.appendChild(cap);
      const openFn = () => {
        lbCtx = { items: [{ src: imgSrc, title: `CP-1 v3 · ${item.id} ${item.name}`, el: wrap }], idx: 0, stepScene: null };
        openLightbox(imgSrc, `CP-1 v3 · ${item.id} ${item.name} (12 场景联络图)`, wrap);
      };
      wrap.addEventListener("click", openFn);
      wrap.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openFn();
        }
      });
      stage.appendChild(wrap);
    }

    ctrl.textContent = "";
    for (const item of bg.domains) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pill";
      b.dataset.cp1 = item.id;
      b.textContent = `${item.id} · ${item.short || item.name}`;
      b.setAttribute("aria-pressed", String(item.id === state.cp1Domain));
      b.addEventListener("click", () => showDomain(item.id));
      ctrl.appendChild(b);
    }
    showDomain(bg.domains.some((x) => x.id === state.cp1Domain) ? state.cp1Domain : bg.domains[0].id);
  }

  function renderEarlyWave1() {
    const card = $("card-early-wave1");
    const ew = D.early_wave1;
    if (!card) return;
    if (!ew || !Array.isArray(ew.rows) || !ew.rows.length) {
      card.classList.add("is-hidden");
      return;
    }
    card.classList.remove("is-hidden");
    const noteEl = $("early-wave1-note");
    if (noteEl && ew.note) noteEl.textContent = T(ew.note);
    const findEl = $("early-wave1-findings");
    if (findEl) {
      const bullets = (Array.isArray(ew.findings) ? ew.findings : [])
        .map((x) => `<li>${esc(T(x))}</li>`)
        .join("");
      findEl.innerHTML = `<div class="c-title">首批 18 条新 7 域 300 s 样片视觉复核发现</div>${bullets ? `<ul class="points" style="margin:4px 0 0">${bullets}</ul>` : ""}`;
    }
    const tb = $("table-early-wave1");
    if (tb) {
      tb.innerHTML = `<thead><tr><th>域 / 场景</th><th>模型</th><th>状态</th><th class="num">T<sub>fail</sub> (s)</th><th>失败模式</th><th class="num">QAST<sub>clean</sub></th><th class="num">SWD (存活/ITT)</th><th class="num">光流 p95</th><th class="num">接缝比</th></tr></thead><tbody></tbody>`;
      const body = tb.querySelector("tbody");
      for (const r of ew.rows) {
        const isSurv = r.status === "survived";
        const stCls = isSurv ? "ok" : "fail";
        const stTxt = isSurv ? "全程存活" : (r.recovered ? "崩溃 (含恢复)" : "崩溃");
        const tr = document.createElement("tr");
        tr.innerHTML = `<td><strong>${esc(r.domain)} · ${esc(r.case_id)}</strong><div class="small muted"><code>${esc(r.trajectory)}</code></div></td>
          <td><span class="key" style="--k:${mMeta(r.model).color};margin-right:6px"></span>${esc(mMeta(r.model).short)}</td>
          <td><span class="tag ${stCls}">${esc(stTxt)}</span></td>
          <td class="num"><strong>${isNum(r.t_fail) ? esc(f1(r.t_fail)) : "&gt;299"}</strong></td>
          <td class="small">${esc(fmLabel(r.fail_mode || "none"))}</td>
          <td class="num">${esc(f1(r.qast_clean))} s</td>
          <td class="num">${esc(f2(r.lab_swd_alive))} / ${esc(f2(r.lab_swd_itt))}</td>
          <td class="num">${esc(f1(r.flow_p95))}</td>
          <td class="num">${esc(f2(r.seam_alive))}</td>`;
        body.appendChild(tr);
      }
    }
  }

  /* ---- P2. 2026 KV-Cache & Explicit Memory World Models (Phase 2) ---- */

  /* Null-returning Phase-2 horizon helper (never fabricates 300 s when horizon_s is missing) */
  function p2Horizon(p2) {
    return p2 && isNum(p2.horizon_s) && p2.horizon_s > 0 ? p2.horizon_s : null;
  }

  /* Fail-closed LL2 modality resolver: strictly "i2v" | "t2v" | "unknown", reconciled across arms & contrasts! */
  function p2Modality(p2) {
    if (!p2 || typeof p2 !== "object") return { mode: "unknown", conflict: false, conflictNote: "" };
    const raw = typeof p2.ll2_modality === "string" ? p2.ll2_modality.trim().toLowerCase() : "";
    const mode = (raw === "i2v" || raw === "t2v") ? raw : "unknown";
    let conflict = false;
    const notes = [];

    const arms = (p2.same_backbone_ablation && Array.isArray(p2.same_backbone_ablation.arms)) ? p2.same_backbone_ablation.arms : [];
    const ll2Arm = arms.find((a) => a && a.model === "LL2");
    if (ll2Arm) {
      if (typeof ll2Arm.modality_lock === "string") {
        const am = ll2Arm.modality_lock.trim().toLowerCase();
        if ((am === "i2v" || am === "t2v") && mode !== "unknown" && am !== mode) {
          conflict = true;
          notes.push(`arm.modality_lock=${am} 与 top-level=${mode} 冲突`);
        }
      }
      if (mode === "i2v" && ll2Arm.cross_modality === true) {
        conflict = true;
        notes.push("LL2 标为 cross_modality=true 但主模态标为 I2V");
      }
    }
    const expl = (p2.family_p2_holm && Array.isArray(p2.family_p2_holm.exploratory_cross_modality)) ? p2.family_p2_holm.exploratory_cross_modality : [];
    if (mode === "i2v" && expl.some((r) => r && r.exploratory_cross_modality === true)) {
      conflict = true;
      notes.push("探索性表中存在跨模态条目");
    }
    const e3c = (p2.exp3_stationary && Array.isArray(p2.exp3_stationary.contrasts)) ? p2.exp3_stationary.contrasts : [];
    if (mode === "i2v" && e3c.some((c) => c && c.cross_modality_warning === true)) {
      conflict = true;
      notes.push("Exp 3 对比中存在跨模态警告");
    }
    return { mode, conflict, conflictNote: notes.join("；") };
  }

  /* Single canonical arm label used across ALL Phase-2 charts, cards, R11 rows, VLM rows, and strips */
  function armLabel(model, regime, p2Obj) {
    const mShort = mMeta(model).short;
    if (model === "LL2") {
      const mInfo = p2Modality(p2Obj || D.phase2);
      if (mInfo.conflict) return `${mShort} [模态冲突]`;
      if (mInfo.mode === "t2v") return `${mShort} [T2V 跨模态]`;
      if (mInfo.mode === "i2v") return `${mShort} [I2V]`;
      return `${mShort} [模态未知]`;
    }
    if (regime === "stabilized") return `${mShort} 稳定化`;
    if (model === "Model-M" && regime === "native_i2v") return `${mShort} 原生 [I2V]`;
    if (model === "Model-S-T2V" || regime === "native_t2v") return `${mShort} [T2V]`;
    return mShort;
  }

  /* Single canonical R11 gate classifier (check rho first, Math.abs(rel) > 0.05, require n >= 6 for green 带宽稳健!) */
  function r11State(row) {
    if (!row || typeof row !== "object") {
      return { state: "not_evaluated", tagHtml: '<span class="tag neutral">未充分核验</span>' };
    }
    const hasRho = isNum(row.rank_spearman_rho);
    const hasRel = isNum(row.rel_shift_frac);
    const nP = isNum(row.n_paired) ? row.n_paired : null;
    if (hasRho && row.rank_spearman_rho < 0.95) {
      return { state: "sensitive", tagHtml: '<span class="tag warn">带宽敏感</span>' };
    }
    if (hasRel && Math.abs(row.rel_shift_frac) > 0.05) {
      return { state: "sensitive", tagHtml: '<span class="tag warn">带宽敏感</span>' };
    }
    if (nP === null || nP < 2 || !hasRel) {
      return { state: "not_evaluated", tagHtml: '<span class="tag neutral">未充分核验</span>' };
    }
    if (!hasRho) {
      return { state: "not_evaluated", tagHtml: '<span class="tag neutral">排序未测</span>' };
    }
    if (nP < 6) {
      return { state: "not_evaluated", tagHtml: `<span class="tag neutral">仅描述 · n=${esc(nP)}</span>` };
    }
    return { state: "robust", tagHtml: '<span class="tag ok">带宽稳健</span>' };
  }

  function p2DomainLabel(d) {
    if (!d || d === "unknown") return "未标注领域";
    return dLabel(d);
  }

  function renderPhase2Banner() {
    const p2 = D.phase2;
    const ban = $("p2-modality-banner");
    if (!p2 || !ban) return;
    const hP2 = p2Horizon(p2);
    const mInfo = p2Modality(p2);
    const isWarn = mInfo.mode !== "i2v" || mInfo.conflict;
    ban.className = "p2-guard-bar" + (isWarn ? " warn" : "");

    let modBadge, modMsg;
    if (mInfo.conflict) {
      modBadge = `<span class="tag warn">${esc(mMeta("LL2").short)} 模态配置冲突 · 请核验</span>`;
      modMsg = `检测到模态标注冲突（${esc(mInfo.conflictNote)}）；涉及 ${esc(mMeta("LL2").short)} 的主表检验已降级为仅描述。`;
    } else if (mInfo.mode === "t2v") {
      modBadge = `<span class="tag warn">${esc(mMeta("LL2").short)} 锁定模态: T2V · 跨模态隔离已启用</span>`;
      const ctrlStr = p2.same_backbone_ablation && p2.same_backbone_ablation.ll2_matched_control
        ? T(p2.same_backbone_ablation.ll2_matched_control)
        : mMeta("Model-S-T2V").short;
      modMsg = `当前 <strong>${esc(mMeta("LL2").short)}</strong> 运行于 <code>T2V</code> 模式（锁定主对照：<strong>${esc(ctrlStr)}</strong>）；跨模态条目受隔离保护，不作同模态确认性结论。`;
    } else if (mInfo.mode === "i2v") {
      modBadge = `<span class="tag ok">${esc(mMeta("LL2").short)} 锁定模态: I2V · 同模态对齐</span>`;
      modMsg = `当前 <strong>${esc(mMeta("LL2").short)}</strong> 运行于首帧驱动 <code>I2V</code> 模式，与 <strong>${esc(mMeta("Model-M").short)}</strong> 及 <strong>${esc(mMeta("MG35").short)}</strong> 在同骨干同模态下严格配对。`;
    } else {
      modBadge = `<span class="tag warn">${esc(mMeta("LL2").short)} 锁定模态: 未知 · 禁止默认同模态</span>`;
      modMsg = `上游数据未提供有效 <code>ll2_modality</code>；涉及 ${esc(mMeta("LL2").short)} 的检验按防误报原则降级为仅描述。`;
    }

    const modelsArr = Array.isArray(p2.models_present) ? p2.models_present : [];
    const modelsTxt = modelsArr.map((m) => armLabel(m, "", p2)).join(" · ");
    const seedsArr = parseSeedInts(p2.target_seeds);
    const effSeeds = seedsArr.length ? seedsArr : parseSeedInts(p2.target_seed !== undefined ? [p2.target_seed] : []);
    const isDualSeed = effSeeds.length >= 2;
    const seedPillTxt = isDualSeed
      ? `双种子配对 seeds=${effSeeds.join("+")}`
      : `单种子配对 seed=${effSeeds.length ? String(effSeeds[0]) : "–"}`;
    const hTxt = hP2 !== null ? `${Math.round(hP2)} s` : "–";
    const recTxt = isNum(p2.n_records_target_seed) ? String(p2.n_records_target_seed) : "–";
    ban.innerHTML = `${modBadge}
      <span class="tag neutral">${esc(seedPillTxt)} · 时长 ${esc(hTxt)} · 记录 ${esc(recTxt)} 条</span>
      ${modelsTxt ? `<span class="tag neutral">覆盖模型：${esc(modelsTxt)}</span>` : ""}
      <div style="flex:1 1 100%;margin-top:2px">${modMsg}</div>`;

    const h3Fam = $("p2-h3-family");
    const w3ObjB = p2.family_p2_w3_holm;
    const w3ListB = w3ObjB && Array.isArray(w3ObjB.tests) ? w3ObjB.tests.filter((r) => r && typeof r === "object") : [];
    if (h3Fam && w3ListB.length) {
      const w3MPreB = isNum(w3ObjB.family_size_prereg) ? w3ObjB.family_size_prereg : w3ListB.length;
      h3Fam.textContent = `2 · 确认性检验（Family P2 主族 + 双种子三切片 M=${w3MPreB}）`;
    }
    const ledeScopeEl = $("p2-lede-seed-scope");
    if (ledeScopeEl) {
      ledeScopeEl.textContent = isDualSeed ? `双种子配对队列（${effSeeds.join("+")}）` : "单种子配对队列";
    }
  }

  function renderPhase2MechChart() {
    const p2 = D.phase2;
    const elMech = $("chart-p2-mech");
    if (!elMech) return;
    if (!p2 || !p2.same_backbone_ablation || !Array.isArray(p2.same_backbone_ablation.arms)) {
      C.groupedBar(elMech, { categories: [], series: [], emptyText: "Phase-2 同骨干消融未启用" });
      return;
    }
    const hP2 = p2Horizon(p2);
    const fk = state.p2MechMetric || "rmst_causal_s";
    if (hP2 === null && fk !== "revisit_nmr") {
      C.groupedBar(elMech, { categories: [], series: [], emptyText: "缺少有效时长 horizon_s，暂不绘制柱图" });
      return;
    }
    const d2EstTag = (est) => (est === "itt" ? "ITT" : est === "alive_conditional" ? "存活条件" : "");
    const d2ArmEst = (p2.d2_revisit_and_memory && p2.d2_revisit_and_memory.arm_estimand) || "";
    const d2EstSuffix = d2ArmEst === "itt" ? " (全样本 ITT)" : "";
    const mCfg = {
      rmst_causal_s: { title: `存活时间 RMST_${Math.round(hP2)} (s)`, y: secAxis(hP2, "秒 (s)") },
      qast_healthy_motion_s: { title: "健康运动存活 QAST-HM (s)", y: secAxis(hP2, "秒 (s)") },
      revisit_nmr: { title: `D2 3D 回访记忆 Revisit-NMR ↑${d2EstSuffix}`, y: { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], format: f2 } },
      stationary_rmst: { title: `静止相机 (c2w=I) RMST_${Math.round(hP2)} (s)`, y: secAxis(hP2, "秒 (s)") },
    }[fk] || { title: fk, y: { format: f2 } };

    const titleEl = $("title-p2-mech");
    if (titleEl) titleEl.textContent = `同骨干 4 路消融 · ${mCfg.title}`;

    const arms = p2.same_backbone_ablation.arms.filter((a) => a && typeof a === "object");
    const armColors = {
      "Model-M__native_i2v": "var(--c-m)",
      "Model-M__stabilized": "var(--c-mc2)",
      "MG35__native_i2v": "var(--c-mg35)",
    };
    const cats = [];
    const vals = [];
    const counts = [];
    for (const a of arms) {
      const v = a.metrics ? a.metrics[fk] : null;
      if (!isNum(ciVal(v))) continue;
      const col = armColors[a.key] || (a.model === "LL2" ? "var(--c-ll2)" : mMeta(a.model).color);
      const nVal = a.counts ? a.counts[fk] : null;
      const armH = a.horizons && isNum(a.horizons[fk]) ? a.horizons[fk] : null;
      const armEst = a.estimands && a.estimands[fk] ? d2EstTag(a.estimands[fk]) : "";
      const subParts = [];
      if (isNum(nVal)) subParts.push(`n=${nVal}`);
      if (fk === "revisit_nmr" && armEst) subParts.push(armEst);
      if (fk !== "revisit_nmr" && armH !== null && hP2 !== null && armH < hP2 - 5) {
        subParts.push(`上限 ${Math.round(armH)} s`);
      }
      cats.push({ label: armLabel(a.model, a.regime, p2), sub: subParts.join(" · "), color: col });
      vals.push(v);
      counts.push(nVal);
    }

    let ySpec = mCfg.y;
    if (fk === "revisit_nmr") {
      const nums = vals.map(ciVal).filter(isNum);
      if (nums.some((v) => v < 0 || v > 1)) ySpec = { format: f2 };
    }
    C.groupedBar(elMech, {
      height: 245,
      colorBy: "category",
      legend: false,
      categories: cats,
      series: [{ name: mCfg.title, color: "var(--ink-2)", values: vals, counts }],
      showCI: state.showCI,
      y: ySpec,
      catLabel: "模型臂",
      emptyText: `暂无数据 · ${mCfg.title}`,
      aria: "Phase-2 同骨干 4 路机制消融",
    });
  }

  function renderPhase2Frustum() {
    const p2 = D.phase2;
    const elFr = $("chart-p2-frustum");
    if (!elFr) return;
    if (!p2 || typeof p2 !== "object") {
      C.groupedBar(elFr, { categories: [], series: [], emptyText: "未提供 Phase-2 数据" });
      return;
    }
    const hP2 = p2Horizon(p2);
    if (hP2 === null) {
      C.groupedBar(elFr, { categories: [], series: [], emptyText: "缺少有效时长 horizon_s，暂不绘制视锥消融柱图" });
      return;
    }
    const frArms = (p2.frustum_memory_ablation && Array.isArray(p2.frustum_memory_ablation.arms))
      ? p2.frustum_memory_ablation.arms.filter((a) => a && typeof a === "object")
      : [];
    const frSeries = frArms.map((a) => ({
      name: a.model === "Model-L-Mem"
        ? `${mMeta("Model-L-Mem").short} (Memory ON)`
        : a.model === "Model-L"
        ? `${mMeta("Model-L").short} (Memory OFF)`
        : armLabel(a.model, a.regime, p2),
      color: mMeta(a.model).color,
      values: [a.metrics ? a.metrics.rmst_causal_s : null, a.metrics ? a.metrics.qast_healthy_motion_s : null],
      counts: [a.counts ? a.counts.rmst_causal_s : null, a.counts ? a.counts.qast_healthy_motion_s : null],
    }));
    C.groupedBar(elFr, {
      height: 245,
      categories: [
        { label: `RMST_${Math.round(hP2)}`, sub: "存活时间" },
        { label: "QAST-HM", sub: "健康运动存活" },
      ],
      series: frSeries,
      showCI: state.showCI,
      y: secAxis(hP2, "秒 (s)"),
      catLabel: "视锥消融指标",
      emptyText: `暂无数据 · ${mMeta("Model-L").short} 视锥消融`,
      aria: "大尺度显式视锥记忆消融",
    });

    const notesBox = $("p2-ablation-notes");
    if (notesBox) {
      notesBox.textContent = "";
      const pills = [];
      for (const a of frArms) {
        if (a.metrics && isNum(ciVal(a.metrics.revisit_nmr))) {
          const frEst = (a.estimands && a.estimands.revisit_nmr) || (p2.d2_revisit_and_memory && p2.d2_revisit_and_memory.arm_estimand) || "";
          const estLbl = frEst === "itt" ? " (ITT)" : "";
          pills.push(`${mMeta(a.model).short} D2 NMR${estLbl} ${f3(ciVal(a.metrics.revisit_nmr))}`);
        }
        if (a.metrics && isNum(ciVal(a.metrics.audc_d_clipt_itt))) {
          pills.push(`${mMeta(a.model).short} ΔCLIP-T ${signed(ciVal(a.metrics.audc_d_clipt_itt), f3)}`);
        }
      }
      if (p2.same_backbone_ablation && p2.same_backbone_ablation.ll2_matched_control) {
        pills.push(`${mMeta("LL2").short} 主对照：${T(p2.same_backbone_ablation.ll2_matched_control)}`);
      }
      for (const txt of pills) {
        const sp = document.createElement("span");
        sp.className = "qc-pill";
        sp.textContent = txt;
        notesBox.appendChild(sp);
      }
    }
  }

  function renderPhase2Family() {
    const p2 = D.phase2;
    const fChart = $("chart-p2-family");
    const tb = $("table-p2-family");
    if (!p2 || !p2.family_p2_holm) {
      setTakeaway("chart-p2-family", "");
      if (fChart) C.forestPlot(fChart, { rows: [], emptyText: "Phase-2 Family P2 未启用" });
      return;
    }
    const fp2 = p2.family_p2_holm;
    const allTests = Array.isArray(fp2.tests) ? fp2.tests.filter((r) => r && typeof r === "object") : [];
    const mPre = isNum(fp2.family_size_prereg) ? fp2.family_size_prereg : allTests.length;
    const mInfo = p2Modality(p2);

    const subEl = $("p2-family-sub");
    if (subEl) {
      subEl.textContent = `森林图仅含以秒计的终点，完整结果见下表 · 预注册 M=${mPre}`;
    }

    // Exact fail-closed modality gate for LL2 rows (unknown, conflict, or cross-modality T2V vs I2V)
    const isT2VArm = (m, reg) => m === "Model-S-T2V" || reg === "native_t2v";
    const rowModalityGate = (r) => {
      const ra = String(r.regime_a || "");
      const rb = String(r.regime_b || "");
      if (r.cross_modality === true) return "cross";
      if ((ra === "native_t2v" && rb && rb !== "native_t2v") || (rb === "native_t2v" && ra && ra !== "native_t2v")) return "cross";
      const hasLL2 = r.model_a === "LL2" || r.model_b === "LL2" || /(^|[^\w-])LL2(?![\w-])/.test(String(r.contrast || ""));
      if (hasLL2) {
        if (mInfo.conflict) return "conflict";
        if (mInfo.mode === "unknown") return "unknown";
        if (mInfo.mode === "t2v") {
          const other = r.model_a === "LL2" ? [r.model_b, rb] : [r.model_a, ra];
          if (!isT2VArm(other[0], other[1])) return "cross";
        }
      }
      return null;
    };

    const tf = state.p2TrackFilter || "all";
    let rows = allTests;
    if (tf === "sig") rows = allTests.filter((r) => computeVerdict(Object.assign({}, r, { modality_gate: rowModalityGate(r) }), mPre).sig);
    else if (tf === "P2-1" || tf === "P2-2" || tf === "P2-3") rows = allTests.filter((r) => String(r.track || "") === tf);

    const allSigIds = allTests
      .filter((r) => computeVerdict(Object.assign({}, r, { modality_gate: rowModalityGate(r) }), mPre).sig)
      .map((r) => r.test_id || r.id)
      .filter(Boolean);
    if (allTests.length) {
      setTakeaway(
        "chart-p2-family",
        allSigIds.length
          ? `Family P2：${allSigIds.length}/${mPre} 项校正后显著（${allSigIds.join("、")}）`
          : `Family P2：当前 ${allTests.length} 项均未达校正后显著，仅作描述`
      );
    } else {
      setTakeaway("chart-p2-family", "");
    }

    const unitShort = (r) => {
      const u = r.unit || (isSecondsEndpoint(r) ? "s" : "");
      if (u === "s") return "s";
      if (u === "nmr") return "NMR";
      if (u === "delta_clip_t") return "ΔCLIP-T";
      if (u === "swd") return "SWD";
      return u || "–";
    };

    const hP2Fam = p2Horizon(p2);
    const forestRows = rows
      .filter((r) => r.status === "ok" && isNum(r.diff) && isSecondsEndpoint(r))
      .map((r) => {
        const mg = rowModalityGate(r);
        const vd = computeVerdict(Object.assign({}, r, { modality_gate: mg }), mPre);
        const tid = r.test_id || r.id || "P2";
        const nTag = isNum(r.n_paired) ? `n=${r.n_paired}` : "缺 n";
        const hTag = (isNum(r.horizon_s) && hP2Fam !== null && r.horizon_s < hP2Fam - 5) ? `上限 ${Math.round(r.horizon_s)} s` : "";
        const mgTxt = mg === "unknown" ? "模态未知" : mg === "conflict" ? "模态冲突" : mg === "cross" ? "跨模态警告" : "";
        return {
          label: `${tid} · ${T(r.label || epLabel(r.endpoint))}`,
          sublabel: [T(r.contrast), nTag, hTag, mgTxt].filter(Boolean).join(" · "),
          diff: r.diff,
          lo: Array.isArray(r.ci95) ? r.ci95[0] : null,
          hi: Array.isArray(r.ci95) ? r.ci95[1] : null,
          p: vd.pv.p,
          pLabel: vd.pv.kind === "p_Holm" ? `p_Holm (M=${mPre})` : vd.pv.kind,
          pShort: vd.pv.short,
          adjusted: vd.pv.adjusted && !vd.underpowered && !mg,
          sig: vd.sig,
          color: vd.sig ? "var(--c-ok)" : "var(--ink-3)",
          note: "",
        };
      });

    if (fChart) {
      C.forestPlot(fChart, {
        rows: forestRows,
        xLabel: "配对差值 Δ（秒）· 虚线 = 无差异",
        emptyText: "当前筛选下暂无时间类配对效应量",
        aria: "Family P2 确认性配对效应森林图",
      });
    }

    if (tb) {
      tb.innerHTML = `<thead><tr>
        <th>检验项</th><th>对比</th><th class="num">n</th>
        <th class="num">均值 A / B</th><th class="num">配对 Δ (95% CI)</th><th>量纲</th>
        <th class="num">p<sub>perm</sub></th><th class="num">校正 p</th><th>结论</th>
      </tr></thead><tbody></tbody>`;
      const body = tb.querySelector("tbody");
      if (!rows.length) {
        body.innerHTML = `<tr><td colspan="9" class="muted" style="text-align:center;padding:14px">当前筛选下无检验项</td></tr>`;
      } else {
        for (const r of rows) {
          const mg = rowModalityGate(r);
          const vd = computeVerdict(Object.assign({}, r, { modality_gate: mg }), mPre);
          const nf = isSecondsEndpoint(r) ? f1 : f3;
          const ci = !vd.isMiss && Array.isArray(r.ci95) && isNum(r.ci95[0]) && isNum(r.ci95[1])
            ? `[${nf(r.ci95[0])}, ${nf(r.ci95[1])}]`
            : "";
          const scopeTag = r.domain_scope ? ` <span class="tag neutral">${esc(r.domain_scope)}</span>` : "";
          const hRowTag = (isNum(r.horizon_s) && hP2Fam !== null && r.horizon_s < hP2Fam - 5)
            ? ` <span class="tag neutral">上限 ${esc(Math.round(r.horizon_s))} s</span>` : "";
          const fbTag = r.is_fallback ? ` <span class="tag warn">替代指标</span>` : "";
          const mgTag = mg === "unknown"
            ? ' <span class="tag warn">模态未知</span>'
            : mg === "conflict"
            ? ' <span class="tag warn">模态冲突</span>'
            : mg === "cross"
            ? ' <span class="tag warn">跨模态警告</span>'
            : "";
          const abStr = isNum(r.mean_a) && isNum(r.mean_b) ? `${nf(r.mean_a)} / ${nf(r.mean_b)}` : "–";
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><strong>${esc(r.test_id || r.id || "–")}</strong> · ${esc(T(r.label || epLabel(r.endpoint)))}${scopeTag}${hRowTag}${fbTag}${mgTag}</td>
            <td>${esc(T(r.contrast || "–"))}</td>
            <td class="num">${esc(r.n_paired ?? "–")}</td>
            <td class="num">${esc(abStr)}</td>
            <td class="num">${vd.isMiss ? "–" : esc(signed(r.diff, nf))}${ci ? ` <span class="muted">${esc(ci)}</span>` : ""}</td>
            <td class="small muted">${esc(unitShort(r))}</td>
            <td class="num">${esc(fp(r.p_perm))}</td>
            <td class="num"><strong>${esc(fp(vd.pv.p))}</strong> <span class="small muted">${esc(vd.pv.short)}</span></td>
            <td>${vd.badgeHtml}</td>`;
          body.appendChild(tr);
        }
      }
    }

    // Exploratory cross-modality / secondary reference table
    const ecWrap = $("p2-expl-cross-wrap");
    const ecTb = $("table-p2-exploratory-cross");
    const ecRows = Array.isArray(fp2.exploratory_cross_modality) ? fp2.exploratory_cross_modality.filter((r) => r && typeof r === "object") : [];
    if (ecWrap && ecTb) {
      if (!ecRows.length) {
        ecWrap.classList.add("is-hidden");
      } else {
        ecWrap.classList.remove("is-hidden");
        ecTb.innerHTML = `<thead><tr><th>探索性对比</th><th>终点</th><th class="num">n</th><th class="num">均值 A / B</th><th class="num">Δ (95% CI)</th><th class="num">p<sub>perm</sub></th><th>口径</th></tr></thead><tbody></tbody>`;
        const b = ecTb.querySelector("tbody");
        for (const r of ecRows) {
          const ci = Array.isArray(r.ci95) && isNum(r.ci95[0]) && isNum(r.ci95[1]) ? `[${f2(r.ci95[0])}, ${f2(r.ci95[1])}]` : "";
          const badge = r.exploratory_cross_modality === true
            ? '<span class="tag warn">跨模态 · 非主族</span>'
            : '<span class="tag neutral">探索性 · 非主族</span>';
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><strong>${esc(T(r.contrast || "–"))}</strong>${r.note ? `<div class="small muted">${esc(T(r.note))}</div>` : ""}</td>
            <td>${esc(epLabel(r.endpoint || "–"))}</td>
            <td class="num">${esc(r.n_paired ?? "–")}</td>
            <td class="num">${isNum(r.mean_a) && isNum(r.mean_b) ? `${esc(f2(r.mean_a))} / ${esc(f2(r.mean_b))}` : "–"}</td>
            <td class="num">${esc(signed(r.diff, f2))}${ci ? ` <span class="muted">${esc(ci)}</span>` : ""}</td>
            <td class="num">${esc(fp(r.p_perm))}</td>
            <td>${badge}</td>`;
          b.appendChild(tr);
        }
      }
    }

    // Jointly-alive Principal-Stratum table
    const jaWrap = $("p2-ja-wrap");
    const jaTb = $("table-p2-ja");
    const jaRows = Array.isArray(p2.jointly_alive_principal_stratum) ? p2.jointly_alive_principal_stratum.filter((r) => r && typeof r === "object") : [];
    if (jaWrap && jaTb) {
      if (!jaRows.length) {
        jaWrap.classList.add("is-hidden");
      } else {
        jaWrap.classList.remove("is-hidden");
        jaTb.innerHTML = `<thead><tr><th>轨 / 崩溃前终点</th><th>对比</th><th class="num">n</th><th class="num">共同窗中位</th><th class="num">Δ (95% CI)</th><th class="num">p<sub>perm</sub></th><th class="num">校正 p</th><th>校正</th><th>结论</th></tr></thead><tbody></tbody>`;
        const b = jaTb.querySelector("tbody");
        for (const r of jaRows) {
          const vd = computeVerdict(r, r.family_size || jaRows.length || 1);
          const ci = !vd.isMiss && Array.isArray(r.ci95) && isNum(r.ci95[0]) && isNum(r.ci95[1]) ? `[${f3(r.ci95[0])}, ${f3(r.ci95[1])}]` : "";
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><strong>${esc(r.track || "JA")}</strong> · ${esc(T(r.label || epLabel(r.endpoint) || "–"))}</td>
            <td>${esc(T(r.contrast || "–"))}</td>
            <td class="num">${esc(r.n_paired ?? "–")}</td>
            <td class="num">${isNum(r.median_joint_window_s) ? `${esc(f1(r.median_joint_window_s))} s` : "–"}</td>
            <td class="num">${vd.isMiss ? "–" : esc(signed(r.diff, f3))}${ci ? ` <span class="muted">${esc(ci)}</span>` : ""}</td>
            <td class="num">${esc(fp(r.p_perm))}</td>
            <td class="num"><strong>${esc(fp(vd.pv.p))}</strong></td>
            <td class="small muted">${esc(vd.pv.kind)}</td>
            <td>${vd.badgeHtml}</td>`;
          b.appendChild(tr);
        }
      }
    }
  }

  function renderPhase2Wave3() {
    const p2 = D.phase2;
    const card = $("card-p2-w3-family");
    const w3Tb = $("table-p2-w3-family");
    const sensWrap = $("p2-w3-sens-wrap");
    const sensTb = $("table-p2-w3-sens");
    const iccWrap = $("p2-w3-icc-wrap");
    const iccTb = $("table-p2-w3-icc");
    if (!card) return;
    const w3 = p2 && p2.family_p2_w3_holm;
    const w3Tests = w3 && Array.isArray(w3.tests) ? w3.tests.filter((r) => r && typeof r === "object") : [];
    if (!w3Tests.length) {
      card.classList.add("is-hidden");
      if (sensWrap) sensWrap.classList.add("is-hidden");
      if (iccWrap) iccWrap.classList.add("is-hidden");
      return;
    }
    card.classList.remove("is-hidden");
    const mPre = isNum(w3.family_size_prereg) ? w3.family_size_prereg : w3Tests.length;
    const w3DrawerTitle = $("p2-w3-drawer-title");
    if (w3DrawerTitle) {
      w3DrawerTitle.textContent = `双种子三切片确认族（Family P2-W3，M=${mPre}）与方差分解`;
    }
    const hP2Fam = p2Horizon(p2);
    const mInfoW3 = p2Modality(p2);
    const w3ModGate = (r) => {
      const ra = String(r.regime_a || "");
      const rb = String(r.regime_b || "");
      if ((ra === "native_t2v" && rb && rb !== "native_t2v") || (rb === "native_t2v" && ra && ra !== "native_t2v")) return "cross";
      const hasLL2 = r.model_a === "LL2" || r.model_b === "LL2";
      if (hasLL2) {
        if (mInfoW3.conflict) return "conflict";
        if (mInfoW3.mode === "unknown") return "unknown";
      }
      return null;
    };
    const w3SeedsList = parseSeedInts(w3.target_seeds);
    const effW3Seeds = w3SeedsList.length ? w3SeedsList : parseSeedInts(p2.target_seeds);
    const seedsLbl = effW3Seeds.length ? effW3Seeds.join("+") : "–";
    const s4002LockedIds = w3Tests.filter((r) => String(r.confirmatory_slice) === "4002").map((r) => r.test_id).filter(Boolean);
    const pooledLockedIds = w3Tests.filter((r) => String(r.confirmatory_slice) === "pooled").map((r) => r.test_id).filter(Boolean);
    const ruleEl = $("p2-w3-rule-sub");
    if (ruleEl) {
      const indepPart = s4002LockedIds.length
        ? `独立新种子复现项（${s4002LockedIds.join("、")}）锁定于新增独立种子 s4002；`
        : "";
      const poolPart = pooledLockedIds.length
        ? `双种子合并验证项（共 ${pooledLockedIds.length} 项）锁定于合并 ${seedsLbl}（含冻结 s4001 与新增 s4002）。`
        : "";
      ruleEl.textContent = `每项对比预先锁定唯一主确认切片：${indepPart}${poolPart}下表并列汇报各切片未校正 p_perm 与预注册 M=${mPre} 的主确认 Holm 校正 p_Holm。`;
    }

    const covBox = $("p2-w3-cov-pills");
    if (covBox) {
      const okN = w3Tests.filter((r) => r.status === "ok").length;
      const sigN = w3Tests.filter((r) => computeVerdict(Object.assign({}, r, { modality_gate: w3ModGate(r) }), mPre).sig).length;
      const pills = [
        `<span class="qc-pill">目标种子切片：<strong>${esc(effW3Seeds.length ? effW3Seeds.join(" + ") : "–")}</strong></span>`,
        `<span class="qc-pill">就绪检验：<strong>${esc(okN)} / ${esc(mPre)}</strong></span>`,
        `<span class="tag ${sigN > 0 ? "ok" : "neutral"}">校正后显著：${esc(sigN)} / ${esc(mPre)}</span>`,
      ];
      const cov = w3.seed_coverage_audit && typeof w3.seed_coverage_audit === "object" ? w3.seed_coverage_audit : null;
      if (cov && Object.keys(cov).length) {
        const reqSeedKeys = effW3Seeds.map(String);
        const totArms = Object.keys(cov).length;
        const fullArms = Object.values(cov).filter((sv) => {
          if (!sv || typeof sv !== "object") return false;
          if (reqSeedKeys.length) return reqSeedKeys.every((sk) => isNum(sv[sk]) && sv[sk] > 0);
          const vals = Object.values(sv);
          return vals.length >= 2 && vals.every((c) => isNum(c) && c > 0);
        }).length;
        pills.push(`<span class="qc-pill">全种子覆盖臂：<strong>${esc(fullArms)} / ${esc(totArms)}</strong></span>`);
      }
      covBox.innerHTML = pills.join("");
    }

    const sliceLabel = (sk) => (sk === "pooled" ? "合并" : `s${sk}`);
    const tfW3 = state.p2TrackFilter || "all";
    let displayW3Tests = w3Tests;
    if (tfW3 === "sig") {
      displayW3Tests = w3Tests.filter((r) => computeVerdict(Object.assign({}, r, { modality_gate: w3ModGate(r) }), mPre).sig);
    } else if (tfW3 === "P2-1" || tfW3 === "P2-2" || tfW3 === "P2-3") {
      displayW3Tests = w3Tests.filter((r) => String(r.track || "").replace(/^P2-W\d+-/, "P2-") === tfW3);
    }

    if (w3Tb) {
      w3Tb.innerHTML = `<thead><tr>
        <th>检验项与锁定切片</th><th>对比与口径</th><th class="num">n (运行)</th>
        <th class="num">s4001 Δ (未校正 p)</th><th class="num">s4002 Δ (未校正 p)</th><th class="num">Pooled Δ (未校正 p)</th>
        <th class="num">确认 Δ (95% CI)</th><th class="num">p<sub>perm</sub> / p<sub>Holm</sub> (M=${esc(mPre)})</th><th>结论</th>
      </tr></thead><tbody></tbody>`;
      const b = w3Tb.querySelector("tbody");
      if (!displayW3Tests.length) {
        b.innerHTML = `<tr><td colspan="9" class="muted" style="text-align:center;padding:14px">当前筛选下无检验项</td></tr>`;
      }
      for (const r of displayW3Tests) {
        const vd = computeVerdict(Object.assign({}, r, { modality_gate: w3ModGate(r) }), mPre);
        const nf = isSecondsEndpoint(r) ? f1 : f3;
        const ci = !vd.isMiss && Array.isArray(r.ci95) && isNum(r.ci95[0]) && isNum(r.ci95[1])
          ? `[${nf(r.ci95[0])}, ${nf(r.ci95[1])}]` : "";
        const bs = (r.by_seed && typeof r.by_seed === "object") ? r.by_seed : {};
        const fmtSlice = (sk) => {
          const sl = bs[sk];
          if (!sl || !isNum(sl.diff)) return '<span class="muted">–</span>';
          const isConf = String(r.confirmatory_slice || "pooled") === sk;
          const pSub = isNum(sl.p_perm) ? ` <span class="small muted">(${fp(sl.p_perm)})</span>` : "";
          const valHtml = esc(signed(sl.diff, nf));
          return isConf ? `<span class="w3-active-slice">${valHtml}</span>${pSub}` : `${valHtml}${pSub}`;
        };
        const scopeTag = r.domain_scope ? ` <span class="tag neutral">${esc(r.domain_scope)}</span>` : "";
        const hTag = (isNum(r.horizon_s) && hP2Fam !== null && r.horizon_s < hP2Fam - 5)
          ? ` <span class="tag neutral">上限 ${esc(Math.round(r.horizon_s))} s</span>` : "";
        const intTag = r.contrast_type === "interaction_stat_minus_mov" ? ' <span class="tag neutral">交互项</span>' : "";
        const statNoCam = [];
        if (isStationaryRegime(r.regime_a) && isNoCameraModel(r.model_a)) statNoCam.push(r.model_a);
        if (isStationaryRegime(r.regime_b) && isNoCameraModel(r.model_b) && !statNoCam.includes(r.model_b)) statNoCam.push(r.model_b);
        const caveatLines = [];
        for (const nm of statNoCam) {
          caveatLines.push(`${mMeta(nm).short}：${staticCaveatText(nm, "stationary")}`);
        }
        const rawCav = typeof r.caveat_note === "string" ? r.caveat_note.trim() : "";
        if (rawCav && (!statNoCam.length || !/no\s+c2w|text-prompted\s+static/i.test(rawCav))) {
          caveatLines.push(T(rawCav));
        }
        const caveatHtml = caveatLines.length
          ? `<div class="small muted">注：${esc(caveatLines.join("；"))}</div>` : "";
        const nStr = isNum(r.n_paired)
          ? (isNum(r.n_runs_paired) && r.n_runs_paired > r.n_paired ? `${r.n_paired} (${r.n_runs_paired})` : String(r.n_paired))
          : "–";
        const tr = document.createElement("tr");
        tr.innerHTML = `<td><strong>${esc(r.test_id || "–")}</strong><span class="slice-badge">锁定 ${esc(sliceLabel(r.confirmatory_slice || "pooled"))}</span><div>${esc(T(r.label || epLabel(r.endpoint)))}${scopeTag}${hTag}${intTag}</div></td>
          <td>${esc(T(r.contrast || "–"))}${caveatHtml}</td>
          <td class="num">${esc(nStr)}</td>
          <td class="num">${fmtSlice("4001")}</td>
          <td class="num">${fmtSlice("4002")}</td>
          <td class="num">${fmtSlice("pooled")}</td>
          <td class="num">${vd.isMiss ? "–" : `<strong>${esc(signed(r.diff, nf))}</strong>`}${ci ? ` <span class="muted">${esc(ci)}</span>` : ""}</td>
          <td class="num">${esc(fp(r.p_perm))} / <strong>${esc(fp(vd.pv.p))}</strong></td>
          <td>${vd.badgeHtml}</td>`;
        b.appendChild(tr);
      }
    }

    const sensRows = Array.isArray(w3.d2_sensitivity_rows) ? w3.d2_sensitivity_rows.filter((s) => s && typeof s === "object") : [];
    if (sensWrap && sensTb) {
      if (!sensRows.length) {
        sensWrap.classList.add("is-hidden");
      } else {
        sensWrap.classList.remove("is-hidden");
        sensTb.innerHTML = `<thead><tr><th>敏感性检验</th><th>对比</th><th class="num">n (运行)</th><th class="num">均值 A / B</th><th class="num">Δ (95% CI)</th><th class="num">p<sub>perm</sub> (未校正)</th></tr></thead><tbody></tbody>`;
        const sb = sensTb.querySelector("tbody");
        for (const sr of sensRows) {
          const ci = Array.isArray(sr.ci95) && isNum(sr.ci95[0]) && isNum(sr.ci95[1]) ? `[${f3(sr.ci95[0])}, ${f3(sr.ci95[1])}]` : "";
          const nStr = isNum(sr.n_paired)
            ? (isNum(sr.n_runs_paired) && sr.n_runs_paired > sr.n_paired ? `${sr.n_paired} (${sr.n_runs_paired})` : String(sr.n_paired))
            : "–";
          const abStr = isNum(sr.mean_a) && isNum(sr.mean_b) ? `${f3(sr.mean_a)} / ${f3(sr.mean_b)}` : "–";
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><strong><code>${esc(sr.sensitivity_id || "–")}</code></strong> <span class="small muted">${esc(epLabel(sr.endpoint || ""))}</span></td>
            <td>${esc(T(sr.contrast || "–"))}</td>
            <td class="num">${esc(nStr)}</td>
            <td class="num">${esc(abStr)}</td>
            <td class="num">${isNum(sr.diff) ? esc(signed(sr.diff, f3)) : "–"}${ci ? ` <span class="muted">${esc(ci)}</span>` : ""}</td>
            <td class="num">${esc(fp(sr.p_perm))}</td>`;
          sb.appendChild(tr);
        }
      }
    }

    const iccRows = Array.isArray(p2.variance_decomposition_icc) ? p2.variance_decomposition_icc.filter((x) => x && typeof x === "object") : [];
    if (iccWrap && iccTb) {
      if (!iccRows.length) {
        iccWrap.classList.add("is-hidden");
      } else {
        iccWrap.classList.remove("is-hidden");
        iccTb.innerHTML = `<thead><tr>
          <th>架构 × 条件</th><th class="num">n 场景</th><th class="num">RMST ICC</th>
          <th class="num">σ<sub>prompt</sub> / σ<sub>seed</sub> (s)</th><th class="num">双种子 SE 缩减</th>
          <th class="num">各子种子均值 (s)</th><th class="num">QAST-HM ICC</th>
        </tr></thead><tbody></tbody>`;
        const ib = iccTb.querySelector("tbody");
        for (const item of iccRows) {
          const rm = (item.metrics && item.metrics.rmst_causal_s) || {};
          const qh = (item.metrics && item.metrics.qast_healthy_motion_s) || {};
          const sm = (rm.seed_means && typeof rm.seed_means === "object") ? rm.seed_means : {};
          const smKeys = Object.keys(sm).sort();
          const smStr = smKeys.length >= 2
            ? smKeys.map((k) => f1(sm[k])).join(" / ")
            : (smKeys.length === 1 ? f1(sm[smKeys[0]]) : "–");
          const sigStr = isNum(rm.sigma_prompt) && isNum(rm.sigma_seed)
            ? `${f1(rm.sigma_prompt)} / ${f1(rm.sigma_seed)}` : "–";
          const nScIcc = rm.n_prompts ?? qh.n_prompts ?? null;
          const descIccTag = isNum(nScIcc) && nScIcc < 6 ? ' <span class="tag warn">仅描述</span>' : "";
          const cavIccTag = staticCaveatBadge(item.model, item.regime);
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><span class="key" style="--k:${mMeta(item.model).color};margin-right:6px"></span><strong>${esc(armLabel(item.model, "", p2))}</strong> · ${esc(rShort(item.regime))}${cavIccTag}${descIccTag}</td>
            <td class="num">${esc(nScIcc ?? "–")}</td>
            <td class="num"><strong>${isNum(rm.icc) ? esc(f3(rm.icc)) : "–"}</strong></td>
            <td class="num">${esc(sigStr)}</td>
            <td class="num">${isNum(rm.se_reduction_pct) ? `${esc(f1(rm.se_reduction_pct))}%` : "–"}</td>
            <td class="num">${esc(smStr)}</td>
            <td class="num">${isNum(qh.icc) ? esc(f3(qh.icc)) : "–"}</td>`;
          ib.appendChild(tr);
        }
      }
    }
  }

  function renderPhase2D2Memory() {
    const p2 = D.phase2;
    const nmrEl = $("chart-p2-d2-nmr");
    if (!p2 || typeof p2 !== "object") {
      if (nmrEl) C.groupedBar(nmrEl, { categories: [], series: [], emptyText: "未提供 Phase-2 数据" });
      return;
    }
    const d2m = p2.d2_revisit_and_memory || {};
    const traceBox = $("p2-mem-trace-pills");
    if (traceBox) {
      const ate = d2m.d2_mg35_vs_model_m_pose_ate;
      const atePill = ate && isNum(ate.diff)
        ? `<span class="qc-pill">D2 姿态 ATE (${esc(armLabel("MG35", "native_i2v", p2))} − ${esc(armLabel("Model-M", "native_i2v", p2))})：<strong>${esc(signed(ate.diff, f3))}</strong> (n=${esc(ate.n_paired ?? "–")}, p=${esc(fp(ate.p_perm))})</span>`
        : "";
      const hasStatTraces = isNum(d2m.n_stationary_memory_traces_loaded) && d2m.n_stationary_memory_traces_loaded > 0;
      const movTraceLbl = hasStatTraces ? "运动记忆轨迹" : "记忆轨迹";
      const statTrPill = hasStatTraces
        ? `<span class="qc-pill">静止记忆轨迹：<strong>${esc(d2m.n_stationary_memory_traces_loaded)}</strong></span>`
        : "";
      traceBox.innerHTML = `
        <span class="qc-pill">${movTraceLbl}：<strong>${esc(d2m.n_memory_traces_loaded ?? "–")}</strong></span>
        ${statTrPill}
        <span class="qc-pill">全基准配对：<strong>${esc(d2m.n_matched_trace_scenes ?? "–")}</strong></span>
        <span class="qc-pill">D2 配对：<strong>${esc(d2m.n_matched_d2_trace_scenes ?? "–")}</strong></span>
        ${atePill}`;
    }

    const d2Sums = (d2m.d2_model_summaries && typeof d2m.d2_model_summaries === "object") ? d2m.d2_model_summaries : {};
    const d2Priority = ["Model-L-Mem", "Model-L", "MG35", "LL2", "Model-M", "Model-S", "Model-S-T2V"];
    const d2Models = d2Priority.filter((m) => d2Sums[m] && typeof d2Sums[m] === "object")
      .concat(Object.keys(d2Sums).filter((m) => !d2Priority.includes(m) && d2Sums[m] && typeof d2Sums[m] === "object"));
    const hasIttNmr = d2Models.some((m) => isNum(ciVal(d2Sums[m].nmr_itt_ci3)));
    const allNmrVals = d2Models.flatMap((m) => [ciVal(d2Sums[m].nmr_ci3), ciVal(d2Sums[m].nmr_itt_ci3)]).filter(isNum);
    const nmrY = allNmrVals.some((v) => v < 0 || v > 1) ? { format: f2 } : { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], format: f2 };
    const cats = d2Models.map((m) => {
      const dm = d2Sums[m];
      let subTxt = "";
      if (hasIttNmr) {
        const nAl = isNum(dm.n_scenes) ? dm.n_scenes : null;
        const nIt = isNum(dm.n_scenes_itt) ? dm.n_scenes_itt : null;
        const smallFlag = nAl !== null && nAl > 0 && nAl < 6 ? "*" : "";
        subTxt = `活=${nAl ?? "–"}${smallFlag} / ITT=${nIt ?? "–"}`;
      } else {
        const nSc = dm.n_scenes;
        subTxt = isNum(nSc) ? (nSc < 6 ? `n=${nSc} (仅描述)` : `n=${nSc}`) : "";
      }
      return {
        label: armLabel(m, "", p2),
        sub: subTxt,
        color: mMeta(m).color,
      };
    });
    if (hasIttNmr) {
      C.groupedBar(nmrEl, {
        height: 245,
        categories: cats,
        compactNulls: false,
        series: [
          {
            name: "存活期 Revisit-NMR ↑ (左 · 蓝)",
            color: "var(--c-metric-1, #1b64be)",
            values: d2Models.map((m) => d2Sums[m].nmr_ci3),
            counts: d2Models.map((m) => d2Sums[m].n_scenes),
          },
          {
            name: "全样本 ITT Revisit-NMR ↑ (右 · 琥珀)",
            color: "var(--c-metric-2, #d97706)",
            values: d2Models.map((m) => d2Sums[m].nmr_itt_ci3),
            counts: d2Models.map((m) => d2Sums[m].n_scenes_itt),
          },
        ],
        showCI: state.showCI,
        y: nmrY,
        catLabel: "模型",
        emptyText: "暂无数据 · D2 Revisit-NMR",
        aria: "Phase-2 D2 Revisit-NMR 存活期与全样本 ITT 跨模型对比",
      });
    } else {
      C.groupedBar(nmrEl, {
        height: 235,
        colorBy: "category",
        legend: false,
        categories: cats,
        series: [{
          name: "D2 Revisit-NMR ↑",
          color: "var(--ink-2)",
          values: d2Models.map((m) => d2Sums[m].nmr_ci3),
          counts: d2Models.map((m) => d2Sums[m].n_scenes),
        }],
        showCI: state.showCI,
        y: nmrY,
        catLabel: "模型",
        emptyText: "暂无数据 · D2 Revisit-NMR",
        aria: "Phase-2 D2 Revisit-NMR 跨模型对比",
      });
    }

    const d2Tb = $("table-p2-d2-corr");
    if (d2Tb) {
      const corrs = Array.isArray(d2m.correlations) ? d2m.correlations.filter((c) => c && typeof c === "object") : [];
      if (!corrs.length) {
        d2Tb.innerHTML = `<tbody><tr><td class="muted" style="text-align:center;padding:14px">暂无数据 · 记忆检索剂量-效应</td></tr></tbody>`;
      } else {
        d2Tb.innerHTML = `<thead><tr><th>检索特征 vs 记忆收益</th><th>范围</th><th class="num">n</th><th class="num">Spearman ρ (95% CI)</th><th class="num">p<sub>perm</sub></th><th class="num">Pearson r (p)</th><th>结论</th></tr></thead><tbody></tbody>`;
        const b = d2Tb.querySelector("tbody");
        for (const c of corrs) {
          const isConst = c.status === "insufficient_data_or_constant" || c.status !== "ok" || !isNum(c.spearman_rho);
          const ci = !isConst && Array.isArray(c.spearman_ci95) && isNum(c.spearman_ci95[0]) && isNum(c.spearman_ci95[1])
            ? `[${f2(c.spearman_ci95[0])}, ${f2(c.spearman_ci95[1])}]`
            : "";
          let stHtml;
          if (c.status === "awaiting_data") {
            stHtml = '<span class="tag neutral">待补数据</span>';
          } else if (isConst) {
            stHtml = '<span class="tag neutral">样本不足或特征常量</span>';
          } else if (!isNum(c.n) || c.n < 6 || c.descriptive_only || c.underpowered) {
            stHtml = `<span class="tag warn">仅描述 · n=${esc(c.n ?? "–")}</span>`;
          } else if (isNum(c.spearman_p_perm) && c.spearman_p_perm < 0.05) {
            stHtml = '<span class="tag warn">未校正 p&lt;0.05</span>';
          } else {
            stHtml = '<span class="tag ns">不显著</span>';
          }
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><strong>${esc(T(c.label || c.key || "–"))}</strong></td>
            <td><span class="tag neutral">${esc(c.scope || "all")}</span></td>
            <td class="num">${esc(c.n ?? "–")}</td>
            <td class="num">${isConst ? "–" : `<strong>${esc(signed(c.spearman_rho, f3))}</strong>`}${ci ? ` <span class="muted">${esc(ci)}</span>` : ""}</td>
            <td class="num">${isConst ? "–" : esc(fp(c.spearman_p_perm))}</td>
            <td class="num">${isConst || !isNum(c.pearson_r) ? "–" : `${esc(signed(c.pearson_r, f3))} (${esc(fp(c.pearson_p))})`}</td>
            <td>${stHtml}</td>`;
          b.appendChild(tr);
        }
      }
    }

    // Wave-3 Stationary vs Moving `.memory.json` Retrieval Echo Diagnostics
    const echoWrap = $("p2-stat-echo-wrap");
    const echoPills = $("p2-stat-echo-pills");
    const echoTb = $("table-p2-stat-echo");
    const echoCorrWrap = $("p2-stat-echo-corr-wrap");
    const echoCorrTb = $("table-p2-stat-echo-corr");
    const echo = d2m.stationary_vs_moving_memory_echo;
    const d2Hint = $("p2-d2-drawer-hint");
    if (d2Hint) {
      d2Hint.textContent = (echo && echo.status === "ok")
        ? "Revisit-NMR · .memory.json 相关性 · 静止回声诊断"
        : "Revisit-NMR · .memory.json 相关性";
    }
    if (echoWrap && echoTb) {
      if (!echo || echo.status !== "ok") {
        echoWrap.classList.add("is-hidden");
        if (echoCorrWrap) echoCorrWrap.classList.add("is-hidden");
      } else {
        echoWrap.classList.remove("is-hidden");
        const ss = (echo.stationary_summary && typeof echo.stationary_summary === "object") ? echo.stationary_summary : {};
        if (echoPills) {
          const ep = [];
          if (isNum(echo.n_stationary_traces)) ep.push(`<span class="qc-pill">静止轨迹：<strong>${esc(echo.n_stationary_traces)}</strong>（${esc(echo.n_stationary_scenes ?? "–")} 场景）</span>`);
          if (isNum(ss.first_retrieved_chunk_mean)) ep.push(`<span class="qc-pill">首个检索块均值：<strong>${esc(f2(ss.first_retrieved_chunk_mean))}</strong></span>`);
          ep.push('<span class="qc-pill">口径：<strong>同场景同种子配对（未校正探索性）</strong></span>');
          echoPills.innerHTML = ep.join("");
        }
        const echoFeatureLabels = {
          chunk0_retrieval_frac: "Chunk-0 早期块检索占比",
          long_range_retrieval_frac: "远距检索占比",
          mean_retrieval_lag_chunks: "平均检索跨度 (chunks)",
          mean_retrieval_score: "平均检索相似度得分",
        };
        const pairedMap = (echo.paired_stationary_minus_moving && typeof echo.paired_stationary_minus_moving === "object")
          ? echo.paired_stationary_minus_moving : {};
        const echoCorrs = Array.isArray(echo.correlations_with_delta_rmst_stat)
          ? echo.correlations_with_delta_rmst_stat.filter((ec) => ec && typeof ec === "object")
          : [];
        echoTb.innerHTML = `<thead><tr><th>检索特征（静止 vs 运动配对）</th><th class="num">n</th><th class="num">静止均值</th><th class="num">运动均值</th><th class="num">Δ (静止 − 运动, 95% CI)</th><th class="num">p<sub>perm</sub> (未校正)</th></tr></thead><tbody></tbody>`;
        const eb = echoTb.querySelector("tbody");
        for (const fk of ["chunk0_retrieval_frac", "long_range_retrieval_frac", "mean_retrieval_lag_chunks", "mean_retrieval_score"]) {
          const pv = pairedMap[fk];
          if (!pv || typeof pv !== "object") continue;
          const ci = Array.isArray(pv.ci95) && isNum(pv.ci95[0]) && isNum(pv.ci95[1]) ? `[${f3(pv.ci95[0])}, ${f3(pv.ci95[1])}]` : "";
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><strong>${esc(echoFeatureLabels[fk] || fk)}</strong></td>
            <td class="num">${esc(pv.n_paired ?? "–")}</td>
            <td class="num">${esc(f3(pv.mean_a))}</td>
            <td class="num">${esc(f3(pv.mean_b))}</td>
            <td class="num"><strong>${esc(signed(pv.diff, f3))}</strong>${ci ? ` <span class="muted">${esc(ci)}</span>` : ""}</td>
            <td class="num">${esc(fp(pv.p_perm))}</td>`;
          eb.appendChild(tr);
        }
        if (echoCorrWrap && echoCorrTb) {
          if (!echoCorrs.length) {
            echoCorrWrap.classList.add("is-hidden");
          } else {
            echoCorrWrap.classList.remove("is-hidden");
            echoCorrTb.innerHTML = `<thead><tr><th>静止检索特征 vs ΔRMST<sub>stat</sub></th><th class="num">n</th><th class="num">Spearman ρ (95% CI)</th><th class="num">p<sub>perm</sub> (未校正)</th><th class="num">Pearson r (p)</th><th>结论</th></tr></thead><tbody></tbody>`;
            const ecb = echoCorrTb.querySelector("tbody");
            for (const ec of echoCorrs) {
              const isConst = ec.status !== "ok" || !isNum(ec.spearman_rho);
              const ci = !isConst && Array.isArray(ec.spearman_ci95) && isNum(ec.spearman_ci95[0]) && isNum(ec.spearman_ci95[1])
                ? `[${f2(ec.spearman_ci95[0])}, ${f2(ec.spearman_ci95[1])}]` : "";
              let stHtml;
              if (ec.status === "awaiting_data") {
                stHtml = '<span class="tag neutral">待补数据</span>';
              } else if (isConst) {
                stHtml = '<span class="tag neutral">样本不足或特征常量</span>';
              } else if (!isNum(ec.n) || ec.n < 6 || ec.descriptive_only || ec.underpowered) {
                stHtml = `<span class="tag warn">仅描述 · n=${esc(ec.n ?? "–")}</span>`;
              } else if (isNum(ec.spearman_p_perm) && ec.spearman_p_perm < 0.05) {
                stHtml = '<span class="tag warn">未校正 p&lt;0.05</span>';
              } else {
                stHtml = '<span class="tag ns">不显著</span>';
              }
              const tr = document.createElement("tr");
              tr.innerHTML = `<td><strong>${esc(T(ec.label || ec.key || "–"))}</strong></td>
                <td class="num">${esc(ec.n ?? "–")}</td>
                <td class="num">${isConst ? "–" : `<strong>${esc(signed(ec.spearman_rho, f3))}</strong>`}${ci ? ` <span class="muted">${esc(ci)}</span>` : ""}</td>
                <td class="num">${isConst ? "–" : esc(fp(ec.spearman_p_perm))}</td>
                <td class="num">${isConst || !isNum(ec.pearson_r) ? "–" : `${esc(signed(ec.pearson_r, f3))} (${esc(fp(ec.pearson_p))})`}</td>
                <td>${stHtml}</td>`;
              ecb.appendChild(tr);
            }
          }
        }
      }
    }
  }

  function renderPhase2Exp3() {
    const p2 = D.phase2;
    const e3El = $("chart-p2-exp3");
    if (!p2 || typeof p2 !== "object") {
      if (e3El) C.groupedBar(e3El, { categories: [], series: [], emptyText: "未提供 Phase-2 数据" });
      return;
    }
    const hP2 = p2Horizon(p2);
    const e3 = p2.exp3_stationary || {};
    const e3Sums = (e3.model_summaries && typeof e3.model_summaries === "object") ? e3.model_summaries : {};
    const e3Priority = ["Model-L-Mem", "Model-L", "MG35", "LL2", "Model-M-C2", "Model-M", "Model-S", "Model-S-T2V"];
    const e3Models = e3Priority.filter((m) => e3Sums[m] && typeof e3Sums[m] === "object")
      .concat(Object.keys(e3Sums).filter((m) => !e3Priority.includes(m) && e3Sums[m] && typeof e3Sums[m] === "object"));
    if (hP2 === null) {
      C.groupedBar(e3El, { categories: [], series: [], emptyText: "缺少有效时长 horizon_s，暂不绘制静止柱图" });
    } else {
      const cats = e3Models.map((m) => {
        const mH = isNum(e3Sums[m].horizon_s) ? e3Sums[m].horizon_s : null;
        const subBits = [];
        const nSc = e3Sums[m].n_scenes;
        const nRn = e3Sums[m].n_runs;
        if (isNum(nSc)) subBits.push(isNum(nRn) && nRn > nSc ? `n=${nSc} (${nRn}条)` : `n=${nSc}`);
        if (mH !== null && mH < hP2 - 5) subBits.push(`上限 ${Math.round(mH)} s`);
        if (isNoCameraModel(m)) subBits.push("无 c2w");
        return { label: armLabel(m, "stationary", p2), sub: subBits.join(" · "), color: mMeta(m).color };
      });
      C.groupedBar(e3El, {
        height: 235,
        colorBy: "category",
        legend: false,
        categories: cats,
        series: [{
          name: `静止相机 RMST_${Math.round(hP2)} (s)`,
          color: "var(--ink-2)",
          values: e3Models.map((m) => e3Sums[m].rmst_ci3),
          counts: e3Models.map((m) => e3Sums[m].n_scenes),
        }],
        showCI: state.showCI,
        y: secAxis(hP2, "秒 (s)"),
        catLabel: "静止相机模型",
        emptyText: "暂无数据 · 静止相机对照",
        aria: "Exp 3 静止相机 RMST 对比",
      });
    }

    const fmBox = $("p2-exp3-failmodes");
    if (fmBox) {
      fmBox.textContent = "";
      for (const m of e3Models) {
        const s = e3Sums[m];
        const fc = document.createElement("div");
        fc.className = "fail-card";
        const nSc = isNum(s.n_scenes) ? s.n_scenes : null;
        const nRn = isNum(s.n_runs) && nSc !== null && s.n_runs > nSc ? s.n_runs : nSc;
        const cRate = isNum(s.collapse_rate) ? pct(s.collapse_rate) : "–";
        let cCls = "neutral";
        let cLbl = `崩溃 ${s.collapsed ?? "–"}/${nRn ?? "–"} (${cRate})`;
        if (!isNum(s.collapse_rate) || nSc === null) {
          cCls = "neutral";
        } else if (s.collapse_rate >= 0.4) {
          cCls = "fail";
        } else if (nSc < 6) {
          cCls = "neutral";
          cLbl = `小样本 (n=${nSc}) · 崩溃 ${s.collapsed ?? "–"}/${nRn}`;
        } else if (s.collapse_rate === 0) {
          cCls = "ok";
          cLbl = `零崩溃 0/${nRn}`;
        } else {
          cCls = "warn";
        }
        const modes = Object.entries(s.fail_mode_counts || {})
          .sort((a, b) => b[1] - a[1])
          .map(([k, v]) => `<span class="tag ${k === "none" ? "neutral" : "warn"}">${esc(fmLabel(k))}: ${esc(v)}</span>`)
          .join("");
        const frzBadge = s.freeze_exempt_all === true ? '<span class="tag neutral">冻结豁免</span>' : "";
        const statCavBadge = staticCaveatBadge(m, "stationary");
        const hCardBadge = (isNum(s.horizon_s) && hP2 !== null && s.horizon_s < hP2 - 5)
          ? `<span class="tag neutral">上限 ${esc(Math.round(s.horizon_s))} s</span>` : "";
        fc.innerHTML = `<div class="fc-head"><span><span class="key" style="--k:${mMeta(m).color};margin-right:6px"></span>${esc(armLabel(m, "stationary", p2))}</span><span class="tag ${cCls}">${esc(cLbl)}</span></div>
          <div class="fc-modes">${hCardBadge}${statCavBadge}${frzBadge}${modes || '<span class="tag neutral">无失败计数</span>'}</div>`;
        fmBox.appendChild(fc);
      }
    }

    const e3Tb = $("table-p2-exp3-contrasts");
    if (e3Tb) {
      const cList = Array.isArray(e3.contrasts) ? e3.contrasts.filter((c) => c && typeof c === "object") : [];
      if (!cList.length) {
        e3Tb.innerHTML = `<tbody><tr><td class="muted" style="text-align:center;padding:14px">暂无数据 · 静止相机配对检验</td></tr></tbody>`;
      } else {
        e3Tb.innerHTML = `<thead><tr><th>静止相机配对对比</th><th class="num">n</th><th class="num">崩溃率 A / B</th><th class="num">不一致对 (A独/B独)</th><th class="num">崩溃率配对检验</th><th class="num">ΔRMST (95% CI)</th><th class="num">RMST p (探索 Holm)</th></tr></thead><tbody></tbody>`;
        const b = e3Tb.querySelector("tbody");
        for (const c of cList) {
          const ci = Array.isArray(c.rmst_ci95) && isNum(c.rmst_ci95[0]) && isNum(c.rmst_ci95[1]) ? `[${f1(c.rmst_ci95[0])}, ${f1(c.rmst_ci95[1])}]` : "";
          const cmTag = c.cross_modality_warning ? ' <span class="tag warn">跨模态</span>' : "";
          const hasNoCamC = isNoCameraModel(c.model_a) || isNoCameraModel(c.model_b);
          const statCavTag = hasNoCamC
            ? staticCaveatBadge(isNoCameraModel(c.model_a) ? c.model_a : c.model_b, "stationary")
            : (c.ll2_text_static_note ? ` <span class="tag neutral">${esc(T(c.ll2_text_static_note))}</span>` : "");
          const hCTag = (isNum(c.horizon_s) && hP2 !== null && c.horizon_s < hP2 - 5)
            ? ` <span class="tag neutral">上限 ${esc(Math.round(c.horizon_s))} s</span>` : "";
          const upTag = !isNum(c.n_paired) || c.n_paired < 6 || c.underpowered || c.descriptive_only ? ' <span class="tag warn">仅描述</span>' : "";
          const noteHtml = c.p_holm_scope_note ? `<div class="small muted">${esc(T(c.p_holm_scope_note))}</div>` : "";
          const nStr = isNum(c.n_paired)
            ? (isNum(c.n_runs_paired) && c.n_runs_paired > c.n_paired ? `${c.n_paired} (${c.n_runs_paired}条)` : String(c.n_paired))
            : "–";
          const isPseudo = c.mcnemar_pseudoreplicated === true || String(c.mcnemar_role || "").includes("pseudoreplicated");
          const pcc = c.prompt_clustered_collapse_rate && typeof c.prompt_clustered_collapse_rate === "object"
            ? c.prompt_clustered_collapse_rate : null;
          let collTestHtml;
          if (isPseudo && pcc && isNum(pcc.diff)) {
            collTestHtml = `<strong>场景聚类 Δ=${esc(pct(pcc.diff))}</strong> <span class="muted">(p=${esc(fp(pcc.p_perm))})</span><div class="small muted">运行级描述（双种子 McNemar p=${esc(fp(c.p_mcnemar))}）</div>`;
          } else if (isPseudo) {
            collTestHtml = `${esc(fp(c.p_mcnemar))} <span class="muted">(${esc(fp(c.mcnemar_p_holm_exp3_exploratory))})</span><div class="small muted">运行级描述（双种子）</div>`;
          } else {
            collTestHtml = `${esc(fp(c.p_mcnemar))} <span class="muted">(${esc(fp(c.mcnemar_p_holm_exp3_exploratory))})</span>`
              + (pcc && isNum(pcc.diff) ? `<div class="small muted">场景聚类 Δ=${esc(pct(pcc.diff))} (p=${esc(fp(pcc.p_perm))})</div>` : "");
          }
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><strong>${esc(T(c.title || "–"))}</strong>${hCTag}${statCavTag}${cmTag}${upTag}${noteHtml}</td>
            <td class="num">${esc(nStr)}</td>
            <td class="num">${esc(pct(c.rate_a))} / ${esc(pct(c.rate_b))}</td>
            <td class="num">${esc(c.n_a_only_coll ?? "–")} / ${esc(c.n_b_only_coll ?? "–")}</td>
            <td class="num">${collTestHtml}</td>
            <td class="num">${isNum(c.rmst_diff) ? esc(signed(c.rmst_diff, f1)) + " s" : "–"}${ci ? ` <span class="muted">${esc(ci)}</span>` : ""}</td>
            <td class="num">${esc(fp(c.rmst_p_perm))} <span class="muted">(${esc(fp(c.rmst_p_holm_exp3_exploratory))})</span></td>`;
          b.appendChild(tr);
        }
      }
    }
  }

  function renderPhase2R11() {
    const p2 = D.phase2;
    if (!p2 || typeof p2 !== "object") return;
    const r11 = p2.r11_sensitivity || {};
    const r11Models = (r11.models && typeof r11.models === "object") ? r11.models : {};
    const r11Keys = Object.keys(r11Models).filter((k) => r11Models[k] && typeof r11Models[k] === "object");
    const r11Notes = $("p2-r11-gate-notes");
    const r11Within = $("table-p2-r11-within");
    const r11Cross = $("table-p2-r11-cross");

    if (r11Notes) {
      r11Notes.textContent = "";
      if (!r11Keys.length) {
        r11Notes.innerHTML = `<div class="r11-note">暂无数据 · R11 480p@16fps 带宽敏感性核验</div>`;
      } else {
        for (const mk of r11Keys) {
          const mb = r11Models[mk];
          const rows = Array.isArray(mb.rows) ? mb.rows.filter((x) => x && typeof x === "object") : [];
          const states = rows.map((rr) => ({ metric: rr.metric || rr.label || "metric", st: r11State(rr).state }));
          const sensMetrics = states.filter((x) => x.st === "sensitive").map((x) => x.metric);
          const unEvalCount = states.filter((x) => x.st === "not_evaluated").length;
          const nRuns = isNum(mb.n_paired_runs) ? mb.n_paired_runs : null;

          let gateMsg;
          let isWarn = false;
          if (!rows.length || nRuns === null || nRuns < 2 || mb.status === "no_native_matches") {
            gateMsg = "未完成模型内 R11 带宽配对核验";
          } else if (sensMetrics.length) {
            isWarn = true;
            gateMsg = `带宽敏感项（|偏移|>5% 或 ρ<0.95）：${sensMetrics.join(", ")}；跨模型比较并列汇报匹配分辨率结果。`;
          } else if (unEvalCount > 0) {
            gateMsg = `已测 ${rows.length - unEvalCount}/${rows.length} 项满足 R11 门控，另有 ${unEvalCount} 项未充分核验。`;
          } else {
            gateMsg = `全部 ${rows.length} 项满足 R11 带宽门控（|偏移|≤5% 且 ρ≥0.95）。`;
          }
          const div = document.createElement("div");
          div.className = "r11-note" + (isWarn ? " warn" : "");
          div.innerHTML = `<strong>${esc(armLabel(mk, "", p2))}</strong>（${esc(mb.native_spec || "–")} vs ${esc(mb.match_spec || "–")}，n=${esc(nRuns ?? "–")}）— ${esc(gateMsg)}`;
          r11Notes.appendChild(div);
        }
      }
    }

    if (r11Within) {
      const allWithin = [];
      for (const mk of r11Keys) {
        for (const rr of (Array.isArray(r11Models[mk].rows) ? r11Models[mk].rows : [])) {
          if (rr && typeof rr === "object") allWithin.push({ model: mk, row: rr });
        }
      }
      if (!allWithin.length) {
        r11Within.innerHTML = `<tbody><tr><td class="muted" style="text-align:center;padding:12px">暂无数据 · R11 原生 vs 降采样配对表</td></tr></tbody>`;
      } else {
        r11Within.innerHTML = `<thead><tr><th>模型</th><th>指标与判定</th><th class="num">n</th><th class="num">原生</th><th class="num">降采样</th><th class="num">Δ (95% CI)</th><th class="num">偏移</th><th class="num">排序 ρ</th><th class="num">p<sub>perm</sub></th></tr></thead><tbody></tbody>`;
        const b = r11Within.querySelector("tbody");
        for (const { model, row } of allWithin) {
          const ci = Array.isArray(row.ci95) && isNum(row.ci95[0]) && isNum(row.ci95[1]) ? `[${f3(row.ci95[0])}, ${f3(row.ci95[1])}]` : "";
          const relPct = isNum(row.rel_shift_frac) ? `${(row.rel_shift_frac * 100).toFixed(1)}%` : "–";
          const rSt = r11State(row);
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><span class="key" style="--k:${mMeta(model).color};margin-right:6px"></span><strong>${esc(armLabel(model, "", p2))}</strong></td>
            <td>${esc(T(row.label || row.metric || "–"))} ${rSt.tagHtml}</td>
            <td class="num">${esc(row.n_paired ?? "–")}</td>
            <td class="num">${esc(f3(row.native_mean))}</td>
            <td class="num">${esc(f3(row.downsampled_mean))}</td>
            <td class="num">${esc(signed(row.delta_native_minus_ds, f3))}${ci ? ` <span class="muted">${esc(ci)}</span>` : ""}</td>
            <td class="num">${esc(relPct)}</td>
            <td class="num">${esc(f3(row.rank_spearman_rho))}</td>
            <td class="num">${esc(fp(row.p_perm))}</td>`;
          b.appendChild(tr);
        }
      }
    }

    if (r11Cross) {
      const cRows = Array.isArray(r11.cross_model_matched_480p) ? r11.cross_model_matched_480p.filter((x) => x && typeof x === "object") : [];
      if (!cRows.length) {
        r11Cross.innerHTML = `<tbody><tr><td class="muted" style="text-align:center;padding:12px">暂无数据 · 480p 匹配跨模型验证</td></tr></tbody>`;
      } else {
        r11Cross.innerHTML = `<thead><tr><th>480p 匹配跨模型对比</th><th>指标</th><th class="num">n</th><th class="num">均值 A / B</th><th class="num">Δ (95% CI)</th><th class="num">p<sub>perm</sub></th><th>口径</th></tr></thead><tbody></tbody>`;
        const b = r11Cross.querySelector("tbody");
        for (const cm of cRows) {
          for (const mm of (Array.isArray(cm.metrics) ? cm.metrics : [])) {
            if (!mm || typeof mm !== "object") continue;
            const ci = Array.isArray(mm.ci95) && isNum(mm.ci95[0]) && isNum(mm.ci95[1]) ? `[${f3(mm.ci95[0])}, ${f3(mm.ci95[1])}]` : "";
            const nVal = mm.n_paired ?? cm.n_paired_scenes ?? null;
            const tag = cm.cross_modality_warning
              ? '<span class="tag warn">跨模态</span>'
              : (!isNum(nVal) || nVal < 6 || mm.underpowered || mm.descriptive_only
                ? '<span class="tag warn">仅描述</span>'
                : '<span class="tag neutral">480p 匹配</span>');
            const tr = document.createElement("tr");
            tr.innerHTML = `<td><strong>${esc(T(cm.contrast || "–"))}</strong></td>
              <td>${esc(T(mm.label || mm.metric || "–"))}</td>
              <td class="num">${esc(nVal ?? "–")}</td>
              <td class="num">${isNum(mm.mean_a) && isNum(mm.mean_b) ? `${esc(f3(mm.mean_a))} / ${esc(f3(mm.mean_b))}` : "–"}</td>
              <td class="num">${esc(signed(mm.diff, f3))}${ci ? ` <span class="muted">${esc(ci)}</span>` : ""}</td>
              <td class="num">${esc(fp(mm.p_perm))}</td>
              <td>${tag}</td>`;
            b.appendChild(tr);
          }
        }
      }
    }
  }

  function renderPhase2Exp4() {
    const p2 = D.phase2;
    const e4Wrap = $("p2-exp4-wrap");
    const e4Tb = $("table-p2-exp4-ops");
    if (!p2 || !e4Wrap || !e4Tb) return;
    const e4 = p2.exp4_memory_operators || {};
    if (e4.status !== "ok" || !e4.operators || !Object.keys(e4.operators).length) {
      e4Wrap.classList.add("is-hidden");
      return;
    }
    e4Wrap.classList.remove("is-hidden");
    const e4Sub = $("p2-exp4-sub");
    if (e4Sub) {
      e4Sub.textContent = `核验 ${mMeta("Model-L-Mem").short} (Memory-ON) 相对 ${mMeta("Model-L").short} (Memory-OFF) 是否降低阻尼增益 λ 与李雅普诺夫指数 Λ₁（n=${e4.n_paired_scenes ?? "–"}${e4.descriptive_only ? "，描述性" : ""}）。`;
    }
    e4Tb.innerHTML = `<thead><tr><th>动力学算子</th><th class="num">n</th><th class="num">Memory-ON</th><th class="num">Memory-OFF</th><th class="num">Δ (ON − OFF)</th><th class="num">下降比例</th></tr></thead><tbody></tbody>`;
    const b = e4Tb.querySelector("tbody");
    for (const [k, v] of Object.entries(e4.operators)) {
      if (!v || typeof v !== "object") continue;
      const tr = document.createElement("tr");
      tr.innerHTML = `<td><strong><code>${esc(k)}</code></strong></td>
        <td class="num">${esc(v.n_paired ?? "–")}</td>
        <td class="num">${esc(f3(v.mem_on_mean))}</td>
        <td class="num">${esc(f3(v.mem_off_mean))}</td>
        <td class="num"><strong>${esc(signed(v.delta_on_minus_off, f3))}</strong></td>
        <td class="num">${esc(v.n_reduced ?? "–")} / ${esc(v.n_paired ?? "–")}</td>`;
      b.appendChild(tr);
    }
  }

  function renderPhase2External() {
    const p2 = D.phase2;
    const card = $("p2-external-card");
    if (!card) return;
    const vlm = p2 && p2.vlm_arenas && Array.isArray(p2.vlm_arenas.tournaments) && p2.vlm_arenas.tournaments.length
      ? p2.vlm_arenas : null;
    const vb = p2 && p2.vbench && Array.isArray(p2.vbench.arms) && p2.vbench.arms.length
      ? p2.vbench : null;
    if (!vlm && !vb) {
      card.classList.add("is-hidden");
      return;
    }
    card.classList.remove("is-hidden");

    const p2ExtReg = (r) => ({
      native_i2v: "原生多域 (I2V)",
      native_t2v: "原生多域 (T2V)",
      stationary: "静止相机 (c2w=I)",
      stabilized: "稳定上限对照 (vs C2)",
    }[r] || rShort(r));

    const pills = $("p2-external-pills");
    if (pills) {
      const chips = [];
      if (vlm) {
        const tCount = vlm.tournaments.length;
        const nTot = isNum(vlm.n_total_pairs) ? vlm.n_total_pairs : 0;
        const fbSum = vlm.tournaments.reduce((s, t) => s + (isNum(t.caption_fallback_count) ? t.caption_fallback_count : 0), 0);
        const judge = (vlm.tournaments[0] && vlm.tournaments[0].judge_alias) || "Local-7B-VLM-Judge";
        chips.push(`<span class="tag neutral">VLM Arena：${esc(tCount)} 组独立锦标赛 · 共 ${esc(nTot)} 对</span>`);
        chips.push(`<span class="tag neutral">裁判：${esc(judge)} · 文本回退 ${esc(fbSum)}</span>`);
      }
      if (vb) {
        const totClips = vb.arms.reduce((s, a) => s + (isNum(a.num_clips) ? a.num_clips : 0), 0);
        chips.push(`<span class="tag ok">官方 GPU VBench：${esc(vb.arms.length)} 组臂${totClips > 0 ? ` · ${esc(totClips)} 条 5s 存活切片` : ""}</span>`);
      }
      pills.innerHTML = chips.join("");
    }

    const vlmWrap = $("p2-vlm-wrap");
    const vlmTb = $("table-p2-vlm");
    if (vlmWrap && vlmTb) {
      if (!vlm) {
        vlmWrap.classList.add("is-hidden");
      } else {
        vlmWrap.classList.remove("is-hidden");
        vlmTb.innerHTML = `<thead><tr>
          <th>独立锦标赛（独立 Elo 尺度）</th>
          <th>实验条件</th>
          <th class="num">n 对</th>
          <th>AB/BA 位置偏置核验</th>
          <th>Bradley–Terry Elo</th>
          <th>非平局成对胜率 (95% CI)</th>
        </tr></thead><tbody></tbody>`;
        const tb = vlmTb.querySelector("tbody");
        for (const t of vlm.tournaments) {
          if (!t || typeof t !== "object") continue;
          const regs = Array.isArray(t.regimes) ? t.regimes : [];
          for (const reg of regs) {
            if (!reg || typeof reg !== "object") continue;
            const sa = reg.swap_audit && typeof reg.swap_audit === "object" ? reg.swap_audit : null;
            let auditHtml = '<span class="tag neutral">AB/BA 交换去偏</span>';
            if (sa && isNum(sa.n_dim_evals) && sa.n_dim_evals > 0) {
              const parts = [`平局 ${pct(sa.tie_frac)}`, `双A ${pct(sa.both_a_frac)}`];
              if (isNum(sa.both_b_frac) && sa.both_b_frac > 0) parts.push(`双B ${pct(sa.both_b_frac)}`);
              const biasTag = isNum(sa.both_a_frac) && sa.both_a_frac >= 0.5
                ? ' <span class="tag warn">首位A偏置</span>' : "";
              auditHtml = `${esc(parts.join(" · "))}${biasTag}`;
            }

            const fmtArm = (m) => {
              const mReg = (reg.regime === "stabilized" && m !== "Model-M") ? "" : reg.regime;
              return armLabel(m, mReg, p2);
            };
            const eloEntries = Object.entries(reg.overall_elo || {})
              .filter(([, v]) => v && isNum(v.elo))
              .sort((a, b) => b[1].elo - a[1].elo);
            const eloHtml = eloEntries.length
              ? eloEntries.map(([m, v]) =>
                  `<span style="white-space:nowrap"><span class="key" style="--k:${mMeta(m).color};margin-right:4px"></span><strong>${esc(fmtArm(m))}</strong> ${esc(f1(v.elo))}</span>`
                ).join(' <span class="muted">·</span> ')
              : '<span class="muted">–</span>';

            const nonTie = (Array.isArray(reg.head_to_head) ? reg.head_to_head : [])
              .filter((h) => h && isNum(h.win_rate) && Math.abs(h.win_rate - 0.5) > 1e-4)
              .sort((a, b) => Math.abs(b.win_rate - 0.5) - Math.abs(a.win_rate - 0.5))
              .slice(0, 4);
            let h2hHtml = '<span class="muted">全维度交换后平局 (50.0%)</span>';
            if (nonTie.length) {
              h2hHtml = nonTie.map((h) => {
                const ma = fmtArm(h.model_a);
                const mb = fmtArm(h.model_b);
                const ci = Array.isArray(h.ci95) && isNum(h.ci95[0]) && isNum(h.ci95[1])
                  ? ` [${pct(h.ci95[0])}, ${pct(h.ci95[1])}]` : "";
                return `<div style="line-height:1.45"><strong>${esc(ma)}</strong> vs ${esc(mb)} <span class="muted">(${esc(h.dim_label || h.dim)})</span>: ${esc(pct(h.win_rate))}<span class="muted">${esc(ci)}</span></div>`;
              }).join("");
            }

            const tr = document.createElement("tr");
            tr.innerHTML = `<td><strong>${esc(T(t.title || t.key || "–"))}</strong></td>
              <td>${esc(p2ExtReg(reg.regime))}</td>
              <td class="num">${esc(reg.n_pairs ?? "–")}</td>
              <td>${auditHtml}</td>
              <td>${eloHtml}</td>
              <td>${h2hHtml}</td>`;
            tb.appendChild(tr);
          }
        }
      }
    }

    const vbWrap = $("p2-vbench-wrap");
    const vbTb = $("table-p2-vbench");
    if (vbWrap && vbTb) {
      if (!vb) {
        vbWrap.classList.add("is-hidden");
      } else {
        vbWrap.classList.remove("is-hidden");
        const dims = Array.isArray(vb.dims) ? vb.dims.filter((d) => d && d.key) : [];
        const dimHdrs = dims.map((d) => `<th class="num">${esc(d.label || d.key)}</th>`).join("");
        vbTb.innerHTML = `<thead><tr>
          <th>Phase-2 模型臂</th>
          <th>实验条件</th>
          <th class="num">视频 (崩溃)</th>
          <th class="num">存活 5s 切片</th>
          ${dimHdrs}
        </tr></thead><tbody></tbody>`;
        const tb = vbTb.querySelector("tbody");
        for (const a of vb.arms) {
          if (!a || typeof a !== "object") continue;
          const nv = isNum(a.n_videos) ? String(a.n_videos) : "–";
          const nc = isNum(a.n_collapsed_causal) ? ` (${a.n_collapsed_causal})` : "";
          const nClips = isNum(a.num_clips) ? String(a.num_clips) : "–";
          const scCells = dims.map((d) => {
            const v = a.scores && isNum(a.scores[d.key]) ? f3(a.scores[d.key]) : "–";
            return `<td class="num">${esc(v)}</td>`;
          }).join("");
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><span class="key" style="--k:${mMeta(a.model).color};margin-right:6px"></span><strong>${esc(armLabel(a.model, a.regime, p2))}</strong></td>
            <td>${esc(p2ExtReg(a.regime))}</td>
            <td class="num">${esc(nv + nc)}</td>
            <td class="num">${esc(nClips)}</td>
            ${scCells}`;
          tb.appendChild(tr);
        }
      }
    }
  }

  function initPhase2Explorer() {
    const p2 = D.phase2;
    const card = $("p2-explorer-card");
    const mergedNote = $("p2-explorer-merged-note");
    if (!card) return;
    const strips = p2 && Array.isArray(p2.strips) ? p2.strips.filter((s) => s && typeof s === "object") : [];
    if (!strips.length) {
      card.classList.add("is-hidden");
      if (mergedNote) {
        const mainHasP2 = Array.isArray(D.strips) && D.strips.some((item) =>
          item && item.regimes && Object.values(item.regimes).some((byM) =>
            byM && ("Model-L-Mem" in byM || "LL2" in byM || "MG35" in byM)
          )
        );
        if (p2 && mainHasP2) mergedNote.classList.remove("is-hidden");
        else mergedNote.classList.add("is-hidden");
      }
      return;
    }
    if (mergedNote) mergedNote.classList.add("is-hidden");
    card.classList.remove("is-hidden");

    const domSel = $("p2-exp-domain");
    const scSel = $("p2-exp-scene");
    const regSel = $("p2-exp-regime");
    const hP2 = p2Horizon(p2);
    const modelPriority = ["Model-L-Mem", "Model-L", "MG35", "LL2", "Model-M-C2", "Model-M-Sink3", "Model-M", "Model-S", "Model-S-T2V"];

    function stepScene(dir) {
      const opts = [...scSel.children].filter((c) => c.tagName === "OPTION");
      if (!opts.length) return;
      const cur = opts.findIndex((o) => o.value === state.p2ExpScene);
      const next = (cur + dir + opts.length) % opts.length;
      state.p2ExpScene = opts[next].value;
      scSel.value = state.p2ExpScene;
      refreshRegimes();
    }

    function rebuildDomains() {
      const doms = ["all"].concat([...new Set(strips.map((s) => s.domain || "unknown"))].sort());
      domSel.textContent = "";
      for (const d of doms) {
        const o = document.createElement("option");
        o.value = d;
        o.textContent = p2DomainLabel(d);
        domSel.appendChild(o);
      }
      if (!doms.includes(state.p2ExpDomain)) state.p2ExpDomain = "all";
      domSel.value = state.p2ExpDomain;
      refreshScenes();
    }

    function refreshScenes() {
      const filtered = strips
        .filter((s) => state.p2ExpDomain === "all" || (s.domain || "unknown") === state.p2ExpDomain)
        .slice().sort((a, b) => String(a.domain || "").localeCompare(String(b.domain || "")) || String(a.id || "").localeCompare(String(b.id || "")));
      scSel.textContent = "";
      for (const s of filtered) {
        const o = document.createElement("option");
        o.value = s.id;
        const prefix = state.p2ExpDomain === "all" && s.domain && s.domain !== "unknown" ? `${s.domain} · ` : "";
        o.textContent = `${prefix}${s.id}${s.trajectory ? " · " + s.trajectory : ""}`;
        scSel.appendChild(o);
      }
      if (!filtered.some((s) => s.id === state.p2ExpScene)) {
        state.p2ExpScene = filtered[0] ? filtered[0].id : "";
      }
      scSel.value = state.p2ExpScene;
      const cntEl = $("p2-exp-count");
      if (cntEl) {
        cntEl.textContent = `${filtered.length} 个场景`;
        injectSceneNavButtons(cntEl, stepScene);
      }
      refreshRegimes();
    }

    function refreshRegimes() {
      const item = strips.find((s) => s.id === state.p2ExpScene);
      const rList = item && item.regimes ? Object.keys(item.regimes) : [];
      regSel.textContent = "";
      for (const r of rList) {
        const o = document.createElement("option");
        o.value = r;
        o.textContent = rShort(r);
        regSel.appendChild(o);
      }
      if (!rList.includes(state.p2ExpRegime)) state.p2ExpRegime = rList[0] || "";
      regSel.value = state.p2ExpRegime;
      renderRows();
    }

    function renderRows() {
      const item = strips.find((s) => s.id === state.p2ExpScene);
      const byM = item && item.regimes && item.regimes[state.p2ExpRegime] ? item.regimes[state.p2ExpRegime] : {};
      const firstM = Object.values(byM)[0];
      const regH = hP2 !== null ? hP2 : (firstM && isNum(firstM.duration_s) ? firstM.duration_s : null);
      renderStripRows({
        rowsId: "p2-exp-rows",
        metaId: "p2-exp-meta",
        timesId: "p2-exp-times",
        item,
        regime: state.p2ExpRegime,
        regHorizon: regH,
        modelPriority,
        domainLabel: p2DomainLabel,
        modelLabel: (m, reg) => armLabel(m, reg, p2),
        prefix: "Phase-2",
        stepScene,
      });
    }

    domSel.addEventListener("change", (e) => { state.p2ExpDomain = e.target.value; refreshScenes(); });
    scSel.addEventListener("change", (e) => { state.p2ExpScene = e.target.value; refreshRegimes(); });
    regSel.addEventListener("change", (e) => { state.p2ExpRegime = e.target.value; renderRows(); });
    rebuildDomains();
  }

  function renderPhase2All() {
    const sec = $("phase2");
    const navLink = $("nav-phase2");
    const p2 = D.phase2;
    if (!sec) return;
    if (!p2 || typeof p2 !== "object") {
      sec.classList.add("is-hidden");
      if (navLink) navLink.classList.add("is-hidden");
      safeRender("p2-empty-mech", () => C.groupedBar($("chart-p2-mech"), { categories: [], series: [], emptyText: "未提供 Phase-2 数据" }), "chart-p2-mech");
      safeRender("p2-empty-frustum", () => C.groupedBar($("chart-p2-frustum"), { categories: [], series: [], emptyText: "未提供 Phase-2 数据" }), "chart-p2-frustum");
      safeRender("p2-empty-family", () => C.forestPlot($("chart-p2-family"), { rows: [], emptyText: "未提供 Phase-2 数据" }), "chart-p2-family");
      safeRender("p2-empty-d2", () => C.groupedBar($("chart-p2-d2-nmr"), { categories: [], series: [], emptyText: "未提供 Phase-2 数据" }), "chart-p2-d2-nmr");
      safeRender("p2-empty-exp3", () => C.groupedBar($("chart-p2-exp3"), { categories: [], series: [], emptyText: "未提供 Phase-2 数据" }), "chart-p2-exp3");
      return;
    }
    sec.classList.remove("is-hidden");
    if (navLink) navLink.classList.remove("is-hidden");
    safeRender("renderPhase2Banner", renderPhase2Banner, "p2-modality-banner");
    safeRender("renderPhase2MechChart", renderPhase2MechChart, "chart-p2-mech");
    safeRender("renderPhase2Frustum", renderPhase2Frustum, "chart-p2-frustum");
    safeRender("renderPhase2Family", renderPhase2Family, "chart-p2-family");
    safeRender("renderPhase2Wave3", renderPhase2Wave3, "table-p2-w3-family");
    safeRender("renderPhase2D2Memory", renderPhase2D2Memory, "chart-p2-d2-nmr");
    safeRender("renderPhase2Exp3", renderPhase2Exp3, "chart-p2-exp3");
    safeRender("renderPhase2R11", renderPhase2R11, "p2-r11-gate-notes");
    safeRender("renderPhase2Exp4", renderPhase2Exp4, "p2-exp4-wrap");
    safeRender("renderPhase2External", renderPhase2External, "p2-external-card");
  }

  function renderPendingBackfillSlots() {
    renderPendingSlot("pending-exp1-domains", "exp1_domains");
    renderPendingSlot("pending-exp2-full", "exp2_factorial");
    renderPendingSlot("pending-exp3", "exp3_stationary");
    renderPendingSlot("pending-exp4", "exp4_probes");
    renderPendingSlot("pending-exp5-vlm", "exp5_vlm_r11");
  }

  function renderAllDynamic() {
    safeRender("renderOverviewTiles", renderOverviewTiles, "kpi-tiles");
    safeRender("renderJointlyAlive", renderJointlyAlive, "table-jointly-alive");
    safeRender("renderDomainHeatmap", renderDomainHeatmap, "chart-heatmap");
    safeRender("renderDomainForest", renderDomainForest, "chart-domain-forest");
    safeRender("renderSurvival", renderSurvival, "chart-survival");
    safeRender("renderAxes", renderAxes, "chart-ax-musiq");
    safeRender("renderPrimaryStatsTable", renderPrimaryStatsTable, "table-primary-stats");
    safeRender("renderFamilyL2Table", renderFamilyL2Table, "table-family-l2");
    safeRender("renderExp4Probes", renderExp4Probes, "chart-probes-bar");
    safeRender("renderVBenchSection", renderVBenchSection, "chart-vbench");
    safeRender("renderVlmArenaSection", renderVlmArenaSection, "chart-vlm");
    safeRender("renderResParitySection", renderResParitySection, "table-res-parity");
    safeRender("renderVBenchLoophole", renderVBenchLoophole, "vbench-loophole-strip");
  }

  /* ---- Progressive Disclosure Drawers (tech-drawer redraw, deep-link open, print expand, sticky height) ---- */
  function initDrawers() {
    if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") return;
    const drawers = [...document.querySelectorAll("details.tech-drawer")];
    const redrawInside = (det) => {
      if (!det || typeof det.querySelectorAll !== "function") return;
      for (const v of det.querySelectorAll(".viz")) {
        if (typeof v._redraw === "function") {
          try { v._redraw(); } catch (_) {}
        }
      }
      if (typeof window !== "undefined" && typeof window.dispatchEvent === "function" && typeof Event === "function") {
        try { window.dispatchEvent(new Event("resize")); } catch (_) {}
      }
    };
    for (const d of drawers) {
      d.addEventListener("toggle", () => {
        if (d.open) {
          if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => redrawInside(d));
          else redrawInside(d);
        }
      });
    }
    const openPath = (el) => {
      if (!el || typeof el.closest !== "function") return;
      for (let det = el.closest("details"); det; det = det.parentElement && typeof det.parentElement.closest === "function" ? det.parentElement.closest("details") : null) {
        det.open = true;
      }
    };
    const goHash = () => {
      if (typeof window === "undefined" || !window.location || !window.location.hash) return;
      let id = "";
      try { id = decodeURIComponent(window.location.hash.slice(1)); } catch (_) { id = window.location.hash.slice(1); }
      const tgt = id ? $(id) : null;
      if (tgt) {
        openPath(tgt);
        if (typeof tgt.scrollIntoView === "function") tgt.scrollIntoView();
      }
    };
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("hashchange", goHash);
      window.addEventListener("beforeprint", () => {
        for (const d of drawers) {
          if (d.dataset) d.dataset.wasOpen = String(Boolean(d.open));
          d.open = true;
          redrawInside(d);
        }
      });
      window.addEventListener("afterprint", () => {
        for (const d of drawers) {
          if (d.dataset) d.open = d.dataset.wasOpen === "true";
        }
      });
    }
    goHash();

    if (typeof document.querySelector === "function") {
      const top = document.querySelector(".topbar");
      const bar = document.querySelector(".control-bar");
      const setH = () => {
        if (!top || !bar || !document.documentElement || !document.documentElement.style || typeof document.documentElement.style.setProperty !== "function") return;
        const barSticky = typeof getComputedStyle === "function" && getComputedStyle(bar).position === "sticky";
        const px = (top.offsetHeight || 0) + (barSticky ? (bar.offsetHeight || 0) : 0);
        if (px > 0) document.documentElement.style.setProperty("--sticky-h", px + "px");
      };
      if (bar && typeof ResizeObserver !== "undefined") {
        try { new ResizeObserver(setH).observe(bar); } catch (_) {}
      }
      setH();
    }
  }

  /* ---- Theme Toggle (with localStorage persistence) ---- */
  function initTheme() {
    const btn = $("theme-btn");
    if (!btn) return;
    try {
      const saved = typeof localStorage !== "undefined" ? localStorage.getItem("driftbench_theme") : null;
      if (saved === "dark" || saved === "light") document.documentElement.setAttribute("data-theme", saved);
    } catch (_) {}
    const cur = () =>
      document.documentElement.getAttribute("data-theme") ||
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

  safeRender("initTheme", initTheme);
  safeRender("initLightbox", initLightbox);
  safeRender("initDisplayLabels", initDisplayLabels);
  safeRender("initOverviewModelCards", initOverviewModelCards);
  safeRender("renderRoadmap", renderRoadmap, "roadmap-grid");
  safeRender("renderPendingBackfillSlots", renderPendingBackfillSlots);
  safeRender("initHero", initHero);
  safeRender("initControls", initControls);
  safeRender("renderAnchorIsolation", renderAnchorIsolation, "chart-core3-bar");
  safeRender("renderIsolation", renderIsolation, "chart-factorial");
  safeRender("renderBenchmarkGallery", renderBenchmarkGallery, "cp1-gallery-view");
  safeRender("renderEarlyWave1", renderEarlyWave1, "table-early-wave1");
  renderPhase2All();
  safeRender("initPhase2Explorer", initPhase2Explorer, "p2-exp-rows");
  renderAllDynamic();
  safeRender("initExplorer", initExplorer, "exp-rows");
  safeRender("initDrawers", initDrawers);
})();
