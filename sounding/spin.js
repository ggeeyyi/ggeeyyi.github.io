'use strict';
// Four camera-matched renders. Only real simulation samples are selectable.
(()=>{
  const root=$('#spin');
  const steps=[
    ['0', '0', '6.00', '成片选的就是这一档：暗影居中，构图均衡。黑洞不转，气体依旧在公转，朝相机运动的一侧更亮。','This is the setting chosen for the film. The shadow sits in the middle and the frame is balanced. The hole does not spin, but the gas still orbits, so its approaching side is brighter.'],
    ['0.6', '060', '3.83', '黑洞开始自转，盘的内缘从 6 M 收到 3.83 M。暗影略微偏向一侧，内侧亮弧向它靠拢。','The hole starts to spin and the inner disk edge moves in from 6 M to 3.83 M. The shadow shifts slightly to one side and the inner arc closes in on it.'],
    ['0.9', '090', '2.32', '顺着自转方向运行的气体可以更靠近黑洞。开启零自转对比，拖动分界线观察内侧亮弧。','Gas orbiting with the spin can travel closer to the hole. Compare with zero spin and drag the divider across the inner arc.'],
    ['0.998', '0998', '1.24', '接近极限自转时，顺行与逆行光路的差异最明显。在 4K 视图中切换档位，比较暗影两侧的轮廓。','Here the difference between prograde and retrograde light paths is strongest. Switch between 4K views to compare the edges of the shadow.']
  ];
  const dial=$('#spin-step'),pair=$('#spin-pair'),wipe=$('#spin-wipe'),compare=$('#spin-compare');
  const active=$('#spin-current'),wait=$('#spin-wait'),base=$('#spin-base');
  const zoomSpins=$('#spin-zoom-steps');
  const shotAlt=full.alt;
  let index=2, comparing=false, interacting=false, timer;
  const asset=(i,large=false)=>'assets/spin/'+steps[i][1]+(large?'-4k':'')+'.webp';
// These contours are the capture / escape transition measured by the CUDA solver.
// They are camera coordinates, independent of where luminous gas masks the shadow.
  const outlineButton=$('#spin-contour');
  let outlines,showOutline=false;
  function drawOutlines(){
    if(!outlines)return;
    const left=$('#spin-curve-zero'),right=$('#spin-curve-current');
    left.hidden=!showOutline||!comparing;right.hidden=!showOutline;
    $('#spin-caption').hidden=!showOutline;
    outlineButton.setAttribute('aria-pressed',showOutline);
    if(!showOutline)return;
    const line=i=>outlines[steps[i][1]].map(([x,y],k)=>(k?'L':'M')+x+','+y).join('')+'Z';
    left.querySelector('path').setAttribute('d',line(0));
    right.querySelector('path').setAttribute('d',line(index));
    right.style.clipPath=comparing?'inset(0 0 0 '+wipe.value+'%)':'none';
    left.style.clipPath='inset(0 '+(100-Number(wipe.value))+'% 0 0)';
    const mid=i=>{
      const xs=outlines[steps[i][1]].map(p=>p[0]);
      return (Math.max(...xs)+Math.min(...xs))/2;
    };
    const px=Math.abs(mid(index)-mid(0)).toFixed(1);
    if(index===0){
      put('#spin-caption',tr('绿线标出镜头合成前的光线捕获边界。零自转时，它接近一个圆。','Green marks the capture boundary before compositing. It is nearly circular at zero spin.'));
      return;
    }
    put('#spin-caption',tr(
      '绿线标出镜头合成前的光线捕获边界，盘面可能挡住它。以 4K 画幅计，相比零自转，边界左右端点的中点向右移动了 '+px+' 像素。',
      'Green shows the pre-composite capture boundary, which the disk can obscure. The midpoint of its horizontal span shifts by '+px+' px to the right from zero spin at 4K.'));
  }
  outlineButton.onclick=()=>{showOutline=!showOutline;drawOutlines()};
  fetch('assets/spin/contours.json').then(r=>r.json()).then(points=>{
    if(steps.every(s=>points[s[1]]?.length>=24)){
      outlines=points;outlineButton.hidden=false;
    }
  }).catch(()=>{outlineButton.hidden=true});

  const fromURL=()=>steps.findIndex(s=>s[0]===new URLSearchParams(location.search).get('spin'));
  if(fromURL()>=0)index=fromURL();
  let spinRequest=0;
  const fullInfo=()=>{
    const src=asset(index,true);
    const request=++spinRequest;
    if(full.getAttribute('src')!==src)full.src=src;
    full.style.visibility=full.complete&&full.naturalWidth?'visible':'hidden';
    full.decode().then(()=>{
      if(request!==spinRequest)return;
      full.style.visibility='visible';put('#zoom-title','S1 · F108 · 4K');
    }).catch(()=>{
      if(request!==spinRequest)return;
      put('#zoom-title',tr('加载失败，请重试','Retry loading'));
    });
    full.alt='Sounding · S1 · F108 · a* = '+steps[index][0];
    $('#download').href=src;
    $('#download').download='Sounding-S1-F108-spin-'+steps[index][0]+'-4k.webp';
    put('#zoom-title',full.complete?'S1 · F108 · 4K':tr('加载 4K…','Loading 4K…'));
    press('#spin-zoom-steps button',index);
  };
  function loadState(){
    clearTimeout(timer);
    const imgs=comparing?[active,base]:[active];
    const failed=imgs.some(i=>i.complete&&!i.naturalWidth);
    const ready=imgs.every(i=>i.complete&&i.naturalWidth);
    if(ready){wait.hidden=true;return}
    if(failed){
      put('#spin-wait',tr('图片加载失败，点击重试','Could not load. Retry'));
      wait.hidden=false;wait.disabled=false;return;
    }
    wait.disabled=true;
    timer=setTimeout(()=>{
      put('#spin-wait',tr('载入画面…','Loading…'));wait.hidden=false;
    },260);
  }
  wait.onclick=()=>{
    for(const img of [active,base]){
      if(img.complete&&!img.naturalWidth)img.src=img.src;
    }
    loadState();
  };
  active.onload=active.onerror=base.onload=base.onerror=loadState;
  function sync(){
    const [a,token,r,zh,eng]=steps[index];
    dial.value=index;track(dial);
    dial.setAttribute('aria-valuetext','a* = '+a);
    put('#spin-val',a);put('#spin-mark','a* = '+a);put('#spin-isco',r);
    put('#spin-description',tr(zh,eng));
    press('#spin-stops button',index);
    $$('#spin-evidence tbody tr').forEach((row,i)=>row.setAttribute('aria-current',i===index));
    active.alt=(index?'Kerr':'Schwarzschild')+' · a* = '+a;
    if(active.getAttribute('src')!==asset(index))active.src=asset(index);
    if(index===0)comparing=false;
    compare.disabled=index===0;
    compare.setAttribute('aria-pressed',comparing);
    pair.hidden=!comparing;
    wipe.setAttribute('aria-label',tr('对比零自转与所选自转','Compare the selected spin with zero'));
    if(!zoomSpins.hidden)fullInfo();
    loadState();
  }
  function setIndex(i){
    index=i;sync();
    const url=new URL(location.href);
    url.searchParams.set('spin',steps[index][0]);url.hash='spin';
    history.replaceState(null,'',url);
  }
  function updateWipe(){
    drawOutlines();
    pair.style.setProperty('--spin-cut',wipe.value+'%');
    $('#spin-pair .spin-stamp').style.visibility=+wipe.value<15?'hidden':'visible';
    $('#spin-mark').style.visibility=comparing && +wipe.value>85?'hidden':'visible';
  }
  dial.oninput=()=>{setIndex(+dial.value);updateWipe()};
  wipe.oninput=updateWipe;
  compare.onclick=()=>{
    comparing=!comparing;wipe.value=50;
    sync();updateWipe();
  };
  $$('#spin-stops button').forEach((b,i)=>b.onclick=()=>{setIndex(i);updateWipe()});
  zoomSpins.innerHTML=steps.map(s=>'<button type="button">'+s[0]+'</button>').join('');
  $$('#spin-zoom-steps button').forEach((b,i)=>b.onclick=()=>{setIndex(i);updateWipe()});
  $('#spin-full').onclick=()=>{
    zoomSpins.hidden=false;fullInfo();zoom.showModal();magnify(false);
  };
  zoom.addEventListener('close',()=>{spinRequest++;full.style.visibility='';full.alt=shotAlt;zoomSpins.hidden=true});
  zoom.addEventListener('keydown',e=>{
    if(zoomSpins.hidden || !['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    setIndex(Math.min(3,Math.max(0,index+(e.key==='ArrowLeft'?-1:1))));
    updateWipe();
  });
  $('#language').addEventListener('click',()=>{sync();updateWipe()});
  // Links elsewhere on the page can open a given spin.
  $$('[data-spin-go]').forEach(b=>b.onclick=()=>{
    setIndex(+b.dataset.spinGo);updateWipe();
    root.scrollIntoView({behavior:prefersStill.matches?'auto':'smooth'});
  });
  // Preload just the small comparison frames, never the 4K downloads.
  const warm=[];
  const prefetch=()=>{
    if(interacting)return;
    interacting=true;
    for(let i=0;i<steps.length;i++){
      const img=new Image();img.src=asset(i);warm.push(img);
    }
  };
  new IntersectionObserver(([entry],observer)=>{
    if(!entry.isIntersecting)return;
    observer.disconnect();prefetch();
  },{rootMargin:'300px'}).observe(root);
  sync();updateWipe();
})();
