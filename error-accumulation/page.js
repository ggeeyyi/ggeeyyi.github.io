/* Reactive page controller for DriftBench-Unified-300s (site_v2_unified).
 * Consumes window.DATA built by build_unified_site.py.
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

  /* Single canonical p-value provenance resolver (never mislabels raw/null p as p_Holm!) */
  function resolvePVal(row) {
    if (!row || typeof row !== "object") {
      return { p: null, kind: "p", short: "p", adjusted: false, sig: false };
    }
    if (isNum(row.p_holm)) {
      const sig = row.significant_05 !== undefined ? Boolean(row.significant_05) && row.p_holm < 0.05 : row.p_holm < 0.05;
      return { p: row.p_holm, kind: "p_Holm", short: "p_H", adjusted: true, sig };
    }
    if (isNum(row.q_fdr)) {
      const sig = row.significant_05 !== undefined ? Boolean(row.significant_05) && row.q_fdr < 0.05 : row.q_fdr < 0.05;
      return { p: row.q_fdr, kind: "q_FDR", short: "q", adjusted: true, sig };
    }
    if (isNum(row.p_perm)) {
      return { p: row.p_perm, kind: "p_perm (未校正)", short: "p_perm", adjusted: false, sig: false };
    }
    if (isNum(row.p_raw)) {
      return { p: row.p_raw, kind: "p_raw (未校正)", short: "p_raw", adjusted: false, sig: false };
    }
    if (isNum(row.p)) {
      return { p: row.p, kind: "p_raw (未校正)", short: "p_raw", adjusted: false, sig: false };
    }
    if (isNum(row.p_value)) {
      return { p: row.p_value, kind: "p_raw (未校正)", short: "p_raw", adjusted: false, sig: false };
    }
    return { p: null, kind: "描述性", short: "p", adjusted: false, sig: false };
  }

  /* Shared Holm-aware verdict helper (fails closed on missing n, checks 2/2^n > alpha/m, badge text from pv.kind!) */
  function computeVerdict(row, defaultFamilySize) {
    const pv = resolvePVal(row);
    const isPage = row && row.test_type === "pages_L";
    const isMiss = !row || row.status === "missing_data" || (!isPage && !isNum(row.diff)) || (isPage && !isNum(row.L_stat));
    const n = row ? row.n_prompts : null;
    const missingN = !isNum(n) || n <= 0;
    const m = row && isNum(row.family_size) && row.family_size > 0 ? row.family_size : (defaultFamilySize || 1);
    const signFlipUnpowered = !isPage && !missingN && (2 / Math.pow(2, n) > 0.05 / m);
    const pageUnpowered = isPage && !missingN && (n < 3 || (1 / Math.pow(6, n) > 0.05 / m));
    const underpowered = missingN || Boolean(row && (row.descriptive_only || row.underpowered)) || signFlipUnpowered || pageUnpowered;
    const sig = !isMiss && pv.adjusted && pv.sig && !underpowered;

    let badgeHtml = '<span class="tag ns">n.s.</span>';
    if (isMiss) {
      badgeHtml = '<span class="tag neutral">待补数据</span>';
    } else if (underpowered) {
      const nLbl = missingN ? "缺样本数" : `n=${n} 效能不足`;
      badgeHtml = `<span class="tag warn">${esc(nLbl)} 仅描述性</span>`;
    } else if (sig) {
      badgeHtml = `<span class="tag sig">${esc(pv.kind)} &lt; 0.05</span>`;
    } else if (!pv.adjusted) {
      badgeHtml = isNum(pv.p) && pv.p < 0.05
        ? '<span class="tag warn">名义 p&lt;0.05 (未校正)</span>'
        : '<span class="tag neutral">未校正</span>';
    }
    return { pv, isMiss, underpowered, sig, familySize: m, badgeHtml };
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

  const MODEL_META = {
    "Model-S": { label: "Model-S", short: "Model-S", color: "var(--c-s)", dash: false },
    "Model-S-T2V": { label: "Model-S (T2V)", short: "S-T2V", color: "var(--c-st2v)", dash: true },
    "Model-M": { label: "Model-M", short: "Model-M", color: "var(--c-m)", dash: false },
    "Model-L": { label: "Model-L", short: "Model-L", color: "var(--c-l)", dash: false },
  };
  const mMeta = (m) => MODEL_META[m] || { label: m, short: m, color: "var(--c-gt)", dash: false };

  function initDisplayLabels() {
    const dl = D.display_labels;
    if (!dl || typeof dl !== "object") return;
    for (const m of ["Model-S", "Model-S-T2V", "Model-M", "Model-L"]) {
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
    // Update heatmap & contrast pill labels (keep data-hmode / data-dfc canonical!)
    const hmBox = $("ctrl-heat-mode");
    if (hmBox) {
      for (const b of hmBox.children) {
        const hm = b.dataset && b.dataset.hmode;
        if (hm === "Model-L") b.textContent = mMeta("Model-L").short;
        else if (hm === "Model-M") b.textContent = mMeta("Model-M").short;
        else if (hm === "Model-S") b.textContent = mMeta("Model-S").short;
        else if (hm === "L-S") b.textContent = `描述性差值 ${mMeta("Model-L").short} − ${mMeta("Model-S").short}`;
        else if (hm === "L-M") b.textContent = `描述性差值 ${mMeta("Model-L").short} − ${mMeta("Model-M").short}`;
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
    if (dl.hero_title) {
      const h1 = document.querySelector && document.querySelector("header.hero h1");
      if (h1) h1.textContent = String(dl.hero_title);
    }
    if (dl.hero_lede) {
      const lede = document.querySelector && document.querySelector("header.hero .lede");
      if (lede) lede.textContent = String(dl.hero_lede);
    }
    const c1 = $("c1-callout");
    if (c1) {
      const p = c1.querySelector("p");
      if (p && p.innerHTML) p.innerHTML = remapText(p.innerHTML);
      else if (c1.innerHTML) c1.innerHTML = remapText(c1.innerHTML);
    }
    const psTitle = $("title-prefix-split");
    if (psTitle) psTitle.textContent = remapText(psTitle.textContent || "Model-L 前缀分解（Full / NOIMG / ONLYIMG / NoPrefix）");
  }

  function remapText(str) {
    if (str === undefined || str === null) return "";
    let out = String(str);
    if (!D.display_labels || typeof D.display_labels !== "object") return out;
    // Order longest / compound tokens first so partial matches never occur
    out = out.replace(/\bModel-S\/M\b/g, `${mMeta("Model-S").short}/${mMeta("Model-M").short}`);
    out = out.replace(/\bModel-S-T2V\b/g, mMeta("Model-S-T2V").short);
    out = out.replace(/\bModel-S\b/g, mMeta("Model-S").short);
    out = out.replace(/\bModel-M\b/g, mMeta("Model-M").short);
    out = out.replace(/\bModel-L\b/g, mMeta("Model-L").short);
    return out;
  }

  const REGIME_LABELS = {
    native_i2v: { name: "Exp 1 · 原生多域 (I2V)", desc: "三个尺度在各自原生部署形态下的主基准对比（采用 10 s 有限窗口截断不变判据与场景聚类检验）。", group: "native" },
    native_t2v: { name: "模态对照 · Model-S (T2V)", desc: "Model-S 文本驱动（无首帧 I2V）对照队列，用于核验 I2V 与 T2V 模态差异。", group: "other" },
    native: { name: "Exp 1 · 原生多域 (I2V)", desc: "三个尺度在各自原生部署形态下的主基准对比。", group: "native" },
    scale_unanchored: { name: "Exp 2a · 无锚点对齐", desc: "剥离 Model-L 常驻前缀并对齐滑动相对位置窗口，隔离纯参数规模效应。", group: "unanchored" },
    unanchored: { name: "Exp 2a · 无锚点对齐（去前缀隔离）", desc: "剥离 Model-L 常驻前缀并与同场景无锚点 Model-S/M 对齐，直接量化常驻前缀混杂（Confound C1）。", group: "unanchored" },
    exp2_unanchored: { name: "Exp 2a · 无锚点对齐", desc: "剥离 Model-L 常驻前缀并对齐滑动相对位置窗口。", group: "unanchored" },
    r20_native_check: { name: "配对子集 · Model-L 原生前缀核验", desc: "与去前缀实验严格配对的 Model-L 原生常驻前缀复验对照组。", group: "stabilized" },
    stabilized_ceiling: { name: "Exp 2a · 稳定上限（各尺度最优防漂）", desc: "各尺度启用已知非冻结稳态方案（注：各尺度稳定机制不同，展示各尺度工程上限）。", group: "stabilized" },
    stabilized: { name: "Exp 2a · 稳定上限（各尺度最优防漂）", desc: "各尺度启用已知非冻结稳态方案。", group: "stabilized" },
    exp2_stabilized: { name: "Exp 2a · 稳定上限", desc: "各尺度启用已知非冻结稳态方案。", group: "stabilized" },
    stationary_id: { name: "Exp 3 · 静止相机 (c2w=I)", desc: "配对静止相机对照（动态镜头场景改为零位移/零旋转），消除相机控制不对称与穿墙混杂。", group: "stationary" },
    stationary: { name: "Exp 3 · 静止相机 (c2w=I)", desc: "配对静止相机对照（零位移/零旋转）。", group: "stationary" },
    exp3_static: { name: "Exp 3 · 静止相机 (c2w=I)", desc: "配对静止相机对照（零位移/零旋转）。", group: "stationary" },
    pilot_60s: { name: "先导实测 · 60 s 全轴评测", desc: "本地短时域实测 MP4（匹配物理 Δt=0.125 s），完整输出光流、仿射相机 R²、块间接缝、径向 FFT、CIELAB SWD 与 8 帧样片。", group: "pilot" },
    pilot_240s: { name: "先导实测 · 240 s 全轴评测", desc: "本地长时域实测 MP4，完整输出全轴时间曲线与 8 帧样片。", group: "pilot" },
    legacy_v3: { name: "Exp 0 · 历史基线复评", desc: "使用统一 DriftBench-300 + 官方 GPU VBench 复评历史基线队列。", group: "legacy" },
    default: { name: "默认体制", desc: "统一长程基准汇总。", group: "native" },
  };
  const rLabel = (r) => remapText(REGIME_LABELS[r] ? REGIME_LABELS[r].name : r);
  const rDesc = (r) => remapText(REGIME_LABELS[r] ? REGIME_LABELS[r].desc : "");
  const rGroup = (r) => (REGIME_LABELS[r] ? REGIME_LABELS[r].group : "other");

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
    unknown: "Exp 0 · 历史 12 场景汇总",
  };
  const dLabel = (d) => DOMAIN_LABELS[d] || d;

  const meta = D.meta || {};
  const regimes = (meta.regimes && meta.regimes.length ? meta.regimes : Object.keys(D.regimes || {}));
  const domainsAll = (meta.domains && meta.domains.length ? meta.domains : ["all"]);
  const defaultHorizon = isNum(meta.horizon_s) ? meta.horizon_s : 300;

  const state = {
    regime: regimes.includes("native_i2v") ? "native_i2v" : (regimes[0] || "default"),
    domain: "all",
    estimator: "itt",
    showCI: true,
    showRef: true,
    factMetric: "rmst300",
    heatMode: "L-S",
    domForestMetric: "rmst_causal_s",
    domForestContrast: "Model-L - Model-S",
    statFilter: "all",
    expDomain: "all",
    expScene: "",
    expRegime: regimes.includes("native_i2v") ? "native_i2v" : (regimes[0] || "default"),
    expCohort: "primary",
    cp1Domain: "D1",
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
    let ticks;
    if (h === 60) ticks = [0, 15, 30, 45, 60];
    else if (h === 240) ticks = [0, 60, 120, 180, 240];
    else if (h === 300) ticks = [0, 60, 120, 180, 240, 300];
    else {
      const step = Math.max(10, Math.round(h / 5));
      ticks = [];
      for (let t = 0; t < h; t += step) ticks.push(t);
      ticks.push(h);
    }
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

  /* ---- Preview banner & Hero metadata ---- */
  function initHero() {
    // Fail-closed preview banner: ALWAYS show unless meta.is_final === true!
    const banner = $("preview-banner");
    if (banner && meta.is_final !== true) {
      banner.textContent = "";
      const st = document.createElement("strong");
      st.textContent = "预览模式（非正式发布版）：";
      banner.appendChild(st);
      banner.appendChild(
        document.createTextNode(
          meta.preview_note || "当前数据尚未标记为正式发布版（meta.is_final != true），仅供先导核验与离线审查。"
        )
      );
      banner.classList.add("show");
    }
    if ($("hero-kicker")) {
      $("hero-kicker").textContent = meta.generated_at
        ? `自回归世界模型 5 分钟误差累积研究 · DriftBench-Unified-300s · ${meta.generated_at}`
        : "自回归世界模型 5 分钟误差累积研究 · DriftBench-Unified-300s";
    }
    if ($("footer-meta")) {
      const genPart = meta.generated_at ? `生成于 ${esc(meta.generated_at)} · ` : "";
      $("footer-meta").textContent = `${genPart}DriftBench-300 Schema v${D.version || 2} · 零外部依赖静态研究站点`;
    }

    // Executive KPI cards
    const nDom = domainsAll.filter((d) => d !== "all").length;
    $("ec-coverage").textContent = `${meta.n_runs || 0} 条 / ${meta.n_scenes || 0} 场景`;
    $("ec-coverage-sub").textContent = `${nDom || 1} 个领域 · ${regimes.length} 种体制 · 主时域 ${defaultHorizon} s`;

    // 2x3 isolation headline: strictly paired B1 + matched regime & n_prompts for unanchored S/L (with Core-3 fallback!)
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
        unStr = ` · 同集无锚点 ${mMeta("Model-L").short} ${f1(ciVal(lUn.rmst300))} vs ${mMeta("Model-S").short} ${f1(ciVal(sUn.rmst300))} s`;
      } else if (core3 && isNum(core3.anchor_confound_shrinkage_pct)) {
        unStr = ` · 混杂收缩 ${f1(core3.anchor_confound_shrinkage_pct)}%（Core-3 实测）`;
      }
      const pwrTag = vd.underpowered ? " (n<6 仅描述)" : "";
      $("ec-isolation-sub").textContent = `B1 配对 n=${b1.n_prompts ?? "–"}${ci} · ${vd.pv.short}=${fp(vd.pv.p)}${pwrTag}${unStr}`;
    } else {
      $("ec-isolation").textContent = "待配对 B1 数据";
      $("ec-isolation-sub").textContent = "等待 Exp 2a 场景配对前缀隔离结果";
    }

    // Holm summary on primary native regime (using Holm-aware computeVerdict!)
    const natReg = regimes.includes("native_i2v") ? "native_i2v" : regimes[0];
    const natAll = getSlice(natReg, "all");
    if (natAll && Array.isArray(natAll.stats) && natAll.stats.length) {
      const holmRows = natAll.stats.filter((r) => isNum(r.p_holm));
      const sigN = holmRows.filter((r) => computeVerdict(r, holmRows.length).sig).length;
      $("ec-holm").textContent = holmRows.length ? `${sigN} / ${holmRows.length} 显著` : "无校正 p";
      $("ec-holm-sub").textContent = `Family A 主终点（Holm–Bonferroni FWER α=0.05）`;
    }
    if (natAll && natAll.summary) {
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
          ? `${lbl} 健康运动幸存 QAST-HM（QAST-MUSIQ ${f1(mqVals[0])}/${f1(mqVals[1])}/${f1(mqVals[2])} s）`
          : `${lbl} 质量幸存 QAST（时域 ${hNat} s，可观测上限 ${Math.max(0, hNat - 10)} s）`;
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
      b.textContent = rLabel(r);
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
      safeRender("renderIsolation", renderIsolation, "chart-factorial");
    });
    $("ctrl-ref").addEventListener("change", (e) => {
      state.showRef = e.target.checked;
      safeRender("renderAxes", renderAxes, "chart-ax-musiq");
    });

    const bindPills = (id, key, cb, errId) => {
      const box = $(id);
      if (!box) return;
      [...box.querySelectorAll("button")].forEach((b) => {
        b.addEventListener("click", () => {
          state[key] = b.dataset.fmetric || b.dataset.hmode || b.dataset.dfm || b.dataset.dfc || b.dataset.sf;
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

  /* ---- 0. KPI Tiles (RA-P0-4: non-double-counted competing risks, fail-first, freeze-unmeasured & small-n guards!) ---- */
  function classifyTileStatus(s) {
    if (!s || (!isNum(s.collapse_rate) && !isNum(s.cif_end_collapse))) {
      return { text: "数据缺失", cls: "neutral" };
    }
    const nRuns = isNum(s.n_runs) ? s.n_runs : 0;
    const hasCif = isNum(s.cif_end_collapse) && isNum(s.cif_end_freeze);
    if (!hasCif) {
      // Never award green "高稳态" when freeze incidence is unmeasured!
      if (isNum(s.collapse_rate) && s.collapse_rate > 0.45) return { text: "高崩溃", cls: "fail" };
      return { text: "冻结未测", cls: "neutral" };
    }
    // Mutually exclusive Aalen-Johansen competing risks: cif_end_collapse + cif_end_freeze <= 1.0 (zero double counting!)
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

  function renderOverviewTiles() {
    const sl = getSlice();
    const hCur = getRegimeHorizon();
    $("regime-desc").textContent = `${rLabel(state.regime)}（时域 ${hCur} s） · ${dLabel(state.domain)} — ${rDesc(state.regime)}`;
    const sum = (sl && sl.summary) || {};
    const tilesRoot = $("kpi-tiles");
    const coreModels = ["Model-S", "Model-M", "Model-L"];
    const extraModels = Object.keys(sum).filter((m) => !coreModels.includes(m));
    const displayModels = coreModels.some((m) => sum[m]) ? coreModels.concat(extraModels) : extraModels.length ? extraModels : coreModels;

    if (tilesRoot) {
      tilesRoot.textContent = "";
      for (const m of displayModels) {
        const tile = document.createElement("div");
        tile.className = "tile";
        tile.id = "tile-" + m;
        const s = sum[m];
        const st = s ? classifyTileStatus(s) : { text: "当前体制未含", cls: "neutral" };
        if (!s) {
          tile.innerHTML = `<div class="t-label"><span class="t-label-left"><span class="key" style="--k:${mMeta(m).color}"></span>${esc(mMeta(m).label)}</span><span class="tag ${st.cls}" data-role="badge">${esc(st.text)}</span></div>
            <div class="t-value">–</div>
            <div class="t-ci">当前体制无此尺度</div>
            <div class="t-sub"></div>`;
        } else {
          const rmst = ciVal(s.rmst300);
          const rmCi = ciStr(s.rmst300, f1);
          const collStr = isNum(s.collapsed_causal) && isNum(s.n_runs) ? `${s.collapsed_causal}/${s.n_runs} (${pct0(s.collapse_rate)})` : "–";
          const b6Str = isNum(s.b6_rate) ? pct0(s.b6_rate) : "–";
          tile.innerHTML = `<div class="t-label"><span class="t-label-left"><span class="key" style="--k:${mMeta(m).color}"></span>${esc(mMeta(m).label)}</span><span class="tag ${st.cls}" data-role="badge">${esc(st.text)}</span></div>
            <div class="t-value">RMST<sub>${esc(hCur)}</sub> ${esc(f1(rmst))} s</div>
            <div class="t-ci">${rmCi ? `95% CI ${esc(rmCi)} · ` : ""}崩溃 ${esc(collStr)} · KM ${esc(s.t_fail_km_median_str || "–")} s</div>
            <div class="t-sub">QAST ${esc(f1(ciVal(s.qast_musiq)))} s · 健康运动 ${esc(f1(ciVal(s.qast_healthy_motion)))} s · 冻结 CIF ${esc(pct(s.cif_end_freeze))} · B6 ${esc(b6Str)}</div>`;
        }
        tilesRoot.appendChild(tile);
      }
    }
  }

  /* ---- 1. 2x3 Isolation & Family B ---- */
  function renderFactorial() {
    const cells = (D.factorial_2x3 && D.factorial_2x3.cells) || [];
    const fk = state.factMetric;
    // Derive factorial horizon from cells' regimes rather than assuming 300 s blindly
    const regHorizons = [...new Set(cells.map((c) => getRegimeHorizon(c.regime)))];
    const hFact = regHorizons.length ? Math.max(...regHorizons) : defaultHorizon;
    const ticksH = [0, Math.round(hFact * 0.25), Math.round(hFact * 0.5), Math.round(hFact * 0.75), hFact];
    const metricSpec = {
      rmst300: { yMin: 0, yMax: hFact, ticks: ticksH, fmt: (v) => f1(v) + " s" },
      qast_musiq: { yMin: 0, yMax: hFact, ticks: ticksH, fmt: (v) => f1(v) + " s" },
      qast_healthy_motion: { yMin: 0, yMax: hFact, ticks: ticksH, fmt: (v) => f1(v) + " s" },
      lab_swd: { yMin: 0, yMax: null, fmt: f2 },
    }[fk] || { yMin: 0, yMax: null, fmt: f2 };

    const groupRank = { unanchored: 0, native: 1, stabilized: 2, stationary: 3, legacy: 4, pilot: 5, other: 6 };
    const uniqRegs = [...new Set(cells.map((c) => c.regime))].sort(
      (a, b) => (groupRank[rGroup(a)] ?? 9) - (groupRank[rGroup(b)] ?? 9) || a.localeCompare(b)
    );
    const cats = uniqRegs.map((r) => {
      const grp = rGroup(r);
      const ns = [...new Set(cells.filter((c) => c.regime === r && isNum(c.n_prompts)).map((c) => c.n_prompts))];
      const nTag = ns.length === 1 ? `n=${ns[0]}` : ns.length > 1 ? `n=${Math.min(...ns)}–${Math.max(...ns)}` : "";
      const hR = getRegimeHorizon(r);
      const baseSub =
        grp === "unanchored"
          ? "去前缀"
          : grp === "stabilized"
          ? "稳定/前缀"
          : grp === "stationary"
          ? "静止相机"
          : grp === "legacy"
          ? "旧基线"
          : grp === "pilot"
          ? `先导 ${hR}s`
          : grp === "other"
          ? "辅助对照"
          : "原生部署";
      return { id: r, label: rLabel(r).replace(/^Exp \d+[a-z]? · /, ""), sub: nTag ? `${baseSub} (${nTag})` : baseSub };
    });

    const models = ["Model-S", "Model-M", "Model-L"];
    const series = models.map((m) => ({
      name: mMeta(m).short,
      color: mMeta(m).color,
      values: cats.map((cat) => {
        const cell = cells.find((c) => c.regime === cat.id && c.model === m);
        return cell ? cell[fk] : null;
      }),
      counts: cats.map((cat) => {
        const cell = cells.find((c) => c.regime === cat.id && c.model === m);
        return cell && isNum(cell.n_prompts) ? cell.n_prompts : null;
      }),
    }));

    C.groupedBar($("chart-factorial"), {
      height: 275,
      categories: cats,
      series,
      showCI: state.showCI,
      y: metricSpec.yMax ? { min: metricSpec.yMin, max: metricSpec.yMax, ticks: metricSpec.ticks, format: metricSpec.fmt } : { format: metricSpec.fmt },
      catLabel: "实验体制",
      aria: "2x3 锚点与尺度析因对比",
    });
  }

  function isSecondsEndpoint(row) {
    const ep = String(row.endpoint || row.label || "").toLowerCase();
    return ep.includes("rmst") || ep.includes("qast") || ep.endsWith("_s");
  }

  function renderFamilyB() {
    const fb = D.family_b || D.family_b_confound_holm || (D.factorial_2x3 && D.factorial_2x3.family_b) || [];
    const famSize = fb.length || 6;
    const pairedRows = fb
      .filter((r) => r && r.test_type !== "pages_L" && isNum(r.diff) && isSecondsEndpoint(r))
      .map((r) => {
        const vd = computeVerdict(r, famSize);
        const nTag = isNum(r.n_prompts) ? `n=${r.n_prompts}${vd.underpowered ? " (效能不足仅描述)" : ""}` : "缺 n";
        return {
          label: r.label || r.test_id || r.id || "Contrast",
          sublabel: [r.contrast, nTag].filter(Boolean).join(" · "),
          diff: r.diff,
          lo: Array.isArray(r.ci95) ? r.ci95[0] : r.lo,
          hi: Array.isArray(r.ci95) ? r.ci95[1] : r.hi,
          p: vd.pv.p,
          pLabel: vd.pv.kind,
          pShort: vd.pv.short,
          adjusted: vd.pv.adjusted && !vd.underpowered,
          sig: vd.sig,
          color: vd.sig ? "var(--c-ok)" : "var(--ink-3)",
          note: r.note || (vd.underpowered ? `m=${vd.familySize} 校正下效能不足，仅描述性参考` : ""),
        };
      });

    C.forestPlot($("chart-family-b"), {
      rows: pairedRows,
      xLabel: "时间类主终点（RMST / QAST）配对场景差值 Δ (s)（虚线 = 0）",
      emptyText: "等待 Exp 2a / Exp 3 Family B 时间类配对混杂隔离检验结果",
      aria: "Family B 混杂隔离效应森林图",
    });

    const tb = $("table-family-b");
    if (tb) {
      if (!fb.length) {
        tb.innerHTML = `<tbody><tr><td class="muted" style="text-align:center;padding:12px">等待 Family B（B1–B6）混杂隔离检验数据</td></tr></tbody>`;
      } else {
        tb.innerHTML = `<thead><tr><th>编号与检验内容</th><th>检验类型</th><th class="num">n 场景</th><th class="num">效应量 / 趋势统计量</th><th class="num">p 值</th><th>p 口径</th><th>状态与结论</th></tr></thead><tbody></tbody>`;
        const body = tb.querySelector("tbody");
        for (const r of fb) {
          const isPage = r.test_type === "pages_L";
          const vd = computeVerdict(r, famSize);
          let statStr = "–";
          if (!vd.isMiss) {
            if (isPage) {
              const ms = Array.isArray(r.means) ? ` [${r.means.map((x) => f2(x)).join(" → ")}]` : "";
              statStr = `L = ${f1(r.L_stat)} · W = ${f3(r.kendall_W)}${ms}`;
            } else {
              const ci = Array.isArray(r.ci95) && isNum(r.ci95[0]) && isNum(r.ci95[1]) ? ` [${f2(r.ci95[0])}, ${f2(r.ci95[1])}]` : "";
              statStr = `Δ = ${signed(r.diff, f2)}${ci}`;
            }
          }
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><strong>${esc(remapText(r.label || r.test_id || r.id))}</strong>${r.contrast ? `<div class="small muted">${esc(remapText(r.contrast))}</div>` : ""}${r.note ? `<div class="small muted">${esc(remapText(r.note))}</div>` : ""}</td>
            <td>${isPage ? "Page's L 趋势" : "配对置换检验"}</td>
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
      C.heatmap($("chart-heatmap"), { rows: [], cols: [], emptyText: "当前体制无分领域数据" });
      return;
    }
    const doms = Object.keys(rObj.domains).filter((d) => d !== "all").sort();
    const hCur = getRegimeHorizon();
    const cols = [
      { key: "rmst300", label: `RMST (${hCur}s) ↑`, higherBetter: true, format: f1 },
      { key: "qast_musiq", label: "QAST 质量 ↑", higherBetter: true, format: f1 },
      { key: "lab_swd", label: "CIELAB SWD (D1–D6) ↓", higherBetter: false, format: f2 },
      { key: "clip_t_delta", label: "ΔCLIP-T ↑", higherBetter: true, format: f3 },
      { key: "qast_healthy_motion", label: "健康运动 (s) ↑", higherBetter: true, format: f1 },
      { key: "bad_frac", label: "退化帧占比 ↓", higherBetter: false, format: pct },
    ];
    const mode = String(state.heatMode || "L-S");
    const isDiff = /^[SML]-[SML]$/.test(mode);
    const [mA, mB] = isDiff ? mode.split("-").map((x) => "Model-" + x) : [mode, null];

    const subEl = $("heatmap-sub");
    if (subEl) {
      subEl.textContent = isDiff
        ? `当前为描述性组均值差值视图（${mMeta(mA).short} − ${mMeta(mB).short}，非配对，按列归一化着色）；D7 合法光照切换不纳入 CIELAB SWD 漂移惩罚。`
        : `当前为单模型视图（${mMeta(mA).label}），单元格展示点估计与 95% 场景聚类 CI；D7 合法光照切换不纳入 SWD 漂移惩罚。`;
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
          // Fable P1-5: exclude D7 legal lighting transitions from CIELAB SWD drift penalty coloring!
          if (d === "D7" && c.key === "lab_swd") return null;
          if (isDiff) {
            const va = sum[mA] ? ciVal(sum[mA][c.key]) : null;
            const vb = sum[mB] ? ciVal(sum[mB][c.key]) : null;
            if (!isNum(va) || !isNum(vb)) return null;
            return { v: va - vb };
          }
          const raw = sum[mA] ? sum[mA][c.key] : null;
          if (!isNum(ciVal(raw))) return null;
          return { v: ciVal(raw), ci: ciStr(raw, c.format) };
        }),
      };
    });

    C.heatmap($("chart-heatmap"), {
      rows,
      cols,
      diverging: isDiff,
      rowHeader: "领域（点击或回车联动全页）",
      emptyText: "当前体制无分领域汇总数据",
      onRowClick: (domId) => {
        state.domain = state.domain === domId ? "all" : domId;
        $("ctrl-domain").value = state.domain;
        renderAllDynamic();
      },
    });
  }

  /* RA-P0-1 FIX: STRICT exact endpoint === ep match ONLY (deleted endpoint_requested branch & prefix guard!) */
  function renderDomainForest() {
    const rObj = getRegimeObj();
    if (!rObj || !rObj.domains) {
      C.forestPlot($("chart-domain-forest"), { rows: [], emptyText: "当前体制无分领域配对检验数据" });
      return;
    }
    const doms = Object.keys(rObj.domains).filter((d) => d !== "all").sort();
    const ep = state.domForestMetric;
    const con = state.domForestContrast;
    const rows = [];
    let skippedD7 = false;

    for (const d of doms) {
      // Fable P1-5: D7 legal lighting transitions excluded from color-drift SWD penalty forest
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
        sublabel: `n=${hit.n_prompts ?? "–"} 场景${vd.underpowered ? " (效能不足仅描述)" : ""}`,
        diff: hit.diff,
        lo: Array.isArray(hit.ci95) ? hit.ci95[0] : null,
        hi: Array.isArray(hit.ci95) ? hit.ci95[1] : null,
        p: vd.pv.p,
        pLabel: `${vd.pv.kind} (域内 m=${vd.familySize})`,
        pShort: vd.pv.short,
        adjusted: vd.pv.adjusted && !vd.underpowered,
        sig: vd.sig,
        color: vd.sig ? "var(--c-ok)" : "var(--ink-3)",
        note: vd.underpowered ? `精确置换检验在域内 m=${vd.familySize} 下效能不足，仅作描述` : `域内检验族大小 m=${vd.familySize}（不跨领域校正）`,
      });
    }

    const sub = $("dom-forest-sub");
    if (sub) {
      const d7Note = skippedD7 ? " · 已按预注册口径排除 D7 合法光照切换。" : "";
      sub.textContent = `严格精确匹配字段：${ep}（${remapText(con)}，不做任何跨指标/跨口径替代）${d7Note} 注：域内校正仅覆盖该领域检验族，效能不足分层标为仅描述性。`;
    }

    C.forestPlot($("chart-domain-forest"), {
      rows,
      xLabel: `${remapText(con)} · ${ep} 配对差值 Δ（95% 场景聚类 BCa CI）`,
      emptyText: `当前体制下暂无 ${remapText(con)} 在精确终点 ${ep} 的分领域配对检验数据`,
      aria: "分领域配对效应森林图",
    });
  }

  /* ---- 3. Survival & Competing Risks ---- */
  function renderSurvival() {
    const sl = getSlice();
    const curves = (sl && sl.curves) || {};
    const models = Object.keys(curves.survival_causal || {});
    const tAxis = getTimeAxis();
    const extendToHorizon = (pts) => {
      if (!Array.isArray(pts) || !pts.length) return pts;
      const last = pts[pts.length - 1];
      if (last && isNum(last[0]) && last[0] < tAxis.max - 1e-6) {
        return pts.concat([[tAxis.max].concat(last.slice(1))]);
      }
      return pts;
    };
    const mkSeries = (map, stepFlag) =>
      models
        .filter((m) => map && map[m] && map[m].length)
        .map((m) => ({
          name: mMeta(m).label,
          short: mMeta(m).short,
          color: mMeta(m).color,
          dash: mMeta(m).dash,
          step: stepFlag,
          points: stepFlag ? extendToHorizon(map[m]) : map[m],
        }));

    C.line($("chart-survival"), {
      height: 265,
      x: tAxis,
      y: { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], format: pct0 },
      series: mkSeries(curves.survival_causal, true),
      showCI: state.showCI,
      endLabels: true,
      tipX: (t) => `t = ${Math.round(t)} s`,
      tableStep: 6,
      aria: "10 s 有限窗口截断不变 Kaplan-Meier 幸存曲线",
    });

    const legBox = $("cif-legend");
    if (legBox) {
      legBox.textContent = "";
      for (const m of models) {
        const it = document.createElement("span");
        it.className = "viz-legend-item";
        it.innerHTML = `<span class="viz-legend-key${mMeta(m).dash ? " dash" : ""}" style="--k:${mMeta(m).color}"></span>${esc(mMeta(m).label)}`;
        legBox.appendChild(it);
      }
    }

    C.line($("chart-cif-collapse"), {
      height: 215,
      legend: false,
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
    const sum = (sl && sl.summary) || {};
    const cons = (sl && sl.survival_contrasts) || [];
    const hCur = getRegimeHorizon();
    tb.innerHTML = `<thead><tr>
      <th>模型 / 对比</th><th class="num">崩溃数 / N</th><th class="num">RMST<sub>${esc(hCur)}</sub> (95% CI)</th>
      <th class="num">KM 中位</th><th class="num">Weibull k (形态)</th><th class="num">终态 崩溃 / 冻结 / 健康</th>
    </tr></thead><tbody></tbody>`;
    const body = tb.querySelector("tbody");
    for (const m of models) {
      const s = sum[m];
      if (!s) continue;
      const rmCi = ciStr(s.rmst300, f1);
      const tr = document.createElement("tr");
      tr.innerHTML = `<td><span class="key" style="--k:${mMeta(m).color};margin-right:7px"></span><strong>${esc(mMeta(m).label)}</strong></td>
        <td class="num">${esc(s.collapsed_causal)} / ${esc(s.n_runs)} (${esc(pct0(s.collapse_rate))})</td>
        <td class="num">${esc(f1(ciVal(s.rmst300)))} s${rmCi ? ` <span class="muted">${esc(rmCi)}</span>` : ""}</td>
        <td class="num">${esc(s.t_fail_km_median_str || "–")} s</td>
        <td class="num">${isNum(s.weibull_k) ? esc(f2(s.weibull_k)) : "–"} <span class="muted">${esc(s.weibull_regime || "")}</span></td>
        <td class="num">${esc(pct0(s.cif_end_collapse))} / ${esc(pct0(s.cif_end_freeze))} / ${esc(pct0(s.cif_end_healthy))}</td>`;
      body.appendChild(tr);
    }
    if (cons.length) {
      const hr = document.createElement("tr");
      hr.className = "cat-row";
      hr.innerHTML = `<td colspan="6">配对分层幸存检验（Stratified Log-Rank &amp; Exact McNemar，标明各自 p 口径）</td>`;
      body.appendChild(hr);
      for (const c of cons) {
        const lr = c.stratified_logrank || {};
        const mc = c.mcnemar_collapse || {};
        const lrPv = resolvePVal(lr);
        const mcPv = resolvePVal(mc);
        let tagHtml = '<span class="tag ns">n.s.</span>';
        if (lrPv.adjusted && lrPv.sig) tagHtml = `<span class="tag sig">${esc(lrPv.kind)} &lt; 0.05</span>`;
        else if (isNum(lrPv.p) && lrPv.p < 0.05) tagHtml = '<span class="tag warn">名义 p&lt;0.05 (未校正)</span>';
        const tr = document.createElement("tr");
        tr.innerHTML = `<td>${esc(remapText(c.contrast))}</td>
          <td class="num">配对场景 ${esc(lr.n_strata || "–")}</td>
          <td class="num">Log-Rank Z = ${esc(f2(lr.z))}</td>
          <td class="num">Log-Rank ${esc(lrPv.short)} = ${esc(fp(lrPv.p))}</td>
          <td class="num">McNemar ${esc(mcPv.short)} = ${esc(fp(mcPv.p))}</td>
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
    const models = Object.keys((sl && sl.summary) || {});
    const tAxis = getTimeAxis();

    const fillLegend = (id) => {
      const box = $(id);
      if (!box) return;
      box.textContent = "";
      for (const m of models) {
        const it = document.createElement("span");
        it.className = "viz-legend-item";
        it.innerHTML = `<span class="viz-legend-key${mMeta(m).dash ? " dash" : ""}" style="--k:${mMeta(m).color}"></span>${esc(mMeta(m).label)}`;
        box.appendChild(it);
      }
      if (state.showRef) {
        const it = document.createElement("span");
        it.className = "viz-legend-item";
        it.innerHTML = `<span class="viz-legend-key band"></span>60 s 短期平稳参考带（非 300 s GT）`;
        box.appendChild(it);
      }
    };
    ["legend-axes-1", "legend-axes-2", "legend-axes-3", "legend-axes-4"].forEach(fillLegend);

    const panels = [
      { id: "chart-ax-musiq", titleId: "title-ax-musiq", key: "musiq", fb: "clip_iqa", label: "MUSIQ-SPAQ 画质 ↑", fbLabel: "CLIP-IQA4 画质（MUSIQ 替代指标）↑", fmt: f2 },
      { id: "chart-ax-laion", titleId: "title-ax-laion", key: "laion", fb: "aesthetic_clip", label: "LAION 美学分 ↑", fbLabel: "CLIP 美学代理（LAION 替代指标）↑", fmt: f2 },
      { id: "chart-ax-fft-hf", titleId: "title-ax-fft-hf", key: "fft_hf", label: "径向 FFT 高频占比 ↓", fmt: f3 },
      { id: "chart-ax-fft-nyq", titleId: "title-ax-fft-nyq", key: "fft_nyq", label: "子块 Nyquist 网格能量 ↓", fmt: f3 },
      { id: "chart-ax-lab-swd", titleId: "title-ax-lab-swd", key: "lab_swd", label: "CIELAB 3D 切片 Wasserstein 距离（lab_swd）↓", fmt: f2 },
      { id: "chart-ax-lab-dl", titleId: "title-ax-lab-dl", key: "lab_dL", label: "CIELAB 亮度偏移 ΔL*（0 = 无偏）", fmt: (v) => signed(v, f1), ref0: 0 },
      { id: "chart-ax-clipt", titleId: "title-ax-clipt", key: "d_clip_t", fb: "clip_t", label: "CLIP-T 提示词偏移（ΔCLIP-T）↑", fbLabel: "绝对 CLIP-T 对齐度（无 Δ 锚点）↑", fmt: f3, ref0OnlyKey: "d_clip_t" },
      { id: "chart-ax-dino5", titleId: "title-ax-dino5", key: "dino_5s", label: "DINOv2-S 5 秒滞后一致性 ↑", fmt: f3 },
      { id: "chart-ax-dino15", titleId: "title-ax-dino15", key: "dino_15s", label: "DINOv2-S 15 秒滞后一致性 ↑", fmt: f3 },
      { id: "chart-ax-flow", titleId: "title-ax-flow", key: "raft_flow", label: "RAFT-small 光流幅值 p95（%H/s）", fmt: (v) => f1(v) + "%" },
      { id: "chart-ax-camr2", titleId: "title-ax-camr2", key: "cam_r2", label: "6-DOF 全局仿射相机拟合 R² ↑", fmt: f2 },
      { id: "chart-ax-ewarp", titleId: "title-ax-ewarp", key: "e_warp", label: "遮挡掩膜扭曲误差 E_warp ↓", fmt: f3 },
      { id: "chart-ax-smooth", titleId: "title-ax-smooth", key: "motion_smooth", label: "RAFT 中点插值平滑度 ↑", fmt: f3 },
    ];

    for (const p of panels) {
      const hasPrimary = curves[p.key] && Object.keys(curves[p.key]).length > 0;
      const kUse = hasPrimary ? p.key : (p.fb && curves[p.fb] && Object.keys(curves[p.fb]).length > 0 ? p.fb : null);
      const titleEl = p.titleId ? $(p.titleId) : null;
      const effLabel = !hasPrimary && kUse && p.fbLabel ? p.fbLabel : p.label;
      if (titleEl) titleEl.textContent = effLabel;

      const cMap = kUse ? curves[kUse] : null;
      const series = cMap
        ? models
            .filter((m) => cMap[m] && cMap[m].length)
            .map((m) => ({
              name: mMeta(m).label,
              short: mMeta(m).short,
              color: mMeta(m).color,
              dash: mMeta(m).dash,
              points: cMap[m],
            }))
        : [];
      // Honest label overrides any upstream label, and flags shortHorizon=true so charts.js fades past 60s
      const refBand = state.showRef && kUse && refAll[kUse]
        ? Object.assign({}, refAll[kUse], { label: "60 s 短期平稳参考带（非 300 s GT）", shortHorizon: true })
        : null;
      const refs = [];
      if (p.ref0 !== undefined) refs.push({ y: p.ref0 });
      if (p.ref0OnlyKey && kUse === p.ref0OnlyKey) refs.push({ y: 0 });

      C.line($(p.id), {
        height: 205,
        legend: false,
        x: tAxis,
        y: { format: p.fmt },
        series,
        stationaryBand: refBand,
        ref: refs,
        showCI: state.showCI,
        showN: state.estimator === "alive",
        tipX: (t) => `t ≈ ${Math.round(t)} s`,
        tipN: state.estimator === "alive" ? (n) => ` (n=${n})` : undefined,
        tableStep: 2,
        aria: effLabel,
      });
    }
  }

  /* ---- 5. Interactive Filmstrip Explorer (RA-P0-4: require explicit status==="survived" + horizon check for green!) ---- */
  function resolveStripStatus(info, regHorizon) {
    if (!info || typeof info !== "object") return { tag: "状态未知", cls: "neutral" };
    if (info.status === "collapsed" || isNum(info.onset)) {
      return { tag: isNum(info.onset) ? `T_fail ${Math.round(info.onset)}s` : "已崩溃", cls: "fail" };
    }
    if (info.status === "frozen" || isNum(info.freeze_onset)) {
      return { tag: isNum(info.freeze_onset) ? `冻结 ${Math.round(info.freeze_onset)}s` : "运动冻结", cls: "warn" };
    }
    if (info.status === "survived") {
      if (isNum(info.duration_s) && isNum(regHorizon) && info.duration_s < regHorizon - 10) {
        return { tag: `截断 (${Math.round(info.duration_s)}s)`, cls: "neutral" };
      }
      return { tag: "全程未崩", cls: "ok" };
    }
    return { tag: "状态未知", cls: "neutral" };
  }

  function defaultStripTimes(h) {
    if (h <= 65) return [0, 8, 17, 25, 34, 42, 51, 59];
    if (h <= 245) return [0, 15, 30, 60, 105, 150, 195, 235];
    return [0, 15, 30, 60, 120, 180, 240, 295];
  }

  function initExplorer() {
    const primaryStrips = Array.isArray(D.strips) ? D.strips : [];
    const earlyStrips = (D.early_wave1 && Array.isArray(D.early_wave1.strips)) ? D.early_wave1.strips : [];
    const domSel = $("exp-domain");
    const scSel = $("exp-scene");
    const regSel = $("exp-regime");
    if (!domSel || !scSel || !regSel) return;

    const cohorts = [{ id: "primary", label: `主队列 (${primaryStrips.length} 场景)`, strips: primaryStrips }];
    if (earlyStrips.length) {
      cohorts.push({ id: "early_wave1", label: `Early Wave-1 新 7 域首采 (${earlyStrips.length} 场景)`, strips: earlyStrips });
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
      const filtered = state.expDomain === "all" ? strips : strips.filter((s) => s.domain === state.expDomain);
      scSel.textContent = "";
      for (const s of filtered) {
        const o = document.createElement("option");
        o.value = s.id;
        o.textContent = `${s.id} (${dLabel(s.domain)}${s.trajectory ? " · " + s.trajectory : ""})`;
        scSel.appendChild(o);
      }
      if (!filtered.some((s) => s.id === state.expScene)) {
        state.expScene = filtered[0] ? filtered[0].id : "";
      }
      scSel.value = state.expScene;
      $("exp-count").textContent = `共 ${filtered.length} 个可选场景`;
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
        o.textContent = rLabel(r);
        regSel.appendChild(o);
      }
      if (!rList.includes(state.expRegime)) state.expRegime = rList[0] || "";
      regSel.value = state.expRegime;
      renderExplorerRows();
    }

    function renderExplorerRows() {
      const strips = activeStrips();
      const rowsBox = $("exp-rows");
      const metaBox = $("exp-meta");
      rowsBox.textContent = "";
      const item = strips.find((s) => s.id === state.expScene);
      if (!item || !item.regimes || !item.regimes[state.expRegime]) {
        metaBox.textContent = "暂无样片记录（等待评估导出 JPEG 条带）";
        rowsBox.innerHTML = `<div class="viz-empty">当前筛选组合暂无样片</div>`;
        return;
      }
      const byM = item.regimes[state.expRegime];
      const regH = getRegimeHorizon(state.expRegime);
      metaBox.innerHTML = `<strong>${esc(item.id)}</strong> · ${esc(dLabel(item.domain))}${item.trajectory ? ` · 轨迹 <code>${esc(item.trajectory)}</code>` : ""}${item.note ? `<div class="small" style="margin-top:3px;color:var(--ink-2)">${esc(remapText(item.note))}</div>` : ""}${item.caption ? `<div class="muted small" style="margin-top:3px">${esc(item.caption)}</div>` : ""}`;

      const firstM = Object.values(byM)[0];
      const times = (firstM && firstM.strip_times && firstM.strip_times.length) ? firstM.strip_times : defaultStripTimes(regH);
      const colsEl = $("exp-times").querySelector(".cols");
      if (colsEl) {
        colsEl.style.setProperty("--n", String(times.length));
        colsEl.textContent = "";
        for (const t of times) {
          const sp = document.createElement("span");
          sp.textContent = `${Math.round(t)} s`;
          colsEl.appendChild(sp);
        }
      }

      const mOrder = ["Model-S", "Model-S-T2V", "Model-M", "Model-L"].filter((m) => byM[m]).concat(
        Object.keys(byM).filter((m) => !["Model-S", "Model-S-T2V", "Model-M", "Model-L"].includes(m))
      );
      const maxStripT = Math.max(regH, times[times.length - 1] || 0);

      for (const m of mOrder) {
        const info = byM[m] || {};
        const row = document.createElement("div");
        row.className = "row";

        const lab = document.createElement("div");
        lab.className = "lab";
        const st = resolveStripStatus(info, regH);
        const failBadge = info.fail_mode && info.fail_mode !== "none" ? `<span class="tag neutral">${esc(info.fail_mode)}</span>` : "";
        const qBadge = isNum(info.qast_musiq)
          ? `<span class="tag">QAST ${esc(f1(info.qast_musiq))}</span>`
          : isNum(info.qast_clean)
          ? `<span class="tag">QAST_clean ${esc(f1(info.qast_clean))} s</span>`
          : "";
        lab.innerHTML = `<div class="lab-head"><span class="key" style="--k:${mMeta(m).color}"></span>${esc(mMeta(m).label)}</div>
          <div class="lab-badges"><span class="tag ${st.cls}">${esc(st.tag)}</span>${failBadge}${isNum(info.bad_frac) ? `<span class="tag">坏帧 ${esc(pct0(info.bad_frac))}</span>` : ""}${qBadge}</div>`;

        const sw = document.createElement("div");
        sw.className = "strip-wrap";
        const rawImg = typeof info.img === "string" ? info.img.trim() : "";
        if (!rawImg) {
          sw.innerHTML = `<div class="viz-empty" style="padding:12px">样片文件缺失</div>`;
        } else {
          const imgSrc = rawImg.startsWith("img/") ? rawImg : "img/" + rawImg;
          const img = document.createElement("img");
          img.loading = "lazy";
          img.alt = `${item.id} ${mMeta(m).label} (${state.expRegime}) 8 帧时序样片`;
          img.onerror = () => {
            sw.innerHTML = `<div class="viz-empty" style="padding:12px">无法加载样片：${esc(imgSrc)}</div>`;
          };
          img.src = imgSrc;
          sw.appendChild(img);

          if (isNum(info.onset) && info.onset <= maxStripT) {
            let frac = info.onset / Math.max(1, maxStripT);
            if (times.length >= 2) {
              let slot = times.length - 1;
              for (let i = 0; i < times.length - 1; i++) {
                if (info.onset <= times[i + 1]) {
                  const seg = Math.max(1e-6, times[i + 1] - times[i]);
                  slot = i + Math.max(0, (info.onset - times[i]) / seg);
                  break;
                }
              }
              frac = Math.max(0.01, Math.min(0.98, (slot + 0.5) / times.length));
            }
            const shade = document.createElement("div");
            shade.className = "onset-shade";
            shade.style.left = (frac * 100).toFixed(2) + "%";
            sw.appendChild(shade);
            const pin = document.createElement("div");
            pin.className = "onset-pin";
            pin.style.left = (frac * 100).toFixed(2) + "%";
            pin.setAttribute("data-label", `T_fail ${Math.round(info.onset)}s`);
            sw.appendChild(pin);
          }

          sw.setAttribute("tabindex", "0");
          sw.setAttribute("role", "button");
          sw.setAttribute("aria-label", `放大查看 ${item.id} ${mMeta(m).label} 样片`);
          const openFn = () => openLightbox(imgSrc, `${item.id} · ${mMeta(m).label} · ${rLabel(state.expRegime)} (seed ${info.seed ?? "–"})`, sw);
          sw.addEventListener("click", openFn);
          sw.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openFn();
            }
          });
        }
        row.appendChild(lab);
        row.appendChild(sw);
        rowsBox.appendChild(row);
      }
    }

    domSel.addEventListener("change", (e) => { state.expDomain = e.target.value; refreshScenes(); });
    scSel.addEventListener("change", (e) => { state.expScene = e.target.value; refreshRegimes(); });
    regSel.addEventListener("change", (e) => { state.expRegime = e.target.value; renderExplorerRows(); });
    rebuildDomains();
  }

  /* ---- Lightbox with focus restore ---- */
  let lastFocusEl = null;
  function openLightbox(src, title, triggerEl) {
    const lb = $("lightbox");
    if (!lb) return;
    lastFocusEl = triggerEl || document.activeElement || null;
    $("lb-title").textContent = title;
    $("lb-img").src = src;
    $("lb-img").alt = title;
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
    $("lb-close").addEventListener("click", close);
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && lb.classList.contains("open")) close(); });
  }

  /* ---- 6. Exp 4 Probes, Official GPU VBench, VLM Arena & R11 Parity ---- */
  function renderProbesAndExternal() {
    const pr = D.probes || {};
    const ops = pr.operators || [];
    if (ops.length) {
      const cats = ops.map((o) => ({ label: o.label, sub: o.unit || "" }));
      const series = ["Model-S", "Model-M", "Model-L"].map((m) => ({
        name: mMeta(m).short,
        color: mMeta(m).color,
        values: ops.map((o) => o[m]),
      }));
      C.groupedBar($("chart-probes-bar"), {
        height: 230,
        categories: cats,
        series,
        showCI: state.showCI,
        aria: `跨尺度动力学算子${pr.regime ? " (" + pr.regime + ")" : ""}`,
      });
    } else {
      C.groupedBar($("chart-probes-bar"), { categories: [], series: [], emptyText: "等待 Exp 4 (probes_summary.json) 动力学探针数据" });
    }

    const ps = pr.prefix_split || [];
    if (ps.length) {
      const hP = isNum(pr.horizon_s) ? pr.horizon_s : defaultHorizon;
      C.groupedBar($("chart-prefix-split"), {
        height: 230,
        categories: ps.map((x) => ({ label: x.arm, sub: x.note || "" })),
        series: [
          { name: `RMST (${hP}s)`, color: "var(--c-l)", values: ps.map((x) => x.rmst300) },
          { name: "QAST-MUSIQ (s)", color: "var(--c-s)", values: ps.map((x) => x.qast_musiq) },
        ],
        showCI: state.showCI,
        y: { min: 0, max: hP, ticks: [0, Math.round(hP * 0.25), Math.round(hP * 0.5), Math.round(hP * 0.75), hP], format: (v) => f1(v) + " s" },
        aria: `${mMeta("Model-L").short} 前缀分解`,
      });
    } else {
      C.groupedBar($("chart-prefix-split"), { categories: [], series: [], emptyText: `等待 Exp 2b ${mMeta("Model-L").short} 前缀分解数据` });
    }

    const vBox = $("probes-verdicts");
    if (vBox) {
      vBox.textContent = "";
      if (pr.regime) {
        const regTag = document.createElement("span");
        regTag.className = "tag neutral";
        regTag.textContent = `探针体制: ${pr.regime}`;
        vBox.appendChild(regTag);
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
        const sp = document.createElement("span");
        sp.className = "tag " + cls;
        sp.textContent = `${vlbl}: ${st}`;
        vBox.appendChild(sp);
      }
    }

    const ptb = $("table-probes");
    if (ptb) {
      const elas = pr.elasticity || [];
      if (elas.length) {
        ptb.innerHTML = `<thead><tr><th>指标 / 动力学量</th><th>层级</th><th class="num">${esc(mMeta("Model-S").short)}</th><th class="num">${esc(mMeta("Model-M").short)}</th><th class="num">${esc(mMeta("Model-L").short)}</th><th class="num">Page's L p<sub>perm</sub> (未校正)</th><th>解读</th></tr></thead><tbody></tbody>`;
        const b = ptb.querySelector("tbody");
        for (const r of elas) {
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><strong>${esc(r.metric)}</strong></td><td>${esc(r.layer || "–")}</td>
            <td class="num">${esc(r.s_str || f3(r["Model-S"]))}</td><td class="num">${esc(r.m_str || f3(r["Model-M"]))}</td><td class="num">${esc(r.l_str || f3(r["Model-L"]))}</td>
            <td class="num">${esc(fp(r.page_L_p))}</td><td class="small muted">${esc(r.note || "")}</td>`;
          b.appendChild(tr);
        }
      } else {
        ptb.innerHTML = `<tbody><tr><td class="muted" style="text-align:center;padding:16px">等待 analyze_probes.py 输出跨尺度弹性表</td></tr></tbody>`;
      }
    }

    // Official GPU VBench (auto-range if any score > 1 so 0-100 scales never clip silently!)
    const vb = D.vbench || {};
    const vbDims = vb.dimensions || [];
    const vbTitle = $("title-vbench");
    if (vbTitle) {
      vbTitle.textContent = `官方 GPU VBench 维度得分（范围：${vb.scope || "主基准全局汇总"} · 崩溃前 5 s 切片）`;
    }
    if (vbDims.length) {
      const vbMax = Math.max(
        1,
        ...vbDims.flatMap((d) => ["Model-S", "Model-M", "Model-L"].map((m) => ciVal(d[m])).filter(isNum))
      );
      const vbY = vbMax <= 1.05 ? { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], format: f2 } : { format: f1 };
      C.groupedBar($("chart-vbench"), {
        height: 235,
        categories: vbDims.map((d) => ({ label: d.label })),
        series: ["Model-S", "Model-M", "Model-L"].map((m) => ({
          name: mMeta(m).short,
          color: mMeta(m).color,
          values: vbDims.map((d) => d[m]),
        })),
        y: vbY,
        showCI: state.showCI,
        aria: "官方 GPU VBench 维度得分",
      });
    } else {
      C.groupedBar($("chart-vbench"), { categories: [], series: [], emptyText: "等待 Exp 5 官方 GPU VBench 汇总" });
    }

    // Blind VLM Arena: strictly verify by_regime[state.regime].dimensions is non-empty before labeling as active regime!
    const vlm = D.vlm_arena || {};
    const vlmByReg = vlm.by_regime || {};
    const vlmRegEntry = vlmByReg[state.regime];
    const hasActiveVlm = Boolean(vlmRegEntry && Array.isArray(vlmRegEntry.dimensions) && vlmRegEntry.dimensions.length);
    const vlmDims = hasActiveVlm ? vlmRegEntry.dimensions : (Array.isArray(vlm.dimensions) ? vlm.dimensions : []);
    const vlmElo = hasActiveVlm ? vlmRegEntry.overall_elo : vlm.overall_elo;
    const vlmScopeName = hasActiveVlm
      ? rLabel(state.regime)
      : (vlm.primary_regime ? rLabel(vlm.primary_regime) : "主基准汇总");
    const vlmTitle = $("title-vlm");
    if (vlmTitle) {
      vlmTitle.textContent = `Local-7B-VLM-Judge 盲评 8 帧故事板胜率（范围：${vlmScopeName}）`;
    }
    const eloBox = $("vlm-elo-summary");
    if (eloBox) eloBox.textContent = "";
    if (vlmDims.length) {
      C.groupedBar($("chart-vlm"), {
        height: 235,
        categories: vlmDims.map((d) => ({ label: d.label })),
        series: ["Model-S", "Model-M", "Model-L"].map((m) => ({
          name: mMeta(m).short,
          color: mMeta(m).color,
          values: vlmDims.map((d) => d[m]),
        })),
        y: { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], format: pct0 },
        showCI: state.showCI,
        aria: "Local-7B-VLM-Judge 盲评胜率",
      });
      if (eloBox && vlmElo) {
        const parts = ["Model-S", "Model-M", "Model-L"]
          .filter((m) => isNum(vlmElo[m]))
          .map((m) => `${mMeta(m).short}: Elo ${Math.round(vlmElo[m])}`);
        if (parts.length) {
          eloBox.textContent = `Bradley–Terry 综合 Elo（${vlmScopeName}）：${parts.join(" · ")}`;
        }
      }
    } else {
      C.groupedBar($("chart-vlm"), { categories: [], series: [], emptyText: "等待 Local-7B-VLM-Judge 盲评竞技场结果" });
    }

    // R11 Resolution/FPS Sensitivity Parity Table
    const rtb = $("table-res-parity");
    if (rtb) {
      const rp = Array.isArray(D.res_parity) ? D.res_parity : [];
      if (rp.length) {
        rtb.innerHTML = `<thead><tr><th>R11 分辨率/帧率敏感性核验项</th><th class="num">${esc(mMeta("Model-L").short)} 原生输出</th><th class="num">${esc(mMeta("Model-L").short)} 匹配降采样</th><th class="num">纯带宽偏差 Δ</th><th>相对偏差 / 排序稳定性</th></tr></thead><tbody></tbody>`;
        const b = rtb.querySelector("tbody");
        for (const r of rp) {
          let stHtml = '<span class="tag neutral">–</span>';
          if (r.rank_preserved === true) stHtml = '<span class="tag ok">排序不变</span>';
          else if (r.rank_preserved === false) stHtml = '<span class="tag fail">排序变化</span>';
          else if (isNum(r.rel_delta_pct)) stHtml = `<span class="tag neutral">相对偏差 ${esc(signed(r.rel_delta_pct, f1))}%${isNum(r.n_pairs) ? ` (n=${esc(r.n_pairs)})` : ""}</span>`;
          const tr = document.createElement("tr");
          tr.innerHTML = `<td><strong>${esc(r.metric)}</strong></td><td class="num">${esc(f3(r.native))}</td><td class="num">${esc(f3(r.matched))}</td>
            <td class="num">${esc(signed(r.delta, f3))}</td><td>${stHtml}</td>`;
          b.appendChild(tr);
        }
      } else {
        rtb.innerHTML = `<tbody><tr><td class="muted" style="text-align:center;padding:14px">等待 R11 分辨率/帧率敏感性核验（${esc(mMeta("Model-L").short)} 匹配降采样）</td></tr></tbody>`;
      }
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
      <th>主终点</th><th>对比</th><th class="num">n 场景</th><th class="num">均值 A</th><th class="num">均值 B</th>
      <th class="num">差值 Δ (95% BCa CI)</th><th class="num">Hedges' g<sub>z</sub></th><th class="num">p<sub>perm</sub></th>
      <th class="num">p<sub>Holm</sub></th><th class="num">Page's L p<sub>perm</sub></th><th>显著性</th>
    </tr></thead><tbody></tbody>`;
    const body = tb.querySelector("tbody");
    if (!rows.length) {
      body.innerHTML = `<tr><td colspan="11" class="muted" style="text-align:center;padding:16px">当前筛选下无检验记录</td></tr>`;
      return;
    }
    for (const r of rows) {
      const vd = computeVerdict(r, famSize);
      const ci = Array.isArray(r.ci95) && isNum(r.ci95[0]) && isNum(r.ci95[1]) ? `[${f3(r.ci95[0])}, ${f3(r.ci95[1])}]` : "–";
      const epTag = r.is_fallback || (r.endpoint && r.endpoint_requested && r.endpoint !== r.endpoint_requested)
        ? ` <span class="tag warn">替代: ${esc(r.endpoint)}</span>`
        : "";
      const scopeTag = r.domain_scope ? ` <span class="tag neutral">${esc(r.domain_scope)}</span>` : "";

      const tr = document.createElement("tr");
      tr.innerHTML = `<td><strong>${esc(remapText(r.label || r.endpoint))}</strong>${scopeTag}${epTag}</td>
        <td>${esc(remapText(r.contrast))}</td>
        <td class="num">${esc(r.n_prompts ?? "–")}</td>
        <td class="num">${esc(f3(r.mean_a))}</td>
        <td class="num">${esc(f3(r.mean_b))}</td>
        <td class="num">${esc(signed(r.diff, f3))} <span class="muted">${esc(ci)}</span></td>
        <td class="num">${esc(f2(r.hedges_gz))}</td>
        <td class="num">${esc(fp(r.p_perm))}</td>
        <td class="num"><strong>${esc(fp(r.p_holm))}</strong></td>
        <td class="num">${esc(fp(r.page_L_p))}</td>
        <td>${vd.badgeHtml}</td>`;
      body.appendChild(tr);
    }
  }

  /* RA-P0-2 & RA-P0-3 FIX: independent step in renderAllDynamic(), D7 routed strictly via resolvePVal()! */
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
      tb.innerHTML = `<tbody><tr><td class="muted" style="text-align:center;padding:14px">等待 Exp 5 输出 Family L2（语义 / D2 回访记忆 / VLM 物理）与 D7 合法光照切换专项汇总</td></tr></tbody>`;
      return;
    }
    tb.innerHTML = `<thead><tr><th>专项检验 / 口径</th><th>对比</th><th class="num">n 场景</th><th class="num">差值 Δ (95% CI)</th><th class="num">p 值</th><th>p 口径</th><th>结论</th></tr></thead><tbody></tbody>`;
    const body = tb.querySelector("tbody");
    const appendStatRows = (rows, defM) => {
      for (const r of rows) {
        const vd = computeVerdict(r, defM);
        const ci = Array.isArray(r.ci95) && isNum(r.ci95[0]) && isNum(r.ci95[1]) ? `[${f3(r.ci95[0])}, ${f3(r.ci95[1])}]` : "";
        const tr = document.createElement("tr");
        tr.innerHTML = `<td><strong>${esc(remapText(r.label || r.endpoint))}</strong>${r.domain_scope ? ` <span class="tag neutral">${esc(r.domain_scope)}</span>` : ""}${r.estimator ? ` <span class="tag neutral">${esc(r.estimator)}</span>` : ""}</td>
          <td>${esc(remapText(r.contrast || "–"))}</td>
          <td class="num">${esc(r.n_prompts ?? "–")}</td>
          <td class="num">${vd.isMiss ? "–" : esc(signed(r.diff, f3))}${ci ? ` <span class="muted">${esc(ci)}</span>` : ""}</td>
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
      hr.innerHTML = `<td colspan="7">Principal-Stratum 联合存活窗口 [2, min(T_A, T_B)] 配对检验（零幸存者条件偏差）</td>`;
      body.appendChild(hr);
      appendStatRows(psRows, psRows.length || 3);
    }
    if (d7Rows.length) {
      const hr = document.createElement("tr");
      hr.className = "cat-row";
      hr.innerHTML = `<td colspan="7">D7 合法全局光照/天气切换专项达标度（排除在 D1–D6 色彩漂移惩罚之外）</td>`;
      body.appendChild(hr);
      for (const d of d7Rows) {
        // RA-P0-2 FIX: route strictly via resolvePVal() so p_holm: null NEVER renders as "p_Holm"!
        const pv = resolvePVal(d);
        const tr = document.createElement("tr");
        tr.innerHTML = `<td><strong>${esc(d.label || d.model || "D7")}</strong></td>
          <td>${esc(d.metric || "ΔL* / Phase CLIP-T")}</td>
          <td class="num">${esc(d.n_prompts || d.n_runs || "–")}</td>
          <td class="num">${esc(d.value_str || f3(d.value ?? d.lab_dL_arc_max))}</td>
          <td class="num">${esc(fp(pv.p))}</td>
          <td class="small muted">${esc(pv.kind)}</td>
          <td><span class="tag neutral">${esc(d.note || "合法切换核验")}</span></td>`;
        body.appendChild(tr);
      }
    }
  }

  /* ---- Step-1 Live Research Record Renderers (Graceful No-Op when Absent) ---- */
  function renderRoadmap() {
    const sec = $("roadmap");
    const rm = D.roadmap;
    if (!sec) return;
    if (!rm || !Array.isArray(rm.items) || !rm.items.length) {
      sec.classList.add("is-hidden");
      return;
    }
    sec.classList.remove("is-hidden");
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
            <span>Step-1 统一基准路线图完成度</span>
            <strong>${esc(doneN)} / ${esc(rm.items.length)} 项已完成 (${esc(pctDone)}%)</strong>
          </div>
          <div class="rm-track"><div class="rm-fill" style="width:${esc(pctDone)}%"></div></div>
        </div>
        <div class="rm-counts">
          <span class="tag ok">✅ 已完成 ${esc(doneN)}</span>
          <span class="tag warn">⏳ 集群在跑 ${esc(runN)}</span>
          ${pendN > 0 ? `<span class="tag neutral">待触发 ${esc(pendN)}</span>` : ""}
          ${rm.updated_at ? `<span class="tag neutral">更新 ${esc(rm.updated_at)}</span>` : ""}
        </div>`;
    }

    const grid = $("roadmap-grid");
    if (grid) {
      grid.textContent = "";
      for (const it of rm.items) {
        const st = it.status === "done" ? "done" : it.status === "running" ? "running" : "pending";
        const tagCls = st === "done" ? "ok" : st === "running" ? "warn" : "neutral";
        const card = document.createElement("div");
        card.className = "rm-card " + st;
        const hls = (Array.isArray(it.highlights) ? it.highlights : [])
          .map((h) => `<span class="rm-chip">${esc(remapText(h))}</span>`)
          .join("");
        const jumpHtml = it.href
          ? `<a href="${esc(it.href)}">${st === "done" ? "查看实测数据 →" : "查看待回填位 →"}</a>`
          : "";
        card.innerHTML = `
          <div class="rm-head">
            <span class="rm-code">${esc(it.code || it.id)}</span>
            <span class="tag ${tagCls}"><span class="rm-dot ${st}"></span>${esc(it.status_label || st)}</span>
          </div>
          <div class="rm-title">${esc(remapText(it.title || ""))}</div>
          <p class="rm-scope">${esc(remapText(it.scope || ""))}</p>
          ${hls ? `<div class="rm-hl">${hls}</div>` : ""}
          <div class="rm-foot">
            <span>目标规模：${esc(remapText(it.target_n || "–"))}</span>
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
      .map((m) => `<span class="pending-chip">${esc(remapText(m))}</span>`)
      .join("");
    el.innerHTML = `
      <div class="pending-head">
        <div class="pending-title">${esc(remapText(s.title || slotKey))}</div>
        <span class="tag warn">${esc(s.status_label || "⏳ 实验进行中 · 数据回填位（当前留空）")}</span>
      </div>
      <p class="pending-detail">${esc(remapText(s.detail || ""))} ${s.target_n ? `<strong>目标样本量：${esc(remapText(s.target_n))}</strong>` : ""}</p>
      ${chips ? `<div class="pending-chips">${chips}</div>` : ""}`;
  }

  function renderAnchorIsolation() {
    const card = $("card-anchor-core3");
    const iso = D.anchor_isolation;
    const barEl = $("chart-core3-bar");
    if (!card || !iso || !iso.cells) {
      if (card) card.classList.add("is-hidden");
      if (barEl) C.groupedBar(barEl, { categories: [], series: [], emptyText: "无独立 Core-3 隔离附录" });
      return;
    }
    card.classList.remove("is-hidden");

    const ribbon = $("core3-delta-ribbon");
    const b1 = iso.b1_row || {};
    const lShort = mMeta("Model-L").short;
    const sShort = mMeta("Model-S").short;
    if (ribbon) {
      const b1Diff = isNum(b1.diff) ? `${signed(b1.diff, f1)} s` : "–";
      const b1Ci = Array.isArray(b1.ci95) && isNum(b1.ci95[0]) && isNum(b1.ci95[1]) ? `[${f1(b1.ci95[0])}, ${f1(b1.ci95[1])}] s` : "";
      const shrink = isNum(iso.anchor_confound_shrinkage_pct) ? `${f1(iso.anchor_confound_shrinkage_pct)}%` : "–";
      const natGap = isNum(iso.rmst_gap_native_L_minus_S_s) ? `${signed(iso.rmst_gap_native_L_minus_S_s, f1)} s` : "–";
      const unGap = isNum(iso.rmst_gap_unanch_L_minus_S_s) ? `${signed(iso.rmst_gap_unanch_L_minus_S_s, f1)} s` : "–";
      ribbon.innerHTML = `
        <div class="delta-item accent">
          <div class="delta-k">B1 配对前缀效应（${esc(lShort)} 原生 − 去前缀）</div>
          <div class="delta-v">${esc(b1Diff)}</div>
          <div class="delta-s">Core-3 配对 n=${esc(b1.n_prompts ?? 3)}（${esc(b1Ci)}，仅描述性，待 Exp 2a n=21 确证）</div>
        </div>
        <div class="delta-item accent">
          <div class="delta-k">常驻锚点混杂收缩比例（Confound C1）</div>
          <div class="delta-v">${esc(shrink)}</div>
          <div class="delta-s">${esc(lShort)}−${esc(sShort)} 差距由原生 ${esc(natGap)} 收缩至无锚点 ${esc(unGap)}</div>
        </div>
        <div class="delta-item">
          <div class="delta-k">去前缀后失效率形态突变（Weibull k）</div>
          <div class="delta-v">0.89 → 4.02</div>
          <div class="delta-s">${esc(lShort)} RMST 204.4 s → 60.4 s，崩溃率 4/9 → 9/9（100%）</div>
        </div>`;
    }

    const order = [
      "Model-L_Native_Prefix_Core3",
      "Model-L_NoPrefix_r20h3nopre_Core3",
      "Model-M_Native_Unanch_Core3",
      "Model-S_I2V_Unanch_Core3",
      "Model-S_T2V_Unanch_Core3",
    ].filter((k) => iso.cells[k]);

    if (barEl && order.length) {
      const cellMeta = {
        Model_L_Native: { lbl: `${lShort} 原生前缀`, sub: "有常驻锚点", col: "var(--c-l)" },
      };
      const labelFor = (k) => {
        if (k.includes("Model-L_Native")) return { label: `${lShort} 原生`, sub: "常驻前缀", color: "var(--c-l)" };
        if (k.includes("Model-L_NoPrefix")) return { label: `${lShort} 去前缀`, sub: "无锚点对齐", color: "var(--c-danger)" };
        if (k.includes("Model-M")) return { label: `${mMeta("Model-M").short} 原生`, sub: "无锚点", color: "var(--c-m)" };
        if (k.includes("Model-S_I2V")) return { label: `${sShort} I2V`, sub: "无锚点", color: "var(--c-s)" };
        return { label: `${mMeta("Model-S-T2V").short}`, sub: "无锚点", color: "var(--c-st2v)" };
      };
      const cats = order.map((k) => {
        const cm = labelFor(k);
        return { label: cm.label, sub: cm.sub };
      });
      const rmstVals = order.map((k) => {
        const c = iso.cells[k];
        return Array.isArray(c.rmst300_ci95) ? [c.rmst300_s, c.rmst300_ci95[0], c.rmst300_ci95[1]] : c.rmst300_s;
      });
      const qastVals = order.map((k) => iso.cells[k].qast_clean_mean_s);
      C.groupedBar(barEl, {
        height: 245,
        categories: cats,
        series: [
          { name: "因果幸存 RMST_300 (s)", color: "var(--c-l)", values: rmstVals },
          { name: "干净幸存 QAST_clean (s)", color: "var(--c-s)", values: qastVals },
        ],
        showCI: state.showCI,
        y: { min: 0, max: 300, ticks: [0, 60, 120, 180, 240, 300], format: (v) => f1(v) + " s" },
        catLabel: "Core-3 对照组",
        aria: "Core-3 常驻前缀剥离隔离对比",
      });
    }

    const tb = $("table-core3-summary");
    if (tb && order.length) {
      tb.innerHTML = `<thead><tr><th>Core-3 对照组（3 场景 × 3 种子）</th><th class="num">崩溃数</th><th class="num">KM 中位 (s)</th><th class="num">RMST<sub>300</sub> (95% CI)</th><th class="num">QAST<sub>clean</sub></th><th class="num">坏帧占比</th><th class="num">Weibull k</th></tr></thead><tbody></tbody>`;
      const body = tb.querySelector("tbody");
      for (const k of order) {
        const c = iso.cells[k];
        const ci = Array.isArray(c.rmst300_ci95) ? `[${f1(c.rmst300_ci95[0])}, ${f1(c.rmst300_ci95[1])}]` : "";
        const niceName = remapText(k.replace(/_Core3$/, "").replace(/_r20h3nopre/, " (去前缀)").replace(/_/g, " "));
        const tr = document.createElement("tr");
        tr.innerHTML = `<td><strong>${esc(niceName)}</strong></td>
          <td class="num">${esc(c.collapsed_causal)}/${esc(c.n)}</td>
          <td class="num">${esc(c.km_median_causal_s)}</td>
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
    tb.innerHTML = `<thead><tr><th>崩溃前内生漂移终点（联合存活区间）</th><th>对比</th><th class="num">n 场景</th><th class="num">均值 A</th><th class="num">均值 B</th><th class="num">差值 Δ (95% CI)</th><th class="num">p<sub>perm</sub></th><th class="num">p<sub>Holm</sub></th><th>结论</th></tr></thead><tbody></tbody>`;
    const body = tb.querySelector("tbody");
    for (const r of psRows) {
      const vd = computeVerdict(r, psRows.length);
      const ci = Array.isArray(r.ci95) && isNum(r.ci95[0]) && isNum(r.ci95[1]) ? `[${f3(r.ci95[0])}, ${f3(r.ci95[1])}]` : "–";
      const tr = document.createElement("tr");
      tr.innerHTML = `<td><strong>${esc(remapText(r.label || r.endpoint))}</strong></td>
        <td>${esc(remapText(r.contrast || "–"))}</td>
        <td class="num">${esc(r.n_prompts ?? "–")}</td>
        <td class="num">${esc(f3(r.mean_a))}</td>
        <td class="num">${esc(f3(r.mean_b))}</td>
        <td class="num">${esc(signed(r.diff, f3))} <span class="muted">${esc(ci)}</span></td>
        <td class="num">${esc(fp(r.p_perm))}</td>
        <td class="num"><strong>${esc(fp(vd.pv.p))}</strong></td>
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
    if (!vbDims.length || !sum["Model-S"] || !sum["Model-M"] || !sum["Model-L"]) {
      card.classList.add("is-hidden");
      return;
    }
    const getDim = (k) => vbDims.find((d) => (d.key || d.label || "").toLowerCase().includes(k));
    const subD = getDim("subject");
    const bgD = getDim("background");
    const smD = getDim("smooth");
    const dynD = getDim("dynamic");
    if (!subD || !dynD) {
      card.classList.add("is-hidden");
      return;
    }
    card.classList.remove("is-hidden");
    box.textContent = "";
    for (const m of ["Model-S", "Model-M", "Model-L"]) {
      const s = sum[m] || {};
      const freeze = s.cif_end_freeze;
      const isAlert = isNum(freeze) && freeze >= 0.2;
      const c = document.createElement("div");
      c.className = "lh-card" + (isAlert ? " alert" : "");
      const badge = isAlert
        ? `<span class="tag fail">VBench 一致性假第 1（冻结 ${esc(pct(freeze))}）</span>`
        : m === "Model-L"
        ? `<span class="tag ok">QAST-HM 第 1（健康幸存 ${esc(pct(s.cif_end_healthy))}）</span>`
        : `<span class="tag neutral">高动态 · 零冻结</span>`;
      c.innerHTML = `
        <div class="lh-head"><span><span class="key" style="--k:${mMeta(m).color};margin-right:6px"></span>${esc(mMeta(m).label)}</span>${badge}</div>
        <div class="lh-row"><span>VBench 主体/背景一致性</span><strong>${esc(f3(ciVal(subD[m])))} / ${esc(f3(bgD ? ciVal(bgD[m]) : null))}</strong></div>
        <div class="lh-row"><span>VBench 运动平滑度</span><strong>${esc(f3(smD ? ciVal(smD[m]) : null))}</strong></div>
        <div class="lh-row"><span>VBench 动态度 (Dynamic)</span><strong>${esc(f3(ciVal(dynD[m])))}</strong></div>
        <div class="lh-row"><span>竞争风险 冻结 CIF<sub>freeze</sub></span><strong>${esc(pct(freeze))}</strong></div>
        <div class="lh-row"><span>健康运动幸存 QAST-HM</span><strong>${esc(f1(ciVal(s.qast_healthy_motion)))} s</strong></div>`;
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
        <span class="qc-pill">总计 <strong>${esc(bg.total_cases || 84)}</strong> 场景（Compact-70: <strong>${esc(bg.compact70 || 70)}</strong> + 备用 <strong>${esc(bg.reserve || 14)}</strong>）</span>
        <span class="qc-pill">真实视频对照 <strong>${esc(bg.real_gt_ref || 24)}</strong> × 60 s（零重叠）</span>
        <span class="qc-pill">来源：真实 <strong>${esc(org.real_video ?? "–")}</strong> / 3D 合成 <strong>${esc(org.synthetic_3d ?? "–")}</strong> / 游戏 <strong>${esc(org.game_cgi ?? "–")}</strong></span>
        <span class="qc-pill">16/24 fps 轨迹同步误差 <strong>${esc(bg.sync_err || "9e-7")}</strong></span>
        <span class="qc-pill">质检拦截：掩膜 ${esc(bg.rejected_seg_mask ?? 0)} · 场景重复 ${esc(bg.rejected_scenario_dup ?? 0)} · 视觉去重 ${esc(bg.rejected_dedup ?? 0)}</span>`;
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
      img.alt = `${item.id} ${item.name} CP-1 v3 12 场景视觉质检联络图`;
      wrap.appendChild(img);
      const cap = document.createElement("div");
      cap.className = "gallery-meta";
      cap.innerHTML = `<span><strong>${esc(item.id)} · ${esc(item.name)}</strong>（主测 ${esc(item.count_primary || 10)} + 备用 ${esc((item.count_total || 12) - (item.count_primary || 10))}）— ${esc(item.highlights || "")}</span><span class="tag neutral">点击或按 Enter 放大查看</span>`;
      wrap.appendChild(cap);
      const openFn = () => openLightbox(imgSrc, `CP-1 v3 · ${item.id} ${item.name} (12 场景联络图)`, wrap);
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
    if (noteEl && ew.note) noteEl.textContent = remapText(ew.note);
    const findEl = $("early-wave1-findings");
    if (findEl) {
      const bullets = (Array.isArray(ew.findings) ? ew.findings : [])
        .map((x) => `<li>${esc(remapText(x))}</li>`)
        .join("");
      findEl.innerHTML = `<div class="c-title">首批 18 条新 7 域 300 s 样片人工视觉复核发现（已验证 0 管线 Bug）</div>${bullets ? `<ul class="points" style="margin:4px 0 0">${bullets}</ul>` : ""}`;
    }
    const tb = $("table-early-wave1");
    if (tb) {
      tb.innerHTML = `<thead><tr><th>域 / 场景（轨迹）</th><th>模型</th><th>状态</th><th class="num">T<sub>fail</sub> (s)</th><th>主导失败模式</th><th class="num">QAST<sub>clean</sub></th><th class="num">LAB SWD (alive/ITT)</th><th class="num">Flow p95 (%H/s)</th><th class="num">seam<sub>alive</sub></th></tr></thead><tbody></tbody>`;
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
          <td class="small">${esc(r.fail_mode || "none")}</td>
          <td class="num">${esc(f1(r.qast_clean))} s</td>
          <td class="num">${esc(f2(r.lab_swd_alive))} / ${esc(f2(r.lab_swd_itt))}</td>
          <td class="num">${esc(f1(r.flow_p95))}</td>
          <td class="num">${esc(f2(r.seam_alive))}</td>`;
        body.appendChild(tr);
      }
    }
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
    safeRender("renderProbesAndExternal", renderProbesAndExternal, "chart-probes-bar");
    safeRender("renderVBenchLoophole", renderVBenchLoophole, "vbench-loophole-strip");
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

  initTheme();
  initLightbox();
  safeRender("initDisplayLabels", initDisplayLabels);
  safeRender("renderRoadmap", renderRoadmap, "roadmap-grid");
  safeRender("renderPendingBackfillSlots", renderPendingBackfillSlots);
  safeRender("initHero", initHero);
  safeRender("initControls", initControls);
  safeRender("renderAnchorIsolation", renderAnchorIsolation, "chart-core3-bar");
  safeRender("renderIsolation", renderIsolation, "chart-factorial");
  safeRender("renderBenchmarkGallery", renderBenchmarkGallery, "cp1-gallery-view");
  safeRender("renderEarlyWave1", renderEarlyWave1, "table-early-wave1");
  renderAllDynamic();
  safeRender("initExplorer", initExplorer, "exp-rows");
})();
