'use strict';
// "Follow a single ray": controls and live formulas. The numbers come from kerr.js;
// the 3D drawing is ray-scene.js, which only receives the solved path.
(()=>{
  const RAD=Math.PI/180, SPAN=10**5.6-1;
  const stages=['bend','spin','shift'];
  const offset=x=>Math.round(Math.log10(x/2e-5+1)/.0056);     // slider units for b − b_c = x
  const presets={
    bend:[[['被捕获','Capture'],{s:-730}],[['绕行','Loop around'],{s:255}],[['逃逸','Escape'],{s:964}]],
    spin:[[['顺行','Prograde'],{s:255,v:-80}],[['逆行','Retrograde'],{s:255,v:80}],[['越过极区','Polar'],{s:255,v:8}]],
    shift:[[['迎面一侧','Approaching'],{s:offset(3),v:-80}],[['远离一侧','Receding'],{s:offset(2),v:80}],[['盘的远侧','Far side'],{s:offset(2),v:8}]]
  };
  const first={bend:1,spin:0,shift:0};
  const state={stage:'bend',s:255,v:-52,a:.9,d:1};
  const aim=$('#aim'),side=$('#side'),spin=$('#ray-spin'),doppler=$('#doppler');
  const cache=new Map();
  function critical(a,v){
    if(a===0)return 3*Math.sqrt(3);
    const key=a+'|'+v;
    if(!cache.has(key)){
      if(cache.size>400)cache.clear();
      cache.set(key,Kerr.criticalAim(a,v*RAD));
    }
    return cache.get(key);
  }
  const num=(x,n=2)=>x.toFixed(n).replace('-','−');
  // Warm white at g = 1, toward blue above and toward red below.
  function tint(g){
    const t=Math.max(-1,Math.min(1,(g-1)/.45));
    const mix=(a,b,k)=>Math.round(a+(b-a)*k);
    const warm=[255,233,205],to=t>0?[160,197,255]:[255,112,62],k=Math.abs(t);
    return 'rgb('+warm.map((c,i)=>mix(c,to[i],k)).join(',')+')';
  }
  function render(){
    const {stage,s}=state, d=stage==='shift'?state.d:1;
    const a=stage==='bend'?0:state.a, v=state.v===0&&a===0?.01:state.v;
    const bc=critical(a,v);
    const inward=Math.min(1.1e-5,(bc-.3)/SPAN);
    const b=bc+(s<0?-inward:2e-5)*(10**(Math.abs(s)*.0056)-1);
    const ray=Kerr.trace({a,b,v:v*RAD,atLimit:s===0});
    const fate=s===0?'critical':ray.fate, hit=ray.hit;
    const shifted=hit?1+(hit.g-1)*d:null;

    for(const input of [aim,side,spin,doppler])track(input);
    const near=Math.abs(b-bc)<.01;
    put('#v-delta',(s>0?'+':'')+num(b-bc,s===0?0:Math.abs(b-bc)<.00001?8:near?6:3)+' M');
    put('#limit-meaning',s<0?tr('低于临界值，光被捕获','Below the limit · capture'):
      s>0?tr('高于临界值，光能逃逸','Above the limit · escape'):tr('临界光路','Critical path'));
    $('#v-delta').style.color=s<0?'#ffa586':s>0?'var(--green)':'var(--amber)';
    const scale=$('.orbit-scale');
    scale.style.setProperty('--rh',ray.horizon/6*100+'%');
    scale.style.setProperty('--ri',ray.isco/6*100+'%');
    const mix=$('#shift-mix');
    mix.hidden=!hit||d===1;
    if(hit&&d!==1)mix.textContent=tr('显示频移','Displayed shift')+'  1 + '+num(d,2)+' × (g − 1) = '+num(shifted,3);
    put('#aim-out',num(b,near?6:3)+' M');
    aim.setAttribute('aria-valuetext','b = '+b.toFixed(6)+' M');
    put('#side-out',num(state.v,0)+'°');
    put('#ray-spin-out',num(state.a,3));
    put('#doppler-out',num(d,2));
    $('#knob-spin').hidden=stage==='bend';
    $('#knob-doppler').hidden=stage!=='shift';

    const turns=num(ray.turns,2)+tr(' 圈',' turns');
    const where=hit?tr(' · 穿盘半径 ',' · disk crossing at ')+num(hit.r,2)+' M':'';
    put('#ray-fate',(fate==='capture'?tr('落入黑洞','Falls into the hole'):
      fate==='critical'?tr('绕着黑洞打转','Circling the hole'):
      tr('绕行 ','Escapes after ')+turns+tr('后逃逸',''))+where);
    $('#ray-fate').dataset.fate=fate;

    put('#v-b',num(b,near?5:3)+' M');put('#v-bc',num(bc,4)+' M');
    put('#v-rmin',fate==='capture'?'→ 2 M':num(ray.rMin,2)+' M');put('#v-turns',turns);
    put('#v-a',num(a,3));put('#v-xi',num(ray.xi,3));put('#v-eta',num(ray.eta,3));
    put('#v-bc2',num(bc,4)+' M');put('#v-rh',num(ray.horizon,3)+' M');put('#v-isco',num(ray.isco,3)+' M');
    put('#v-rhit',hit?num(hit.r,2)+' M':'—');put('#v-om',hit?num(hit.omega,4):'—');
    put('#v-ut',hit?num(hit.ut,3):'—');put('#v-g',hit?num(hit.g,3):'—');
    put('#v-g4',hit?'× '+num(hit.g**4,hit.g**4<.1?3:2):'—');
    const box=$('#tint');
    box.classList.toggle('none',!hit);
    if(hit){
      box.style.setProperty('--tint',tint(shifted));
      box.style.setProperty('--lum',Math.min(1,Math.max(.04,shifted**4/4)));
      const kind=Math.abs(shifted-1)<.005?tr('没有频移','no shift'):shifted>1?tr('蓝移','blueshift'):tr('红移','redshift');
      put('#tint-text',tr('相机看到：','At the camera: ')+kind+tr('，亮度 × ',', brightness × ')+num(shifted**4,2)+
        (d<1?tr('（强度 ',' (strength ')+num(d,2)+tr('）',')'):''));
    }else put('#tint-text',tr('这条光线没有落在发光的盘面上。','This ray does not meet the glowing part of the disk.'));
    box.setAttribute('aria-label',$('#tint-text').textContent);
    $('.math').style.setProperty('--k',a);

    const list=presets[stage];
    $$('#ray-presets button').forEach((button,i)=>{
      const [label,p]=list[i];
      button.textContent=tr(...label);
      button.setAttribute('aria-pressed',p.s===s&&(p.v===undefined||p.v===state.v));
    });
    window.rayScene?.update({points:ray.points,spin:a,isco:ray.isco,mode:stage,
      hit:hit?hit.pos:null,fate,en,g:shifted,mixed:d!==1});
  }
  function apply(p){
    Object.assign(state,p);
    aim.value=state.s;side.value=state.v;
    render();
  }
  function setStage(name,focus){
    state.stage=name;
    stages.forEach(key=>{
      const tab=$('#tab-'+key),on=key===name;
      tab.setAttribute('aria-selected',on);tab.tabIndex=on?0:-1;
      $('#panel-'+key).hidden=!on;
      if(on&&focus)tab.focus();
    });
    apply(presets[name][first[name]][1]);
  }
  stages.forEach((key,i)=>{
    const tab=$('#tab-'+key);
    tab.onclick=()=>setStage(key);
    tab.onkeydown=e=>{
      const move={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
      if(!move)return;
      e.preventDefault();setStage(stages[(i+move+3)%3],true);
    };
  });
  aim.oninput=()=>{state.s=+aim.value;render()};
  side.oninput=()=>{state.v=+side.value;render()};
  spin.oninput=()=>{state.a=+spin.value;render()};
  doppler.oninput=()=>{state.d=+doppler.value;render()};
  $$('#ray-presets button').forEach((button,i)=>button.onclick=()=>apply(presets[state.stage][i][1]));
  $('#language').addEventListener('click',render);
  setStage('bend');
})();
