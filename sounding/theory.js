'use strict';
// "Follow a single ray": controls and live formulas. The numbers come from kerr.js;
// the 3D drawing is ray-scene.js, which only receives the solved path.
(()=>{
  const RAD=Math.PI/180, SPAN=10**5.6-1;
  // Opposite-side sightlines from the S1 camera. For each tilt, solve for
  // an emitting radius of 8 M. x and y are pre-composite sensor percentages.
  const ringSamples=[[{"b":7.7454375616956685,"g":1.2088698286262298,"x":36.8740280219,"y":52.5220864481,"side":-1},{"b":8.671289831211745,"g":0.5970976354813247,"x":64.3423791744,"y":40.6760577794,"side":1}],[{"b":8.988019431769144,"g":1.2446249641036025,"x":34.6655475484,"y":52.7314967382,"side":-1},{"b":9.398177920527601,"g":0.5989086282890351,"x":65.5395532311,"y":39.7702959132,"side":1}],[{"b":9.14794152308032,"g":1.0860112034616767,"x":34.3799644041,"y":52.7585760128,"side":-1},{"b":9.361794447171551,"g":0.6496439205220784,"x":65.4794788453,"y":39.8157471886,"side":1}],[{"b":9.173578437191251,"g":0.8746921479788415,"x":34.3341525554,"y":52.7629199373,"side":-1},{"b":9.221831345328146,"g":0.7637580113705238,"x":65.2485314759,"y":39.9904781053,"side":1}]];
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
  function critical(a,v,inc){
    if(a===0)return 3*Math.sqrt(3);
    const key=a+'|'+v+'|'+inc;
    if(!cache.has(key)){
      if(cache.size>400)cache.clear();
      cache.set(key,Kerr.criticalAim(a,v*RAD,inc));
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
    const a=stage==='bend'?0:state.a, v=(state.v===0 && a===0) ? .01 : state.v;
    const {mass,inclination}=frame;
    const bc=critical(a,v,inclination);
    const inward=Math.min(1.1e-5,(bc-.3)/SPAN);
    const b=state.ring!=null&&stage==='shift'&&a===.6?ringSamples[frame.angleIndex][state.ring].b:bc+(s<0?-inward:2e-5)*(10**(Math.abs(s)*.0056)-1);
    const ray=Kerr.trace({a,b,mass,inclination,v:v*RAD,atLimit:s===0});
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
    $('#use-frame').hidden=Math.abs(a-frame.a)<1e-5 && Math.abs(d-frame.d)<1e-5;
    $('#ray-workspace').dataset.stage=stage;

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
      button.setAttribute('aria-pressed',stage==='shift'&&state.ring!=null?i===state.ring:p.s===s&&(p.v===undefined||p.v===state.v));
    });
    const toReference=p=>p.map(x=>x*mass);
    window.rayScene?.update({points:mass===1?ray.points:ray.points.map(toReference),spin:a,isco:ray.isco*mass,
      mass,inclination,gain:d,mode:stage,
      hit:hit?toReference(hit.pos):null,fate,en,g:shifted,mixed:d!==1});
  }
  function apply(p){
    Object.assign(state,p);
    aim.value=state.s;side.value=state.v;
    render();
  }
  // Discrete film samples initialize the continuous single-ray controls.
  let frame;
  const saved={};
  function follow(next){
    const stage=next.stage, changed=!frame||stage!==frame.stage;
    if(changed&&frame)saved[frame.stage]={s:state.s,v:state.v,ring:state.ring};
    frame=next;
    if(changed){
      state.stage=stage;
      const initial=presets[stage][first[stage]][1];
      Object.assign(state,saved[stage]||{v:-52,...initial,ring:stage==='shift'?0:null});
      stages.forEach(key=>$('#math-'+key).hidden=key!==stage);
    }
    state.a=next.a;state.d=next.d;
    spin.value=state.a;doppler.value=state.d;
    if(stage==='shift'&&state.ring!=null)pickRing(state.ring);else apply({});
  }
  function pickRing(i,fromImage=false){
    if(fromImage){state.d=frame.d;doppler.value=frame.d}
    const sample=ringSamples[frame.angleIndex][i],v=sample.side*80;
    state.a=.6;spin.value=state.a;
    const bc=critical(.6,v,frame.inclination);
    apply({v,s:offset(sample.b-bc),ring:i});
  }
  window.rayStudy={follow,pickRing,ringSamples};
  $('#use-frame').onclick=()=>follow(frame);
  aim.oninput=()=>{state.ring=null;state.s=+aim.value;render()};
  side.oninput=()=>{state.ring=null;state.v=+side.value;render()};
  spin.oninput=()=>{state.ring=null;state.a=+spin.value;render()};
  doppler.oninput=()=>{state.d=+doppler.value;render()};
  $$('#ray-presets button').forEach((button,i)=>button.onclick=()=>{
    if(state.stage==='shift'&&i<2&&state.a===.6)pickRing(i);
    else apply({...presets[state.stage][i][1],ring:null});
  });
  $('#language').addEventListener('click',render);

})();
