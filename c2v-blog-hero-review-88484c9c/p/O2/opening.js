const SITE = '/nano-code2video-harness-blog/';
/* The opening of the hero figure, same structure, retimed.
   The drawing code is lifted from site/assets/lift.js (drawPrologue, prologueLight, prologueGels,
   prologueCallout, brief, hierarchy). What differs from lift.js is marked "CHANGED". */
(()=>{
 'use strict';
 const qs=new URLSearchParams(location.search);
 const ZH=qs.get('lang')==='zh', FROZEN=qs.has('t'), DBG=qs.has('dbg');
 const lang=(a,b)=>ZH?b:a;
 document.documentElement.lang=ZH?'zh-CN':'en';

 // ───────── One clock, in seconds. The value lift.js uses today is in the comment.
 const FPS=24, LAST=60, CLIP=61/FPS;          // steam.mp4: 61 frames
 const T={
  hookIn:.25, hookOut:3.3,     // hook sentence on the picture        (lift.js: rail only, 0–2)
  dimA:2, dimB:3.3,            // light retreats into the engines     (2 → 3.5)
  names:[3.3,3.9,4.5],         // Saturn V, Tower steel, South plume  (five names: 3.5 3.68 3.86 4.02 4.1)
  rest:5.1, restStep:.055,     // the other eleven pins, no names     (5.05, all at once, numbered)
  count:5.55,                  // "14 of 62 builder agents"           ("LIFTOFF / 14 BUILDERS" 4.92–6.89)
  litA:6.3, litB:7.05,         // light returns                       (7 → 8)
  replay:13,                   // the shot runs again from this frame (stays frozen on frame 60)
  sync:[6.45,7.35],            // all 14 pins answer together         (one white ping at 6.8)
  offA:8.15, offB:8.55,        // pins and number leave               (6.3 → 6.9, before the shot is back)
  briefA:8.3,                  // scrim                               (introEnd = 8)
  quoteIn:8.42, quoteOut:10.95, quoteGone:11.45,  // quote, then it shrinks into the dot (8 → 12.5, cross-fade)
  dotIn:11.1, showIn:11.4,     // "1 Showrunner agent"                (scaleStart = 12.5; label 12.83 → 13.75)
  end:12
 };
 const SCRIM=.45, NIGHT=.35, PLUMES=.45;   // (lift.js: .68, .62, 0 then .36)

 const lime='#b9e769', ink='#f6f8f9', bg='#06080b';
 const clamp=v=>Math.max(0,Math.min(1,v)), mix=(a,b,t)=>a+(b-a)*t;
 const smooth=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x))};
 const ease=(time,a,b)=>smooth((time-a)/(b-a));
 const cosineEase=(t,a,b)=>.5-.5*Math.cos(Math.PI*clamp((t-a)/(b-a)));
 const width16=16/9;

 const stage=document.getElementById('stage'), canvas=stage.querySelector('canvas'), c=canvas.getContext('2d',{alpha:false});
 const steam=document.getElementById('steam');
 const poster=new Image(); poster.src=SITE+'assets/launch.webp';
 const overlay=(a,fn)=>{if(a<=0)return;c.save();c.globalAlpha*=Math.min(1,a);fn();c.restore()};

 let W=1200,H=675,sm=false,scale=1,full=[0,0,W,H];
 let clock=0,playing=false,raf=0,last=0,failed=false,cued=false,drop=0;
 // Nothing shows before the first frame of the clip is drawn. (The cover of the live page is a later
 // frame of the shot, so showing it first would make the picture jump back when the clip starts.)
 canvas.style.opacity=0;

 function size(){
  const b=stage.getBoundingClientRect(); if(!b.width)return;
  sm=b.width<570; W=sm?784:1200; H=W*b.height/b.width; full=[0,0,W,H];
  const px=Math.min(2,Math.max(1.25,window.devicePixelRatio||1));
  const w=Math.min(2100,Math.round(b.width*px)); scale=w/W;
  const h=Math.round(H*scale);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 }
 function fill(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,Math.max(0,r),0,Math.PI*2);c.fill()}
 function outer(x,y,r,col,lw=1.6){c.beginPath();c.arc(x,y,Math.max(0,r),0,2*Math.PI);c.strokeStyle=col;c.lineWidth=lw;c.stroke()}
 function font(sz,face='sans',wt=510){
  const serif=face==='serif', f=serif?'"Source Serif"':face==='mono'?'"Geist Mono"':'"DM Sans"';
  c.font=(serif&&!ZH?'italic ':'')+wt+' '+sz+'px '+f+', "Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif';
 }
 function label(str,x,y,sz=21,col=ink,align='left',face='sans',wt=500,maxWidth=W,halo=0){
  font(sz,face,wt);c.textAlign=align;c.textBaseline='middle';
  // A dark outline, only where words sit on the bright film.
  if(halo>0){c.save();c.lineJoin='round';c.lineWidth=Math.max(3,sz*.24);c.strokeStyle='rgba(3,8,14,'+halo+')';c.strokeText(str,x,y,maxWidth);c.restore()}
  c.fillStyle=col;c.fillText(str,x,y,maxWidth)
 }
 function flare(x,y,r,col,power){
  if(power<=0||r<1)return;
  const s=c.createRadialGradient(x,y,0,x,y,r);
  s.addColorStop(0,col);s.addColorStop(1,col+'00');
  overlay(power,()=>fill(x-r,y-r,r*2,r*2,s))
 }
 function crewPoint(r,[u,v]){
  const w=Math.max(r[2],r[3]*width16),h=w/width16;
  return [r[0]+r[2]/2+(u-.5)*w,r[1]+r[3]/2+(v-.5)*h]
 }
 const crewColor=id=>[1,4,6,8,10,13].includes(id)?'#6bdcff':lime;
 const taskEN=['Launch site','Launch deck','Tower steel','Tower crown','Swing arms','Saturn V','Fin B','F-1 nozzles','Exhaust','Water spray','Cold vapor','South plume','North plume','Falling ice'];
 const taskZH=['场地与潟湖','发射平台','塔架钢构','塔顶','摆臂','土星五号','尾翼 B','F-1 喷管','尾焰','喷水','冷凝蒸汽','南侧烟云','北侧烟云','落冰'];

 // ───────── The four quadrants of steam.mp4: 0 film, 1 plumes over wires, 2 bare wires.
 // CHANGED: once the clip has run, the wires come from a copy of frame 60, so the film can run again under them.
 const mk=(w,h)=>{const e=document.createElement('canvas');e.width=w;e.height=h;return e};
 const snap={ok:false,w1:mk(1280,720),w2:mk(1280,720),ex:mk(192,288)};
 const usable=()=>!failed&&steam.readyState>=2&&steam.videoWidth>0;
 function makeSnap(){
  const w=steam.videoWidth/2,h=steam.videoHeight/2;
  snap.w1.getContext('2d').drawImage(steam,w,0,w,h,0,0,1280,720);
  snap.w2.getContext('2d').drawImage(steam,0,h,w,h,0,0,1280,720);
  // The filmed exhaust under builder 09, a small feathered crop of pass 0 (as showExhaust in lift.js).
  const g=snap.ex.getContext('2d');
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,192,288);
  g.drawImage(steam,w*.422,h*.47,w*.15,h*.4,0,0,192,288);
  g.scale(96,144);
  const fade=g.createRadialGradient(1,1,.06,1,1,1);
  fade.addColorStop(0,'#000');fade.addColorStop(.51,'#000c');fade.addColorStop(1,'#0000');
  g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,2,2);
  snap.ok=true
 }
 function place(img,iw,ih,mag){
  const u=Math.min(iw/W,ih/H)/mag,sw=W*u,sh=H*u;
  c.drawImage(img,(iw-sw)/2,(ih-sh)/2,sw,sh,0,0,W,H)
 }
 function pass(which,mag=1){
  if(which>0&&snap.ok&&clock>=CLIP){place(which===1?snap.w1:snap.w2,1280,720,mag);return}
  if(!usable()){
   if(which===0&&poster.naturalWidth)place(poster,poster.naturalWidth,poster.naturalHeight,mag);
   else fill(0,0,W,H,'#03070c');
   return
  }
  const iw=steam.videoWidth*.5,ih=steam.videoHeight*.5;
  const u=Math.min(iw/W,ih/H)/mag,sw=W*u,sh=H*u;
  c.drawImage(steam,iw*(which%2)+(iw-sw)/2,ih*Math.floor(which/2)+(ih-sh)/2,sw,sh,0,0,W,H)
 }
 function showExhaust(){
  if(!snap.ok)return;
  const [x,y]=crewPoint(full,[.422,.47]),[r,b]=crewPoint(full,[.572,.87]);
  c.drawImage(snap.ex,x,y,r-x,b-y)
 }
 function plate(wires,s){
  if(!wires){pass(0);return}
  pass(2);
  // CHANGED: the plumes never vanish. They stay as a ghost through the wireframe, then fill in with the pins.
  overlay(PLUMES+(1-PLUMES)*ease(s,T.rest,T.litA),()=>pass(1));
  overlay(ease(s,T.rest,T.rest+.6)*(1-ease(s,T.litA,T.litA+.3)),showExhaust);
  // CHANGED: the film comes back on an earlier frame, with the vehicle lower. The wire vehicle of frame 60
  // goes dark first, so the two never show as a double rocket.
  const hide=ease(s,T.litA,T.litA+.28);
  if(hide>0){
   const [x,y]=crewPoint(full,[.4975,.355]),h=Math.max(W,H*width16)/width16;
   c.save();c.globalAlpha*=hide;c.translate(x,y);c.scale(W*.021,h*.265);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,'#03070c');g.addColorStop(.72,'#03070c');g.addColorStop(1,'#03070c00');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
 }
 // f is how far the engine light reaches: 0 shows the wires, 1 the photoreal frame.
 const mask=document.createElement('canvas'),mc=mask.getContext('2d');
 function light(f,s){
  if(f<=0||f>=1){plate(f<=0,s);return}
  if(mask.width!==canvas.width||mask.height!==canvas.height){mask.width=canvas.width;mask.height=canvas.height}
  const w=mask.width,h=mask.height,[x,y]=crewPoint(full,core).map(v=>v*scale);
  const reach=Math.hypot(Math.max(x,w-x),Math.max(y,h-y)),soft=reach*.6,r=(reach+soft)*f;
  plate(false,s);
  mc.globalCompositeOperation='source-over';mc.clearRect(0,0,w,h);mc.drawImage(canvas,0,0);
  const g=mc.createRadialGradient(x,y,Math.max(0,r-soft),x,y,r);
  for(const [at,a] of [[0,1],[.35,.82],[.7,.26],[1,0]])g.addColorStop(at,'rgba(0,0,0,'+a*clamp(r/soft)+')');
  mc.globalCompositeOperation='destination-in';mc.fillStyle=g;mc.fillRect(0,0,w,h);
  plate(true,s);
  c.drawImage(mask,0,0,W,H)
 }

 // ───────── Parts. Outlines and pins as in lift.js (prologueParts).
 // CHANGED: only three keep a name (`on`); 13 and 9 lose theirs. `at` is given to the other eleven below.
 const core=[.497,.51];
 const parts=[
  {id:12,on:T.names[2],pin:[.195,.41],dock:[.181,.118],side:1,soft:20,tone:'#d0d5b4',
   shape:[[[-.03,.2],[.06,.1],[.15,.1],[.205,.22],[.29,.27],[.325,.45],[.345,.72],[.372,.875],[.25,.905],[-.03,.905]]]},
  {id:13,pin:[.87,.64],dock:[.811,.154],side:-1,soft:20,tone:'#b9cbd2',
   shape:[[[.632,.875],[.655,.76],[.71,.6],[.76,.47],[.815,.4],[.845,.34],[.91,.34],[.975,.46],[1.03,.56],[1.03,.9],[.72,.9]]]},
  {id:1,pin:[.335,.905],dock:[.285,.955],side:-1,soft:4,tone:'#8fcfe6',
   shape:[[[0,.912],[.235,.912],[.345,.866],[.62,.866],[.735,.908],[1,.908],[1,1],[0,1]]]},
  {id:2,pin:[.523,.835],dock:[.574,.765],side:1,soft:3,
   shape:[[[.425,.8],[.537,.8],[.548,.866],[.418,.866]]]},
  {id:10,pin:[.454,.751],dock:[.424,.77],side:-1,soft:8,tone:'#b9cbd2',
   shape:[[[.405,.84],[.415,.765],[.452,.72],[.458,.84]]]},
  {id:3,on:T.names[1],pin:[.521,.575],dock:[.612,.508],side:1,soft:2,
   shape:[[[.4995,.392],[.5405,.392],[.5415,.72],[.546,.77],[.4985,.77]]]},
  {id:4,pin:[.526,.366],dock:[.574,.34],side:1,
   shape:[[[.4895,.383],[.5135,.352],[.515,.316],[.519,.316],[.52,.35],[.535,.353],[.5375,.392],[.4995,.396]]]},
  {id:5,pin:[.54,.448],dock:[.574,.448],side:1,
   shape:[[[.486,.455],[.4995,.455],[.4995,.74],[.486,.74]],[[.519,.436],[.5465,.438],[.5465,.46],[.519,.46]]]},
  {id:11,pin:[.5435,.6],dock:[.574,.655],side:1,soft:4,tone:'#d0d5b4',
   shape:[[[.5415,.49],[.552,.49],[.552,.68],[.5425,.68]]]},
  {id:14,pin:[.4565,.4955],dock:[.424,.409],side:-1,soft:3,
   shape:[[[.453,.485],[.46,.485],[.46,.506],[.453,.506]]]},
  {id:9,pin:[.4714,.684],dock:[.418,.641],side:-1,soft:5,tone:'#ffbe85',
   shape:[[[.46,.586],[.4825,.586],[.488,.64],[.4885,.765],[.4535,.765],[.4545,.64]]]},
  {id:6,on:T.names[0],pin:[.47,.372],dock:[.428,.331],side:-1,
   shape:[[[.4694,.158],[.4718,.205],[.4775,.236],[.4775,.3],[.4825,.318],[.4825,.548],[.4575,.548],[.4575,.318],[.4625,.3],[.4625,.236],[.467,.205]]]},
  {id:7,pin:[.454,.558],dock:[.424,.486],side:-1,
   shape:[[[.458,.528],[.458,.572],[.4495,.572],[.4495,.556]]]},
  {id:8,pin:[.4665,.582],dock:[.424,.561],side:-1,
   shape:[[[.459,.55],[.482,.55],[.4835,.588],[.4575,.588]]]}
 ];
 for(const part of parts){
  const align=([u,v])=>{
   if([12,13,1].includes(part.id))return [u,v-.034];
   if([6,7,8,14].includes(part.id))return [u+.027,.16+(v-.158)*.804];
   if(part.id===9)return [u+.026,.505+(v-.585)*1.55];
   return [u+.016,v-.024]
  };
  part.pin=align(part.pin);
  part.shape=part.shape.map(poly=>poly.map(align))
 }
 for(const p of parts){
  const d=p.shape.flatMap(poly=>poly.flatMap((a,i)=>{
   const b=poly[(i+1)%poly.length];
   return [0,.25,.5,.75].map(q=>Math.hypot((mix(a[0],b[0],q)-core[0])*640,(mix(a[1],b[1],q)-core[1])*360))
  }));
  p.near=Math.min(...d);p.far=Math.max(...d);p.edge=6+.12*(p.far-p.near)+(p.soft||0)
 }
 // CHANGED: the eleven without a name arrive one after another, outward from the engines.
 parts.filter(p=>p.on==null)
  .sort((a,b)=>Math.hypot(a.pin[0]-core[0],(a.pin[1]-core[1])/width16)-Math.hypot(b.pin[0]-core[0],(b.pin[1]-core[1])/width16))
  .forEach((p,i)=>{p.at=T.rest+i*T.restStep});
 // CHANGED: these five ride on the vehicle. While the shot runs again their pins follow it.
 // Height of the vehicle below its place in frame 60, in picture heights (measured on the frames).
 const VEHICLE=[6,7,8,9,14], DROP=[[0,.1335],[13,.1105],[31,.0655],[46,.0325],[60,0]];
 const dropAt=f=>{
  f=Math.max(0,Math.min(LAST,f));
  const i=Math.max(1,DROP.findIndex(d=>d[0]>=f)),[f0,d0]=DROP[i-1],[f1,d1]=DROP[i];
  return mix(d0,d1,(f-f0)/(f1-f0))
 };

 const gel=mk(640,360),night=mk(640,360),gelInk=gel.getContext('2d'),nightInk=night.getContext('2d');
 function paint(p,tone,stops){
  const x=core[0]*640,y=core[1]*360,g=gelInk.createRadialGradient(x,y,0,x,y,400);
  for(const [r,a] of stops)g.addColorStop(clamp(r/400),tone+Math.round(255*clamp(a)).toString(16).padStart(2,'0'));
  gelInk.save();
  if(p.soft){gelInk.shadowColor=tone;gelInk.shadowBlur=p.soft;gelInk.shadowOffsetX=1280;gelInk.translate(-1280,0)}
  gelInk.fillStyle=g;gelInk.beginPath();
  for(const poly of p.shape){
   poly.forEach(([u,v],i)=>gelInk[i?'lineTo':'moveTo'](u*640,v*360));
   gelInk.closePath()
  }
  gelInk.fill();gelInk.restore()
 }
 function gels(s){
  // CHANGED: the named parts keep their colour (no dip to .35 at 5 s); night and colour leave as the light returns.
  const first=s<=T.rest,join=ease(s,T.rest,T.rest+1.1),fade=1-ease(s,T.litA+.05,T.litB-.1);
  const lit=parts.filter(p=>s>(p.on??T.rest)).map(p=>{
   const e=p.edge;
   if(!first&&p.on!=null)return {p,k:1,mid:0,stops:[[0,1],[400,1]]};
   const k=first?ease(s,p.on,p.on+.52):join**(.8+p.id%5*.14);
   const r=first?mix(p.near,p.far+e,k):mix(p.far,p.near-e,k);
   return {p,k,mid:r+(first?-e:e)/2,stops:first?[[r-e,1],[r,0]]:[[r,0],[r+e,1]]}
  });
  gelInk.clearRect(0,0,640,360);
  for(const {p,stops} of lit)paint(p,p.tone||crewColor(p.id),stops);
  nightInk.globalCompositeOperation='source-over';nightInk.fillStyle='#03070c';nightInk.fillRect(0,0,640,360);
  nightInk.globalCompositeOperation='destination-out';nightInk.drawImage(gel,0,0);
  const w=Math.max(W,H*width16),h=w/width16;
  const lay=(pl,mode,a)=>{c.globalCompositeOperation=mode;c.globalAlpha=a;c.drawImage(pl,(W-w)/2,(H-h)/2,w,h)};
  c.save();
  lay(night,'source-over',NIGHT*ease(s,T.names[0]-.1,T.names[0]+.3)*(1-ease(s,T.rest+.5,T.litA))*fade);
  lay(gel,'color',.86*fade);
  for(const {p,k,mid} of lit)if(k<1)paint(p,ink,[[mid-p.edge*.7,0],[mid,(p.soft>9?.35:.9)*(1-k**6)],[mid+p.edge*.7,0]]);
  lay(gel,'overlay',.55*fade);
  c.restore()
 }

 // CHANGED: three callouts with a name stay to the end of the shot. The other eleven are pins only.
 function callout(p,s){
  const named=p.on!=null,from=named?p.on:p.at;
  if(s<=from||s>=T.offB)return;
  const {id,side}=p,col=crewColor(id),rad=(sm?7.5:5.5)*(named?1:1.12);
  const home=ease(s,T.offA,T.offA+.3),out=1-ease(s,T.offA+.12,T.offB);
  const spot=uv=>{const [x,y]=crewPoint(full,uv);return [Math.max(20,Math.min(W-20,x)),y]};
  const [x,y]=spot([p.pin[0],p.pin[1]+(VEHICLE.includes(id)?drop:0)]);
  overlay(ease(s,from,from+.14)*out,()=>{
   c.shadowColor='#03080ecc';c.shadowBlur=5;c.lineJoin='round';
   if(named){
    const [dx,dy]=spot(p.dock),ex=dx-side*(sm?13:17);
    const l1=Math.hypot(ex-x,dy-y),l2=Math.abs(dx-ex),len=l1+l2;
    const along=d=>d<=l1?[mix(x,ex,d/l1),mix(y,dy,d/l1)]:[mix(ex,dx,(d-l1)/l2),dy];
    const reach=Math.max(rad,len*ease(s,from+.06,from+.4)*(1-home)),end=along(reach);
    c.beginPath();c.moveTo(...along(rad));
    if(reach>l1)c.lineTo(ex,dy);
    c.lineTo(...end);c.strokeStyle=col;c.lineWidth=sm?2.1:1.5;c.stroke();
    overlay(ease(s,from+.22,from+.44)*(1-ease(home,.2,.8)),()=>{
     const fs=sm?25:19,tx=dx+side*(sm?11:12),al=side>0?'left':'right';
     c.shadowColor='#03080ee6';c.shadowBlur=8;
     // CHANGED: BUILDER 06 → AGENT 06, so the canvas says "agent" where a builder is first named.
     const halo=.7*ease(s,T.litA,T.litB-.2);
     label(lang('AGENT ','智能体 ')+String(id).padStart(2,'0'),tx,dy,fs,col,al,'mono',580,W,halo);
     label(lang(taskEN[id-1],taskZH[id-1]),tx,dy+(sm?33:30),sm?30:27,ink,al,'sans',560,W,halo)
    })
   }
   // A dark ring under the coloured one keeps the pin visible on the bright film.
   const r=rad*(2.2-1.2*ease(s,from,from+.32)),lw=sm?2.2:1.7;
   outer(x,y,r,'#03080e99',lw+2.6);outer(x,y,r,col,lw);
   dot(x,y,(sm?2.6:2)+1.2,'#03080e99');dot(x,y,sm?2.6:2,col)
  });
  // Each part answers in its own colour when it arrives. Then all 14 answer together, in white.
  const ping=(at,tone)=>{
   if(s<=at)return;
   const k=ease(s,at,at+.55);
   overlay(.85*(1-k)*out,()=>outer(x,y,rad+(sm?22:19)*k,tone,1.7))
  };
  ping(from,col);
  for(const at of T.sync)ping(at,ink)
 }

 // ───────── Words on the picture.
 const zoneX=()=>W*(sm?.552:.6);
 function hook(s){
  const a=ease(s,T.hookIn,T.hookIn+.45)*(1-ease(s,T.hookOut-.35,T.hookOut));
  overlay(a,()=>{
   const fs=ZH?(sm?30:36):(sm?31:38),x=zoneX(),y=H*(sm?.1:.105);
   c.shadowColor='#04101ce6';c.shadowBlur=14;
   label(lang('Apollo 11 liftoff,','阿波罗 11 号升空，'),x,y,fs,ink,'left','sans',560,W-x-12);
   label(lang('rendered from code.','由代码渲染。'),x,y+fs*1.22,fs,ink,'left','sans',560,W-x-12)
  })
 }
 // The 14, once, in the style of the hierarchy numbers (hierarchy() in lift.js), left-aligned.
 function count(s){
  const a=ease(s,T.count,T.count+.4)*(1-ease(s,T.offA,T.offB));
  overlay(a,()=>{
   const num=sm?58:70,fs=sm?24:29,space=sm?10:15,ks=sm?24:20,x=zoneX(),y=H*(sm?.092:.1)+10*(1-ease(s,T.count,T.count+.4));
   c.shadowColor='#04101ce6';c.shadowBlur=14;
   font(num,'sans',550);const nw=c.measureText('14').width;
   label('14',x,y,num,lime,'left','sans',550);
   label(lang('of 62 builder agents','位搭建智能体，共 62 位'),x+nw+space,y+4,fs,ink,'left','sans',490,W-x-nw-space-12);
   const y2=y+num*.5+ks*.95;
   label(lang('LIFTOFF / SCENE 3 OF 5','升空 / 五场戏中的第 3 场'),x+2,y2,ks,lime,'left','mono',520,W-x-14);
   overlay(ease(s,T.sync[0]-.05,T.sync[0]+.35),()=>
    label(lang('ALL WORKING AT ONCE','全部同时开工'),x+2,y2+ks*1.5,ks,ink,'left','mono',520,W-x-14))
  })
 }
 function hierarchy(x,y,value,words,accent,k=1,cap=W*.27){
  c.save();c.translate(x,y);c.scale(k,k);
  const num=sm?58:70,fs=sm?23:29,space=sm?10:15;
  font(num,'sans',550);
  const nw=c.measureText(String(value)).width;
  font(fs,'sans',500);const ww=Math.min(cap-nw-space,c.measureText(words).width);
  const left=-(nw+ww+space)/2;
  label(String(value),left+nw,0,num,accent,'right','sans',550);
  label(words,left+nw+space,4,fs,ink,'left','sans',490,ww+.1);c.restore()
 }
 // CHANGED: scrim .68 → .45, one line of the quote, it shrinks into the Showrunner's dot before the label appears.
 function brief(s){
  const intro=ease(s,T.briefA,T.briefA+.5),exit=ease(s,T.quoteOut,T.quoteGone),deep=ease(s,T.quoteOut,T.end-.1);
  overlay(intro,()=>fill(0,0,W,H,'rgba(3,9,15,'+mix(SCRIM,.8,deep)+')'));
  const px=W/2,py=H*.5;
  const qa=ease(s,T.quoteIn,T.quoteIn+.35)*(1-ease(exit,.3,.85));
  if(qa>0){
   // A soft band behind the words only, so the scrim over the picture can stay light.
   overlay(qa*.5,()=>{
    const g=c.createLinearGradient(0,py-H*.22,0,py+H*.16);
    g.addColorStop(0,'rgba(3,9,15,0)');g.addColorStop(.5,'rgba(3,9,15,.8)');g.addColorStop(1,'rgba(3,9,15,0)');
    fill(0,py-H*.22,W,H*.38,g)
   });
   const k=(1+.035*clamp((s-T.quoteIn)/(T.quoteOut-T.quoteIn)))*mix(1,.05,exit);
   c.save();c.translate(px,py);c.scale(k,k);c.globalAlpha*=qa;
   c.shadowColor='#03080ee6';c.shadowBlur=16;
   label(lang('THE INPUT  /  FROM THE WRITTEN BRIEF','输入  /  提示词节选'),0,-(sm?64:72),sm?24:18,lime,'center','mono',520);
   label(lang('“the slow first seconds of the rise …”','“拍下火箭缓缓升空的最初几秒……”'),0,-2,ZH?(sm?40:50):sm?45:59,ink,'center','serif',445,W*.94);
   c.restore()
  }
  const d=ease(s,T.dotIn,T.dotIn+.4);
  overlay(d,()=>{flare(px,py,39+40*(1-d),lime,.24);outer(px,py,14,lime,1.5);dot(px,py,7*d,lime)});
  const first=ease(s,T.showIn,T.showIn+.45);
  // CHANGED: "Showrunner" → "Showrunner agent".
  overlay(first,()=>hierarchy(px,H*.367+12*(1-first),1,lang('Showrunner agent','位总导演智能体'),lime,1.45,W*.42))
 }

 // ───────── The whole opening, a pure function of the clock.
 const filmFrame=s=>s<CLIP?Math.min(LAST,Math.floor(s*FPS)):s<T.litA?LAST:Math.min(LAST,T.replay+Math.floor((s-T.litA)*FPS));
 function draw(){
  const s=clock;
  c.setTransform(scale,0,0,scale,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
  c.shadowBlur=0;c.shadowColor='transparent';c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  fill(0,0,W,H,bg);
  const f=usable()?steam.currentTime*FPS:filmFrame(s);
  drop=s<T.litA?0:dropAt(f)*ease(s,T.litA+.05,T.litA+.4);
  if(s<T.dimA)pass(0);
  else if(s<T.litB){
   // Brightness makes one trip: down into the wires, up again with the parts.
   light(s<T.rest?1-cosineEase(s,T.dimA,T.dimB):ease(s,T.litA,T.litB),s);
   if(s>T.names[0]-.15)gels(s);
   const [x,y]=crewPoint(full,core);
   c.save();c.globalCompositeOperation='screen';
   const glow=ease(s,T.litA-.1,T.litA+.4)*(1-ease(s,T.litB-.4,T.litB));
   flare(x,y,W*.26,'#ffc58a',.24*ease(s,T.names[0]+.35,T.names[0]+1)*(1-ease(s,T.litB-.4,T.litB))+.2*glow);
   flare(x,y-H*.14,W*.2,'#ffc58a',.34*glow);
   c.restore()
  }else pass(0,1+.045*ease(s,T.briefA,T.briefA+5.5));   // slow push-in under the quote
  for(const p of parts)callout(p,s);
  hook(s);count(s);
  if(s>T.briefA)brief(s);
  canvas.style.opacity=1;
  if(DBG){c.shadowBlur=0;label('t '+s.toFixed(2)+'  film f'+f.toFixed(1)+'  drop '+drop.toFixed(3),14,H-16,sm?22:15,'#fff','left','mono',500)}
 }

 // ───────── Captions beside the picture (the rail of the live page), one sentence a beat.
 const lines=[
  [0,'Apollo 11 liftoff, rendered from code.','阿波罗 11 号升空，由代码渲染。'],
  [T.names[0],'One coding agent builds each part.','每个部件由一位编程智能体负责。'],
  [T.rest+.3,'14 agents built this scene at the same time.','14 位智能体同时开工，搭出这场戏。'],
  [T.briefA,'It all started from one written brief.','一切从一段文字提示词开始。'],
  [T.dotIn+.15,'The brief goes to one agent first: the showrunner.','提示词先交给一位智能体：总导演。']
 ];
 const stepsData=[[0,'Liftoff','升空'],[T.dimA,'Wireframe','线框'],[T.names[0],'Agents','智能体'],[T.briefA,'Brief','提示词']];
 const $=id=>document.getElementById(id);
 const story=$('story'),seek=$('seek'),time=$('time'),playBtn=$('play'),icon=$('playIcon'),stepsEl=$('steps');
 $('kick').textContent=lang('Apollo 11 / Brief','阿波罗 11 号 / 输入');
 seek.max=T.end;
 const fmt=v=>'0:'+(v<10?'0':'')+v.toFixed(1);
 stepsData.forEach(([at,en,zh])=>{
  const li=document.createElement('li'),b=document.createElement('button');
  b.type='button';b.innerHTML='<span></span><span></span>';
  b.firstChild.textContent=lang(en,zh);b.lastChild.textContent=fmt(at).replace(/\.0$/,'');
  b.addEventListener('click',()=>{pause();showAt(at+.01)});
  li.appendChild(b);stepsEl.appendChild(li)
 });
 let shown='';
 function syncUI(){
  const line=lines.filter(l=>l[0]<=clock).at(-1),text=lang(line[1],line[2]);
  if(text!==shown){shown=text;story.textContent=text}
  if(document.activeElement!==seek||playing)seek.value=clock;
  time.textContent=fmt(clock)+' / '+fmt(T.end);
  const cur=stepsData.filter(d=>d[0]<=clock).length-1;
  [...stepsEl.children].forEach((li,i)=>li.firstChild.setAttribute('aria-current',i===cur?'true':'false'));
  icon.setAttribute('d',playing?'M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z':'M4 2.5v11l9-5.5z')
 }

 // ───────── Video. Paused or sought: put the film on the right frame, then draw.
 function seekTo(t){
  return new Promise(res=>{
   if(!usable()){res();return}
   if(!steam.seeking&&Math.abs(steam.currentTime-t)<.003){res();return}
   let done=false;
   const fin=()=>{if(done)return;done=true;steam.removeEventListener('seeked',fin);clearTimeout(to);
    requestAnimationFrame(()=>requestAnimationFrame(res))};
   const to=setTimeout(fin,3000);
   steam.addEventListener('seeked',fin);
   steam.currentTime=t
  })
 }
 let job=0;
 async function showAt(s){
  const my=++job;clock=Math.max(0,Math.min(T.end,s));
  if(usable()){
   steam.pause();
   if(clock>=CLIP&&!snap.ok){await seekTo((LAST+.5)/FPS);if(my!==job)return;makeSnap()}
   const f=DBG&&qs.has('f')?+qs.get('f'):filmFrame(clock);
   await seekTo((f+.5)/FPS);if(my!==job)return
  }
  cued=clock>=T.litA;
  draw();syncUI()
 }
 function drive(s){
  if(!usable())return;
  const go=()=>{const p=steam.play();if(p)p.catch(()=>{})};
  if(s<CLIP){if(steam.paused&&!steam.ended)go()}
  else if(s<T.litA){
   if(!snap.ok){if(steam.ended||steam.currentTime>=LAST/FPS)makeSnap();else if(steam.paused)go();return}
   // The wires are a copy now. Put the film back to where it will run again, out of sight.
   if(s>=T.dimB+.1&&!cued){cued=true;steam.pause();steam.currentTime=(T.replay+.5)/FPS}
  }else if(!cued){cued=true;steam.currentTime=(filmFrame(s)+.5)/FPS}
  else if(steam.paused&&!steam.ended&&!steam.seeking&&steam.currentTime<LAST/FPS)go()
 }
 function tick(now){
  if(!playing)return;
  const dt=Math.min(.1,(now-last)/1000);last=now;
  let s=clock+dt;
  // While the clip runs the first time, the clock does not run ahead of the film.
  if(usable()&&clock<CLIP&&!steam.paused&&!steam.ended)s=Math.min(s,Math.max(clock,steam.currentTime+.06));
  if(s>=T.end){clock=T.end;drive(clock);draw();pause();return}
  clock=s;drive(s);draw();syncUI();
  raf=requestAnimationFrame(tick)
 }
 async function start(){
  if(playing)return;
  await showAt(clock>=T.end-.02?0:clock);
  playing=true;last=performance.now();syncUI();
  raf=requestAnimationFrame(tick)
 }
 function pause(){playing=false;cancelAnimationFrame(raf);steam.pause();syncUI()}
 playBtn.addEventListener('click',()=>playing?pause():start());
 canvas.addEventListener('click',()=>playing?pause():start());
 seek.addEventListener('input',()=>{pause();showAt(+seek.value)});
 addEventListener('keydown',e=>{if(e.key===' '&&e.target===document.body){e.preventDefault();playing?pause():start()}});
 addEventListener('resize',()=>{size();if(!playing)draw()});
 window.__clock=()=>clock;

 // ───────── Start: fonts and the first frame of the clip, then freeze at ?t or play from 0.
 const wait=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
 const fonts=()=>document.fonts?wait(Promise.all([
  document.fonts.load('550 70px "DM Sans"'),document.fonts.load('520 18px "Geist Mono"'),
  document.fonts.load((ZH?'':'italic ')+'445 59px "Source Serif"')]).catch(()=>{}),2500):Promise.resolve();
 const media=()=>wait(new Promise(res=>{
  steam.addEventListener('error',()=>{failed=true;res()},{once:true});
  const ok=()=>{if(steam.readyState>=3)res()};
  steam.addEventListener('canplay',ok);steam.addEventListener('loadeddata',ok);
  steam.src=SITE+'assets/lift/steam.mp4';steam.load()
 }),8000);
 const still=()=>wait(new Promise(res=>{if(poster.complete)res();else{poster.onload=poster.onerror=res}}),2000);
 (async()=>{
  size();
  await Promise.all([fonts(),media(),still()]);
  if(!usable())failed=true;
  size();
  if(FROZEN){await showAt(parseFloat(qs.get('t'))||0);window.__ready=true}
  else{await start();window.__ready=true}
 })();
})();
