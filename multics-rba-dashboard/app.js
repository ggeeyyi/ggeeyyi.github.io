(() => {
  'use strict';

  const D = window.MULTICS_DATA, A = D.stage_a, B = D.stage_b, C = D.stage_c.tracks;
  const $ = id => document.getElementById(id);
  const all = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
  const esc = x => String(x).replace(/[&<>"']/g, s => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[s]));
  const fmt = (n, k = 2) => n == null ? '—' : n.toLocaleString('en-US', {minimumFractionDigits:k, maximumFractionDigits:k});
  const plain = s => esc(s).replace(/`([^`]+)`/g,'<code>$1</code>');
  const symbols = {
    book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
    layers:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    library:'M3 4v16M7 4v16M11 5h3v15h-3zM17 4l4 15',
    search:'M17 17l4 4M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
    moon:'M21 14A9.4 9.4 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z',
    sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
    down:'M12 3v17m-7-7 7 7 7-7', right:'M3 12h18m-7-7 7 7-7 7', left:'M21 12H3m7-7-7 7 7 7',
    chart:'M4 3v17h17M9 15v-5m5 5V5m5 10v-3',
    alert:'M12 8v5m0 3v.1M3 21h18a1 1 0 0 0 1-1.5L13 3a1.1 1.1 0 0 0-2 0L2 19.5A1 1 0 0 0 3 21Z',
    reset:'M3 5v6h6M3.5 10a9 9 0 1 1 2 8',
    copy:'M9 9h12v12H9zM5 15H3V3h12v2', x:'M5 5l14 14M19 5 5 19', go:'M6 18 18 6H7m11 0v11',
    cpu:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
    users:'M2 20v-2q0-5 7-5t7 5v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0m3-4q6 3.5 0 8m2 3q4 1 4 6',
    bolt:'m13 2-10 12h8l-1 8 11-13h-9z', gauge:'M3 18a10 10 0 1 1 18 0H3Zm9-4 5-6M5 11l2 1m5-7v2',
    check:'m4 5 8-3 8 3v7c0 5-5 8-8 10-3-2-8-5-8-10zM8.5 12l2.5 2.5 5-6',
    target:'M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 12h.01'
  };
  const icon = id => `<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${symbols[id]}"/></svg>`;
  const markActive = (parent, selected) => all('button',parent).forEach(b => {
    b.classList.toggle('active', b === selected);
    b.setAttribute('aria-pressed', String(b === selected));
  });
  all('[data-icon]').forEach(el => el.outerHTML = icon(el.dataset.icon));
  const passed = verdict => /^(PASS( \(N2\))?|passed|SUCCEEDED)$/.test(verdict);
  const tag = (x,tone=passed(x)?'pass':['本版','初版'].includes(x)?'':'caution') => `<span class="tag ${tone}">${esc(x)}</span>`;
  function tableHTML(name,headers,rows,prose=false) {
    return `<div class="scroll" tabindex="0" role="region" aria-label="${esc(name)}"><table class="${prose?'text-table':''}">
      <caption>${esc(name)}</caption><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(row=>`<tr><th scope="row">${row[0]}</th>${row.slice(1).map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function table(id,...args) { $(id).innerHTML=tableHTML(...args); }

  // Verified tables share the same row objects as the chart controls.
  function tables() {
    for (const [id,data] of [['table-p4',A.p4_w21_aba],['table-p10',A.p10_w21_aba]]) {
      table(id, '单步训练 · 时间 ms，显存 GiB', ['配置','总耗时','倍率','Alloc','Reserved','loss0','Fwd','Bwd','Opt'],
        data.arms.map(a=>[a.label,`<b>${fmt(a.total_ms)}</b>`,fmt(a.speedup,3)+'×',fmt(a.alloc_gib),fmt(a.reserved_gib),fmt(a.loss0,6),fmt(a.fwd_ms),fmt(a.bwd_ms),fmt(a.opt_ms)]));
    }
    const inference = A.infer_50step, roof=A.roofline_2c;
    table('table-infer','50 步推理 · 时间 s，显存 GiB',['实现','总时间','倍率','显存','DiT','VAE','其他','Causal'],
      inference.configs.map(c=>[c.label,fmt(c.total_e2e_s),fmt(c.speedup_e2e)+'×',fmt(c.peak_vram_gib),fmt(c.dit_s),fmt(c.vae_s),fmt(c.other_s),fmt(c.causal_s)]));
    table('table-distill','单周期蒸馏 · 时间 s，显存 GiB',['档位','总时间','倍率','Alloc','Reserved','生成','评分','学生'],
      A.distill_b3.arms.map(c=>[c.label,fmt(c.cycle_s,1),fmt(c.speedup,3)+'×',fmt(c.alloc_gib),fmt(c.reserved_gib),fmt(c.critic_rollout_s,1),fmt(c.critic_score_s,1),fmt(c.student_s,1)]));
    table('table-eval','冻结 eval_all · 原始分数与变化方向',['指标','v47 复测','Tier B 优化','2B 零样本','2B 报告差值','Tier B 报告差值','atol'],
      inference.eval_all_7metrics.map((m,i)=>{
        const k = [4,5,5,3,3,3,3][i];
        const delta=n=>(n>0?'+':'')+n+(m.unit==='%'?' pp':'');
        return [m.metric+' '+m.unit+(m.higher_better?' ↑':' ↓'),fmt(m.v47_ref,k),fmt(m.tierb_opt,k),
          m.highlight?`<b class="red">${fmt(m.t2b_fp32_rope,k)}</b>`:fmt(m.t2b_fp32_rope,k),delta(m.delta_2b),delta(m.delta_tierb),m.atol];
      }));
    table('table-kernels','单层稀疏注意力 · 时长 ms',['形状','Flex 基线','1D Flex','Triton 64','加速','TFLOPS'],
      roof.kernel_comparison.map(x=>[x.cfg,fmt(x.base_flex_ms),fmt(x.unit1d_flex_ms),fmt(x.triton_64_ms),fmt(x.speedup_vs_base)+'×',fmt(x.triton_tflops,1)]));
    table('table-cross','30 层动作交叉注意力 · ms',['形状','SDPA','Flex','Triton'],roof.action_cross_ms_30l.map(x=>[x.cfg,x.sdpa_ms,x.flex_ms,x.triton_ms]));

    const a=B.track_3a,b=B.track_3b,c=B.track_3c, arms=b.part_b_arms;
    table('table-split','按整场比赛划分',['清单','行数','回合','独立比赛','出生点','出生后','SHA-256 前缀'],['val90r','val60r'].map(id=>{
      const v=a[id]; return [id,v.rows,v.rounds,v.matches,v.spawn,v.post_spawn,`<code>${v.sha256}</code>`];
    }));
    table('table-checks','Stage B 封存时的安装与复现检查',['项目','当时状态','当时证据'],a.acceptance_scorecard.map(r=>[r.check,tag(r.status),r.evidence]),true);
    table('table-gate','动态遮挡门控 · 区间仅适用于该局分析',['模型','AUROC ↑','95% CI','相对位姿基线','ECE ↓','分层 AUROC'],
      b.part_a_gate.models.map(m=>[m.label,fmt(m.auroc,5),m.ci_lo?`[${fmt(m.ci_lo,5)}, ${fmt(m.ci_hi,5)}]`:'—',fmt(m.gain,5),fmt(m.ece,5),m.per_layer?.map(x=>fmt(x,4)).join(' / ')||'—']));
    table('table-tap','相机贡献 · 逐层观测',['层','A 队 0','A 队 1','A 最大 ρ','A 最小 κ','交换 队 0','交换 队 1','A 超 1%'],
      b.cam_qk_tap.layers.map(x=>['L'+x.layer,...[x.t0_rho_a,x.t1_rho_a,x.max_rho_a,x.min_kappa_a,x.t0_rho_swap,x.t1_rho_swap].map(n=>fmt(n,5)),x.gt_1pct_count]));
    table('table-arms','几何评测 · RotErr 单位为 rad (42f sum)',['实验臂','SfM 有效','共同有效 rad','最差填补 rad','TransErr','CamMC','GeoKPM %'],
      arms.map(r=>[r.label,`${fmt(r.sfm_valid_pct)}% (${r.sfm_valid_n}/60)`,...[r.roterr_common_rad,r.roterr_worst_rad,r.transerr_common,r.cammc_common].map(x=>fmt(x,3)),fmt(r.geokpm_all)]));
    table('table-visual','闭环生成与干净历史对照',['臂','PSNR dB ↑','LPIPS ↓','FVD ↓','动作平衡准确率 %','TF MSE ↓'],arms.slice(1).map(r=>[r.id,fmt(r.psnr,3),fmt(r.lpips,4),fmt(r.fvd),fmt(r.action_bal),fmt(r.tf_mse,6)]));
    table('table-periods','共视 GeoKPM · %',['臂',...b.period_labels],arms.map(r=>[r.id,...r.periods.map(v=>fmt(v))]));
    table('table-extra','附加干预与基线 A 的差异',['干预','TF MSE','Δ MSE'],b.tf_extra.map(r=>[r.cond,fmt(r.mse,6),r.delta]));
    table('table-fov','UE5 · GeoKPM 与 IDM 为百分数，斜纹表示无效',['测试单元','Geo 73.74°','Geo 57.62°','PSNR dB','LPIPS','LPIPS 漂移','IDM 原始','IDM 平衡'],
      c.pod1_ue5.cells.map(x=>[x.label,...[x.geokpm_73,x.geokpm_57].map(n=>x.cal_valid?fmt(n):`<span class="invalid">${fmt(n)} 无效</span>`),fmt(x.psnr),fmt(x.lpips,4),fmt(x.drift_lpips,4),fmt(x.idm_raw),fmt(x.idm_bal)]));
    table('table-n4','分段比较 · f1..164 → f165..320',['臂','时间 s','TF MSE','LPIPS ↓','漂移','PSNR dB','GeoKPM %','动作 %'],
      c.pod2_n4.arms.map(x=>[x.label,fmt(x.wall_s,0),fmt(x.tf_mse,5),fmt(x.c1_lpips,4)+' → '+fmt(x.c2_lpips,4),'+'+fmt(x.lpips_drift,4),...['psnr','geokpm','action'].map(k=>fmt(x['c1_'+k])+' → '+fmt(x['c2_'+k]))]));
    $('hardware').textContent=D.meta.hardware;
    $('contract-list').innerHTML=D.audits.contracts.map(x=>`<div class="panel">${tag(x.status)}<h4>${x.name}</h4><b>${x.metric}</b><p>${x.detail}</p></div>`).join('');
    table('ledger','封存历史',['提交','范围','改动'],D.audits.commit_ledger.map(x=>[`<code>${x.sha}</code>`,`<span class="tag">${x.scope}</span>`,x.summary]),true);
    table('origins','来源记录 · 相对路径与结果报告指纹',['模型','负责范围','核验内容或设计费用','状态','产物'],D.audits.model_provenance.map(x=>[
      x.model,x.role,esc(x.scope)+(x.report?`<br>SHA-256 <code>${esc(x.sha256_prefix)}…</code>`:''),
      tag(x.verdict),[x.artifact,x.report].filter(Boolean).map(f=>`<code>${esc(f)}</code>`).join('<br>')
    ]),true);
  }

  const kpiTargets=['train4','train10','inference','c1','dual-fov','c2','c3','c4a','c4b'];
  const summaryTargets=['train4','train4','train10','roofline','inference','warning','distillation','b3a','b3b','b3c',...C.map(t=>t.id.toLowerCase())];
  function overview() {
    $('kpis').innerHTML = D.overview.hero_kpis.map((x,i)=>{
      const color = ['blue','violet','green','teal','violet','rose','green','amber','blue'][i];
      const name = ['cpu','users','bolt','check','target','alert','gauge','layers','users'][i];
      return `<a class="panel kpi" style="--accent:var(--${color})" href="#${kpiTargets[i]}" title="${esc(x.detail)}">
        <div><span>${icon(name)}</span><div><small>${esc(x.badge)}</small>${esc(x.label)}</div>${icon('go')}</div>
        <strong>${esc(x.value).replace(' / ',' <small>/</small> ')}</strong><p>${esc(x.sub)}</p></a>`;
    }).join('');
    $('timeline').innerHTML=D.overview.timeline.map((x,i)=>`<a href="#${['commits','layers','train4','ch2-stage-b','ch3-stage-c'][i]}"><b>${i===4?x.stage:x.stage.split(' (')[0]}</b><strong>${x.title}</strong><span>${x.highlights}</span></a>`).join('');

    const rows=D.overview.summary_items.map((x,i)=>({...x,target:summaryTargets[i]}));
    let filter='全部';
    const render=()=>{
      const q=$('filter-input').value.trim().toLowerCase();
      const matches=rows.filter(x=>
        (filter==='全部'||filter===x.stage||filter==='PASS'&&passed(x.verdict)||filter==='需关注'&&!passed(x.verdict))
        && Object.values(x).join(' ').toLowerCase().includes(q));
      table('master',`结论索引 · ${matches.length} 项`,['阶段','问题','结果','判定','证据边界'],matches.map(x=>[
        x.stage,`<a href="#${x.target}">${esc(x.track)} · ${esc(x.title)}</a>`,esc(x.metric),
        tag(x.verdict,C.find(t=>t.id===x.track)?.live_results.verdict_tone),esc(x.note)
      ]),true);
      if(!matches.length) $('master').insertAdjacentHTML('beforeend','<p>没有匹配项。可清空关键词或选择「全部」。</p>');
    };
    $('filters').innerHTML=['全部','Stage A','Stage B','Stage C','PASS','需关注'].map(s=>`<button>${s}</button>`).join('');
    all('button',$('filters')).forEach(b=>b.onclick=()=>{filter=b.textContent;markActive($('filters'),b);render();});
    $('filters').firstChild.click();
    $('filter-input').oninput=render;
    $('master').onclick=e=>{
      if(e.target.closest('a')||window.getSelection().toString()) return;
      e.target.closest('tbody tr')?.querySelector('a').click();
    };
  }

  function layers() {
    const names=['Tier B · 缓存与编译','2A · FSDP2 + SP=4','2C · 64×64 稀疏 FA2','2B · FP32 RoPE（可选 N2）'];
    const lessons=[
      ['把重复使用的表格印好，写完就交给后台归档。','每一步都重新确定哪些位置可见，存档时显卡还要等待磁盘。','缓存不变的掩码，异步保存同一组权重，不改可见关系。'],
      ['四位读者各拿四分之一卷书，按主题交换笔记后，每人负责几个主题的全卷。','每张卡都存完整模型和长序列，中间结果太多。','切分和交换只改变数据放在哪张卡。注意力仍能读到原本可见的所有位置。'],
      ['把大印章换成小印章，避开页边的空白格。','稀疏边界切过大块时，许多被屏蔽位置仍占用乘法。','同一掩码下只跳过整块无效区域，块内仍按掩码判断。分块在线累积 softmax，浮点归约次序可能改变。'],
      ['两轮计算一次完成，省去抄写中间答案。','高精度旋转与归一化分开执行，产生额外读写和中间张量。','C2 已核查融合实现，原有 BF16 转换顺序保留。FP64 降到 FP32 后，适配仍未通过全部上线检查。WAN_FP32_ROPE=0 默认关闭。']
    ];
    const nav=$('layers-nav');
    nav.innerHTML=names.map((s,i)=>`<button><small>Layer ${i}</small>${s}${icon('right')}</button>`).join('');
    all('button',nav).forEach((btn,i)=>btn.onclick=()=>{
      markActive(nav,btn);
      const a=A.architecture_stack[i], [idea,why,how]=lessons[i];
      $('layer-detail').innerHTML=`<div class="intuition"><strong>通俗类比</strong>${idea}</div><h4>解决什么瓶颈</h4><p>${why}${a.mechanism}</p><h4>${i===3?'为何存在 N2 差异':'为什么保持数学等价'}</h4><p>${how}</p><div class="flags-list">${a.flags.split(' · ').map(x=>`<code>${x}</code>`).join('')}</div><p><b>${a.impact}</b></p><span class="hint">组合实测与单算子收益不能相加。未单列的显存或耗时不做估算。</span>`;
    });
    nav.firstChild.click();
  }

  function presets() {
    const nav=$('preset-nav'), variants=$('preset-variants'), flags=$('flags');
    const names=['P4 无损训练 1.370×','P10 无损训练 1.238×','全栈 +2B 1.465× / 1.368×','50 步推理 1.76×','低显存蒸馏 1.492×'];
    nav.innerHTML=names.map(x=>`<button>${x}</button>`).join('');
    let preset=0, variant=0, defaultScript='';
    function output(initial=false) {
      const lines=all('[data-flag]',flags).filter(x=>x.querySelector('input').checked).map(x=>
        `export ${x.dataset.flag}=${x.querySelector('select,output').value}`);
      const command=lines.join('\n');
      if(initial) defaultScript=command;
      $('bash').textContent=command;
      $('copy').disabled=!command;
      $('copy-status').textContent='';
      const warn=lines.includes('export WAN_FP32_ROPE=1')?' · 2B 已开启，零样本 GeoKPM −2.38 pp（CAND_TOL_WARN）':'';
      let summary = A.env_presets[preset].summary;
      if(preset===1 && variant)summary='8× H20-3e · P10 低显存 c30/s0 · 58,745.50 ms/步 · 30.69 GiB · 1.130×';
      if(preset===2)summary=variant?'P10 全栈 c22/s22 · 48,533.54 ms/步 · 115.00 GiB · 1.368×':'P4 全栈 c0/s0 · 17,145.69 ms/步 · 109.65 GiB · 1.465×';
      if(command!==defaultScript)summary='自定义组合 · 实测数据仅适用于原始预设';
      $('preset-info').textContent=summary+warn;
      $('preset-info').classList.toggle('red',!!warn);
    }
    function render(i,v=0) {
      preset=i; variant=v;
      markActive(nav,nav.children[i]);
      const env={...A.env_presets[i].env};
      const modes=i===1?['最快无损 · c26/s22','低显存 · c30/s0']:i===2?['P4 · c0/s0','P10 · c22/s22']:[];
      variants.innerHTML=modes.map((s,j)=>`<button class="btn ${v===j?'active':''}" aria-pressed="${v===j}">${s}</button>`).join('');
      all('button',variants).forEach((b,j)=>b.onclick=()=>render(i,j));
      if(v){env.WAN_CKPT_BLOCKS=i===1?'30':'22'; env.WAN_SAC_ATTN=i===1?'0':'22';}
      flags.innerHTML=Object.entries(env).map(([k,val])=>{
        const opts=k==='WAN_CKPT_BLOCKS'?['0','22','26','30']:k==='WAN_SAC_ATTN'?['0','22']:k==='WAN_HIER_INFER_KERNEL'?['paged_plan','sdpa']:k==='WAN_ULYSSES_SP'?['1','4']:['0','1'].includes(val)?['0','1']:null;
        const field=opts?`<select aria-label="${k} 的值">${opts.map(x=>`<option${x===val?' selected':''}>${x}</option>`).join('')}</select>`:`<output>${val}</output>`;
        return `<div data-flag="${k}" title="${esc(A.env_help[k])}"><label><input type="checkbox" checked aria-label="导出 ${k}"><span>${k}</span></label>${field}</div>`;
      }).join('');
      $('flag-hint').textContent='指向或聚焦变量，查看它的作用。';
      output(true);
    }
    const hint=e=>{const l=e.target.closest('[data-flag]');if(l)$('flag-hint').textContent=l.title;};
    flags.onfocusin=flags.onpointerover=hint;
    flags.onchange=()=>output();
    all('button',nav).forEach((b,i)=>b.onclick=()=>render(i));
    $('reset').onclick=()=>render(preset,variant);
    $('copy').onclick=async()=>{
      const content=$('bash').textContent;
      let ok=false;
      try{await navigator.clipboard.writeText(content);ok=true;}catch{
        const sel=window.getSelection(),range=document.createRange();
        range.selectNodeContents($('bash'));sel.removeAllRanges();sel.addRange(range);
        try{ok=document.execCommand('copy');}catch{}
        if(ok)sel.removeAllRanges();
      }
      $('copy-status').textContent=ok?'✓ 已复制 Bash 环境变量':'已选中命令，请按 Ctrl+C 或 ⌘C 复制。';
    };
    render(0);
    return render;
  }

  // Keep the reading order identical for mouse, touch and keyboard navigation.
  const list = items => `<ul>${items.map(s=>`<li>${plain(s)}</li>`).join('')}</ul>`;
  function live(results) {
    const {verdict,verdict_tone,headline_cn,plain_takeaway,metrics}=results;
    return `<div class="panel measurements" aria-label="H20-3e 实测结论">
      <div class="result-heading">${tag(verdict,verdict_tone)}<h3>${esc(headline_cn)}</h3></div>
      <p>${plain(plain_takeaway)}</p>
      <div class="metric-grid">${metrics.map(m=>`<div>
        <span>${plain(m.label)}</span><strong>${plain(m.value)}</strong><p>${plain(m.detail)}</p>
      </div>`).join('')}</div>
    </div>`;
  }
  function evidence(id,{tables,caveats,provenance}) {
    return `<aside class="warning"><strong>这些结果能说明什么，哪里还不确定？</strong>${list(caveats)}</aside>
      <h3>实测明细与统计口径</h3>
      <p class="hint">pp 表示百分点。95% CI 是置信区间。差值区间跨过 0 时，数据仍允许相反方向的变化。配对差值沿用报告读数，不能直接用两列舍入后的均值相减来复原。</p>
      <div class="result-tables">${tables.map((t,i)=>`<details class="deep-dive" id="${id}-table-${i+1}">
        <summary><span>${String(i+1).padStart(2,'0')}</span>${esc(t.title)}</summary>
        ${tableHTML(t.title,t.headers.map(plain),t.rows.map(row=>row.map(plain)))}
        ${t.note?`<p>${plain(t.note)}</p>`:''}
      </details>`).join('')}</div>
      <details class="deep-dive" id="${id}-record"><summary>执行记录与完整性核验</summary>
        ${list(provenance.execution)}
        <p><code>${esc(provenance.artifact)}</code> · SHA-256 <code>${esc(provenance.sha256_prefix)}…</code>　<a href="#provenance">查阅审计记录 →</a></p>
      </details>`;
  }
  const experiments=[
    ['val90r 基线','相机 R_FAIL','b3a','旧考卷有一场比赛与训练集重合。换一批新比赛后，还要检查两次用同一把尺子打分，结果相差多大。','相机验收同时要求接近历史成绩和两次重跑足够一致。H1–H3 都在 5% 内，但两个新结果的平移误差相差 3.102%，超过 3.00% 的门槛，旧集验收保持未关闭。'],
    ['FP32 RoPE','ship_fp32=False','warning','把计算精度调低，模型跑得更快。先让它在新精度下练习，再看不同视角能否重新对齐。','两套评测各跑三个微调单元和两个零样本单元，有意省略 A@32。B@32 与 A@64 的比较同时改变训练和评测精度，不能据此分离全部交互效应。上线还要求 first100 回合均值至少为 -1.19 pp。实测 -2.4206 pp，继续默认 WAN_FP32_ROPE=0。'],
    ['少步蒸馏','4 步 9.90×–19.80×','distillation','教师反复修图 50 次，学生只改 4 或 8 次。让两位学生用相同的步数生成，才能看清训练本身带来的画质变化。','H1–H3 检验四步学生相对三个四步对照的感知差异。要判断与教师的差距能否接受，还需通过独立的非劣检验。H4 区间上界超出门槛，H5 受参考路径限制。'],
    ['暖启动记忆','18/18 γ 解冻停机','cold','把几乎关死的写入门打开，再检查模型读到了多少信息。读数如果落在随机波动范围里，就很难说记忆起了作用。','先通过激活检查，才会检验第二段 LPIPS 是否下降，以及把记忆输出清零后收益是否消失。重试后读出仍未越过噪声底，实验停在第 20 步。'],
    ['十人共现','NO_EFFECT · 剂量受限','b3b','十个编号都见过，但同时处理十人的经验可能不足。安排四人组也加练同样步数，才能看出多练一会儿的影响。','两项主终点都要跨过预设门槛，并同时胜过零样本和四人对照。给定真实历史时误差持续下降，提供了训练量可能不足的线索。实际闭环生成没有通过两项主检验。']
  ];
  function selectC(i) {
    markActive($('tracks-c'),$('tracks-c').children[i]);
    all('.design').forEach((s,j)=>s.hidden=i!==j);
  }
  function stageC() {
    const buttons=$('tracks-c');
    buttons.innerHTML=C.map((t,i)=>`<button aria-controls="${t.id.toLowerCase()}">
      <b>${t.id} · ${experiments[i][0]}</b>${tag(experiments[i][1],t.live_results.verdict_tone)}
    </button>`).join('');
    all('.design').forEach((s,i)=>{
      const t=C[i], [, ,ref,reason,decision]=experiments[i];
      buttons.children[i].onclick=()=>{
        selectC(i);
        history.replaceState(null,'','#'+s.id);
        pageProgress();
      };
      s.querySelector('.design-info').innerHTML=`<p class="eyebrow">${esc(t.id)} / ${esc(t.status)}</p>
        <h2>${esc(t.title)}</h2>${live(t.live_results)}`;
      s.querySelector('.decision').innerHTML=`${evidence(s.id,t.live_results)}
        <details class="deep-dive method" id="${s.id}-method"><summary>Phase 0 设计、对照组与判据</summary>
          <p class="hint">原始预算 ${esc(t.budget_min)}。实际用时与停止条件见执行记录。</p>
          <h3>为什么要做这个实验？</h3><div class="intuition">${reason} <a href="#${ref}">回看证据 →</a></div>
          <p>${plain(t.core_question)}</p>
          ${i===2?'<p>预热时先模仿教师沿常微分方程（ODE）走过的去噪路径。接着用 <button class="term-link" data-term="distill">DMD2</button> 让学生逼近教师的输出分布，每更新学生一次，先更新判别器三次。</p>':''}
          <h3>对照组怎么设计？</h3><ol class="protocol">${t.key_design.map(x=>`<li>${plain(x)}</li>`).join('')}</ol>
          <h3>什么结果算证实或证伪？</h3><p>${decision}</p>
        </details>
        <nav class="track-links" aria-label="${t.id} 轨道切换">${[i-1,i+1].map(j=>C[j]?`<a href="#${C[j].id.toLowerCase()}">${j<i?'← ':''}${C[j].id} · ${experiments[j][0]}${j>i?' →':''}</a>`:'<span></span>').join('')}</nav>`;
    });
    selectC(0);
  }

  const chapters=all('main article'), tabs=all('#tabs a');
  function selectB(id){
    markActive($('tracks-b'),all('button',$('tracks-b')).find(b=>b.dataset.b===id));
    all('.track').forEach(s=>s.hidden=id!=='all'&&id!==s.id);
  }
  function pageProgress(){
    const max=document.documentElement.scrollHeight-innerHeight;
    $('progress').style.transform=`scaleX(${max?scrollY/max:0})`;
  }
  function revealTab(){
    const nav=$('tabs'), active=nav.querySelector('[aria-current]');
    nav.scrollLeft=active.offsetLeft-nav.offsetLeft-10;
  }
  function route() {
    const target=$(location.hash.slice(1));
    const chapter=target?.closest('article')||chapters[0], i=chapters.indexOf(chapter);
    chapters.forEach((c,j)=>{
      c.hidden=j!==i;
      if(i===j) tabs[j].setAttribute('aria-current','page');
      else tabs[j].removeAttribute('aria-current');
    });
    document.title=`${tabs[i].textContent} · Multics 深度交互解读`;
    revealTab();
    const b=target?.closest('.track'), c=target?.closest('.design');
    if(i===2)selectB(b?.id||'all');
    if(i===3)selectC(c?all('.design').indexOf(c):0);
    if(['inference','distillation','warning'].includes(target?.id)){
      window.MULTICS_CHARTS.select('infer',['inference','distillation','warning'].indexOf(target.id));
    }
    if(target?.closest('details')) target.closest('details').open=true;
    const pageLink=(j,prev)=>tabs[j]?`<a href="${tabs[j].hash}">${prev?icon('left'):''}<span><small>${prev?'上一章':'下一章'}</small>${tabs[j].textContent}</span>${prev?'':icon('right')}</a>`:'<span></span>';
    $('pager').innerHTML=pageLink(i-1,true)+pageLink(i+1,false);
    if(!target||target===chapter||target===$('main')) window.scrollTo(0,0);
    else target.scrollIntoView({block:'start'});
    pageProgress();
  }
  function visit(hash) { if(hash===location.hash)route();else location.hash=hash; }
  function controls(){
    const html=document.documentElement;
    $('theme').onclick=()=>{
      const dark=html.dataset.theme!=='dark';
      html.dataset.theme=dark?'dark':'light';
      $('theme').innerHTML=icon(dark?'sun':'moon');
      $('theme').title=dark?'浅色':'深色';
      $('theme').setAttribute('aria-label',$('theme').title);
    };
    all('button',$('depth')).forEach(b=>b.onclick=()=>{
      const block=[...all('article:not([hidden]) section:not([hidden])')].reverse().find(s=>s.getBoundingClientRect().top<170);
      const y=block?.getBoundingClientRect().top;
      html.dataset.depth=b.dataset.depth;
      markActive($('depth'),b);
      all('details.deep-dive').forEach(d=>d.open=b.dataset.depth==='expert');
      if(block)scrollBy(0,block.getBoundingClientRect().top-y);
      pageProgress();
    });
    all('button',$('tracks-b')).forEach(b=>b.onclick=()=>{
      selectB(b.dataset.b);
      history.replaceState(null,'','#'+(b.dataset.b==='all'?'ch2-stage-b':b.dataset.b));
    });
    selectB('all');
    $('to-top').onclick=()=>window.scrollTo(0,0);
    addEventListener('hashchange',route);
    document.addEventListener('click',e=>{
      const link=e.target.closest('a');
      if(link&&link.hash===location.hash&&!e.ctrlKey&&!e.metaKey){e.preventDefault();route();}
    });
    addEventListener('scroll',pageProgress,{passive:true});
    new ResizeObserver(()=>{
      html.style.setProperty('--offset',`${$('header').offsetHeight+20}px`);
      revealTab();
      pageProgress();
    }).observe($('header'));
    html.style.setProperty('--offset',`${$('header').offsetHeight+20}px`);
  }

  function dialogs(choosePreset) {
    const drawer=$('dictionary'), modal=$('search'), query=$('query'), results=$('results');
    all('dialog').forEach(d=>{
      d.querySelector('.close').onclick=()=>d.close();
      d.onclick=e=>{
        const r=d.getBoundingClientRect();
        if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();
      };
    });
    const dict=Object.entries(D.glossary);
    function terms(key){
      const q=$('dict-search').value.trim().toLowerCase();
      const named=dict.filter(([id,d])=>(id+' '+d.name).toLowerCase().includes(q));
      const options=named.length?named:dict.filter(([,d])=>Object.values(d).join(' ').toLowerCase().includes(q));
      $('terms').innerHTML=options.map(([id,d])=>`<details ${id===key||options.length===1?'open':''}><summary>${esc(d.name)}</summary>
        <div class="intuition">${esc(d.intuition)}</div><p>${esc(d.detail)}</p><p><b>在 Multics 中</b>　${esc(d.role)}</p></details>`).join('')||'<p>没有找到相关术语。</p>';
      $('terms').scrollTop=0;
      if(key)$('terms').querySelector('[open]')?.scrollIntoView({block:'nearest'});
    }
    function dictionary(key){
      $('dict-search').value='';
      drawer.showModal();terms(key);
      if(key)$('terms').querySelector('[open] summary')?.focus({preventScroll:true});
      else $('dict-search').focus();
    }
    $('dict-btn').onclick=()=>dictionary();
    $('dict-search').oninput=()=>terms();
    document.addEventListener('click',e=>{const b=e.target.closest('[data-term]');if(b)dictionary(b.dataset.term);});

    const items=[];
    function add(title,category,body,fn) {
      items.push({title,category,fn,index:(title+' '+category+' '+body).toLowerCase()});
    }
    tabs.forEach(t=>add(t.textContent,'章节','',()=>visit(t.hash)));
    dict.forEach(([id,d])=>add(d.name,'术语',id+' '+d.role,()=>dictionary(id)));
    Object.entries(A.env_help).forEach(([k,desc])=>{
      const i=A.env_presets.findIndex(p=>k in p.env);
      add(k,'环境变量',desc,()=>{
        if(i<0){$('layers-nav').children[1].click();visit('#layers');return;}
        choosePreset(i);
        const reveal=()=>{
          const flag=$('flags').querySelector(`[data-flag="${k}"] input`);
          flag.focus({preventScroll:true});
          flag.scrollIntoView({block:'nearest'});
        };
        if(location.hash==='#presets'){route();reveal();}
        else {addEventListener('hashchange',reveal,{once:true});visit('#presets');}
      });
    });
    D.overview.summary_items.forEach((x,i)=>add(`${x.track} · ${x.title} · ${x.metric}`,'结论',Object.values(x).join(' '),()=>visit('#'+summaryTargets[i])));
    C.forEach(t=>{
      const id=t.id.toLowerCase(), r=t.live_results;
      add(t.title,'五轨实测',[t.subtitle,t.status,r.verdict,r.headline_cn,r.plain_takeaway,...r.caveats,JSON.stringify(r.metrics)].join(' '),()=>visit('#'+id));
      r.tables.forEach((table,i)=>add(t.id+' · '+table.title,'统计明细',JSON.stringify(table),()=>visit('#'+id+'-table-'+(i+1))));
      add(t.id+' · 执行记录与完整性核验','核验记录',JSON.stringify(r.provenance),()=>visit('#'+id+'-record'));
      add(t.title+' · Phase 0','实验设计',t.core_question+' '+t.key_design.join(' '),()=>visit('#'+id+'-method'));
    });
    all('article section[id], article h4[id]').forEach(s=>{
      const title=s.matches('h4')?s.textContent:s.querySelector('h2')?.textContent;
      if(title&&!s.matches('.design,.hero,#conclusions')) add(title,'正文与指标',s.textContent,()=>visit('#'+s.id));
    });
    A.infer_50step.eval_all_7metrics.forEach(m=>add(`${m.metric} · ${m.v47_ref} → ${m.t2b_fp32_rope}`,'评测指标',m.unit,()=>visit('#warning')));
    let shown=[],active=0;
    function pick(i) {
      if(!shown[i])return;
      modal.close();shown[i].fn();
    }
    function updateSelection(i,scroll){
      active=i;
      all('button',results).forEach((b,j)=>b.classList.toggle('selected',j===active));
      if(scroll)results.children[active]?.scrollIntoView({block:'nearest'});
    }
    function find(){
      const q=query.value.trim().toLowerCase(),parts=q.split(/\s+/);
      const rank=x=>x.title.toLowerCase().startsWith(q)?0:x.title.toLowerCase().includes(q)?1:2;
      shown=q?items.filter(x=>parts.every(part=>x.index.includes(part))).sort((a,b)=>rank(a)-rank(b)):items.slice(0,5);
      results.innerHTML=shown.map(x=>`<button><small>${x.category}</small><span>${esc(x.title)}</span>${icon('right')}</button>`).join('')||'<p>没有匹配项。试试 GeoKPM、P10 或 WAN_。</p>';
      all('button',results).forEach((b,j)=>b.onclick=()=>pick(j));
      results.scrollTop=0;updateSelection(0,false);
    }
    function openSearch(){
      if(drawer.open)drawer.close();
      if(!modal.open)modal.showModal();
      query.value='';find();query.focus();
    }
    $('search-btn').onclick=openSearch;query.oninput=find;
    document.addEventListener('keydown',e=>{
      if(e.isComposing)return;
      if((e.key==='/'&&!e.target.matches('input,textarea,select,[contenteditable]'))||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){
        e.preventDefault(); openSearch();
      }else if(modal.open&&e.target===query&&shown.length){
        if(e.key==='Enter'){e.preventDefault();pick(active);}
        if(['ArrowDown','ArrowUp'].includes(e.key)){
          e.preventDefault();updateSelection((active+(e.key==='ArrowDown'?1:-1)+shown.length)%shown.length,true);
        }
      }
    });
  }

  // Orthographic illustration. Distance and field-of-view here are purely schematic.
  function city() {
    const pt=(x,y,z=0)=>[340+x-y,205+.49*(x+y)-z];
    const face=(points,paint='roof',attrs='')=>`<polygon points="${points.map(p=>pt(...p)).join(' ')}" fill="var(--${paint})" ${attrs}/>`;
    const line=(a,b,style='')=>`<path d="M${pt(...a)} L${pt(...b)}" fill="none" ${style}/>`;
    const slab=(x,y,z,w,d,h,colors=['wall','shade','roof'])=>
      face([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],colors[0])+
      face([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],colors[1])+
      face([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],colors[2]);
    const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
    const grid=seq(33,i=>{
      const v=i*22-352;
      return line([-352,v],[352,v])+line([v,-352],[v,352]);
    });
    const cross=seq(7,i=>seq(7,j=>{const [x,y]=pt(i*88-264,j*88-264);return `<path d="M${x-3} ${y}h6m-3 -3v6"/>`;}));
    const shadow=(x,y,w,d,dx=19,dy=10)=>face([[x,y+d],[x+w,y+d],[x+w,y],[x+w+dx,y+dy],[x+w+dx,y+d+dy],[x+dx,y+d+dy]],'shadow','stroke="none"');
    const trim=(x,y,w,d,h)=>slab(x-2,y-2,h,w+4,d+4,3)+slab(x-3,y-3,h+3,w+6,d+6,2)+
      face([[x+2,y+2,h+5],[x+w-2,y+2,h+5],[x+w-2,y+d-2,h+5],[x+2,y+d-2,h+5]],'wall');
    function windowPane(x,y,z,w,h,side=false){
      const a=[x,y,z], b=[x+(side?0:w),y+(side?w:0),z];
      const up=p=>[p[0],p[1],p[2]+h];
      const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2,z];
      return face([a,b,up(b),up(a)],'glass')+line(mid,up(mid),'stroke="var(--wall)"')+
        line([x,y,z+h*.66],[b[0],b[1],z+h*.66],'stroke="var(--wall)"')+
        slab(x-(side?0:1),y-(side?1:0),z-2,side?2:w+2,side?w+2:2,2);
    }
    const arch=(x,y,w,h)=>{
      const r=w/2,u=h-r;
      const a=pt(x,y,0);
      const path=`M${a}v${-u}c0 ${-r*1.33} ${w} ${w*.49-r*1.33} ${w} ${w*.49}v${u}`;
      return `<path d="${path}" fill="var(--glass)"/><path d="${path}" fill="none" stroke="var(--roof)" stroke-width="4"/>
        <path d="M${a[0]+2} ${a[1]}l${w*.22} ${-w*.1} V${a[1]-u-r*.68}" stroke="var(--shade)" fill="none" stroke-width="3"/>`+
        line([x,y,u],[x+w,y,u])+line([x+w/2,y,0],[x+w/2,y,h-5])+
        slab(x-4,y,u,8,2,3)+slab(x+w-4,y,u,8,2,3);
    };
    const crate=(x,y,z=0,w=18)=>slab(x,y,z,w,w,w,['wall','shade','roof'])+
      line([x+2,y+w,z+2],[x+w-2,y+w,z+w-2])+line([x+2,y+w,z+w-2],[x+w-2,y+w,z+2])+
      line([x+w,y+2,z+2],[x+w,y+w-2,z+w-2])+line([x,y,z+w],[x+w,y+w,z+w]);
    let town=slab(-138,-116,-9,276,232,9)+face([[-138,-116],[138,-116],[138,116],[-138,116]],'plaza');
    town+=`<g opacity=".24" stroke-width=".55">${seq(15,i=>line([-138+i*19.7,-116],[-138+i*19.7,116]))+seq(13,i=>line([-138,-116+i*19.33],[138,-116+i*19.33]))}</g>`;
    // Far parapet, bridge and a tower with recessed windows.
    town+=shadow(-126,-92,234,64,35,22)+slab(-128,-100,0,236,16,15);
    town+=slab(-75,-84,0,139,28,58)+trim(-75,-84,139,28,58)+
      seq(3,i=>arch(-66+i*42,-55,31,44))+
      slab(-74,-55,48,139,1,2);
    town+=slab(48,-105,0,53,58,94)+trim(48,-105,53,58,94)+
      slab(47,-106,54,55,60,3)+slab(47,-106,86,55,60,2)+
      seq(3,i=>windowPane(55+i*15,-47,65,8,15)+windowPane(101,-96+i*17,65,9,15,true))+
      arch(60,-46,23,39)+slab(59,-93,99,25,24,8)+slab(58,-94,107,27,26,2)+
      line([94,-60,99],[94,-60,134],'stroke-width="1.5"')+line([88,-60,127],[100,-60,127]);
    town+=slab(-126,-88,0,56,69,76)+trim(-126,-88,56,69,76)+
      slab(-127,-89,41,58,71,2)+seq(3,i=>windowPane(-119+i*16,-19,52,9,15)+windowPane(-70,-74+i*18,52,9,15,true))+
      slab(-123,-81,81,26,31,12)+slab(-124,-82,93,28,33,2)+slab(-90,-44,81,9,9,14)+
      seq(3,i=>windowPane(-119+i*16,-19,13,9,18));
    town+=shadow(-129,-16,27,90)+slab(-129,-16,0,27,84,26)+trim(-129,-16,27,84,26)+
      seq(5,i=>slab(-129,68+i*7,0,27,7,26-5*i));
    town+=shadow(82,-42,34,72)+slab(82,-47,0,34,53,30)+trim(82,-47,34,53,30)+
      seq(7,i=>slab(82,7+i*7,0,34,7,30-4.5*i));
    town+=shadow(-77,1,33,19)+crate(-77,1)+crate(-58,1)+crate(-73,2,18)+crate(46,-22)+crate(66,-22);
    town+=shadow(-30,78,55,26)+slab(-30,78,0,55,26,13)+slab(-31,77,13,57,28,2)+crate(27,81)+crate(47,79);
    town+=seq(6,i=>line([-79+i*20,55,1],[-70+i*20,55,1],'stroke-width="2"'));
    const art=`<g mask="url(#grid-mask)" stroke="var(--grid)" stroke-width=".75">${grid}<g stroke="var(--outline)">${cross}</g></g>
      <g stroke="var(--outline)" stroke-width=".9" stroke-linejoin="round">${town}</g>`;
    const players=[[62,99,'blue'],[615,91,'teal'],[110,305,'violet'],[573,312,'orange'],[190,42,'teal'],[460,35,'violet'],[48,205,'orange'],[635,203,'blue'],[239,361,'blue'],[445,359,'teal']];
    function draw(n) {
      let rays='',bodies='';
      players.slice(0,n).forEach(([x,y,c],i)=>{
        const sign=x<340?1:-1, angle=Math.atan2(211-y,Math.abs(x-340))*180/Math.PI;
        const a=angle*Math.PI/180;
        const tx=sign*Math.cos(a),ty=Math.sin(a),nx=-ty*sign,ny=Math.cos(a);
        const from=`${x+tx*23},${y+ty*23}`;
        const edge=(w,d)=>`${340+tx*d+nx*w},${211+ty*d+ny*w}`;
        const w=n===4?52:33;
        rays+=`<g style="color:var(--${c})" fill="currentColor" stroke="currentColor">
          <path d="M${from} L${edge(-w,21)} ${edge(w,21)}Z" fill-opacity="${n===4?.11:.06}" stroke-opacity=".35"/>
          <path d="M${from} L340 211" fill="none" stroke-dasharray="5 5" stroke-width="1.65" class="sight"/></g>`;
        const outer = i===4 || i===5 || i>=8;
        const dy=outer?0:y<200?-43:43;
        bodies+=`<g transform="translate(${x},${y})" style="color:var(--${c})">
          <g transform="scale(${sign},1) rotate(${angle}) scale(${n===4?1:.77})" fill="currentColor" stroke="currentColor" stroke-linejoin="round">
            <path d="M-21-13h32v29h-32z" rx="3"/><path d="M-21-13l7-6h31l-6 6Z" fill="var(--surface)"/><path d="M-21-13l7-6h31l-6 6Z" opacity=".28"/>
            <path d="M11-13l6-6V9l-6 7Z" fill="var(--shade)"/>
            <path d="M15-6 30-15V11L15 4Z" stroke-width="2"/>
            <path d="M19-6l9-5m-44 3H5" stroke="var(--surface)" opacity=".68" stroke-width="2"/>
            <circle cx="-13" cy="7" r="2.7" fill="var(--surface)"/>
          </g>
          <text text-anchor="middle" x="${outer?-sign*45:0}" y="${dy+5}" fill="currentColor" font-size="16" font-weight="700" font-family="var(--mono)">P${i+1}</text></g>`;
      });
      $('city').setAttribute('aria-label',n+' 个视角在街心的行人处交汇');
      $('city-scene').innerHTML=`${art}${rays}${bodies}
        <g transform="translate(340 211)" fill="var(--blue)">
          <ellipse rx="26" ry="12" cy="17" opacity=".15"/>
          <ellipse rx="26" ry="12" cy="17" fill="none" stroke="var(--blue)" stroke-dasharray="4 3" stroke-width="1.6"/>
          <circle r="5.5" cy="-19" stroke="var(--surface)" stroke-width="1.5"/>
          <path d="M-4-10l-3 11 5 4 5-13M-3 1l-9 15M-3 1 5 6l4 12M-3-9l-9 4-3 8M1-9l6 7 8-3" stroke="var(--blue)" stroke-linejoin="round" stroke-linecap="round" stroke-width="4.5"/>
        </g>`;
    }
    all('button',$('city-controls')).forEach(b=>b.onclick=()=>{markActive($('city-controls'),b);draw(+b.dataset.count);});
    draw(4);
  }

  city();
  overview();
  tables();
  layers();
  stageC();
  const choosePreset=presets();
  window.MULTICS_PLAYGROUNDS.init();
  window.MULTICS_CHARTS.init();
  controls();
  dialogs(choosePreset);
  route();

})();
