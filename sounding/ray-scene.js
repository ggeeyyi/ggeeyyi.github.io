/* A perspective, orbitable coordinate view of individual Kerr null geodesics.
   The solver supplies (r sin(theta) cos(phi), r sin(theta) sin(phi), r cos(theta)).
   We draw those world points without lensing them a second time. */
(() => {
  'use strict';
  const host=document.getElementById('ray-scene'), canvas=document.getElementById('ray');
  if(!host || !canvas) return;
  const ctx=canvas.getContext('2d',{alpha:false});
  const layer=document.createElement('canvas'), bg=layer.getContext('2d',{alpha:false});
  const css=document.createElement('style');
  css.textContent='' +
    '#ray-scene{isolation:isolate;overflow:hidden;position:relative;background:#06090d;user-select:none;-webkit-user-select:none}' +
    '#ray-scene canvas#ray{position:absolute;inset:0;display:block;width:100%;height:100%;cursor:grab;border:none;touch-action:pan-y;max-width:none;outline-offset:-3px}' +
    '#ray-scene canvas#ray:active{cursor:grabbing}' +
    '#ray-scene .rs-tools,#ray-scene .rs-tip,#ray-scene .rs-key{position:absolute;display:flex;align-items:center;font:400 12px/1.3 var(--sans,sans-serif);color:#c4ccd5;text-shadow:0 1px 3px #000;pointer-events:none}' +
    '#ray-scene .rs-tools{top:13px;right:14px;gap:3px;background:#0b0d11a8;border:1px solid #ffffff20;border-radius:23px;padding:2px;pointer-events:auto;backdrop-filter:blur(7px)}' +
    '#ray-scene .rs-tools button{width:32px;height:32px;color:#e4e8eb;display:grid;place-items:center;border-radius:50%;cursor:pointer;transition:background .15s}' +
    '#ray-scene .rs-tools button:hover{color:#c9f87b;background:#ffffff1c}#ray-scene .rs-tools button:disabled{opacity:.38;cursor:default}' +
    '#ray-scene .rs-tools svg,#ray-scene .rs-tip svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}' +
    '#ray-scene .rs-tip{top:23px;left:19px;gap:7px;color:#b7c0cc;transition:opacity .25s}' +
    '#ray-scene .rs-key{left:17px;bottom:15px;gap:15px;white-space:nowrap}' +
    '#ray-scene .rs-key span{display:flex;align-items:center;gap:6px}' +
    '#ray-scene .rs-key i{width:15px;height:0;border-top:2px solid #c7fb6b;display:inline-block}' +
    '#ray-scene .rs-key span:nth-child(2) i{border-top:1.5px dashed #fac582}' +
    '#ray-scene .rs-key span:nth-child(3) i{height:10px;width:10px;border-radius:100%;background:#010204;border:1px solid #b7c6da}' +
    '#ray-scene .rs-axis{position:absolute;right:16px;bottom:14px;font:400 11px/1.4 var(--mono,monospace);color:#a2abb8;pointer-events:none}' +
    '@media(max-width:660px){#ray-scene .rs-key{gap:11px;font-size:11px;left:12px;bottom:11px}#ray-scene .rs-tip{left:12px;top:18px;font-size:11px;gap:4px}#ray-scene .rs-tools{top:8px;right:9px;gap:1px}#ray-scene .rs-tools button{width:30px;height:30px}#ray-scene .rs-axis{display:none}}' +
    '@media(max-width:380px){#ray-scene .rs-tip svg{display:none}}';
  document.head.appendChild(css);
  const svg=d=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>';
  const paths={pause:'M9 5v14 M15 5v14',play:'M7 4l13 8-13 8Z',out:'M5 12h14',in:'M5 12h14 M12 5v14',reset:'M4 4v6h6 M4 10a8.3 8.3 0 1 1 .6 6',hand:'M4 8.5l1.8-3m-1.8 3l3.5.4 M4 8.5c3.6-6 12.9-5.4 16 1.5M20 15.5l-1.8 3m1.8-3l-3.5-.4 M20 15.5c-3.6 6-12.9 5.4-16-1.5'};
  const elem=(tag,cls)=>{const e=document.createElement(tag);e.className=cls;host.appendChild(e);return e};
  const tip=elem('span','rs-tip'),keys=elem('div','rs-key'),scaleText=elem('div','rs-axis'),bar=elem('div','rs-tools');
  const controls={};
  for(const id of ['play','out','in','reset']){
    const b=document.createElement('button');b.type='button';b.innerHTML=svg(paths[id]);b.className='rs-'+id;
    bar.appendChild(b);controls[id]=b;
  }
  const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const distance=40,defaultYaw=1.91,defaultPitch=.53;
  let model=null,w=0,h=0,ratio=1,unit=1,cx=0,cy=0,az=defaultYaw,el=defaultPitch,zoom=1;
  let cosA,sinA,cosE,sinE,dirty=true,playing=!motion.matches,visible=false,raf=0,last=0,phase=.35;
  let diskExtent=11.8,points=[],lengths=[],total=0,grip=null,preview=false,settleId=0;
  function i18n(){
    const en=model?.en;
    const txt=(cn,eng)=>en?eng:cn;
    const labels={play:playing?txt('暂停光点','Pause ray'):txt('播放光点','Play ray'),out:txt('缩小','Zoom out'),in:txt('放大','Zoom in'),reset:txt('复位视角','Reset view')};
    for(const [k,b] of Object.entries(controls)){b.title=labels[k];b.setAttribute('aria-label',labels[k])}
    controls.play.innerHTML=svg(paths[playing?'pause':'play']);
    tip.innerHTML=svg(paths.hand)+txt('拖动旋转','Drag to orbit');
    keys.innerHTML=[txt('光路','Ray'),txt('盘内缘','Inner edge'),txt('事件视界','Horizon')].map(t=>'<span><i></i>'+t+'</span>').join('');
    canvas.tabIndex=0;
    canvas.setAttribute('aria-label',txt('三维光路示意图。拖动或用方向键旋转，按加减号缩放，按 Home 复位。','3D ray path. Drag or use arrows to orbit, plus and minus to zoom, Home to reset.'));
    canvas.setAttribute('role','img');
  }
  function camera(){
    w=host.clientWidth;h=host.clientHeight;
    if(!w||!h)return;
    ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(1700000/(w*h)));
    const pw=Math.round(w*ratio),ph=Math.round(h*ratio);
    if(pw!==canvas.width||ph!==canvas.height){canvas.width=pw;canvas.height=ph}
    ctx.setTransform(ratio,0,0,ratio,0,0);
    unit=Math.min(w/22,h/15.8)*zoom;
    cx=w*.5;cy=h*.517;
    cosA=Math.cos(az);sinA=Math.sin(az);cosE=Math.cos(el);sinE=Math.sin(el);
    // Frame distant intersections at 1×. Keep the scale stable when orbiting manually.
    if(model.hit){
      const [x,y]=model.hit,a=Math.cos(defaultYaw)*x+Math.sin(defaultYaw)*y;
      const k=distance/(distance-Math.cos(defaultPitch)*a);
      const px=Math.abs(k*(Math.cos(defaultYaw)*y-Math.sin(defaultYaw)*x));
      const py=Math.abs(k*Math.sin(defaultPitch)*a);
      unit=Math.min(unit,zoom*(w*.5-28)/Math.max(px,.1),zoom*(h*.48-54)/Math.max(py,.1));
    }
    controls.in.disabled=zoom>=2.49;controls.out.disabled=zoom<=.661;
    scaleText.textContent=zoom.toFixed(2)+'×';
  }
  function project(x,y,z){
    const a=cosA*x+sinA*y,depth=cosE*a+sinE*z;
    const k=unit*distance/(distance-depth);
    return [cx+k*(cosA*y-sinA*x),cy+k*(sinE*a-cosE*z),depth];
  }
  function segment(c,a,b){c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1])}
  function line(c,col,size=1,dashes=[]){
    c.strokeStyle=col;c.lineWidth=size;c.setLineDash(dashes);c.stroke();c.setLineDash([]);
  }
  function circle(c,x,y,r,fill,stroke,width=1){
    c.beginPath();c.arc(x,y,r,0,TAU);
    if(fill){c.fillStyle=fill;c.fill()}if(stroke)line(c,stroke,width);
  }
  function halo(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);for(const [p,v] of color)g.addColorStop(p,v);
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function loop(c,r,z=0,n=170,from=0,sweep=TAU){
    c.beginPath();
    for(let i=0;i<=n;i++){
      const a=from+i*sweep/n,p=project(r*Math.cos(a),r*Math.sin(a),z);
      if(!i)c.moveTo(p[0],p[1]);else c.lineTo(p[0],p[1]);
    }
  }
  function arrow(c,a,b,col,s=6){
    c.save();c.translate(b[0],b[1]);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
    c.beginPath();c.moveTo(-s,-s*.53);c.lineTo(0,0);c.lineTo(-s,s*.53);
    c.lineCap='round';line(c,col,1.65);c.restore();
  }
  // Procedural polar texture. Advected streaks are drawn on the equatorial
  // plane, so the plane foreshortens and occludes the ray as the camera orbits.
  let seed=3377;
  const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
  const stars=Array.from({length:520},()=>[rand(),rand(),rand(),rand()]);
  const bands=Array.from({length:550},()=>{
    const u=rand(),arc=rand();
    return [u*u,rand()*TAU,.04+arc*arc*1.95,.13+rand()*.87,rand(),rand()];
  });
  const horizon=()=>(model.mass||1)*(1+Math.sqrt(Math.max(0,1-model.spin**2)));
  function backdrop(){
    const c=bg,q=preview?Math.min(1,ratio):ratio;
    layer.width=Math.round(w*q);layer.height=Math.round(h*q);c.setTransform(q,0,0,q,0,0);
    c.fillStyle='#05070b';c.fillRect(0,0,w,h);
    halo(c,cx,cy,Math.max(w,h)*.72,[[0,'#1a252e'],[.52,'#0c121a'],[1,'#06090e']]);
    for(const [u,v,r,l] of stars){
      const x=(((u+.077*az)%1+1)%1)*w,y=(((v+.16*el)%1+1)%1)*h;
      c.fillStyle='rgba(207,224,245,'+(.12+.43*l*l)+')';
      const size=.38+r*r*1.04;c.fillRect(x,y,size,size);
    }
    const rs=horizon(),hole=unit*rs/Math.sqrt(1-rs*rs/distance**2);
    const inner=model.isco;
    // Reference grid, rings and poles are positioned in the same coordinate frame as the ray.
    c.save();
    const mask=c.createRadialGradient(cx,cy,unit*2,cx,cy,unit*14.2);
    mask.addColorStop(0,'#8bacc93e');mask.addColorStop(.65,'#90b6d133');mask.addColorStop(1,'#839fba00');
    for(let i=2;i<=16;i+=2){loop(c,i);line(c,mask,.66)}
    c.beginPath();
    for(let i=0;i<32;i++){
      const t=TAU*i/32;
      segment(c,project(1.25*Math.cos(t),1.25*Math.sin(t),0),project(16*Math.cos(t),16*Math.sin(t),0));
    }
    line(c,mask,.55);c.restore();
    c.beginPath();segment(c,project(0,0,-6.7),project(0,0,6.55));line(c,'#9db3d17a',.9,[3,5]);
    const zTip=project(0,0,6.55);
    arrow(c,project(0,0,6),zTip,'#b1bfd4a6',5);
    c.font='italic 15px Georgia,serif';c.fillStyle='#cfdef3cc';c.fillText(model.spin>0?'a':'z',zTip[0]+8,zTip[1]+5);
    // A faint disk, not an observer's lensed image. Truncate its outer fade in this cutaway.
    c.save();c.globalCompositeOperation='lighter';
    const tint=model.mode==='shift';
    const frontEdge=diskExtent;
    const n=preview?38:105;
    for(let k=0;k<n;k++){
      const u=(k+.5)/n,r=inner+(frontEdge-inner)*u;
      const col='rgba(222,149,79,'+(.18*(1-u)**1.5*(.22+Math.min(1,u*9)))+')';
      loop(c,r,0,preview?70:144);line(c,col,(frontEdge-inner)/n*unit*1.32);
    }
    for(let j=0;j<bands.length;j+=preview?3:1){
      const [u,t,span,gain,weight,jit]=bands[j],r=inner+.04+(frontEdge-inner)*u;
      const N=Math.ceil(span*(preview?8:19))+3;
      c.beginPath();
      for(let i=0;i<=N;i++){
        const th=t+span*i/N,rr=r+.034*Math.sin(2*th+10*jit)+.061*(i/N-.5);
        const p=project(rr*Math.cos(th),rr*Math.sin(th),.018*(jit-.5));
        if(!i)c.moveTo(p[0],p[1]);else c.lineTo(p[0],p[1]);
      }
      const amp=(.08+.45*gain*gain)*(.35+Math.min(1,12*u))*(1-u)**1.3;
      const approach=Math.sin(-t-span*.5)*Math.cos((model.inclination||0)*Math.PI/180); // The physical camera stays near +X as the diagram turns.
      const color=tint&&model.gain>0&&approach>.05?'146,199,255':weight>.58?'255,205,134':'234,141,72';
      line(c,'rgba('+color+','+amp+')',.36+weight*.88);
    }
    c.restore();
    loop(c,inner);line(c,'#ffdaa4cf',1.15,[5,4]);
    // The black part of the coordinate sphere is opaque. Its apparent
    // radius includes the perspective of a tangent line, not the shadow radius.
    halo(c,cx,cy,hole*1.85,[[0,'#050608'],[.51,'#090a0fdf'],[.56,'#d9996040'],[.72,'#de934f13'],[1,'#c4855500']]);
    c.save();c.shadowColor='#f2a76799';c.shadowBlur=7*q;
    circle(c,cx,cy,hole,'#010103','#fbcd9fb5',1.22);c.restore();
    const rim=c.createRadialGradient(cx,cy-hole*.1,hole*.56,cx,cy,hole);
    rim.addColorStop(0,'#000103');rim.addColorStop(.79,'#030406');rim.addColorStop(.965,'#111015');rim.addColorStop(1,'#6d5443');
    circle(c,cx,cy,hole-.2,rim);
    // A near-side inner edge can pass in front of the horizon in this coordinate view.
    // Restore that part of the dashed edge after hiding the far side.
    if (Math.abs(sinE)*inner < rs*1.05){
      c.save();c.beginPath();c.arc(cx,cy,hole,0,TAU);c.clip();
      loop(c,inner,0,93,az-Math.PI/2,Math.PI);line(c,'#ffdaa4b0',1.15,[5,4]);c.restore();
    }
    // A curved arrow identifies the sense of frame dragging.
    if(model.spin>.001){
      const z=rs+1.12;
      const a=az+.48,rad=1.45;
      loop(c,rad,z,54,a,TAU*.81);line(c,'#9fcbf7de',1.32);
      const at=t=>project(rad*Math.cos(t),rad*Math.sin(t),z);
      arrow(c,at(a+TAU*.78),at(a+TAU*.81),'#b5daff',6);
    }
  }
  function visibility(p,world){
    const rad=horizon(),rr=(p[0]-cx)**2+(p[1]-cy)**2;
    if(rr<(unit*rad)**2/(1-(rad/distance)**2) && p[2]<rad*rad/distance)return 0;
    const eyeZ=distance*sinE;
    if(world[2]*eyeZ<0){
      const t=-world[2]/(eyeZ-world[2]);
      const x=world[0]+t*(distance*cosE*cosA-world[0]),y=world[1]+t*(distance*cosE*sinA-world[1]);
      const r2=x*x+y*y;
      if(r2>model.isco**2 && r2<diskExtent**2)return 1;
    }
    return 2;
  }
  function drawRoute(){
    const c=bg;
    const pts=points.map(p=>{const s=project(...p);return [s,visibility(s,p)]});
    const styles=['','#d4f79b80','#d1ff78'];
    c.save();c.lineJoin=c.lineCap='round';
    for(const shade of [1,2]){
      c.beginPath();
      let started=false;
      for(let i=1;i<pts.length;i++){
        const [a,va]=pts[i-1],[b,vb]=pts[i];
        if(vb!==shade||!va){started=false;continue}
        if(!started)c.moveTo(...a.slice(0,2));
        c.lineTo(b[0],b[1]);started=true;
      }
      if(shade===2){
        line(c,'#03090db3',4.5);
        c.shadowColor='#a7ec55bc';c.shadowBlur=9;
      }
      line(c,styles[shade],shade===1?1.6:2.15,shade===1?[3,4]:[]);
      c.shadowBlur=0;
    }
    // Screen-space arrowheads are evaluated at equal distances in 3D.
    for(const f of [.17,.67,.89]){
      const b=sample(f),a=sample(f-.008);
      if(!b||!a)continue;
      const pb=project(...b),pa=project(...a);
      if(visibility(pb,b)===2 && Math.hypot(pb[0]-cx,pb[1]-cy)>unit*2.7 &&
          pb[0]>20&&pb[0]<w-20&&pb[1]>48&&pb[1]<h-37)arrow(c,pa,pb,'#dcff9d',6);
    }
    if(model.hit){
      const [x,y,z]=model.hit,at=project(x,y,z);
      if(visibility(at,model.hit)){
        const color=model.mode==='shift'&&model.g?(model.g>=1?'#9edcff':'#ffab87'):'#fff4ce';
        circle(c,at[0],at[1],5.8,'#06090eab',color,1.15);
        circle(c,at[0],at[1],2.55,color);
        if(at[0]>12&&at[0]<w-12&&at[1]>45&&at[1]<h-28){
          const text=model.mode==='shift'&&model.g?(model.mixed?(model.en?'Display ':'显示 '):'g = ')+model.g.toFixed(3):(model.en?'Disk crossing':'穿过盘面');
          c.font='500 12px "DM Sans","Sounding SC",sans-serif';
          const tw=c.measureText(text).width+15,sx=at[0]>cx?1:-1,dy=at[1]<cy?-1:1;
          const x1=clamp(at[0]+sx*28-(sx<0?tw:0),8,w-tw-8),y1=clamp(at[1]+dy*34,59,h-51);
          c.beginPath();segment(c,at,[x1+tw*.5,y1]);line(c,color+'b0',.85);
          c.beginPath();c.roundRect(x1,y1-11,tw,22,5);c.fillStyle='#080b10ed';c.fill();line(c,'#ffffff21',.7);
          c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(text,x1+tw*.5,y1+.3);
        }
      }
    }
    c.restore();
    const grd=c.createLinearGradient(0,0,0,h);
    grd.addColorStop(0,'#040609b0');grd.addColorStop(.17,'#04060900');grd.addColorStop(.83,'#04060900');grd.addColorStop(1,'#040609dd');c.fillStyle=grd;c.fillRect(0,0,w,h);
  }
  function sample(f){
    if(points.length<2||f<0||f>1)return null;
    const d=f*total;let lo=0,hi=lengths.length-1;
    while(hi-lo>1){const m=(hi+lo)>>1;if(lengths[m]<d)lo=m;else hi=m}
    const t=(d-lengths[lo])/(lengths[hi]-lengths[lo]||1);
    return points[lo].map((x,i)=>x+(points[hi][i]-x)*t);
  }
  function refresh(){
    camera();if(!w||!h)return;
    backdrop();drawRoute();dirty=false;
  }
  function render(now){
    raf=0;if(!model||!visible||document.hidden)return;
    if(dirty)refresh();
    if(!w||!h)return;
    if(last&&playing)phase=(phase+Math.min(55,now-last)/Math.max(4000,total*122))%1;
    last=now;
    ctx.drawImage(layer,0,0,w,h);
    const world=sample(phase);
    if(world){
      const [x,y,z]=project(...world),v=visibility([x,y,z],world);
      if(v){
        ctx.globalAlpha=v===1?.55:1;
        halo(ctx,x,y,14,[[0,'#f4ffe8'],[.15,'#dfff92ed'],[.45,'#c4ff6066'],[1,'#b0ff5400']]);
        circle(ctx,x,y,3.1,'white');
        ctx.globalAlpha=1;
      }
    }
    if(playing)queue();
  }
  function queue(){if(!raf&&visible&&!document.hidden&&model)raf=requestAnimationFrame(render)}
  function invalidate(fast=false){
    preview=fast;dirty=true;queue();clearTimeout(settleId);
    if(fast)settleId=setTimeout(()=>invalidate(false),115);
  }
  function setZoom(v){zoom=clamp(v,.66,2.5);invalidate()}
  function reset(){az=defaultYaw;el=defaultPitch;zoom=1;tip.style.opacity='';invalidate()}
  function rotate(dx,dy){
    az-=dx*.008;el=clamp(el+dy*.007,-1.48,1.48);
    tip.style.opacity='.46';invalidate(true);
  }
  function play(){playing=!playing;last=0;i18n();queue()}
  controls.in.onclick=()=>setZoom(zoom*1.23);controls.out.onclick=()=>setZoom(zoom/1.23);
  controls.reset.onclick=reset;controls.play.onclick=play;
  canvas.ondblclick=reset;
  canvas.onpointerdown=e=>{
    if(grip||e.button!==0)return;
    grip={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!grip||grip.id!==e.pointerId)return;
    rotate(e.clientX-grip.x,e.clientY-grip.y);grip.x=e.clientX;grip.y=e.clientY;
  };
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
    if(grip&&grip.id===e.pointerId){grip=null;invalidate()}
  };
  canvas.onkeydown=e=>{
    const keys={ArrowLeft:[-13,0],ArrowRight:[13,0],ArrowUp:[0,13],ArrowDown:[0,-13]};
    if(keys[e.key])rotate(...keys[e.key]);
    else if(['+','='].includes(e.key))setZoom(zoom*1.23);
    else if(e.key==='-')setZoom(zoom/1.23);
    else if(e.key==='Home')reset();
    else if(e.key===' ')play();
    else return;
    e.preventDefault();
  };
  new ResizeObserver(()=>invalidate()).observe(host);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;queue()},{rootMargin:'80px'}).observe(host);
  document.addEventListener('visibilitychange',()=>{last=0;queue()});
  motion.addEventListener('change',e=>{playing=!e.matches;last=0;i18n();queue()});
  document.fonts.ready.then(()=>invalidate());
  window.rayScene={update(data){
    const first=!model,sameLang=!first&&data.en===model.en;
    model=data;if(!sameLang)i18n();
    diskExtent=Math.min(23.2,Math.max(11.8,data.hit?Math.hypot(...data.hit)+2.1:0));
    points=data.points.filter(p=>p.length===3&&p.every(Number.isFinite)&&Math.hypot(...p)<26);
    lengths=[0];total=0;
    for(let i=1;i<points.length;i++){
      const x=points[i],y=points[i-1];total+=Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]);lengths.push(total);
    }
    invalidate(!first);
  }};
  i18n();
})();
