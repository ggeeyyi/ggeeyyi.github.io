'use strict';
// One selected H100 sample drives both the camera view and the initial ray.
// Continuous ray controls never substitute interpolated images for rendered frames.
(()=>{
  const stages=['bend','spin','shift'];
  const masses=[.25,.5,.75,1], angles=[Kerr.CAMERA_INCLINATION,25,50,80];
  const spins=[0,.6,.9,.998], tokens=['0','060','090','0998'];
  const params=new URLSearchParams(location.search);
  const selected=(key,values,fallback)=>{
    if(!params.has(key))return fallback;
    const i=values.indexOf(Number(params.get(key)));return i<0?fallback:i;
  };
  const modeFromHash=()=>stages.includes(location.hash.slice(1))?location.hash.slice(1):
    (params.has('spin')&&!location.hash?'spin':'bend');
  const choices={bend:selected('mass',masses,1),spin:selected('spin',spins,2),
    shift:selected('angle',[6.7,25,50,80],0)};
  let gain=selected('gain',[0,.5,1],2),stage='',edges=[],outlines=null;
  const comparisons={bend:false,spin:false,shift:false};
  const curves={bend:false,spin:false,shift:false};
  const cut={bend:50,spin:50,shift:50};
  const board=$('#workbench'),tabs=$('#stages'),dial=$('#spin-step'),pair=$('#spin-pair'),wipe=$('#spin-wipe');
  const compare=$('#spin-compare'),boundary=$('#spin-contour'),preview=$('#spin-current'),base=$('#spin-base'),loading=$('#spin-wait');
  const zoomSteps=$('#spin-zoom-steps'),originalAlt=full.alt;
  const spinNotes=[
    ['黑洞不自转，气体仍然绕转。这个构图让暗影留在画面中央。','The hole has no spin. Its gas still orbits. This is the balanced composition the agents chose for the film.'],
    ['盘内缘从 6 M 移至 3.83 M，内侧亮弧向暗影靠近。','The inner edge moves from 6 M to 3.83 M. The inner arc closes in on the shadow.'],
    ['顺行气体能更靠近黑洞。打开零自转对照，拖动分界线观察内侧亮弧。','Prograde gas can orbit closer to the hole. Wipe against zero spin to see where the inner arc moves.'],
    ['接近极限自转时，顺行与逆行光路的差异最明显。在 4K 视图下逐档比较暗影的轮廓。','Near the spin limit, the two sides diverge most. Compare the edge of the shadow at full resolution.']
  ];
  const labelFor=key=>({bend:tr('黑洞质量','Black hole mass'),spin:tr('自转参数','Black hole spin'),shift:tr('相机仰角','Elevation')})[key];
  const value=(key,i)=>key==='bend'?masses[i].toFixed(2)+'×':key==='spin'?String(spins[i]):angles[i].toFixed(i?0:1)+'°';
  const stamp=(key,i,d)=>key==='bend'?tr('质量 ','Mass ')+value(key,i):key==='spin'?'a* = '+spins[i]:value(key,i)+' · '+tr('频移 ','Shift ')+d*50+'%';
  const refIndex=()=>stage==='bend'?3:stage==='spin'?0:choices.shift;
  const referenceGain=()=>gain===0?2:0;
  function source(key,i,d,kind='preview'){
    let tag,dir='studies/';
    if(key==='spin'||(key==='bend'&&i===3)||(key==='shift'&&i===0&&d===2)){
      dir='spin/';tag=key==='spin'?tokens[i]:key==='bend'?'0':'060';
    }else if(key==='bend')tag='mass-'+Math.round(masses[i]*100);
    else tag='shift-'+(i?angles[i]:'00')+'-'+d;
    if(kind==='thumb')return 'assets/studies/thumb-'+(dir==='spin/'?'spin-':'')+tag+'.webp';
    if(tag==='shift-00-0'&&kind==='preview')return 'assets/shift-off.webp';
    return 'assets/'+dir+tag+(kind==='full'?'-4k':'')+'.webp';
  }
  const path=(i,format)=>source(stage,i,gain,format);
  function updateURL(){
    const u=new URL(location.href);
    for(const name of ['mass','spin','angle','gain'])u.searchParams.delete(name);
    if(stage==='bend')u.searchParams.set('mass',masses[choices.bend]);
    if(stage==='spin')u.searchParams.set('spin',spins[choices.spin]);
    if(stage==='shift'){u.searchParams.set('angle',choices.shift?angles[choices.shift]:6.7);u.searchParams.set('gain',gain/2)}
    u.hash=stage;history.replaceState(null,'',u);
  }
  function loadState(){
    const imgs=pair.hidden?[preview]:[preview,base];
    const ready=imgs.every(img=>img.complete&&img.naturalWidth>0);
    const failed=imgs.some(img=>img.complete&&!img.naturalWidth);
    loading.hidden=ready;loading.disabled=!failed;
    if(!ready)loading.textContent=failed?tr('重试','Retry'):tr('载入画面…','Loading…');
  }
  for(const img of [preview,base])img.onload=img.onerror=loadState;
  loading.onclick=()=>{for(const img of [preview,base])if(!img.naturalWidth)img.src=img.src;loadState()};
  function showImage(img,src,caption){
    if(img.getAttribute('src')!==src)img.src=src;
    img.alt='Sounding · S1 · F108 · '+caption;
  }
  function updateWipe(){
    const v=+wipe.value;
    cut[stage]=v;
    pair.style.setProperty('--spin-cut',v+'%');
    $('#ref-mark').style.visibility=v<16?'hidden':'visible';
    $('#spin-mark').style.visibility=!pair.hidden&&v>84?'hidden':'visible';
    $('#spin-curve-current').style.clipPath=pair.hidden?'none':'inset(0 0 0 '+v+'%)';
    $('#spin-curve-zero').style.clipPath='inset(0 '+(100-v)+'% 0 0)';
  }
  function plot(){
    const isSpin=stage==='spin',i=choices[stage];
    const samples=$('#ray-samples'),sampleMode=stage==='shift';
    put('#outline-label',sampleMode?tr('光线取样','Ray samples'):tr('捕获边界','Boundary'));
    samples.hidden=!sampleMode||!curves.shift||!pair.hidden;
    if(sampleMode){
      boundary.hidden=false;boundary.setAttribute('aria-pressed',String(!samples.hidden));
      $('#spin-curve-zero').hidden=$('#spin-curve-current').hidden=true;
      $('#spin-caption').hidden=samples.hidden;
      if(samples.hidden)return;
      $$('.sample-ray').forEach((b,k)=>{
        const p=window.rayStudy.ringSamples[i][k];
        b.style.left=p.x+'%';b.style.top=p.y+'%';
        b.textContent='g = '+(1+(p.g-1)*gain/2).toFixed(3);
        b.setAttribute('aria-label',tr('在三维中追踪','Trace in 3D · ')+(k?tr('远离侧','receding'):tr('迎面侧','approaching'))+' · '+b.textContent);
      });
      put('#spin-caption',tr('两个取样点都在半径 8 M 处。标记按合成前的相机坐标定位，数字为当前显示强度下的频率比。点击可追踪光路。','Both rays meet the disk at 8 M. Markers use pre-composite camera coordinates and show the applied frequency ratio. Select either to trace it in 3D.'));
      return;
    }
    const available=isSpin?!!outlines:stage==='bend'&&edges.length===4;
    const show=available&&curves[stage],left=$('#spin-curve-zero'),right=$('#spin-curve-current');
    boundary.hidden=!available;boundary.setAttribute('aria-pressed',String(!!show));
    left.hidden=!show||pair.hidden;right.hidden=!show;$('#spin-caption').hidden=!show;
    if(!show)return;
    const data=k=>isSpin?outlines[tokens[k]]:edges[k].xy;
    const line=k=>data(k).map(([x,y],j)=>(j?'L':'M')+x+','+y).join('')+'Z';
    right.querySelector('path').setAttribute('d',line(i));left.querySelector('path').setAttribute('d',line(refIndex()));
    const mid=k=>{const xs=data(k).map(p=>p[0]);return (Math.max(...xs)+Math.min(...xs))/2};
    const delta=(mid(i)-mid(refIndex())).toFixed(1);
    const note=isSpin?tr('相对零自转，中心向右移动 '+delta+' 像素。','Its center moves '+delta+' px right relative to zero spin.'):
      tr('根据临界碰撞参数 b = 3√3 M 计算，横向宽度为 '+edges[i].diameter.toFixed(1)+' 像素。','At b = 3√3 M the boundary spans '+edges[i].diameter.toFixed(1)+' px horizontally.');
    put('#spin-caption',tr('绿线表示镜头合成前的捕获边界，按 4K 画幅计算。','Green marks the capture boundary before compositing, measured in the 4K frame. ')+note);
  }
  let request=0;
  function zoomFrame(){
    const i=choices[stage],src=path(i,'full'),ticket=++request;
    const name=stamp(stage,i,gain);
    const before=[viewer.scrollLeft,viewer.scrollTop];
    full.style.visibility='hidden';
    full.width=3840;full.height=2160;
    showImage(full,src,name);
    $('#download').href=src;$('#download').download='Sounding-S1-F108-'+src.split('/').at(-1);
    put('#zoom-title',tr('加载 4K…','Loading 4K…'));
    full.decode().then(()=>{
      if(ticket!==request)return;
      full.style.visibility='';put('#zoom-title',stage==='shift'?'4K · '+gain*50+'%':'S1 · F108 · 4K');
      if(viewer.classList.contains('actual'))viewer.scrollTo(...before);
    }).catch(()=>{if(ticket===request)put('#zoom-title',tr('载入失败，请重试','Could not load. Retry.'))});
    press('#spin-zoom-steps button',i);
  }
  function describe(i){
    let metric,reading,copy,fine;
    if(stage==='bend'){
      const alpha=2*Math.asin(3*Math.sqrt(3)*masses[i]/Kerr.CAMERA_R*Math.sqrt(1-2*masses[i]/Kerr.CAMERA_R))*180/Math.PI;
      metric=tr('捕获区角直径','Shadow diameter');reading=alpha.toFixed(2)+'°';
      copy=tr('质量为原片的 '+Math.round(100*masses[i])+'%。黑洞周围的临界光线对应 b = 3√3 M，质量越大，捕获区越宽。','At '+Math.round(100*masses[i])+'% of the original black hole mass, the shadow spans '+alpha.toFixed(2)+'° at the camera. The critical impact parameter grows in proportion to mass.');
      fine=tr('黑洞不自转。盘面大小、发光纹理和相机固定。每档重新计算光路、轨道速度和频移。','Zero spin. The camera, disk size and emission pattern stay fixed. Each frame recomputes the orbits, light paths and frequency shifts.');
    }else if(stage==='spin'){
      metric=tr('盘内缘 · ISCO','Disk edge · ISCO');reading=Kerr.isco(spins[i]).toFixed(2)+' M';
      copy=tr(...spinNotes[i]);
      fine=tr('四档由同一套 Kerr 求解器独立渲染。原片使用无自转模型的预计算光路表。','All four frames use the same Kerr solver. The film used precomputed paths for a non-spinning hole.');
    }else{
      metric=tr('显示频率比 · 8 M','Applied g at 8 M');reading=window.rayStudy.ringSamples[i].map(p=>(1+(p.g-1)*gain/2).toFixed(3)).join(' / ');
      copy=gain===0?tr('关闭频移后，盘面处处使用 g = 1，保留引力透镜。','With shifts off, the disk uses g = 1 everywhere. Gravitational bending remains.'):
        gain===1?tr('半强度把计算出的频移与无频移画面之间的差异减半，显示频率比为 1 + 0.5(g − 1)。','Half strength uses 1 + 0.5(g − 1) for color and brightness. It is a grading choice.'):
        tr('全强度使用每个交点算出的频率比 g，辐射强度按 g⁴ 缩放。','Full strength uses the frequency ratio g at each disk crossing. Integrated intensity scales as g⁴.');
      fine=tr('仰角从盘面量起，自转固定为 0.6。左、右两侧在同一半径取样。强度只改变着色。','At spin 0.6, compare left and right at the same radius. Elevation is measured above the disk. Strength affects shading only.');
    }
    put('#metric-label',metric);put('#spin-isco',reading);put('#spin-description',copy);put('.spin-fine',fine);
  }
  function sync(follow=true){
    const i=choices[stage],lbl=labelFor(stage),sid=stage==='shift';
    const current=stamp(stage,i,gain),ref=stamp(stage,refIndex(),referenceGain());
    dial.value=i;track(dial);dial.setAttribute('aria-valuetext',current);
    put('#param-label',lbl);put('#spin-val',value(stage,i));put('#spin-mark',current);put('#ref-mark',ref);
    $('.shift-gain').hidden=!sid;press('#gains button',gain);
    $('#spin-zoom-steps').setAttribute('aria-label',lbl);
    for(const group of ['#spin-stops','#spin-zoom-steps','.study-frames']){
      $$(group+' button').forEach((button,k)=>{
        const txt=value(stage,k);
        if(group==='.study-frames'){
          const img=button.firstElementChild;
          if(img.getAttribute('src')!==path(k,'thumb'))img.src=path(k,'thumb');
        }else button.textContent=txt;
        button.setAttribute('aria-label',lbl+' '+txt);
        button.setAttribute('aria-pressed',String(k===i));
      });
    }
    const allow=sid||i!==refIndex();
    compare.disabled=!allow;
    pair.hidden=!(allow&&comparisons[stage]);
    const cmp=stage==='bend'?tr('对比原质量','Compare 1×'):stage==='spin'?tr('对比零自转','Compare to 0'):
      (gain?tr('对比无频移','Compare 0%'):tr('对比全频移','Compare 100%'));
    put('#compare-copy',cmp);
    compare.setAttribute('aria-pressed',String(!pair.hidden));wipe.setAttribute('aria-label',cmp);
    showImage(preview,path(i),current);
    if(!pair.hidden)showImage(base,source(stage,refIndex(),referenceGain()),ref);
    describe(i);wipe.value=cut[stage];updateWipe();plot();loadState();
    if(!zoomSteps.hidden)zoomFrame();
    $$('#spin-evidence tbody tr').forEach((row,k)=>row.setAttribute('aria-current',String(k===choices.spin)));
    const a=stage==='spin'?spins[i]:(sid?0.6:0),mass=stage==='bend'?masses[i]:1;
    const inclination=sid?angles[i]:Kerr.CAMERA_INCLINATION;
    put('#linked-values',tr('光路初值','Ray settings')+'   /   '+(stage==='bend'?value(stage,i)+' · ':'')+'a* = '+a+'   ·   '+Number(inclination.toFixed(1))+'°'+(sid?'   ·   '+gain*50+'%':''));
    if(follow)window.rayStudy.follow({stage,a,mass,inclination,angleIndex:choices.shift,d:sid?gain/2:1});
  }
  function choose(i){choices[stage]=i;sync();updateURL()}
  function activate(key,write=false,focus=false){
    const last=stage;stage=key;
    const sticky=last&&tabs.getBoundingClientRect().top<=$('header').offsetHeight+2;
    for(const name of stages){
      const on=name===stage,button=$('#tab-'+name);
      button.setAttribute('aria-selected',String(on));button.tabIndex=on?0:-1;
      $('#panel-'+name).hidden=!on;
    }
    if(last!==stage)$('#'+stage+' .experiment-intro').after(board);
    if(focus)$('#tab-'+stage).focus({preventScroll:true});
    sync();if(write)updateURL();
    if(write&&sticky&&last!==stage)$('#'+stage).scrollIntoView({block:'start',behavior:'instant'});
  }
  stages.forEach((key,i)=>{
    const btn=$('#tab-'+key);
    btn.onclick=()=>activate(key,true);
    btn.onkeydown=e=>{
      const step={ArrowRight:1,ArrowLeft:-1,Home:-i,End:2-i}[e.key];
      if(step===undefined)return;
      e.preventDefault();activate(stages[(i+step+3)%3],true,true);
    };
  });
  zoomSteps.replaceChildren();
  for(let i=0;i<4;i++){
    const btn=document.createElement('button');btn.type='button';zoomSteps.append(btn);
    const im=new Image(256,144);im.alt='';im.loading='lazy';
    $$('.study-frames button')[i].append(im);
    for(const b of [btn,$$('#spin-stops button')[i],$$('.study-frames button')[i]])b.onclick=()=>choose(i);
  }
  dial.oninput=()=>choose(+dial.value);
  $$('#gains button').forEach((b,i)=>b.onclick=()=>{gain=i;sync();updateURL()});
  compare.onclick=()=>{comparisons[stage]=!comparisons[stage];if(stage==='shift')curves.shift=false;sync(false)};
  boundary.onclick=()=>{
    curves[stage]=!curves[stage];
    if(stage==='shift'){comparisons.shift=false;sync(false)}else plot();
  };
  $$('.sample-ray').forEach((b,k)=>b.onclick=()=>{
    window.rayStudy.pickRing(k,true);
    $('#ray-workspace').scrollIntoView({block:'start'});
  });
  wipe.oninput=updateWipe;
  $('#jump-ray').onclick=()=>$('#ray-workspace').scrollIntoView({block:'start'});
  $('#spin-full').onclick=()=>{zoomSteps.hidden=false;zoomFrame();zoom.showModal();magnify(false)};
  zoom.addEventListener('close',()=>{
    request++;full.style.visibility='';full.alt=originalAlt;zoomSteps.hidden=true;
    full.removeAttribute('width');full.removeAttribute('height');
  });
  zoom.addEventListener('keydown',e=>{
    if(zoomSteps.hidden||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();choose(Math.min(3,Math.max(0,choices[stage]+(e.key==='ArrowLeft'?-1:1))));
  });
  $('#language').addEventListener('click',()=>sync(false));
  $$('[data-spin-go]').forEach(b=>b.onclick=()=>{
    choices.spin=+b.dataset.spinGo;activate('spin',true);
    $('#spin').scrollIntoView({block:'start'});
  });
  function openAnchor(){
    const key=location.hash.slice(1);
    if(stages.includes(key)){
      activate(key);
      requestAnimationFrame(()=>$('#'+key).scrollIntoView({block:'start',behavior:'instant'}));
    }
  }
  addEventListener('hashchange',openAnchor);
  activate(modeFromHash());
  openAnchor();
  for(const [file,set] of [['assets/spin/contours.json',v=>outlines=v],['assets/studies/edges.json',v=>edges=v]]){
    fetch(file).then(r=>r.json()).then(v=>{set(v);plot()}).catch(()=>{});
  }
})();
