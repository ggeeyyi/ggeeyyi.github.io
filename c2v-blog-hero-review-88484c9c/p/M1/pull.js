/* Opening of the hero, "Pull back from one shot to sixty-two", revised after the blind review.
   One clock in seconds. draw(t) is a pure function of t, so the picture can be paused, sought or frozen anywhere.
   ?open=split replaces one transition only (the light retreat); from 3.5 s on both versions are the same.
   Helper names (mix, ease, label, dot, crewPoint, prologue...) follow site/assets/lift.js, so the parts can move there. */
const SITE='/nano-code2video-harness-blog/';
(()=>{
'use strict';
const LIFT=SITE+'assets/lift/',query=new URLSearchParams(location.search);
const zh=query.get('lang')==='zh',lang=(a,b)=>zh?b:a,SPLIT=query.get('open')==='split';
const $=s=>document.querySelector(s),stage=$('#stage'),canvas=stage.querySelector('canvas'),c=canvas.getContext('2d',{alpha:false});
const lime='#b9e769',blue='#69b6e6',ink='#f6f8f9',muted='#b9c5d1',bg='#02080d';
const width16=16/9;

/* ---------- beats, in seconds ---------- */
const END=13;
const K={
 hookA:.15,hookB:.6,hookOut:3.2,             // "Not footage." / "Rendered from code."
 slow:.6,stop:3.2,                           // the clip runs down and rests on frame 46 of 61
 retreat:[2.1,3.2],line:[1.2,3.0],           // A: the light goes home.  B: one line sweeps across
 back:[2.2,4.1],                             // the camera starts to back away
 parts:3.5,together:4.35,named:5.8,          // the 14 parts wake; how long they worked together; the three names leave
 relight:[5.2,6.0],go:[5.3,6.6],            // the light returns and the clip runs on from where it rested
 pull:[6,7.7],cards:6,loop:7.1,              // the pull-back; four neighbours run; the middle card starts over
 drop:6.53,words:6.75,                       // dots leave the pictures; 14 / one scene becomes 62 / five scenes
 brief:8.25,quote:8.35,rise:8.95,            // the brief types over the held picture; "the rise" is tied to its scene
 hand:11.2,lead:11.45                        // the quote goes into the dot; the showrunner has it
};
const REST=1.9,FILM=2.5;                      // where the clip rests, and its last frame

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
// The clip slows to a stop at REST, waits as wireframe, then runs on from the same frame: the rocket never drops back.
const steamAt=t=>t<K.slow?t:t<K.go[0]?K.slow+(REST-K.slow)*(1-(1-clamp((t-K.slow)/(K.stop-K.slow)))**2)
 :REST+(FILM-REST)*(1-(1-clamp((t-K.go[0])/(K.go[1]-K.go[0])))**2);
const steamRate=t=>t<K.slow?1:t<K.stop?1-(t-K.slow)/(K.stop-K.slow):t<K.go[0]||t>=K.go[1]?0:1-(t-K.go[0])/(K.go[1]-K.go[0]);
// rushes.mp4 is five segments of 60 frames (2.5 s each), in the order of the film.
// The four neighbours start over while the picture dims for the brief and again at the hand-over; Liftoff runs slower, once, under the quote.
const SEG=2.5,TURN=SEG-2/24,RATE=[.75,.75,.58,.75,.75],phase=[.5,.55,0,.6,.65];
function cardAt(i,t){
 const from=i===2?K.loop:K.cards,run=phase[i]+Math.max(0,t-from)*RATE[i],turn=Math.floor(run/TURN);
 return {at:i*SEG+run-turn*TURN+.004,turn,age:(run-turn*TURN)/RATE[i],on:t>=from}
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
 cards.forEach((v,i)=>{const a=cardAt(i,t);keep(v,a.at,moving&&a.on?RATE[i]:0,moving,i)})
}

/* ---------- canvas helpers (as in lift.js) ---------- */
let W=1200,H=675,sm=false,scale=1;
function size(){
 const b=stage.getBoundingClientRect();if(!b.width)return;
 sm=b.width<760;W=sm?784:1200;H=W/width16;
 const w=Math.min(2200,Math.round(b.width*Math.max(1.25,devicePixelRatio||1))),h=Math.round(w/width16);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 scale=w/W;
 const pw=Math.min(1280,Math.round(b.width*Math.max(1,devicePixelRatio||1))),gw=Math.min(1280,w);
 if(wire.width!==pw){wire.width=pw;wire.height=Math.round(pw/width16);wireKey=''}
 if(glow.width!==gw){glow.width=gw;glow.height=Math.round(gw/width16)}                  // as sharp as the stage: no change when the soft ends come and go
}
const overlay=(a,fn)=>{if(a<=0)return;c.save();c.globalAlpha*=Math.min(1,a);fn();c.restore()};
function fill(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function outer(x,y,r,col,lw=1.6){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=col;c.lineWidth=lw;c.stroke()}
function pathLine(pts,col,lw){c.beginPath();pts.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x,y));c.strokeStyle=col;c.lineWidth=lw;c.stroke()}
function trace(pts,k,col,lw){                                                   // the first k of a path, by length
 const seg=pts.slice(1).map((q,i)=>Math.hypot(q[0]-pts[i][0],q[1]-pts[i][1]));let left=k*seg.reduce((a,b)=>a+b,0);const out=[pts[0]];
 for(let i=0;i<seg.length&&left>0;i++){const u=Math.min(1,left/(seg[i]||1));out.push([mix(pts[i][0],pts[i+1][0],u),mix(pts[i][1],pts[i+1][1],u)]);left-=seg[i]}
 if(out.length>1)pathLine(out,col,lw)
}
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

/* ---------- the 14 parts: outlines and pins from lift.js 402-443, aligned to the frame the clip rests on ---------- */
// How far the rocket stands below its last place (share of the picture's height), every ten frames, measured on the clip.
const SINK=[.1375,.1181,.0973,.075,.0514,.0264,0];
const sink=s=>{const x=clamp(s/FILM)*6,i=Math.min(5,Math.floor(x));return mix(SINK[i],SINK[i+1],x-i)};
const low=sink(REST),place=([u,v,g],d)=>[u,v+g*d];                              // g: how much of the rocket's rise a point shares
const filmTime=t=>playing&&has(steam)&&!steam.seeking?Math.min(FILM,steam.currentTime):steamAt(t);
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
 p.rides=[6,7,8,14].includes(p.id);
 const align=([u,v])=>{
  if([12,13,1].includes(p.id))return [u,v-.034,0];
  if(p.rides)return [u+.027,.16+(v-.158)*.804,1];
  if(p.id===9){const y=.505+(v-.585)*1.55;return [u+.026,y,clamp((.784-y)/.277)]}   // the flame hangs from the rocket and ends on the pad
  return [u+.016,v-.024,0]
 };
 p.pin=align(p.pin);p.shape=p.shape.map(poly=>poly.map(q=>place(align(q),low)));
 const d=p.shape.flatMap(poly=>poly.flatMap((a,i)=>{const b=poly[(i+1)%poly.length];
  return [0,.25,.5,.75].map(k=>Math.hypot((mix(a[0],b[0],k)-core[0])*640,(mix(a[1],b[1],k)-core[1])*360))}));
 p.near=Math.min(...d);p.far=Math.max(...d);p.edge=6+.12*(p.far-p.near)+(p.soft||0);
 // each outline is painted once, with its soft edge; later only the light moves over it
 const all=p.shape.flat(),pad=2+(p.soft||0)*2,x0=Math.max(0,Math.floor(Math.min(...all.map(q=>q[0]))*640-pad)),y0=Math.max(0,Math.floor(Math.min(...all.map(q=>q[1]))*360-pad));
 const w=Math.min(640,Math.ceil(Math.max(...all.map(q=>q[0]))*640+pad))-x0,h=Math.min(360,Math.ceil(Math.max(...all.map(q=>q[1]))*360+pad))-y0;
 p.box=[x0,y0,w,h];p.mask=document.createElement('canvas');p.mask.width=w;p.mask.height=h;
 const g=p.mask.getContext('2d');g.fillStyle='#fff';g.translate(-x0,-y0);
 if(p.soft){g.shadowColor='#fff';g.shadowBlur=p.soft;g.shadowOffsetX=1280;g.translate(-1280,0)}
 g.beginPath();for(const poly of p.shape){poly.forEach(([u,v],i)=>g[i?'lineTo':'moveTo'](u*640,v*360));g.closePath()}g.fill()
}
// Outward from the engines. Every part takes .6 s and the 14 starts lie within .66 s: they overlap, as they did in the records.
const wave=[8,6,9,3,7,14,5,11,4,10,2,13,12,1];
wave.forEach((id,i)=>{parts.find(p=>p.id===id).on=K.parts+[0,.04,.09,.16,.22,.27,.32,.37,.42,.46,.5,.54,.6,.66][i]});
const lit=(p,t)=>ease(t,p.on,p.on+.6);

/* ---------- the picture: finished film, and the same frame as wire geometry ---------- */
const canvas2=(w,h)=>{const x=document.createElement('canvas');x.width=w;x.height=h;return x};
const wire=canvas2(2,2),pc=wire.getContext('2d'),glow=canvas2(2,2),gc=glow.getContext('2d');
const gel=canvas2(640,360),gelInk=gel.getContext('2d'),night=canvas2(640,360),nightInk=night.getContext('2d'),brush=canvas2(640,360),bi=brush.getContext('2d');
const heatBox=canvas2(192,288),hi=heatBox.getContext('2d');
// steam.mp4 holds four synchronous passes of the same camera: 0 film, 1 wire + plumes, 2 wire, 3 clay.
function pass(g,n,x,y,w,h){
 const src=has(steam)?steam:steam._copy;
 if(src){const iw=(src.videoWidth||src.width)/2,ih=(src.videoHeight||src.height)/2;g.drawImage(src,iw*(n%2)+1,ih*(n>>1)+1,iw-2,ih-2,x,y,w,h);return}
 const s=n?stills.wire:stills.film;if(s.naturalWidth)g.drawImage(s,x,y,w,h)
}
function paintPart(p,tone,stops,d){
 const [x,y,w,h]=p.box,cx=core[0]*640-x,cy=core[1]*360-y,g=bi.createRadialGradient(cx,cy,0,cx,cy,400);
 for(const [r,a] of stops)g.addColorStop(clamp(r/400),tone+Math.round(255*clamp(a)).toString(16).padStart(2,'0'));
 bi.save();bi.beginPath();bi.rect(0,0,w,h);bi.clip();bi.clearRect(0,0,w,h);bi.fillStyle=g;bi.fillRect(0,0,w,h);
 bi.globalCompositeOperation='destination-in';bi.drawImage(p.mask,0,0);bi.restore();
 gelInk.drawImage(brush,0,0,w,h,x,y+(p.rides?(d-low)*360:0),w,h)
}
// The picture has no frame while it is wire: its ends fade into the room.
function feather(g,w,h,e){
 if(e<=0)return;
 g.globalCompositeOperation='destination-in';
 const s=g.createLinearGradient(0,0,w,0);for(const [at,a] of [[0,1-e],[.09,1],[.91,1],[1,1-e]])s.addColorStop(at,'rgba(0,0,0,'+a+')');
 g.fillStyle=s;g.fillRect(0,0,w,h);
 const u=g.createLinearGradient(0,0,0,h);u.addColorStop(0,'rgba(0,0,0,'+(1-e)+')');u.addColorStop(.12,'#000');g.fillStyle=u;g.fillRect(0,0,w,h);
 g.globalCompositeOperation='source-over'
}
const vignette=t=>ease(t,2.4,3.2)*(1-ease(t,K.pull[0]+.35,K.pull[0]+.75));
let wireKey='';
function wires(t){
 const w=wire.width,h=wire.height,d=sink(filmTime(t)),e=ease(t,2.4,3.2);
 // the plumes never quite leave; in the split version they stay nearly full until the line has passed
 const smoke=mix(SPLIT?mix(.85,.45,ease(t,2.75,3.5)):.45,1,ease(t,4.05,4.9)),heat=mix(.2,1,ease(t,K.parts+.1,K.parts+.7)),dark=.5*ease(t,K.parts,K.parts+.35);
 const ks=parts.map(p=>lit(p,t));
 // the clip rests from 3.2 s: then the wire picture only changes with these numbers and need not be painted again
 const key=playing&&has(steam)&&t>K.stop+.2?[w,smoke,heat,dark,e,...ks].map(v=>v.toFixed(3)).join():'';
 if(key&&key===wireKey)return;
 wireKey=key;
 pc.globalCompositeOperation='source-over';pc.globalAlpha=1;pc.clearRect(0,0,w,h);
 pass(pc,2,0,0,w,h);
 pc.globalAlpha=smoke;pass(pc,1,0,0,w,h);pc.globalAlpha=1;
 // the filmed exhaust stays under the wire rocket, as a small feathered crop
 const src=has(steam)?steam:steam._copy;
 if(src){
  const iw=(src.videoWidth||src.width)/2,ih=(src.videoHeight||src.height)/2;
  hi.setTransform(1,0,0,1,0,0);hi.globalCompositeOperation='source-over';hi.drawImage(src,iw*.422,ih*.47,iw*.15,ih*.4,0,0,192,288);hi.scale(96,144);
  const f=hi.createRadialGradient(1,1,.06,1,1,1);for(const [at,a] of [[0,1],[.5,.8],[1,0]])f.addColorStop(at,'rgba(0,0,0,'+a+')');
  hi.globalCompositeOperation='destination-in';hi.fillStyle=f;hi.fillRect(0,0,2,2);
  pc.globalAlpha=heat;pc.drawImage(heatBox,w*.422,h*.47,w*.15,h*.4);pc.globalAlpha=1
 }
 // white wires are the brightest thing on the page: bring them down to the pale blue of the figure
 pc.globalCompositeOperation='multiply';pc.fillStyle='#b4c9dd';pc.fillRect(0,0,w,h);
 if(t>K.parts){
  gelInk.clearRect(0,0,640,360);
  const on=parts.map((p,i)=>({p,k:ks[i],r:mix(p.near,p.far+p.edge,ks[i])})).filter(o=>t>o.p.on);
  for(const {p,r} of on)paintPart(p,p.tone,[[r-p.edge,1],[r,0]],d);
  nightInk.globalCompositeOperation='source-over';nightInk.fillStyle='#03070c';nightInk.fillRect(0,0,640,360);
  nightInk.globalCompositeOperation='destination-out';nightInk.drawImage(gel,0,0);
  const lay=(s,mode,a)=>{pc.globalCompositeOperation=mode;pc.globalAlpha=a;pc.drawImage(s,0,0,w,h)};
  lay(night,'source-over',dark);
  lay(gel,'color',.86);
  for(const {p,k,r} of on)if(k<1)paintPart(p,ink,[[r-p.edge*1.2,0],[r-p.edge*.5,(p.soft>9?.35:.9)*(1-k**6)],[r+p.edge*.2,0]],d);
  lay(gel,'overlay',.62);
  pc.globalAlpha=1
 }
 pc.globalCompositeOperation='source-over';feather(pc,w,h,e)
}
// A. reach: how far the engine light goes. 1 = the finished shot, 0 = wires.
const reach=t=>t<4.5?SPLIT?0:1-cosineEase(t,...K.retreat):cosineEase(t,...K.relight);
function film(r,e,fn){                                                         // the finished pass, with soft ends and an optional mask
 if(e<=0&&!fn){pass(c,0,...r);return}
 const w=glow.width,h=glow.height;
 gc.globalCompositeOperation='source-over';gc.clearRect(0,0,w,h);pass(gc,0,0,0,w,h);feather(gc,w,h,e);
 if(fn){gc.globalCompositeOperation='destination-in';gc.fillStyle=fn(w,h);gc.fillRect(0,0,w,h)}
 c.drawImage(glow,...r)
}
function lightFrom(r,f,e){
 if(f<=0)return;
 film(r,e,f>=1?null:(w,h)=>{
  const x=core[0]*w,y=core[1]*h,far=Math.hypot(Math.max(x,w-x),Math.max(y,h-y)),soft=far*.6,q=(far+soft)*f;
  const g=gc.createRadialGradient(x,y,Math.max(0,q-soft),x,y,Math.max(1,q));
  for(const [at,a] of [[0,1],[.35,.82],[.7,.26],[1,0]])g.addColorStop(at,'rgba(0,0,0,'+a*clamp(q/soft)+')');
  return g
 })
}
// B. where the line stands, as a share of the picture's width: an even sweep with soft ends.
const sweep=t=>{const a=.16,u=clamp((t-K.line[0])/(K.line[1]-K.line[0])),v=1/(1-a);return u<a?v*u*u/(2*a):u<1-a?v*(u-a/2):1-v*(1-u)**2/(2*a)};
function lineRight(r,t){
 const u=sweep(t);if(u>=1)return;
 c.save();c.beginPath();c.rect(r[0]+u*r[2],r[1],r[2],r[3]);c.clip();film(r,vignette(t));c.restore()
}
function splitLine(t,cam){
 if(!SPLIT||t<=K.line[0]||t>=K.line[1])return;
 const r=cardRect(cam,2),u=sweep(t),x=r[0]+u*r[2],a=ease(t,K.line[0],K.line[0]+.2)*(1-ease(u,.9,1)),top=Math.max(0,r[1]),bottom=Math.min(H,r[1]+r[3]);
 // the line opens where the sentence stands
 const {x0,x1,y,half}=hookBox(),near=ease(x,x0-60,x0-14)*(1-ease(x,x1+14,x1+60)),gap=half*near;
 overlay(a,()=>{
  const g=c.createLinearGradient(x-26,0,x+26,0);g.addColorStop(0,'#b4e1f500');g.addColorStop(.5,'#b4e1f545');g.addColorStop(1,'#b4e1f500');
  const bar=(p,q)=>{if(q>p)fill(x-26,p,52,q-p,g),fill(x-(sm?1.6:1.2),p,sm?3.2:2.4,q-p,'#f6f8f9')};
  if(gap<=1){bar(top,bottom);return}
  // both ends of the opening fade out over a few steps instead of being cut
  const n=8,step=24/n,up=y-gap,down=y+gap;bar(top,up-24);bar(down+24,bottom);
  for(let j=0;j<n;j++)overlay(1-(j+.5)/n,()=>{bar(Math.max(top,up-24+j*step),up-24+(j+1)*step);bar(down+24-(j+1)*step,down+24-j*step)})
 })
}

/* ---------- camera: five cards on one wall, first so close that the middle one is the whole picture ---------- */
const gap=()=>sm?5:8,column=()=>(W-4*gap())/5;
const rowY=()=>H*(sm?.429:.438),rowLow=()=>H*(sm?.543:.527);            // centre of the cards: after the pull-back, and with the brief above them
function camera(t){
 const col=column(),near=W*Math.exp(Math.log(.88)*ease(t,...K.back)+Math.log(.975)*ease(t,3.8,6.4)),p=travel((t-K.pull[0])/(K.pull[1]-K.pull[0]));
 const w=Math.exp(mix(Math.log(near),Math.log(col),p));
 const yNear=mix(H*.5,H*.575,ease(t,...K.back)),u=(w-col)/(near-col);
 const y=p>0?mix(rowY(),yNear,clamp(u)):yNear;
 return {w,k:w/col,y:y+(rowLow()-rowY())*ease(t,K.brief-.1,K.brief+.6),p}
}
const cardRect=(cam,i)=>{const h=cam.w/width16;return [W/2+(i-2)*(column()+gap())*cam.k-cam.w/2,cam.y-h/2,cam.w,h]};
function crewPoint(r,[u,v]){return [r[0]+u*r[2],r[1]+v*r[3]]}
function footage(i,t,r){
 const v=cards[i],a=cardAt(i,t),live=has(v)&&!v.seeking&&own(v,i),src=live?v:v._copy||stills.take[i];
 if(src.naturalWidth!==0)c.drawImage(src,...r);
 if(playing&&live&&v._copy&&a.turn>0)overlay(1-ease(a.age,0,.4),()=>c.drawImage(v._copy,...r))   // no hard cut when a clip starts over
}
const corner=t=>8*ease(t,K.pull[0]+.2,K.pull[0]+.8)*(sm?.7:1);
function pictures(t,cam){
 const round=corner(t);
 for(const i of [0,4,1,3,2]){
  const r=cardRect(cam,i);if(r[0]>W||r[0]+r[2]<0)continue;
  const a=i===2?1:ease(t,K.pull[0]+.02+.09*Math.abs(i-2),K.pull[0]+.42+.09*Math.abs(i-2));
  if(a<=0)continue;
  overlay(a,()=>{
   if(round>0){c.beginPath();c.roundRect(...r,round);c.clip()}
   if(i!==2){footage(i,t,r);return}
   if(t<(SPLIT?K.line[0]:K.retreat[0]))pass(c,0,...r);
   else if(t<K.relight[1]){wires(t);c.drawImage(wire,...r);if(SPLIT&&t<K.line[1])lineRight(r,t);else lightFrom(r,reach(t),t<4.5?0:vignette(t))}
   else{
    const d=ease(t,K.loop-.02,K.loop+.4);
    if(d<1)film(r,vignette(t));
    overlay(d,()=>footage(2,t,r))
   }
  });
  if(cam.p>.2)overlay(a*ease(cam.p,.2,.8)*.16,()=>{c.beginPath();c.roundRect(r[0]+.5,r[1]+.5,r[2]-1,r[3]-1,round);c.lineWidth=1;c.strokeStyle='#fff';c.stroke()})
 }
}
// The engines light the shot again: a small hot core first, then a wide warm glow that fades into the finished picture.
function ignite(t,cam){
 const u=(t-K.relight[0])/(K.relight[1]+.35-K.relight[0]);if(u<=0||u>=1)return;
 const [x,y]=crewPoint(cardRect(cam,2),[core[0],core[1]+.08]),g=smooth(u);
 c.save();c.globalCompositeOperation='screen';
 flare(x,y,cam.w*mix(.05,.24,g),'#ffb877',.5*Math.sin(Math.PI*Math.min(1,u*1.1)));
 flare(x,y,cam.w*mix(.03,.09,g),'#fff1dc',.8*Math.sin(Math.PI*u)**1.5);
 c.restore()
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
  d.start=K.drop+[.22,.1,0,.1,.22][i]+.034*order;d.beat=(order*.37+i*.21)%1
 });
 return list
});
const FALL=.5,fallen=(d,t)=>clamp((t-d.start)/FALL),down=p=>p<.74?1.035*(p/.74)**1.8:1+.035*(1-(p-.74)/.26)**2;
const HIT=.72,landed=t=>crew.reduce((sum,list,i)=>sum+list.filter(d=>i===2?t>=d.part.on:fallen(d,t)>=HIT).length,0);
const sprite=(R,stops,dy=0)=>{const x=canvas2(2*R,2*R),g=x.getContext('2d'),s=g.createRadialGradient(R,R+dy*R,0,R,R,R);
 for(const [at,col] of stops)s.addColorStop(at,col);g.fillStyle=s;g.beginPath();g.arc(R,R,R-.5,0,Math.PI*2);g.fill();return x};
const bead=sprite(64,[[0,'#d6eefd'],[.45,'#8fcdf3'],[1,'#5fb0e4']],-.45);
const halo=sprite(64,[[0,'#69b6e6b0'],[.3,'#69b6e670'],[.62,'#69b6e61c'],[1,'#69b6e600']]);
function light(x,y,r,a,wide=2.7){c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=a;c.drawImage(halo,x-r*wide,y-r*wide,2*r*wide,2*r*wide);c.restore()}
const size4=()=>sm?{pitch:34,big:12,small:6.6,first:30}:{pitch:49,big:17,small:7.2,first:44};
function crewLights(i,t,cam){
 const {pitch,big,small,first}=size4(),r=cardRect(cam,i),cx=r[0]+r[2]/2,floor=r[1]+r[3],rise=i===2?sink(filmTime(t)):0;
 for(const d of crew[i]){
  const p=fallen(d,t),own=d.part;
  if(own?t<own.on:p<=0)continue;
  const sx=cx+d.slot.x*pitch*cam.k,sy=floor+(first+d.slot.r*pitch)*cam.k;
  let x=sx,y,rad;
  if(own){
   const [px,py]=crewPoint(r,place(own.pin,rise));                              // the pins on the rocket ride with it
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
/* Three parts are named. On a phone the names stand in the open sky right of the rocket, clear of the smoke. */
const docks={6:[.425,.32,-1],3:[.606,.45,1],13:[.811,.215,-1]},docksSm={6:[.553,.2,1],3:[.573,.325,1],13:[.813,.2,1]};
function names(t,cam){
 const out=1-ease(t,K.named,K.named+.22);if(out<=0||t<K.parts)return;
 const r=cardRect(cam,2),rise=sink(filmTime(t));
 for(const p of parts){
  if(!p.name)continue;
  const at=p.on,go=ease(t,at,at+.4);if(!go)continue;
  const [du,dv,side]=(sm?docksSm:docks)[p.id],[x,y]=crewPoint(r,place(p.pin,rise)),[dx,dy]=crewPoint(r,[du,dv]),ex=dx-side*(sm?11:18);
  overlay(out,()=>{
   shade('#02080dcc',5);
   const l1=Math.hypot(ex-x,dy-y),len=l1+Math.abs(dx-ex),d0=sm?9:10,d=mix(d0,len,go);
   c.beginPath();c.moveTo(mix(x,ex,d0/l1),mix(y,dy,d0/l1));
   if(d<=l1)c.lineTo(mix(x,ex,d/l1),mix(y,dy,d/l1));else{c.lineTo(ex,dy);c.lineTo(ex+Math.sign(dx-ex)*(d-l1),dy)}
   c.strokeStyle=blue;c.lineWidth=sm?2:1.5;c.stroke();
   overlay(ease(t,at,at+.25),()=>{
    const tx=dx+side*(sm?7:11),al=side>0?'left':'right';
    if(sm){label(lang(...p.name),tx,dy,26,ink,al,'sans',570);return}
    label(lang('AGENT','智能体'),tx,dy,17,blue,al,'mono',560);
    label(lang(...p.name),tx,dy+28,26,ink,al,'sans',560)
   })
  })
 }
}

/* ---------- words ---------- */
function hookBox(){
 const fs=sm?39:50,y=sm?46:66,a=lang('Not footage.','不是实拍。'),b=lang('Rendered from code.','由代码渲染。'),sp=zh?0:fs*.34;
 const wa=wide(a,fs,'sans',560),wb=wide(b,fs,'sans',560),x0=(W-wa-wb-sp)/2;
 return {fs,y,a,b,x0,xb:x0+wa+sp,x1:x0+wa+wb+sp,half:fs*.78}
}
function hook(t){
 const out=1-ease(t,K.hookOut,K.hookOut+.24);if(out<=0)return;
 const day=SPLIT?1-sweep(t):reach(t);
 overlay(.5*day,()=>{const g=c.createLinearGradient(0,0,0,H*.3);g.addColorStop(0,'#010a16');g.addColorStop(1,'#010a1600');fill(0,0,W,H*.3,g)});
 const {fs,y,a,b,x0,xb}=hookBox(),ia=ease(t,K.hookA,K.hookA+.4),ib=ease(t,K.hookB,K.hookB+.4);
 c.save();shade('#010a16b0',14);
 overlay(out*ia*mix(1,.5,ease(t,2.3,3.1)),()=>label(a,x0,y+7*(1-ia),fs,ink,'left','sans',560));
 overlay(out*ib,()=>{const by=y+7*(1-ib);label(b,xb,by,fs,ink,'left','sans',560);
  // the word "code" takes the colour every agent will have
  const pre=lang('Rendered from ','由'),key=lang('code','代码');overlay(ease(t,2.3,3),()=>label(key,xb+wide(pre,fs,'sans',560),by,fs,'#8fd0f7','left','sans',560))});
 c.restore()
}
// One lockup for the whole opening: how many agents, and one fact about them. Pairs are [with 14, with 62 and 1].
const kit=()=>sm?{num:100,f1:zh?36:40,f2:28,space:16,y:[57,54],l1:[56,35],l2:[91,74],tag:zh?19:21,small:24,mark:110,quote:46,qy:150,line:172,root:158}
 :{num:134,f1:zh?42:46,f2:30,space:24,y:[86,84],l1:[78,62],l2:[117,109],tag:zh?39:44,small:17,mark:153,quote:60,qy:205,line:236,root:206};
function headline(t){
 const enter=ease(t,K.parts-.06,K.parts+.26),leave=ease(t,K.hand,K.hand+.3);
 if(!enter||leave>=1)return;
 const k=kit(),{num,f1,f2}=k,swap=ease(t,K.words,K.words+.36),rest=ease(t,K.pull[0]+.1,K.pull[1]-.05);     // the block finds its new centre with the camera
 const first=lang('builder agents','位搭建智能体'),a1=lang('at work together for ','并行工作 '),a2=lang('49m 36s','49 分 36 秒'),b1=lang('across ','分工搭建'),b2=lang('five scenes','五场戏');
 const w0=wide(first,f1,'sans',560),wa=wide(a1,f2,'sans',470),wb=wide(b1,f2,'sans',470),A=Math.max(w0,wa+wide(a2,f2,'sans',560)),B=Math.max(w0,wb+wide(b2,f2,'sans',560));
 const nw=mix(wide('14',num,'sans',580),wide('62',num,'sans',580),rest),x=(W-nw-k.space-mix(A,B,rest))/2,tx=x+nw+k.space,up=(sm?8:12)*leave;
 const at=pair=>mix(...pair,rest)-up;
 overlay(enter*(1-leave),()=>{
  label(String(Math.max(1,landed(t))),x+nw,at(k.y),num,blue,'right','sans',580);
  label(first,tx,at(k.l1),f1,ink,'left','sans',560);
  overlay(ease(t,K.parts+.05,K.parts+.35)*(1-ease(t,K.words-.1,K.words+.16)),()=>label(lang('LIFTOFF · scene 3 of 5','升空 · 第 3 场，共 5 场'),tx,k.tag,k.small,muted,'left','mono',520));
  const y2=at(k.l2),come=ease(t,K.together,K.together+.32);
  overlay(come*(1-swap*1.8),()=>{const y=y2+f2*.35*(1-come)-f2*.5*swap;label(a1,tx,y,f2,muted,'left','sans',470);label(a2,tx+wa,y,f2,ink,'left','sans',560)});
  overlay(swap*1.8-.8,()=>{const y=y2+f2*.5*(1-swap);label(b1,tx,y,f2,muted,'left','sans',470);label(b2,tx+wb,y,f2,ink,'left','sans',560)})
 })
}
const root=()=>[W/2,kit().root];
const TYPED=.5;
// How much the Liftoff card stands out while "the rise" is underlined.
const spot=t=>ease(t,K.rise+.25,K.rise+.6)*(1-ease(t,K.hand-.5,K.hand));
function brief(t,cam){
 const go=clamp((t-K.hand)/.55);
 if(t<K.brief||go>=1)return;
 const [rx,ry]=root(),k=kit(),fs=zh?k.quote*.9:k.quote;
 overlay(ease(t,K.brief,K.brief+.25)*(1-ease(t,K.hand,K.hand+.22)),()=>label(lang('BRIEF EXCERPT','提示词节选'),W/2,k.mark,k.small,lime,'center','mono',540));
 if(t<K.quote)return;
 const a=lang('“the slow first seconds of ','“拍下火箭'),b=lang('the rise','缓缓升空'),str=a+b+lang(' …”','的最初几秒……”');
 const typed=str.slice(0,Math.floor(str.length*clamp((t-K.quote)/TYPED)+1e-6)),full=wide(str,fs,'serif',440);
 const pull=smooth(go),u=1-pull,x0=-full/2+wide(a,fs,'serif',440),x1=x0+wide(b,fs,'serif',440),line=ease(t,K.rise,K.rise+.35);
 // from the words to the picture they asked for
 const r=cardRect(cam,2),from=W/2+Math.max(x0+6,Math.min(x1-6,r[0]+r[2]/2-W/2)),to=Math.max(r[0]+18,Math.min(r[0]+r[2]-18,from)),y0=k.line+1,y2=r[1]-2,ym=(y0+y2)/2;
 overlay(spot(t),()=>trace([[from,y0],[from,ym],[to,ym],[to,y2]],ease(t,K.rise+.2,K.rise+.6),lime,sm?2.2:2));
 c.save();c.translate(mix(W/2,rx,pull),mix(k.qy,ry,pull));c.scale(Math.max(.012,u),Math.max(.05,mix(u,1,.1*u)));
 overlay(1-ease(go,.7,1),()=>{
  label(typed,-full/2,0,fs,go>.05?lime:ink,'left','serif',440);
  if(line>0)fill(x0,k.line-k.qy-1.5,(x1-x0)*line,sm?3:3.4,lime);
  const at=-full/2+wide(typed,fs,'serif',440);
  overlay(1-ease(t,K.quote+TYPED+.05,K.quote+TYPED+.3),()=>fill(at+5,-fs*.42,sm?3:3.5,fs*.86,lime))
 });
 c.restore()
}
// The picture dims behind the words; the Liftoff card comes back up for a moment, inside a lime outline.
function veil(t,cam){
 const v=.36*ease(t,K.brief-.1,K.brief+.55)+.16*ease(t,K.hand,K.lead+.4);if(v<=0)return;
 const s=spot(t),r=cardRect(cam,2),round=corner(t);
 if(s<=0){overlay(v,()=>fill(0,0,W,H,bg));return}
 overlay(v,()=>{c.beginPath();c.rect(0,0,W,H);c.roundRect(...r,round);c.fillStyle=bg;c.fill('evenodd')});
 overlay(v*(1-s),()=>{c.beginPath();c.roundRect(...r,round);c.fillStyle=bg;c.fill()});
 overlay(s,()=>{c.beginPath();c.roundRect(r[0]-1.5,r[1]-1.5,r[2]+3,r[3]+3,round+1.5);c.strokeStyle=lime;c.lineWidth=sm?2.4:2.2;c.stroke()})
}
function showrunner(t){
 const a=clamp((t-K.hand-.36)/.36);if(!a)return;
 const [x,y]=root(),k=outCubic(a),ping=clamp((t-K.hand-.48)/.8),up=ease(t,K.lead,K.lead+.3),q=kit(),R=sm?11:14;
 flare(x,y,sm?34:50,lime,.3*k);
 if(ping>0&&ping<1)overlay(.8*(1-ping),()=>outer(x,y,R+(sm?14:22)*outCubic(ping),lime,2));
 outer(x,y,R*k,lime,1.6);dot(x,y,R*.5*k,lime);
 overlay(up,()=>{
  const {num,f1,f2,space}=q,dy=(sm?8:12)*(1-up);
  const s1=lang('Showrunner agent','位总导演智能体'),s3=lang('reads ','先读'),s4=lang('the brief','这段提示词');
  const nw=wide('1',num,'sans',580),w1=wide(s1,f1,'sans',560),w3=wide(s3,f2,'sans',470),w4=wide(s4,f2,'sans',560);
  const x0=(W-nw-space-Math.max(w1,w3+w4))/2,tx=x0+nw+space;
  label('1',x0,q.y[1]+dy,num,lime,'left','sans',580);
  label(s1,tx,q.l1[1]+dy,f1,ink,'left','sans',560);
  label(s3,tx,q.l2[1]+dy,f2,muted,'left','sans',470);label(s4,tx+w3,q.l2[1]+dy,f2,lime,'left','sans',560);
  // the written brief, straight into the dot
  label(lang('THE WRITTEN BRIEF','输入提示词'),x,q.mark,q.small,lime,'center','mono',540);
  const y0=q.mark+(sm?16:14),y1=mix(y0,y-R-(sm?4:6),ease(t,K.lead+.05,K.lead+.35)),h=sm?5:6;
  if(y1>y0+3)pathLine([[x,y0],[x,y1]],lime,sm?2.2:2),pathLine([[x-h,y1-h],[x,y1],[x+h,y1-h]],lime,sm?2.2:2)
 })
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
 ignite(t,cam);splitLine(t,cam);
 names(t,cam);if(t>K.parts)crewLights(2,t,cam);
 veil(t,cam);
 hook(t);headline(t);brief(t,cam);showrunner(t)
}
let asked=false,waiting=false;
function queue(){if(!asked){asked=true;requestAnimationFrame(()=>{asked=false;if(playing||waiting)return;if(again){again=false;media(now,false)}draw()})}}

/* ---------- clock and controls ---------- */
const play=$('#play'),seek=$('#seek'),time=$('#time'),said=$('#said');
const spoken=[[0,'Not footage. Rendered from code.','不是实拍，由代码渲染。'],[K.parts,'Liftoff, scene 3 of 5: 14 builder agents, at work together for 49 minutes 36 seconds.','升空，五场中的第三场：14 位搭建智能体，并行工作 49 分 36 秒。'],
 [K.words,'62 builder agents across five scenes.','62 位搭建智能体，分工搭建五场戏。'],[K.brief,'Brief excerpt: “the slow first seconds of the rise …”','提示词节选：“拍下火箭缓缓升空的最初几秒……”'],[K.lead,'1 Showrunner agent reads the brief.','1 位总导演智能体，先读这段提示词。']];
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
// both choices keep the other one: language, and which way the picture turns into wire
const link=(set,text,on)=>{const q=new URLSearchParams();if(zh)q.set('lang','zh');if(SPLIT)q.set('open','split');for(const [k,v] of Object.entries(set))v?q.set(k,v):q.delete(k);
 const s=q.toString();return '<a href="'+(s?'?'+s:location.pathname)+'"'+(on?' aria-current="true"':'')+'>'+text+'</a>'};
$('#langs').innerHTML=link({lang:''},'EN',!zh)+' | '+link({lang:'zh'},'中文',zh);
$('#opens').innerHTML=link({open:''},lang('A · light retreat','A · 退光'),!SPLIT)+' / '+link({open:'split'},lang('B · split line','B · 分割线'),SPLIT);
$('#note').textContent=lang('Based on the production records for the Apollo 11 launch rebuild. Parallel work is shown in compressed time.','本演示取材于《阿波罗 11 号》发射段的重制记录。动画压缩了各组并行工作的时间。');
new ResizeObserver(()=>{size();if(!playing)draw()}).observe(stage);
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
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){go(7.9);return}
 cards.forEach((v,i)=>at(v,cardAt(i,0).at));
 start()
})();
})();
