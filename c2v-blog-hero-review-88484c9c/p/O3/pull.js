/* Opening of the hero, direction "Pull back from one shot to sixty-two".
   One clock in seconds. draw(t) is a pure function of t, so the picture can be paused, sought or frozen anywhere.
   Helper names (mix, ease, label, dot, crewPoint, prologue...) follow site/assets/lift.js, so the parts can move there. */
const SITE='/nano-code2video-harness-blog/';
(()=>{
'use strict';
const LIFT=SITE+'assets/lift/',query=new URLSearchParams(location.search);
const zh=query.get('lang')==='zh',lang=(a,b)=>zh?b:a;
const $=s=>document.querySelector(s),stage=$('#stage'),canvas=stage.querySelector('canvas'),c=canvas.getContext('2d',{alpha:false});
const lime='#b9e769',blue='#69b6e6',ink='#f6f8f9',muted='#b9c5d1',bg='#02080d';
const width16=16/9;

/* ---------- beats, in seconds ---------- */
const END=12.5;
const K={
 hookA:.15,hookB:.65,hookOut:3.22,           // "Not footage." / "Rendered from code."
 slow:1.7,stop:3.2,                          // the clip runs down to its last frame instead of freezing
 retreat:[2.1,3.2],back:[2.2,4.1],           // the light goes home; the camera starts to back away
 parts:3.5,named:5.9,                        // the 14 parts wake; their three names leave
 relight:[5.7,6.75],pull:[5.7,7.7],          // the finished shot returns while the camera pulls back
 cards:5.7,loop:6.75,                        // four neighbours start; the middle card starts over
 drop:6.5,words:6.75,                        // dots leave the pictures; "one scene" becomes "five scenes"
 brief:9.1,quote:9.2,hand:11.4,lead:11.7     // the brief, the hand-over, the showrunner
};

/* ---------- maths ---------- */
const clamp=v=>Math.max(0,Math.min(1,v)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x))};
const ease=(t,a,b)=>smooth((t-a)/(b-a));
const cosineEase=(t,a,b)=>.5-.5*Math.cos(Math.PI*clamp((t-a)/(b-a)));
const outCubic=x=>1-(1-clamp(x))**3;
// Camera move: leaves quickly, settles for a long time.
const travel=x=>{x=clamp(x);let a=0,b=1;for(let i=0;i<18;i++){const m=(a+b)/2,X=3*m*(1-m)**2*.42+3*m*m*(1-m)*.34+m**3;X<x?a=m:b=m}
 const m=(a+b)/2;return 3*m*m*(1-m)*1+m**3};

/* ---------- media ---------- */
const store=document.createElement('div');store.className='sr';store.setAttribute('aria-hidden','true');document.body.append(store);
function video(name){
 const v=document.createElement('video');
 v.muted=v.defaultMuted=true;v.playsInline=true;v.preload='auto';v.src=LIFT+name;v.addEventListener('seeked',queue);v.addEventListener('loadeddata',queue);
 store.append(v);return v
}
function image(url){const i=new Image();i.onload=queue;i.src=url;return i}
const steam=video('steam.mp4'),cards=[0,1,2,3,4].map(()=>video('rushes.mp4'));
const stills={film:image(SITE+'assets/launch.webp'),wire:image(LIFT+'assembly15.webp'),take:[1,2,3,4,5].map(i=>image(LIFT+'take'+i+'.webp'))};
// rushes.mp4 is five segments of 60 frames (2.5 s each), in the order of the film.
const SEG=2.5,TURN=SEG-2/24,RATE=.75,phase=[0,0,0,0,0];
const steamRate=t=>t<K.slow?1:t<K.stop?1-(t-K.slow)/(K.stop-K.slow):0;
const steamAt=t=>t<K.slow?t:K.slow+(2.5-K.slow)*(1-(1-clamp((t-K.slow)/(K.stop-K.slow)))**2);
function cardAt(i,t){
 const from=i===2?K.loop:K.cards,run=phase[i]+Math.max(0,t-from)*RATE,turn=Math.floor(run/TURN);
 return {at:i*SEG+run-turn*TURN+.004,turn,age:(run-turn*TURN)/RATE,on:t>=from}
}
const has=v=>v.readyState>=2&&v.videoWidth>0;
const own=(v,i)=>i<0||v.currentTime>=i*SEG-.01&&v.currentTime<(i+1)*SEG;       // a card's clip stands in its own segment
// While a clip seeks it may have no picture at all. Its last one is copied first, so nothing flashes.
function jump(v,s,i){
 if(has(v)&&!v.seeking&&own(v,i)){
  const k=v._copy||(v._copy=document.createElement('canvas')),w=i<0?v.videoWidth:512;
  k.width=w;k.height=Math.round(w*v.videoHeight/v.videoWidth);k.getContext('2d').drawImage(v,0,0,k.width,k.height)
 }
 v.currentTime=s
}
let again=false;                                                               // a clip was still seeking when the slider moved on
// Keep a clip next to the clock: nudge its rate for small errors, seek for large ones.
function keep(v,want,rate,moving,i){
 if(v.readyState<1||v.error)return;
 const off=want-v.currentTime;
 if(rate>0){
  if(Math.abs(off)>.22){if(!v.seeking)jump(v,want,i)}
  else{const r=Math.max(.08,Math.min(2,rate+off*2.2));if(Math.abs(v.playbackRate-r)>.03)v.playbackRate=r}
  if(v.paused&&!v._asked){v._asked=true;v.play().catch(()=>{}).then(()=>{v._asked=false})}
 }else{
  if(!v.paused)v.pause();
  if(Math.abs(off)>(moving?.09:.012)){if(v.seeking)again=true;else jump(v,want,i)}   // coming to rest: no seek for a frame or two
 }
}
function media(t,moving){
 keep(steam,steamAt(t),moving?steamRate(t):0,moving,-1);
 cards.forEach((v,i)=>{const a=cardAt(i,t);keep(v,a.at,moving&&a.on?RATE:0,moving,i)})
}

/* ---------- canvas helpers (as in lift.js) ---------- */
let W=1200,H=675,sm=false,scale=1,stageWidth=0;
function size(){
 const b=stage.getBoundingClientRect();if(!b.width)return;
 sm=b.width<760;W=sm?784:1200;H=W/width16;stageWidth=b.width;
 const w=Math.min(2200,Math.round(b.width*Math.max(1.25,devicePixelRatio||1))),h=Math.round(w/width16);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 scale=w/W;
 const pw=Math.min(1280,w);if(plate.width!==pw){plate.width=glow.width=pw;plate.height=glow.height=Math.round(pw/width16)}
}
const overlay=(a,fn)=>{if(a<=0)return;c.save();c.globalAlpha*=Math.min(1,a);fn();c.restore()};
function fill(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function outer(x,y,r,col,lw=1.6){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=col;c.lineWidth=lw;c.stroke()}
function flare(x,y,r,col,power){
 if(power<=0||r<1)return;
 const s=c.createRadialGradient(x,y,0,x,y,r);s.addColorStop(0,col);s.addColorStop(1,col+'00');
 overlay(power,()=>fill(x-r,y-r,r*2,r*2,s))
}
function font(sz,face='sans',wt=510){
 const serif=face==='serif',cjk='"Noto Sans CJK SC","PingFang SC","Microsoft YaHei"',f=serif?'"Source Serif"':face==='mono'?'"Geist Mono"':'"DM Sans"';
 // a Chinese quotation needs Chinese quotation marks and a centred ellipsis, so there the Chinese font comes first
 c.font=(serif&&!zh?'italic ':'')+wt+' '+sz+'px '+(serif&&zh?cjk+', '+f:f+', '+cjk)+', sans-serif'
}
function label(str,x,y,sz=21,col=ink,align='left',face='sans',wt=500){
 font(sz,face,wt);c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(str,x,y)
}
const wide=(str,sz,face,wt)=>{font(sz,face,wt);return c.measureText(str).width};
const shade=(col,blur)=>{c.shadowColor=col;c.shadowBlur=blur*scale};
function crewPoint(r,[u,v]){return [r[0]+u*r[2],r[1]+v*r[3]]}

/* ---------- the 14 parts: outlines and pins from lift.js 402-443, aligned to the held last frame ---------- */
const core=[.497,.51];
const parts=[
 {id:12,pin:[.195,.41],soft:20,tone:'#a9cbe6',
  shape:[[[-.03,.2],[.06,.1],[.15,.1],[.205,.22],[.29,.27],[.325,.45],[.345,.72],[.372,.875],[.25,.905],[-.03,.905]]]},
 {id:13,name:['North plume','北侧烟云'],pin:[.811,.56],soft:20,tone:'#8fb9dd',
  shape:[[[.632,.875],[.655,.76],[.71,.6],[.76,.47],[.815,.4],[.845,.34],[.91,.34],[.975,.46],[1.03,.56],[1.03,.9],[.72,.9]]]},
 {id:1,pin:[.335,.905],soft:4,tone:'#5fa8dc',
  shape:[[[0,.912],[.235,.912],[.345,.866],[.62,.866],[.735,.908],[1,.908],[1,1.08],[0,1.08]]]},
 {id:2,pin:[.523,.835],soft:3,tone:'#7fd0ff',shape:[[[.425,.8],[.537,.8],[.548,.866],[.418,.866]]]},
 {id:10,pin:[.454,.751],soft:8,tone:'#b9dcf2',shape:[[[.405,.84],[.415,.765],[.452,.72],[.458,.84]]]},
 {id:3,name:['Tower steel','塔架钢构'],pin:[.521,.55],soft:2,tone:'#4ea8ff',shape:[[[.4995,.392],[.5405,.392],[.5415,.72],[.546,.77],[.4985,.77]]]},
 {id:4,pin:[.524,.388],tone:'#b4e2ff',shape:[[[.4895,.383],[.5135,.352],[.515,.316],[.519,.316],[.52,.35],[.535,.353],[.5375,.392],[.4995,.396]]]},
 {id:5,pin:[.54,.448],soft:3,tone:'#9ad6ff',shape:[[[.491,.455],[.4995,.455],[.4995,.74],[.491,.74]],[[.519,.436],[.5465,.438],[.5465,.46],[.519,.46]]]},
 {id:11,pin:[.5435,.6],soft:4,tone:'#cfe8f6',shape:[[[.5415,.49],[.552,.49],[.552,.68],[.5425,.68]]]},
 {id:14,pin:[.4565,.4955],soft:3,tone:'#d6eefb',shape:[[[.453,.485],[.46,.485],[.46,.506],[.453,.506]]]},
 {id:9,pin:[.4714,.684],soft:5,tone:'#ffbe85',shape:[[[.46,.586],[.4825,.586],[.488,.64],[.4885,.765],[.4535,.765],[.4545,.64]]]},
 {id:6,name:['Saturn V','土星五号'],pin:[.47,.34],tone:'#6bdcff',
  shape:[[[.4694,.158],[.4718,.205],[.4775,.236],[.4775,.3],[.4825,.318],[.4825,.548],[.4575,.548],[.4575,.318],[.4625,.3],[.4625,.236],[.467,.205]]]},
 {id:7,pin:[.4505,.556],tone:'#a6ecff',shape:[[[.458,.528],[.458,.572],[.4495,.572],[.4495,.556]]]},
 {id:8,pin:[.476,.578],tone:'#c4f1ff',shape:[[[.459,.55],[.482,.55],[.4835,.588],[.4575,.588]]]}
];
for(const p of parts){
 const align=([u,v])=>{
  if([12,13,1].includes(p.id))return [u,v-.034];
  if([6,7,8,14].includes(p.id))return [u+.027,.16+(v-.158)*.804];
  if(p.id===9)return [u+.026,.505+(v-.585)*1.55];
  return [u+.016,v-.024]
 };
 p.pin=align(p.pin);p.shape=p.shape.map(poly=>poly.map(align));
 const d=p.shape.flatMap(poly=>poly.flatMap((a,i)=>{const b=poly[(i+1)%poly.length];
  return [0,.25,.5,.75].map(k=>Math.hypot((mix(a[0],b[0],k)-core[0])*640,(mix(a[1],b[1],k)-core[1])*360))}));
 p.near=Math.min(...d);p.far=Math.max(...d);p.edge=6+.12*(p.far-p.near)+(p.soft||0)
}
// Outward from the engines. Every part takes .6 s, the 14 starts lie within .9 s: they overlap.
const wave=[8,6,9,3,7,14,5,11,4,10,2,13,12,1];
wave.forEach((id,i)=>{parts.find(p=>p.id===id).on=K.parts+[0,.05,.12,.24,.3,.36,.42,.47,.52,.58,.64,.72,.8,.9][i]});
const lit=(p,t)=>ease(t,p.on,p.on+.6);

/* ---------- the plate: one 16:9 picture that can be film, wire geometry, or both ---------- */
const plate=document.createElement('canvas'),pc=plate.getContext('2d'),glow=document.createElement('canvas'),gc=glow.getContext('2d');
const gel=document.createElement('canvas'),night=document.createElement('canvas');
for(const x of [gel,night]){x.width=640;x.height=360}
const gelInk=gel.getContext('2d'),nightInk=night.getContext('2d');
// steam.mp4 holds four synchronous passes of the same camera: 0 film, 1 wire + plumes, 2 wire, 3 clay.
function pass(g,n,x,y,w,h){
 const src=has(steam)?steam:steam._copy;
 if(src){const iw=(src.videoWidth||src.width)/2,ih=(src.videoHeight||src.height)/2;g.drawImage(src,iw*(n%2)+1,ih*(n>>1)+1,iw-2,ih-2,x,y,w,h);return}
 const s=n?stills.wire:stills.film;if(s.naturalWidth)g.drawImage(s,x,y,w,h)
}
function paintPart(p,tone,stops){
 const x=core[0]*640,y=core[1]*360,g=gelInk.createRadialGradient(x,y,0,x,y,400);
 for(const [r,a] of stops)g.addColorStop(clamp(r/400),tone+Math.round(255*clamp(a)).toString(16).padStart(2,'0'));
 gelInk.save();
 if(p.soft){gelInk.shadowColor=tone;gelInk.shadowBlur=p.soft;gelInk.shadowOffsetX=1280;gelInk.translate(-1280,0)}
 gelInk.fillStyle=g;gelInk.beginPath();
 for(const poly of p.shape){poly.forEach(([u,v],i)=>gelInk[i?'lineTo':'moveTo'](u*640,v*360));gelInk.closePath()}
 gelInk.fill();gelInk.restore()
}
function wires(t){
 const w=plate.width,h=plate.height;
 pc.globalCompositeOperation='source-over';pc.globalAlpha=1;pc.clearRect(0,0,w,h);
 pass(pc,2,0,0,w,h);
 pc.globalAlpha=mix(.42,1,ease(t,4.4,5.3));pass(pc,1,0,0,w,h);     // the plumes never quite leave
 pc.globalAlpha=1;
 // the filmed exhaust stays under the wire rocket, as a feathered crop
 const heat=mix(.2,1,ease(t,K.parts+.1,K.parts+.8));
 gc.globalCompositeOperation='source-over';gc.clearRect(0,0,w,h);pass(gc,0,0,0,w,h);
 const ex=w*.497,ey=h*.67,g=gc.createRadialGradient(0,0,.06,0,0,1);
 for(const [at,a] of [[0,1],[.5,.8],[1,0]])g.addColorStop(at,'rgba(0,0,0,'+a+')');
 gc.globalCompositeOperation='destination-in';gc.save();gc.translate(ex,ey);gc.scale(w*.075,h*.2);gc.fillStyle=g;gc.fillRect(-99,-99,198,198);gc.restore();
 pc.globalAlpha=heat;pc.drawImage(glow,0,0);pc.globalAlpha=1;
 // white wires are the brightest thing on the page: bring them down to the pale blue of the figure
 pc.globalCompositeOperation='multiply';pc.fillStyle='#b4c9dd';pc.fillRect(0,0,w,h);
 if(t>K.parts){
  gelInk.clearRect(0,0,640,360);
  const on=parts.filter(p=>t>p.on).map(p=>{const k=lit(p,t),r=mix(p.near,p.far+p.edge,k);return {p,k,r}});
  for(const {p,r} of on)paintPart(p,p.tone,[[r-p.edge,1],[r,0]]);
  nightInk.globalCompositeOperation='source-over';nightInk.fillStyle='#03070c';nightInk.fillRect(0,0,640,360);
  nightInk.globalCompositeOperation='destination-out';nightInk.drawImage(gel,0,0);
  const lay=(s,mode,a)=>{pc.globalCompositeOperation=mode;pc.globalAlpha=a;pc.drawImage(s,0,0,w,h)};
  lay(night,'source-over',.5*ease(t,K.parts,K.parts+.4));
  lay(gel,'color',.86);
  for(const {p,k,r} of on)if(k<1)paintPart(p,ink,[[r-p.edge*1.2,0],[r-p.edge*.5,(p.soft>9?.35:.9)*(1-k**6)],[r+p.edge*.2,0]]);
  lay(gel,'overlay',.62);
  pc.globalAlpha=1
 }
}
// reach: how far the engine light goes. 1 = the finished shot, 0 = wires.
const reach=t=>t<5?1-cosineEase(t,...K.retreat):cosineEase(t,...K.relight);
function paintPlate(t){
 const w=plate.width,h=plate.height,f=reach(t);
 wires(t);
 // the diorama has no frame: its ends fade into the room
 const e=ease(t,2.4,3.2)*(1-ease(t,K.pull[0]+.25,K.pull[0]+.6));
 if(e>0){const g=pc.createLinearGradient(0,0,w,0);for(const [at,a] of [[0,1-e],[.09,1],[.91,1],[1,1-e]])g.addColorStop(at,'rgba(0,0,0,'+a+')');
  pc.globalCompositeOperation='destination-in';pc.fillStyle=g;pc.fillRect(0,0,w,h);
  const up=pc.createLinearGradient(0,0,0,h);up.addColorStop(0,'rgba(0,0,0,'+(1-e)+')');up.addColorStop(.12,'#000');pc.fillStyle=up;pc.fillRect(0,0,w,h)}
 pc.globalCompositeOperation='source-over';
 if(f<=0)return;
 gc.globalCompositeOperation='source-over';gc.clearRect(0,0,w,h);pass(gc,0,0,0,w,h);
 if(f<1){
  const x=core[0]*w,y=core[1]*h,far=Math.hypot(Math.max(x,w-x),Math.max(y,h-y)),soft=far*.6,r=(far+soft)*f;
  const g=gc.createRadialGradient(x,y,Math.max(0,r-soft),x,y,Math.max(1,r));
  for(const [at,a] of [[0,1],[.35,.82],[.7,.26],[1,0]])g.addColorStop(at,'rgba(0,0,0,'+a*clamp(r/soft)+')');
  gc.globalCompositeOperation='destination-in';gc.fillStyle=g;gc.fillRect(0,0,w,h)
 }
 pc.drawImage(glow,0,0)
}

/* ---------- camera: five cards on one wall, first so close that the middle one is the whole picture ---------- */
const gap=()=>sm?5:8,column=()=>(W-4*gap())/5;
const rowY=()=>H*(sm?.429:.438),rowLow=()=>H*(sm?.478:.527);           // centre of the cards: after the pull-back, and with the brief above them
function camera(t){
 const col=column(),near=W*Math.exp(Math.log(.88)*ease(t,...K.back)+Math.log(.975)*ease(t,3.8,6.4)),p=travel((t-K.pull[0])/(K.pull[1]-K.pull[0]));
 const w=Math.exp(mix(Math.log(near),Math.log(col),p));
 const yNear=mix(H*.5,H*.575,ease(t,...K.back)),u=(w-col)/(near-col);
 const y=p>0?mix(rowY(),yNear,clamp(u)):yNear;
 return {w,k:w/col,y:y+(rowLow()-rowY())*ease(t,K.brief-.05,K.brief+.75),p}
}
const cardRect=(cam,i)=>{const h=cam.w/width16;return [W/2+(i-2)*(column()+gap())*cam.k-cam.w/2,cam.y-h/2,cam.w,h]};
function footage(i,t,r){
 const v=cards[i],a=cardAt(i,t),live=has(v)&&!v.seeking&&own(v,i),src=live?v:v._copy||stills.take[i];
 if(src.naturalWidth!==0)c.drawImage(src,...r);
 if(playing&&live&&v._copy&&a.turn>0)overlay(1-ease(a.age,0,.4),()=>c.drawImage(v._copy,...r))   // no hard cut when a clip starts over
}
function pictures(t,cam){
 const round=8*ease(t,K.pull[0]+.2,K.pull[0]+.8)*(sm?.7:1);
 for(const i of [0,4,1,3,2]){
  const r=cardRect(cam,i);if(r[0]>W||r[0]+r[2]<0)continue;
  const a=i===2?1:ease(t,K.pull[0]+.02+.09*Math.abs(i-2),K.pull[0]+.42+.09*Math.abs(i-2));
  if(a<=0)continue;
  overlay(a,()=>{
   if(round>0){c.beginPath();c.roundRect(...r,round);c.clip()}
   if(i!==2){footage(i,t,r);return}
   if(t<K.retreat[0])pass(c,0,...r);
   else if(t<K.relight[1]){paintPlate(t);c.drawImage(plate,...r)}
   else{
    const d=ease(t,K.loop-.02,K.loop+.4);
    if(d<1)pass(c,0,...r);
    overlay(d,()=>footage(2,t,r))
   }
  });
  if(cam.p>.2)overlay(a*ease(cam.p,.2,.8)*.16,()=>{c.beginPath();c.roundRect(r[0]+.5,r[1]+.5,r[2]-1,r[3]-1,round);c.lineWidth=1;c.strokeStyle='#fff';c.stroke()})
 }
}

/* ---------- agents: one light each, first on the part it builds, then under its picture ---------- */
const crews=[12,14,14,11,11];
// Tool calls per 10 s, each builder's first 140 s: `calls` and `intervals` in lift.js. They drive the pulse of the 14 pins.
const calls={1:[3,4,3,2,1,0,2,1,2,3,1,2,1,1],2:[1,5,2,1,2,3,1,0,1,2,0,2,1,0],3:[0,3,4,3,2,0,0,1,2,2,0,1,0,0],4:[0,3,4,3,1,1,0,1,0,0,2,0,0,0],
 5:[0,3,4,4,1,1,3,0,1,1,0,0,1,1],6:[0,2,4,4,3,2,0,2,2,0,1,0,0,1],7:[2,4,4,2,2,1,2,2,0,1,2,1,1,0],8:[0,4,3,2,3,1,0,0,2,2,0,1,0,0],
 9:[0,3,4,2,2,1,0,3,3,3,2,2,2,1],10:[0,5,2,2,4,1,0,2,0,1,2,2,3,1],11:[0,4,3,3,2,0,0,0,0,1,3,2,2,1],12:[0,2,4,2,2,0,2,3,0,2,2,2,0,1],
 13:[0,3,4,3,1,1,1,3,1,2,0,1,1,1],14:[0,3,4,3,1,3,0,1,2,1,0,1,1,3]};
const COLS=4;
const crew=crews.map((n,i)=>{
 const slots=Array.from({length:n},(_,j)=>({r:Math.floor(j/COLS),x:j%COLS-(COLS-1)/2}));
 const byX=[...slots].sort((a,b)=>a.x-b.x||a.r-b.r);
 const list=(i===2?[...parts].sort((a,b)=>a.pin[0]-b.pin[0]):byX).map((p,j)=>({part:i===2?p:null,slot:byX[j]}));
 // the lowest row first, from the middle outwards
 [...list].sort((a,b)=>b.slot.r-a.slot.r||Math.abs(a.slot.x)-Math.abs(b.slot.x)).forEach((d,order)=>{
  d.start=K.drop+[.22,.1,0,.1,.22][i]+(i===2?.034:.046)*order;d.beat=(order*.37+i*.21)%1
 });
 return list
});
const FALL=.5,fallen=(d,t)=>clamp((t-d.start)/FALL),down=p=>p<.74?1.035*(p/.74)**1.8:1+.035*(1-(p-.74)/.26)**2;
const HIT=.72,landed=t=>crew.reduce((sum,list,i)=>sum+list.filter(d=>i===2?t>=d.part.on:fallen(d,t)>=HIT).length,0);
const sprite=(R,stops,dy=0)=>{const x=document.createElement('canvas');x.width=x.height=2*R;const g=x.getContext('2d'),s=g.createRadialGradient(R,R+dy*R,0,R,R,R);
 for(const [at,col] of stops)s.addColorStop(at,col);g.fillStyle=s;g.beginPath();g.arc(R,R,R-.5,0,Math.PI*2);g.fill();return x};
const bead=sprite(64,[[0,'#d6eefd'],[.45,'#8fcdf3'],[1,'#5fb0e4']],-.45);
const halo=sprite(64,[[0,'#69b6e6b0'],[.3,'#69b6e670'],[.62,'#69b6e61c'],[1,'#69b6e600']]);
function light(x,y,r,a,wide=2.7){c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=a;c.drawImage(halo,x-r*wide,y-r*wide,2*r*wide,2*r*wide);c.restore()}
const size4=()=>sm?{pitch:34,big:12,small:6.6,first:30}:{pitch:49,big:17,small:7.2,first:44};
function crewLights(i,t,cam){
 const {pitch,big,small,first}=size4(),r=cardRect(cam,i),cx=r[0]+r[2]/2,floor=r[1]+r[3];
 for(const d of crew[i]){
  const p=fallen(d,t),own=d.part;
  if(own?t<own.on:p<=0)continue;
  const sx=cx+d.slot.x*pitch*cam.k,sy=floor+(first+d.slot.r*pitch)*cam.k;
  let x=sx,y,rad;
  if(own){
   const [px,py]=crewPoint(r,own.pin);
   x=mix(px,sx,smooth(p));y=mix(py,sy,down(p));rad=mix(small,big,smooth(p))*ease(t,own.on,own.on+.26)
  }else{y=mix(floor-big*1.2,sy,down(p));rad=big}
  if(x<-60||x>W+60||y>H+60||rad<.3)continue;
  if(own&&t<own.on+.6){const k=(t-own.on)/.6;overlay(.8*(1-smooth(k)),()=>outer(x,y,rad+22*outCubic(k),blue,1.6))}
  // the pins pulse with the recorded tool calls; once landed, every light breathes in its own time
  let a=.55;
  if(own&&p<=0){const u=(t-own.on)*5,j=Math.floor(u),row=calls[own.id],v=mix(row[j%14],row[(j+1)%14],smooth(u-j))/4;a=.35+.65*Math.min(1,v)}
  else if(p>=1)a=.5+.16*Math.sin(2*Math.PI*((t-d.start)*.62+d.beat));
  light(x,y,rad,a);
  c.drawImage(bead,x-rad,y-rad,2*rad,2*rad);
  if(own&&p<.3)overlay(.85*(1-p/.3),()=>outer(x,y,rad+.8,'#02080d',1.5));
  const e=(t-d.start-FALL*HIT)/.4;if(e>0&&e<1)overlay(.3*(1-e),()=>outer(x,y,rad+pitch*.22*outCubic(e),'#a9daf8',1.3))
 }
}
// The room brightens with the number of agents in it.
function room(t,cam){
 const {pitch,first}=size4();
 for(let i=0;i<5;i++){
  const n=crew[i].filter(d=>fallen(d,t)>=HIT).length/14;if(!n)continue;
  const r=cardRect(cam,i),x=r[0]+r[2]/2,y=r[1]+r[3]+(first+pitch)*cam.k;
  c.save();c.translate(x,y);c.scale(1,.62);flare(0,0,column()*.95*cam.k,'#1d5f8f',.42*n);c.restore()
 }
}
/* three parts are named; a builder is called an agent wherever it is named */
const docks={6:[[.425,.292],-1],3:[[.606,.45],1],13:[[.811,.215],-1]},docksSm={6:[[.442,.25],-1],3:[[.6,.335],1],13:[[.811,.14],-1]};
function names(t,cam){
 const out=1-ease(t,K.named,K.named+.22);if(out<=0||t<K.parts)return;
 const r=cardRect(cam,2);
 for(const p of parts){
  if(!p.name)continue;
  const at=p.on,go=ease(t,at,at+.4);if(!go)continue;
  const [dock,side]=(sm?docksSm:docks)[p.id],[x,y]=crewPoint(r,p.pin),[dx,dy]=crewPoint(r,dock),ex=dx-side*(sm?13:18);
  overlay(out,()=>{
   shade('#02080dcc',5);
   const l1=Math.hypot(ex-x,dy-y),len=l1+Math.abs(dx-ex),d0=sm?9:10,d=mix(d0,len,go);
   c.beginPath();c.moveTo(mix(x,ex,d0/l1),mix(y,dy,d0/l1));
   if(d<=l1)c.lineTo(mix(x,ex,d/l1),mix(y,dy,d/l1));else{c.lineTo(ex,dy);c.lineTo(ex+Math.sign(dx-ex)*(d-l1),dy)}
   c.strokeStyle=blue;c.lineWidth=sm?2:1.5;c.stroke();
   overlay(ease(t,at+.1,at+.4),()=>{
    const tx=dx+side*(sm?9:11),al=side>0?'left':'right';
    label(lang('AGENT','智能体'),tx,dy,sm?24:17,blue,al,'mono',560);
    label(lang(...p.name),tx,dy+(sm?30:28),sm?31:26,ink,al,'sans',560)
   })
  })
 }
}

/* ---------- words ---------- */
function hook(t){
 const out=1-ease(t,K.hookOut,K.hookOut+.24);if(out<=0)return;
 overlay(1-reach(t)<1?.5*reach(t):0,()=>{const g=c.createLinearGradient(0,0,0,H*.3);g.addColorStop(0,'#010a16');g.addColorStop(1,'#010a1600');fill(0,0,W,H*.3,g)});
 const fs=sm?39:50,y=sm?46:66,a=lang('Not footage.','不是实拍。'),b=lang('Rendered from code.','由代码渲染。'),sp=zh?0:fs*.34;
 const wa=wide(a,fs,'sans',560),wb=wide(b,fs,'sans',560),x=(W-wa-wb-sp)/2;
 const ia=ease(t,K.hookA,K.hookA+.4),ib=ease(t,K.hookB,K.hookB+.4);
 c.save();shade('#010a16b0',14);
 overlay(out*ia*mix(1,.5,ease(t,2.3,3.1)),()=>label(a,x,y+7*(1-ia),fs,ink,'left','sans',560));
 overlay(out*ib,()=>{const bx=x+wa+sp,by=y+7*(1-ib);label(b,bx,by,fs,ink,'left','sans',560);
  // the word "code" takes the colour every agent will have
  const pre=lang('Rendered from ','由'),key=lang('code','代码');overlay(ease(t,2.3,3),()=>label(key,bx+wide(pre,fs,'sans',560),by,fs,'#8fd0f7','left','sans',560))});
 c.restore()
}
// One lockup for the whole opening: how many agents, and what they are doing. Only what changes moves.
const kit=()=>sm?{num:100,f1:40,f2:28,space:16,y:54,up:20,dn:20,quote:46,qy:129,root:128}:{num:134,f1:46,f2:30,space:24,y:84,up:23,dn:25,quote:60,qy:210,root:200};
function headline(t){
 const enter=ease(t,K.parts-.06,K.parts+.26),leave=ease(t,K.hand,K.hand+.3);
 if(!enter||leave>=1)return;
 const {num,f1,f2,space,y:y0,up,dn}=kit(),y=y0-(sm?8:12)*leave;
 const nw=wide('88',num,'sans',580),first=lang('coding agents','位编程智能体');
 const pre=lang('building ','同时搭建'),one=lang('one scene','一'),five=lang('five scenes','五'),post=lang(' at the same time','场戏');
 const from=lang('all from one written brief','全部始于一段提示词');
 const swap=ease(t,K.words,K.words+.36),source=ease(t,K.brief,K.brief+.36);
 const wp=wide(pre,f2,'sans',470),wo=wide(one,f2,'sans',560),wv=wide(five,f2,'sans',560),wq=wide(post,f2,'sans',470);
 const x=(W-nw-space-Math.max(wide(first,f1,'sans',560),wp+wv+wq))/2,tx=x+nw+space,y2=y+dn;
 overlay(enter*(1-leave),()=>{
  const n=Math.max(1,landed(t)),pop=1+.05*Math.sin(Math.PI*clamp((t-K.drop-1.08)/.4));
  c.save();c.translate(x+nw,y);c.scale(pop,pop);label(String(n),0,0,num,blue,'right','sans',580);c.restore();
  label(first,tx,y-up,f1,ink,'left','sans',560);
  overlay(1-source*1.8,()=>{
   const yy=y2-f2*.5*source,ww=mix(wo,wv,swap);
   label(pre,tx,yy,f2,muted,'left','sans',470);
   overlay(1-swap*1.8,()=>label(one,tx+wp,yy-f2*.55*swap,f2,ink,'left','sans',560));
   overlay(swap*1.8-.8,()=>label(five,tx+wp,yy+f2*.55*(1-swap),f2,ink,'left','sans',560));
   label(post,tx+wp+ww,yy,f2,muted,'left','sans',470)
  });
  overlay(source*1.8-.8,()=>label(from,tx,y2+f2*.5*(1-source),f2,lime,'left','sans',520))
 })
}
const root=()=>[W/2,kit().root];
function brief(t){
 const go=clamp((t-K.hand)/.6);
 if(t<K.quote||go>=1)return;
 const [rx,ry]=root(),k=kit(),fs=zh?k.quote*.9:k.quote;
 const str=lang('“the slow first seconds of the rise …”','“拍下火箭缓缓升空的最初几秒……”');
 const typed=str.slice(0,Math.floor(str.length*clamp((t-K.quote)/.6)+1e-6)),full=wide(str,fs,'serif',440);
 const pull=smooth(go),u=1-pull;
 c.save();c.translate(mix(W/2,rx,pull),mix(k.qy,ry,pull));c.scale(Math.max(.012,u),Math.max(.05,mix(u,1,.1*u)));
 overlay(1-ease(go,.7,1),()=>{
  label(typed,-full/2,0,fs,go>.05?lime:ink,'left','serif',440);
  const at=-full/2+wide(typed,fs,'serif',440);
  overlay(1-ease(t,K.quote+.75,K.quote+1.05),()=>fill(at+5,-fs*.42,sm?3:3.5,fs*.86,lime))
 });
 c.restore()
}
function showrunner(t){
 const a=clamp((t-K.hand-.42)/.36);if(!a)return;
 const [x,y]=root(),k=outCubic(a),ping=clamp((t-K.hand-.54)/.8),up=ease(t,K.lead,K.lead+.34);
 flare(x,y,sm?40:54,lime,.3*k);
 if(ping>0&&ping<1)overlay(.8*(1-ping),()=>outer(x,y,14+(sm?22:36)*outCubic(ping),lime,2));
 outer(x,y,14*k,lime,1.6);dot(x,y,7*k,lime);
 overlay(up,()=>{
  const {num,f1,f2,space,y:y0,up:rise,dn}=kit(),ty=y0+(sm?8:12)*(1-up);
  const s1=lang('Showrunner','位总导演'),s2=lang(' agent','智能体'),s3=lang('reads ','先读'),s4=lang('the brief','这段提示词');
  const nw=wide('1',num,'sans',580),w1=wide(s1,f1,'sans',560),w2=wide(s2,f1,'sans',560),w3=wide(s3,f2,'sans',470),w4=wide(s4,f2,'sans',560);
  const x0=(W-nw-space-Math.max(w1+w2,w3+w4))/2,tx=x0+nw+space;
  label('1',x0,ty,num,lime,'left','sans',580);
  label(s1+s2,tx,ty-rise,f1,ink,'left','sans',560);
  label(s3,tx,ty+dn,f2,muted,'left','sans',470);label(s4,tx+w3,ty+dn,f2,lime,'left','sans',560)
 })
}

// The engines light the shot again: a small hot core first, then a wide warm glow that fades into the finished picture.
function ignite(t,cam){
 const u=(t-K.relight[0])/(K.loop-K.relight[0]);if(u<=0||u>=1)return;
 const [x,y]=crewPoint(cardRect(cam,2),[core[0],core[1]+.08]),g=smooth(u);
 c.save();c.globalCompositeOperation='screen';
 flare(x,y,cam.w*mix(.05,.24,g),'#ffb877',.5*Math.sin(Math.PI*Math.min(1,u*1.1)));
 flare(x,y,cam.w*mix(.03,.09,g),'#fff1dc',.8*Math.sin(Math.PI*u)**1.5);
 c.restore()
}

/* ---------- one frame ---------- */
let playing=false,now=0;
function draw(t=now){
 if(!W)return;
 c.setTransform(scale,0,0,scale,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 fill(0,0,W,H,bg);
 const cam=camera(t);
 if(t>K.drop){room(t,cam);for(const i of [0,4,1,3])crewLights(i,t,cam)}
 pictures(t,cam);
 ignite(t,cam);
 names(t,cam);if(t>K.parts)crewLights(2,t,cam);
 overlay(.3*ease(t,K.brief-.05,K.brief+.6)+.18*ease(t,K.hand,K.lead+.4),()=>fill(0,0,W,H,bg));
 hook(t);headline(t);brief(t);showrunner(t)
}
let asked=false,waiting=false;
function queue(){if(!asked){asked=true;requestAnimationFrame(()=>{asked=false;if(playing||waiting)return;if(again){again=false;media(now,false)}draw()})}}

/* ---------- clock and controls ---------- */
const play=$('#play'),seek=$('#seek'),time=$('#time'),said=$('#said');
const spoken=[[0,'Not footage. Rendered from code.','不是实拍，由代码渲染。'],[K.parts,'14 coding agents building one scene at the same time.','14 位编程智能体，同时搭建一场戏。'],
 [K.words,'62 coding agents building five scenes at the same time.','62 位编程智能体，同时搭建五场戏。'],[K.brief,'All from one written brief: “the slow first seconds of the rise …”','全部始于一段提示词：“拍下火箭缓缓升空的最初几秒……”'],[K.lead,'1 Showrunner agent reads the brief.','1 位总导演智能体，先读这段提示词。']];
const pad=t=>'0:'+String(Math.floor(t+1e-6)).padStart(2,'0');
function ui(){
 seek.value=now;seek.style.setProperty('--p',now/END*100+'%');
 time.innerHTML='<b>'+pad(now)+'</b> / '+pad(END);
 const line=[...spoken].reverse().find(l=>now>=l[0]),text=lang(line[1],line[2]);
 if(said.textContent!==text){said.textContent=text;stage.setAttribute('aria-label',text)}
 const name=playing?lang('Pause','暂停'):lang('Play','播放');
 if(play.title!==name){play.title=name;play.setAttribute('aria-label',name);
  play.innerHTML=playing?'<svg viewBox="0 0 14 14"><path d="M2.5 1h3v12h-3zM8.5 1h3v12h-3z"/></svg>':'<svg viewBox="0 0 14 14"><path d="M3 1l10 6-10 6z"/></svg>'}
}
let last=0;
function tick(stamp){
 if(!playing)return;
 now=Math.min(END,now+Math.min(.25,Math.max(0,(stamp-last)/1000)));last=stamp;
 media(now,true);draw(now);ui();
 if(now>=END){stop();return}
 requestAnimationFrame(tick)
}
async function start(){
 if(playing||waiting)return;
 if(now>=END-.01){waiting=true;now=0;media(0,false);await until(at(steam,0),900);waiting=false}
 playing=true;last=performance.now();ui();requestAnimationFrame(tick)
}
function stop(){playing=false;media(now,false);ui();draw(now)}
const toggle=()=>playing?stop():start();
function go(t){now=Math.max(0,Math.min(END,t));if(!playing){media(now,false);draw(now)}ui()}
play.onclick=toggle;stage.onclick=toggle;
seek.max=END;seek.setAttribute('aria-label',lang('Position','播放位置'));seek.oninput=()=>go(+seek.value);
addEventListener('keydown',e=>{if(e.key===' '&&e.target!==play){e.preventDefault();toggle()}});
document.documentElement.lang=zh?'zh-CN':'en';
$('#langs').innerHTML='<a href="?lang=en"'+(zh?'':' aria-current="true"')+'>EN</a> | <a href="?lang=zh"'+(zh?' aria-current="true"':'')+'>中文</a>';
$('#note').textContent=lang('Based on the production records for the Apollo 11 launch rebuild. Parallel work is shown in compressed time.','本演示取材于《阿波罗 11 号》发射段的重制记录。动画压缩了各组并行工作的时间。');
new ResizeObserver(()=>{size();draw()}).observe(stage);
size();ui();

/* ---------- start: frozen at ?t=, or play ---------- */
const until=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
const at=(v,s)=>new Promise(done=>{
 const go=()=>{if(v.readyState>=2&&Math.abs(v.currentTime-s)<.004)return done();v.addEventListener('seeked',done,{once:true});v.currentTime=s};
 if(v.error)return done();
 v.addEventListener('error',done,{once:true});
 if(v.readyState>=1)go();else v.addEventListener('loadedmetadata',go,{once:true})
});
const fonts=Promise.all(['560 40px "DM Sans"','470 30px "DM Sans"','540 20px "Geist Mono"','italic 440 60px "Source Serif"','440 60px "Source Serif"'].map(f=>document.fonts.load(f,'Aa1')));
const pictureReady=i=>i.complete?0:new Promise(r=>{i.addEventListener('load',r,{once:true});i.addEventListener('error',r,{once:true})});
window.__clock=()=>now;
(async()=>{
 if(query.has('t')){
  now=Math.max(0,Math.min(END,parseFloat(query.get('t'))||0));ui();
  await until(Promise.all([fonts,...stills.take.map(pictureReady),at(steam,steamAt(now)),...cards.map((v,i)=>at(v,cardAt(i,now).at))]),5000);
  size();draw(now);
  requestAnimationFrame(()=>{draw(now);window.__ready=true});
  return
 }
 // First frame first: the clock starts when the shot can move.
 await until(Promise.all([fonts,at(steam,0),pictureReady(stills.film)]),4000);
 size();draw(0);window.__ready=true;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){go(8.6);return}
 cards.forEach((v,i)=>at(v,cardAt(i,0).at));
 start()
})();
})();
