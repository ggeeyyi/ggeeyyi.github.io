/* Four independent lessons. Only benchmark entries and calibration presets carry measurements. */
(() => {
  'use strict';

  const term = (key, label) => `<button type="button" class="term-link" data-term="${key}">${label}</button>`;
  const choice = (prop, options, selected, title) =>
    `<div class="seg" role="group" aria-label="${title}">${options.map(([value, label]) =>
      `<button type="button" data-${prop}="${value}" aria-pressed="${selected === value}" class="${selected === value ? 'active' : ''}">${label}</button>`
    ).join('')}</div>`;
  const population = p => choice('players', [[4, 'P = 4'], [10, 'P = 10']], p, '玩家人数');
  const dive = (text, title = '展开底层数学与工程实现') =>
    `<details class="deep-dive"${document.documentElement.dataset.depth === 'expert' ? ' open' : ''}><summary>${title}</summary>${text}</details>`;
  const figure = (viewBox, label, drawing, interactive = false) =>
    `<svg viewBox="${viewBox}" role="${interactive ? 'group' : 'img'}" aria-label="${label}" class="pg-figure">${drawing}</svg>`;
  const label = (x, y, content, size = 15, color = 'ink', anchor = 'middle') =>
    `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="var(--${color})">${content}</text>`;

  function replace(el, markup, refocus) {
    el.innerHTML = markup;
    if (refocus) el.querySelector(refocus)?.focus({ preventScroll: true });
  }

  // The pipeline is a conceptual tour. Counts include video tokens and both levels of hubs.
  const stepArt = [
    '<path d="M8 37V6h45M14 43V12h45"/><rect x="20" y="18" width="45" height="30" rx="3"/><path d="M20 42l14-12 9 8 7-6 15 10"/><circle cx="54" cy="26" r="3"/>',
    '<path d="M5 9h21v36H5zM12 9v36m7-36v36M5 21h21M5 33h21M33 17l12 8-12 8M51 20h15v14H51zM58.5 20v14M51 27h15"/>',
    '<path d="M8 15L36 4l28 11-28 11zM8 25l28 11 28-11M8 35l28 11 28-11"/><circle cx="36" cy="15" r="3"/>',
    '<rect x="6" y="7" width="60" height="35" rx="4"/><path d="M31 16l13 8-13 8zM20 48h32M13 7v35M59 7v35"/>',
    '<path d="M35 4l24 13v20L35 50 11 37V17zM35 4v46M11 17l48 20M11 37l48-20"/><path d="M35 12l11 9 7 13-18 5-13-8 3-7z" fill="currentColor" fill-opacity=".25"/>'
  ];
  const stageNames = ['多视角输入', 'VAE 时空压缩', 'DiT 分层去噪', '同步视频解码', '冻结评测'];
  function pipeline(el) {
    let p = 4, step = 0;
    function draw(focus) {
      const small = p === 4, groups = small ? 2 : 4, hubs = groups * 5 + 6;
      const count = small ? '37,632' : '93,492';
      const stages = [
        {
          title: '先把每个人的时钟对齐',
          idea: '给每位摄影师一张开场照、一份逐帧操作记录，再告诉他相机每一刻在哪儿、朝哪儿看。大家要一起补出接下来的画面。',
          exact: `${p} 位玩家各有 1 帧初始图像、165 帧键鼠动作和对应的相机位姿。画幅为 640 × 352 像素。OpenCS2 每秒 20 帧，UE5 每秒 32 帧。两套数据的时间刻度不同。`,
          work: `Stage B 的 3A 按比赛隔离训练和评测数据。3C 检查 UE5 镜头内参，科学状态为 <b>partial</b>。`,
          extra: '<p>位姿描述相机在世界中的位置和朝向，内参描述相机如何把空间点投到像素上。评估几何一致性时，两者都要正确。第一人称视频和操作都按玩家、时间对齐。</p>'
        },
        {
          title: '把视频压成能计算的草稿',
          idea: '先在缩略图上安排人物、道路和动作，最后再还原纹理。潜帧是一组可学习的数字，肉眼不能直接当作照片看。',
          exact: `Wan2.2 ${term('vae', 'VAE')} 把高、宽各缩小 16 倍，352 × 640 → 22 × 40。时间轴按 4 倍压缩，165 帧 → 42 潜帧，每个位置有 48 个通道。`,
          work: 'Tier B2 优化解码。对比不同实现时，要分清模型生成的潜帧和最终显示的像素。',
          extra: `<p>张量就是按多个方向排好的数字。依次读玩家、通道、时间、高、宽，形状为 <code>[P, 48, 42, 22, 40]</code>，这里 P = ${p}。首帧单独计入，1 + (165 − 1) ÷ 4 = 42。每 3 潜帧一块，共 14 块。</p><p>训练时编码目标视频，生成时用起始条件和噪声构造待生成的潜变量，无需预先看到未来的真实视频。</p>`
        },
        {
          title: '让所有视角一起从噪声里显影',
          idea: '每个人先画自己的分镜，再通过小组和全局联络员交换信息。多轮修改后，大家画出的门和经过门口的人才有机会对上。',
          exact: `Wan2.2-5B 的 30 层 ${term('dit', 'DiT')} 反复去噪 50 步。每个 2 × 2 小片变成一个计算单元（token）。每人每潜帧 11 × 20 = 220 个，再加入 ${hubs} 个共享 ${term('hub', 'Hub 令牌')}。序列长 <b>(${p} × 220 + ${hubs}) × 42 = ${count}</b>。`,
          work: `Stage A 的 2A 把长序列分到多卡，2C 跳过无效的注意力计算。2B 改变舍入，零样本 GeoKPM 下降 2.38 pp，默认关闭。`,
          extra: `<p>Hub 数为 5 × ${groups} + 6 = ${hubs}，前者属于局部分组，后者属于全局。隐藏维度 3072 = 24 个注意力头 × 每头 128 维。每个头负责从一种角度找相关信息。</p><p>${term('simplex', 'Simplex-RoPE')} 标记玩家，${term('forcing', 'Diffusion Forcing')} 让不同时间块可以处在不同噪声水平。局部窗口 w = 21 潜帧，即 7 个时间块。50 步描述降噪迭代次数，30 层描述一次网络前向经过的深度。</p>`
        },
        {
          title: '把同一段时间还原成多路电影',
          idea: '把不同机位的底片同时冲洗出来，再逐帧对表。时间戳对齐只是第一关，画面中发生的事还得互相吻合。',
          exact: `VAE 解码器把 42 个潜帧还原为 165 帧画面。得到 ${p} 段 640 × 352 × 165f 第一人称视频，共用同一条时间轴。`,
          work: 'Tier B2 的 N0 使用异步保存，N1 还合并多批解码。两者要分别验收数值差异。',
          extra: '<p>端到端耗时包括推理、解码和保存。异步保存能让写文件与下一项计算重叠。批量解码减少重复调度，也会占用更多工作显存。推理 N0 与 N1 的峰值分别为 50.03 和 57.92 GiB。</p>'
        },
        {
          title: '四位评审各问一个问题',
          idea: '每个镜头单看都清晰，拼在一起却可能出现两个不同的世界。动作、几何和相机轨迹都要另行打分。',
          exact: `<div class="pg-judges">
            <div><b>画质 · Visual</b>PSNR、SSIM、LPIPS 比较像素、结构和感知差异。FID、FVD 分别比较图像和视频的整体分布。</div>
            <div><b>动作 · ${term('idm', 'CS-IDM')}</b>让独立模型看视频猜按键，检查按 W 后是否向前走。基准动作准确率 94.17%。</div>
            <div><b>几何 · ${term('geo', 'GeoKPM')}</b>LoFTR 找到不同画面中的同一点，用对极几何检查误差是否小于 10 px。</div>
            <div><b>相机 · ${term('sfm', 'SfM')}</b>COLMAP / GLOMAP 从图像反推相机轨迹。旋转误差 ${term('rot', 'RotErr')} 用 rad (42 帧累计弧度)。</div>
          </div>`,
          work: '3A 冻结评测后端，3B 检查十人几何（INCONCLUSIVE_OR_OTHER_MECHANISM），3C 校准 UE5 并检查长程记忆（partial）。',
          extra: '<p>统一由 <code>evaluation/eval_all</code> 组织评测。冻结意味着不同模型使用同一份后端、阈值和数据约定。四类评审是按问题分类，具体实验选择的指标子集不同。历史动作准确率用于基线复核，旧版 first100 与训练比赛有重叠。</p>'
        }
      ];
      const s = stages[step];
      replace(el, `
        <div class="pg-row">${population(p)}<span class="pg-count">${p} 人模式 · <strong>${count}</strong> tokens</span></div>
        <div class="pg-stages" role="group" aria-label="选择流程阶段">
          ${stageNames.map((name, i) => `<button type="button" class="pg-step${step === i ? ' is-selected' : ''}" aria-pressed="${step === i}" data-step="${i}">
            <span>0${i + 1}</span>
            <svg viewBox="0 0 72 54" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${stepArt[i]}</svg>
            <b>${name}</b>
          </button>`).join('')}
        </div>
        <div class="pg-story" aria-live="polite">
          <h3><span>0${step + 1} / 05</span> ${s.title}</h3>
          <div class="intuition"><strong>小白类比</strong>　${s.idea}</div>
          <div class="pg-ledger"><div><h4>精确张量维度与算力账本</h4>${s.exact}</div>
          <div><h4>哪一阶段在优化它</h4>${s.work}</div></div>
          ${dive(s.extra)}
        </div>`, focus);
    }
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-players],[data-step]');
      if (!b) return;
      if (b.hasAttribute('data-step')) {
        step = Number(b.dataset.step);
        draw(`[data-step="${step}"]`);
      } else {
        p = Number(b.dataset.players);
        draw(`[data-players="${p}"]`);
      }
    });
    draw();
  }

  // Distances are those of centered basis vectors. Unit-normalized vectors give the cosine.
  function simplex(el) {
    let pool = 10, sampled = false, ids = [], pair;
    const range = () => Array.from({ length: pool }, (_, i) => i);
    function setIds(next) {
      ids = next;
      pair = [ids[0], ids[ids.length - 1]];
    }
    function sample() {
      const previous = String(ids);
      pool = 10;
      sampled = true;
      const candidates = range();
      for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      }
      const next = candidates.slice(0, 4).sort((a, b) => a - b);
      if (String(next) === previous) next[0] = candidates[4];
      setIds(next.sort((a, b) => a - b));
    }
    function dot(i, x, y, side) {
      const selected = pair.includes(i), enabled = ids.includes(i);
      const attrs = enabled ? `tabindex="0" role="button" data-vertex="${i}" data-side="${side}" aria-label="选择编号 ${i}" aria-pressed="${selected}"` : 'aria-hidden="true"';
      const ink = !enabled ? 'muted' : selected ? 'surface' : 'blue';
      return `<g ${attrs} transform="translate(${x} ${y})">
        <circle r="16" fill="var(--${!enabled ? 'soft' : selected ? 'blue' : 'blue-bg'})" stroke="var(--${enabled ? 'blue' : 'line'})" stroke-width="${selected ? 2.5 : 1.3}"/>
        ${label(0, 5.5, i, 16, ink)}
      </g>`;
    }
    function draw(focus) {
      const [a, b] = pair, [lo, hi] = [...pair].sort((i, j) => i - j);
      const x = i => 29 + 342 * i / (pool - 1);
      const xy = i => {
        const theta = 2 * Math.PI * i / pool - Math.PI / 2;
        return [200 + 100 * Math.cos(theta), 128 + 100 * Math.sin(theta)];
      };
      const line = figure('0 0 400 256', '直线上不同编号的距离。选择任意两个编号。', `
        <path d="M${x(0)} 125 H${x(pool - 1)}" stroke="var(--line)" stroke-width="3"/>
        <path d="M${x(lo)} 125 H${x(hi)}" stroke="var(--blue)" stroke-width="3"/>
        <path d="M${x(0)} 95 v-12 H${x(1)} v12" stroke="var(--muted)" fill="none" stroke-width="1.5"/>
        ${label(29, 68, '相邻编号 · 1', 16, 'muted', 'start')}
        <path d="M${x(lo)} 155 v14 H${x(hi)} v-14" stroke="var(--blue)" stroke-width="2" fill="none"/>
        ${label(Math.max(73, Math.min(327, (x(lo) + x(hi)) / 2)), 199, `相隔 ${hi - lo} 个单位`, 17, 'blue')}
        ${range().map(i => dot(i, x(i), 125, 'line')).join('')}`, true);
      const poly = figure('0 0 400 256', '高维单纯形的顶点示意图。选择任意两个编号。', `
        <circle cx="200" cy="128" r="100" stroke="var(--line)" stroke-dasharray="4 3" fill="none"/>
        ${ids.map((id, k) => ids.slice(k + 1).map(j =>
          `<path d="M${xy(id)} L${xy(j)}" stroke="var(--blue)" stroke-opacity=".18" stroke-width="1.4"/>`
        ).join('')).join('')}
        <path d="M${xy(a)} L${xy(b)}" stroke="var(--blue)" stroke-width="4"/>
        ${range().map(i => dot(i, ...xy(i), 'poly')).join('')}`, true);
      replace(el, `
        <div class="pg-row">${population(sampled ? 0 : pool)}
          <button type="button" class="btn${sampled ? ' primary' : ''}" data-sample>随机从 10 顶点池采样 4 人（模拟 v47 训练）</button>
        </div>
        <div class="pg-help" aria-live="polite">${sampled ? `已抽中 ${ids.join('、')}，灰点未入选。` : '在任一图中依次点选两个编号。'}正在比较 <strong>${a} 和 ${b}</strong>。</div>
        <div class="pg-pair">
          <div class="pg-plate"><h4>朴素 1D 编号</h4>${line}
            <div class="pg-summary">| ${a} − ${b} | <b>= ${hi - lo}</b></div>
            <p>用序号编码位置，这一对的距离是相邻编号的 ${hi - lo} 倍。换个编号，模型看到的关系就可能改变。</p>
          </div>
          <div class="pg-plate"><h4>正单纯形 · Simplex-RoPE</h4>${poly}
            <div class="pg-summary">d(${a}, ${b}) <b>= √2</b></div>
            <p>高维空间里任意两顶点等距。圆周图只标记顶点和连线，屏幕上的线长不代表真实距离。</p>
          </div>
        </div>
        <div class="intuition"><strong>一句话直觉</strong>　球衣号码相差 9，队友就该离得更远吗？${term('simplex', 'Simplex-RoPE')} 让模型有办法区分玩家，同时让每对编号的几何关系一样。</div>
        <p>v47 训练时已从 10 个顶点中随机选 4 个，每个顶点都见过。十人推理的新难题是 <b>10 个玩家同时出现</b>。Track 3B 的单场诊断无法确定因果，结论为 <code>INCONCLUSIVE_OR_OTHER_MECHANISM</code>。</p>
        ${dive(`<p>设顶点池大小 m = ${pool}。取第 i 个单位基向量 eᵢ，减去所有基向量的均值，得到 vᵢ = eᵢ − 𝟙/m。任意 i ≠ j 都满足 ‖vᵢ − vⱼ‖ = ‖eᵢ − eⱼ‖ = √2。把各顶点归一为单位向量 uᵢ 后，内积 uᵢ·uⱼ = −1/(m − 1) = −1/${pool - 1}。这两个数对应不同的归一化约定。</p>
          <p>RoPE 把查询和键的坐标两两配对，按位置旋转。二者点积里出现的是相对旋转 Rᵢᵀ Rⱼ。直接拿连续编号做位置，就会把人为的编号差写进注意力。正单纯形消除了编号之间的距离等级，真实的远近和朝向仍由相机位姿提供。</p>
          <p>v47 配置为 <code>simplex_pool_size=10</code> 和 <code>simplex_train_sample_vertex_ids=True</code>。P = 4 的固定四顶点图仅供比较，随机采样按钮才模拟这两项训练设置。3B 共 6 回合，均来自 de_ancient 的 2391951，独立比赛 n = 1，Holm p = 1.0。</p>`)}
      `, focus);
    }
    function select(e) {
      const b = e.target.closest('[data-players],[data-sample],[data-vertex]');
      if (!b) return;
      if (b.hasAttribute('data-players')) {
        pool = Number(b.dataset.players);
        sampled = false;
        setIds(range());
        draw(`[data-players="${pool}"]`);
      } else if (b.hasAttribute('data-sample')) {
        sample();
        draw('[data-sample]');
      } else {
        const next = Number(b.dataset.vertex);
        if (next !== pair[1]) pair = [pair[1], next];
        draw(`[data-side="${b.dataset.side}"][data-vertex="${next}"]`);
      }
    }
    el.addEventListener('click', select);
    el.addEventListener('keydown', e => {
      if (e.target.hasAttribute('data-vertex') && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        select(e);
      }
    });
    setIds(range());
    draw();
  }

  // A block-level teaching mask. Each symbol summarizes one player or a family of hubs.
  // Tiles on the zoomed mask preserve the 2:1 side-length ratio, not token counts.
  function teachingMask(p, mode) {
    const groups = p === 4 ? 2 : 4;
    const global = p + groups, n = global + 1;
    const side = mode === 'flex' ? 4 : mode === 'triton' ? 2 : n;
    const symbols = Array.from({ length: n }, (_, i) => i < p ? i : i === global ? 'G' : 'L' + (i - p));
    const paths = { amber: '', blue: '', teal: '', violet: '' };
    const tiles = new Set();
    const groupOf = i => p + Math.floor(i * groups / p);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const a = Math.min(i, j), b = Math.max(i, j);
        const color = a < p ? (a === b ? 'blue' : groupOf(a) === b ? 'teal' : null)
          : b === global ? 'violet' : a === b ? 'teal' : null;
        if (!color) continue;
        paths[color] += `M${j} ${i}h1v1h-1z`;
        tiles.add(Math.floor(i / side) * n + Math.floor(j / side));
      }
    }
    if (mode === 'dense') tiles.clear();
    for (const t of tiles) {
      const x = (t % n) * side, y = Math.floor(t / n) * side;
      const w = Math.min(n - x, side), h = Math.min(n - y, side);
      paths.amber += `M${x} ${y}h${w}v${h}h-${w}z`;
    }
    const layer = Object.entries(paths).map(([color, path]) =>
      `<path d="${path}" fill="var(--${color})" opacity="${color === 'amber' ? '.31' : '1'}"/>`
    ).join('');
    return { n, side, symbols, layer };
  }
  function matrix(mask, mode, w, zoom) {
    const { n, side, symbols, layer } = mask;
    const blocks = zoom ? n : 14, width = 336, step = width / blocks;
    const origin = 41;
    let body = `<rect width="${width}" height="${width}" fill="var(--surface)"/>`;
    if (mode === 'dense') body += `<rect width="${width}" height="${width}" fill="var(--amber)" opacity=".31"/>`;
    if (zoom) {
      body += `<g transform="scale(${step})">${layer}</g>`;
    } else {
      for (let i = 0; i < blocks; i++) {
        for (let j = Math.max(0, i - Math.ceil(w / 3) + 1); j <= i; j++) {
          body += `<g transform="translate(${j * step} ${i * step}) scale(${step / n})">${layer}</g>`;
        }
      }
    }
    for (let i = 0; i <= blocks; i++) {
      const xy = step * i, tileEdge = zoom && i % side === 0;
      body += `<path d="M0 ${xy}h${width}M${xy} 0v${width}" stroke="var(--${tileEdge ? 'ink' : 'line'})" stroke-opacity="${tileEdge ? 0.5 : 0.86}" stroke-width="${tileEdge ? 1.5 : 1}"/>`;
      if (i === blocks) continue;
      const axis = zoom ? symbols[i] : i + 1;
      const center = xy + step / 2;
      body += label(center, -11, axis, 13.7, 'muted') + label(-18, center + 5, axis, 13.7, 'muted');
    }
    if (!zoom) body += `<rect x="${step * 8}" y="${step * 9}" width="${step}" height="${step}" fill="none" stroke="var(--rose)" stroke-width="3"/>`;
    const desc = zoom ? '第 10 块读取第 9 块的局部注意力和通信令牌示意' : '按时间排列的 14 乘 14 注意力矩阵，行是查询，列是来源';
    return figure('0 0 400 398', desc, `<g transform="translate(${origin} ${origin})" shape-rendering="crispEdges">${body}</g>`);
  }
  function sparse(el) {
    let p = 4, w = 21, mode = 'flex';
    const data = window.MULTICS_DATA.stage_a.roofline_2c;
    function draw(focus) {
      const cfg = `P${p}-w${w}`;
      const bench = data.kernel_comparison.find(b => b.cfg === cfg);
      const mask = teachingMask(p, mode);
      const explain = {
        dense: '稠密全注意力要为每一对位置计算分数。即使之后遮住未来和窗外的信息，成对计算的开销仍随序列长度的平方增长。',
        flex: 'Flex 以 128 × 128 为单位取数。一个大方块里只要有一小块需要计算，就可能连周围的空白也一起算了。',
        triton: 'Triton FA2 把瓦片边长降到 64，能更贴近玩家和小组之间的边界。注意力规则不变，随瓦片带入的空白更少。'
      };
      replace(el, `
        <div class="pg-row">
          <div class="pg-options">${population(p)}${choice('window', [[7, 'w = 7'], [21, 'w = 21']], w, '窗口长度，单位为潜帧')}</div>
          ${choice('mode', [['dense', '稠密全注意力'], ['flex', 'Flex 128×128'], ['triton', 'Triton 64×64']], mode, '注意力实现')}
        </div>
        <p aria-live="polite">${explain[mode]}</p>
        <div class="pg-pair">
          <div class="pg-plate">
            <h4>时间块 · 行查列</h4>
            ${matrix(mask, mode, w, false)}
            <p>从上到下是发起查询的时间块，从左到右是可读的来源。红框选中第 10 块读取第 9 块的位置。</p>
          </div>
          <div class="pg-plate">
            <h4>红框放大 · 组内和跨组通信</h4>
            ${matrix(mask, mode, w, true)}
            <p>数字代表玩家，L 代表局部 Hub，G 代表全局 Hub。每一格聚合一类令牌，${mode === 'dense' ? '整片区域一起计算。' : '深色网格标出瓦片边界。'}</p>
          </div>
        </div>
        <div class="pg-key">
          <span style="--swatch:var(--blue)">玩家自身</span><span style="--swatch:var(--teal)">本组通信</span>
          <span style="--swatch:var(--violet)">全局通信</span><span style="--swatch:var(--amber)">填充 / 无效计算</span>
        </div>
        <div class="pg-bench" aria-live="polite">
          <div><h4>${cfg} · H20-3e 算子实测</h4>
          <span>Flex ${bench.base_flex_ms.toFixed(2)} ms → Triton ${bench.triton_64_ms.toFixed(2)} ms</span></div>
          <strong>${bench.speedup_vs_base.toFixed(2)}×</strong>
        </div>
        <p class="pg-help">${mode === 'dense' ? '稠密模式仅演示计算范围，未提供稠密耗时。' : ''}各配置的 Triton 吞吐为 134–138 / 148 TFLOPS，达到 H20 的 BF16 峰值的 91–93%。上图是结构示意，色块面积不代表实测耗时或填充比例。</p>
        <div class="intuition"><strong>小白类比</strong>　整栋楼只亮着几盏灯。按整层供电会浪费，按房间供电就能跳过更多空处。${term('sparse', '块稀疏注意力')} 决定哪些房间需要亮灯，${term('triton', 'Triton 算子')} 决定如何分区供电。</div>
        ${dive(`<p>固定每帧的空间分辨率，令 P 表示玩家数，T 表示潜帧数。稠密分数矩阵的开销为 O((P·T)²)。块因果允许读取本块及过去的块。局部时间窗限制回看的长度，分层 ${term('hub', 'Hub')} 再为不同玩家提供间接的信息通路。</p>
        <p>本图从每块末帧回看 w = ${w} 个潜帧，覆盖 ${w === 7 ? '3 块，最早的一块只覆盖部分潜帧' : '7 块'}。示意图合并了每组的 5 个局部令牌和 6 个全局令牌。分组、连接和瓦片边界经过简化，保留 128 与 64 的边长比例。实测比较的是原始 Flex 与自研 FA2 内核，无法单独估计瓦片大小对总收益的贡献。</p>`)}
      `, focus);
    }
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-players],[data-window],[data-mode]');
      if (!b) return;
      const { players, window: width, mode: next } = b.dataset;
      if (players) p = Number(players);
      if (width) w = Number(width);
      if (next) mode = next;
      const prop = players ? 'players' : width ? 'window' : 'mode';
      draw(`[data-${prop}="${b.dataset[prop]}"]`);
    });
    draw();
  }

  // The ray sketch is in arbitrary screen units. No interpolated experimental results.
  function cameras(deg) {
    const field = deg * Math.PI / 360;
    const targetX = 200, targetY = 54;
    function cameraAt(x, name, color) {
      const y = 206;
      const heading = Math.atan2(targetY - y, targetX - x), radius = 195;
      const point = offset => [x + radius * Math.cos(heading + offset), y + radius * Math.sin(heading + offset)];
      return `<path d="M${x} ${y} L${point(-field)} A${radius} ${radius} 0 0 1 ${point(field)} Z"
        stroke="var(--${color})" stroke-width="1.4" stroke-opacity=".72" fill="var(--${color})" fill-opacity=".10"/>
        <path d="M${x} ${y} L${targetX} ${targetY}" stroke="var(--${color})" stroke-width="2" stroke-dasharray="6 4"/>
        <g transform="translate(${x} ${y}) rotate(${heading * 180 / Math.PI})" fill="var(--${color})">
          <rect x="-11" y="-9" width="20" height="18" rx="4"/><path d="M7 -3L16 -8V8L7 3Z"/>
          <circle r="4" fill="var(--surface)"/>
        </g>
        ${label(x, 245, name, 16, color)}`;
    }
    let grid = '';
    for (let i = 0; i < 12; i++) grid += `M${i * 34 + 13} 14V223`;
    for (let i = 0; i < 7; i++) grid += `M13 ${i * 34 + 17}H387`;
    return figure('0 0 400 264', '两位玩家的相机同时朝向地标 X，扇形夹角随镜头视场角变化。', `
      <path d="${grid}" stroke="var(--line)" stroke-width="1" opacity=".62"/>
      ${cameraAt(102, '玩家 A', 'blue')}${cameraAt(298, '玩家 B', 'teal')}
      <path d="M200 44l10 10-10 10-10-10z" stroke="var(--surface)" stroke-width="2" fill="var(--ink)"/>
      ${label(200, 32, '地标 X', 16)}
    `);
  }
  function projection(deg, checkpoint) {
    const focal = angle => 1 / Math.tan(angle * Math.PI / 360);
    const pointX = 214, pointY = 126;
    const y = pointY + (focal(57.6216) - focal(deg)) * 111;
    const color = checkpoint === 'ue5' ? 'green' : checkpoint === 'cs2' ? 'rose' : 'blue';
    const lineY = x => y - .107 * (x - pointX);
    const halo = 'paint-order="stroke" stroke="var(--surface)" stroke-width="5" stroke-linejoin="round"';
    return figure('0 0 400 264', 'B 的成像平面。固定的匹配点与根据镜头参数推算出的对极线。', `
      <g fill="var(--surface)" stroke="var(--line)" stroke-width="1.5">
        <rect x="12" y="16" width="376" height="231" rx="6"/>
        <path d="M13 166L141 118H295L387 154M13 202L141 142H295L387 189M13 43L141 89H295L387 37M141 89v53M295 89v53"/>
        <path d="M13 245L164 142M124 246L190 142M274 246L246 142M385 246L270 142M13 220H387M61 185H345M113 160H310" fill="none"/>
        <path d="M66 63V176M336 66V163M170 97h26v45h-26zM240 98h39v20h-39zM214 126l13-10 14 10v16h-27z" fill="none"/>
      </g>
      <path d="M21 ${lineY(21)} L379 ${lineY(379)}" stroke="var(--${color})" stroke-width="2.8"/>
      <path d="M214 126 V${y}" stroke="var(--${color})" stroke-width="2" stroke-dasharray="4 3"/>
      <circle cx="214" cy="${y}" r="4.5" fill="var(--${color})"/>
      <circle cx="214" cy="126" r="10.5" stroke="var(--${color})" stroke-width="1.8" fill="none"/>
      <circle cx="214" cy="126" r="5.5" fill="var(--teal)" stroke="var(--surface)" stroke-width="2"/>
      <g ${halo}>${label(37, lineY(37) - 10, '对极线 ℓ₂', 16, color, 'start')}${label(229, 108, '真值点 x₂', 16, 'teal', 'start')}</g>
    `);
  }
  function camera(el) {
    const data = window.MULTICS_DATA.stage_b.track_3c.pod1_ue5;
    const exact = { ue5: 57.6216, cs2: 73.74 };
    el.innerHTML = `
      <div class="pg-presets" role="group" aria-label="实测镜头参数">
        <button type="button" data-lens="ue5">UE5 真实镜头 57.62° <small>0.52 px · PASS</small></button>
        <button type="button" data-lens="cs2">误用 CS2 镜头 73.74° <small>15.47 px · 29.6× 错位</small></button>
      </div>
      <label class="pg-angle"><span>垂直视场角 vFOV</span>
        <input type="range" min="45" max="85" step="0.1" aria-label="镜头垂直视场角，45 至 85 度">
        <output></output>
      </label>
      <div class="pg-pair">
        <div class="pg-plate"><h4>俯视示意 · 同看一个地标</h4><div data-view="scene"></div>
        <p>拖动滑杆，扇形会张开或收窄。为便于俯视比较，这里把竖直张角转到图面上。</p></div>
        <div class="pg-plate"><h4>玩家 B 的成像平面</h4><div data-view="plane"></div>
        <p>绿点是 LoFTR 匹配到的同一个角点。直线是从 A 的视角推算出的落点范围，镜头设错，线就偏了。</p></div>
      </div>
      <div class="pg-bench" data-reading aria-live="polite"></div>
      <p class="pg-help">图中距离是放大的原理示意。两组预设显示整批实测统计，滑杆其他角度仅演示几何变化。</p>
      <div class="intuition"><strong>一句话直觉</strong>　拿 73.74° 广角尺去量 57.62° 相机拍的视频，就像戴错度数的眼镜判卷。连真值视频（GT）都被冤枉扣掉了 27.38 个百分点！</div>
      ${dive(`<p>在针孔模型下，画面高 H 固定时，竖直焦距 fᵧ = H / (2 tan(vFOV / 2))。增大 ${term('fov', 'vFOV')} 会缩短像素焦距。给定两台相机的相对位姿和内参，A 中的点 x₁ 对应 B 中一条可能的投影线 ℓ₂ = F x₁，F 为基础矩阵。</p>
        <p>${term('sampson', 'Sampson Error')} 用两幅图中的局部梯度归一化对极约束残差。图里的虚线只示意偏离，不直接等于该误差。真实镜头下误差中位数为 0.523 px，图中选用线穿过点的理想例子。10 px 是逐点判定阈值，${term('geo', 'GeoKPM')} 在此按视角对宏平均。27.38 pp 使用报告中的未舍入差值。</p>
        <p>Track 3C 科学状态为 <b>partial</b>。镜头修正的真值对照不适用于校准失败的 <code>core_4p_p10_b2</code>。</p>`)}
    `;
    const range = el.querySelector('input');
    function show(deg, checkpoint) {
      const valid = checkpoint === 'ue5', measured = !!checkpoint;
      const suffix = measured ? deg.toFixed(2) + '°' : deg.toFixed(1) + '°';
      el.querySelector('output').textContent = suffix;
      range.setAttribute('aria-valuetext', suffix);
      el.querySelectorAll('[data-lens]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lens === checkpoint)));
      el.querySelector('[data-view="scene"]').innerHTML = cameras(deg);
      el.querySelector('[data-view="plane"]').innerHTML = projection(deg, checkpoint);
      const result = el.querySelector('[data-reading]');
      result.style.setProperty('--read-color', `var(--${!measured ? 'blue' : valid ? 'green' : 'rose'})`);
      result.style.setProperty('--read-bg', `var(--${!measured ? 'blue' : valid ? 'green' : 'rose'}-bg)`);
      if (!measured) {
        result.innerHTML = '<div><h4>几何示意 · 当前角度没有实测记录</h4><span>点选上方镜头预设，查看 Sampson 误差和 GT GeoKPM。</span></div>';
        return;
      }
      const error = valid ? data.sampson_true_px : data.sampson_naive_px;
      const score = valid ? data.gt_geokpm_pair_macro_true : data.gt_geokpm_pair_macro_naive;
      result.innerHTML = `<div><h4>${valid ? '真实镜头 · PASS' : '镜头错配 · 超过阈值'}</h4>
        <span>Sampson 中位数 ${error.toFixed(2)} px ${valid ? '&lt;' : '&gt;'} 10 px</span></div>
        <div><h4>GT GeoKPM</h4><strong>${score.toFixed(2)}%</strong></div>`;
    }
    function setLens(name) {
      range.value = exact[name];
      show(exact[name], name);
    }
    el.querySelectorAll('[data-lens]').forEach(b => b.addEventListener('click', () => setLens(b.dataset.lens)));
    range.addEventListener('input', () => show(range.valueAsNumber, null));
    setLens('ue5');
  }

  function init() {

    const mounts = { pipeline, simplex, sparse, camera };
    for (const [id, mount] of Object.entries(mounts)) {
      const el = document.getElementById(id);
      if (!el || el.dataset.initialized) continue;
      el.classList.add('play');
      mount(el);
      el.dataset.initialized = 'true';
    }
  }
  window.MULTICS_PLAYGROUNDS = { init };
})();
