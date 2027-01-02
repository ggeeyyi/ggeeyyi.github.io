/* Multics 看板逻辑：纯静态，可在 file:// 下运行。数据来自 data.js，绘图来自 charts.js。 */
(function () {
  'use strict';

  /* ---------- 主题：尽早恢复，减少闪烁 ---------- */
  const root = document.documentElement;
  const THEME_KEY = 'multics-theme';
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 存储不可用时仅本次有效 */ } }
  };
  const savedTheme = store.get(THEME_KEY);
  if (savedTheme === 'light' || savedTheme === 'dark') root.setAttribute('data-theme', savedTheme);

  /* ---------- 取值与格式化 ---------- */
  const DASH = '—';
  const $ = id => document.getElementById(id);
  const all = sel => Array.from(document.querySelectorAll(sel));
  const arr = x => (Array.isArray(x) ? x : []);
  const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const isNum = v => typeof v === 'number' && isFinite(v);
  const isNil = v => v === null || v === undefined || v === '';
  const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = s => (isNil(s) ? '' : String(s)).replace(/[&<>"']/g, c => ENT[c]);
  const rich = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  function num(v, d) {
    if (isNil(v)) return DASH;
    if (isNum(v)) {
      const a = Math.abs(v);
      if (a && a < (d === undefined ? 0.01 : Math.pow(10, -d))) return String(+v.toPrecision(4));
      return v.toLocaleString('en-US', d === undefined
        ? { maximumFractionDigits: 4 }
        : { minimumFractionDigits: d, maximumFractionDigits: d });
    }
    if (Array.isArray(v)) return v.map(x => num(x)).join(' / ');
    if (typeof v === 'object') return Object.entries(v).map(([k, x]) => `${esc(k)} ${num(x)}`).join(' · ');
    return rich(v);
  }
  const txt = v => (isNil(v) ? '' : num(v));
  const unit = (v, s) => (isNum(v) ? num(v) + s : num(v));
  const signed = (v, s) => (isNum(v) ? (v > 0 ? '+' : '') + num(v) + s : num(v));
  const times = v => unit(v, '×');
  const usd = v => (isNum(v) ? '$' + v.toFixed(2) : num(v));
  const toNum = v => (isNum(v) ? v : parseFloat((String(v).replace(/,/g, '').match(/\d+(?:\.\d+)?/) || [0])[0]) || 0);
  const interval = v => (Array.isArray(v) && v.length === 2 ? `[${num(v[0])}, ${num(v[1])}]` : num(v));
  const brief = v => {
    if (!Array.isArray(v) || v.length <= 6) return num(v);
    return v.every(isNum) ? `${num(Math.min(...v))}–${num(Math.max(...v))}（${v.length} 项）` : `${v.length} 项`;
  };
  /* 比赛编号不加千分位 */
  const ids = v => (Array.isArray(v) ? (v.length > 6 ? `${v.length} 场` : v.map(esc).join(', ')) : num(v));
  function pctRange(v) {
    if (!Array.isArray(v) || v.length !== 2 || !v.every(isNum)) return num(v);
    const k = Math.max(...v) <= 1 ? 100 : 1;
    return v.map(x => num(x * k)).join('–') + '%';
  }
  /* RotErr 的单位固定为 42 帧累计弧度，不采用上游单位字段 */
  const unitOf = (name, u) => (/rot[\s_-]*err/i.test(String(name)) ? 'rad (42f sum)' : u);
  const words = s => String(s).trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (o, ws) => { const h = Object.values(o).map(v => (v && typeof v === 'object' ? JSON.stringify(v) : v)).join(' ').toLowerCase(); return ws.every(w => h.includes(w)); };

  function tone(s) {
    const t = String(isNil(s) ? '' : s).toLowerCase().replace(/_/g, ' ')
      .replace(/(?:\b0|\bno|\bzero|无)[\s-]*(?:fail|error|warn|leak|泄漏|oom)\w*/g, ' pass ')
      .replace(/leak[\s-]*free/g, ' pass ');
    if (/fail|error|reject|refut|blocked|\boom\b/.test(t)) return 'bad';
    if (/warn|partial|inconclusive|caveat|explor|attention|unverif|uncalib|leak|default[\s-]*off|not[\s-]*run|关注|部分|探索|未|泄漏/.test(t)) return 'warn';
    if (/\bpass/.test(t)) return 'good';
    if (/await|ready|design|plan|pending|phase|蓝图|待/.test(t)) return 'info';
    if (/exact|verif|seal|complete|done|accept|merged|lock|clean|idle|released|success|true|\bok\b|通过|完成|封存|一致/.test(t)) return 'good';
    return 'mute';
  }
  function badge(s, t) {
    if (isNil(s)) return '';
    const x = s === true ? 'PASS' : s === false ? 'FAIL' : s;
    return `<span class="badge ${t || tone(x)}">${txt(x)}</span>`;
  }
  const HUES = [
    [/green|emerald|mint|teal|good|success/i, '--good'],
    [/amber|yellow|orange|gold|warn/i, '--warn'],
    [/red|rose|coral|pink|danger|bad/i, '--bad'],
    [/violet|purple|indigo|magenta/i, '--violet']
  ];
  function color(c) {
    const s = String(isNil(c) ? '' : c);
    if (/^#[0-9a-f]{3,8}$/i.test(s)) return s;
    const hit = HUES.find(h => h[0].test(s));
    return `var(${hit ? hit[1] : '--accent'})`;
  }

  /* ---------- HTML 片段 ---------- */
  const stats = pairs => pairs.map(([k, v]) => `<div><dt>${rich(k)}</dt><dd>${v}</dd></div>`).join('');
  const list = x => (Array.isArray(x) ? `<ul class="list">${x.map(i => `<li>${txt(i)}</li>`).join('')}</ul>` : isNil(x) ? '' : `<p>${txt(x)}</p>`);
  const fold = (title, html) => `<details class="fold"><summary>${title}</summary>${html}</details>`;
  const arm = r => {
    const sub = r.tag || (String(r.label).includes(r.id) ? '' : r.id);
    return `<b>${txt(r.label)}</b>${sub ? `<small>${txt(sub)}</small>` : ''}`;
  };
  function decimals(v) {
    if (!isNum(v)) return 0;
    const s = String(v);
    if (s.includes('e')) return 10;
    const i = s.indexOf('.');
    return i < 0 ? 0 : s.length - i - 1;
  }
  /* 列定义：h 表头，k 字段，f 自定义单元格，n 数值列，u 后缀，s 带正号，cap 小数位上限。
     未给 f 的数值列按该列最高精度统一小数位。 */
  function table(cols, rows, label, rowClass) {
    const data = arr(rows);
    if (!data.length) return '<p class="dim">暂无数据。</p>';
    const cells = cols.map(c => {
      if (c.f) return c.f;
      const d = Math.min(c.cap || 4, Math.max(...data.map(r => decimals(r[c.k]))));
      return r => { const v = r[c.k]; return isNum(v) ? (c.s && v > 0 ? '+' : '') + num(v, d) + (c.u || '') : num(v); };
    });
    const cls = c => (c.n ? ' class="n"' : '');
    const head = cols.map(c => `<th scope="col"${cls(c)}>${c.h}</th>`).join('');
    const body = data.map(r => {
      const rc = rowClass ? rowClass(r) : '';
      return `<tr${rc ? ` class="${rc}"` : ''}>${cols.map((c, i) => `<td${cls(c)}>${cells[i](r)}</td>`).join('')}</tr>`;
    }).join('');
    return `<div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(label)}"><table class="tbl"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
  }
  const N = (h, k, extra) => Object.assign({ h, k, n: 1 }, extra);

  /* ---------- 数据与状态 ---------- */
  const hasData = !!window.MULTICS_DATA;
  const D = obj(window.MULTICS_DATA);
  const META = obj(D.meta), O = obj(D.overview), A = obj(D.stage_a), B = obj(D.stage_b), C = obj(D.stage_c), U = obj(D.audits);
  const layers = arr(A.architecture_stack), tracks = arr(C.tracks), presets = arr(A.env_presets);
  const HEAD = META.sealed_head_short || '7a8878b';
  const S = {
    tab: null, p4: 'time', p10: 'time', infer: 'infer', partb: 'sfm_valid', btrack: 'all', filter: 'all',
    swap: false, layer: layers.length ? layers[0].id : null, preset: null, flags: []
  };

  /* ---------- 图表：只绘制可见的挂载点 ---------- */
  const CHARTS = {
    'chart-stagea-arch': ['renderArchStackSVG', () => ({ activeLayerId: S.layer, onSelectLayer: pickLayer })],
    'chart-stagea-p4': ['renderStageAP4Chart', () => ({ mode: S.p4 })],
    'chart-stagea-p10': ['renderStageAP10Chart', () => ({ mode: S.p10 })],
    'chart-stagea-infer-distill': ['renderInferDistillChart', () => ({ sub: S.infer })],
    'chart-stagea-roofline': ['renderRooflineChart', () => ({})],
    'chart-3a-maps': ['render3AMapChart', () => ({})],
    'chart-3b-gate': ['render3BGateForest', () => ({})],
    'chart-3b-camqk': ['render3BCamQKChart', () => ({ showSwap: S.swap })],
    'chart-3b-partb': ['render3BPartBChart', () => ({ metric: S.partb })],
    'chart-3c-ue5': ['render3CUE5DualFOVChart', () => ({})],
    'chart-3c-pod2': ['render3CPod2LongHorizonChart', () => ({})]
  };
  tracks.forEach(t => { CHARTS['chart-stagec-' + t.id] = ['renderStageCSchematic', () => t.id]; });

  function draw(id) {
    const mount = $(id), spec = CHARTS[id];
    if (!mount || !spec || !mount.getClientRects().length) return;
    const lib = window.MulticsCharts, fn = lib && lib[spec[0]];
    mount.textContent = '';
    if (typeof fn !== 'function') {
      mount.innerHTML = '<p class="chart-miss">图表未加载。请确认 <code>charts.js</code> 与本页在同一目录；数据表不受影响。</p>';
      return;
    }
    try { fn.call(lib, id, spec[1]()); } catch (err) {
      console.error('[charts]', spec[0], err);
      mount.innerHTML = `<p class="chart-miss">图表绘制失败（<code>${esc(spec[0])}</code>），详情见浏览器控制台。数据表不受影响。</p>`;
    }
  }
  function redraw() {
    const panel = S.tab && $(S.tab);
    if (panel) Object.keys(CHARTS).forEach(id => { const m = $(id); if (m && panel.contains(m)) draw(id); });
  }

  /* ---------- 路由：任意元素 id 都可作为深链接 ---------- */
  function show(id) {
    S.tab = id;
    all('.panel').forEach(p => { p.hidden = p.id !== id; });
    all('[data-tab]').forEach(a => {
      if (a.dataset.tab !== id) { a.removeAttribute('aria-current'); return; }
      a.setAttribute('aria-current', 'page');
      a.parentElement.scrollLeft = a.offsetLeft - 16;
      document.title = a.textContent.trim() + ' · Multics';
    });
    redraw();
  }
  function route() {
    let id = location.hash.slice(1) || 'overview';
    try { id = decodeURIComponent(id); } catch (e) { /* 保留原始 hash */ }
    const el = $(id), panel = el && el.closest('.panel');
    if (!panel) { if (!S.tab) show('overview'); return; }
    const changed = panel.id !== S.tab;
    if (changed) show(panel.id);
    const track = el.closest('[data-track]');
    if (track && track.hidden) setSeg('btrack', 'all');
    if (el === panel) window.scrollTo({ top: 0, behavior: 'instant' });
    else el.scrollIntoView({ block: 'start', behavior: changed ? 'instant' : 'auto' });
  }
  function go(id, sub) {
    const to = $(id) ? id : 'summary';
    if (sub && sub !== S.infer) setSeg('infer', sub);
    if (location.hash === '#' + to) route(); else location.hash = to;
  }

  /* 根据条目文字推断对应章节；越具体的规则越靠前 */
  const RULES = [
    [/\bc(1|2|3|4a|4b)\b/i, m => 'track-C' + m[1].toUpperCase()],
    [/\block(?:s|ed)?\b|contract|契约/i, 'audits'],
    [/\b3c\b|ue5|ue7b|sampson|\bn4\b|deltamem/i, 'track-3c'],
    [/\b3b\b|camqk|4\s*p?\s*(?:→|->)\s*10|gate\s*(?:sep|auroc|可分)/i, 'track-3b'],
    [/\b3a\b|val90|val60|leak|泄漏|尺子/i, 'track-3a'],
    [/distill|蒸馏|forcing/i, 'sa-infer', 'distill'],
    [/infer|推理|50[\s-]*(?:step|步)/i, 'sa-infer', 'infer'],
    [/\bp10\b/i, 'sa-p10'],
    [/\bp4\b/i, 'sa-p4'],
    [/\b2b\b|rope/i, 'sa-2b', 'eval2b'],
    [/roofline|triton|tflops|\b2c\b/i, 'sa-roofline'],
    [/stage\s*c\b|phase\s*0|蓝图/i, 'stage-c'],
    [/audit|sealed|审计|封存/i, 'audits'],
    [/stage\s*b\b/i, 'stage-b'],
    [/stage\s*a\b|\b2a\b|tier\s*b\b/i, 'stage-a']
  ];
  function jumpAttrs(texts) {
    for (const raw of texts) {
      const s = String(isNil(raw) ? '' : raw).replace(/_/g, ' ');
      for (const [re, to, sub] of RULES) {
        const m = s.match(re);
        if (m) return { id: typeof to === 'function' ? to(m) : to, sub };
      }
    }
    return { id: 'summary' };
  }
  const jumpData = j => `data-jump="${esc(j.id)}"${j.sub ? ` data-sub="${esc(j.sub)}"` : ''}`;

  /* ---------- 分段控件 ---------- */
  const ON_SEG = {
    p4: () => draw('chart-stagea-p4'),
    p10: () => draw('chart-stagea-p10'),
    infer: () => { renderInferDetail(); draw('chart-stagea-infer-distill'); },
    partb: () => draw('chart-3b-partb'),
    btrack: () => {
      all('[data-track]').forEach(s => { s.hidden = S.btrack !== 'all' && s.dataset.track !== S.btrack; });
      redraw();
    },
    filter: () => renderSummary()
  };
  function setSeg(key, v) {
    S[key] = v;
    all(`.seg[data-seg="${key}"] button`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    if (ON_SEG[key]) ON_SEG[key]();
  }

  /* ---------- 总览 ---------- */
  let picks = [0, 2, 5, 8];
  function drawSimplex() {
    const at = (i, r) => { const a = -Math.PI / 2 + i * Math.PI / 5; return [160 + r * Math.cos(a), 160 + r * Math.sin(a)].map(x => x.toFixed(1)); };
    const on = i => picks.includes(i);
    const lines = ['', ''];
    let nodes = '';
    for (let i = 0; i < 10; i++) {
      const p = at(i, 120), l = at(i, 145), c = on(i) ? ' class="on"' : '';
      for (let j = i + 1; j < 10; j++) {
        const q = at(j, 120), hit = on(i) && on(j);
        lines[hit ? 1 : 0] += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"${hit ? ' class="on"' : ''}/>`;
      }
      nodes += `<circle cx="${p[0]}" cy="${p[1]}" r="${on(i) ? 8 : 5.5}"${c}/><text x="${l[0]}" y="${l[1]}"${c}>${i + 1}</text>`;
    }
    $('simplex').innerHTML = lines.join('') + nodes;
    $('simplex-ids').textContent = picks.map(i => i + 1).join(' · ');
  }
  function resample() {
    const pool = Array.from({ length: 10 }, (_, i) => i);
    picks = [];
    while (picks.length < 4) picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    picks.sort((a, b) => a - b);
    drawSimplex();
  }

  function renderOverview() {
    if (META.title) $('hero-title').textContent = META.title;
    if (META.subtitle) $('hero-sub').innerHTML = txt(META.subtitle);
    $('head-badge').textContent = `HEAD ${HEAD} · RO`;
    $('foot-meta').textContent = [META.project, 'HEAD ' + HEAD, META.generated_date].filter(Boolean).join(' · ');
    $('hero-facts').innerHTML = stats([
      ['硬件', num(META.hardware)],
      ['封存 HEAD', `<code>${esc(HEAD)}</code>`],
      ['Stage A 运行基线', `<code>${esc(META.stage_a_runtime_short || DASH)}</code>`],
      ['封存文件', num(META.sealed_files_count)],
      ['活跃 H20 Pod', num(META.cluster_active_pods)],
      ['生成日期', num(META.generated_date)]
    ]);
    const catLabel = c => ({ stage_a: 'Stage A · 加速体系', stage_b: 'Stage B · 实证诊断', stage_c: 'Stage C · 探索蓝图' })[c] || txt(c);
    $('kpis').innerHTML = arr(O.hero_kpis).map(k => {
      const j = jumpAttrs([k.id, `${k.category || ''} ${k.label || ''}`, `${k.sub || ''} ${k.detail || ''}`]);
      return `<button type="button" class="kpi" style="--k:${color(k.accent)}" ${jumpData(j)}>
        <span class="kpi-top"><span class="kpi-cat">${catLabel(k.category)}</span>${badge(k.badge)}</span>
        <span class="kpi-val">${num(k.value)}</span>
        <span class="kpi-label">${txt(k.label)}</span>
        <span class="kpi-sub">${txt(k.sub)}</span>
        <span class="kpi-detail">${txt(k.detail)}</span>
      </button>`;
    }).join('');
    $('timeline-list').innerHTML = arr(O.timeline).map(t => `<li class="${tone(t.status)}">
      <div class="timeline-top"><strong>${txt(t.stage)}</strong>${isNil(t.commit) ? '' : `<code>${esc(t.commit)}</code>`}</div>
      <h3>${txt(t.title)}</h3>
      <p>${catLabel(t.category)}</p>
      ${list(t.highlights)}
      ${badge(t.status)}
    </li>`).join('');
    renderSummary();
  }

  function renderSummary() {
    const items = arr(O.summary_items), ws = words($('q').value);
    const rows = items.filter(it => {
      const t = tone(it.verdict);
      const keep = S.filter === 'all'
        || (S.filter === 'pass' && t === 'good')
        || (S.filter === 'warn' && (t === 'warn' || t === 'bad'))
        || (/^[ABC]$/.test(S.filter) && new RegExp(`^\\s*(?:stage[\\s_-]*)?${S.filter}\\b`, 'i').test(String(it.stage)));
      return keep && matches(it, ws);
    });
    $('summary-count').textContent = `${rows.length} / ${items.length} 条`;
    $('summary-table').innerHTML = rows.length ? table([
      { h: '阶段', f: r => `<b>${txt(r.stage)}</b><small>${txt(r.track)}</small>` },
      { h: '条目', f: r => { const j = jumpAttrs([r.id, r.track, r.title, 'stage ' + r.stage]); return `<a href="#${esc(j.id)}" ${jumpData(j)}>${txt(r.title)}</a>`; } },
      { h: '关键指标', f: r => num(r.metric) },
      { h: '结论', f: r => badge(r.verdict) },
      { h: '说明', f: r => txt(r.note) }
    ], rows, '结论总表') : '<div class="empty">没有符合条件的条目。<button type="button" class="btn" data-act="clear-filter">清除筛选</button></div>';
  }

  /* ---------- Stage A ---------- */
  function renderStageA() {
    const p4 = obj(A.p4_w21_aba), p10 = obj(A.p10_w21_aba), I = obj(A.infer_50step), R = obj(A.roofline_2c);
    const bracket = p => [
      ['基线均值', unit(p.base_mean_ms, ' ms')],
      ['A0 / A1', `${num(p.a0_ms)} / ${num(p.a1_ms)} ms`],
      ['漂移', unit(p.drift_pct, '%')]
    ];
    $('p4-stats').innerHTML = stats([['seq_len', num(p4.seq_len)], ...bracket(p4), ['2B 节省显存', unit(p4.vram_2b_saving_gib, ' GiB')]]);
    $('p10-stats').innerHTML = stats([['seq_len / seq_pad', `${num(p10.seq_len)} / ${num(p10.seq_pad)}`], ...bracket(p10), ['OOM 边界', brief(p10.oom_boundary)]]);
    const train = [
      N('Fwd ms', 'fwd_ms'), N('Bwd ms', 'bwd_ms'), N('Opt ms', 'opt_ms'), N('Total ms', 'total_ms'), N('加速', 'speedup', { u: '×' }),
      N('Alloc GiB', 'alloc_gib'), N('Reserved GiB', 'reserved_gib'), N('loss0', 'loss0', { cap: 10 }), { h: '状态', f: r => badge(r.status) }
    ];
    $('p4-table').innerHTML = fold('逐臂数据', table([{ h: '臂', f: arm }, { h: 'DP×SP', n: 1, f: r => `${num(r.dp)}×${num(r.sp)}` }, ...train], p4.arms, 'P4-w21 逐臂数据'));
    $('p10-table').innerHTML = fold('逐臂数据', table([{ h: '臂', f: arm }, ...train], p10.arms, 'P10-w21 逐臂数据'));

    $('callout-2b').innerHTML = txt(I.honest_2b_callout);
    const raw = (h, k, plus) => ({ h, n: 1, f: r => (plus ? signed(r[k], '') : num(r[k])) });
    $('eval2b-table').innerHTML = table([
      { h: '指标', f: r => {
        const u = unitOf(r.metric, r.unit);
        const dir = isNil(r.higher_better) ? '' : r.higher_better ? '越高越好' : '越低越好';
        return `<b>${txt(r.metric)}</b><small>${[txt(u), dir].filter(Boolean).join(' · ')}</small>${/geokpm/i.test(r.metric) ? badge('CAND_TOL_WARN') : ''}`;
      } },
      raw('v47 参考', 'v47_ref'), raw('Tier B opt', 'tierb_opt'), raw('2B FP32 RoPE', 't2b_fp32_rope'),
      raw('Δ Tier B', 'delta_tierb', true), raw('Δ 2B', 'delta_2b', true), raw('atol', 'atol')
    ], I.eval_all_7metrics, 'eval_all 七项指标对照', r => (r.highlight || /geokpm/i.test(r.metric) ? 'hl' : ''));
    renderInferDetail();

    if (isNum(R.triton_achieved_min)) {
      $('roof-badge').textContent = `${num(R.triton_achieved_min)}–${num(R.triton_achieved_max)} / ${num(R.h20_peak_tflops)} TFLOPS = ${num(R.utilization_pct_min)}–${num(R.utilization_pct_max)}%`;
    }
    $('roof-table').innerHTML = fold(`内核逐配置耗时（tile ${num(R.tile_size)}）`, table([
      { h: '配置', f: r => `<b>${txt(r.cfg)}</b>` }, N('Flex 基线 ms', 'base_flex_ms'), N('Flex unit1d ms', 'unit1d_flex_ms'),
      N('Triton 64 ms', 'triton_64_ms'), N('相对基线', 'speedup_vs_base', { u: '×' }), N('Triton TFLOPS', 'triton_tflops')
    ], R.kernel_comparison, '内核对照')) + fold('Action cross-attention，30 层合计', table([
      { h: '配置', f: r => `<b>${txt(r.cfg)}</b>` }, N('SDPA ms', 'sdpa_ms'), N('Flex ms', 'flex_ms'), N('Triton ms', 'triton_ms')
    ], R.action_cross_ms_30l, 'Action cross-attention 耗时'));

    $('layer-list').innerHTML = layers.map(l => `<button type="button" data-pick-layer="${esc(l.id)}" style="--k:${color(l.color)}" aria-pressed="false">${txt(l.layer)}</button>`).join('');
    renderInspector();

    $('presets').innerHTML = presets.map(p => `<button type="button" class="preset" data-preset="${esc(p.id)}" aria-pressed="false"><b>${txt(p.name || p.id)}</b>${p.name && p.name !== p.id ? `<code>${esc(p.id)}</code>` : ''}${badge(p.badge)}</button>`).join('');
    if (presets.length) loadPreset(presets[0].id);
  }

  function renderInferDetail() {
    const I = obj(A.infer_50step), B3 = obj(A.distill_b3), box = $('infer-detail');
    if (S.infer === 'infer') {
      box.innerHTML = fold('50 步推理逐配置耗时', table([
        { h: '配置', f: r => `<b>${txt(r.label)}</b><small>${txt(r.tier)}</small>` }, N('DiT s', 'dit_s'), N('VAE s', 'vae_s'), N('其他 s', 'other_s'),
        N('E2E s', 'total_e2e_s'), N('causal s', 'causal_s'), N('E2E 加速', 'speedup_e2e', { u: '×' }), N('峰值显存 GiB', 'peak_vram_gib')
      ], I.configs, '50 步推理'));
    } else if (S.infer === 'distill') {
      box.innerHTML = `<dl class="stats">${stats([['Gate 3 σ', num(B3.gate3_sigma)], ['GPU pytest', num(B3.gpu_pytest)]])}</dl>` + fold('蒸馏逐臂耗时', table([
        { h: '臂', f: arm }, N('Cycle s', 'cycle_s'), N('Critic rollout s', 'critic_rollout_s'), N('Critic score s', 'critic_score_s'),
        N('Student s', 'student_s'), N('加速', 'speedup', { u: '×' }), N('Alloc GiB', 'alloc_gib'), N('Reserved GiB', 'reserved_gib')
      ], B3.arms, 'Self-Forcing 蒸馏'));
    } else box.innerHTML = '';
  }

  function pickLayer(x) {
    const id = String(x && typeof x === 'object' ? x.id : x);
    const l = layers.find(i => String(i.id) === id);
    if (!l || l.id === S.layer) return;
    S.layer = l.id;
    renderInspector();
    requestAnimationFrame(() => draw('chart-stagea-arch'));
  }
  function renderInspector() {
    const l = layers.find(i => i.id === S.layer);
    if (!l) { $('layer-detail').innerHTML = '<p class="dim">暂无架构层数据。</p>'; return; }
    all('[data-pick-layer]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pickLayer === String(l.id))));
    const f = l.flags;
    const flags = Array.isArray(f) ? f.map(i => `<code>${esc(i)}</code>`).join('')
      : f && typeof f === 'object' ? Object.entries(f).map(([k, v]) => `<code>${esc(k)}=${esc(v)}</code>`).join('')
        : isNil(f) ? DASH : String(f).includes('`') ? rich(f) : `<code>${esc(f)}</code>`;
    $('layer-detail').innerHTML = `<h3>${txt(l.layer)}</h3><dl class="spec-list">
      <div><dt>开关</dt><dd>${flags}</dd></div>
      <div><dt>机制</dt><dd>${list(l.mechanism) || DASH}</dd></div>
      <div><dt>实测影响</dt><dd>${list(l.impact) || DASH}</dd></div></dl>`;
  }

  /* ---------- 环境变量预设 ---------- */
  function loadPreset(id) {
    const p = presets.find(x => String(x.id) === String(id));
    if (!p) return;
    S.preset = p;
    const own = obj(p.env), seen = new Set(Object.keys(own));
    S.flags = Object.entries(own).map(([k, v]) => ({ k, v: String(v), own: true, on: true }));
    presets.forEach(o => Object.entries(obj(o.env)).forEach(([k, v]) => {
      if (!seen.has(k)) { seen.add(k); S.flags.push({ k, v: String(v), own: false, on: false }); }
    }));
    all('[data-preset]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.preset === String(p.id))));
    $('preset-info').innerHTML = `<h3>${txt(p.name || p.id)}</h3><p class="dim">${txt(p.summary)}</p>`;
    const mine = [], other = [];
    S.flags.forEach((f, i) => (f.own ? mine : other).push(`<button type="button" class="chip" data-flag="${i}" aria-pressed="${f.on}">${esc(f.k)}=${esc(f.v)}</button>`));
    $('flags').innerHTML = `<h4>预设内的变量</h4><div class="chips">${mine.join('')}</div>`
      + (other.length ? fold(`加入其他预设的变量（${other.length}）`, `<div class="chips">${other.join('')}</div>`) : '');
    updateEnv();
  }
  function envText() {
    const one = s => String(isNil(s) ? '' : s).replace(/\s+/g, ' ').trim();
    const quote = v => (/^[\w.,:\/@%+=-]+$/.test(v) ? v : `'${v.replace(/'/g, "'\\''")}'`);
    const p = obj(S.preset), lines = [`# Multics · ${one(p.name || p.id)} · HEAD ${HEAD}`];
    if (!isNil(p.summary)) lines.push('# ' + one(p.summary));
    S.flags.forEach(f => {
      if (!/^[A-Za-z_]\w*$/.test(f.k)) { if (f.on) lines.push(`# ${one(f.k)}=${one(f.v)}`); return; }
      if (f.on) lines.push(`export ${f.k}=${quote(f.v)}`);
      else if (f.own) lines.push(`unset ${f.k}`);
    });
    return lines.join('\n') + '\n';
  }
  function updateEnv() {
    const changed = S.flags.some(f => f.on !== f.own);
    $('env-code').textContent = envText();
    $('env-state').innerHTML = changed ? badge('已偏离预设 · 该组合未经验证', 'warn') : badge('与预设一致', 'good');
    $('env-reset').disabled = !changed;
  }
  function copyText(text) {
    const legacy = () => {
      const back = document.activeElement, t = document.createElement('textarea');
      t.value = text;
      t.setAttribute('readonly', '');
      t.style.cssText = 'position:fixed;top:0;left:-9999px';
      document.body.appendChild(t);
      t.select();
      t.setSelectionRange(0, text.length);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      t.remove();
      if (back && back.focus) back.focus({ preventScroll: true });
      return ok;
    };
    if (window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true, legacy);
    }
    return Promise.resolve(legacy());
  }
  let copyTimer;
  function onCopy() {
    const btn = $('env-copy');
    copyText(envText()).then(ok => {
      btn.textContent = ok ? '已复制 ✓' : '复制失败，请手动复制';
      btn.classList.toggle('done', ok);
      $('say').textContent = ok ? '命令已复制到剪贴板' : '复制失败，命令已选中，请手动复制';
      if (!ok) {
        const range = document.createRange(), sel = window.getSelection();
        range.selectNodeContents($('env-code'));
        sel.removeAllRanges();
        sel.addRange(range);
      }
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { btn.textContent = '一键复制 (Copy Bash)'; btn.classList.remove('done'); $('say').textContent = ''; }, 2000);
    });
  }

  /* ---------- Stage B ---------- */
  function render3A() {
    const a = obj(B.track_3a);
    $('a3-badges').innerHTML = badge(a.audit_verdict);
    $('a3-leak').innerHTML = txt(a.leakage_finding);
    $('a3-stats').innerHTML = stats([
      ['CSV 总数', num(a.csv_total)], ['训练 CSV', num(a.train_csvs)], ['训练 CSV 构成', brief(a.train_csv_breakdown)],
      ['排除的训练比赛', ids(a.excluded_train_matches)], ['排除比赛并集', ids(a.excluded_union_matches)], ['已核验文件', num(a.files_verified)]
    ]);
    $('a3-specs').innerHTML = ['val90r', 'val60r'].map(name => {
      const v = obj(a[name]);
      return `<article class="card stack"><h3><code>${name}</code></h3><dl class="stats">${stats([
        ['行数', num(v.rows)], ['回合', num(v.rounds)], ['比赛', ids(v.matches)], ['spawn', num(v.spawn)], ['post-spawn', num(v.post_spawn)]
      ])}</dl><p class="sha">sha256 <code>${esc(v.sha256 || DASH)}</code></p></article>`;
    }).join('');
    $('a3-score').innerHTML = table([
      { h: '检查项', f: r => `<b>${txt(r.check)}</b>` }, { h: '状态', f: r => badge(r.status) }, { h: '证据', f: r => txt(r.evidence) }
    ], a.acceptance_scorecard, 'STATUS.md 验收记录');
  }

  function render3B() {
    const b = obj(B.track_3b), g = obj(b.part_a_gate), q = obj(b.cam_qk_tap);
    $('b3-badges').innerHTML = badge(b.audit_verdict) + badge(b.scientific_verdict);
    $('b3-caveat').innerHTML = txt(b.caveat);
    $('b3-scope').innerHTML = txt(g.scope);
    $('b3-unit').innerHTML = txt(b.roterr_unit_note);
    $('b3-gate-table').innerHTML = fold('逐模型数据', table([
      { h: '模型', f: arm }, N('AUROC', 'auroc'), { h: 'CI', n: 1, f: r => `[${num(r.ci_lo)}, ${num(r.ci_hi)}]` },
      N('ECE', 'ece'), N('增益', 'gain', { s: 1 }), { h: '逐层', f: r => brief(r.per_layer) }, { h: '备注', f: r => txt(r.note) }
    ], g.models, 'Gate 可分性'));
    $('b3-tap-stats').innerHTML = stats([
      ['ρ_A 中位数 T0 / T1', `${num(q.team0_median_rho_a)} / ${num(q.team1_median_rho_a)}`],
      ['ρ_swap 中位数 T0 / T1', `${num(q.team0_median_rho_swap)} / ${num(q.team1_median_rho_swap)}`],
      ['max ρ_Q', num(q.max_rho_q)], ['min κ_Q', num(q.min_kappa_q)], ['>1% 占比', num(q.gt_1pct_ratio)]
    ]);
    $('b3-tap-note').innerHTML = txt(q.round_note);
    $('b3-tap-table').innerHTML = fold('逐层数据', table([
      N('层', 'layer'), N('T0 ρ_A', 't0_rho_a'), N('T1 ρ_A', 't1_rho_a'), N('max ρ_A', 'max_rho_a'), N('min κ_A', 'min_kappa_a'),
      N('T0 ρ_swap', 't0_rho_swap'), N('T1 ρ_swap', 't1_rho_swap'), N('>1% 计数', 'gt_1pct_count')
    ], q.layers, 'CamQKTap 逐层数据'));
    const rot = h => `${h}<small>rad (42f sum)</small>`;
    $('b3-arms').innerHTML = table([
      { h: '臂', f: arm }, { h: 'SfM 注册', n: 1, f: r => `${num(r.sfm_valid_n)}<small>${unit(r.sfm_valid_pct, '%')}</small>` },
      N(rot('RotErr common'), 'roterr_common_rad'), N(rot('RotErr worst'), 'roterr_worst_rad'),
      N('TransErr common', 'transerr_common'), N('CamMC common', 'cammc_common'), N('GeoKPM', 'geokpm_all'), N('PSNR', 'psnr'),
      N('LPIPS', 'lpips'), N('FVD', 'fvd'), N('Action bal.', 'action_bal'), N('TF MSE', 'tf_mse', { cap: 8 })
    ], b.part_b_arms, 'Part B 四臂汇总');
    $('b3-extra').innerHTML = fold('GeoKPM 时序衰减数据', table([
      { h: '臂', f: arm }, ...arr(b.period_labels).map((l, i) => ({ h: txt(l), n: 1, f: r => num(arr(r.periods)[i]) }))
    ], b.part_b_arms, 'GeoKPM 时序衰减')) + fold('附加 teacher-forcing 条件', table([
      { h: '条件', f: r => `<b>${txt(r.cond)}</b>` }, N('MSE', 'mse', { cap: 8 }), N('Δ', 'delta', { s: 1, cap: 8 })
    ], b.tf_extra, '附加 teacher-forcing 条件'));
  }

  function render3C() {
    const c = obj(B.track_3c), u = obj(c.pod1_ue5), p = obj(c.pod2_n4), m = obj(p.delta_mem_diag);
    $('c3-badges').innerHTML = badge(c.audit_verdict);
    [['pod1-status', c.pod1_status], ['pod2-status', c.pod2_status]].forEach(([id, s]) => {
      if (isNil(s)) return;
      $(id).textContent = s;
      $(id).className = 'badge ' + tone(s);
    });
    $('c3-note').innerHTML = txt(c.honest_partial_note);
    /* 起止值可能以小数或百分数存储，用 pp 增益判断量级 */
    const span = (a, b, gain) => {
      if (![a, b, gain].every(isNum)) return `${num(a)} → ${num(b)}`;
      const k = Math.abs(b - a) < Math.abs(gain) / 10 ? 100 : 1;
      return `${num(a * k, 2)} → ${num(b * k, 2)}%`;
    };
    const fig = (t, v, s) => `<div><dt>${t}</dt><dd>${v}<small>${s}</small></dd></div>`;
    const drop = isNum(u.ue7b_psnr_drop_db) ? -Math.abs(u.ue7b_psnr_drop_db) : u.ue7b_psnr_drop_db;
    $('ue5-figs').innerHTML = [
      fig('Sampson 误差', `${num(u.sampson_naive_px)} → ${num(u.sampson_true_px)} px`, `naive FOV → true FOV，改善 ${times(u.sampson_ratio)}`),
      fig('GT GeoKPM · pair-macro', signed(u.gt_geokpm_pair_macro_gain_pp, ' pp'),
        `${span(u.gt_geokpm_pair_macro_naive, u.gt_geokpm_pair_macro_true, u.gt_geokpm_pair_macro_gain_pp)}；统计单位：相机对`),
      fig('GT GeoKPM · match-clustered', signed(u.gt_geokpm_clustered_gain_pp, ' pp'),
        `${span(u.gt_geokpm_clustered_naive, u.gt_geokpm_clustered_true, u.gt_geokpm_clustered_gain_pp)}；统计单位：比赛；CI ${interval(u.gt_clustered_ci)}`),
      fig('4P→10P hidden lead', signed(u.hidden_lead_pp, ' pp'), 'GeoKPM；属 Pod 1 探索性结果'),
      fig('UE7B 域外 (OOD) PSNR', signed(drop, ' dB'), '<code>geokpm_valid=false</code>，该单元的 GeoKPM 无效'),
      fig('CS2 IDM balanced', pctRange(u.idm_bal_range), '未经标定，只作诊断，不作为动作正确性的证据')
    ].join('');
    const valid = r => (typeof r.cal_valid === 'boolean' ? badge(r.cal_valid ? 'valid' : 'invalid', r.cal_valid ? 'good' : 'warn') : badge(r.cal_valid));
    $('ue5-table').innerHTML = fold('逐单元数据', table([
      { h: '单元', f: arm }, N('步数', 'steps'), N('PSNR', 'psnr'), N('LPIPS', 'lpips'), N('Drift LPIPS', 'drift_lpips'),
      N('GeoKPM-73', 'geokpm_73'), N('GeoKPM-57', 'geokpm_57'), { h: '标定', f: valid }, N('IDM raw', 'idm_raw'), N('IDM bal.', 'idm_bal')
    ], u.cells, 'UE5 逐单元数据'));

    $('pod2-stats').innerHTML = stats([['训练步数', num(p.steps)], ['比赛数 n', num(p.matches_n)], ['比赛', esc(isNil(p.match_id) ? DASH : p.match_id)]]);
    $('pod2-table').innerHTML = table([
      { h: '臂', f: arm }, N('Wall s', 'wall_s'), N('相对成本', 'rel_cost', { u: '×' }), N('TF MSE', 'tf_mse', { cap: 8 }),
      N('C1 PSNR', 'c1_psnr'), N('C2 PSNR', 'c2_psnr'), N('C1 LPIPS', 'c1_lpips'), N('C2 LPIPS', 'c2_lpips'), N('LPIPS drift', 'lpips_drift', { s: 1 }),
      N('C1 GeoKPM', 'c1_geokpm'), N('C2 GeoKPM', 'c2_geokpm'), N('C1 action', 'c1_action'), N('C2 action', 'c2_action')
    ], p.arms, 'N4 长程三臂');
    $('mem-note').innerHTML = txt(m.val90r_contiguity_note);
    $('mem-stats').innerHTML = stats([
      ['已核验 key', num(m.keys_verified)], ['冻结的 γ', num(m.gammas_frozen)], ['o_agent 范数', num(m.o_agent_norm)],
      ['q_agent 范数', num(m.q_agent_norm)], ['Brownian floor', num(m.brownian_floor)], ['active gate', num(m.active_gate)],
      ['置零后 Δ MSE', num(m.zero_out_delta_mse)], ['成本倍率', times(m.cost_multiplier)]
    ]);
  }

  /* ---------- Stage C ---------- */
  const LIVE_SCHEMA = {
    run_id: '<string>',
    commit: '<sha>',
    completed_at: '<ISO 8601>',
    verdict: 'PASS | PARTIAL | INCONCLUSIVE | FAIL',
    summary: '<一句话结论>',
    metrics: [{
      name: '<string>', arm: '<string>', value: '<number>', unit: '<string>', baseline: '<number|null>',
      delta: '<number|null>', ci: ['<lo>', '<hi>'], n: '<int>', status: '<string>'
    }],
    notes: ['<string>']
  };
  const isRow = x => x && typeof x === 'object' && !Array.isArray(x);
  function autoTable(rows, label) {
    const data = rows.map(r => { const u = unitOf(r.name || r.metric, r.unit); return u === r.unit ? r : Object.assign({}, r, { unit: u }); });
    const keys = [...new Set(data.flatMap(r => Object.keys(r)))];
    return table(keys.map(k => ({
      h: esc(k),
      n: data.every(r => isNil(r[k]) || isNum(r[k])),
      f: r => (/^(status|verdict|pass)$/i.test(k) ? badge(r[k]) || DASH : k === 'ci' ? interval(r[k]) : num(r[k]))
    })), data, label);
  }
  function liveBody(r) {
    if (Array.isArray(r)) return r.length ? (r.every(isRow) ? autoTable(r, '实测结果') : list(r)) : '';
    if (typeof r !== 'object') return `<p>${num(r)}</p>`;
    const scalars = [];
    let blocks = '';
    Object.entries(r).forEach(([k, v]) => {
      if (k === 'verdict' || k === 'summary') return;
      if (Array.isArray(v) && v.length && v.every(isRow)) blocks += `<h4>${esc(k)}</h4>${autoTable(v, k)}`;
      else if (isRow(v)) blocks += `<h4>${esc(k)}</h4><dl class="stats">${stats(Object.entries(v).map(([a, b]) => [a, brief(b)]))}</dl>`;
      else if (Array.isArray(v) && v.some(x => typeof x === 'string')) blocks += `<h4>${esc(k)}</h4>${list(v)}`;
      else scalars.push([k, brief(v)]);
    });
    return (isNil(r.summary) ? '' : `<p>${txt(r.summary)}</p>`) + (scalars.length ? `<dl class="stats">${stats(scalars)}</dl>` : '') + blocks;
  }
  function live(t, i) {
    const r = t.live_results;
    if (isNil(r)) {
      const schema = isRow(C.schema_note) ? C.schema_note : LIVE_SCHEMA;
      return `<section class="live"><div class="live-head"><h3>Live H20 Results Slot · Ready in <code>data.js</code></h3>${badge('Awaiting H20 Run · Plug-In Ready', 'info')}</div>
        <p class="dim">尚无实测数据。写入 <code>MULTICS_DATA.stage_c.tracks[${i}].live_results</code> 后刷新即可显示。</p>
        ${fold('预期 JSON 结构', `<pre tabindex="0"><code>${esc(JSON.stringify(schema, null, 2))}</code></pre>`)}</section>`;
    }
    const verdict = obj(r).verdict || obj(r).status;
    return `<section class="live on"><div class="live-head"><h3>H20 实测结果</h3>${verdict ? badge(verdict) : badge('已接入', 'info')}</div>
      ${liveBody(r) || '<p class="dim">结果已接入，但没有可显示的字段。</p>'}</section>`;
  }
  function renderStageC() {
    const sum = k => tracks.reduce((a, t) => a + toNum(t[k]), 0);
    $('c-stats').innerHTML = stats([
      ['设计模型', 'Claude Opus 5.6 Max'],
      ['设计成本合计', usd(sum('opus_cost_usd'))],
      ['Thinking tokens 合计', num(sum('opus_thinking_tokens'))],
      ['Pod 预算合计', num(sum('budget_min')) + ' min'],
      ['已接入实测', `${tracks.filter(t => !isNil(t.live_results)).length} / ${tracks.length}`]
    ]);
    $('c-note').innerHTML = isRow(C.schema_note) ? '' : txt(C.schema_note);
    $('c-jump').innerHTML = tracks.map(t => `<a href="#track-${esc(t.id)}">${esc(t.id)} ${txt(t.title)}</a>`).join('');
    $('c-tracks').innerHTML = tracks.map((t, i) => `<article class="card tc" id="track-${esc(t.id)}">
      <div class="stack">
        <div class="tc-head"><span class="tc-id">${esc(t.id)}</span>${badge(t.status)}</div>
        <div><h2>${txt(t.title)}</h2><p class="dim">${txt(t.subtitle)}</p></div>
        <div class="pills"><span class="pill">Pod 预算 ${unit(t.budget_min, ' min')}</span><span class="pill">Claude Opus 5.6 Max · ${usd(t.opus_cost_usd)}</span><span class="pill">${num(t.opus_thinking_tokens)} thinking tokens</span></div>
        <div><h4>核心问题</h4><p class="tc-q">${txt(t.core_question)}</p></div>
        <div><h4>设计要点</h4>${list(t.key_design)}</div>
      </div>
      <div class="stack"><div class="chart" id="chart-stagec-${esc(t.id)}"></div>${live(t, i)}</div>
    </article>`).join('');
  }

  /* ---------- 审计 ---------- */
  function renderAudits() {
    $('audit-stats').innerHTML = stats([
      ['封存 HEAD', `<code>${esc(META.sealed_head || HEAD)}</code>`],
      ['Stage A 运行基线', `<code>${esc(META.stage_a_runtime_base || META.stage_a_runtime_short || DASH)}</code>`],
      ['模块数', num(META.modules_count)]
    ]);
    $('contracts').innerHTML = arr(U.contracts).map(c => `<article class="contract">
      <div class="card-head"><h3>${txt(c.name)}</h3>${badge(c.status)}</div>
      <p class="contract-metric">${num(c.metric)}</p><p class="dim">${txt(c.detail)}</p></article>`).join('');
    $('provenance').innerHTML = table([
      { h: '角色', f: r => `<b>${txt(r.role)}</b>` }, { h: '模型', f: r => txt(r.model) }, { h: '范围', f: r => txt(r.scope) },
      { h: '结论', f: r => badge(r.verdict) }, { h: '产物', f: r => (isNil(r.artifact) ? DASH : Array.isArray(r.artifact) ? list(r.artifact) : txt(r.artifact)) }
    ], U.model_provenance, '模型分工');
    renderLedger();
  }
  function renderLedger() {
    const rows = arr(U.commit_ledger), ws = words($('ledger-q').value), hit = rows.filter(c => matches(c, ws));
    $('ledger-count').textContent = `${hit.length} / ${rows.length} 次提交`;
    $('ledger').innerHTML = hit.length ? table([
      { h: 'SHA', f: r => `<code>${esc(r.sha)}</code>` }, { h: '范围', f: r => txt(r.scope) }, { h: '说明', f: r => txt(r.summary) }
    ], hit, '提交链') : '<div class="empty">没有匹配的提交。<button type="button" class="btn" data-act="clear-ledger">清除筛选</button></div>';
  }

  /* ---------- 事件 ---------- */
  function syncTheme() {
    const dark = root.getAttribute('data-theme') !== 'light';
    $('theme-label').textContent = dark ? '浅色' : '深色';
    $('theme-toggle').setAttribute('aria-label', dark ? '切换到浅色主题' : '切换到深色主题');
  }
  function openSearch() {
    if (S.tab !== 'overview') show('overview');
    go('summary');
    setTimeout(() => { $('q').focus({ preventScroll: true }); $('q').select(); }, 60);
  }

  document.addEventListener('click', e => {
    const t = e.target;
    if (!(t instanceof Element) || t.closest('.chart')) return;
    const b = t.closest('button, a');
    if (!b) return;
    const d = b.dataset, seg = b.closest('.seg');
    if (d.jump) {
      if (b.tagName === 'A' && (e.metaKey || e.ctrlKey || e.shiftKey)) return;
      e.preventDefault();
      go(d.jump, d.sub);
    } else if (seg && d.v) setSeg(seg.dataset.seg, d.v);
    else if (d.pickLayer) pickLayer(d.pickLayer);
    else if (d.preset) loadPreset(d.preset);
    else if (d.flag) {
      const f = S.flags[Number(d.flag)];
      if (!f) return;
      f.on = !f.on;
      b.setAttribute('aria-pressed', String(f.on));
      updateEnv();
    } else if (d.act === 'clear-filter') { $('q').value = ''; setSeg('filter', 'all'); $('q').focus(); }
    else if (d.act === 'clear-ledger') { $('ledger-q').value = ''; renderLedger(); $('ledger-q').focus(); }
  });
  document.addEventListener('keydown', e => {
    const key = String(e.key || '').toLowerCase(), t = e.target;
    const typing = t instanceof Element && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
    const slash = key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (slash || (key === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); openSearch(); }
  });
  $('theme-toggle').addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    store.set(THEME_KEY, next);
    syncTheme();
    redraw();
  });
  $('open-search').addEventListener('click', openSearch);
  $('simplex-btn').addEventListener('click', resample);
  $('q').addEventListener('input', renderSummary);
  $('ledger-q').addEventListener('input', renderLedger);
  $('swap').addEventListener('change', e => { S.swap = e.target.checked; draw('chart-3b-camqk'); });
  $('env-copy').addEventListener('click', onCopy);
  $('env-reset').addEventListener('click', () => { if (S.preset) loadPreset(S.preset.id); });
  window.addEventListener('hashchange', route);
  let width = window.innerWidth, resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (window.innerWidth !== width) { width = window.innerWidth; redraw(); } }, 160);
  });

  /* ---------- 启动 ---------- */
  syncTheme();
  drawSimplex();
  $('swap').checked = false;
  if (!hasData) {
    $('fatal').hidden = false;
    $('fatal').innerHTML = '<h3>未读取到数据</h3><p>请确认 <code>data.js</code> 与 <code>index.html</code> 在同一目录，且定义了 <code>window.MULTICS_DATA</code>。</p>';
  } else {
    const failed = [];
    [['总览', renderOverview], ['Stage A', renderStageA], ['Track 3A', render3A], ['Track 3B', render3B],
      ['Track 3C', render3C], ['Stage C', renderStageC], ['审计', renderAudits]].forEach(([name, fn]) => {
      try { fn(); } catch (err) { failed.push(name); console.error('[dashboard]', name, err); }
    });
    if (failed.length) {
      $('fatal').hidden = false;
      $('fatal').innerHTML = `<h3>部分内容未能显示：${failed.map(esc).join('、')}</h3><p>请检查 <code>data.js</code> 中对应字段的结构，详情见浏览器控制台。</p>`;
    }
  }
  route();
})();
