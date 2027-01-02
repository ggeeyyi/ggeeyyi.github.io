/* Standalone SVG figures. All measurements come from MULTICS_DATA. */
(() => {
  'use strict';
  const charts = new Map();


  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmt = (n, digits = 2) => n.toLocaleString('en-US', {minimumFractionDigits:digits, maximumFractionDigits:digits});
  const col = c => `var(--${c})`;
  const row = (items, fn) => items.map(fn).join('');
  const note = s => `<p class="fig-note">${esc(s)}</p>`;
  const flag = s => `<div class="fig-flag">${esc(s)}</div>`;
  const unit = s => `<span class="fig-unit">${esc(s)}</span>`;
  const stats = items => `<div class="fig-stats">${row(items, ([label,value,c='ink']) => `<div><small>${esc(label)}</small><b style="color:${col(c)}">${esc(value)}</b></div>`)}</div>`;
  const title = (s, legend=[]) => `<div class="fig-heading"><strong>${esc(s)}</strong><div class="fig-key">${row(legend, ([label,c]) => `<span><i style="--key-color:${col(c)}"></i>${esc(label)}</span>`)}</div></div>`;
  const svg = (label,h,body,w=780,min=640) => `<div class="fig-scroll"><svg class="fig-svg" style="min-width:${min}px" viewBox="0 0 ${w} ${h}" role="group" aria-label="${esc(label)}">${body}</svg></div>`;
  const text = (x,y,s,c='muted',anchor='start',weight=500,size=14) => `<text x="${x}" y="${y}" fill="${col(c)}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" dominant-baseline="middle">${esc(s)}</text>`;
  const center = (x,y,s,c='ink',weight=650,size=15) => text(x,y,s,c,'middle',weight,size);
  const rect = (x,y,w,h,c='soft',r=4,opacity=1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${col(c)}" opacity="${opacity}"/>`;
  const hit = (x,y,w,h) => `<rect class="fig-hit" x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="transparent"/>`;
  const line = (x,y,x2,y2,c='line',width=1,dash='') => `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${col(c)}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
  const path = (points,c='blue',width=2.5,dash='',opacity=1) => `<polyline points="${points.join(' ')}" stroke="${col(c)}" stroke-width="${width}" opacity="${opacity}" fill="none" stroke-linejoin="round" stroke-dasharray="${dash}"/>`;
  const dot = (x,y,c='blue',r=5) => `<circle class="fig-dot" cx="${x}" cy="${y}" r="${r}" fill="${col(c)}" stroke="${col('surface')}" stroke-width="1.5"/>`;
  const mark = (tip,body) => `<g role="img" data-chart-tip="${esc(tip)}" aria-label="${esc(tip)}" tabindex="0">${body}</g>`;
  const badge = (x,y,w,h,label,sub,c='blue',tip=label+' · '+sub) => mark(tip,
    rect(x,y,w,h,c,9,.085) + rect(x,y,4,h,c,2) + center(x+w/2,y+h/2-10,label,c) + center(x+w/2,y+h/2+12,sub,'ink',500,13.5));
  const arrow = (x,y,x2,y2,c='muted') => {
    const a = Math.atan2(y2-y, x2-x);
    return line(x,y,x2,y2,c,1.5) + [-.55,.55].map(d => line(x2,y2,x2-7*Math.cos(a+d),y2-7*Math.sin(a+d),c,1.5)).join('');
  };

  function installTooltip() {
    const tip = document.createElement('div');
    tip.className = 'chart chart-tip';
    tip.hidden = true;
    tip.setAttribute('role','tooltip');
    document.body.appendChild(tip);
    let current;
    const hide = () => { tip.hidden = true; current = null; };
    const show = e => {
      const target = e.target.closest?.('[data-chart-tip]');
      if (!target) { if (current) hide(); return; }
      if (current !== target) {
        tip.textContent = target.dataset.chartTip;
        tip.hidden = false;
        current = target;
      }
      const keyboard = e.type === 'focusin';
      const box = keyboard && target.getBoundingClientRect();
      const x = keyboard ? box.x + box.width/2 : e.clientX;
      const y = keyboard ? box.bottom : e.clientY;
      const top = y + 16 + tip.offsetHeight < innerHeight ? y + 16 : y - tip.offsetHeight - 14;
      tip.style.left = Math.max(8,Math.min(x+12,innerWidth-tip.offsetWidth-8))+'px';
      tip.style.top = Math.max(8,top)+'px';
    };
    for (const event of ['pointermove','pointerdown','focusin']) document.addEventListener(event, show);
    document.addEventListener('pointerout', e => { if (!e.relatedTarget || (current && !current.contains(e.relatedTarget))) hide(); });
    document.addEventListener('focusout', hide);
    document.addEventListener('scroll', hide, true);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  }

  // Each chart has local button state. Repaint only the figure to retain keyboard focus.
  function mount(name,groups,render) {
    const root = document.getElementById('chart-'+name);
    if (!root) throw new Error('未找到图表容器 chart-'+name);
    root.classList.add('chart');
    const selected = groups.map(g => g[2] || 0);
    root.innerHTML = row(groups, ([label,opts],i) =>
      `<div class="fig-tools"><span class="fig-label">${esc(label)}</span><div class="seg" role="group" aria-label="${esc(label)}">${row(opts,(s,j) =>
      `<button type="button" data-fig-group="${i}" data-fig-opt="${j}">${esc(s)}</button>`)}</div></div>`) + '<div class="fig-body"></div>';
    const redraw = () => {
      root.querySelectorAll('[data-fig-group]').forEach(b => {
        const active = selected[b.dataset.figGroup] === +b.dataset.figOpt;
        b.classList.toggle('active',active);
        b.setAttribute('aria-pressed',String(active));
      });
      root.querySelector('.fig-body').innerHTML = render(...selected);
    };
    const select = (index,group=0) => {
      if (!groups[group]?.[1][index]) return;
      selected[group] = index;
      redraw();
    };
    root.addEventListener('click',e => {
      const b = e.target.closest('[data-fig-group]');
      if (b) select(+b.dataset.figOpt,+b.dataset.figGroup);
    });
    charts.set(name,select);
    redraw();
  }

  // Bars sharing an axis use the same scale. Labels stay outside even the smallest bars.
  function grouped(caption,rows,series,max,format,options={}) {
    const left = options.left || 152, w = 780, sw = w-left-(options.right||148);
    const step = series.length === 1 ? 44 : 18*series.length+20;
    const height = step*rows.length+34;
    const x = v => left+sw*v/max;
    const ticks = options.ticks || [0,.25,.5,.75,1].map(t=>Math.round(t*max*100)/100);
    let body = row(ticks,t => line(x(t),25,x(t),height-6) + center(x(t),11,t,'muted',500,13));
    body += row(rows, (item,i) => {
      const y = 28+step*(i+.5);
      const detail = series.map(([name,,key]) => name+'   '+format(item[key],item,key)).join('\n');
      const c = item.color || 'ink';
      const bars = row(series,([,color,key],j) => {
        const v=item[key], cy=y+(j-(series.length-1)*.5)*18;
        return rect(left,cy-(series.length===1?9:6),x(v)-left,series.length===1?18:12,item.color||color,3)
          + text(x(v)+8,cy,format(v,item,key),item.color||'ink','start',600,13.5);
      });
      return mark(item.tip || item.name+'\n'+detail,hit(1,y-step/2,w-2,step)+text(6,y,item.name,c,'start',650)+bars);
    });
    return title(caption,series.length>1?series:[]) + svg(caption,height,body);
  }

  function stacked(caption,rows,series,total,max,ticks,format) {
    const left=135,width=420,height=rows.length*55+34;
    let body = row(ticks,t=>line(left+width*t/max,27,left+width*t/max,height-8)+center(left+width*t/max,12,fmt(t,0),'muted',500,13));
    body += row(rows,(item,i) => {
      const y=54+55*i;
      const sum = series.reduce((s,[,,k])=>s+item[k],0);
      let dx=left;
      // Encode reported totals as lengths, then apportion by recorded phase times.
      const bars = row(series,([,color,key])=>{
        const w = width*(item[total]/max)*item[key]/sum;
        const bar = rect(dx,y-10,w,20,color,0);
        dx+=w;
        return bar;
      });
      const tip = [item.label,...series.map(([s,,k])=>s+'   '+format(item[k])),'总计   '+format(item[total]),item.extra].join('\n');
      return mark(tip,hit(0,y-25,780,50)+text(6,y,item.name,'ink','start',650)+bars
        + text(675,y,format(item[total]),'ink','end',650) + text(770,y,item.gain,i?'green':'muted','end',700,15));
    });
    return title(caption,series) + svg(caption,height,body);
  }

  function training(data,p) {
    const rows=data.arms.map((a,i)=>({...a,
      name:(i===0?'基线':a.tag==='Lossless'?'无损':'全栈')+'  '+a.label.match(/c\d+\/s\d+/)[0],
      gain:i?fmt(a.speedup,3)+'×':'基线',
      extra:'峰值分配 '+fmt(a.alloc_gib)+' GiB · loss₀ '+fmt(a.loss0,6)}));
    const tabs = ['耗时分解','峰值显存'];
    if (p===10) tabs.push('速度与显存 · Pareto');
    mount('p'+p,[['对比维度',tabs]],view=>{
      if (view===2) return pareto(rows);
      if (view===1) return grouped('峰值显存 · GiB ↓',rows,[['已分配 Alloc','blue','alloc_gib'],['已预留 Reserved','violet','reserved_gib']],141,v=>fmt(v)+' GiB',{ticks:[0,35,70,105,141]})+
        note(p===4?'P4 无损栈取消全部重算，用显存换时间。加入 2B 后，峰值分配再降 12.73 GiB。':'同为 c30/s0，峰值分配从 80.67 降到 30.69 GiB，下降 62.0%。极速档另有显存代价。');
      const max = p===4?30000:70000;
      return stacked('每步训练耗时 · ms ↓',rows,[['前向 Fwd','teal','fwd_ms'],['反向 Bwd','blue','bwd_ms'],['更新 Opt','amber','opt_ms']],'total_ms',max,[0,max/4,max/2,3*max/4,max],v=>fmt(v)+' ms')+
        note('条长对应独立记录的每步总耗时，色段按三项分时比例划分。分时之和可能与总耗时略有出入，悬停或轻触可看明细。');
    });
  }

  function pareto(rows) {
    const x=a=>60+(a-20)*5.55, y=t=>281-(t/1000-47)*10.6;
    const pts=rows.map(a=>[x(a.alloc_gib),y(a.total_ms)]);
    let body=text(60,16,'每步秒数 ↓','ink','start',650) + text(728,16,'c16/s16 超过 141 GiB · OOM','rose','end',650);
    body+=row([48,52,56,60,64,68],t=>line(60,y(t*1000),x(141),y(t*1000))+text(45,y(t*1000),t,'muted','end'));
    body+=row([20,40,60,80,100,120,141],g=>line(x(g),43,x(g),288,g===141?'rose':'line',g===141?2:1,g===141?'5 4':'')+center(x(g),303,g,g===141?'rose':'muted',500,13));
    body+=rect(x(141),40,37,250,'rose',2,.08)+center(395,330,'峰值分配显存 · GiB ↓','muted',550,14);
    body+=path([pts[1],pts[2],pts[3]],'teal',2,'5 4')+path([pts[1],pts[4],pts[5]],'blue',2.7);
    const offsets=[[0,-19],[0,-20],[-20,-19],[38,-18],[-39,21],[64,0]];
    body+=row(rows,(a,i)=>{
      const [px,py]=pts[i], [dx,dy]=offsets[i], c=i===0?'muted':i<=3?'teal':'blue';
      return mark(a.label+'\n'+fmt(a.total_ms)+' ms · '+fmt(a.alloc_gib)+' GiB\n'+a.gain,hit(px-12,py-12,24,24)+dot(px,py,c,7)+center(px+dx,py+dy,a.name,c,650,13.5));
    });
    return title('越靠左下，耗时和显存都越低',[['仅限无损 · 虚线','teal'],['含可选 2B · 实线','blue']])+
      svg('P10 训练配置的时间与显存前沿',352,body)+note('连线只连接现有配置中未被其他方案同时在两项上超越的点。越过红线的 c16/s16 无法完成，故不画虚构的运行时间。');
  }

  function inference(a) {
    const inf=a.infer_50step, dist=a.distill_b3;
    mount('infer',[['任务',['50 步推理','Self-Forcing 蒸馏','Track 2B · 7 项指标']]],view=>{
      if (view===2) return evaluation(inf.eval_all_7metrics);
      if (view===1) {
        const rows=dist.arms.map((r,i)=>({...r,name:['基线','C1 · 极速','C2 · 省显存'][i],gain:i?fmt(r.speedup,3)+'×':'基线',extra:'峰值分配 '+fmt(r.alloc_gib)+' GiB'}));
        return stacked('单周期耗时 · s ↓',rows,[['判别器展开','teal','critic_rollout_s'],['判别器打分','blue','critic_score_s'],['学生更新','violet','student_s']],'cycle_s',300,[0,75,150,225,300],v=>fmt(v,1)+' s')+
          stats([['基线分配','61.43 GiB'],['C1 · 速度优先','56.60 GiB','blue'],['C2 · CPU 快照','35.69 GiB','green'],['C2 · 显存降幅','41.9%','green']])+
          note('总耗时与分项分别记录，分项显示精度为 0.1 秒。Gate 3 偏差 0.066σ，H20 GPU 测试 54/54 通过。');
      }
      const rows=inf.configs.map((r,i)=>({...r,name:['SDPA 基线','Stage 1 缓存','批量 CFG','B2 · N0','B2 · N1'][i],gain:i?fmt(r.speedup_e2e)+'×':'基线',extra:'显存 '+fmt(r.peak_vram_gib)+' GiB · causal '+fmt(r.causal_s)+' s'}));
      return stacked('端到端耗时 · s ↓',rows,[['DiT 去噪','blue','dit_s'],['VAE 解码','teal','vae_s'],['其他','amber','other_s']],'total_e2e_s',1400,[0,350,700,1050,1400],v=>fmt(v)+' s')+
        note('N0 的异步保存让其他开销降到 3.94 秒。N1 另将多段视频合批解码，峰值显存由 50.03 升到 57.92 GiB。加速倍数沿用报告口径。');
    });
  }

  function evaluation(rows) {
    const zero=368;
    let body = row([[-5,'−5%'],[0,'参考值'],[5,'+5%']],([v,s])=>center(zero+38*v,14,s,'muted',550,13)+line(zero+38*v,29,zero+38*v,336,v?'line':'muted',1,v?'4 4':''));
    body+=center(674,14,'参考 → FP32','ink',600,13);
    body+=row(rows,(r,i)=>{
      const y=52+43*i, ref=r.reported_ref??(r.metric==='GeoKPM'?54.174:r.v47_ref);
      const x=zero+3800*(r.t2b_fp32_rope/ref-1), c=r.highlight?'rose':'blue';
      const f=v=>fmt(v,['SSIM','LPIPS'].includes(r.metric)?5:r.metric==='PSNR'?4:3)+(r.unit==='%'?'%':'');
      const label=r.metric+(r.unit==='dB'?' (dB)':'')+(r.higher_better?' ↑':' ↓');
      const tip=label+'\n报告参考值   '+f(ref)+'\nv47 复测   '+f(r.v47_ref)+'\nTier B2   '+f(r.tierb_opt)+'\n2B FP32   '+f(r.t2b_fp32_rope);
      return mark(tip,(r.highlight?rect(1,y-19,778,38,'rose',6,.065):'')+hit(0,y-21,780,42)+text(6,y,label,r.highlight?c:'ink','start',650)+line(zero,y,x,y,c,3)+dot(x,y,c,5.5)+text(771,y,f(ref)+' → '+f(r.t2b_fp32_rope),r.highlight?c:'ink','end',600,13.5));
    });
    return title('零样本开启 2B 后，各指标相对参考值的变化') + svg('七项指标对照',350,body)+
      flag('CAND_TOL_WARN · GeoKPM 54.174% → 51.796%（-2.38 pp） · WAN_FP32_ROPE=0 默认关闭')+
      note('横轴是相对变化率，箭头是指标的优选方向。右侧列出原始值。GeoKPM 的 v47 复测值为 54.179%，百分点差按报告参考值 54.174% 计算。');
  }

  function roofline(d) {
    const k=d.kernel_comparison.map(v=>({...v,name:v.cfg}));
    const act=d.action_cross_ms_30l.map(v=>({...v,name:v.cfg}));
    mount('roof',[['观察指标',['稀疏注意力耗时','Triton 加速比','峰值吞吐','动作交叉注意力']]],view=>{
      if (view===3) return grouped('30 层动作交叉注意力 · ms ↓',act,[['SDPA','muted','sdpa_ms'],['Flex','violet','flex_ms'],['Triton','teal','triton_ms']],1600,v=>v+' ms');
      if (view===2) return grouped('BF16 吞吐 · TFLOPS ↑',k,[['Triton','teal','triton_tflops']],d.h20_peak_tflops,v=>fmt(v,1),{ticks:[0,37,74,111,148]}) + note('最右端代表 H20-3e 的 148 TFLOPS 理论峰值。这里比较算子吞吐，不能把利用率当作整轮训练的加速倍数。');
      if (view===1) return grouped('64×64 Triton 相对原始 Flex 的加速比 ↑',k,[['加速比','blue','speedup_vs_base']],3,v=>fmt(v)+'×',{ticks:[0,1,2,3]});
      return grouped('稀疏注意力单层耗时 · ms ↓',k,[['Flex 基线','muted','base_flex_ms'],['Flex 1D','violet','unit1d_flex_ms'],['Triton 64×64','teal','triton_64_ms']],540,(v,r,key)=>fmt(v)+' ms'+(key==='triton_64_ms'?' · '+fmt(r.speedup_vs_base)+'×':''),{left:105,right:165});
    });
  }

  function auditSplit(d) {
    mount('leak',[],()=>{
      const labels=Object.entries(d.train_csv_breakdown);
      let body=badge(8,12,160,68,d.csv_total+' 份 CSV','逐份审计','blue')+arrow(174,46,202,46)
        + badge(210,12,162,68,d.train_csvs+' 份训练表','提取 match_id','teal')+arrow(379,46,407,46)
        + badge(415,12,156,68,d.excluded_train_matches+' 场训练对局','按对局去重','teal')+arrow(577,46,601,46)
        + badge(608,12,164,68,'排除 '+d.excluded_union_matches+' 场','与 first100 取并集','green');
      body+=line(290,80,290,103)+line(290,103,85,103)+line(85,103,85,117)+center(85,134,'训练表构成','muted',600,14);
      body+=row(labels,([key,n],i)=>mark(key+' 玩家训练清单 · '+n+' 份',rect(6+i*85,154,76,48,'teal',6,.08)+center(44+i*85,178,key+' × '+n,'teal',650,13.5)));
      body+=arrow(493,86,493,126,'rose')+badge(445,133,327,69,'发现重叠 · match_id 2391949','旧 first100.full.csv 混入训练对局','rose');
      return svg('审计训练清单，找出旧验证集泄漏',214,body);
    });
    mount('maps',[['统计单位',['回合','片段行']]],v=>{
      const key=v?'clips':'rounds';
      return grouped('五张地图的'+(v?'片段行数':'回合数'),d.map_distribution.map(r=>({...r,name:r.map})),[['val90r','blue','val90r_'+key],['嵌套子集 val60r','teal','val60r_'+key]],20,n=>n,{left:125,right:60})+
        note('同一回合可截出多个片段。de_inferno 的 val90r 有 20 行，却只有 10 个回合。重复取片不能增加独立对局数。');
    });
  }

  function forest(d) {
    const [base,...models]=d.models;
    mount('gate',[],()=>{
      const x=v=>104+(v-.45)*900;
      let body=row([.5,.6,.7,.8,.9],v=>line(x(v),35,x(v),208)+center(x(v),225,fmt(v,1),'muted',500,13));
      body+=line(x(base.auroc),35,x(base.auroc),209,'amber',2.5,'6 4')+center(x(base.auroc),17,'仅位姿 '+fmt(base.auroc,4),'amber');
      body+=text(770,17,'AUROC  [95% CI]','muted','end',550);
      body+=row(models,(r,i)=>{
        const y=65+56*i,c=i?'muted':'blue';
        return mark(r.label+'\nAUROC '+fmt(r.auroc,5)+'  ['+fmt(r.ci_lo,5)+', '+fmt(r.ci_hi,5)+']\nECE '+fmt(r.ece,5)+'\n'+r.note,
          hit(0,y-24,780,48)+text(12,y,r.id,c,'start',700,16)+line(x(r.ci_lo),y,x(r.ci_hi),y,c,3)
          +row([r.ci_lo,r.ci_hi],n=>line(x(n),y-7,x(n),y+7,c,2))+dot(x(r.auroc),y,c,7)
          +text(770,y,fmt(r.auroc,4)+'   ['+fmt(r.ci_lo,4)+', '+fmt(r.ci_hi,4)+']','ink','end',600));
      });
      return title('动态遮挡门控 · AUROC ↑',[['纵虚线 · 位姿基准','amber'],['横线 · 95% 置信区间','muted']])+svg('门控模型与三特征逻辑回归基线的 AUROC 森林图',246,body)
        +note('圆点是区分可见与遮挡的能力，0.5 接近随机猜测。V25 的区间跨过位姿基准，数据不支持它优于基准。');
    });
  }

  function cameraTap(d) {
    mount('camera',[['参考相机',['Arm A · 基线','H1_anchor_swap · p5 锚点']]],view=>{
      const key=view?'swap':'a', x=i=>60+i*23.8, y=v=>270-15000*v;
      const cols=['blue','violet'];
      let body = row([0,.005,.01,.015],v=>line(56,y(v),754,y(v),v===.01?'amber':'line',v===.01?1.5:1,v===.01?'5 4':'')+text(49,y(v),fmt(v,3),v===.01?'amber':'muted','end',550,13));
      body+=row([0,1],team=>path(d.layers.map(r=>[x(r.layer),y(r['t'+team+'_rho_'+key])]),cols[team],2.4));
      body+=row(d.layers,r=>{
        const t0=r['t0_rho_'+key],t1=r['t1_rho_'+key],i=r.layer,px=x(i);
        const tip='L'+i+' · '+(view?'p5 锚点':'Arm A')+'\nTeam 0   '+fmt(t0,5)+'\nTeam 1   '+fmt(t1,5)+(view?'':'\n所有玩家最大 ρq   '+fmt(r.max_rho_a,5)+'\n最小 κq   '+fmt(r.min_kappa_a,5)+'\n超过 1% 的玩家   '+r.gt_1pct_count+' / 10');
        return mark(tip,hit(px-11.9,30,23.8,247)+dot(px,y(t0),cols[0],4)+dot(px,y(t1),cols[1],4)
          +(i%3===0||i===29?center(px,295,'L'+i,'muted',500,13):line(px,270,px,275,'muted'))
          +(!view&&i===27?dot(px,y(r.max_rho_a),'rose',5):''));
      });
      if (!view) body+=text(743,19,'单人峰值 L27 · p9 · 0.01470','rose','end',650);
      return title('相机向量占比 ρq = ‖cam_q‖ / ‖q‖',[['Team 0','blue'],['Team 1','violet'],['1% 参考线','amber']])+
        svg('30 层 CamQKTap 阵营对照',316,body)
        +stats([['Team 0 · 中位数',fmt(d['team0_median_rho_'+key],6),'blue'],['Team 1 · 中位数',fmt(d['team1_median_rho_'+key],6),'violet'],
          ...(view?[['换锚点后 ΔMSE','+0.000034','amber']]:[['基线 · 超过 1%',d.gt_1pct_ratio],['基线 · 最小 κq',fmt(d.min_kappa_q,5)]])])
        +note('悬停或轻触各层查看读数。阵营曲线汇总队内数据，红点标出基线中单个玩家的最大值。');
    });
  }

  const armColors=['green','blue','teal','violet','amber'];
  function decay(d,selected) {
    const arms=d.part_b_arms;
    const x=i=>102+192*i, y=v=>238-3.4*v;
    let body=row([0,15,30,45,60],v=>line(67,y(v),728,y(v))+text(56,y(v),v+'%','muted','end',500,13));
    const order=arms.map((_,i)=>i).filter(i=>i!==selected).concat(selected);
    body+=row(order,i=>{
      const values=arms[i].periods, c=armColors[i], bold=i===selected||i===0;
      return path(values.map((v,j)=>[x(j),y(v)]),c,bold?3:1.5,i===0?'6 4':'',bold?1:.48)
        +row(values,(v,j)=>dot(x(j),y(v),c,bold?5:3));
    });
    body+=row(d.period_labels,(label,i)=>{
      const tip=label+'\n'+arms.map(a=>a.id+'   '+fmt(a.periods[i])+'%').join('\n');
      return mark(tip,hit(x(i)-88,18,176,224)+center(x(i),258,label,'ink',550,13)
        +center(x(i),282,arms[selected].id+'  '+fmt(arms[selected].periods[i])+'%',armColors[selected],650,15));
    });
    return title('视锥筛选后的 GeoKPM · 分时段变化 ↑',arms.map((a,i)=>[a.id,armColors[i]]))
      +svg('四个生成方案和真值的分时段几何一致性',302,body)
      +note('虚线为 GT 真值，选中组用粗线表示。悬停各时段可同时比较五组读数。');
  }

  function rollout(d) {
    const arms=d.part_b_arms;
    const specs=[
      ['SfM 有效率 ↑','sfm_valid_pct',100,v=>fmt(v)+'%',0],
      ['RotErr · 共同有效样本 ↓','roterr_common_rad',2.5,v=>fmt(v,3)+' rad',0],
      ['RotErr · 失败按最差值填补 ↓','roterr_worst_rad',30,v=>fmt(v,3)+' rad',0],
      ['视频分布距离 FVD ↓','fvd',560,v=>fmt(v),1],
      ['教师强制 TF MSE ↓','tf_mse',.36,v=>fmt(v,6),1]
    ];
    mount('rollout',[['聚焦方案',arms.map(a=>a.id==='GT'?'GT 真值':'Arm '+a.id),1],['横向比较',['SfM 有效率','RotErr · 共同有效','RotErr · 最差填补','FVD','TF MSE']]],(selected,v)=>{
      const focus=arms[selected], [caption,key,max,format,start]=specs[v];
      const rows=arms.map((a,i)=>({...a,name:(i?'Arm '+a.id:'GT 真值')+(i===selected?'  ◀':''),color:i===selected?armColors[i]:'muted',tip:a.label+'\n'+caption+'   '+(a[key]==null?'无':format(a[key]))})).slice(start);
      if (v===4) rows.push({name:'C_global',tf_mse:d.tf_extra[0].mse,color:'rose',tip:'朴素全局 Log-N\nMSE 0.338309 · Δ +0.004695'});
      const label=(n,a)=>format(n)+(v===0?' · '+a.sfm_valid_n+'/60':'');
      const chart = grouped(caption,rows,[[caption,'blue',key]],max,label,{left:120,right:170});
      return title(focus.label)+unit('RotErr 单位 · rad (42 帧累计弧度) / rad (42f sum)')+
        stats([['SfM 有效视频',focus.sfm_valid_n+' / 60',armColors[selected]],['共同有效 RotErr',fmt(focus.roterr_common_rad,3)+' rad'],['最差填补 RotErr',fmt(focus.roterr_worst_rad,3)+' rad'],['末段 GeoKPM',fmt(focus.periods[3])+'%']])+
        chart+(v>=3?note('GT 作为真值参照，没有对应的生成误差分数。'):v===1?note('D−A 按视频平均为 +0.148 rad，等权按回合平均却是 -0.164 rad。样本选择和聚合权重会改变方向。'):'')+
        decay(d,selected);
    });
  }

  function dualFov(d) {
    const cfg=[['误用 73.74°','amber','naive'],['真实 57.6216°','teal','true']];
    mount('fov',[['比较对象',['GT 标定','模型 GeoKPM','跨数据包画质']]],v=>{
      if (v===2) return grouped('4P step3000 → 10P · PSNR ↑',d.cells.slice(1).map((r,i)=>({...r,name:i?'UE7B · OOD':'Batch-1 · ID',color:i?'rose':'blue'})),[['PSNR','blue','psnr']],20,n=>fmt(n)+' dB')+
        flag('换数据包后下降 4.52 dB，甚至比重复首帧低 2.59 dB。')+
        note('PSNR 衡量画面像素差异，与几何标定是否通过是两个问题。');
      if (v===1) {
        const rows=d.cells.filter(a=>a.cal_valid).map((a,i)=>({name:i?'4P step3000 → 10P':'10P step1000',naive:a.geokpm_73,true:a.geokpm_57}));
        const ood=d.cells.find(r=>!r.cal_valid);
        return grouped('通过标定的 Batch-1 · GeoKPM ↑',rows,cfg,40,n=>fmt(n)+'%',{left:165,right:95})
          +stats([['误用镜头 · 两组差距','+0.29 pp','amber'],['真实镜头 · 两组差距','+7.12 pp','teal']])
          +note('训练步数、人数与窗口同时不同，这项差距不能单独归因于训练人数。')
          +svg('未通过标定的 UE7B 诊断，仅供排查',78,mark('core_4p_p10_b2 · geokpm_valid=false',
            rect(4,6,770,62,'soft',8)+row(Array.from({length:61},(_,j)=>10+12*j),x=>line(x,65,x+32,9))+
            rect(21,21,738,32,'surface',6,.95)+center(390,38,'UE7B · geokpm_valid=false　|　73.74°  '+fmt(ood.geokpm_73)+'%　·　57.6216°  '+fmt(ood.geokpm_57)+'%　|　不纳入结论','muted',550,14)));
      }
      const sampson=[{name:'中位误差',naive:d.sampson_naive_px,true:d.sampson_true_px}];
      const gt=[{name:'按视角对平均',naive:d.gt_geokpm_pair_macro_naive,true:d.gt_geokpm_pair_macro_true},
        {name:'按对局聚类',naive:d.gt_geokpm_clustered_naive,true:d.gt_geokpm_clustered_true}];
      return grouped('Sampson Error · px ↓',sampson,cfg,16,n=>fmt(n,n===d.sampson_true_px?3:2)+' px')
        +grouped('真值视频 GT · GeoKPM ↑',gt,cfg,80,n=>fmt(n)+'%')
        +stats([['中位误差缩小','29.6×','teal'],['按视角对平均','+27.38 pp','green'],['按对局聚类','+29.18 pp','green']])
        +note('按对局聚类的增幅 · 95% CI '+d.gt_clustered_ci+'。差值来自原始精度，显示值四舍五入后相减可能略有出入。');
    });
  }

  // Preserve the measured endpoint positions. Only the outside labels move apart.
  function spread(values,top,bottom,gap) {
    const out=[],order=values.map((v,i)=>[v,i]).sort((a,b)=>a[0]-b[0]);
    let prev=top-gap;
    order.forEach(([v,i])=>{prev=out[i]=Math.max(v,prev+gap);});
    prev=bottom+gap;
    order.reverse().forEach(([,i])=>{prev=out[i]=Math.min(out[i],prev-gap);});
    return out;
  }

  function n4(d) {
    const labels=[["P′",'blue'],['+ CP0.5','violet'],['+ HierDeltaMem','teal']];
    const metrics=[['lpips',.50,.72,4,''],['psnr',10,14,2,' dB'],['geokpm',10,24,2,'%']];
    const names=['LPIPS ↓','PSNR ↑','GeoKPM ↑'];
    mount('n4',[['闭环读数',names]],v=>{
      const [key,min,max,digits,suffix]=metrics[v];
      const a=d.arms, left=216, right=564;
      const y=n=>48+207*(max-n)/(max-min);
      const pts=[1,2].map(n=>a.map(r=>r['c'+n+'_'+key]));
      const spots=pts.map(arr=>spread(arr.map(y),51,260,32));
      let body=center(left,17,'Chunk 1 · f1–164','ink',650,14)+center(right,17,'Chunk 2 · f165–320','ink',650,14)
        +row([left,right],x=>line(x,38,x,264,'line',2));
      body+=row(a,(r,i)=>{
        const c=labels[i][1], label='Arm '+(i+1),v1=pts[0][i],v2=pts[1][i];
        const y1=y(v1),y2=y(v2),s1=spots[0][i],s2=spots[1][i],f=n=>fmt(n,digits)+suffix;
        return mark(r.label+'\n'+names[v]+'   '+f(v1)+' → '+f(v2)+'\n训练耗时   '+fmt(r.wall_s,0)+' s',
          line(left,y1,right,y2,c,2.8,i===1?'7 3':'')+line(left-37,s1,left,y1,c,1.2)+line(right,y2,right+37,s2,c,1.2)
          +dot(left,y1,c,5.5)+dot(right,y2,c,5.5)+text(left-44,s1,label+'   '+f(v1),c,'end',650,15)+text(right+44,s2,f(v2)+'   '+label,c,'start',650,15));
      });
      return title('从第一段到第二段 · '+names[v],labels.map(([s,c],i)=>['Arm '+(i+1)+' '+s,c]))+
        svg('三个训练方案的前后段变化',286,body)+note('纵向越高表示数值越大。LPIPS 增大意味着感知差异扩大，PSNR 和 GeoKPM 则是越高越好。所有读数均来自同一场对局。');
    });
  }

  function coldStart(d) {
    mount('memory',[],()=>{
      const x=v=>170+560*v/.30;
      let body=row([[d.brownian_floor,'随机游走底 0.1118','amber'],[d.active_gate,'激活阈值 0.27','green']],([v,l,c])=>
        line(x(v),31,x(v),146,c,2,'5 4')+center(x(v),14,l,c,600,14));
      body+=row([['o_agent',d.o_agent_norm],['q_agent',d.q_agent_norm]],([name,n],i)=>{
        const y=62+i*54;
        return mark(name+'   '+fmt(n,4)+'\n低于随机游走参考值 '+d.brownian_floor,text(5,y,name,'ink','start',650)+text(152,y,fmt(n,4),'blue','end',700)
          +rect(x(0),y-8,560,16,'soft',6)+rect(x(0),y-8,x(n)-x(0),16,'blue',6));
      });
      body+=text(5,177,'标量更新预算','ink','start',650)+text(152,177,'0.0024','violet','end',700)
        +mark('3e-5 × 80 = 0.0024，小于报告的 BF16 舍入门槛 0.0078',rect(170,169,560,16,'soft',6)+rect(170,169,560*.0024/.0078,16,'violet',6)+line(730,157,730,196,'rose',2))
        +text(730,210,'BF16 舍入门槛 0.0078','rose','end',600);
      return title('记忆分支与激活门槛的距离')+svg('两项矩阵更新低于随机底，标量更新预算低于舍入阈值',228,body)
        +stats([['权重键已验证',d.keys_verified],['冻结的 γ','18 / 18','rose'],['训练耗时','2.17×','amber'],['清零后 ΔMSE','6.34 × 10⁻⁶','violet']])
        +note('上两条比较矩阵更新量，最下一条单独比较标量更新预算与舍入门槛，两类刻度不能直接横比。');
    });
  }

  // The following figures are experiment designs. No outcome is drawn in advance.
  function pipeline() {
    const body=badge(8,23,144,64,'val90r','100 行 · 400 视频','blue')
      +arrow(158,55,186,55,'blue')
      +row(Array.from({length:8},(_,i)=>i),i=>{
        const x=194+i*55;
        return mark('GPU '+i+' · 独立进程生成视频',rect(x,28,48,54,'blue',7,.1)+center(x+24,44,'GPU','blue',600,12)+center(x+24,64,i,'blue',700,16));
      })
      +line(196,95,622,95,'blue',1.5)+row([218,273,328,383,438,493,548,603],x=>line(x,82,x,95,'blue',1.5))
      +arrow(406,95,406,120,'blue')
      +badge(194,127,428,62,'生成完成一批，CPU 就接走一批','32 / 40 workers · COLMAP + GLOMAP','teal')
      +badge(8,204,144,65,'同步对照','GT + first100','violet')
      +arrow(156,236,187,236,'violet')+badge(194,204,428,65,'真值 SfM 与旧基准复跑','GT 400 视频 · first100 双跑','violet')
      +line(636,158,636,236,'muted',1.5)+line(622,158,636,158,'muted',1.5)+line(622,236,636,236,'muted',1.5)
      +arrow(636,197,658,197)+badge(665,155,109,84,'10 项指标','分地图 CI','green')
      +arrow(9,296,773,296)+center(390,317,'预计总时长 215–221 min · 任务并行示意，横向间距不代表分项时间','muted',550,14);
    return title('C1 · GPU 生成与 CPU 三维重建并行')+svg('8 进程视频生成与相机评测流水线',335,body);
  }

  function precision() {
    const body=center(309,20,'@64 · FP64 评测','muted',600,14)+center(552,20,'@32 · FP32 评测','muted',600,14)
      +text(16,76,'A · FP64 训练','ink','start',650,15)+text(16,158,'B · FP32 训练','ink','start',650,15)
      +badge(198,42,222,68,'A@64 · 匹配','基线权重与精度一致','teal')
      +badge(441,42,222,68,'A@32 · 切换','检查只改推理的损失','amber')
      +badge(198,124,222,68,'B@64 · 切换','检查换回高精度的影响','amber')
      +badge(441,124,222,68,'B@32 · 匹配','检查适应能否恢复','teal')
      +line(15,214,765,214)
      +badge(15,238,166,68,'D1 · 算子诊断','固定输入与权重','blue')
      +arrow(188,272,221,272,'blue')+badge(227,238,229,68,'FUSE_NORM=0','保留中间 BF16 舍入','blue')
      +center(482,272,'对比','muted',550,13)+badge(508,238,252,68,'FUSE_NORM=1','融合后跳过中间舍入','violet');
    return title('C2 · 分开检验训练精度与评测精度')+svg('两行训练方案和两列评测精度的因果矩阵',322,body)
      +note('横读同一组权重换评测精度，竖读同一评测精度换训练方案。下方 D1 另外隔离融合路径。');
  }

  function frontier() {
    let body=arrow(39,229,39,18)+arrow(39,229,766,229)+text(53,15,'质量 ↑ 待测','muted','start',600)
      +text(765,247,'去噪步数 → 分组示意','muted','end',550,13.5);
    const groups=[
      ['4 步','N4 / N4-RN','S4-INIT / MID / FINAL','约 20.4×','blue'],
      ['8 步','N8 / N8-RN','S8-RN / ODE','约 11.3×','teal'],
      ['50 步','T50-G5 / G1','教师参考','对照组','violet']
    ];
    body+=row(groups,([steps,base,arms,gain,c],i)=>{
      const x=61+i*235;
      return mark(steps+' · '+base+' · '+arms+'\n'+(i===2?'质量基准，等待实测':'单卡理论加速 '+gain+'，等待质量实测'),
        rect(x,39,214,169,c,10,.07)+center(x+107,63,steps,c,700,17)+center(x+107,97,base,'ink',550,14)
        +center(x+107,123,arms,'ink',550,14)+line(x+23,146,x+191,146,c,1,'3 4')+center(x+107,175,i===2?gain:'单卡理论 '+gain,c,650,14));
    });
    body+=badge(39,275,218,65,'GPU 组 A','4 张 H20-3e','blue')+arrow(266,307,292,307,'blue')
      +badge(301,275,218,65,'GPU 组 B','4 张 H20-3e','teal')+arrow(527,307,553,307,'teal')
      +badge(561,275,198,65,'实时流水线','约 19 FPS · 预估','amber');
    return title('C3 · 速度与质量前沿的候选组')+svg('按去噪步数分组的对照设计和 4+4 GPU 流水线',356,body)
      +note('纵向位置不代表质量排名。每组先实测速度与质量，再判断哪些方案同时满足更快、质量更好的要求。');
  }

  function retention() {
    const raw=[-4,-2], colors=['violet','teal'];
    // Analytic retention of a unit impulse, not an empirical model measurement.
    const retain=(g,k)=>Math.pow(1-1/(1+Math.exp(-g)),k);
    const x=k=>62+16.75*k, y=r=>237-209*r;
    let body=rect(x(0),y(1),x(7)-x(0),209,'blue',0,.07)+line(x(7),27,x(7),237,'blue',1.5,'5 4')
      +row([0,.25,.5,.75,1],n=>text(49,y(n),n*100+'%','muted','end',500,13)+line(62,y(n),732,y(n)))
      +row([0,4,8,12,16,20,24,28,32,36,40],k=>center(x(k),256,k,'muted',500,13))
      +center(118,13,'7 块注意窗','blue',600,13)+text(738,278,'间隔块数（Lag）','muted','end',550,13);
    const ks=Array.from({length:41},(_,i)=>i);
    body+=row(raw,(g,i)=>path(ks.map(k=>[x(k),y(retain(g,k))]),colors[i],3));
    body+=row(ks,k=>mark('Lag '+k+' · 理论留存\n冷启动   '+fmt(retain(-4,k)*100,1)+'%\n暖启动   '+fmt(retain(-2,k)*100,1)+'%',hit(x(k)-8,23,16,213)+(k===8?dot(x(k),y(retain(-2,k)),'teal',6):'')));
    body+=text(216,y(retain(-2,8))-10,'Lag 8 · 暖启动留存约 36%','teal','start',650,14)
      +text(724,103,'冷启动 · 半衰期 38.2 块','violet','end',650,14)
      +text(724,201,'暖启动 · 半衰期 5.5 块','teal','end',650,14);
    body+=badge(12,309,226,66,'3e-5','主干网络','blue')+arrow(246,342,266,342)
      +badge(276,297,226,78,'3e-4','记忆矩阵','teal')+arrow(510,336,530,336)
      +badge(540,285,226,90,'1e-3','18 个标量与偏置','violet');
    return title('C4A · 记忆留存的理论曲线与分组学习率',[['冷启动 γ_raw = -4.0','violet'],['暖启动 γ_raw = -2.0','teal']])+
      svg('两种初始门值的理论记忆留存',389,body)+note('理论留存率 = (1 − sigmoid(γ_raw))^Lag。冷启动虽然遗忘慢，却有 1.37× 振幅外推风险。暖启动能否改善第二段视频质量仍需实测。');
  }

  function adaptation() {
    const body=badge(281,8,218,64,'同一 v47 起点','保持评测清单与后端一致','blue')
      +line(390,72,390,91)+line(120,91,660,91)+row([120,390,660],x=>arrow(x,91,x,112))
      +badge(9,119,222,77,'零样本 · v47','不做适应训练','muted')
      +badge(279,119,222,77,'P10-adapt · 64 步','P=10 · G=4 · Hub=26','teal')
      +badge(549,119,222,77,'P4-control · 64 步','P=4 · G=2 · Hub=16','violet')
      +row([120,390,660],x=>line(x,196,x,223))+line(120,223,660,223)+arrow(390,223,390,245)
      +center(390,266,'8 场独立对局 · 每组 80 视频 · 配对符号翻转检验 · 最小 Holm p = 0.0156','ink',650,14)
      +badge(20,292,345,65,'42 帧 SfM 注册率','目标提高至少 20 pp','teal')+center(390,325,'且','ink',700,16)
      +badge(415,292,345,65,'Period 3 · GeoKPM','目标提高至少 5 pp','teal');
    return title('C4B · 分开识别继续训练与十人共现的影响')+svg('三组对照与两个预设终点',370,body)
      +note('十人适应组需同时胜过零样本与四人控制组。下方的两个门槛是预设判据。');
  }

  function init() {
    if (charts.size) return;
    installTooltip();
    const {stage_a:a,stage_b:b}=window.MULTICS_DATA;
    training(a.p4_w21_aba,4);
    training(a.p10_w21_aba,10);
    inference(a);
    roofline(a.roofline_2c);
    auditSplit(b.track_3a);
    forest(b.track_3b.part_a_gate);
    cameraTap(b.track_3b.cam_qk_tap);
    rollout(b.track_3b);
    dualFov(b.track_3c.pod1_ue5);
    n4(b.track_3c.pod2_n4);
    coldStart(b.track_3c.pod2_n4.delta_mem_diag);
    mount('c1',[],pipeline);
    mount('c2',[],precision);
    mount('c3',[],frontier);
    mount('c4a',[],retention);
    mount('c4b',[],adaptation);
  }
  window.MULTICS_CHARTS={init,select:(name,index,group)=>charts.get(name)?.(index,group)};
})();
