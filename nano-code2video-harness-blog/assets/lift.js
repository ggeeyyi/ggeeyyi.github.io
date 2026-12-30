/* Apollo 11 / Between the two clouds.
   One continuous scene clock. The farm advances by recorded completion rank.
   All media are derived from the same launch rebuild, with no network APIs. */
(()=>{
 'use strict';
 const root=document.getElementById('hero-fig');
 const $=s=>root.querySelector(s), stage=$('.stage'), canvas=$('canvas'), c=canvas.getContext('2d',{alpha:false});
 if(!c || !window.launchRun)return;
 const rail=$('.lift-rail'), play=$('.lift-play'), seek=$('.lift-seek'), choices=$('.lift-steps'),
  thumb=$('.lift-track'), story=$('.lift-story span'), stageNote=$('.lift-stage-note'), stamp=$('.lift-time'), compare=$('#compare-lift'),
  film=$('video'), poster=$('.lift-poster'), {zh,redraws}=window.langUI, run=window.launchRun;
 const rm=matchMedia('(prefers-reduced-motion: reduce)');
 const lime='#b9e769', muted='#b9c5d1', ink='#f6f8f9', bg='#06080b', blue='#69b6e6';
 const lang=(a,b)=>zh()?b:a, clamp=v=>Math.max(0,Math.min(1,v)), mix=(a,b,t)=>a+(b-a)*t;
 const smooth=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x))};
 const ease=(time,a,b)=>smooth((time-a)/(b-a));
 const overlay=(a,fn)=>{if(a<=0)return;c.save();c.globalAlpha*=Math.min(1,a);fn();c.restore()};
 const runsOn=!!navigator.userAgentData;
 const width16=16/9, startFilm=29.35, freeze=30/24, DIR='assets/lift/';
 // Keep the footage at 24 fps. Only the illustrated comparisons get longer holds.
 const seconds=n=>Math.round(n*100)/100;
 // Only the public timeline gains the prologue. Chapter and media offsets
 // below share the same origin, including links, cue sheets and scrubbing.
 const introEnd=8, scaleStart=introEnd+4.5, advance=seconds(6.35-scaleStart), reviewExtra=9.25, extra=seconds(16-advance+reviewExtra), scaleEnd=seconds(9.35+extra);
 const buildAt=seconds(29.5+extra), orbitAt=seconds(buildAt+2.5), orbitLength=602/24, dollyExtra=4.5;
 // These times use the assembly clock. Stop the push before exposing the rendered plate.
 const matchStart=21.75,matchEnd=23,renderHold=1,splitTime=1.28;
 const cosineEase=(t,a,b)=>.5-.5*Math.cos(Math.PI*clamp((t-a)/(b-a)));
 const selectAt=seconds(orbitAt+dollyExtra+matchEnd+renderHold), takesAt=seconds(selectAt+6.35), reviseAt=seconds(takesAt+6.4);
 const afterSelect=seconds(reviseAt-56.5), wideStart=68.95,gradeAt=73.48,renderAt=80.08,filmAt=84.68;
 const END=seconds(filmAt+afterSelect+5.67);
 const marks=[
 [0,1.0,'Brief','输入'],[scaleStart,22.55-advance+reviewExtra,'Scenes','分场'],
 [buildAt,orbitAt+7.4,'Build','搭建'],[selectAt,selectAt+2.5,'Select','盲选'],
 [reviseAt,reviseAt+1.92,'Revise','修片'],[seconds(renderAt+afterSelect),renderAt+afterSelect+2.94,'Render','渲染'],
 [seconds(filmAt+afterSelect),seconds(filmAt+afterSelect),'Film','成片']
 ];
 let elapsed=0,scaleTime=0;
 const scaling=()=>elapsed>=scaleStart&&elapsed<scaleEnd;
 const taskEN=['Launch site','Launch deck','Tower steel','Tower crown','Swing arms','Saturn V','Fin B','F-1 nozzles','Exhaust','Water spray','Cold vapor','South plume','North plume','Falling ice'];
 const taskZH=['场地与潟湖','发射平台','塔架钢构','塔顶','摆臂','土星五号','尾翼 B','F-1 喷管','尾焰','喷水','冷凝蒸汽','南侧烟云','北侧烟云','落冰'];
 const parts=taskEN.map((_,i)=>'w'+String(i+1).padStart(2,'0'));
 const reelNames=['Pad 39A','Ignition','Liftoff','Ascent','Separation'];
 const reelZh=['发射台','点火','升空','爬升','级间分离'];
 const frameCounts=[61,62,62,61,105];
 const slideFrames=Array.from({length:15},(_,i)=>'s'+(i%5+1)+Math.floor(i/5));
 let detail=null, detailTime=0;
 let t=0,W,H,sm,full,scale=1,playing=false,raf=0,prior=0,autoResume=false,inView=false,ready=false;
 let override=null, lastText='',lastActive=-1,drawQueued=false,started=false;
 const shots=[2,6,5,5,4], featured=[2,3,4,3,4];
 const boards=shots.map((n,i)=>Array.from({length:n},(_,j)=>'board'+(i+1)+(j+1)));
 // Track only the images needed by the current paused frame. A late preload
 // from another chapter must not repaint the canvas under a 3D view.
 const images={poster},waiting=new Set();
 let openingWide=false;
 const covered=()=>detail?.build!=null||openingWide||theater?.open;
 function imageReady(event){
  if(ready&&!covered()&&waiting.has(event.target)&&(!playing||elapsed<introEnd))queueDraw()
 }
 poster.addEventListener('load',imageReady);
 function still(key,url,priority='low'){
  if(images[key])return images[key];
  const img=images[key]=new Image();
  img.decoding='async';img.fetchPriority=priority;img.onload=imageReady;
  img.src=url||DIR+(/^cam[0-3]$/.test(key)?'detail/':'')+key+'.webp'+
   (key.startsWith('assembly')?'?v=orbit3':/^(block|task\d|w\d\d)$/.test(key)?'?v=crew1':'');
  return img
 }
 function frameImage(key){
  const img=still(key,undefined,'high');
  if(!img.naturalWidth){
   waiting.add(img);
   if(img.fetchPriority==='low')img.fetchPriority='high'
  }
  return img
 }
 // Warm nearby plates only. Direct seeks bypass these windows via frameImage.
 const plans=boards.map((_,i)=>'plan'+(i+1));
 const slate=boards.flatMap((row,i)=>row.filter((_,j)=>j!==featured[i]-1));
 const warmShots=['crane2','crane5','reframe2','reframe5'];
 const cameraStills=['cam0','cam1','cam2','cam3'];
 const revisionStills=['southern','revised','southern61','revised61'];
 function warmFrames(){
  if(!playing||detail)return;
  if(elapsed>=introEnd-1)still('small');
  if(stillOpening&&elapsed<introEnd)still('assembly15',undefined,'high');
  if(elapsed>=scaleStart-2&&elapsed<scaleEnd){
   for(const k of plans)still(k);
   if(scaleTime>=8&&scaleTime<16)for(const k of slate)still(k);
   if(scaleTime>=16)still('finished',DIR+'builders/finished.webp');
   if(reviewAge()>-4&&reviewAge()<12)for(const k of warmShots)still(k)
  }
  if(elapsed>=scaleEnd-4&&elapsed<buildAt){
   const i=sceneNo();
   for(let j=i;j<=Math.min(i+1,4);j++){
    still('take'+(j+1));still('joint'+(j+1));
    for(const k of crewViews[j])still(k)
   }
  }
  if(elapsed>=buildAt-4&&elapsed<selectAt){
   if(elapsed<orbitAt)still('block');
   still('assembly'+layerIndex(assemblyAge()));
   if(elapsed>selectAt-6)still('launch-frame')
  }
  if(elapsed>selectAt-5&&elapsed<takesAt)for(const k of cameraStills)still(k);
  if(elapsed>takesAt-3&&elapsed<reviseAt)still('c');
  if(elapsed>reviseAt-5&&clock<gradeAt)for(const k of revisionStills)still(k);
  if(clock>gradeAt-4&&clock<renderAt)for(const d of grades)still(d.key);
  if(clock>renderAt-4&&clock<filmAt)for(const k of slideFrames)still(k)
 }
 function queueDraw(){if(!drawQueued){drawQueued=true;requestAnimationFrame(()=>{drawQueued=false;draw()})}}
 // Only the selected frame gets a full-resolution download. Keep it with
 // the open view, so a late response cannot replace another selection.
 function inspectStill(view){
  if(!view.proof&&!view.requested){
   view.requested=true;
   const image=new Image();
   image.decoding='async';
   image.fetchPriority='high';
   image.onload=async()=>{
    if(detail!==view)return;
    try{await image.decode()}catch{if(!image.naturalWidth)return image.onerror()}
    if(detail!==view)return;
    view.image=image;view.loaded=performance.now();queueDraw()
   };
   image.onerror=()=>{
    view.failed=true;
    if(detail===view)queueDraw()
   };
   image.src=DIR+'detail/'+view.key+'.webp'+(view.key.startsWith('assembly')?'?v=orbit3':/^(board34|task\d|w\d\d)$/.test(view.key)?'?v=crew1':'')
  }
 }
 function drawDetail(){
  const view=detail;
  inspectStill(view);
  const now=performance.now(),p=rm.matches?1:ease(now,detailTime,detailTime+365);
  const w=Math.min(W,H*width16),h=w/width16;
  const r=rect(view.from.map((v,i)=>v*(i%2?H:W)),[(W-w)/2,(H-h)/2,w,h],p);
  // A featured tile can show planN while its full frame is boardNM.
  const fade=view.loaded&&!rm.matches?ease(now,view.loaded,view.loaded+180):1;
  const preview=(!view.image||fade<1)&&frameImage(view.preview||view.key);
  if(preview?.naturalWidth)fit(preview,r);
  if(view.image)overlay(preview?.naturalWidth?fade:1,()=>fit(view.image,r));
  else if(!preview.naturalWidth)idTag(view.failed?lang('Frame unavailable','画面未载入'):lang('Loading…','正在加载…'),W/2,H/2,ink,'center');
  overlay(p,()=>{tint(full,.58,view.shot?.94:.49,sm?.22:.34);
   if(view.shot&&!view.proof)shotFooter(view.scene,view.shotIndex);
   if(view.group!=null)crewPins(view.group,r,1,0,0,true);
   idTag(view.title(),18,20,ink);idTag(lang('BACK  ×','返回  ×'),W-18,20,lime,'right')});
  if(p<1||fade<1)queueDraw()
 }
 let stageWidth=0,detailScale=false;
 function resolution(){
  detailScale=!!detail&&detail.build==null;
  const density=window.devicePixelRatio||1;
  // The paused image can use a larger buffer without increasing playback cost.
  const zoom=window.visualViewport?.scale||1;
  const px=detailScale?Math.max(2,density*zoom):Math.min(2.3*zoom,Math.max(1.25,density*zoom));
  const w=Math.min(detailScale?3840:2100,Math.round(stageWidth*px));
  scale=w/W;
  const h=Math.round(H*scale);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  c.setTransform(scale,0,0,scale,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 }
 function size(){
  const b=stage.getBoundingClientRect(); if(!b.width)return;
  sm=b.width<570;W=sm?784:1200;H=W*b.height/b.width;full=[0,0,W,H];
  stageWidth=b.width;resolution();
  if(ready)draw()
 }
 function fill(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function clip(r,paint){c.save();c.beginPath();c.rect(...r);c.clip();paint();c.restore()}
 function box(r,col=lime,lw=2){c.lineWidth=lw;c.strokeStyle=col;c.strokeRect(r[0]+lw/2,r[1]+lw/2,r[2]-lw,r[3]-lw)}
 function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function font(sz,face='sans',wt=510){
  const serif=face==='serif', f=serif?'"Source Serif"':face==='mono'?'"Geist Mono"':'"DM Sans"';
  c.font=(serif&&!zh()?'italic ':'')+wt+' '+sz+'px '+f+', "Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif';
 }
 function label(str,x,y,sz=21,col=ink,align='left',face='sans',wt=500,maxWidth=W){
  font(sz,face,wt);c.textAlign=align;c.fillStyle=col;c.textBaseline='middle';c.fillText(str,x,y,maxWidth)
 }
 function tint(r,top,bottom,h=.34){
  const [x,y,w,k]=r,g=c.createLinearGradient(0,y,0,y+k);
  g.addColorStop(0,'rgba(0,4,10,'+top+')');g.addColorStop(h,'rgba(0,4,10,0)');g.addColorStop(1-h,'rgba(0,4,10,0)');g.addColorStop(1,'rgba(0,4,10,'+bottom+')');fill(x,y,w,k,g)
 }
 // A still on its way is shown small first, from one sheet that holds them
 // all. No other picture may take its place. The launch cover can only stand
 // in for other prints of its own frame.
 const small=new Map([
  'plan1 plan2 plan3 plan4 plan5 board11 board21 board22 board24 board25 board26 board31 board32',
  'board33 board35 board41 board42 board44 board45 board51 board52 board53 crane2 crane5 reframe2',
  'reframe5 take1 take2 take3 take4 take5 joint1 joint2 joint3 joint4 joint5 r109 r110 r202 r210',
  'r403 r408 r505 r510 task1 task2 task4 task5 w09 w12 w13 block assembly0 assembly1 assembly2',
  'assembly3 assembly4 assembly5 assembly6 assembly7 assembly8 assembly9 assembly10 assembly11',
  'assembly12 assembly13 assembly14 assembly15 launch-frame take-a-001 take-a-061 take-b-001',
  'take-b-061 take-c-001 take-c-061 cam0 cam1 cam2 cam3 c revised revised61 southern southern61',
  'gradeasis gradedim gradedimmer gradeshallow s10 s11 s12 s20 s21 s22 s30 s31 s32 s40 s42 s50 s51',
  's52'
 ].join(' ').split(' ').map((key,i)=>[key,i]));
 const sameFrame=/^(s41|cam3|c|grade\w+|southern(61)?|revised(61)?)$/;
 function standIn(key,r,mag,ax,ay){
  if(sameFrame.test(key))return place(images.s41?.naturalWidth?images.s41:poster,r,mag,ax,ay);
  const i=small.get(key),sheet=images.small;
  if(i===undefined)return;
  if(!sheet?.naturalWidth){waiting.add(still('small',undefined,'high'));return}
  const [x,y,w,h]=r,iw=126,ih=70;if(w<.1||h<.1)return;
  const u=Math.min(iw/w,ih/h)/mag,sw=w*u,sh=h*u;
  c.drawImage(sheet,i%12*128+1+(iw-sw)*ax,Math.floor(i/12)*72+1+(ih-sh)*ay,sw,sh,x,y,w,h)
 }
 function fit(src,r=full,mag=1,ax=.5,ay=.5){
  const img=typeof src==='string'?frameImage(src):src;
  if(img?.videoWidth||img?.naturalWidth)place(img,r,mag,ax,ay);
  else if(detail||!img)return;
  else if(img===src)place(img,r,mag,ax,ay);
  else standIn(src,r,mag,ax,ay)
 }
 function place(img,r,mag,ax,ay){
  const iw=img.videoWidth||img.naturalWidth,ih=img.videoHeight||img.naturalHeight;
  if(!iw||!ih){waiting.add(img);return}
  const [x,y,w,h]=r;if(w<.1||h<.1)return;
  const u=Math.min(iw/w,ih/h)/mag,sw=w*u,sh=h*u;
  c.drawImage(img,(iw-sw)*ax,(ih-sh)*ay,sw,sh,x,y,w,h)
 }
 // A constant scale ratio at equal time intervals keeps a fivefold zoom from snapping.
 const rect=(a,b,p)=>{
  const q=Math.max(b[2],b[3]*width16)/Math.max(a[2],a[3]*width16);
  const u=a[2]<=5||Math.abs(q-1)<.001?p:(q**p-1)/(q-1);
  return a.map((v,i)=>mix(v,b[i],u))
 };

 function idTag(str,x,y,col=lime,align='left',fs=sm?21:17){
  const pad=12; font(fs,'mono',530);const w=c.measureText(str).width+2*pad,h=fs+16;
  if(align==='right')x-=w; if(align==='center')x-=w/2;
  fill(x,y,w,h,'rgba(4,9,14,.81)');label(str,x+pad,y+h/2+1,fs,col,'left','mono',530);
 }
 function title(main,sub,color=lime){
  label(main,22,37,sm?28:29,ink,'left','sans',555,W*.66);
  label(sub,W-22,38,sm?21:18,color,'right','mono',520,W*.32);
 }
 const range=(a,b)=>ease(t,a,b);
 // The four quadrants of steam.mp4 are synchronous renders of the same
 // camera. Pass 0 is film, 1 adds the plumes to 2's bare wire geometry.
 function hasPass(){
  return !stillOpening && steam.readyState>=2 && steam.videoWidth && !steam.seeking
 }
 function openShot(s,mag=1){
  if(hasPass()&&(s>0||playing||!poster.naturalWidth))volumePass(0,mag);
  else fit(poster.naturalWidth?poster:'s41',full,mag)
 }
 function openPlate(wires){
  if(!wires){openShot(elapsed);return}
  if(hasPass()){
   volumePass(2);
   overlay(.36*ease(elapsed,3.84,4.52)+.64*ease(elapsed,5.2,6.84),()=>volumePass(1));
   overlay(ease(elapsed,3.72,4.24)*(.58+.42*ease(elapsed,5,6.7)),showExhaust)
  }else{
   const model=frameImage('assembly15');
   if(model.naturalWidth)fit(model);
   else openShot(elapsed)
  }
 }
 // Keep the filmed exhaust under builder 09 while the rest is wireframe.
 // Retain a small, feathered crop of pass 0, only for that held camera frame.
 const exhaust=document.createElement('canvas');
 function showExhaust(){
  if(exhaust.width!==192){
   exhaust.width=192;exhaust.height=288;
   const g=exhaust.getContext('2d'),w=steam.videoWidth/2,h=steam.videoHeight/2;
   g.drawImage(steam,w*.422,h*.47,w*.15,h*.4,0,0,192,288);
   g.scale(96,144);
   const fade=g.createRadialGradient(1,1,.06,1,1,1);
   fade.addColorStop(0,'#000');fade.addColorStop(.51,'#000c');fade.addColorStop(1,'#0000');
   g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,2,2)
  }
  const [x,y]=crewPoint(full,[.422,.47]),[r,b]=crewPoint(full,[.572,.87]);
  c.drawImage(exhaust,x,y,r-x,b-y)
 }
 // Opening, 0–8 s. A pure function of s, so it can be paused, sought or replayed anywhere.
 function drawPrologue(s){
  if(s<2){openShot(s);return}
  // Engine light retreats to reveal the wire geometry, then fills the frame again.
  prologueLight(s<5?1-cosineEase(s,2,3.5):ease(s,7,8));
  if(s>3.5&&s<7)prologueGels(s);
  const [x,y]=crewPoint(full,prologueCore);
  c.save();c.globalCompositeOperation='screen';
  flare(x,y,W*.26,'#ffc58a',(.24*ease(s,3.86,4.52)+.36*ease(s,6.3,7.12))*(1-ease(s,7.2,7.9)));
  c.restore();
  if(s<7.25)for(const p of prologueParts)prologueCallout(p,s);
  overlay(ease(s,4.92,5.32)*(1-ease(s,6.4,6.89)),()=>{
   const n=run.builders[2];
   c.shadowColor='#04101cd9';c.shadowBlur=12;
   label(lang('LIFTOFF    /    '+n+' BUILDERS','升空    /    '+n+' 位搭建智能体'),W/2,H*.075,sm?27:24,ink,'center','mono',570)
  })
 }

 // f is how far the engine light reaches: 0 shows the wires, 1 the photoreal frame.
 function prologueLight(f){
  if(f<=0||f>=1){openPlate(f>0?0:1);return}
  if(mask.width!==canvas.width||mask.height!==canvas.height){mask.width=canvas.width;mask.height=canvas.height}
  const w=mask.width,h=mask.height,[x,y]=crewPoint(full,prologueCore).map(v=>v*scale);
  const reach=Math.hypot(Math.max(x,w-x),Math.max(y,h-y)),soft=reach*.6,r=(reach+soft)*f;
  openPlate(0);
  mc.globalCompositeOperation='source-over';mc.drawImage(canvas,0,0);
  const g=mc.createRadialGradient(x,y,Math.max(0,r-soft),x,y,r);
  for(const [at,a] of [[0,1],[.35,.82],[.7,.26],[1,0]])g.addColorStop(at,'rgba(0,0,0,'+a*clamp(r/soft)+')');
  mc.globalCompositeOperation='destination-in';mc.fillStyle=g;mc.fillRect(0,0,w,h);
  openPlate(1);
  c.drawImage(mask,0,0,W,H)
 }

 // Coloured light on the plate itself. The hue comes from the gel, the detail
 // and brightness from the render, so the wires hold their own edges.
 function prologueGels(s){
  const first=s<=5.2,join=ease(s,5.2,6.4),fade=1-ease(s,6.4,6.95),hold=mix(1,.35,ease(s,5,5.2));
  const lit=prologueParts.filter(p=>s>(p.on||5.2)).map(p=>{
   // Outward from the engine, one part after another. Then inward, all 14 together:
   // the same start and finish, each at its own pace.
   const e=p.edge,k=first?ease(s,p.on,p.on+.52):join**(.8+p.id%5*.14);
   const r=first?mix(p.near,p.far+e,k):mix(p.far,p.near-e,k);
   return {p,k,mid:r+(first?-e:e)/2,stops:first?[[r-e,hold],[r,0]]:[[r,p.on?hold:0],[r+e,1]]}
  });
  gelInk.clearRect(0,0,640,360);
  for(const {p,stops} of lit)prologuePaint(p,p.tone||crewColor(p.id),stops);
  // Night falls on everything that is not being worked on.
  nightInk.globalCompositeOperation='source-over';nightInk.fillStyle='#03070c';nightInk.fillRect(0,0,640,360);
  nightInk.globalCompositeOperation='destination-out';nightInk.drawImage(prologueGel,0,0);
  const w=Math.max(W,H*width16),h=w/width16;
  const lay=(plate,mode,a)=>{c.globalCompositeOperation=mode;c.globalAlpha=a;c.drawImage(plate,(W-w)/2,(H-h)/2,w,h)};
  c.save();
  lay(prologueNight,'source-over',.62*ease(s,3.5,3.85)*fade);
  lay(prologueGel,'color',.86*fade);
  // The working edge of each part runs white. Overlay leaves the dark sky dark.
  for(const {p,k,mid} of lit)prologuePaint(p,ink,
   [[mid-p.edge*.7,0],[mid,(p.soft>9?.35:.9)*(1-k**6)],[mid+p.edge*.7,0]]);
  lay(prologueGel,'overlay',.55*fade);
  c.restore()
 }

 function prologuePaint(p,tone,stops){
  const x=prologueCore[0]*640,y=prologueCore[1]*360,g=gelInk.createRadialGradient(x,y,0,x,y,400);
  for(const [r,a] of stops)g.addColorStop(clamp(r/400),tone+Math.round(255*clamp(a)).toString(16).padStart(2,'0'));
  gelInk.save();
  if(!hasPass()&&[6,7,8,9,14].includes(p.id))gelInk.translate(0,360*.074);
  // Smoke gets a feathered edge: only the blurred shadow of the outline lands on the gel.
  if(p.soft){gelInk.shadowColor=tone;gelInk.shadowBlur=p.soft;gelInk.shadowOffsetX=1280;gelInk.translate(-1280,0)}
  gelInk.fillStyle=g;gelInk.beginPath();
  for(const poly of p.shape){
   poly.forEach(([u,v],i)=>gelInk[i?'lineTo':'moveTo'](u*640,v*360));
   gelInk.closePath()
  }
  gelInk.fill();gelInk.restore()
 }

 // Five parts are introduced by name. At 5 s the names fold into numbers, the
 // other nine join, and at the end every number runs down its line into its part.
 function prologueCallout(p,s){
  const from=p.on||5.05;
  if(s<=from)return;
  const {id,side}=p,col=crewColor(id),rad=sm?7.5:5.5,home=ease(s,6.3,6.82);
  const spot=uv=>{const [x,y]=crewPoint(full,uv);return [Math.max(20,Math.min(W-20,x)),y]};
  // Frame 31 of the fallback still has the vehicle slightly lower.
  const lower=!hasPass()&&[6,7,8,9,14].includes(id);
  const [x,y]=spot(lower?[p.pin[0],p.pin[1]+.074]:p.pin),[dx,dy]=spot(p.dock);
  const ex=p.pin[0]===p.dock[0]?dx:dx-side*(sm?13:17);
  const l1=Math.hypot(ex-x,dy-y),l2=Math.abs(dx-ex),len=l1+l2;
  const along=d=>d<=l1?[mix(x,ex,d/l1),mix(y,dy,d/l1)]:[mix(ex,dx,(d-l1)/l2),dy];
  const reach=Math.max(rad,len*ease(s,from+.06,from+.4)*(1-home)),end=along(reach);
  overlay(ease(s,from,from+.14)*(1-ease(s,6.78,6.9)),()=>{
   c.shadowColor='#03080ecc';c.shadowBlur=5;c.lineJoin='round';
   c.beginPath();c.moveTo(...along(rad));
   if(reach>l1)c.lineTo(ex,dy);
   c.lineTo(...end);c.strokeStyle=col;c.lineWidth=sm?2.1:1.5;c.stroke();
   outer(x,y,rad*(2.2-1.2*ease(s,from,from+.32)),col,sm?2.2:1.7);
   dot(x,y,sm?2.6:2,col);
   const m=(Math.max(0,s-5.4)/.5+id*.37)%1;
   overlay(Math.sin(Math.PI*m)*ease(s,5.4,5.52)*(1-ease(s,6.16,6.3)),
    ()=>dot(...along(mix(len,rad,m)),sm?3.6:2.7,ink))
  });
  // Each part answers in its own colour, then all 14 land together in white.
  const ping=(at,tone)=>{
   if(s<=at)return;
   const k=ease(s,at,at+.42);
   overlay(.8*(1-k),()=>outer(x,y,rad+(sm?20:17)*k,tone,1.6))
  };
  if(p.on)ping(p.on,col);
  ping(6.8,ink);
  const fold=p.on?ease(s,5.02,5.32):1;
  overlay(ease(s,from+.22,from+.44)*(1-ease(home,.5,.9)),()=>{
   const fs=sm?25:19,word=lang('BUILDER ','智能体 '),no=String(id).padStart(2,'0'),tx=end[0]+side*(sm?11:12);
   c.shadowColor='#03080ee6';c.shadowBlur=8;
   font(fs,'mono',580);
   const ww=c.measureText(word).width,nw=c.measureText(no).width;
   label(no,side>0?tx+ww*(1-fold):tx-nw,end[1],fs,col,'left','mono',580);
   overlay(1-fold,()=>{
    label(word,side>0?tx:tx-nw-ww,end[1],fs,col,'left','mono',580);
    label(lang(taskEN[id-1],taskZH[id-1]),tx,end[1]+(sm?33:30),sm?30:27,ink,side>0?'left':'right','sans',560,side>0?W-tx-15:tx-15)
   })
  })
 }

 // Normalized 16:9 outlines. Paint the broad plumes first.
 // pin: point on the part. dock: end of its line. on: start time of a named part.
 const prologueCore=[.497,.51];
 const prologueParts=[
  {id:12,on:4.02,pin:[.195,.41],dock:[.181,.118],side:1,soft:20,tone:'#d0d5b4',
   shape:[[[-.03,.2],[.06,.1],[.15,.1],[.205,.22],[.29,.27],[.325,.45],[.345,.72],[.372,.875],[.25,.905],[-.03,.905]]]},
  {id:13,on:4.1,pin:[.811,.60],dock:[.811,.154],side:-1,soft:20,tone:'#b9cbd2',
   shape:[[[.632,.875],[.655,.76],[.71,.6],[.76,.47],[.815,.4],[.845,.34],[.91,.34],[.975,.46],[1.03,.56],[1.03,.9],[.72,.9]]]},
  {id:1,pin:[.335,.905],dock:[.285,.955],side:-1,soft:4,tone:'#8fcfe6',
   shape:[[[0,.912],[.235,.912],[.345,.866],[.62,.866],[.735,.908],[1,.908],[1,1],[0,1]]]},
  {id:2,pin:[.523,.835],dock:[.574,.765],side:1,soft:3,
   shape:[[[.425,.8],[.537,.8],[.548,.866],[.418,.866]]]},
  {id:10,pin:[.454,.751],dock:[.424,.77],side:-1,soft:8,tone:'#b9cbd2',
   shape:[[[.405,.84],[.415,.765],[.452,.72],[.458,.84]]]},
  {id:3,on:3.68,pin:[.521,.575],dock:[.612,.508],side:1,soft:2,
   shape:[[[.4995,.392],[.5405,.392],[.5415,.72],[.546,.77],[.4985,.77]]]},
  {id:4,pin:[.526,.366],dock:[.574,.34],side:1,
   shape:[[[.4895,.383],[.5135,.352],[.515,.316],[.519,.316],[.52,.35],[.535,.353],[.5375,.392],[.4995,.396]]]},
  {id:5,pin:[.54,.448],dock:[.574,.448],side:1,
   shape:[[[.486,.455],[.4995,.455],[.4995,.74],[.486,.74]],[[.519,.436],[.5465,.438],[.5465,.46],[.519,.46]]]},
  {id:11,pin:[.5435,.6],dock:[.574,.655],side:1,soft:4,tone:'#d0d5b4',
   shape:[[[.5415,.49],[.552,.49],[.552,.68],[.5425,.68]]]},
  {id:14,pin:[.4565,.4955],dock:[.424,.409],side:-1,soft:3,
   shape:[[[.453,.485],[.46,.485],[.46,.506],[.453,.506]]]},
  {id:9,on:3.86,pin:[.4714,.684],dock:[.418,.641],side:-1,soft:5,tone:'#ffbe85',
   shape:[[[.46,.586],[.4825,.586],[.488,.64],[.4885,.765],[.4535,.765],[.4545,.64]]]},
  {id:6,on:3.5,pin:[.47,.372],dock:[.428,.331],side:-1,
   shape:[[[.4694,.158],[.4718,.205],[.4775,.236],[.4775,.3],[.4825,.318],[.4825,.548],[.4575,.548],[.4575,.318],[.4625,.3],[.4625,.236],[.467,.205]]]},
  {id:7,pin:[.454,.558],dock:[.424,.486],side:-1,
   shape:[[[.458,.528],[.458,.572],[.4495,.572],[.4495,.556]]]},
  {id:8,pin:[.4665,.582],dock:[.424,.561],side:-1,
   shape:[[[.459,.55],[.482,.55],[.4835,.588],[.4575,.588]]]}
 ];
 // Align the outlines with the held steam pass, including the higher vehicle.
 for(const part of prologueParts){
  const align=([u,v])=>{
   if([12,13,1].includes(part.id))return [u,v-.034];
   if([6,7,8,14].includes(part.id))return [u+.027,.16+(v-.158)*.804];
   if(part.id===9)return [u+.026,.505+(v-.585)*1.55];
   return [u+.016,v-.024]
  };
  part.pin=align(part.pin);
  part.shape=part.shape.map(poly=>poly.map(align))
 }
 // Nearest and farthest distance of each part from the engine, in gel pixels.
 for(const p of prologueParts){
  const d=p.shape.flatMap(poly=>poly.flatMap((a,i)=>{
   const b=poly[(i+1)%poly.length];
   return [0,.25,.5,.75].map(q=>Math.hypot(
    (mix(a[0],b[0],q)-prologueCore[0])*640,(mix(a[1],b[1],q)-prologueCore[1])*360))
  }));
  p.near=Math.min(...d);p.far=Math.max(...d);p.edge=6+.12*(p.far-p.near)+(p.soft||0)
 }
 const prologueGel=document.createElement('canvas'),prologueNight=document.createElement('canvas');
 for(const plate of [prologueGel,prologueNight]){plate.width=640;plate.height=360}
 const gelInk=prologueGel.getContext('2d'),nightInk=prologueNight.getContext('2d');
 function brief(){
  const intro=ease(elapsed,introEnd,introEnd+.52),exit=atS(6.35,7.22);
  // Carry the last clean frame into the brief, including after replay.
  openShot(elapsed,1+.027*intro);
  overlay(intro,()=>{
   fill(0,0,W,H,'rgba(3,9,15,.68)');
   const center=H*.49-exit*32;
   label(lang('APOLLO 11   /   LAUNCH BRIEF','阿波罗 11 号   /   输入提示词'),W/2,center-101,sm?21:18,lime,'center','mono',520);
   label(lang('“the slow first seconds of the rise,','“拍下火箭缓缓升空的最初几秒，'),W/2,center-11,zh()?50:sm?49:59,ink,'center','serif',445,W*.94);
   label(lang('the arms of the tower swinging back”','还有塔架摆臂向后收起的瞬间。”'),W/2,center+55,zh()?50:sm?47:59,ink,'center','serif',445,W*.94);
  });
 }
 function scenes(){
  const open=range(3.77,4.8),collapse=range(6.42,7.72),g=sm?5:8,tw=(W-g*4)/5,hh=H*.65,y=H*.139;
  overlay(open*(1-collapse),()=>{
   fill(0,0,W,H,bg);title(lang('Five scenes in parallel','五场并行搭建'),lang('62 BUILDERS','62 位搭建智能体'));
  });
  for(const i of [0,4,1,3,2]){
   let r=[i*(tw+g),y,tw,hh],u=range(3.8+.052*Math.abs(i-2),4.91+.052*Math.abs(i-2));
   r=rect([W/2+(i-2)*10, H*.22,4,H*.55],r,u);
   if(i===2)r=rect(r,full,collapse);
   overlay(u*(i===2?1:1-range(6.35,7.1)),()=>{
    fit(i===2?'block':'plan'+(i+1),r,1.035-.035*range(4.45,6.6));
    overlay(1-collapse,()=>{
     const x=r[0]+r[2]/2;
     tint(r,.4,.86);
     label('0'+(i+1),r[0]+13,r[1]+29,sm?20:17,ink,'left','mono');
     label(lang(reelNames[i],reelZh[i]),x,r[1]+hh-35,sm?23:25,ink,'center','sans',540,tw*.9);
     if(i===2)overlay(range(6.28,6.46),()=>box(r,lime,3));
     const n=run.builders[i],z=sm?15:19;
     for(let j=0;j<n;j++){
      const wave=range(4.37+.047*j+.033*i,4.92+.047*j+.033*i);
      if(i!==2)dot(x+(j%7-3)*z,y+hh+35+Math.floor(j/7)*z,(sm?5:5.6)*wave,blue);
     }
     label(String(n),x,H-25,sm?22:19,muted,'center','mono',500);
    })
   });
  }
 }

 // Filmed reconstruction. Overlapping callouts follow the projected geometry
 // in this shot. Their visibility does not specify when a builder was employed.
 const tracks=[
  [1,0.07,2.52,0,0.58,[[0.4502,0.4375],[0.4495,0.439],[0.4478,0.4444],[0.4436,0.4638],[0.4364,0.4955],[0.426,0.537],[0.4122,0.5851],[0.3954,0.6362],[0.3763,0.6863],[0.3565,0.7302],[0.3383,0.7621],[0.3227,0.7813],[0.3035,0.8038],[0.2833,0.8303],[0.2676,0.8464],[0.2574,0.8485],[0.2538,0.8384],[0.2575,0.8189],[0.2682,0.7937],[0.2845,0.7676],[0.3033,0.7458],[0.3197,0.7336],[0.3268,0.7363],[0.3155,0.7587],[0.2926,0.7959],[0.2712,0.8304],[0.2533,0.8598],[0.2405,0.8825],[0.2296,0.9042],[0.2191,0.9269],[0.2094,0.9499],[0.2008,0.9723]]],
  [2,0.0,2.31,1,0.65,[[0.5083,0.3055],[0.5085,0.3059],[0.509,0.3075],[0.5098,0.3102],[0.5109,0.3139],[0.5121,0.3185],[0.5133,0.3239],[0.5146,0.3299],[0.5159,0.3363],[0.5171,0.343],[0.5184,0.3496],[0.5197,0.3558],[0.5212,0.3626],[0.5229,0.3706],[0.5247,0.3802],[0.5264,0.3914],[0.5279,0.4046],[0.529,0.42],[0.5296,0.4376],[0.5295,0.4574],[0.5286,0.4792],[0.5267,0.5028],[0.5239,0.5289],[0.5202,0.5579],[0.5161,0.587],[0.5119,0.615],[0.5083,0.6407],[0.5061,0.6627],[0.5053,0.6821],[0.5047,0.7031]]],
  [3,2.31,4.31,1,0.48,[[0.556,0.479],[0.5568,0.4812],[0.5575,0.4841],[0.5582,0.4872],[0.5588,0.49],[0.5593,0.4919],[0.5597,0.4922],[0.56,0.4904],[0.5601,0.4864],[0.5603,0.4818],[0.5605,0.4768],[0.5607,0.4714],[0.561,0.4658],[0.5612,0.4601],[0.5615,0.4543],[0.5618,0.4484],[0.5621,0.4427],[0.5623,0.4371],[0.5626,0.4317],[0.5629,0.4266],[0.5631,0.4219],[0.5633,0.4176],[0.5636,0.4139],[0.5638,0.4107],[0.5639,0.4081],[0.5641,0.4063]]],
  [4,3.54,6.94,1,0.155,[[0.5674,0.142],[0.5677,0.1434],[0.568,0.145],[0.5683,0.1487],[0.5686,0.1596],[0.5689,0.1709],[0.5692,0.1824],[0.5694,0.1943],[0.5697,0.2065],[0.5699,0.219],[0.5702,0.2319],[0.5704,0.2451],[0.5707,0.2584],[0.571,0.2718],[0.5713,0.2853],[0.5717,0.2991],[0.5721,0.3129],[0.5725,0.3269],[0.573,0.341],[0.5735,0.3551],[0.574,0.3691],[0.5746,0.3829],[0.5751,0.3964],[0.5758,0.4092],[0.5764,0.4212],[0.5771,0.432],[0.5779,0.4415],[0.5788,0.4492],[0.5798,0.4548],[0.5808,0.4579],[0.582,0.4584],[0.5833,0.4564],[0.5847,0.4521],[0.5861,0.4455],[0.5876,0.437],[0.5892,0.4268],[0.5909,0.4152],[0.5926,0.4025],[0.5944,0.3889],[0.5964,0.3748],[0.5984,0.3604],[0.6004,0.3441],[0.6024,0.3246]]],
  [5,4.31,8.22,1,0.56,[[0.5216,0.4973],[0.5222,0.5049],[0.5227,0.5129],[0.5233,0.5219],[0.5238,0.5317],[0.5243,0.5424],[0.5248,0.5539],[0.5253,0.5661],[0.5259,0.5799],[0.5264,0.5964],[0.527,0.6153],[0.5276,0.6364],[0.5282,0.6594],[0.5288,0.6838],[0.5295,0.7094],[0.5301,0.7355],[0.5308,0.7616],[0.5316,0.7871],[0.5324,0.8113],[0.5333,0.8332],[0.5342,0.8523],[0.5351,0.8689],[0.5358,0.8829],[0.5365,0.8937],[0.5372,0.901],[0.5378,0.9044],[0.5383,0.9052],[0.5389,0.905],[0.5395,0.9039],[0.5403,0.902],[0.541,0.8996],[0.5419,0.8962],[0.5428,0.8895],[0.5437,0.8796],[0.5445,0.8673],[0.5454,0.8533],[0.5463,0.8384],[0.5472,0.8235],[0.5482,0.8091],[0.5494,0.7927],[0.5509,0.7739],[0.5526,0.7529],[0.5545,0.7304],[0.5567,0.7067],[0.559,0.6825],[0.5614,0.6584],[0.5639,0.6349],[0.5665,0.6128],[0.5692,0.5928]]],
  [6,0.04,7.96,0,0.23,[[0.494,0.246],[0.4941,0.2461],[0.4945,0.2463],[0.495,0.2467],[0.4956,0.2472],[0.4963,0.2478],[0.4969,0.2486],[0.4975,0.2495],[0.498,0.2505],[0.4984,0.2515],[0.4988,0.2522],[0.4992,0.2526],[0.4997,0.2524],[0.4999,0.2516],[0.4999,0.2505],[0.4996,0.2493],[0.4987,0.2481],[0.4971,0.2472],[0.4945,0.2466],[0.4909,0.2461],[0.4861,0.2459],[0.4801,0.2458],[0.4729,0.2457],[0.4649,0.2457],[0.4564,0.2458],[0.4482,0.246],[0.4412,0.2466],[0.4364,0.2479],[0.4339,0.2505],[0.4316,0.2551],[0.4295,0.2615],[0.4277,0.2692],[0.4262,0.2777],[0.4252,0.2863],[0.4246,0.2945],[0.4245,0.3014],[0.4245,0.3074],[0.4246,0.3131],[0.4247,0.3183],[0.4248,0.3231],[0.4249,0.3275],[0.4251,0.3317],[0.4253,0.3355],[0.4256,0.3391],[0.426,0.3426],[0.4264,0.3459],[0.4269,0.3491],[0.4275,0.3522],[0.4282,0.3554],[0.429,0.3586],[0.4298,0.362],[0.4307,0.3655],[0.4317,0.3693],[0.4327,0.3733],[0.4335,0.3779],[0.4339,0.3829],[0.434,0.3885],[0.4338,0.3945],[0.4333,0.401],[0.4327,0.4079],[0.4318,0.4152],[0.4308,0.4229],[0.4297,0.4308],[0.4285,0.439],[0.4273,0.4472],[0.4261,0.4553],[0.425,0.4632],[0.424,0.4707],[0.4232,0.4782],[0.4227,0.4864],[0.4225,0.4951],[0.4226,0.5039],[0.423,0.5127],[0.4233,0.5216],[0.4237,0.5306],[0.4241,0.5399],[0.4245,0.5496],[0.425,0.5596],[0.4256,0.57],[0.4263,0.5809],[0.4271,0.5924],[0.428,0.6045],[0.4291,0.6173],[0.4303,0.6286],[0.4315,0.637],[0.4326,0.6429],[0.4338,0.6466],[0.4349,0.6485],[0.4358,0.6493],[0.4367,0.6495],[0.4375,0.6479],[0.4385,0.6419],[0.4396,0.6316],[0.4408,0.617],[0.4421,0.5982],[0.4435,0.5753],[0.445,0.5488],[0.4466,0.5221]]],
  [7,7.91,10.52,1,0.28,[[0.5101,0.6634],[0.5148,0.6398],[0.5194,0.6163],[0.524,0.5935],[0.5284,0.5721],[0.5325,0.5527],[0.5363,0.5361],[0.5395,0.5231],[0.5422,0.5144],[0.5449,0.5075],[0.5476,0.5008],[0.5504,0.4944],[0.5532,0.4881],[0.556,0.482],[0.5589,0.4759],[0.5617,0.4698],[0.5646,0.4636],[0.5675,0.4574],[0.5705,0.451],[0.5735,0.4444],[0.5765,0.4377],[0.5797,0.4309],[0.5828,0.4238],[0.5859,0.4166],[0.5888,0.4093],[0.5918,0.402],[0.5952,0.3951],[0.5989,0.3886],[0.6027,0.3823],[0.6065,0.3763],[0.61,0.3703],[0.6133,0.3644],[0.6161,0.3584],[0.6183,0.3523]]],
  [8,7.85,11.82,0,0.36,[[0.4422,0.8705],[0.4436,0.8483],[0.445,0.8257],[0.4465,0.8032],[0.448,0.7815],[0.4494,0.7613],[0.4508,0.7433],[0.452,0.7284],[0.453,0.7175],[0.4539,0.7101],[0.4547,0.7031],[0.4554,0.6963],[0.456,0.6895],[0.4567,0.6827],[0.4574,0.6757],[0.458,0.6684],[0.4588,0.6607],[0.4595,0.6525],[0.4603,0.6438],[0.4612,0.6345],[0.4621,0.6245],[0.463,0.6138],[0.464,0.6024],[0.4649,0.5904],[0.4658,0.5777],[0.4667,0.5643],[0.4677,0.5511],[0.4688,0.5382],[0.47,0.5258],[0.4712,0.5138],[0.4723,0.5025],[0.4734,0.4917],[0.4743,0.4815],[0.4749,0.4721],[0.4751,0.4633],[0.475,0.4552],[0.4749,0.4484],[0.4749,0.4428],[0.4748,0.438],[0.4746,0.4338],[0.4741,0.4296],[0.4732,0.4253],[0.472,0.4206],[0.4703,0.4151],[0.4682,0.4088],[0.4657,0.4015],[0.4627,0.393],[0.4581,0.384],[0.4517,0.375],[0.4441,0.3662]]],
  [9,14.13,18.34,0,0.255,[[0.459,0.2883],[0.4604,0.2898],[0.4614,0.2938],[0.462,0.3002],[0.4623,0.3082],[0.4624,0.3169],[0.4623,0.3263],[0.4621,0.3362],[0.4618,0.3467],[0.4614,0.3574],[0.4611,0.3684],[0.4608,0.3794],[0.4607,0.3903],[0.4608,0.4009],[0.461,0.411],[0.4616,0.421],[0.4627,0.4324],[0.4642,0.4442],[0.4659,0.4554],[0.4677,0.465],[0.4696,0.4727],[0.4715,0.4797],[0.4731,0.487],[0.4746,0.4944],[0.4758,0.5016],[0.477,0.5089],[0.4783,0.517],[0.4797,0.5258],[0.4811,0.5351],[0.4826,0.5448],[0.4841,0.5548],[0.4856,0.5651],[0.487,0.5753],[0.4884,0.5856],[0.4897,0.5957],[0.4909,0.6056],[0.492,0.6151],[0.493,0.6241],[0.494,0.6326],[0.4948,0.6404],[0.4956,0.6474],[0.4962,0.6536],[0.4967,0.6587],[0.4972,0.6628],[0.4975,0.6656],[0.4977,0.6671],[0.4977,0.6673],[0.4977,0.6673],[0.4977,0.6673],[0.4977,0.6673],[0.4977,0.6673],[0.4977,0.6673],[0.4977,0.6673]]],
  [10,13.36,17.96,0,0.665,[[0.3667,0.8895],[0.3736,0.8552],[0.3801,0.8226],[0.3863,0.7921],[0.392,0.7639],[0.3972,0.738],[0.4019,0.7146],[0.4062,0.6938],[0.4099,0.6756],[0.413,0.6601],[0.4157,0.6471],[0.4177,0.6368],[0.4192,0.6291],[0.4202,0.6239],[0.4208,0.6195],[0.421,0.6154],[0.4211,0.6117],[0.4211,0.6084],[0.4209,0.6055],[0.4208,0.6028],[0.4207,0.6004],[0.4207,0.5983],[0.421,0.5964],[0.4215,0.5948],[0.4223,0.5935],[0.4238,0.5932],[0.4262,0.594],[0.4291,0.5955],[0.4324,0.5973],[0.4358,0.5989],[0.4392,0.6002],[0.4424,0.6019],[0.4452,0.6043],[0.4477,0.6073],[0.4497,0.6107],[0.4518,0.6149],[0.4541,0.6197],[0.4564,0.6251],[0.4587,0.6311],[0.4611,0.6375],[0.4634,0.6442],[0.4656,0.6512],[0.4678,0.6584],[0.4698,0.6656],[0.4718,0.6729],[0.4736,0.68],[0.4752,0.6869],[0.4768,0.6935],[0.4781,0.6998],[0.4793,0.7055],[0.4804,0.7106],[0.4813,0.715],[0.482,0.7185],[0.4826,0.7212],[0.483,0.7228],[0.4832,0.7233],[0.4832,0.7233],[0.4832,0.7233]]],
  [11,10.48,15.93,1,0.71,[[0.7642,0.572],[0.7698,0.5661],[0.7745,0.5604],[0.778,0.555],[0.7808,0.5505],[0.7837,0.5477],[0.7866,0.5463],[0.7891,0.5459],[0.7911,0.546],[0.7922,0.5463],[0.7925,0.5463],[0.7916,0.5455],[0.7898,0.5437],[0.7869,0.5405],[0.7831,0.5356],[0.777,0.5288],[0.7649,0.5201],[0.7478,0.5099],[0.7274,0.4986],[0.7051,0.4866],[0.6821,0.4744],[0.6595,0.4621],[0.6382,0.4503],[0.6187,0.4391],[0.6013,0.4294],[0.5864,0.4208],[0.5739,0.4134],[0.5638,0.4067],[0.556,0.4007],[0.5505,0.395],[0.5471,0.3894],[0.5448,0.3825],[0.5429,0.3739],[0.5413,0.3642],[0.5399,0.3539],[0.5388,0.3433],[0.5378,0.3328],[0.5369,0.3225],[0.5361,0.3126],[0.5355,0.3034],[0.5349,0.2948],[0.5343,0.287],[0.5337,0.2799],[0.5332,0.2736],[0.5327,0.2681],[0.5322,0.2635],[0.5316,0.26],[0.5311,0.2577],[0.5304,0.2557],[0.5297,0.2536],[0.5288,0.2515],[0.528,0.2495],[0.527,0.2477],[0.5261,0.2461],[0.5253,0.2449],[0.5244,0.2442],[0.5237,0.2442],[0.523,0.2448],[0.5225,0.2463],[0.5221,0.2496],[0.5215,0.2576],[0.5209,0.2691],[0.5203,0.283],[0.5197,0.2979],[0.5191,0.3128],[0.5185,0.3271],[0.5181,0.3413],[0.5177,0.3548]]],
  [12,17.97,20.54,0,0.655,[[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49],[0.188,0.49]]],
  [13,17.97,20.54,1,0.204,[[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595],[0.798,0.595]]],
  [14,9.35,13.36,0,0.675,[[0.4385,0.6784],[0.4362,0.6792],[0.434,0.6799],[0.432,0.6805],[0.4303,0.6808],[0.429,0.6806],[0.4281,0.6797],[0.4278,0.678],[0.4278,0.6759],[0.4279,0.6737],[0.4281,0.6712],[0.4283,0.6686],[0.4285,0.666],[0.4287,0.6634],[0.4288,0.6611],[0.4286,0.6592],[0.4283,0.6578],[0.4277,0.6573],[0.4278,0.6578],[0.4289,0.6595],[0.4307,0.6619],[0.433,0.665],[0.4356,0.6682],[0.4382,0.6715],[0.4406,0.6744],[0.4428,0.6767],[0.4444,0.6781],[0.4454,0.6782],[0.4457,0.6767],[0.4444,0.672],[0.4413,0.6636],[0.437,0.6523],[0.4322,0.6388],[0.4274,0.6239],[0.423,0.6083],[0.4194,0.5926],[0.4169,0.5772],[0.4155,0.5626],[0.4152,0.5489],[0.4159,0.5364],[0.4176,0.5215],[0.4201,0.5072],[0.4234,0.4943],[0.4271,0.4826],[0.4314,0.4713],[0.4359,0.4586],[0.4403,0.445],[0.4447,0.4309],[0.449,0.4168],[0.4531,0.403]]]
 ];
 const frameStops=[22,50,79,108,131,161,187,218,246,275,307,348,393,431,461,493];
 // Job-relative seconds and tool invocation counts in ten-second buckets.
 // Each job includes its retries. No prompt, tool payload or absolute time is used.
 const intervals=[[0,3095.28],[.29,3241.55],[6.31,3222.63],[6.56,3012.20],[7.2,3190.77],[8.85,3227.49],[10.10,3437.64],[23.84,3314.05],[25.56,3209.76],[34.06,3213.06],[34.67,3202.44],[7.84,3236.72],[35.4,3206.07],[36.16,3221.32]];
 const calls=[
  [3,4,3,2,1,0,2,1,2,3,1,2,1,1,1,1,1,1,0,0,0,0,0,2,1,0,3,0,0,0,0,0,1,1,0,1,1,1,0,0,0,0,1,1,2,1,2,2,0,1,1,0,1,0,0,1,0,0,0,0,0,0,0,1,1,1,1,0,3,2,0,1,1,1,0,1,0,0,0,1,2,0,1,1,0,1,1,1,1,0,0,0,0,0,0,0,0,1,0,0,1,2,0,1,1,2,0,2,1,2,0,1,1,0,1,1,1,0,0,0,0,0,0,1,1,1,1,1,2,1,2,2,0,1,2,1,2,1,2,1,3,2,0,1,2,0,3,1,0,2,1,1,1,1,1,0,0,1,1,1,0,0,2,1,1,0,0,1,0,2,1,1,2,1,1,1,1,1,1,0,2,2,1,1,0,1,0,0,1,0,0,0,0,0,0,0,0,4,1,2,2,2,0,1,1,0,1,3,0,2,1,1,3,2,1,0,0,2,0,1,1,1,0,1,2,1,1,1,1,1,0,1,2,1,1,2,0,1,2,2,2,1,1,1,1,2,0,2,1,1,0,0,3,1,0,1,1,1,1,1,2,1,1,1,1,1,1,2,1,1,2,1,1,2,0,1,1,1,1,0,1,1,1,1,1,2,0,2,1,0,1,1,2,0,2,0,1,1,1,1,1,2,1,0,0,1,0,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [1,5,2,1,2,3,1,0,1,2,0,2,1,0,1,0,0,0,0,0,0,0,1,1,0,1,2,0,0,0,0,0,0,1,1,1,1,2,0,1,2,1,1,0,0,2,1,2,1,1,0,1,0,0,0,0,1,1,1,1,0,1,1,1,1,1,1,0,0,2,1,1,1,1,1,1,0,0,0,0,0,1,1,1,1,0,1,1,1,0,1,2,1,0,0,0,1,0,0,0,0,1,1,3,0,2,1,1,0,1,0,1,2,2,2,0,2,1,2,1,1,0,2,0,0,0,1,1,0,0,2,0,2,3,2,0,0,1,0,2,0,2,1,1,1,0,1,2,1,0,2,1,0,0,0,0,0,0,0,0,0,3,2,0,2,3,3,1,2,2,0,1,0,2,3,0,0,1,1,2,2,1,1,1,0,1,1,0,1,2,1,2,2,1,0,1,0,0,3,0,2,1,2,0,1,1,1,2,2,0,0,1,1,2,1,1,1,0,0,1,1,1,1,1,1,1,0,0,1,0,0,2,1,0,0,0,2,2,2,2,1,0,0,2,1,1,1,0,1,1,2,1,1,2,1,1,1,1,1,1,1,2,1,1,1,1,2,1,1,1,1,0,1,1,0,1,1,1,1,1,1,0,1,1,1,2,0,1,1,1,1,1,1,1,1,1,0,1,1,1,0,1,2,1,0,2,1,1,1,1,2,1,1,1,2,1,1,1,1,1,1,0,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,3,4,3,2,0,0,1,2,2,0,1,0,0,0,1,1,0,0,0,0,2,0,0,1,0,0,1,1,0,1,0,0,0,2,0,0,0,0,0,0,0,0,0,0,0,0,2,1,0,0,0,1,0,0,0,2,1,0,0,2,0,0,1,0,0,0,1,1,0,0,1,1,0,0,0,0,1,2,0,0,1,1,0,0,0,0,2,0,0,0,1,0,1,0,1,0,1,0,0,1,0,0,0,0,1,0,0,0,0,1,1,0,1,0,0,0,0,0,0,0,0,0,1,1,1,1,1,2,1,0,1,0,0,0,0,1,0,0,0,1,0,1,0,2,0,1,1,0,0,0,1,1,1,0,0,1,0,0,0,0,1,1,1,1,0,1,0,0,1,1,1,1,1,0,0,1,0,1,1,0,0,1,0,0,1,0,2,0,0,1,1,1,0,1,0,0,0,1,0,1,0,0,0,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,1,0,0,0,0,0,0,0,0,3,0,3,1,2,2,1,0,1,0,0,1,1,1,0,1,1,1,0,1,0,1,1,1,1,0,1,1,2,0,1,1,0,0,1,0,0,1,1,1,1,1,1,2,1,1,1,1,0,0,2,1,1,0,0,0,0,2,0,1,0,0,1,2,0,0,0,0,0,1,0,0,0,0,0,1,0,0,1,1,0,0,0,0,1,0,2,0,0,1,1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,3,4,3,1,1,0,1,0,0,2,0,0,0,1,0,0,0,0,1,1,0,1,0,2,0,0,0,0,1,2,0,0,2,0,0,0,0,0,1,0,0,0,2,0,0,2,0,0,0,0,0,1,1,0,1,1,0,0,0,0,1,0,0,0,0,1,1,0,1,1,0,0,1,0,1,0,1,0,0,0,0,0,1,0,1,0,0,1,2,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,1,0,0,1,0,0,1,0,0,0,1,0,0,1,1,1,1,1,0,1,1,1,0,2,0,1,1,1,1,0,1,0,0,1,0,1,1,1,0,0,1,0,0,0,0,1,1,1,1,1,1,0,1,1,1,1,0,2,0,1,1,0,1,0,0,1,1,1,0,0,1,0,0,1,0,0,1,1,0,0,0,1,0,0,0,0,0,0,0,0,0,2,3,2,2,2,0,0,0,2,0,1,0,1,0,0,2,1,1,1,0,0,0,0,0,1,1,0,2,1,0,1,1,1,1,1,0,1,0,1,1,0,0,0,2,0,2,1,1,0,1,1,0,1,0,1,1,0,1,1,1,0,1,0,0,1,1,0,0,1,0,0,0,3,1,0,0,1,1,0,0,0,1,0,2,0,1,2,0,1,1,1,0,2,0,1,1,0,0,1,0,1,0,1,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,3,4,4,1,1,3,0,1,1,0,0,1,1,1,0,0,0,1,0,0,0,0,0,0,0,0,2,0,0,1,0,0,0,0,0,0,0,1,1,2,0,0,1,1,0,0,0,0,1,1,2,0,0,0,1,1,2,1,1,2,1,0,0,0,0,1,1,0,0,1,0,0,0,0,0,0,0,1,1,1,1,1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,0,0,0,0,0,2,0,0,1,0,0,0,1,0,1,1,0,1,0,0,0,0,0,0,1,1,1,0,1,0,1,0,1,1,1,0,1,1,0,1,1,1,0,0,1,0,1,1,1,1,1,0,2,0,0,0,2,0,1,0,1,1,1,0,0,0,1,0,0,0,0,0,0,1,1,0,1,0,2,1,1,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,2,1,2,0,2,1,0,1,1,2,0,0,1,2,1,1,2,0,1,0,0,0,1,0,3,3,1,1,0,1,0,0,1,1,1,2,0,0,2,1,0,1,2,0,0,1,1,1,1,0,1,1,1,1,1,1,1,0,2,0,1,1,0,0,0,1,1,0,0,0,1,0,1,1,1,0,0,2,0,1,0,1,0,1,0,1,0,1,1,0,0,0,1,0,0,0,0,0,0,1,1,0,2,0,0,0,3,0,0,0,1,0,1,2,0,1,1,0,1,1,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,2,4,4,3,2,0,2,2,0,1,0,0,1,0,0,0,1,2,2,1,1,1,1,1,1,0,0,0,1,1,1,1,0,1,3,0,0,0,0,0,2,2,2,1,1,0,0,0,0,0,1,1,0,1,3,0,0,0,1,0,0,0,0,1,1,1,2,2,1,1,0,1,2,2,0,1,0,0,1,0,0,0,1,2,1,1,2,2,1,3,0,0,3,0,0,2,1,1,2,0,0,0,1,2,0,2,3,2,2,3,0,1,1,2,0,0,1,0,1,0,2,2,2,1,0,0,0,0,0,1,1,1,1,2,0,1,0,0,1,0,0,0,2,0,1,2,1,1,2,0,0,0,1,0,1,1,1,1,0,0,0,0,1,0,1,1,2,1,1,1,2,1,1,2,1,2,2,0,1,1,2,0,0,0,0,0,0,0,0,0,1,3,0,0,0,0,2,2,2,2,2,0,1,1,2,0,3,1,3,1,1,0,2,2,1,1,0,1,1,2,3,2,1,0,2,2,1,0,0,1,0,2,1,1,2,1,1,0,1,2,2,2,1,1,1,1,1,1,2,1,2,2,2,1,2,1,0,0,1,1,0,0,0,2,1,1,2,2,1,1,1,0,2,1,2,1,0,2,0,1,0,1,1,2,1,2,2,1,0,3,1,2,1,1,0,1,1,2,1,1,2,0,1,2,1,1,1,1,1,0,0,1,1,2,0,1,1,2,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,2,4,4,2,2,1,2,2,0,1,2,1,1,0,0,0,1,0,0,0,0,1,2,1,3,1,1,0,0,1,0,0,0,0,2,2,0,0,2,0,0,0,0,0,1,2,1,0,2,2,1,0,2,0,2,1,0,0,1,0,0,1,1,2,0,2,1,0,0,0,1,1,2,0,2,0,1,0,1,0,1,0,2,1,2,1,0,0,1,2,1,1,1,0,2,1,2,0,2,2,2,1,2,0,1,1,2,0,1,1,1,2,1,0,0,0,1,1,1,1,1,1,2,0,1,2,0,1,2,1,0,1,0,1,1,2,1,0,1,0,0,2,0,1,2,1,1,1,1,2,0,0,2,1,2,0,1,1,1,2,1,0,1,0,1,1,0,1,1,1,1,1,1,2,1,0,0,0,0,0,0,0,0,1,3,3,3,2,2,1,4,0,1,0,0,1,2,2,0,2,1,1,2,2,0,0,1,1,1,1,1,1,1,0,0,1,0,0,0,2,2,1,1,2,0,1,1,1,0,2,2,1,0,2,1,1,1,0,0,2,3,2,2,1,0,1,2,2,3,1,1,1,1,0,1,1,3,2,2,2,0,1,0,1,3,2,2,1,0,1,1,1,1,0,1,1,0,1,1,0,1,0,1,0,0,2,0,1,0,1,1,0,1,0,1,1,2,0,0,1,1,0,0,1,0,1,0,1,1,0,1,0,1,0,0,0,2,0,0,1,0,0,1,0,0,0,1,0,0,1,0,1,1,0,1,0,0,0,1,1,1,0,1],
  [0,0,0,4,3,2,3,1,0,0,2,2,0,1,0,0,0,1,1,1,2,2,0,3,0,0,0,0,0,0,1,1,0,0,0,0,1,1,0,3,1,2,1,2,1,2,1,0,1,0,0,0,0,0,1,1,2,1,1,1,1,2,0,2,3,0,0,0,0,3,1,1,0,0,0,0,1,0,0,0,0,4,2,1,1,2,0,0,1,0,1,3,0,0,0,1,0,0,0,0,0,1,2,2,1,1,1,0,2,0,0,1,0,0,1,2,1,2,0,1,0,2,0,1,1,2,0,2,1,1,1,0,0,2,1,1,0,0,0,0,1,1,1,1,1,1,0,1,0,3,1,1,1,0,1,0,2,0,1,1,1,0,0,1,0,0,1,1,1,0,1,2,2,0,1,1,0,0,0,0,0,0,0,0,0,2,3,2,1,1,1,0,0,2,1,3,2,2,2,2,1,0,0,2,1,1,2,0,1,2,0,2,2,0,0,2,1,1,0,1,1,3,0,1,0,0,2,1,2,2,2,1,2,1,1,1,2,1,1,1,1,2,1,1,1,0,2,2,2,1,2,0,1,0,2,1,1,1,4,2,2,2,2,2,2,2,0,2,2,1,2,1,1,1,1,1,0,1,2,1,2,1,1,1,0,0,1,2,1,2,1,1,2,1,1,2,2,0,2,2,1,0,2,1,1,1,2,1,2,1,2,1,2,2,1,1,0,2,1,2,0,2,1,1,2,1,1,1,1,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,3,4,2,2,1,0,3,3,3,2,2,2,1,1,1,0,0,1,0,1,2,0,1,2,1,0,0,0,0,0,0,1,0,0,0,1,1,1,0,1,1,0,1,0,1,1,0,0,0,0,1,1,1,1,0,0,0,1,0,0,1,0,1,1,0,2,0,0,0,3,1,0,1,2,1,0,0,2,0,0,2,0,0,3,2,3,1,0,0,1,1,1,1,0,0,1,0,2,1,0,0,2,1,0,0,1,0,1,0,0,1,2,0,0,0,0,0,2,1,0,0,0,0,0,0,0,0,1,0,1,1,1,1,0,0,1,0,0,1,0,1,0,1,1,0,1,1,0,0,0,0,0,0,1,2,0,0,0,0,0,0,0,1,0,1,1,1,0,2,0,0,1,1,0,0,2,1,0,0,0,0,1,0,1,0,1,0,0,1,1,0,1,0,0,0,1,0,1,0,0,1,0,0,0,1,0,0,1,0,1,0,1,0,1,0,1,0,1,1,1,0,0,1,1,0,0,0,2,0,1,0,0,1,1,1,0,0,2,0,0,0,0,1,0,0,0,0,0,0,1,3,2,2,2,0,1,3,1,2,1,1,2,2,2,1,2,0,1,2,1,0,1,3,0,2,2,2,0,2,2,2,1,1,3,0,2,1,1,2,2,1,2,1,1,3,0,0,2,2,1,0,2,1,0,1,2,1,3,0,1,1,0,1,1,2,0,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,5,2,2,4,1,0,2,0,1,2,2,3,1,0,2,2,1,0,3,0,0,0,0,0,0,1,1,1,0,0,0,1,0,1,1,1,0,1,0,0,0,1,2,1,1,1,1,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,1,1,1,1,0,0,0,1,1,1,0,1,0,1,0,1,1,1,1,1,0,0,1,0,0,2,0,1,1,0,1,1,1,1,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,1,1,0,0,1,0,2,1,2,1,0,0,2,2,0,0,0,1,1,0,0,1,0,1,0,1,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,0,1,0,1,0,0,0,0,0,0,0,0,3,1,2,2,3,2,1,2,1,1,0,1,2,1,1,1,1,1,0,0,2,2,1,2,2,1,2,1,1,1,0,1,2,1,1,1,1,2,2,1,1,2,2,1,2,0,2,0,0,1,2,1,0,0,1,2,2,1,2,2,2,0,0,2,0,2,1,1,1,1,0,2,0,1,1,0,1,0,2,0,0,0,0,0,0,0,0,0,1,1,2,0,0,0,2,2,1,1,2,0,1,1,1,0,0,0,1,1,0,0,1,2,1,0,0,1,2,2,2,1,2,1,0,2,2,2,1,1,1,1,2,3,1,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,4,3,3,2,0,0,0,0,1,3,2,2,1,1,0,1,2,1,1,0,0,0,0,1,0,0,0,0,1,1,1,2,1,2,2,2,2,0,0,2,2,2,1,1,1,2,3,0,2,0,2,1,1,2,1,1,2,1,0,1,1,2,0,0,1,2,0,1,1,1,1,1,1,2,0,0,1,0,1,0,0,3,1,1,1,2,0,2,1,3,1,1,0,0,1,1,2,2,1,0,2,1,0,2,2,0,1,2,0,0,1,0,1,1,1,0,1,2,1,0,0,1,1,0,0,0,0,0,2,0,1,0,1,2,0,2,0,0,0,0,0,0,0,0,3,0,2,0,1,0,1,1,1,0,1,0,1,1,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,1,0,2,0,1,0,2,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,1,1,1,2,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,1,0,1,2,0,1,2,0,0,0,0,0,0,0,0,0,0,0,2,0,1,0,2,0,1,1,1,0,1,0,0,1,0,1,0,0,0,0,0,4,2,1,3,2,1,2,1,2,1,3,0,1,2,1,2,2,2,2,2,2,1,1,3,0,0,3,1,1,1,1,3,0,2,0,2,1,1,0,1,2,3,0,1,1,2,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,2,4,2,2,0,2,3,0,2,2,2,0,1,1,2,2,1,1,1,0,1,0,1,1,3,1,0,1,1,2,0,0,0,0,0,1,1,0,0,0,0,2,1,1,1,2,2,1,1,1,0,0,1,0,1,0,0,1,1,1,1,0,2,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,2,0,0,0,0,0,1,0,1,2,1,1,1,0,0,0,0,0,0,2,0,0,0,0,2,1,0,0,1,1,3,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,2,0,0,0,0,0,0,0,0,0,3,0,0,0,1,0,1,0,0,0,0,0,2,1,2,0,0,2,1,1,0,1,1,0,1,2,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,0,2,0,0,1,2,0,2,1,2,0,0,0,3,0,1,2,0,1,1,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,2,1,0,2,1,2,0,1,0,2,1,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,2,0,0,0,0,0,0,0,0,1,1,1,2,0,0,1,0,3,0,0,0,0,0,0,1,1,0,1,1,0,2,1,0,0,0,1,2,0,1,2,0,0,1,0,1,2,0,0,2,1,1,1,0,1,2,1,2,1,1,2,0,0,2,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,3,4,3,1,1,1,3,1,2,0,1,1,1,1,2,2,1,1,1,1,1,1,0,0,1,1,1,2,1,1,1,0,1,2,0,0,2,0,1,2,1,1,1,2,0,0,1,0,0,3,0,0,0,2,0,2,0,0,0,1,0,2,0,0,0,0,2,0,2,1,1,0,1,1,1,1,1,0,1,1,2,0,0,2,1,0,1,0,2,1,2,1,1,0,2,0,1,0,0,0,1,0,1,1,1,1,0,0,0,0,0,0,1,1,2,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,1,2,0,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,0,0,2,0,0,0,0,3,1,2,1,0,0,2,1,0,1,1,1,0,1,0,1,0,1,0,2,0,1,1,1,1,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,1,1,1,1,1,0,1,1,2,0,1,1,1,0,1,1,0,2,2,1,1,1,0,2,1,1,0,0,0,1,2,1,2,0,0,2,2,0,1,0,1,2,0,0,1,0,2,1,0,1,0,2,2,0,1,0,0,0,0,0,0,3,2,2,2,2,2,1,2,2,0,1,2,3,1,2,1,2,2,2,2,2,2,0,2,1,0,0,3,1,3,1,1,1,1,1,1,1,2,2,1,1,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,0,0,0,3,4,3,1,3,0,1,2,1,0,1,1,3,0,1,0,1,0,1,2,1,0,0,0,1,0,0,0,0,0,0,0,0,2,0,1,1,1,3,2,0,2,0,1,1,2,1,1,0,1,1,0,0,0,1,2,1,0,1,3,1,3,1,0,0,0,1,2,0,2,0,1,0,2,1,0,0,1,1,1,1,0,1,0,0,1,1,1,1,1,0,2,0,1,1,1,1,0,1,0,2,1,2,1,1,0,0,0,2,1,0,0,1,0,1,1,1,1,1,1,2,0,1,1,1,1,2,1,2,0,1,0,0,1,1,2,1,2,2,1,1,1,1,0,1,2,1,0,1,2,2,0,1,0,0,0,0,0,0,0,0,0,1,3,2,3,2,2,0,2,1,1,1,2,1,1,2,1,1,2,1,2,1,0,2,2,1,1,2,2,0,0,1,2,0,2,0,0,0,1,2,1,1,0,2,1,1,2,1,2,0,1,0,0,0,1,2,2,1,1,0,1,1,1,1,1,0,2,1,1,1,1,1,3,2,1,1,2,1,1,1,0,1,1,1,1,2,1,1,2,2,1,1,1,1,0,2,2,1,2,2,0,2,2,1,2,1,2,1,0,2,1,1,1,1,0,1,1,2,2,3,0,1,1,1,2,2,1,1,2,2,1,0,1,1,1,1,0,0,2,1,1,0,2,1,2,2,1,1,1,0,2,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
 ];
 const workHits=[],partTags=[];
 let centreHit=null,layerHit=null;
 const hitAt=(list,x,y)=>list.findIndex(r=>r&&x>=r[0]&&x<r[0]+r[2]&&y>=r[1]&&y<r[1]+r[3]);
 // The new render samples 30 poses per original second at 24 fps.
 // Reuse the original assembly clock for the 14 local cameras and labels.
 const orbitTime=()=>elapsed-orbitAt;
 function assemblyAge(){
  const a=orbitTime();
  return a<0?a:a<22.5?a*.8:a-dollyExtra
 }
 function layerIndex(u){
  const at=24*u;
  const k=frameStops.findIndex((f,i)=>i>0&&2*at<f+frameStops[i-1]);
  return k<0?frameStops.length-1:k-1
 }
 const crewColor=id=>[1,4,6,8,10,13].includes(id)?'#6bdcff':lime;
 const onScreen=(u,b)=>ease(u,b[1],b[1]+.22)*(1-ease(u,b[2]-.23,b[2]));
 // Each atlas is a separate camera on one part, in row-major order.
 // Use the scene playhead for reversible seeks instead of 14 media clocks.
 // Until one is here, its part is shown finished, from one small sheet that
 // holds the last frame of all 14.
 const closeups=[];
 const sheet=()=>still('finished',DIR+'builders/finished.webp','high');
 let nextCloseup=0,loadingCloseups=0;
 let decoded=Promise.resolve();
 function decodeStrip(img,i){
  if(!img.naturalWidth||!window.createImageBitmap||navigator.deviceMemory<=2)return;
  // One strip per idle period. Keep the original available for direct seeks
  // and release it when a decoded bitmap can take its place.
  decoded=decoded.then(async()=>{
   await window.launchTheater.idle();
   if(document.hidden||!inView||covered()||elapsed<buildAt-9||elapsed>=selectAt)return;
   closeups[i]=await createImageBitmap(img)
  }).catch(()=>{})
 }
 // Chromium decodes a file on a thread of its own, an image element on the
 // page. Never do this in a worker: WebKit then hands over the wrong picture.
 async function closeup(i){
  const url=DIR+'builders/'+parts[i].slice(1)+'.webp';
  if(runsOn&&!(navigator.deviceMemory<=2))try{
   const file=await fetch(url,{priority:'low'});
   if(file.ok)return await createImageBitmap(await file.blob())
  }catch{}
  const img=new Image();img.decoding='async';img.fetchPriority='low';img.src=url;
  try{await img.decode()}catch(e){if(!img.naturalWidth)throw e}
  return img
 }
 function loadCloseups(){
  if(nextCloseup>=parts.length||covered()||elapsed<buildAt-(playing?9:0)||elapsed>=selectAt)return;
  sheet();
  if(playing&&footageFirst(8))return;
  // Leave network slots for the assembly video and a user-selected model.
  while(loadingCloseups<3&&nextCloseup<parts.length){
   const i=nextCloseup++;loadingCloseups++;
   closeup(i).then(img=>{closeups[i]=img;decodeStrip(img,i)}).catch(()=>{}).then(()=>{
    loadingCloseups--;loadCloseups();
    if(ready&&!playing&&!covered()&&workHits.length)queueDraw()
   })
  }
 }
 function workbench(){
  const gap=sm?6:7,margin=sm?11:20,w=(W-margin*2-gap*6)/7,h=sm?72:86;
  return {gap,margin,w,h,row:H-2*h-gap-(sm?8:10)}
 }
 // The small cameras start together. Each part reaches the shared geometry
 // during its callout, then settles. These are illustrative assembly stages,
 // independent of the measured tool use beneath them.
 function partFrame(u,i){
  const [,start,end]=tracks[i];
  const lead=[0,0,.34,.39,.43,0,.51,.48,.31,.40,.34,.32,.33,.35][i];
  const hold=i<8?Math.min(20.49,end+2.65):Math.max(20.48,end+.01);
  const t=Math.max(0,u);
  if(t<start)return lead*t/start;
  const amount=i<8?.93:(i===11||i===12)?1:.84;
  const v=clamp((t-start)/(end-start));
  const progress=mix(lead,amount,.63*v+.37*smooth(v));
  return t<=end?progress:mix(amount,1,clamp((t-end)/(hold-end)))
 }
 function drawFinished(ctx,img,i,[x,y,w,h]){
  const fw=img.naturalWidth/parts.length,width=Math.min(w,h*1.44);
  ctx.drawImage(img,i*fw+1,1,fw-2,img.naturalHeight-2,x+(w-width)/2,y,width,h)
 }
 function drawStrip(ctx,img,z,[x,y,w,h]){
  const fw=img.width/12,fh=img.height/8,k=Math.floor(z);
  const width=Math.min(w,h*1.44),sx=x+(w-width)/2;
  const draw=n=>ctx.drawImage(img,(n%12)*fw+1,Math.floor(n/12)*fh+1,fw-2,fh-2,sx,y,width,h);
  draw(k);
  if(k<95&&z>k+.01){ctx.save();ctx.globalAlpha*=z-k;draw(k+1);ctx.restore()}
 }
 function smallCamera(i,u,r){
  const img=closeups[i];
  if(img)return drawStrip(c,img,partFrame(u,i)*95,r);
  const all=sheet();
  if(all.naturalWidth)drawFinished(c,all,i,r);else waiting.add(all)
 }
 // The preview belongs to one selection: it shows the very frame that was
 // clicked, or that part finished. A late sheet can only paint its own canvas.
 function partPreview(i,target,z,strip){
  const img=closeups[i]||strip?.width&&strip,all=sheet();
  const ctx=target.getContext('2d'),r=[0,0,target.width,target.height];
  if(img)return drawStrip(ctx,img,z,r);
  if(all.naturalWidth)return drawFinished(ctx,all,i,r);
  all.addEventListener('load',()=>{
   if(target.isConnected&&!target.hidden)drawFinished(ctx,all,i,r)
  },{once:true})
 }
 function activityStrip(u,opacity,at){
  const {gap,margin,w,h,row}=workbench();
  const foot=sm?12:13,dx=sm?4.7:3.5,bins=Math.ceil(w/dx)+1;
  fill(0,row-5,W,H-row+5,bg);
  for(let i=0;i<14;i++){
   const id=i+1,focus=onScreen(u,tracks[i]),accent=crewColor(id);
   const [begin,end]=intervals[i],alive=ease(at,begin,begin+17)*(1-ease(at,end-29,end));
   const x=margin+(i%7)*(w+gap),y=row+Math.floor(i/7)*(h+gap);
   const r=[x,y,w,h];
   if(opacity>.35)workHits[i]=[x-gap/2,y-gap/2,w+gap,h+gap];
   fill(...r,'#0a1622');
   smallCamera(i,u,[x,y,w,h-foot]);
   const settled=ease(u,tracks[i][2]-.04,tracks[i][2]+.67);
   overlay((1-focus)*(.20+.23*settled),()=>fill(x,y,w,h-foot,'#03090f'));
   const size=sm?21:18,badge=sm?34:31;
   fill(x,y,badge,size+6,'#050a11e6');
   overlay(focus,()=>fill(x,y,badge,size+6,accent));
   label(String(id).padStart(2,'0'),x+badge/2,y+size/2+3.5,size,focus>.57?bg:ink,'center','mono',610);
   fill(x,y+h-foot,w,foot,'#071019');
   const base=y+h-2;
   clip(r,()=>{
    // One vertical bar per recorded ten-second interval with tool use.
    const edge=Math.min(at,end)/10;
    for(let j=Math.max(0,Math.floor(edge)-bins);j<=edge;j++){
     const count=calls[i][j]||0;
     if(!count)continue;
     const height=(foot-3)*Math.min(1,Math.sqrt(count/4))*ease(edge-j,0,.9);
     fill(x+w-3-(edge-j)*dx,base-height,dx*.71,height,alive>.1?accent:'#637885')
    }
   });
   overlay(focus,()=>box(r,accent,sm?3:2.5))
  }
 }
 function teamPin(b,u,view){
  const [id,first,end,right,level,pts]=b,f=onScreen(u,b);
  if(f<.005)return;
  const v=Math.max(0,(u*24-Math.floor(first*24))/2),n=Math.min(pts.length-2,Math.floor(v));
  const [x,y]=pts[n].map((q,j)=>view[j]+view[j+2]*mix(q,pts[n+1][j],clamp(v-n)));
  const name=lang(taskEN[id-1],taskZH[id-1]),col=crewColor(id);
  const sz=sm?26:22,number=sm?43:40;
  font(sz,'sans',550);
  const tw=Math.min(W*(sm?.29:.24),Math.ceil(c.measureText(name).width)+number+(sm?19:26));
  const h=sm?46:42,left=right?W-tw-(sm?11:20):(sm?11:20);
  const top=Math.max(57,view[1]+view[3]*level),tag=[left,top,tw,h];
  if(f>=.38)partTags.push({r:tag,i:id-1});
  overlay(f,()=>{
   const cy=top+h/2,tx=left+tw/2;
   const visible=ease(y,view[1]+3,view[1]+46)*(1-ease(y,view[1]+view[3]-26,view[1]+view[3]-3));
   overlay(visible*ease(u-first,.02,.18),()=>{
    const bank=id===12||id===13||id===11;
    const a=bank?(id===11?left+tw*.28:tx):right?left:left+tw,b=bank?(id===13?top+h:top):cy;
    const bendX=bank?a:a+(right?-1:1)*(sm?12:20),bendY=bank?b+(id===13?14:-14):b;
    if(!bank&&(right?x>left-8:x<left+tw+8))return;
    c.save();c.shadowColor='#000b';c.shadowBlur=3;c.beginPath();
    c.moveTo(a,b);c.lineTo(bendX,bendY);c.lineTo(x,y);
    c.strokeStyle=col;c.lineWidth=sm?2.2:1.55;c.stroke();
    outer(x,y,id===14?(sm?12:15):(sm?9:7),col,2.2);
    if(id!==14)dot(x,y,2.8,col);
    c.restore()
   });
   fill(...tag,'#050b12ec');fill(left,top,number,h,col);
   label(String(id).padStart(2,'0'),left+number/2,top+h/2+1,sm?23:20,bg,'center','mono',660);
   label(name,left+number+(sm?9:12),top+h/2+1,sz,ink,'left','sans',550,tw-number-(sm?16:22))
  })
 }
 function contributionUI(u,view){
  const a=ease(u,-.85,-.43)*(1-ease(u,20.33,20.75));
  if(a<=0)return;
  const at=3437.64*clamp((u+.71)/21.08);
  overlay(a,()=>{
   const shade=c.createLinearGradient(0,0,0,sm?60:98);
   shade.addColorStop(0,'#03080ef4');shade.addColorStop(1,'#03080e00');
   fill(0,0,W,sm?60:98,shade);
   label(lang('14 BUILDERS','14 位搭建智能体'),sm?12:20,30,sm?24:20,ink,'left','mono',550,W*.31);
   const offset=sm?zh()?213:190:zh()?195:176;
   label(lang('49m 36s in parallel','并行工作 49 分 36 秒'),offset,30,sm?23:20,muted,'left','sans',485,W*.39);
   const btn=[W-(sm?108:107),10,sm?96:87,40];
   if(u>=0&&u<=20.55){
    fill(...btn,'#08121ee0');box(btn,'#8da3b480',1.25);
    label('4K  ↗',btn[0]+btn[2]/2,31,sm?23:20,ink,'center','mono',550);
    if(a>.35)layerHit=btn
   }
   activityStrip(u,a,at);
   tracks.forEach(b=>teamPin(b,u,view))
  })
 }
 function sharedBuild(){
  const u=assemblyAge(),intro=ease(u,-.66,.03);
  const {row}=workbench(),top=sm?31:0,height=row-top-6,width=height*width16;
  const stageRect=[(W-width)/2,top,width,height];
  workHits.length=0;partTags.length=0;centreHit=layerHit=null;
  if(u<-.83){scenes();return}
  if(intro<1){
   fit('block');
   if(intro<.5)centreHit=full
  }
  // Stay on frame 31 from the last wireframe to the first camera test.
  // Move the viewpoint into the lead camera's framing before splitting.
  // Normalized to the 1280 × 720 reference. Fit the rocket tip and tower
  // first, then dissolve on a stationary frame with no change of subject time.
  const d=Math.max(W/1280,H/720),z=1.19896*d;
  const structure=u>matchStart-.5?frameImage('launch-frame'):images['launch-frame'];
  const layered=structure?.complete&&structure.naturalWidth>0;
  const lead=cosineEase(u,matchStart,layered?matchEnd-.4:matchEnd);
  const target=[W/2-640*z-33.09*d,H/2-360*z-12.175*d,1280*z,720*z];
  const r=rect(stageRect,target,ease(u,20.33,matchStart-.06));
  if(intro>0&&lead<1)overlay(intro,()=>{
   const time=Math.min(orbitLength-1/24,Math.max(0,orbitTime()));
   const available=arrived(orbit,4)&&Math.abs(orbit.currentTime-time)<.36;
   fill(...full,bg);
   fit(available?orbit:'assembly'+layerIndex(u),r);
   for(const sign of [-1,1]){
    const x=sign===1?r[0]:r[0]+r[2],margin=sign===1?x:W-x;
    if(margin<=0)continue;
    const fade=Math.min(width*.125,margin*1.35);
    const shade=c.createLinearGradient(x,0,x+sign*fade,0);
    shade.addColorStop(0,bg);shade.addColorStop(1,'#06080b00');
    fill(sign===1?x-1:x-fade,0,fade+1,H,shade)
   }
  });
  overlay(lead,()=>fit('cam0'));
  // This transparent render uses the final assembly camera and the frame 31
  // plume occlusion. Keep the steel and rocket visible as the sky develops.
  if(layered){
   const lines=ease(u,matchStart-.47,matchStart)*(1-cosineEase(u,matchStart+.31,matchEnd));
   overlay(lines,()=>fit(structure,r))
  }
  contributionUI(u,r)
 }
 // On its way to another time, a clip in WebKit gives the new time at once but
 // still holds the old picture. After a jump, that is one of another moment.
 const arrived=(v,far)=>v.readyState>=2&&!(v.seeking&&Math.abs(v.currentTime-v._held)>far);
 function moveTo(v,time){if(!v.seeking)v._held=v.currentTime;v.currentTime=time}
 // Four synchronized renders in one stream. The new volume pass is for this
 // article. The launch segment also includes a temporal cloud-edge pass.
 function volumePass(which,mag=1){
  if(steam.readyState<2||!steam.videoWidth){
   if(which===0||which===1)fit('s41',full,mag);
   else fit('assembly15',full,mag);
   return
  }
  const iw=steam.videoWidth*.5,ih=steam.videoHeight*.5;
  const u=Math.min(iw/W,ih/H)/mag,sw=W*u,sh=H*u;
  c.drawImage(steam,iw*(which%2)+(iw-sw)/2,ih*Math.floor(which/2)+(ih-sh)/2,sw,sh,0,0,W,H);
 }
 // The four previews use the same 36 mm gate and nearly the same position.
 // Normalized positions of the rocket tip in the uncropped frame 31 stills.
 const camerasData=[
  [77,.470,.163,'Tight framing','紧构图'],
  [76,.447,.157,'Rocket left of centre','火箭偏左'],
  [73,.520,.170,'Rocket right of centre','火箭偏右'],
  [56,.488,.298,'Both plumes in frame','两侧蒸汽完整入画']
 ];
 function cameraTitle(i){
  return (i?lang('CAM ','机位 ')+i:lang('LEAD','初始'))+'   '+camerasData[i][0]+' mm'
 }
 const cameraGridOpen=()=>elapsed>=selectAt+splitTime&&elapsed<selectAt+5.36;
 function cameras(){
  const age=elapsed-selectAt,pick=ease(age,4.02,4.37),leave=ease(age,5.36,6.35);
  // The upper left corner stays fixed. Reveal all three rockets in the
  // space that opens up on either side of one moving grid intersection.
  const gap=6,ww=(W-gap)/2,hh=(H-gap)/2;
  const split=cosineEase(age,0,splitTime);
  const w=mix(W,ww,split),h=mix(H,hh,split),g=gap*split;
  // Open letterboxing with the split so tall screens get the full 16:9 views.
  const pad=Math.max(0,(hh-ww/width16)/2)*split;
  for(let i=0;i<4;i++){
   const win=i===3,right=i%2,below=i>1;
   const tile=[right?w+g:0,below?h+g:0,right?ww*split:w,below?hh*split:h];
   const [x,y,rw,rh]=win?rect(tile,full,leave):tile;
   const [,rx,ry,en,cn]=camerasData[i];
   const inset=win?pad*(1-leave):pad;
   const top=y+inset,height=rh-2*inset,r=[x,top,rw,height];
   const opacity=i?ease(split,.04,.57):1;
   overlay(opacity*(win?1:1-leave),()=>{
    // Both dimensions of the fourth opening start at zero. Reveal a crop
    // around its rocket tip first so it never enters as a miniature.
    const zoom=win&&split>0?mix(.42,1,split)/split:1;
    if(i&&split<1)fit('cam'+i,r,zoom,rx,ry);
    else fit('cam'+i,r);
    if(!win)fill(...r,'rgba(0,4,10,'+.53*pick+')');
    overlay(ease(age,splitTime-.08,splitTime+.21)*(1-leave),()=>{
     const accent=win&&pick>.45?lime:ink;
     tint(r,.33,.62,.20);
     idTag(cameraTitle(i),x+10,y+10,accent,'left',sm?19:17);
     const p=ease(age,splitTime+.17,splitTime+.71);
     const vertical=ease(age,2.45,2.91);
     const gx=x+rw*(rx+.043),gy=top+ry*height;
     overlay(p*(1-(win?0:pick*.72)),()=>{
      c.save();c.shadowColor='#071523';c.shadowBlur=5;
      // Measure horizontal placement first, then the clearance above the tip.
      overlay(1-vertical,()=>{
       const axis=x+rw*rx,cy=top+height*.42;
       pathLine(x+9,cy,mix(x+9,x+rw-9,p),cy,'#d9fca9cc',1.65);
       for(const z of [x+9,axis,x+rw-9])pathLine(z,cy-7,z,cy+7,lime,2.5);
       for(const side of [0,1]){
        const share=side?1-rx:rx;
        label(Math.round(share*100)+'%',mix(axis,x+side*rw,.55),cy-17,sm?21:18,ink,'center','mono',580)
       }
      });
      overlay(vertical,()=>{
       pathLine(gx,top+2,gx,mix(top+2,gy,vertical),lime,2);
       for(const z of [top+2,gy])pathLine(gx-7,z,gx+7,z,lime,2);
       label(Math.round(ry*100)+'%',gx+12,(gy+top)*.5+1,sm?20:18,ink,'left','mono',570)
      });
      c.restore()
     });
     label(lang(en,cn),x+14,y+rh-20,sm?20:21,accent,'left','sans',540,rw*.63);
     if(win)overlay(pick,()=>{
      box(r,lime,3);
      label(lang('3 WINS','三场全胜'),x+rw-14,y+rh-20,sm?19:17,lime,'right','mono',550)
     })
    })
   })
  }
 }
 // Letter order is the order used in the original demonstration. The camera
 // vote, the three takes and the colour tests have separate candidate sets.
 const takes=[
  {key:'a',lens:63,stop:7.1,desc:['Late upward tilt','后段轻微上仰']},
  {key:'b',lens:72,stop:7.1,desc:['Tighter framing','取景更紧']},
  {key:'c',lens:64.5,stop:8,desc:['Steady wide shot','稳定全景']}
 ];
 const grades=[
  {key:'gradeasis',light:100,ev:0,stop:8},
  {key:'gradedimmer',light:18,ev:.9,stop:8},
  {key:'gradedim',light:35,ev:.5,stop:8},
  {key:'gradeshallow',light:35,ev:.5,stop:5.66}
 ];
 function iris(x,y,r,stop,p){
  // Diameter scales inversely with f-number. One stop doubles opening area.
  const inner=r*.47*8/mix(8,stop,p);
  dot(x,y,r,'#293540');outer(x,y,r,muted,1.5);
  for(let i=0;i<7;i++){
   const a=(i/7)*Math.PI*2+inner/r;
   pathLine(x+Math.cos(a)*inner,y+Math.sin(a)*inner,x+Math.cos(a+.72)*r,y+Math.sin(a+.72)*r,muted,1.25)
  }
  dot(x,y,inner,bg);outer(x,y,inner,lime,1.65)
 }
 function takeFrame(d,last){return 'take-'+d.key+(last?'-061':'-001')}
 function loadComparisons(){
  if(elapsed>=selectAt-5&&elapsed<reviseAt&&!images['take-a-001']){
   for(const d of takes)for(const last of [false,true])still(takeFrame(d,last))
  }
  if(clock>=gradeAt-7&&clock<renderAt&&!images['gradeasis-4x']){
   for(const d of grades)still(d.key+'-4x',DIR+'detail/'+d.key+'-4x.webp')
  }
 }
 function comparisonSlot(i,grading,last=false){
  const n=grading?grades.length:takes.length,gap=sm?8:12,w=(W-gap*(n-1))/n,h=w/width16;
  const y=grading?H*(sm?.285:.235):H*(sm?.225:.19);
  return [i*(w+gap),y+(last?h+(sm?16:10):0),w,h]
 }
 function comparisonLabel(i,grading){
  if(!grading)return lang('TAKE ','方案 ')+'ABC'[i];
  return i?lang('GRADE ','调色 ')+'ABC'[i-1]:lang('UNGRADED','未调色')
 }
 function gradeFrame(d,r,p){
  // Identical 960 x 540 window in each 3840 x 2160 judging frame.
  const [x,y,w,h]=r,u=2512/3840,v=1000/2160;
  const q=rect(r,[x-u*w*4,y-v*h*4,w*4,h*4],p),crop=p>0?frameImage(d.key+'-4x'):null;
  clip(r,()=>{
   fit(d.key,q);
   if(crop?.naturalWidth)overlay(ease(p,.4,.89),()=>fit(crop,[q[0]+q[2]*u,q[1]+q[3]*v,q[2]/4,q[3]/4]))
  })
 }
 function gradeDetail(d,r,p){
  const [x,,w]=r,px=x+10,sz=sm?20:21;
  const row=(name,value,y)=>{
   label(name,px,y,sz,muted,'left','sans',475,w*.43);
   label(value,x+w-10,y,sz,ink,'right','mono',520,w*.43)
  };
  row(lang('Ambient','环境光'),d.light+'%',H*.606);
  fill(px,H*.646,w-24,4,'#394450');fill(px,H*.646,(w-24)*p*d.light/100,4,blue);
  row(lang('Exposure','曝光补偿'),(d.ev?'+':'')+d.ev+' EV',H*.733);
  pathLine(px,H*.797,x+w-12,H*.797,'#37424c',1);
  iris(px+22,H*.893,sm?19:22,d.stop,p);
  label('f/'+d.stop,x+w-12,H*.893,sm?22:26,ink,'right','mono',535,w*.6)
 }
 function comparison(isGrade){
  const age=isGrade?clock-gradeAt:elapsed-takesAt, length=isGrade?renderAt-gradeAt:reviseAt-takesAt;
  const open=ease(age,isGrade?.59:0,isGrade?1.18:.72);
  const pick=ease(age,length-2.17,length-1.83),close=ease(age,length-1.55,length-(isGrade?.90:.5));
  const items=isGrade?grades:takes,win=2;
  const base=isGrade?'gradeasis':'cam3';
  const reveal=ease(age,isGrade?1.32:.75,isGrade?2.19:1.2);
  const zoom=isGrade?ease(age,2.22,2.86)*(1-ease(age,3.89,4.42)):0;
  if(isGrade&&age<.22)fit('revised');
  if(open<1)overlay(isGrade?ease(age,0,.22):1,()=>{
   fit(base,rect(full,comparisonSlot(isGrade?0:1,isGrade),open));
   if(isGrade)overlay(1-open,()=>idTag(lang('UNGRADED','未调色版'),17,18,ink));
  });
  overlay(open*(1-close),()=>{
   if(isGrade)title(lang('Each grade vs. ungraded','各方案与未调色版对比'),zoom>.45?lang('RIGHT PLUME   /   4×','右侧烟云   /   4×'):lang('FRAME 031','第 31 帧'),zoom>.45?lime:muted);
   else title(lang('Shot 4   /   Three takes','镜头 4   /   三套方案'),lang('FIRST   ↓   LAST','上排首帧   ↓   下排末帧'),muted);
   for(let i=0;i<items.length;i++){
    const d=items[i],r=comparisonSlot(i,isGrade),[x,y,w,h]=r;
    const highlight=i===win&&pick>.5,ty=y-(sm?27:23);
    overlay(1-(i===win?0:.52*pick),()=>{
     label(comparisonLabel(i,isGrade),x+9,ty,sm?22:21,highlight?lime:ink,'left','mono',555,isGrade?w-15:w*.36);
     if(isGrade){
      if(i&&reveal<1)fit(base,r);
      if(!i||reveal>=1)gradeFrame(d,r,zoom);
      else if(reveal>0){
       clip([x,y,w*reveal,h],()=>fit(d.key,r));
       fill(x+reveal*w-1,y,2,h,ink)
      }
      gradeDetail(d,r,reveal);
      if(i===win)overlay(pick,()=>{
       box(r,lime,3);
       label(lang(sm?'PICK':'SELECTED','入选'),x+w-10,ty,sm?19:18,lime,'right','mono',535,w*.4)
      })
     }else{
      label(d.lens+' mm  ·  f/'+d.stop,x+w-9,ty,19,muted,'right','mono',485,w*.57);
      for(const last of [false,true]){
       const slot=comparisonSlot(i,false,last),key=takeFrame(d,last);
       overlay(last?ease(age,.76+i*.06,1.35+i*.06):1,()=>{
        if(frameImage(key).naturalWidth)fit(key,slot);
        else fill(...slot,'#131a20');
        if(i===win)overlay(pick,()=>box(slot,lime,3))
       })
      }
      label(lang(...d.desc),x+w/2,H*(sm?.84:.924),sm?22:24,highlight?lime:ink,'center','sans',520,w-6)
     }
    })
   }
  });
  if(close>0)overlay(ease(close,0,.38),()=>fit(items[win].key,rect(comparisonSlot(win,isGrade),full,close)));
  if(isGrade)verdict(ease(age,5.38,5.74)*(1-ease(age,6.27,6.6)),9,lang('B vs. ungraded','B 对未调色版'))
 }
 // Five parallel jobs share a slate. Only the editorial focus moves in series.
 const reel=$('#story-scenes'),clearance=$('#story-clearance'),orbit=$('#story-build'),steam=$('#story-steam'), sources=[reel,orbit,steam,clearance];
 // As if the clip had never been asked for.
 function anew(v){
  v._id=v._supply=v._took=v._dry=v._since=v._came=null;v._live=v._short=false;v._idle=v._stood=v._stall=v._step=v._startAt=v._nudged=v._loose=v._hold=0;v._asked=performance.now()
 }
 for(const v of [...sources,film]){const asked=v._asked||0;anew(v);v._asked=asked;v._tries=0}
 // Builder numbers are local to a scene. Each shot lists three examples from
 // its crew, including the three project files shown in the featured shot.
 const crews=[
  {
   1:['Lagoon','潟湖','Ripple the reflection','让倒影随水面起伏'],
   6:['Tower','塔架','Build the lattice','搭建钢架'],
   7:['Rocket','箭体','Paint the markings','绘制箭身标记'],
   9:['Service arm','摆臂','Swing the arm back','收回摆臂'],
   10:['Hoses','软管','Flex nine hoses','弯曲九根软管'],
   11:['Couplings','接头','Release three plugs','拔出三枚插头']
  },{
   2:['Launch deck','发射平台','Cut the deck opening','开出平台导流口'],
   4:['First stage','一级箭体','Lift the skirt','抬升箭体底裙'],
   5:['Nozzles','喷管','Shape five bells','塑造五只喷管'],
   6:['Clamps','固定钳','Release the shoe','松开固定钳'],
   7:['Masts','尾部服务桅杆','Pull the masts clear','收回尾部接头'],
   8:['Igniters','点火器','Scatter sparks','迸出火花'],
   9:['Falling ice','落冰','Shed ice plates','让冰片脱落'],
   10:['Engine jets','发动机喷流','Draw the flame down','让喷流卷回火焰'],
   11:['Fireball','火球','Spread the fireball','让火球铺开'],
   12:['Trench','导流槽','Split the flow','分流高温气体'],
   13:['South plume','南侧烟云','Roll to the left','向左翻卷'],
   14:['North plume','北侧烟云','Fill the far side','铺开远侧烟云']
  },{
   3:['Tower steel','钢构','Brace the lattice','加固塔架'],
   4:['Tower crown','塔顶','Set the crane height','确定吊臂高度'],
   5:['Swing arms','摆臂','Retract the arms','收回摆臂'],
   6:['Saturn V','土星五号','Raise the stack','抬升箭体'],
   7:['Fin B','尾翼 B','Stencil the letter B','喷涂尾翼字母 B'],
   8:['F-1 nozzles','F-1 喷管','Model the bells','搭建喷管'],
   9:['Exhaust','尾焰','Shape the exhaust','塑造尾焰'],
   10:['Water spray','喷水','Fan out the spray','散开水花'],
   11:['Cold vapour','冷凝蒸汽','Vent cold vapour','排出冷凝蒸汽'],
   12:['South plume','南侧蒸汽','Roll steam left','蒸汽向左翻卷'],
   13:['North plume','北侧蒸汽','Roll steam right','蒸汽向右翻卷'],
   14:['Ice','冰片','Drop the ice','让冰片下落']
  },{
   1:['Jet rim','喷流边缘','Widen the hot edge','拓宽高温边缘'],
   2:['Wake','尾迹','Leave a soot trail','留下烟炱尾迹'],
   3:['Jets','喷流','Shape the hot jets','塑造高温喷流'],
   4:['Condensation','凝结环','Time the vapour ring','控制凝结环时机'],
   6:['Flame core','焰芯','Merge the flames','合并高亮焰芯'],
   7:['Exhaust fan','尾焰扩散','Spread the plume','让尾焰展开'],
   8:['Rocket','箭体','Guide the climb','控制爬升姿态'],
   9:['Low clouds','低云','Place the cumulus','铺设低空积云'],
   11:['High haze','高空薄云','Veil the horizon','铺设高空薄云']
  },{
   1:['Booster','一级助推器','Coast after cutoff','关机后惯性滑行'],
   2:['Second stage','二级箭体','Accelerate away','让二级加速远离'],
   3:['Interstage skin','级间外壳','Build the joint','搭建连接结构'],
   4:['Interstage','级间环','Spin the ring free','让级间环旋转脱落'],
   5:['J-2 engines','J-2 发动机','Frame with bells','用喷管框住视野'],
   6:['Outer jets','外侧喷流','Keep four jets lit','保留外侧四股喷流'],
   7:['Centre jet','中心喷流','Cut the centre jet','熄灭中心喷流'],
   8:['Separation','分离点火','Fire the motors','点燃分离发动机'],
   9:['Hydrogen flame','氢焰','Shade the blue flame','绘制淡蓝氢焰'],
   10:['Atlantic','大西洋','Reveal the ocean','铺设下方海面']
  }
 ];
 const shotTeams=[
  [[1,6,7],[9,10,11]],
  [[2,5,8],[5,8,10],[2,11,10],[13,12,14],[5,9,10],[6,4,7]],
  [[8,10,14],[4,5,11],[3,6,7],[12,9,13],[4,6,8]],
  [[8,9,3],[2,6,8],[8,4,3],[1,6,7],[7,8,11]],
  [[1,7,6],[3,8,6],[1,2,9],[5,4,10]]
 ];
 const samples=shotTeams.map((rows,i)=>rows[featured[i]-1]);
 const crewViews=[
  ['r109','r110','task1'],['r202','task2','r210'],['w12','w09','w13'],
  ['r408','task4','r403'],['r505','task5','r510']
 ];
 const collaborations=[
  ['Three builders share one motion rig. As the arm retracts, nine hoses flex and three plugs pull free.','三位智能体共用一套转轴和时间轴。摆臂收回，九根软管弯曲，三枚插头脱开。'],
  ['A fireball rolls through the opening in the deck. The engine jets draw it back down.','火球从平台开口翻上来，铺开近 30 米，又被发动机喷流卷回下方。'],
  ['Two builders send steam in opposite directions. A third shapes the exhaust between them.','两位智能体让蒸汽向两侧翻卷，第三位在中间塑造发动机尾焰。'],
  ['As the rocket climbs above its jets, a vapour ring forms at the shoulder, then vanishes.','火箭拖着喷流向上爬升。箭体肩部的凝结环在第 36 帧最明显，到第 59 帧消散。'],
  ['Two J-2 nozzles frame the falling ring, which in turn frames the Atlantic.','两只 J-2 喷管框住旋转脱落的级间环，透过环心能看见大西洋。']
 ];
 const roleLabel=(i,id,action=false)=>crews[i][id][(action?2:0)+(zh()?1:0)];
 const workerName=id=>lang('Builder ','智能体 ')+String(id).padStart(2,'0');
 // Aim each small crop at that builder’s work. Its inspection view keeps
 // the original shot framing so the contribution can be seen in context.
 const crewCrops=[
  [[.26,.61,1.85],[.54,.27,2.22],[.668,.60,3.1]],
  [[.36,.68,1.94],[.45,.365,1.80],[.50,.904,2.70]],
  [[.145,.55,2.32],[.474,.664,2.68],[.836,.65,2.31]],
  [[.457,.568,2.26],[.526,.373,2.94],[.346,.797,2.17]],
  [[.17,.911,2.57],[.414,.319,2.17],[.57,.69,2.42]]
 ];
 const crewRects=[];
 function crewRow(i,r,age,strength){
  const [x,y,w,h]=r,g=sm?6:8,space=sm?111:149;
  const top=y+h+(sm?13:16),ch=H-top-(sm?14:17),cw=(w-space-2*g)/3;
  if(cw<50||strength<.02)return;
  samples[i].forEach((id,k)=>{
   const q=ease(age,.07+k*.10,.51+k*.10)*strength,key=crewViews[i][k];
   const left=x+space+k*(cw+g),b=[left,top+8*(1-q),cw,ch];
   if(q>.55)crewRects.push({i,k,r:b});
   overlay(q,()=>{
    clip(b,()=>{
     const [cx,cy,zoom]=crewCrops[i][k];
     const sw=Math.min(1,cw/ch/width16)/zoom,sh=Math.min(1,width16*ch/cw)/zoom;
     fit(key,b,zoom,clamp((cx-sw/2)/(1-sw)),clamp((cy-sh/2)/(1-sh)));
     const grad=c.createLinearGradient(0,top,0,top+ch);
     grad.addColorStop(0,'rgba(5,10,15,.78)');grad.addColorStop(.46,'rgba(5,10,15,.16)');grad.addColorStop(1,'rgba(5,10,15,.95)');
     fill(...b,grad);
     const tx=left+10;
     label(sm?lang('AGENT ','智能体 ')+String(id).padStart(2,'0'):workerName(id).toUpperCase(),tx,top+21,sm?21:16,teamColors[k],'left','mono',560,cw-31);
     label(roleLabel(i,id,true),tx,top+ch-21,sm?22:20,ink,'left','sans',570,cw-18);
     const tx2=left+cw-11;
     pathLine(tx2-10,top+23,tx2,top+13,ink,1.5);
     pathLine(tx2-9,top+13,tx2,top+13,ink,1.5);
     pathLine(tx2,top+13,tx2,top+22,ink,1.5);
     fill(left,top,cw*ease(age,.18+.1*k,.83+.1*k),2.5,teamColors[k])
    })
   })
  })
 }
 function shotFooter(scene,shot){
  const group=shotTeams[scene][shot],w=W/group.length;
  const y=H-(sm?78:75);
  group.forEach((id,k)=>{
   const l=k*w+18;
   if(k)pathLine(k*w,y+3,k*w,H-15,'#ffffff55',1.4);
   label(workerName(id).toUpperCase(),l,y+9,sm?20:17,lime,'left','mono',540,w-34);
   label(roleLabel(scene,id,true),l,y+43,sm?24:25,ink,'left','sans',530,w-34)
  })
 }
 const sceneNo=()=>Math.max(0,Math.min(4,Math.floor((clock-9.5)/4)));
 const stepTime=()=>clock-9.5-sceneNo()*4;
 const cu=(a,b)=>ease(clock,a,b);
 function clipInfo(v){
  if(v===clearance){
   const a=reviewAge()-replayStart;
   if(a < -clipLead(7) || a>4.4)return null;
   return [12,Math.min(87/24,Math.max(0,a)),a>=0&&a<88/24]
  }
  if(v===steam){
   if(clock<9.35&&!stillOpening)return [11,Math.min(60/24,clock),clock<60/24];
   return null
  }
  if(v===reel){
   if(clock<8.8||clock>=29.5)return null;
   const age=stepTime(),ix=sceneNo(),at=ix*2.5+Math.min(59/24,Math.max(0,age-1.50));
   return [ix,at,age>=1.50&&age<3.965];
  }
  const u=orbitTime();
  return u>=-2.5&&u<matchEnd+dollyExtra?[10,Math.max(0,Math.min(orbitLength-1/24,u)),u>=0&&u<orbitLength]:null
 }
 // WebKit settles with the first request how much of a clip has to come before
 // it may start. Asked for the header first, it starts with far less in hand.
 // Once a clip has been started, later ones need no tap of their own.
 const webkit=/^Apple/.test(navigator.vendor);
 // A streaming decoder starts with less data, but can discard the prefix
 // on a seek. Keep the normal seekable download on fast and cached visits.
 if(steam._measure){
  // Use the aggregate delivery rate, not the rate of a single HTTP/2 stream.
  let first=Infinity,last=0,bytes=0;
  for(const r of performance.getEntriesByType('resource')){
   if(!r.transferSize||!r.responseStart)continue;
   first=Math.min(first,r.responseStart);last=Math.max(last,r.responseEnd);bytes+=r.encodedBodySize
  }
  steam._short=bytes>=96000&&bytes*8<(last-first)*11500;
  steam.preload=steam._short?'metadata':'auto';steam._asked=performance.now()
 }
 let begun=false;
 function warmVideo(v,now=false){
  v._due=elapsed;v._later=false;
  if(v.preload==='auto')return;
  if(v.preload==='none')v._asked=performance.now();
  // Keep the opening's initial header request until WebKit has a decoder.
  // An engine that waits for play() still gets the usual automatic load.
  const opening=v===steam&&v._short&&performance.now()-v._asked<1200;
  const how=webkit&&(opening||now&&begun)&&v.readyState<1?'metadata':'auto';
  if(v.preload!==how)v.preload=how;
  if(how!=='auto')v._short=true;
  v._back?.()
 }
 // A clip that is given up has no source until it is asked for again: WebKit
 // fetches one that has a source at once, whatever preload says.
 function release(v){
  const src=v.getAttribute('src'),list=[...v.children];
  v.preload='none';v.removeAttribute('src');v.replaceChildren();v.load();
  v._back=()=>{v._back=null;if(src)v.src=src;else v.append(...list)}
 }
 // A page counts as loaded only when each clip it has asked for shows a
 // picture, and some browsers stop fetching one that is out of sight. When
 // the reader goes on to the text before that, let go of such clips. They are
 // asked for again once the page has loaded, or the stage comes back.
 const parted=[];
 function letGo(){
  if(document.readyState!=='complete')for(const v of [...sources,film])if(v.preload!=='none'&&v.readyState<2){parted.push(v);release(v)}
 }
 function askAgain(){
  const list=parted.splice(0);
  for(const v of list){anew(v);v._back?.()}
  if(list.length)syncFilm(true)
 }
 addEventListener('load',askAgain);
 // The first clips show how fast the link is. On a slow one the next clips
 // are asked for earlier than five seconds ahead, one after the other. The
 // thumbnails and models wait until the footage has a lead. A click never does.
 const slowLink=()=>steam._took>2500||reel._took>3500;
 const clipLead=more=>slowLink()?5+more:5;
 const footageFirst=lead=>slowLink()&&!window.launchTheater.fed(orbit,lead);
 for(const v of [steam,reel])for(const e of ['progress','suspend'])v.addEventListener(e,()=>{
  const b=v.buffered;
  if(!v._took&&v._asked&&b.length===1&&b.end(0)>v.duration-.2)v._took=performance.now()-v._asked
 });
 for(const v of [...sources,film]){
  v.addEventListener('progress',()=>{v._idle=0});
  // How long the line takes to answer: seconds from the request to the header.
  v.addEventListener('loadedmetadata',()=>{v._answer=(performance.now()-v._asked)/1000})
 }
 // On a slow stream the first playable part can run out within a few
 // frames. Allow up to 1.8 s more on automatic startup.
 steam.addEventListener('canplay',()=>{
  if(!steam._short||steam._startAt||steam.currentTime>=1/24)return;
  const now=performance.now();
  // WebKit can report the entire range while bytes are still in flight.
  // Count time already spent waiting toward the six-second startup limit.
  const lead=Math.min(1800,Math.max(0,now-steam._asked-1500));
  steam._startAt=Math.min(now+lead,steam._asked+6000)
 });
 // Chromium lets a clip that is not itself on screen run on when its data
 // ends: the time and the labels advance over a frozen picture, and the end
 // is never announced. There, stop a clip just before that point, and go on
 // with enough in hand to keep moving. Other browsers stop by themselves.
 // Phones may load little more than the header until a clip is started. The
 // network is idle then: a clip that is held back would wait for ever.
 function supplied(v,end){
  const b=v.buffered,t=v.currentTime,left=end-t,now=performance.now();
  let ahead=b.length?0:v.readyState>2?left:0,held=0;
  for(let i=0;i<b.length;i++){
   held+=b.end(i)-b.start(i);
   if(b.start(i)<=t+.05)ahead=Math.max(ahead,b.end(i)-t)
  }
  if(v===steam&&v._short){
   // While a stream runs well, WebKit reports how much has really come. Once
   // it runs low, the report is the fill of a queue, in whole percents. The
   // pace counts from .2 s after a jump: until then the line may still carry
   // what another clip had asked for.
   const end=b.length?b.end(b.length-1):0,part=100*end/v.duration;
   if(Math.abs(part-Math.round(part))>.001&&end>(v._came?.[1]||0)){
    if(!v._since&&v._supply&&now-v._supply[0]>200)v._since=[now,end];
    v._came=[now,end]
   }
   // After a push the engine does not stop by itself. When the last of the
   // clip is late, or the clip lags, hold it here, so that no frame is lost.
   if(v._loose&&v.readyState<3){
    const lag=now-v._nudged-1000*(t-v._loose);
    if(t>v._loose)v._lag=Math.min(v._lag,lag);
    if(lag>v._lag+100||now>v._by&&!reaches(v,t,99))starved(v)
   }
   // On hold until the engine has enough again, or nothing comes any more.
   if(v._hold){
    if(v.readyState<3&&!reaches(v,t,99)&&(now-v._hold<2500||v._idle<1))return false;
    v._hold=0;if(v.readyState<3)loosen(v)
   }
  }
  // Let the first play request through. If it has to wait, build a lead
  // before leaving frame zero. Let an idle player ask for more data.
  if(v===steam&&v._short&&t<1/24){
   if(v._startAt&&now<v._startAt)return false;
   if(!v._startAt&&begun&&v.readyState<3&&v.networkState===2&&now-v._asked<6000)return false
  }
  if(!v._supply)v._supply=[now,held];
  const [at,had]=v._supply,rate=now-at>250?(held-had)/(now-at)*1000:0;
  // Start at once when the rest arrives faster than it plays.
  const enough=v._dry===false?.15:v.readyState>3?.25:Math.min(2,Math.max(.3,left*(1-.9*rate)));
  v._dry=runsOn&&v.networkState!==1&&!(ahead>=left-.1||ahead>=enough);
  return !v._dry
 }
 function begin(v){
  if(v.networkState<2&&!(v===steam&&v._short&&v.readyState))v._asked=performance.now();
  begun=true;v.play().catch(refused)
 }
 // A clip that breaks off is asked for twice more, a little apart. Only then
 // its shot goes on with the stills. For a moment, a browser that is still
 // choosing the source reports the same network state as a failed one.
 const plays=!!film.canPlayType('video/mp4; codecs="avc1.640028"');
 function again(v){v._tries++;v._at=elapsed;anew(v);v.load()}
 function lost(v){
  const now=performance.now();
  if(!v.error&&!(v.networkState===3&&now-v._asked>2500)){v._broke=0;return false}
  if(!plays||v._tries>1)return true;
  if(!v._broke)v._broke=now;
  if(now-v._broke>800+2200*v._tries)again(v);
  return false
 }
 // No next picture yet: not started, on its way to another frame, or out of
 // data, when the time stands still. Nor does a clip that has not moved for a
 // second, whatever it says.
 function stuck(v,passed){
  const still=v._was===v.currentTime;v._was=v.currentTime;
  if(still)v._stood+=passed;
  else{v._stood=v._stall=v._idle=0;if(elapsed>v._at+1)v._step=v._tries=0}
  return !!v.error||v.paused||v.seeking||v.readyState<(still?3:2)||v._stood>1
 }
 const reaches=(v,t,s)=>{
  for(let b=v.buffered,i=0;i<b.length;i++)if(b.start(i)<=t&&b.end(i)>=Math.min(v.duration-.1,t+s))return true;
  return false
 };
 function loosen(v,by=1/0){v._nudged=performance.now();v._loose=v.currentTime+.04;v._lag=140;v._by=by}
 function starved(v){v._loose=0;v._hold=performance.now();v._since=v._came=null;v.pause()}
 // WebKit stops a stream that runs low while about a second of it is still on
 // the way through the decoder. Go on at once if the last of the clip will be
 // here before it is due, by a pace that was measured for long enough.
 function nudge(v){
  if(v.readyState!==2||v.paused||v.seeking||!playing)return false;
  const now=performance.now();
  if(v._loose&&v.currentTime>v._loose&&v.currentTime<v.duration-.1){
   if(v._stood<.03)return false;
   starved(v);return true
  }
  if(!v._since||now-v._nudged<120)return false;
  const [from,had]=v._since,[at,end]=v._came,pace=(end-had)/(at-from);
  if(!(at-from>400&&now-at<at-from)||at+(v.duration-end)/pace>now+1000*(v.duration-v.currentTime-.15))return false;
  loosen(v,at+(v.duration-end)/pace+120);v.pause();begin(v);
  return true
 }
 steam.addEventListener('waiting',()=>{if(steam._short&&!steam._loose)nudge(steam)});
 steam.addEventListener('canplay',()=>{steam._loose=0});
 // The clock stands until the clip goes on, so that none of it is skipped.
 function tend(v,passed){
  let held=v.readyState;
  for(let b=v.buffered,i=0;i<b.length;i++)held+=b.end(i)-b.start(i);
  v._idle=held===v._had?v._idle+passed:0;v._had=held;
  if(v.error)return;
  // One that has its data and still does not move gets a push, then a seek to
  // where it is, and at last starts over. One that is still being filled is
  // left alone: the browser starts it when it has enough, and starting over
  // would throw away what has arrived.
  if(v===steam&&v._short&&nudge(v))return;
  const all=reaches(v,v.currentTime,99);
  // With that short part in hand, WebKit now and then misses that it has enough again.
  const missed=v._short&&v._step<1&&v._stood>1.2&&v.played.length&&(v===steam?v._came?.[1]>v.currentTime+1:reaches(v,v.currentTime,1));
  v._stall=!v.paused&&!v.seeking&&(all||missed||v._idle>1&&reaches(v,v.currentTime,.5))?v._stall+passed:0;
  if(v._stall>[.08,1.5,3][v._step]&&(all||v._step<2)){
   v._at=elapsed;v._stall=0;v._step++;
   if(v._step===1){if(v._short)loosen(v);v.pause()}
   else if(v._step===2)moveTo(v,v.currentTime);
   else if(v._tries<3)again(v)
  }
  // So does one that the browser dropped, or that brings nothing any more. On
  // a congested line answers take seconds, and asking again would only add to it.
  else if(v.networkState===0&&v._stood>1||v._tries<3&&v._idle>Math.max(v.readyState?6:9,Math.min(15,4*(v._answer||0)))*2**v._tries&&navigator.onLine!==false)again(v)
 }
 // The reader has gone on, and a clip of this place is still to come: the link
 // belongs to that one. Clips that only other places need give way, unless too
 // much of them has come. They are asked for again in their turn, or when
 // nothing else is on its way. The way back to the opening must not become
 // longer. Chromium goes on from the part in its cache: there the opening first
 // gets the half it needs to start again at once, unless that takes more than
 // three seconds. Other browsers keep no part: there it never gives way.
 const clips=[steam,clearance,reel,film,orbit],waits=v=>v.preload!=='none'&&!v.error&&!reaches(v,v.currentTime,99);
 function makeWay(list=clips){
  if(!clips.some(v=>v._due===elapsed&&waits(v)))return;
  for(const v of list){
   if(v._due===elapsed||!waits(v)||v===steam&&!runsOn)continue;
   let got=0;
   for(let b=v.buffered,i=0;i<b.length;i++)got+=(b.end(i)-b.start(i))/v.duration;
   // What has come so far tells how fast the link is. Leaving a stream seeks
   // in it, and it starts over from there: nothing of it is worth waiting for.
   const ms=performance.now()-v._asked;
   if(!v._short&&got>(runsOn?.67:.33)||v===steam&&got<.5&&(.5-got)*ms/got<3000)continue;
   release(v);anew(v);
   if(ms>1000&&got)v._took=ms/got;
   v._later=true
  }
 }
 // A stream can be reported as complete while much of it is still on its way.
 // Until the opening has run, nothing else takes the line from it.
 function askLater(){
  const next=clips.find(v=>v._later);
  if(next&&(!steam._short||clock>=2.5||steam.ended)&&!clips.some(v=>waits(v)&&!v.ended))warmVideo(next)
 }
 for(const v of clips)v.addEventListener('suspend',askLater);
 steam.addEventListener('pause',()=>{if(steam._short)askLater()});
 steam.addEventListener('progress',()=>makeWay([steam]));
 // iOS in Low Power Mode starts no clip before a tap. Then offer the play
 // button instead of waiting for one that cannot run.
 let locked=false;
 function refused(e){if(e?.name==='NotAllowedError'&&playing){locked=true;pause()}}
 function syncCuts(force){
  if(covered())return;
  if(playing&&elapsed>=scaleEnd-clipLead(8.5)&&elapsed<buildAt)warmVideo(reel);
  loadCloseups();
  // Give the orbit footage a head start, but leave the network free for the opening shots.
  // On a slow connection, start as soon as the reel before it is complete.
  if(clock>=21&&clock<47.3||reel._took&&slowLink()&&elapsed>=scaleEnd-13&&elapsed<buildAt)warmVideo(orbit);
  for(const v of sources){
   const info=clipInfo(v);
   if(!info){if(!v.paused)v.pause();v._live=false;v._id=null;continue}
   warmVideo(v);
   // A jump gives a clip that failed another chance.
   if(force&&v._tries){v._tries=0;if(v.error)again(v)}
   if(lost(v)||v.error)continue;
   const [id,at,move]=info,live=playing&&move;
   if(live&&v.ended&&v._id===id&&!force&&at>=v.duration-.22)continue;
   if(!live&&!v.paused)v.pause();
   if(v.readyState<1){
    // To save data, some browsers load nothing at all before a clip is started,
    // and some give up one that is out of sight. Starting it brings it back.
    // A return while the header is still in flight gets a fresh timeout.
    if(force&&webkit&&v===steam&&v.networkState===2)v._idle=0;
    if(live&&v.paused&&v.networkState<2&&v.preload!=='metadata')begin(v);
    continue
   }
   // The decoder already holds frame 61. A second seek into that same frame
   // briefly clears readyState in Chromium, exposing the fallback still.
   if(v===orbit&&!live&&at>=orbitLength-1/24&&v.currentTime>=at&&!v.seeking&&v.readyState>=2){v._live=false;continue}
   // Nor does the opening clip need one, whoever asks: past 2.5 s it rests on its last frame.
   if(v===steam&&!live&&at>=2.5&&v.currentTime>=2.5&&!v.seeking&&v.readyState>=2){
    v._live=false;v._id=id;continue
   }
   if(force||v._id!==id){v._idle=v._stood=v._stall=v._step=v._loose=v._hold=0;v._supply=v._since=v._came=null}
   // Seeking even within frame zero discards the prefix of a streamed clip.
   const streaming=v===steam&&v._short;
   const first=streaming&&at===0&&!v.seeking&&v.readyState>=2&&v.currentTime<1/24;
   const target=first?v.currentTime:live?at:(Math.floor(at*24+.00001)+.3)/24,off=v.currentTime-target;
   const fresh=force||v._live!==live||v._id!==id;
   // The clock follows a running clip. One that waits on this very frame, or
   // lags a little, starts from where it is: another seek would throw the
   // decoded picture away and hold up the start. A shot that has just ended
   // needs none either while its clip holds the right frame. A jump or a drag
   // of the slider always gets the exact frame. Between jumps, let the
   // clock catch up after a slow paint. Rewinding a stream for a frame
   // already shown would start a new range request.
   const holds=v.currentTime>0&&Math.floor(v.currentTime*24+.02)===Math.floor(target*24);
   if(live?fresh?off>.045||off<(force?-.045:-.25):!v.seeking&&(!streaming&&off>.6||off<-.25)
    :force?Math.abs(off)>.003:!holds&&(fresh||!v.seeking&&Math.abs(off)>.11))moveTo(v,target);
   v._live=live;v._id=id;
   // A stream can start over after a seek. Hold it until it has enough again,
   // and give it the line as soon as it turns out to have lost its data.
   if(v._short&&v.seeking){v._hold=performance.now();makeWay()}
   if(!live||v.ended||v.seeking)continue;
   // Allow a buffered first half to start while the rest arrives.
   const end=v===reel?id*2.5+2.5:v===steam&&at<1.25?1.25:v.duration;
   if(!supplied(v,end)){if(!v.paused)v.pause()}
   else if(v.paused)begin(v)
  }
 }
 for(const v of sources){
  v.muted=true;v.defaultMuted=true;
  v.addEventListener('loadedmetadata',()=>{if(ready&&!parted.length)syncCuts(false)});
  const refresh=()=>{if(!playing&&!covered()&&clipInfo(v))queueDraw()};
  v.addEventListener('seeked',refresh);
  v.addEventListener('loadeddata',refresh)
 }
 function plateBounds(){
  let w=0,r=[],gap=sm?5:8,simple=(W-4*gap)/5,major=W*(sm?.765:.685),delta=(major-simple)*1.25;
  const focus=cu(9.35,10.03)*(1-cu(28.74,29.5)),y=H*.139;
  for(let i=0;i<5;i++){
   const weight=(i===0?1:cu(9.5+4*i-.30,9.5+4*i+.32))*(i===4?1:1-cu(13.5+4*i-.30,13.5+4*i+.32));
   const width=simple+focus*delta*(weight-.2);
   r.push([w,y,width,H*.65]);w+=width+gap
  }return r
 }
 // Each joint preview loads the three original builder packages into the same
 // camera and frame. The film is a different pass. Coordinates are normalised
 // to the source, not the viewport, so a narrow cover crop cannot displace them.
 const teamColors=[lime,'#8fd8ff','#ffc68c'];
 const groupPins=[
  // Label centre, combined 3D preview target, and tracked targets in the 60-frame film.
  [
   [[.167,.80],[.247,.502],[[.32,.50],[.299,.51],[.262,.53],[.237,.54],[.203,.56],[.161,.55]]],
   [[.248,.184],[.507,.228],[[.762,.267],[.70,.257],[.635,.24],[.557,.209],[.466,.197],[.392,.198]]],
   [[.827,.80],[.666,.613],[[.845,.517],[.795,.534],[.721,.569],[.65,.60],[.57,.629],[.458,.64]]]
  ],[
   [[.174,.812],[.366,.555],[[.31,.56]]],
   [[.201,.206],[.362,.32],[[.367,.477],[.34,.436],[.338,.369],[.327,.315],[.30,.29],[.292,.33]]],
   [[.809,.808],[.547,.85],[[.529,.874]]]
  ],[
   [[.17,.215],[.191,.539],[[.214,.592],[.208,.56],[.19,.512],[.176,.482],[.167,.438],[.158,.409]]],
   [[.504,.86],[.47,.63],[[.493,.673],[.493,.656],[.493,.64],[.493,.628],[.493,.61],[.493,.58]]],
   [[.826,.214],[.821,.678],[[.8,.71],[.805,.683],[.812,.639],[.817,.622],[.825,.601],[.83,.58]]]
  ],[
   [[.216,.399],[.455,.548],[[.471,.549],[.485,.55],[.508,.536],[.528,.531],[.544,.524],[.567,.52]]],
   [[.809,.239],[.534,.372],[[.528,.37],[.542,.372],[.566,.372],[.583,.365],[.596,.364],[.612,.355]]],
   [[.676,.78],[.345,.832],[[.314,.867],[.336,.85],[.359,.839],[.38,.825],[.409,.805],[.431,.786]]]
  ],[
   [[.205,.578],[.16,.855],[[.164,.913],[.164,.913],[.165,.91],[.166,.911],[.165,.91],[.167,.91]]],
   [[.229,.202],[.411,.297],[[.463,.155],[.461,.167],[.461,.18],[.462,.198],[.455,.233],[.438,.285]]],
   [[.778,.495],[.575,.683],[[.57,.658]]]
  ]
 ];
 const pinShort=[
  [['Arm retracts','收回摆臂'],['9 hoses flex','软管弯曲'],['3 plugs release','插头脱离']],
  [['Deck opening','平台开口'],['Fire spreads','火球铺开'],['Jets pull down','喷流回卷']],
  [['South plume','南侧蒸汽'],['Exhaust','尾焰'],['North plume','北侧蒸汽']],
  [['Climb','箭体爬升'],['Vapour ring','凝结环'],['Hot jets','高温喷流']],
  [['J-2 bells','喷管取景'],['Ring drops','级间环脱落'],['Atlantic','大西洋']]
 ];
 function crewPoint(r,[u,v]){
  const w=Math.max(r[2],r[3]*width16),h=w/width16;
  return [r[0]+r[2]/2+(u-.5)*w,r[1]+r[3]/2+(v-.5)*h]
 }
 function shotTarget(i,k,filmMix,frame){
  const [,still,track]=groupPins[i][k],f=clamp(frame/59)*(track.length-1);
  const a=Math.floor(f),b=Math.min(track.length-1,a+1);
  return still.map((v,n)=>mix(v,mix(track[a][n],track[b][n],f-a),filmMix))
 }
 // Grow one shared render out from the three work sites. All three masks
 // sample the same plate, including at their boundaries and occlusions.
 function jointReveal(i,r,q){
  const key='joint'+(i+1);
  if(q<=0)return;
  if(!frameImage(key).naturalWidth){overlay(q,()=>fit('take'+(i+1),r));return}
  if(q>=1){fit(key,r);return}
  c.save();c.beginPath();
  groupPins[i].forEach(([,anchor],k)=>{
   const [x,y]=crewPoint(r,anchor),d=Math.hypot(r[2],r[3])*ease(q,k*.04,1)*1.09;
   c.moveTo(x+d,y);c.arc(x,y,d,0,Math.PI*2)
  });
  c.clip();fit(key,r);c.restore()
 }
 const pinHits=[];
 function crewPins(i,r,age,filmMix=0,frame=0,detailMode=false){
  const [x,y,w,h]=r;
  const live=detailMode?1:1-ease(age,3.52,i===4?3.79:3.88);
  if(!live)return;
  const compact=sm&&!detailMode;
  const fs=compact?22:sm?23:detailMode?23:19.5,lh=fs+(sm?15:16),pad=sm?10:11;
  const g=sm?9:12,bullet=compact?6.5:detailMode?7.3:6.3;
  const pins=samples[i].map((id,k)=>{
   const [pos]=groupPins[i][k],col=teamColors[k],digits=String(id).padStart(2,'0');
   const text=sm?pinShort[i][k][zh()?1:0]:roleLabel(i,id,true);
   const show=detailMode?1:ease(age,.27+.087*k,.61+.087*k);
   const [px,py]=crewPoint(r,shotTarget(i,k,filmMix,frame));
   font(fs,'mono',560);const nw=c.measureText(digits).width;
   font(fs,'sans',550);
   const tw=Math.min(w*(compact?.316:.329),2*pad+nw+g+c.measureText(text).width);
   const tx=Math.min(x+w-tw-8,Math.max(x+8,x+w*pos[0]-tw/2)),ty=y+h*pos[1]-lh/2;
   const ax=Math.max(tx+pad,Math.min(tx+tw-pad,px)),ay=Math.max(ty,Math.min(ty+lh,py));
   const bx=ay>ty&&ay<ty+lh?(px<tx?tx:tx+tw):ax,by=ay>ty&&ay<ty+lh?ty+lh*.5:ay;
   return {k,col,digits,text,px,py,bx,by,tx,ty,tw,nw,show}
  });
  clip(r,()=>overlay(live,()=>{
   c.lineCap='round';
   for(const {k,col,px,py,bx,by,show} of pins)overlay(show,()=>{
    const u=1-(1-show)**2,ex=mix(px,bx,u),ey=mix(py,by,u);
    pathLine(px,py,ex,ey,'#04080bc9',4);pathLine(px,py,ex,ey,col,1.75);
    dot(px,py,bullet+1,'#081018e6');outer(px,py,bullet,col,2.1);dot(px,py,2.1,col);
    if(!detailMode){
     const q=ease(age,.37+.087*k,1.16+.087*k);
     overlay(.80*(1-q),()=>outer(px,py,bullet+17*q,col,1.6))
    }
   });
   for(const {k,col,digits,text,tx,ty,tw,nw,show} of pins)overlay(show,()=>{
    if(!detailMode&&show*live>.65)pinHits.push({i,k,r:[tx,ty,tw,lh]});
    c.beginPath();
    if(c.roundRect)c.roundRect(tx,ty,tw,lh,4);else c.rect(tx,ty,tw,lh);
    c.fillStyle='#050b11ec';c.fill();c.strokeStyle='#f6faff40';c.lineWidth=1;c.stroke();
    label(digits,tx+pad,ty+lh*.51,fs,col,'left','mono',560);
    label(text,tx+pad+nw+g,ty+lh*.51,fs,ink,'left','sans',550,tw-2*pad-nw-g)
   })
  }))
 }
 // What each of the fifteen selected packages adds to the shared base.
 const crewNotes=[
  [
   ['The steel truss and end platform turn on the pivot supplied by the scene lead.','在场景导演设定的转轴上装好钢桁架和端部平台，让整段摆臂一起转动。'],
   ['Nine hoses run from the fixed yoke to the moving plate. Each bends as the gap changes.','九根软管一端固定，另一端连着移动的接头板，随两端间距变化而弯曲。'],
   ['The builder modelled the faces and seals of the three plugs that travel with the coupling plate.','制作三枚插头的端面和密封圈，让它们随接头板一起从箭体脱开。']
  ],[
   ['The steel deck surrounds a lined opening that carries the exhaust down to the deflector.','搭建钢平台和导流口四周的衬板，为下方的发动机喷流留出通道。'],
   ['The ignition simulation spreads a fuel-rich fireball across the top of the deck.','模拟点火初期富燃料气体形成的火球，让它沿平台上方铺开。'],
   ['All five engine jets interact in one simulation from the nozzle exits down to the deflector.','把五股喷流放进同一次仿真，计算它们从喷口到导流板之间的相互作用。']
  ],[
   ['A low stream moves across the south ramp while four jets lift steam into the air.','一股蒸汽沿南侧坡道贴地铺开，另四股蒸汽错开向上翻卷。'],
   ['The builder shaped the white-hot exhaust of the five engines between the two plumes.','调整五台发动机尾焰的亮度和边缘，让高亮火柱从两侧蒸汽之间升起。'],
   ['The north plume has a low outflow and a warmer upper roll on the far side of the tower.','在塔架远侧模拟贴地扩散的气流和向上翻卷的暖色烟云。']
  ],[
   ['Hull details follow the rocket’s shared flight path and rotate with the vehicle.','把箭身细节绑定到火箭上，随箭体一起飞行、转动。'],
   ['Changes in pressure make droplets appear around the shoulder and disperse in the airflow.','用气压变化控制水滴的形成与消散，让凝结环短暂包住箭体肩部。'],
   ['The hot mixing layer follows the five engine outlets as the rocket changes attitude.','模拟五只发动机喷口后的高温气流，让喷流随火箭姿态一起转向。']
  ],[
   ['The two J-2 bells nearest the camera get extra detail on their rims and fittings.','细化离镜头最近的两只 J-2 喷管的边缘和紧固件，用它们框住画面。'],
   ['The ring and its internal ribs turn together as the interstage falls away.','搭建立体的级间环和内部肋条，让整圈结构在脱落时一起旋转。'],
   ['The builder mapped coastal features and currents onto the ocean visible through the ring.','把海岸线和洋流细节放到环心下方的大西洋表面。']
  ]
 ];
 // These are the original film ranges and the eight shared story marks from the
 // scene briefs. The five columns expand to equal working space after the handoff.
 const frames=[0,212,703,1054,1405,1827],pins=[6,423,634,985,1231,1477,1547,1687];
 const actionsEN=['Free the arm','Release the clamps','Clear the tower','Break Mach 1','Drop the ring'];
 const actionsZH=['收回摆臂','松开固定钳','飞越塔顶','突破音障','抛离级间环'];
 const boardRects=[];
 function openBoard(i,j,clicked){
  const match=clicked||boardRects.find(b=>b.i===i&&b.j===j)||boardRects.find(b=>b.i===i);
  if(!match)return false;
  if(match.proof)j=match.j;
  const from=detail?.shot?full:match.r;
  pause();detailTime=performance.now();
  detail={key:match.proof||boards[i][j],preview:!match.proof&&j===featured[i]-1?'plan'+(i+1):null,proof:match.proof,shot:true,scene:i,shotIndex:j,from:from.map((v,k)=>v/(k%2?H:W)),title:()=>lang(reelNames[i]+'   /   Shot ',reelZh[i]+'   /   镜头 ')+(j+1)+lang(' of ',' / ')+shots[i]};
  draw();return true
 }
 const atS=(a,b)=>ease(scaleTime,a,b);
 function scalingText(){
  if(scaleTime<7.72)return lang('How did the agents build this launch shot?','智能体是怎样做出这个发射镜头的？');
  if(scaleTime<9.28)return lang('One showrunner maps eight story beats to five scenes.','总导演把八个关键时刻分配到五场戏中。');
  if(scaleTime<12.15)return lang('Five leads get one brief each. They share a flight clock and a model library.','五位场景导演各领一份任务书，共用同一套模型和飞行时间轴。');
  if(scaleTime<15.33)return lang('The five leads plan 22 shots in parallel. These are their 3D blockouts.','五位场景导演并行设计了 22 个镜头。这里展示的是三维预演。');
  if(scaleTime<18.04)return reviewCaption();
  if(scaleTime<21.96)return lang('Five scene leads divide the work. Each dot is one of the 62 builders.','五位场景导演分配任务，每个蓝点对应一位搭建智能体。');
  if(scaleTime<23.22)return lang('14 of the 62 builders work on Liftoff. Select a part to inspect it.','62 位搭建智能体中，14 位负责升空。点选部件可以查看细节。');
  return lang('Follow three builders from each of the five scenes.','接下来，每场选三位搭建智能体，看它们如何协作。')
 }
 function pathLine(x1,y1,x2,y2,color,w=1){
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 function outer(x,y,r,col,lw=1.6){
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.strokeStyle=col;c.lineWidth=lw;c.stroke()
 }
 function flare(x,y,r,col,power){
  if(power<=0||r<1)return;
  const s=c.createRadialGradient(x,y,0,x,y,r);
  s.addColorStop(0,col);s.addColorStop(1,col+'00');
  overlay(power,()=>fill(x-r,y-r,r*2,r*2,s))
 }
 // Draw the fan as an advancing stroke, not a row of crossfades.
 function branch(x0,y0,x1,y1,u,opacity){
  if(!u||!opacity)return;
  const point=t=>[mix(x0,x1,t*t*(3-2*t)),mix(y0,y1,t*(1.65+t*(-1.95+1.30*t)))];
  const part=(a,b,col,thick)=>{
   c.beginPath();c.moveTo(...point(a));
   for(let k=1;k<=32;k++)c.lineTo(...point(mix(a,b,k/32)));
   c.strokeStyle=col;c.lineWidth=thick;c.stroke()
  };
  overlay(opacity,()=>{
   part(0,u,'#a6cd7f84',1.55);
   overlay(1-ease(u,.77,1),()=>{
    part(Math.max(0,u-.09),u,'#daf9b4',2.4);
    const [hx,hy]=point(u);flare(hx,hy,18,lime,.3);dot(hx,hy,3.5,ink)
   })
  })
 }
 function hierarchy(x,y,value,words,accent,k=1,cap=W*.27){
  c.save();c.translate(x,y);c.scale(k,k);
  const num=sm?58:70,fs=sm?23:29,space=sm?10:15;
  font(num,'sans',550);
  const count=accent===blue,nw=c.measureText(count?'88':String(value)).width;
  font(fs,'sans',500);const ww=Math.min(cap-nw-space,c.measureText(words).width);
  const left=-(nw+ww+space)/2;
  label(String(value),left+nw,0,num,accent,'right','sans',550);
  label(words,left+nw+space,4,fs,ink,'left','sans',490,ww+.1);c.restore()
 }
 function needle(x0,x1,y,p){
  if(!p)return;
  const x=mix(x0,x1,p);
  pathLine(x0,y,x,y,'#9dacb8',1.8);
  for(let sign of [-1,1])pathLine(x-9*p,y+7*sign*p,x,y,'#9dacb8',1.8)
 }
 // The cold reader worked from a five-shot plan. These are later artist
 // proofs, matched by source frame, followed by footage of the two edits.
 const reviewStart=seconds(15.04-advance),reviewAge=()=>elapsed-reviewStart,replayStart=8.05;
 const reviewProofs=[
  {shot:2,frame:31,from:[.761,.154],to:[.630,.159],z:1.012},
  {shot:5,frame:53,from:[.630,.702],to:[.629,.608],z:.948}
 ];
 const originalColor='#ffdf91';
 function reviewCaption(){
  const a=reviewAge();
  if(detail?.proof){
   const d=reviewProofs[Number(detail.shotIndex===4)],original=detail.proof.startsWith('crane');
   return lang('Shot 0'+d.shot+', frame '+d.frame+(original?' before reframing.':' after reframing.'),'镜头 0'+d.shot+' 第 '+d.frame+' 帧，'+(original?'修改前':'修改后')+'的取景。')
  }
  if(a<2.3)return lang('An independent agent reviews the five-shot plan without reading the original brief.','一位没读过原始提示词的智能体，独立评审升空这一场的五个分镜。');
  if(a<4.3)return lang('The reviewer asks for a clearer view of the yellow crane in both shots.','评审建议在两个镜头里突出同一台黄色吊车，方便观众判断火箭的高度。');
  if(a<replayStart)return lang('Two agents reframe the shots. Compare the same frame before (top) and after (bottom).','两位智能体调整取景。上下两排是同一帧修改前后的试片。');
  return lang('Watch the yellow crane. First the tip passes it, then the engines.','盯住黄色吊车顶。先是箭尖越过它，接着是发动机，整枚火箭都越过了塔顶。')
 }
 function revisedMark(r,a,small=false){
  if(a<=0)return;
  const [x,y,w,h]=r,step=sm?3.7:3,rad=small?Math.min(h*.26,sm?11:13):sm?15:14;
  overlay(a,()=>{
   box(r,lime,small?2.4:step);
   const cx=x+w-rad*1.5,cy=y+h-rad*1.5;
   dot(cx,cy,rad,lime);
   c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(cx-rad*.52,cy);c.lineTo(cx-rad*.17,cy+rad*.37);c.lineTo(cx+rad*.53,cy-rad*.37);c.lineWidth=rad*.21;c.strokeStyle=bg;c.stroke()
  })
 }
 // Track the tower roof in both source frames. A dashed outline marks where
 // it used to sit, while the live guide follows the revised framing.
 function editGuide(k,r,t,alpha){
  const d=reviewProofs[k],[x,y,w,h]=r;
  const x0=x+w*d.from[0],y0=y+h*d.from[1];
  const tx=x+w*mix(d.from[0],d.to[0],t),ty=y+h*mix(d.from[1],d.to[1],t);
  const lw=sm?2.8:2.2,sz=w*.031;
  overlay(alpha,()=>{
   c.shadowColor='#000a';c.shadowBlur=4;
   const col=t>.001?lime:originalColor;
   // Hold the old position in amber as the new view slides into place.
   overlay(ease(t,.22,.8),()=>{
    c.setLineDash([4,4]);
    box([x0-sz,y0-sz*.35,sz*2,sz*1.44],originalColor,lw*.8);
    c.setLineDash([]);
    const dx=k?sz*1.65:0,dy=k?0:sz*2.4;
    const ax=tx+dx,ay=ty+dy;
    c.lineCap='round';
    pathLine(x0+dx,y0+dy,ax,ay,lime,lw);
    for(const s of [-1,1])pathLine(ax,ay,ax+(k?s:1)*sz*.48,ay+(k?1:s)*sz*.48,lime,lw)
   });
   const b=[tx-sz,ty-sz*.35,sz*2,sz*1.44];
   box(b,col,lw);
   if(t>0&&t<.95){
    const n=lw*2;
    for(const i of [0,1])for(const j of [0,1])fill(b[0]+b[2]*i-n/2,b[1]+b[3]*j-n/2,n,n,lime)
   }
  })
 }
 // The two proofs are registered to the same crane. During the move, fill
 // newly exposed edges from the later proof rather than stretching a still.
 function reframeProof(k,r,a,t){
  const [x,y,w,h]=r,d=reviewProofs[k];
  const old='crane'+d.shot,final='reframe'+d.shot;
  const hx=x+w*mix(d.from[0],d.to[0],t),hy=y+h*mix(d.from[1],d.to[1],t);
  const playTime=a-replayStart;
  const canPlay=arrived(clearance,1)&&Math.abs(clearance.currentTime-Math.max(0,Math.min(87/24,playTime)))<.28;
  const replay=canPlay?ease(a,7.92,8.24)*(1-ease(a,11.36,11.87)):0;
  clip(r,()=>{
   const plate=(key,xy,z)=>fit(key,[hx-xy[0]*w*z,hy-xy[1]*h*z,w*z,h*z]);
   const z=mix(1,d.z,t);
   if(t===0)fit(old,r);
   else if(t===1)fit(final,r);
   else{
    // Cover the narrow overscan margins during the move.
    fit(final,r);
    plate(old,d.from,z);
    const edge=k===0?[hx+(1-d.from[0])*w*z-1,y,w,h]:[x,hy+(1-d.from[1])*h*z-1,w,h];
    clip(edge,()=>plate(final,d.to,z/d.z));
    overlay(ease(t,.55,1),()=>plate(final,d.to,z/d.z))
   }
   const guide=ease(a,2.04+k*.46,2.43+k*.46)*(1-ease(a,7.54,7.94));
   editGuide(k,r,t,guide);
   if(replay>0){
    const vw=clearance.videoWidth/2,vh=clearance.videoHeight;
    overlay(replay,()=>c.drawImage(clearance,k*vw,0,vw,vh,...r));
    const frame=clearance.currentTime*24,age=frame-(k?49:30);
    const show=ease(age,-17,-8)*(1-ease(age,6,14));
    if(show>0)overlay(show*replay,()=>{
     const [tx,ty]=k?[.605+.0011*age,.546+.00365*age]:[.63,.159];
     c.lineCap='round';c.shadowColor='#0008';c.shadowBlur=5;
     pathLine(x+w*(k?.32:.384),y+h*ty,x+w*(tx+.045),y+h*ty,lime,sm?2.8:2);
    })
   }

   overlay(1-ease(a,1.04,1.64),()=>fit('board3'+d.shot,r))
  });
  return a<1.34?null:t>=.5?final:old
 }
 function drawReview(shots,match){
  const a=reviewAge(),text=ease(a,.51,1.1)*(1-ease(a,11.35,11.95));
  const w=W*(sm?.484:.478),h=w/width16,mid=W/2,by=(H-h)*.5-(sm?4:3);
  const compare=ease(a,3.78,4.57)*(1-ease(a,7.46,8.10));
  const phase=a<2.3?0:a<4.18?1:a<replayStart?2:3;
  const inkIn=1-Math.max(...[2.3,4.18,replayStart].map(m=>1-ease(Math.abs(a-m),0,.18)));
  const color=phase===1?originalColor:lime;
  const names=[['STORYBOARD REVIEW','分镜评审'],['TEST FRAMES    /    BEFORE','试片示意    /    修改前'],['REFRAMING','修改取景'],['REVISED SHOTS','修改后回放']];
  const titles=[['When does the rocket clear the tower?','整枚火箭何时越过塔顶？'],['Make the yellow crane easier to see','让观众看清塔顶的黄色吊车'],['Reframing shots 02 and 05','调整镜头 02 和 05 的构图'],['First the tip, then the engines','先是箭尖，再是发动机']];
  const notes=[
   [['Watch the tip','看箭尖'],['Watch the engines','看发动机喷口']],
   [['The crane sits too far right','吊车偏右'],['The crane sits too low','吊车偏低']],
   [['Shift the pair left','箭尖和吊车一起左移'],['Leave more room below','塔顶下方多留空间']],
   [['Tip clear','箭尖已越过吊车顶'],['Engines clear','发动机已越过吊车顶']]
  ];
  overlay(match,()=>fill(...full,'#03070c'));
  for(const shot of shots){
   const k=Number(shot.j===4),d=reviewProofs[k],cx=mid+(k?1:-1)*(w*.5+5);
   const t=ease(a,4.36+k*1.07,5.53+k*1.07);
   const expanded=[cx-w/2,by,w,h];
   const ew=Math.min(w-8,H*.395*width16),eh=ew/width16,ex=cx-ew/2;
   const r=rect(shot.r,rect(expanded,[ex,H*.505,ew,eh],compare),match);
   const proof=reframeProof(k,r,a,t);
   if(match>.62)boardRects.push({r,i:2,j:shot.j,proof});
   overlay(ease(compare,.15,.86),()=>{
    const prev=rect(expanded,[ex,H*.485-eh,ew,eh],compare);
    if(compare>.74)boardRects.push({r:prev,i:2,j:shot.j,proof:'crane'+d.shot});
    // Slide the reference out from behind the active edit without doubling
    // either silhouette as the two rows separate or fold back together.
    clip([0,0,W,r[1]-H*.017*compare],()=>{
     fit('crane'+d.shot,prev);
     editGuide(k,prev,0,1);
     box(prev,originalColor,sm?2.5:2);
     idTag(lang('BEFORE','修改前'),prev[0]+6,prev[1]+prev[3]-(sm?47:43),originalColor,'left',sm?23:18)
    });
    if(t<.95)box(r,blue,3);
    idTag(t>=.95?lang('AFTER','修改后'):t>0?lang('EDITING','调整中'):lang('ORIGINAL','原取景'),r[0]+6,r[1]+r[3]-(sm?47:43),t>=.95?lime:blue,'left',sm?23:18);
    const shotName=lang('SHOT 0','镜头 0')+d.shot+lang('   /   FRAME ','   /   第 ')+d.frame+lang('',' 帧');
    label(shotName,cx,(H*.485-eh)/2,sm?25:20,ink,'center','mono',530,w-8);
    label(lang(...notes[2][k]),cx,(H*1.505+eh)/2,sm?27:26,ink,'center','sans',530,w-10);
   });
   const stamped=Math.max(compare*ease(t,.946,1),ease(a,11.48,11.9));
   revisedMark(r,stamped,match<.4);
   overlay(text*(1-ease(compare,.04,.35)),()=>{
    label(lang('SHOT 0','镜头 0')+d.shot,cx,by+h+(sm?38:37),sm?24:19,color,'center','mono',525);
    const age=(clearance.readyState>=2?clearance.currentTime:a-replayStart)*24-(k?49:30);
    const line=phase!==3?notes[phase][k]:age<1?(k?['Watch the engines','看发动机喷口']:['Watch the tip','看箭尖']):notes[3][k];
    overlay(inkIn,()=>label(lang(...line),cx,by+h+(sm?82:78),sm?28:27,ink,'center','sans',495,w-14))
   })
  }
  overlay(text*inkIn*(1-ease(compare,.04,.35)),()=>{
   label(lang(...names[phase]),mid,by-(sm?82:107),sm?24:19,color,'center','mono',540,W*.92);
   label(lang(...titles[phase]),mid,by-(sm?40:52),sm?36:42,ink,'center','serif',485,W*.93)
  })
 }

 function drawScale(){
  boardRects.length=lensHits.length=0;
  const e=scaleTime,mid=W*.5,g=sm?5:8,col=(W-4*g)/5,
   fade=atS(6.35,7.22),rise=atS(7.92,9.68),read=atS(11.72,13.18),
   match=atS(15.04,15.95)*(1-atS(17.34,18.25)),fold=atS(17.79,18.94),
   team=atS(17.88,19.33),out=atS(23.62,25.29),exit=1-atS(23.73,24.76);
  const sheet=read*(1-fold);
  const cx=i=>col/2+(col+g)*i, filmX=f=>W*(.043+.914*f/1827);
  const xRoot=mid,yRoot=mix(.5,.215,rise)*H-(sm?35:43)*sheet;
  const startY=mix(.675,.388,rise)*H-50*sheet;

  const first=atS(6.68,7.6), bar=atS(6.98,8.08);
  if(fade<1)brief();
  overlay(fade,()=>{
   fill(...full,bg);
   overlay((.24-.18*rise)*(1-out),()=>openShot(elapsed,1.027+.04*rise));
   const wash=c.createLinearGradient(0,0,0,H);
   wash.addColorStop(0,'#04102132');wash.addColorStop(.53,'#010a110c');wash.addColorStop(1,'#05080de3');
   fill(...full,wash);
  });
  const separate=atS(8.48,10.14);
  const yTitle=H*.091;
  const Xs=run.builders.map((_,i)=>mix(filmX((frames[i]+frames[i+1])*.5),cx(i),separate));
  const leadY=startY-5;
  const head2=atS(8.8,9.84),head3=atS(19.04,19.62);

  const batch=atS(12.24,13.45)*(1-atS(14.92,15.43));
  const leads=run.builders.map((_,i)=>atS(8.2+.145*Math.abs(i-2)+i*.04,9.58+.145*Math.abs(i-2)+i*.04));
  // Highlight three assignments in each scene. Preserve each worker's
  // identity through the handoff to the moving shot and the 14 package images.
  const delays=[.054,.158,.218,.112,0],cue=i=>18.23+delays[i];
  const focus=atS(21.36,21.94)*(1-atS(23.2,23.74));
  const showTeam=atS(23.12,23.6)*(1-atS(24.32,24.98));
  const particleSets=run.builders.map((n,i)=>Array.from({length:n},(_,j)=>{
   const rank=samples[i].indexOf(j+1),chosen=rank>=0;
   const pass=j-samples[i].filter(id=>id<=j).length;
   const first=Math.ceil(n/2),row=Number(j>=first),cell=row?j-first:j;
   const lane=cell-((row?n-first:first)-1)/2;
   const begin=cue(i)+(chosen?.39+.19*rank:1.2+pass*.06);
   const age=(e-begin)/(.68+.023*Math.abs(lane)+.04*row);
   return {lane,row,j,chosen,age,p:clamp(age)};
  }));
  const counts=run.builders;
  const sum=counts.reduce((a,b)=>a+b,0);
  overlay(exit,()=>{
   // The timeline starts in true screen time, then stretches into five work areas.
   overlay(bar*(1-atS(8.55,9.9)),()=>{
    const l=filmX(0),r=filmX(1827),y=startY;
    clip([mid-(mid-l)*bar,y-79,(r-l)*bar,160],()=>{
     for(let i=0;i<5;i++){
      const dx=filmX(frames[i]),dx1=filmX(frames[i+1]),off=i*2-4;
      pathLine(dx+3,y,dx1-3,y,'#b8c9dc9c',2);
      for(let f=frames[i]+8;f<frames[i+1]-2;f+=12){
       const big=(f-frames[i]-8)%48===0;
       pathLine(filmX(f),y+7,filmX(f),y+(big?17:10),'#8196a886')
      }
      overlay(atS(7.3,8.13)*(1-atS(8.55,9.13)),()=>{
       label('0'+(i+1),(dx+dx1)/2,y+40,sm?21:18,muted,'center','mono');
       pathLine(dx,y-13,dx,y+14,'#8597a4',1.4);
      })
     }
     pins.forEach((f,i)=>{
      const pulse=clamp((e-7.25-.12*i)/.52);
      const x=filmX(f),s=smooth(pulse);
      if(!s)return;
      pathLine(x,y-16*s,x,y,lime,1.4);dot(x,y-16*s,4*s,lime);
      outer(x,y-16*s,13*s,'rgba(185,231,105,'+(.65*(1-s))+')')
     })
    });
    overlay(atS(7.38,7.99)*(1-atS(8.56,9.1)),()=>label(lang('8 STORY BEATS    /    5 SCENE BRIEFS','8 个关键时刻    /    5 份分场任务书'),mid,y+91,sm?23:18,lime,'center','mono',500))
   });
   overlay(first,()=>{
    const x=mix(mid,mix(.295,.174,team)*W,rise),y=mix(.367*H,yTitle,rise);
    hierarchy(x,y+12*(1-first),1,lang('Showrunner','总导演'),lime,mix(1.45,1,rise));
   });
   needle(mix(.448,.323,team)*W,mix(.557,.38,team)*W,yTitle,atS(8.61,9.52));
   overlay(head2,()=>hierarchy(mix(.705,.5,team)*W,yTitle+10*(1-head2),5,lang('Scene Leads','场景导演'),ink));
   needle(.643*W,.707*W,yTitle,atS(17.98,18.98));
   overlay(head3,()=>{
    // Show the recorded total, not a live concurrency counter.
    const beat=atS(20.86,21)*(1-atS(21,21.4));
    hierarchy(.842*W,yTitle+12*(1-head3),sum,lang('Builders','搭建智能体'),blue,1+.09*beat);
   });
   for(let i=0;i<5;i++)branch(xRoot,yRoot,Xs[i],leadY,leads[i],i===2?1:1-.5*focus);
   overlay(focus,()=>pathLine(mid,yRoot+15,mid,leadY-14,lime,2.2));
   // One signal splits to the five leads before their crews appear.
   const call=clamp((e-17.78)/.7);
   if(call>0&&call<1)overlay(1-call,()=>outer(mid,yRoot,14+34*call,lime,2.2));
   for(let i=0;i<5;i++){
    const u=atS(cue(i)-.42,cue(i)+.12);
    branch(xRoot,yRoot,Xs[i],leadY,u,1-atS(cue(i)+.1,cue(i)+.6));
    if(u>0&&u<1)flare(mix(xRoot,Xs[i],u*u*(3-2*u)),mix(yRoot,leadY,u*(1.65+u*(1.3*u-1.95))),32,lime,.65*Math.sin(Math.PI*u))
   }
   overlay(first,()=>{
    flare(mid,yRoot,39,lime,.11+.13*(1-rise));outer(mid,yRoot,14,lime,1.5);dot(mid,yRoot,7,lime)
   })
  });
  const subframes=[],review=[];
  const look=atS(9.45,10.35),windowY=.139*H,windowH=.65*H,
        shift=atS(23.91,25.27);

  for(let i=0;i<5;i++){
   const offset=.105*Math.abs(i-2)+.035*i, bright=atS(9.26+offset,10.08+offset),
     f=featured[i]-1,center=Xs[i],nx=cx(i),n=run.builders[i],cy=leadY;
   if(!bright)continue;
   overlay(bright*exit,()=>{
    outer(center,cy,10+19*(1-bright),'rgba(250,255,255,'+(.78*(1-bright))+')',1.7);
    dot(center,cy,7.5,ink);
    label(lang(reelNames[i],reelZh[i]),center,cy+(sm?32:35),sm?24:26,ink,'center','sans',550,col*.94)
   });
   const x=nx-col*.5,half=(col-(sm?11:16))*.5,dy=sm?6:7,gw=half,gh=gw/width16;
   const heroH=col/width16+(sm?24:17),heroY=cy+(sm?58:64);
   const landing=[x,windowY,col,windowH],hero=[x+3,heroY,col-6,heroH];
   const start=[center-col*.12,cy+60,col*.24,3],mask=rect(start,hero,bright);
   const tile=j=>[x+5+(j%2)*(gw+col-2*gw-10),H*.465+Math.floor(j/2)*(gh+dy),gw,gh];
   const shrink=atS(11.63+offset,12.75+offset),returning=atS(17.73+offset*.5,18.92+offset*.5);
   const prime=rect(rect(rect(mask,tile(f),shrink),hero,returning),landing,shift);
   const appear=atS(9.96+offset,10.62+offset)*(1-atS(11.45,12.03));
   overlay(appear,()=>{
    label(lang(actionsEN[i],actionsZH[i]),nx,heroY+heroH+34,sm?20:22,muted,'center','sans',445,col*.95);
    label('F'+String(frames[i]+1).padStart(4,'0')+'–'+String(frames[i+1]).padStart(4,'0'),nx,heroY+heroH+68,sm?19:17,'#90a0ae','center','mono',450,col*.93)
   });
   const shotText=atS(11.85+offset,12.53+offset)*(1-atS(17.84,18.62));
   overlay(shotText,()=>{
    const no=shots[i];
    label(lang(no+' shots',no+' 个镜头'),nx,cy+(sm?64:70),sm?21:19,lime,'center','mono',510,col*.9)
   });
   for(let j=0;j<shots[i];j++){
    const delay=(j< f?j:j-1)*.125+offset;
    const fan=atS(11.85+delay,12.71+delay)*(1-atS(17.54+delay*.34,18.42+delay*.34));
    if(j!==f&&fan<=0)continue;
    const d=tile(j);
    const r=j===f?prime:rect([nx-gw/2,cy+71,gw,.1],d,fan);
    const src=j===f?'plan'+(i+1):boards[i][j];
    const a=j===f?bright:fan;
    let shot={i,j,r,a,src};
    if(i===2&&(j===1||j===4))review.push(shot);
    if(j===f)subframes.push(shot);else subframes.unshift(shot)
   }

  }
  for(const {i,j,r,a,src} of subframes){
   if(match===1&&i===2&&(j===1||j===4))continue;
   overlay(a,()=>{
    const revised=i===2&&(j===1||j===4)&&reviewAge()>=11.56;
    fit(revised?'reframe'+(j+1):src,r);
    if(revised)revisedMark(r,1,true);
    if(i!==2)overlay(.66*focus,()=>fill(...r,bg));else overlay(focus,()=>box(r,lime,2.6));
    if(shift>0){
     const [x,y,w,h]=r;
     overlay(shift,()=>{
      tint(r,.43,.82);
      label('0'+(i+1),x+14,y+30,sm?20:17,ink,'left','mono',530,w*.74);
      label(lang(reelNames[i],reelZh[i]),x+w*.5,y+h-35,sm?23:25,ink,'center','sans',540,w*.9)
     })
    }
   });
   if(a>.56&&match<.18)boardRects.push({r,i,j,proof:i===2&&(j===1||j===4)&&reviewAge()>=11.56?'reframe'+(j+1):null})
  }
  overlay(batch,()=>{
   label(lang('22 shot blockouts','22 个镜头的粗模预演'),mid,H*.877,sm?31:36,ink,'center','serif',470);
   label(lang('SELECT A FRAME TO ENLARGE','点选分镜可放大查看'),mid,H*.951,sm?19:16,muted,'center','mono')
  });
  if(match>0)drawReview(review,match);
  drawWorkers(particleSets,cx,leadY,shift,col,cue,focus,showTeam,counts);
  overlay(atS(24.47,25.24),()=>title(lang('Five scenes in parallel','五场并行搭建'),lang('62 BUILDERS','62 位搭建智能体')));
 }
 // Where the 14 Liftoff parts sit in the blockout of shot 4, in taskEN order.
 // Normalized to the 16:9 source, so crewPoint follows the crop.
 const partSpots=[
  [.34,.94],[.5,.82],[.522,.6],[.522,.37],[.505,.48],[.47,.3],[.463,.55],
  [.47,.585],[.47,.66],[.485,.77],[.512,.43],[.25,.68],[.75,.68],[.456,.46]
 ];
 const lensHits=[];
 function wire(tone,w){c.strokeStyle=tone;c.lineWidth=w;c.stroke()}
 // Grow one builder's line to u. The bead travels at the returned head.
 function strand(x0,y0,x1,y1,u){
  const to=(a,b)=>[mix(a[0],b[0],u),mix(a[1],b[1],u)];
  const b=[x0,mix(y0,y1,.5)],d=[x1,mix(y0,y1,.12)];
  const p=to([x0,y0],b),q=to(b,d),r=to(p,q),head=to(r,to(q,to(d,[x1,y1])));
  c.moveTo(x0,y0);c.bezierCurveTo(...p,...r,...head);
  return head
 }
 // A Liftoff bead opens on the finished part of its builder.
 function partLens(j,x,y,r,q,hot,space){
  const tone=crewColor(j+1),all=sheet();
  overlay(ease(q,.12,.6),()=>{
   flare(x,y,r*2.1,tone,.42*hot);
   c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();
   fill(x-r,y-r,2*r,2*r,'#0a1622');
   if(all.naturalWidth)drawFinished(c,all,j,[x-1.44*r,y-r,2.88*r,2*r]);else waiting.add(all);
   c.restore();
   outer(x,y,r,tone,1.5+1.5*hot)
  });
  overlay(ease(q,.6,1),()=>{
   const w=sm?32:28,h=sm?22:19;
   fill(x-w/2,y-r-h/2,w,h,tone);
   label(String(j+1).padStart(2,'0'),x,y-r+1,sm?19:16,bg,'center','mono',640);
   label(lang(taskEN[j],taskZH[j]),x,y+r+(sm?13:14),sm?19:17,hot>.4?ink:muted,'center','sans',530,space)
  });
  if(q>.9)lensHits.push({i:j,x,y,r})
 }
 function drawWorkers(teams,cx,leadY,shift,col,cue,focus,showTeam,counts){
  const pitch=mix(sm?18:27,sm?15:19,shift),bow=(sm?2:3.3)*(1-shift);
  const gate=leadY+(sm?58:64),floor=gate+col/width16+(sm?24:17);
  const baseline=mix(floor+(sm?60:68),H*.789+35,shift);
  const size=mix(sm?6.8:8.2,sm?5:5.6,shift),alive=1-atS(23.76,24.45);
  // In focus, the 14 open in two offset rows, so each line has its own way down.
  const room=H-floor,lens=Math.max(6,Math.min(sm?28:34,room*.165)),step=W*.133;
  const rows=[floor+room*(sm?.295:.315),floor+room*(sm?.73:.69)],comb=rows[0]-lens;
  for(let i=0;i<5;i++){
   const x=cx(i),when=cue(i),light=atS(when,when+.66);
   if(!light)continue;
   const team=teams[i],star=i===2,frame=[x-col*.5+3,gate,col-6,floor-gate];
   const done=team.reduce((a,b)=>a+ease(b.p,.6,1),0)/team.length;
   // Meanwhile the other four crews wait inside their own scenes.
   const dock=star?0:focus,up=dock*((gate+floor)*.5-baseline-18),strength=1-.22*dock;
   overlay(light*alive*strength,()=>{
    // A lead's ring closes as its crew fills.
    const ring=tone=>{c.beginPath();c.arc(x,leadY,13,-Math.PI/2,Math.PI*(2*done-.5));wire(tone,2.4)};
    outer(x,leadY,13,'#69b6e63d',1.5);ring(blue);
    if(star)overlay(focus,()=>ring(lime));
    flare(x,leadY,27,blue,.42*(1-done));
    const hw=col*.5-3,ht=floor-gate,way=hw*2+ht,trace=atS(when,when+.55);
    for(const sign of [1,-1]){
     c.save();c.beginPath();
     c.moveTo(x,gate);c.lineTo(x+hw*sign,gate);c.lineTo(x+hw*sign,floor);c.lineTo(x,floor);
     c.setLineDash([way*trace,way+1]);c.globalAlpha*=.9-.77*atS(when+.52,when+.99);
     wire('#8ad1f5',2.2);c.restore();
     if(trace>0&&trace<1){
      const l=way*trace,ex=x+sign*Math.min(hw,l,way-l),ey=gate+Math.min(ht,Math.max(0,l-hw));
      flare(ex,ey,17,blue,.75);dot(ex,ey,2.8,ink)
     }
    }
    overlay(trace*(1-dock),()=>{
     flare(x,floor,24,blue,.5*(1-done));dot(x,floor,3.6,blue);
     if(star)overlay(focus,()=>{flare(x,floor,34,lime,.5);dot(x,floor,4.6,lime)})
    })
   });
   if(star)overlay(focus,()=>idTag(String(team.length),frame[0]+7,gate+7,lime,'left',sm?24:32));
   const beads=team.filter(b=>b.p>0).map(({lane,row,j,p,age,chosen})=>{
    const slot=lane+row*.5-.25,far=Math.abs(slot),tone=crewColor(j+1);
    const q=star?atS(21.36+.045*far,21.86+.045*far)*(1-atS(23.3-.03*far,23.74-.03*far)):0;
    const tick=scaleTime-21.76-.06*j,hot=q*ease(tick,0,.1)*(1-ease(tick,.5,.95));
    const hx=x+mix(lane*(1+.12*row),j%7-3,shift)*pitch;
    const hy=baseline+mix(row,Math.floor(j/7),shift)*pitch-bow*lane*lane+up;
    const tx=mix(hx,x+slot*step,q),ty=mix(hy,rows[row],q);
    c.beginPath();
    const head=strand(x,floor,tx,mix(ty,comb,q),1-(1-p)**3);
    if(q)c.lineTo(tx,ty);
    overlay(alive*(1-dock)*(1-q)*mix(.95,.5,ease(p,.6,1)),()=>wire('#7cc4ee',1.4));
    overlay(q*(.5+.5*hot),()=>wire(tone,1.4+hot));
    if(q){
     // The line goes on to that part in the shot. A light runs up it, 01 to 14.
     const sent=clamp(tick/.28),turn=row*.3,hit=hot*ease(tick,.24,.36),echo=clamp((tick-.28)/.5);
     const [sx,sy]=crewPoint(frame,partSpots[j]);
     c.beginPath();strand(x,floor,sx,sy,q);
     overlay(q*(.2+.8*hit),()=>wire(tone,1+.7*hit));
     overlay(ease(q,.7,1),()=>{
      dot(sx,sy,2.2+1.5*hit,'#050b12a8');dot(sx,sy,1.3+1.4*hit,tone);
      if(echo>0&&echo<1)overlay(1-echo,()=>outer(sx,sy,3+14*echo,tone,1.6));
      if(sent>0&&sent<1){
       c.beginPath();
       const [lx,ly]=sent<turn?[tx,mix(ty-lens,comb,sent/turn)]:strand(x,floor,tx,comb,(1-sent)/(1-turn));
       flare(lx,ly,15,tone,.8);dot(lx,ly,2.5,ink)
      }
     })
    }
    return {j,p,q,hot,age,chosen,at:q?[tx,ty]:head}
   });
   for(const {j,p,q,hot,age,chosen,at:[bx,by]} of beads){
    const r=size*ease(p,0,.24),flash=ease(p,.67,.89)*(1-ease(p,.89,1)),echo=clamp((age-.84)/.75);
    overlay(strength,()=>{
     if(p<1)flare(bx,by,23,blue,.6*Math.sin(p*Math.PI));
     overlay(.2*(1-shift)*(1-q),()=>dot(bx,by,r*1.85,blue));
     dot(bx,by,mix(r,lens,q),blue);
     overlay((1-shift)*(1-q),()=>dot(bx,by,r*.42,'#e6f6ff'));
     overlay(flash,()=>dot(bx,by,r,ink));
     if(echo>0&&echo<1)overlay(.8*(1-echo),()=>outer(bx,by,r+15*echo,blue,1.6));
     if(chosen)overlay(showTeam*(1-q),()=>{dot(bx,by,r,lime);outer(bx,by,r+4.4,lime,1.5)})
    });
    if(q)partLens(j,bx,by,mix(r,lens,q),q,hot,step-8)
   }
   const n=counts[i];
   if(!n)continue;
   const textY=mix(baseline+pitch+(sm?36:38),H-25,shift)+up,fs=sm?22:19;
   overlay(strength*atS(when+1.02,when+1.28)*(star?1-focus:1),()=>{
    overlay(1-shift,()=>label(sm?String(n):lang(n+(n===1?' builder':' builders'),n+' 位'),x,textY,fs,blue,'center','mono',530,col*.96));
    overlay(shift,()=>label(String(n),x,textY,fs,muted,'center','mono',500))
   })
  }
 }
 function director(){
  crewRects.length=0;pinHits.length=0;
  const ix=sceneNo(),age=stepTime(),boxes=plateBounds(),inOut=cu(9.35,10)*(1-cu(28.86,29.5));
  const tail=cu(28.76,29.50);
  const initial=1-inOut;
  overlay(initial,()=>title(lang('Five scenes in parallel','五场并行搭建'),lang('62 BUILDERS','62 位搭建智能体')));
  for(let i=0;i<5;i++){
   const r=boxes[i],[x,y,w,h]=r,focus=ease(w,W*.27,W*.55);
   const a=clock-9.5-i*4;
   const plan='plan'+(i+1),take='take'+(i+1);
   const aperture=clamp((a-.31)/.78),playback=ease(a,1.5,1.72);
   const movieOK=i===ix&&reel.readyState>=2&&!(reel.seeking&&Math.floor(reel._held/2.5+.004)!==i)&&Math.abs(reel.currentTime-i*2.5-Math.min(2.48,Math.max(0,age-1.5)))<.32;
   clip(r,()=>{
    fit(plan,r);
    if(aperture>0&&playback<1)jointReveal(i,r,aperture);
    if(playback>0)overlay(playback,()=>fit(movieOK?reel:take,r));
    if(tail>0)overlay(tail,()=>fit(plan,r));
    overlay(inOut*(1-focus),()=>fill(...r,'rgba(4,7,11,.46)'));
    if(focus>.8&&i===ix){
     const f=movieOK?Math.max(0,Math.min(59,(reel.currentTime-i*2.5)*24)):34;
     overlay(focus*(1-tail),()=>crewPins(i,r,a,playback,f))
    }
    overlay(1-focus,()=>{
     tint(r,.43,.82);
     label('0'+(i+1),x+Math.min(14,w*.2),y+30,sm?20:17,ink,'left','mono',530,w*.74);
     if(w>W*.135)overlay(ease(w,W*.135,W*.18),()=>label(lang(reelNames[i],reelZh[i]),x+w*.5,y+h-35,sm?23:25,ink,'center','sans',540,w*.9));
     if(i===2)overlay(tail,()=>box(r,lime,3))
    });
    overlay(focus,()=>{
     if(a>1.8&&a<3.98){
      const u=clamp((a-1.5)/2.46);
      fill(x,y+h-3,w*u,3,lime)
     }
    })
   });
   const n=run.builders[i],center=x+w/2,spread=inOut*focus,base=sm?15:19;
   const mini=Math.min(1,w/(7.5*base));
   const local=mix(center,x+base*3.74,spread),cy=y+h+35;
   for(let j=0;j<n;j++){
    const xx=local+(j%7-3)*base*mini,yy=cy+Math.floor(j/7)*base*mini;
    const rank=samples[i].indexOf(j+1),on=rank>=0&&spread>.82&&a>.1+rank*.1;
    dot(xx,yy,(sm?5:5.6)*mini,(on?teamColors[rank]:(i===ix||initial>.96)?blue:'#507493'));
    if(on){
     const u=clamp((a-.12-rank*.10)/1.12);
     c.beginPath();c.arc(xx,yy,(7.6+6*u)*mini,0,Math.PI*2);c.lineWidth=1.3;c.strokeStyle=teamColors[rank];overlay(.94*(1-u),()=>c.stroke())
    }
   }
   label(String(n),local,H-25,sm?22:19,focus>.5?ink:muted,'center','mono',500);
   if(i===ix)crewRow(i,r,a,spread);
  }
  overlay(inOut,()=>{
   const f=sm?24:27;
   label('0'+(ix+1),21,39,sm?23:21,lime,'left','mono');
   label(lang(reelNames[ix],reelZh[ix]),sm?65:70,38,sm?30:32,ink,'left','sans',550,W*.41);
   const mode=age<.43?lang('PREVIS','预演'):age<1.65?lang('COMBINED PARTS','协作重建'):lang('SHOT EXAMPLE','效果示例');
   const left=sm?65:70; font(sm?30:32,'sans',550);
   const pos=left+c.measureText(lang(reelNames[ix],reelZh[ix])).width+21;
   const room=W*.535-pos;
   if(room>58){
    pathLine(pos,28,pos,49,'#56606a',1.2);
    label(mode,pos+16,40,sm?20:17,age<1.65?lime:ink,'left','mono',510,room-12)
   }
   const note=lang(run.builders[ix]+' BUILDERS  /  '+shots[ix]+' SHOTS',run.builders[ix]+' 位搭建智能体  /  '+shots[ix]+' 个镜头');
   label(note,W-21,40,sm?22:18,muted,'right','mono',490,W*.48)
  })
 }
 function openGroup(scene){
  const r=plateBounds()[scene];
  pause();detailTime=performance.now();
  const key='joint'+(scene+1);
  const preview=images[key]?.naturalWidth?key:images['take'+(scene+1)]?.naturalWidth?'take'+(scene+1):'plan'+(scene+1);
  detail={group:scene,key,preview,from:(detail?full:r).map((v,i)=>v/(i%2?H:W)),
   title:()=>lang(reelNames[scene]+'   /   Three builders',reelZh[scene]+'   /   三位智能体的合成预览'),
   note:()=>collaborations[scene][zh()?1:0]+lang(' Select the picture to return.',' 点画面返回。')};
  draw();return true
 }
 function openCrew(scene,k,r=full){
  const id=samples[scene][k],key=crewViews[scene][k];
  pause();detailTime=performance.now();
  detail={key,scene,worker:k,from:(detail?full:r).map((v,i)=>v/(i%2?H:W)),
   title:()=>workerName(id)+'   /   '+roleLabel(scene,id),
   note:()=>crewNotes[scene][k][zh()?1:0]};
  draw();return true
 }
 let theater,warmQueued=false,warmScheduled=false,partsScheduled=false;
 const partsAt=introEnd+12;
 function canPrepare(){
  return ready&&inView&&!detail&&!openingWide&&elapsed>=partsAt&&elapsed<selectAt&&
   (playing||elapsed>=buildAt)&&document.readyState==='complete'
 }
 function nearBuild(){
  return canPrepare()&&elapsed>=buildAt-23&&!footageFirst(12)&&
   window.launchTheater.buffered(reel)&&window.launchTheater.buffered(orbit)
 }
 function partSlots(){
  if(!canPrepare()||!window.launchTheater.buffered(steam)||footageFirst(12))return 0;
  // Give each new reel its connection and an initial buffer before issuing
  // another model request. The assembly footage and 14 strips start at -9s.
  const fed=window.launchTheater.fed;
  if(elapsed>=buildAt-9){
   return elapsed>=buildAt&&nextCloseup===parts.length&&!loadingCloseups&&fed(orbit)?1:0
  }
  if(elapsed>=scaleEnd-5.6)return elapsed>=scaleEnd-5&&fed(reel)?2:0;
  const replay=reviewAge()-replayStart;
  if(replay>=-5.6&&replay<=4.4&&!(replay>=-5&&fed(clearance)))return 0;
  return 2
 }
 function player(){
  if(!theater)theater=window.launchTheater({
   root,lang,reduced:()=>rm.matches,inline:orbit,duration:orbitLength,tracks,partFrame,partPreview,nearBuild,
   partSlots,
   names:taskEN.map((en,j)=>[en,taskZH[j]]),
   finish:(at,go)=>{partsScheduled=warmScheduled=false;goto(orbitAt+at,go)}
  });
  return theater
 }
 // Parts start during Scenes. The independent world renderer keeps its
 // later start so the opening never competes with a WebGL context.
 function planBuild(){
  if(warmQueued||warmScheduled||partsScheduled&&elapsed<buildAt-23||
     !canPrepare()||!window.launchTheater.canWarm())return;
  warmQueued=true;
  window.launchTheater.idle().then(()=>{
   warmQueued=false;
   if(!canPrepare()||covered()||!window.launchTheater.canWarm())return;
   if(!partsScheduled){partsScheduled=true;player().warmParts()}
   if(nearBuild()){warmScheduled=true;player().warm()}
  })
 }
 function suspendBuild(){
  if(theater?.open)return;
  partsScheduled=warmScheduled=false;theater?.cancelWarm()
 }
 window.addEventListener('load',planBuild,{once:true});
 function openStage(i,current=false){
  pause();detail=null;player();
  const t=frameStops[i]/24;
  const frameTime=assemblyCue(t)-orbitAt;
  theater.show(current?orbitTime():frameTime,canvas,still('assembly'+i),current&&!rm.matches);
  return true
 }
 const checks=[
  ['Left plume','左侧蒸汽','The folds look flat.','蒸汽的褶皱缺少明暗。',
   'Let sunlight fall off inside the cloud.','让阳光在云团内部逐渐衰减。',
   'The agent traces sunlight through 122 moving volume grids across both plumes.','智能体在两侧共 122 个动态体积网格中计算日光衰减，让左侧蒸汽显出层次。'],
  ['Right plume','右侧烟云','One colour fills the cloud.','整团烟云几乎是同一种颜色。',
   'Brighten the wisps. Keep the dense core warm.','提亮稀薄的边缘，浓处保留暖色。',
   'On the right, the glow varies with density. Wisps brighten while the core stays warm.','右侧辉光随烟雾浓度变化。薄处更亮，浓处保留暖色。'],
  ['Exhaust','发动机尾焰','The jet has ruler-straight edges.','尾焰的边缘像直尺画出来的。',
   'Keep the core white. Widen the warm edges.','保留白芯，让暖色边缘向下展开。',
   'In the revision, the mixing layer widens from a radius of 6.38 m to 7.46 m over 46 m.','修订后，从喷口向下 46 米，混合层半径由 6.38 米扩至 7.46 米。']
 ];
 const fixIndex=()=>Math.max(0,Math.min(2,Math.floor((clock-56.5)/4.15)));
 const fixAge=()=>clock-56.5-4.15*fixIndex();
 const inProof=()=>clock>=56.5&&clock<wideStart&&fixAge()>.7&&fixAge()<3.93;
 function directorCaption(){
  const bi=zh()?1:0;
  if(clock>=9.35&&clock<29.5)return collaborations[sceneNo()][bi];
  if(clock>=29.5&&clock<49.25){
   const u=assemblyAge();
   if(u<0)return lang('Fourteen builders share one blockout, scale and flight clock. They all start within 37 seconds.','14 位智能体在 37 秒内全部开工，共用同一个场景模型和飞行时间轴。');
   if(u<2.39)return lang('One builder traces the lagoon shore as two others assemble the launch deck and rocket.','潟湖岸线逐渐显现，发射平台和箭体也开始成形。');
   if(u<4.42)return lang('Two builders work side by side on the tower and the rocket.','塔架逐层升高，旁边的火箭也在一节节成形。');
   if(u<7.96)return lang('As Saturn V takes shape, other builders fit the crane and swing arms to the tower.','土星五号逐渐成形，另外两位智能体同时为塔架装上起重机和摆臂。');
   if(u<10.58)return lang('One builder fits Fin B while another mounts the five F-1 nozzles.','一位智能体安装尾翼，另一位给火箭装上五个 F-1 发动机喷管。');
   if(u<13.46)return lang('One builder simulates falling ice, another the vapor spilling from the tower.','两位智能体分别模拟从箭体脱落的冰片和塔架上涌出的冷凝蒸汽。');
   if(u<17.96)return lang('The water jets and the exhaust share one flight clock. They meet at the deck.','两位智能体对好时间，让水流与发动机尾焰在发射平台上交汇。');
   if(u<20.55)return lang('Two builders simulate the plumes on opposite sides of the pad. Both follow the same launch.','两位智能体分别模拟发射台南北两侧的蒸汽云。火箭升空，两侧云团同步翻涌。');
   return lang('Seen from across the lagoon, all 14 contributions share one frame.','从潟湖对岸看去，14 位智能体的成果汇集在同一个镜头里。')
  }
  if(clock>=56.5&&clock<wideStart)return checks[fixIndex()][6+bi];
  if(clock>=wideStart&&clock<gradeAt)return lang('All three changes belong to one revision. Frames 1, 31 and 61 get three votes each.','三处改动都在同一版修订中。评审对比第 1、31、61 帧，每帧各投三票。');
  if(clock>=gradeAt&&clock<gradeAt+2.25)return lang('The judges compare each grade with the same ungraded revision.','评审分别将三套调色与同一张未调色的修订版画面对比。');
  if(clock>=gradeAt+2.25&&clock<gradeAt+4.55)return lang('C uses the same light and exposure as B, with the aperture one stop wider.','C 和 B 的环境光、曝光设置相同，C 的光圈多开了一档。');
  if(clock>=gradeAt+4.55&&clock<renderAt)return lang('Grade B beats the ungraded shot 9–0 and earns the highest overall score.','调色 B 以 9 比 0 胜过未调色版，综合得分最高。');
  return ''
 }
 // An optical move through matched frames. At each stop the new proof develops
 // from the reviewed location. Manual input cuts straight to the two source images.
 const mask=document.createElement('canvas'),mc=mask.getContext('2d');
 function cropMatch(key,r){
  const [cx,cy,mag]=r,im=frameImage(key);
  if(!im?.naturalWidth){fit('c');return}
  const iw=im.naturalWidth,ih=im.naturalHeight,k=Math.min(iw/W,ih/H)/mag,w=W*k,h=H*k;
  c.drawImage(im,Math.max(0,Math.min(iw-w,cx*iw-w*.5)),Math.max(0,Math.min(ih-h,cy*ih-h*.5)),w,h,0,0,W,H)
 }
 function develop(key,r,f,vertical){
  if(f<=0)return;
  if(f>=1){cropMatch(key,r);return}
  if(mask.width!==canvas.width||mask.height!==canvas.height){mask.width=canvas.width;mask.height=canvas.height}
  const im=frameImage(key);if(!im.naturalWidth)return;
  const w=mask.width,h=mask.height,iw=im.naturalWidth,ih=im.naturalHeight,
   m=Math.min(iw/w,ih/h)/r[2],sw=w*m,sh=h*m;
  mc.globalCompositeOperation='source-over';mc.clearRect(0,0,w,h);
  mc.drawImage(im,Math.max(0,Math.min(iw-sw,r[0]*iw-sw/2)),Math.max(0,Math.min(ih-sh,r[1]*ih-sh/2)),sw,sh,0,0,w,h);
  mc.globalCompositeOperation='destination-in';
  let g;
  if(vertical){
   const a=(f*1.35-.34)*h;g=mc.createLinearGradient(0,a,0,a+h*.34);
   g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0')
  }else{
   const rad=Math.hypot(w,h)*.54;
   g=mc.createRadialGradient(.5*w,.495*h,0,.5*w,.495*h,rad);
   g.addColorStop(clamp(1.42*f-.42),'rgba(255,255,255,'+clamp(6*f)+')');g.addColorStop(clamp(f*1.42),'#fff0')
  }
  mc.fillStyle=g;mc.fillRect(0,0,w,h);
  c.drawImage(mask,0,0,W,H)
 }
 function revision(k,age){
  const d=checks[k],focus=[[.223,.402,2.82],[.781,.615,2.83],[.499,.595,2.75]][k];
  const zoom=ease(age,.02,.92)*(1-ease(age,3.48,4.15));
  const r=[mix(.5,focus[0],zoom),mix(.5,focus[1],zoom),Math.pow(focus[2],zoom)];
  const before=k===2?'southern61':'southern',after=k===2?'revised61':'revised';
  const f=ease(age,1.45,2.44);
  cropMatch(before,r);
  if(override!==null){
   const splitAt=W*override;
   clip([splitAt,0,W-splitAt,H],()=>cropMatch(after,r));
   seam(splitAt,1);hand(splitAt,1);
  }else{
   // Preserve the preceding zone when returning to the wide view.
   if(k===1)overlay(1-ease(age,.0,.75),()=>clip([0,0,W*.48,H],()=>cropMatch('revised',r)));
   if(k===0&&age>3.46)clip([0,0,W*(1-.52*ease(age,3.46,4.15)),H],()=>cropMatch(after,r));
   else if(k===2)develop(after,r,f,true);
   else overlay(f,()=>cropMatch(after,r));
   if(k===2&&age<.45)overlay(1-ease(age,0,.45),()=>fit('revised'));
   compare.value=Math.round(1000*(1-f))
  }
  const a=ease(age,.12,.57)*(1-ease(age,3.69,4.14));
  overlay(a,()=>{
   tint(full,.55,.74,.26);
   const pad=sm?21:29,ty=sm?23:21,fontSize=sm?26:31;
   label('0'+(k+1)+' / 03',pad,43,ty,lime,'left','mono');
   label(d[zh()?1:0],pad+(sm?122:116),42,sm?25:28,ink,'left','sans',580,W*.48);
   label(lang('FRAME ','帧 ')+(k===2?'061':'031'),W-pad,43,ty,ink,'right','mono');
   if(!playing&&override===null&&!window.movie)idTag(lang('DRAG TO COMPARE','拖动对比'),W-pad,78,lime,'right',sm?20:16);
   if(override!==null){
    if(override>.16)idTag(lang('BEFORE','修片前'),pad,H-63,ink);
    if(override<.84)idTag(lang('REVISED','修片后'),W-pad,H-63,lime,'right');
   }else{
    const u=ease(age,1.55,2.03);
    for(const j of [0,1])overlay(j?u:1-u,()=>{
     const x=pad,y=H-48+(j?1-u:-u)*15;
     label(j?lang('FIX','改动'):lang('NOTE','问题'),x,y,sm?20:19,j?lime:ink,'left','mono');
     label(d[2+j*2+(zh()?1:0)],x+(sm?74:85),y,fontSize,ink,'left','sans',540,W-x*2-87)
    });
    const l=W*(1-f);if(f>.025&&f<.975)fill(l-1,H-3,Math.max(1,W-l),3,lime)
   }
  })
 }
 function verdict(a,num,desc){
  overlay(a,()=>{
   tint(full,.26,.79);
   const dx=sm?23:24,y=H-44,x=28;
   for(let i=0;i<9;i++){
    const amp=ease(a,.035*i,.46+.035*i);
    dot(x+i*dx,y,6.4*amp,i<num?lime:'#a4adb6')
   }
   label(num+'–'+(9-num),x+9*dx+6,y,sm?31:33,ink,'left','mono',550);
   label(desc,W-26,y,sm?24:28,ink,'right','sans',520,W*.51)
  })
 }
 function proofs(){
  if(clock<wideStart){revision(fixIndex(),fixAge());return}
  if(clock<gradeAt){
   // Ease past the centre while both proofs are legible, then show the vote.
   const age=clock-wideStart,at=(a,b)=>ease(age,a,b);
   const x=W*(1-.44*(at(.5,1.25)+at(2.2,2.85))-.12*at(.5,2.85));
   const on=at(.5,.73),off=at(2.62,2.85),pad=sm?18:24;
   fit('southern');
   if(x<W)clip([x,0,W-x,H],()=>fit('revised'));
   overlay(1-at(0,.5),()=>fit('revised61'));
   overlay(on-off,()=>seam(x,1));
   overlay(on-at(2.2,2.42),()=>idTag(lang('BEFORE','修片前'),pad,pad,ink));
   overlay(at(1.02,1.25)-off,()=>idTag(lang('REVISED','修片后'),W-pad,pad,lime,'right'));
   verdict(at(2.85,3.08)-at(4.32,4.53),6,lang('Revised vs. original','修订版胜过原版'));return
  }
  comparison(true)
 }

 function renderWall(){
  const entry=range(24.83,25.86),push=range(28.13,startFilm),g=5,margin=sm?12:16;
  const gridH=H-161,tw=(W-2*margin-g*4)/5,th=(gridH-g*2)/3;
  const target=i=>[margin+(i%5)*(tw+g),71+Math.floor(i/5)*(th+g),tw,th];
  const count=Math.floor(351*clamp((t-25.35)/2.65));
  const active=entry*(1-push);
  overlay(active,()=>{
   title(lang('Liftoff  /  5 shots','升空  /  5 个镜头'),lang('PEAK 30 WORKERS','峰值 30 个渲染进程'));
   for(let k=0;k<5;k++){
    const x=target(k)[0];
    label(lang(['Engines','Tower','Fins','Wide shot','Clearance'][k],['发动机','发射塔','尾翼','升空全景','越过塔顶'][k]),x+tw/2,H-63,sm?19:18,muted,'center','sans',525)
   }
   for(let i=0;i<15;i++){
    const r=target(i),name=slideFrames[i],rank=run.reveal.find(a=>a[0]===name.substring(1))[1];
    const u=range(25.35+rank*2.65/351,25.71+rank*2.65/351);
    if(i===8)continue;
    fit(name,r);
    fill(...r,'rgba(4,8,15,'+(.94*(1-u))+')');
   }

   for(let k=0;k<5;k++){
    const x=target(k)[0];
    fill(x,H-42,tw,5,'#232b36');

   }
   for(let n=0;n<count;n++){
    const f=run.order[n],col=Math.floor(f/1000)-1,u=tw/frameCounts[col];
    fill(target(col)[0]+(f%1000-1)*u,H-42,u+.4,5,lime)
   }
   label(String(count)+lang(sm?' / 351  4K':' / 351   4K FRAMES',' / 351 帧  4K'),W/2,37,sm?19:18,muted,'center','mono',500,W*.29);
  });
  let r=rect(full,target(8),active);
  fit('gradedim',r);
  const proofRank=run.reveal.find(([id])=>id==='41')[1];
  const progress=range(25.35+proofRank*2.65/351,25.71+proofRank*2.65/351);
  overlay(progress,()=>fit('s41',r));
  overlay(active,()=>box(r,lime,2.6));
 }
 const captions=[
  [14.12,'Shot 4 from across the lagoon. The guides show where the rocket sits in the frame.','同一个升空瞬间，四种取景。参考线标出火箭的位置和箭尖上方的留白。'],
  [16.18,'Camera 3 wins all three matchups. Both plumes fit in the frame.','3 号机位完整拍下两侧的蒸汽云，三轮对比全部胜出。'],
  [17.32,'Three agents adjust framing and light. Compare frame 1 above with frame 61 below.','三位智能体分别调整构图和光线。上排是第 1 帧，下排是第 61 帧。'],
  [19.94,'Take C wins both whole-frame comparisons.','比较完整画面后，方案 C 两次胜出。'],
  [24.95,'The GPU farm renders 351 frames at 4K for the five liftoff shots across eight nodes.','8 个 GPU 节点并行渲染升空的 5 个镜头，共生成 351 帧 4K 画面。']
 ];
 // The finished, full-resolution shot occupies the bottom third of the source.
 const frameAt=s=>Math.min(165,Math.floor(s*24+1e-5));
 let clock=0;
 // Bound the wait for video while the poster is visible.
 let openingWait=0,stillOpening=false;
 // Between two times, keep the last picture. The first and last frame have stills.
 let heldFilm=null;
 function drawFilm(){
  const live=film.readyState>=2&&film.videoWidth,ends=elapsed>=END||frameAt(movieClock())===frameAt(freeze);
  const img=live&&!(ends&&film.seeking)?film:ends?null:heldFilm;
  if(!img){fit(elapsed>=END?'s52':'s41');return}
  const iw=img===film?film.videoWidth:img.width,ih=img===film?film.videoHeight/3:img.height;
  const q=Math.min(iw/W,ih/H),sw=W*q,sh=H*q;
  c.drawImage(img,(iw-sw)*.5,(img===film?ih*2:0)+(ih-sh)*.5,sw,sh,0,0,W,H)
 }
 function holdFilm(){
  if(film.readyState<2||film.seeking||!film.videoWidth)return;
  const w=film.videoWidth,h=film.videoHeight/3;
  if(!heldFilm)heldFilm=document.createElement('canvas');
  if(heldFilm.width!==w||heldFilm.height!==h){heldFilm.width=w;heldFilm.height=h}
  heldFilm.getContext('2d',{alpha:false}).drawImage(film,0,h*2,w,h,0,0,w,h)
 }
 // A short dip through the cover's night blue separates two very different
 // rocket scales. Only natural playback enters this transition. Manual End
 // remains a way to inspect the final frame of the film.
 let returnAge=-1;
 const coverCut=.5,coverReady=1.16;
 function shadeReturn(){
  const out=elapsed===END;
  const amount=out?cosineEase(returnAge,.04,.48):1-cosineEase(returnAge,.52,coverReady);
  const sky=c.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#091525');sky.addColorStop(1,'#122437');
  overlay(amount,()=>fill(...full,sky));
  rail.style.setProperty('--return-opacity',1-amount)
 }
 function cancelReturn(){
  if(returnAge<0)return;
  cancelAnimationFrame(raf);returnAge=-1;
  rail.style.removeProperty('--return-opacity')
 }
 function returnTick(now){
  returnAge+=Math.max(0,Math.min(.08,(now-prior)/1000));prior=now;
  if(returnAge>=coverCut&&elapsed===END){
   // Reset under the opaque sky, without running the playhead backwards.
   setClock(0);syncFilm(true)
  }
  if(returnAge>=coverReady){cancelReturn();draw();return}
  draw();raf=requestAnimationFrame(returnTick)
 }
 function finishFilm(){
  if(rm.matches||!poster.naturalWidth){goto(0);return}
  pause();returnAge=0;draw();raf=requestAnimationFrame(returnTick)
 }
 // Handle for inspecting the before and after stills in Revise.
 function hand(x,a){
  const y=H*(sm?.885:.89),s=sm?1.23:.98;
  overlay(a,()=>{
   c.save();c.translate(x,y);c.scale(s,s);
   dot(0,0,23,'#050a10ce');
   c.lineWidth=1.6;c.strokeStyle='#fff';c.beginPath();c.arc(0,0,22.6,0,Math.PI*2);c.stroke();
   c.strokeStyle=ink;c.lineJoin='round';c.lineCap='round';c.lineWidth=2.2;
   for(const dir of [-1,1]){
    const d=dir*5.3;
    c.beginPath();c.moveTo(d,-5);c.lineTo(d+dir*5,0);c.lineTo(d,5);c.stroke()
   }
   c.restore()
  })
 }
 function seam(x,alpha){
  const p=Math.round(x*scale)/scale;
  overlay(alpha,()=>{
   const shadow=c.createLinearGradient(p-7,0,p+7,0);
   shadow.addColorStop(0,'#01060600');shadow.addColorStop(.5,'#01060662');shadow.addColorStop(1,'#01060600');
   fill(p-7,0,14,H,shadow);fill(p-1/scale,0,2/scale,H,'#f0f5f6e5');
   fill(p-2.3,0,4.6,sm?16:12,lime);fill(p-2.3,H-(sm?16:12),4.6,sm?16:12,lime)
  })
 }
 function caption(idx,chapter){
  if(detail){
   if(detail.build!=null&&inspector?.flat())return lang('Original builder preview. Select 3D to return to the model.','这是搭建智能体的原始预览。点 3D 回到三维视图。');
   if(detail.build!=null)return lang('Drag to rotate. Scroll or pinch to zoom. Scrub the bar inside the view to step through the build.','拖动旋转，滚轮或双指缩放。拖动画面内的进度条，查看每一步。');
   if(detail.failed)return lang('Showing the preview. Select it to return.','高清图加载失败，当前显示预览图。点画面返回。');
   if(!detail.image&&!detail.proof)return lang('Loading the high-resolution frame…','正在加载高清画面…');
   if(detail.note)return detail.note();
   if(detail.proof)return reviewCaption();
   if(detail.shot)return lang('The original blockout, re-rendered in high resolution. Select it to return.','这是用原工程重新渲染的高清粗模预演。点画面返回。');
   return lang('Select the picture to return or press play to continue.','点画面返回，按播放键继续。')
  }
  if(chapter==='Film')return lang('Liftoff excerpt · Saturn V clears the launch tower.','成片节选 · 土星五号飞越发射塔。');
  if(elapsed<introEnd){
   if(elapsed<2)return lang('Apollo 11 liftoff, rendered from code.','阿波罗 11 号升空，由代码渲染。');
   if(elapsed<3.5)return lang('The same shot, down to the wireframe.','同一机位，回到三维线框。');
   if(elapsed<5)return lang('One builder models the rocket. Others build the tower and simulate steam.','一位智能体搭建火箭，其他智能体负责塔架和蒸汽。');
   return lang('14 builders bring their parts together in one liftoff shot.','14 位智能体分头搭建升空场景，成果汇入同一镜头。')
  }
  if(scaling())return scalingText();
  if(chapter==='Brief')return lang('The launch starts with a written brief.','这段升空镜头始于一段提示词。');
  const x=directorCaption();if(x)return x;
  return captions.filter(line=>line[0]<=t).at(-1)[idx]
 }
 function activeKey(){
  let n=0;for(let i=1;i<marks.length;i++)if(elapsed>=marks[i][0])n=i;
  return n
 }
 function icon(){
  const type=playing?'Pause':elapsed>=END-.01?'Replay':'Play',caption=lang(type,{Pause:'暂停',Play:'播放',Replay:'重播'}[type]);
  if(play.title===caption)return;
  play.title=caption;play.setAttribute('aria-label',caption);
  const d=type==='Pause'?'M3 2h3.5v12H3zM9.5 2H13v12H9.5z':type==='Replay'?'M2 3V0L0 5h5L3.7 3.9a5.5 5.5 0 1 1-1.15 6H.5A7.4 7.4 0 1 0 2 3Z':'M3 1l12 7-12 7z';
  play.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="'+d+'"/></svg>'
 }
 // Production notes follow the active chapter, even on seek, replay and language changes.
 function chapterNote(chapter){
  if(chapter==='Brief'||chapter==='Film')return '';
  if(chapter==='Scenes'&&scaling()&&scaleTime>=12.15&&scaleTime<15.04)return lang(
   ' Select any frame to inspect the shot in detail.',
   '点击任意分镜，查看高清预演。');
  if(chapter==='Scenes'&&scaling()&&scaleTime>=15.04&&scaleTime<18.25)return lang(
   ' The reviewer saw box diagrams, shot notes and camera data. The images here show how the shot artists applied the advice later.',
   '评审依据方框分镜、镜头说明和机位数据提出建议。这里用后续试片展示修改过程。');
  if(chapter==='Scenes'&&scaling()&&scaleTime>=18.25&&detail?.build==null)return lang(
   ' Each count covers a whole scene. Review and construction overlapped.',
   '人数按场景统计。分镜评审和场景搭建同时进行。');
  if(chapter==='Build'||detail?.build!=null){
   if(detail?.build!=null&&inspector?.flat())return '';
   if(detail?.build!=null)return detail.build>=8&&detail.build<=12?
    lang(' Motion reconstructed from a single 3D sample. Select 2D for the original preview.','动效根据单帧三维采样重建。点 2D 查看原始预览。'):
    lang(' Assembly illustrated with the launch scene’s 3D models. Select 2D for the original preview.','搭建过程用原场景模型演示。点 2D 查看原始预览。');
   if(assemblyAge()<0)return lang(' Three camera agents, two lighting agents and one sound agent also worked in parallel.','另有 3 位摄影、2 位灯光和 1 位声音智能体同步准备。');
   if(detail||assemblyAge()>=20.55)return lang(' The 3D assembly illustrates how the parts fit together. The builders worked in parallel.','画面按组装顺序演示，实际搭建时各项工作并行进行。');
   return lang(' Bars count tool calls per 10 seconds. Select a part to rotate it. In 4K, choose Explore 3D to rotate the entire launch site.','竖条记录每 10 秒的工具调用次数。点小图可旋转部件，进入 4K 后选「探索 3D」，可旋转整座发射场。')
  }
  if(chapter==='Select')return lang(
   ' Judges see no author names. The winning camera sets the initial framing. The agents can still change the lens.',
   '评审看不到作者姓名。获选机位提供初始构图，制作镜头时仍可调整焦距。');
  if(chapter==='Revise')return lang(
   ' Votes come from the original blind reviews. For this article, we re-rendered the steam and reduced flicker at the edges.',
   '票数来自当时的盲评。为制作本文动画，我们另外重新渲染了蒸汽，并减轻了云缘闪烁。');
  if(chapter==='Render')return lang(
   ' The wall shows roughly 39 minutes of work in completion order. The harness then checks and encodes the frames with sound.',
   '样片墙按实际完成顺序加速展示约 39 分钟的渲染。随后系统检查画面，合入声音并编码。');
  return lang(' Parallel work is shown in compressed time.','动画压缩了各组并行工作的时间。')
 }
 // Substage shortcuts use the same clocks as the shot review, assembly and
 // grade. Each entry has a start time and a clear still for paused viewing.
 const assemblyCue=u=>seconds(orbitAt+(u<18?u/.8:u+dollyExtra));
 const cueSheets={
  Brief:[
   [0,'Liftoff','升空',1],[2,'Wireframe','线框',3.45],
   [3.5,'Builders','分工',5.9],[introEnd,'Prompt','提示词',introEnd+1.8]
  ],
  Scenes:[
   [scaleStart,'Breakdown','拆解',seconds(10.97-advance)],
   [seconds(12.15-advance),'Storyboard','分镜',seconds(14.28-advance)],
   [reviewStart,'Review','评审',seconds(reviewStart+6.78),'Review shots 02 and 05','评审镜头 02 和 05'],
   [seconds(18.25-advance+reviewExtra),'Builders','分工',seconds(22.55-advance+reviewExtra)],
   [scaleEnd,'Five scenes','五场戏',seconds(scaleEnd+2),'Builders in each scene','五场戏的搭建分工']
  ],
  Build:[
   [buildAt,'Scale','比例',seconds(buildAt+1.16)],
   [orbitAt,'Structure','结构',assemblyCue(5.62)],
   [assemblyCue(7.96),'Systems','部件',assemblyCue(9.12),'Fin and engine nozzles','尾翼和发动机喷管'],
   [assemblyCue(10.58),'Effects','特效',assemblyCue(18.95)],
   [assemblyCue(20.55),'Match','对位',assemblyCue(matchStart+.46),'Match the camera framing','对齐机位与构图']
  ],
  Revise:[
   ...checks.map(([en,cn],i)=>[seconds(reviseAt+4.15*i),en,cn,seconds(reviseAt+4.15*i+1.92)]),
   [seconds(wideStart+afterSelect),'Review','对比',seconds(wideStart+afterSelect+1.77),'Compare the full frame','对比修片前后的全景'],
   [seconds(gradeAt+afterSelect),'Grade','调色',seconds(gradeAt+afterSelect+1.94),'Compare three grades','对比三套调色']
  ]
 };
 // Substeps are shortcuts, independent of the one time-proportional scrubber.
 const cueRow=document.createElement('div');
 cueRow.className='lift-cues';
 cueRow.setAttribute('role','group');
 play.after(cueRow);
 for(const row of [choices,cueRow])row.addEventListener('keydown',event=>{
  if(event.altKey||event.metaKey||event.ctrlKey)return;
  const items=[...row.children],i=items.indexOf(event.target);
  if(i<0)return;
  const next={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:items.length-1}[event.key];
  if(next==null)return;
  event.preventDefault();
  items[(next+items.length)%items.length].focus()
 });
 // Compact descriptions keep every step visible on small screens. Titles and
 // accessible names always include the unabridged description and start time.
 const compactCues={
  Brief:[['Liftoff','升空'],['Wire','线框'],['Builders','分工'],['Prompt','提示词']],
  Scenes:[['Plan','拆解'],['Boards','分镜'],['Review','评审'],['Teams','分工'],['Scenes','五场戏']],
  Build:[['Scale','比例'],['Frame','结构'],['Parts','部件'],['FX','特效'],['Match','对位']],
  Revise:[['Left','左侧'],['Right','右侧'],['Exhaust','尾焰'],['Review','对比'],['Grade','调色']]
 };
 let cueIndex=-1;
 function syncCues(key,chapter){
  const entries=cueSheets[chapter];
  if(lastActive!==key){
   const hadFocus=cueRow.contains(document.activeElement);
   cueIndex=-1;
   cueRow.replaceChildren();
   cueRow.setAttribute('aria-hidden',String(!entries));
   if(hadFocus)choices.children[key].focus({preventScroll:true});
   if(!entries)return;
   cueRow.setAttribute('aria-label',marks[key][zh()?3:2]+lang(' sections','子阶段'));
   entries.forEach(([at,en,cn,still,fullEn=en,fullZh=cn],i)=>{
    const btn=document.createElement('button');
    const time=timecode(at)+(at===3.5?'.5':'');btn.dataset.at=time;
    btn.type='button';
    const name=document.createElement('span'),short=document.createElement('span');
    name.textContent=lang(en,cn);
    short.textContent=lang(...compactCues[chapter][i]);
    btn.append(name,short);
    btn.title=lang(fullEn,fullZh)+'  ·  '+time;
    btn.setAttribute('aria-label',marks[key][zh()?3:2]+' · '+btn.title);
    btn.onclick=()=>goto(playing?at:still,playing);
    cueRow.append(btn)
   })
  }
  if(!entries)return;
  let i=0;
  while(i+1<entries.length&&elapsed>=entries[i+1][0])i++;
  if(cueIndex!==i){
   cueRow.children[cueIndex]?.removeAttribute('aria-current');
   cueRow.children[i].setAttribute('aria-current','location');
   cueIndex=i
  }
 }
 const timecode=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
 const currentTime=document.createElement('span'),totalTime=document.createElement('span');
 totalTime.textContent=' / '+timecode(END);
 stamp.append(currentTime,totalTime);
 function syncUI(){
  const key=activeKey(),chapter=marks[key][2],idx=zh()?2:1,txt=caption(idx,chapter);
  syncCues(key,chapter);
  const note=chapterNote(chapter);
  if(stageNote&&stageNote.textContent!==note)stageNote.textContent=note;
  if(txt!==lastText){story.textContent=txt;lastText=txt}
  if(lastActive!==key){
   story.parentElement.dataset.chapter=lang('Apollo 11','阿波罗 11 号')+'  /  '+marks[key][zh()?3:2];
   [...choices.children].forEach((el,i)=>{if(i===key)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')});
   lastActive=key
  }
  const pos=elapsed,dur=END;
  thumb.style.setProperty('--at',100*pos/dur+'%');
  seek.value=Math.round(pos*100);
  const wholeSeconds=String(Math.floor(pos)).padStart(2,'0');
  const now=timecode(pos);
  if(currentTime.textContent!==now)currentTime.textContent=now;
  seek.setAttribute('aria-valuetext',marks[key][zh()?3:2]+' '+wholeSeconds+lang(' s',' 秒'));
  compare.hidden=!inProof();icon();
  canvas.style.cursor=detail?'zoom-out':((scaling()&&boardRects.length)||(clock>=9.35&&clock<29.5)||(clock>=29.5&&clock<49.25&&workHits.length)||(cameraGridOpen()||(t>17.8&&t<20.03)||(clock>=gradeAt+1.2&&clock<gradeAt+5.04))||(t>25.9&&t<28.2))?'zoom-in':'pointer';
 }
 let inspector;
 function showInspector(){
  const i=detail?.build;
  if(i==null){inspector?.hide();return}
  if(!inspector)inspector=window.launchInspector(stage,{
   lang,reduced:()=>rm.matches,onMode:queueDraw,
   preview:(i,target)=>partPreview(i,target,scaling()?95:partFrame(assemblyAge(),i)*95),
   close:()=>{goto(elapsed);canvas.focus({preventScroll:true})},
   step:step=>{
    if(detail?.build==null)return;
    const j=(detail.build+step+14)%14;
    detailTime=performance.now();detail={key:parts[j],build:j,from:[0,0,1,1]};draw()
   },play:()=>{start();canvas.focus({preventScroll:true})}
  });
  inspector.show(i+1,lang(taskEN[i],taskZH[i]))
 }
 function draw(){
  if(!ready||!W||theater?.open||openingWide)return;
  waiting.clear();
  // A newly created opaque canvas would otherwise cover the poster before decode.
  const loading=elapsed<introEnd&&!poster.complete&&!hasPass();
  if(canvas.hidden!==loading)canvas.hidden=loading;
  if(loading){waiting.add(poster);syncUI();return}
  if(detail?.build!=null){showInspector();syncUI();return}
  if(detailScale!==!!detail)resolution();
  c.setTransform(scale,0,0,scale,0,0);fill(0,0,W,H,bg);
  if(detail){drawDetail();syncUI();return}
  if(elapsed>=partsAt&&elapsed<selectAt)planBuild();
  else if(partsScheduled||warmScheduled)suspendBuild();
  warmFrames();loadComparisons();
  if(elapsed<introEnd)drawPrologue(elapsed);
  else if(scaling())drawScale();
  else if(t<4.91)brief();
  if(clock>=9.35&&clock<29.5)director();
  else if(clock>=29.5&&clock<49.25)sharedBuild();
  else if(clock>=56.5&&clock<renderAt)proofs();
  else if(t>=14.12&&t<17.32)cameras();
  else if(t>=17.32&&t<20.98)comparison(false);
  else if(t>=24.95&&t<startFilm)renderWall();
  else if(t>=startFilm)drawFilm();
  if(returnAge>=0)shadeReturn();
  showInspector();
  syncUI()
 }
 // The chapter clock and the embedded footage have separate time bases.
 function setClock(time){
  elapsed=Math.max(0,Math.min(END,time));
  // Hold the storyboard open during the review. All later chapter starts
  // include the extra time, including direct links and reduced motion.
  scaleTime=elapsed+advance-Math.min(reviewExtra,Math.max(0,elapsed+advance-16.25));
  clock=elapsed<scaleStart?Math.min(elapsed,2.5):scaling()?6.35:
    elapsed<orbitAt?elapsed-extra:assemblyAge()<18?32+12*assemblyAge()/18:
    elapsed<selectAt?44+Math.min(assemblyAge(),matchEnd)-18:elapsed<reviseAt?49.25:
    Math.round((elapsed-afterSelect)*1e8)/1e8;
  const ptr=(a,b,u,v)=>mix(u,v,clamp((clock-a)/(b-a)));
  t=clock<freeze?clock:clock<freeze+3?freeze:clock<9.35?clock-3:
    clock<29.5?6.35:clock<34?ptr(29.5,34,6.35,10.10):clock<44?10.97:
    clock<45.13?10.98:clock<49.25?ptr(45.13,49.25,10.98,14.12):
    elapsed<takesAt?mix(14.12,17.32,clamp((elapsed-selectAt)/(takesAt-selectAt))):
    elapsed<reviseAt?mix(17.32,20.98,clamp((elapsed-takesAt)/(reviseAt-takesAt))):clock<renderAt?21:
    clock<filmAt?ptr(renderAt,filmAt,24.95,startFilm):startFilm+(clock-filmAt);
 }
 function movieClock(){
  return clock<4.25?Math.min(clock,2.5):Math.max(0,t<startFilm?Math.min(t,freeze):Math.min(165/24,freeze+t-startFilm))
 }
 let activeVideo=false,needSeek=false;
 function syncFilm(force,alone=false){
  syncCuts(force&&!alone);
  const show=clock>=filmAt,header=film.preload==='metadata';
  // The last chapter is one tap away. On a quick link its clip comes right
  // after the opening, otherwise once the chapters before it have theirs.
  if(clock>=renderAt-2||playing&&(elapsed>=selectAt||elapsed>introEnd+2.6&&steam._took&&steam._took<4500&&document.readyState==='complete'))warmVideo(film,show);
  const go=show&&playing,act=movieClock(),held=!go;
  if(held&&!film.paused)film.pause();
  if(force||activeVideo!==show){film._supply=null;film._idle=film._stood=film._stall=film._step=0}
  // A new choice gives a clip that broke off new attempts. The arrival of its
  // header does not: each further one has to wait longer than the one before.
  if(force&&!alone&&film._tries){film._tries=0;if(film.networkState===3)again(film)}
  if(!show)heldFilm=null;
  if(film.readyState>=1){
   if(force||activeVideo!==show||go&&Math.abs(film.currentTime-act)>.11&&!film.seeking){
    const pt=held?(frameAt(act)+.28)/24:act;
    // The render wall already holds frame 31. Seeking within that same frame
    // clears the video buffer on some browsers, flashing the fallback still.
    if(film.readyState<2||frameAt(film.currentTime)!==frameAt(pt)){holdFilm();film.currentTime=pt}
   }
  }else needSeek=true;
  // Its header has come: on its way to the first picture and started in one go.
  if(header&&go&&film.preload==='auto'&&film.paused)begin(film);
  if(go&&!lost(film)&&!film.error&&!film.ended&&!film.seeking){
   if(film.readyState<1){if(film.paused&&film.networkState<2&&(film.preload==='auto'||performance.now()-film._asked>1200))begin(film)}
   else if(!supplied(film,film.duration)){if(!film.paused)film.pause()}
   else if(film.paused)begin(film)
  }
  activeVideo=show
 }
 function pause(){playing=false;autoResume=false;cancelAnimationFrame(raf);film.pause();for(const v of sources)v.pause();icon()}
 function tick(now){
  if(!playing)return;
  const passed=Math.max(0,Math.min(.15,(now-prior)/1000));prior=now;
  let dt=passed;
  // Bound the opening's pre-roll. If the stream misses its first beat,
  // stay on the matched stills for this pass instead of switching cameras.
  if(clock<2.5&&!stillOpening){
   if(!poster.complete&&!hasPass()){
    syncFilm(false);if(playing)raf=requestAnimationFrame(tick);return
   }
   if(lost(steam)||steam.error)stillOpening=true;
   else if(steam.ended)dt=Math.max(dt,2.5-clock);
   else if(stuck(steam,passed)){
    openingWait+=passed;
    if(openingWait<.72){
     tend(steam,passed);syncFilm(false);if(playing)raf=requestAnimationFrame(tick);return
    }
    stillOpening=true
   }else if(!steam.paused){
    openingWait=0;dt=Math.max(0,Math.min(.15,steam.currentTime-clock))
   }
  }
  // Keep the label on the same delivered part, including after a seek or buffering.
  const u=orbitTime();
  if(u>=0&&u<orbitLength&&!lost(orbit)){
   if(orbit.ended)dt=Math.max(1e-6,orbitLength-u);
   else if(stuck(orbit,passed)){tend(orbit,passed);dt=0}
   else dt=Math.max(0,Math.min(.15,orbit.currentTime-u))
  }
  // Follow the five shots and the storyboard replay as well, so that a slow
  // link neither skips frames nor turns the shot into a chain of seeks.
  const cut=[reel,clearance].find(v=>clipInfo(v)?.[2]&&!v.ended&&!lost(v));
  if(cut){
   if(stuck(cut,passed)){tend(cut,passed);dt=0}
   else dt=Math.max(0,Math.min(.15,cut.currentTime-clipInfo(cut)[1]))
  }
  // Let the decoder pace the final shot, including after buffering or a seek.
  if(clock>=filmAt&&!lost(film)){
   if(film.ended)dt=END-elapsed;
   else if(stuck(film,passed)){tend(film,passed);dt=0}
   else dt=Math.max(0,filmAt+film.currentTime-freeze-clock)
  }
  setClock(elapsed+dt);if(elapsed>=END){finishFilm();return}
  syncFilm(false);draw();if(playing)raf=requestAnimationFrame(tick)
 }

 function invEase(v){let a=0,b=1;for(let i=0;i<14;i++){let m=(a+b)/2;if(smooth(m)<v)a=m;else b=m}return (a+b)/2}
 function start(){
  if(playing||!ready)return;
  cancelReturn();
  if(elapsed>=END-.01)setClock(0);
  if(elapsed===0){openingWait=0;stillOpening=false}
  // Loading or starting a clip during the tap permits it to play later without one.
  if(locked){locked=false;for(const v of [...sources,film])if(v.preload==='none')v.load();else v.play().catch(()=>{})}
  detail=null;
  if(override!==null){const k=fixIndex();setClock(reviseAt+k*4.15+1.45+.99*invEase(1-override));override=null}
  autoResume=false;playing=true;prior=performance.now();syncFilm(true);draw();raf=requestAnimationFrame(tick)
 }
 function goto(time,advance=false){
  // Keep the first frame through a burst of chapter changes. A stream
  // that plays for a few frames would have to fetch them again on rewind.
  // Count the time away toward this lead so a return can start immediately.
  if(advance&&time>0&&steam._short&&steam.currentTime<1/24&&!reaches(steam,0,99))
   steam._startAt=performance.now()+1000;
  cancelReturn();pause();detail=null;override=null;openingWait=0;stillOpening=false;setClock(time);syncFilm(true);draw();if(advance)start();
  makeWay()
 }
 function toggle(){playing?pause():start()}
 // Keep labels at their true interval centres wherever they fit. Work
 // backwards to make room for the short Render and Film intervals on a phone.
 function alignChapters(){
  const width=choices.getBoundingClientRect().width;
  if(!width)return;
  const buttons=[...choices.children],sizes=buttons.map(b=>b.getBoundingClientRect().width);
  const gap=Math.min(Math.max(6,width*.019),10,Math.max(0,(width-sizes.reduce((a,b)=>a+b,0))/(sizes.length-1)));
  const mids=marks.map(([start],i)=>(start+(marks[i+1]?.[0]??END))*width/(2*END));
  const last=buttons.length-1;
  mids[last]=Math.max(mids[last],mids[last-1]+(sizes[last-1]+sizes[last])/2+gap);
  let right=width;
  for(let i=last;i>=0;i--){
   const center=Math.max(sizes[i]/2,Math.min(mids[i],right-sizes[i]/2));
   buttons[i].style.setProperty('--mid',center+'px');
   right=center-sizes[i]/2-gap
  }
 }
 function localize(){
  [...choices.children].forEach((btn,i)=>{btn.textContent=marks[i][zh()?3:2];if(!i)btn.title=lang('Brief','输入提示词')});
  alignChapters();lastActive=-1;lastText='';draw()
 }
 // A pointer rests on a chapter: ask for its first pictures.
 function prepareChapter(i){
  const wanted=[[],plans,['block','assembly0'],cameraStills,['southern','revised'],['gradedim',...slideFrames],['s41']][i];
  still('small');for(const key of wanted)still(key);
  if(i===2)sheet();
  const clip=[steam,null,orbit,null,null,null,film][i];
  if(clip)warmVideo(clip,clip===film)
 }
 marks.forEach(([time,sample,en,cn],i)=>{
  const button=document.createElement('button');button.type='button';button.textContent=lang(en,cn);
  button.onclick=()=>goto(rm.matches?sample:time,!rm.matches);
  let near=0;
  button.onpointerenter=()=>{near=setTimeout(prepareChapter,140,i)};
  button.onpointerleave=()=>clearTimeout(near);
  button.onpointerdown=()=>{clearTimeout(near);prepareChapter(i)};
  const end=marks[i+1]?.[0]??END;
  const mid=(time+end)*50/END;
  button.style.setProperty('--mid',mid+'%');
  choices.append(button);
  if(i){const tap=document.createElement('i');tap.style.left=(time*100/END)+'%';thumb.append(tap)}
 });
 new ResizeObserver(alignChapters).observe(choices);
 document.fonts.ready.then(alignChapters);
 seek.max=END*100;
 seek.oninput=()=>goto(Number(seek.value)/100);
 play.onclick=toggle;
 compare.oninput=()=>{pause();override=+compare.value/1000;draw()};
 // Inspect the same frame and camera without changing the recorded selection.
 function inspect(x,y){
  const open=(key,r,title,props={})=>{
   pause();detailTime=performance.now();detail={key,title,...props,from:r.map((v,i)=>v/(i%2?H:W))};draw();return true
  };
  if(scaling()){
   const hit=boardRects.find(d=>x>=d.r[0]&&x<=d.r[0]+d.r[2]&&y>=d.r[1]&&y<=d.r[1]+d.r[3]);
   if(hit)return openBoard(hit.i,hit.j,hit);
   const part=lensHits.find(d=>Math.abs(x-d.x)<d.r*1.53&&y>d.y-d.r*1.5&&y<d.y+d.r*1.63);
   if(part){
    const {i,x:px,y:py,r}=part;
    return open(parts[i],[px-r,py-r,2*r,2*r],()=>workerName(i+1)+'   /   '+lang(taskEN[i],taskZH[i]),{build:i})
   }
  }
  if(clock>=9.35&&clock<29.5){
   const ix=plateBounds().findIndex(r=>x>=r[0]&&x<=r[0]+r[2]);
   if(ix>=0&&ix!==sceneNo()){goto(extra+9.5+ix*4+(rm.matches?1.24:0),!rm.matches);return true}
   const card=crewRects.find(({r})=>x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3]);
   if(card)return openCrew(card.i,card.k,card.r);
   const pin=pinHits.find(({r})=>hitAt([r],x,y)===0);
   if(pin)return openCrew(pin.i,pin.k,pin.r);
   if(ix===sceneNo()&&hitAt([plateBounds()[ix]],x,y)===0)return openGroup(ix)
  }
  if(clock>=29.5&&clock<49.25){
   if(layerHit&&hitAt([layerHit],x,y)===0)return openStage(layerIndex(assemblyAge()),true);
   const tag=partTags.find(pin=>hitAt([pin.r],x,y)===0);
   const i=tag?tag.i:hitAt(workHits,x,y);
   if(i>=0)return open(parts[i],tag?tag.r:workHits[i],()=>workerName(i+1)+'   /   '+lang(taskEN[i],taskZH[i]),{build:i});
   if(centreHit&&hitAt([centreHit],x,y)===0)
    return open('board34',centreHit,()=>lang('Liftoff   /   3D preview','升空   /   三维预演'),{preview:'block'})
  }
  if(cameraGridOpen()){
   const i=(y<H/2?0:2)+(x<W/2?0:1);
   return open('cam'+i,[i%2*W/2,Math.floor(i/2)*H/2,W/2,H/2],()=>cameraTitle(i),{
    note:()=>lang(camerasData[i][3],camerasData[i][4])+lang(' · Headroom ',' · 箭尖上方留白 ')+Math.round(camerasData[i][2]*100)+'%'
   })
  }
  const grading=clock>=gradeAt+1.2&&clock<gradeAt+5.04;
  if(grading||(t>17.8&&t<20.03)){
   const items=grading?grades:takes;
   const i=Math.min(items.length-1,Math.floor(x*items.length/W)),d=items[i];
   const last=!grading&&y>=comparisonSlot(i,false,true)[1]-5;
   const crop=grading&&clock>=gradeAt+2.55&&clock<gradeAt+4.15;
   const key=grading?d.key+(crop?'-4x':''):takeFrame(d,last);
   if(!images[key]?.naturalWidth)return false;
   const note=()=>grading
    ?lang('Ambient light ','环境光 ')+d.light+'%   ·   '+(d.ev?'+':'')+d.ev+' EV   ·   f/'+d.stop
    :lang(...d.desc)+'   ·   '+d.lens+' mm   ·   f/'+d.stop;
   const title=()=>comparisonLabel(i,grading)+(grading?(crop?lang('   /   Right plume 4×','   /   右侧烟云 4×'):''):lang('   /   Frame ','   /   第 ')+(last?61:1)+lang('',' 帧'));
   return open(key,comparisonSlot(i,grading,last),title,{note,image:images[key],requested:true})
  }
  if(t>25.9&&t<28.18){
   const m=sm?12:16,w=(W-2*m-20)/5,h=(H-171)/3;
   const j=Math.floor((x-m)/(w+5)),k=Math.floor((y-71)/(h+5)),i=j+k*5;
   if(j>=0&&j<5&&k>=0&&k<3&&t>=25.35+run.reveal.find(a=>a[0]===slideFrames[i].substring(1))[1]*2.65/351){
    const frame=[1,j===4?53:31,frameCounts[j]][k];
    return open(slideFrames[i],[m+j*(w+5),71+k*(h+5),w,h],()=>lang('SHOT ','镜头 ')+(j+1)+lang('  /  FRAME ','  /  帧 ')+frame);
   }
  }
  return false
 }
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||detail||elapsed<buildAt||elapsed>=selectAt)return;
  const b=canvas.getBoundingClientRect();
  window.launchInspector.intent(1+hitAt(workHits,(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height))
 });
 canvas.addEventListener('pointerleave',()=>window.launchInspector.intent(0));
 canvas.addEventListener('pointerdown',e=>{
  if(detail||elapsed<buildAt||elapsed>=selectAt)return;
  const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*W/b.width,y=(e.clientY-b.top)*H/b.height;
  const i=partTags.find(pin=>hitAt([pin.r],x,y)===0)?.i??hitAt(workHits,x,y);
  if(i>=0)window.launchInspector.fetch?.(i+1)
 });
 canvas.onclick=e=>{
  if(detail){detail=null;draw();return}
  const b=canvas.getBoundingClientRect();
  if(!inspect((e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height))toggle()
 };
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&detail){detail=null;draw()}});
 canvas.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();toggle()}
  else if(detail&&/^Arrow(Left|Right)$/.test(e.key)&&!detail.shot){
   const step=e.key==='ArrowLeft'?-1:1;
   if(detail.group!=null){e.preventDefault();openGroup((detail.group+step+5)%5)}
   else if(detail.worker!=null){e.preventDefault();openCrew(detail.scene,(detail.worker+step+3)%3)}
   else if(detail.build!=null){
    e.preventDefault();const i=(detail.build+step+parts.length)%parts.length;
    detailTime=performance.now();detail={key:parts[i],build:i,from:[0,0,1,1],title:()=>workerName(i+1)+'   /   '+lang(taskEN[i],taskZH[i])};draw()
   }
  }
  else if(!detail&&clock>=9.35&&clock<29.5&&e.key==='Enter'){
   e.preventDefault();openGroup(sceneNo())
  }
  else if(!detail&&clock>=9.5&&clock<29.5&&/^[123]$/.test(e.key)){
   e.preventDefault();openCrew(sceneNo(),+e.key-1)
  }
  else if(!detail&&clock>=29.5&&clock<49.25&&workHits.length&&e.key==='Enter'){
   e.preventDefault();
   if(e.shiftKey)return openStage(layerIndex(assemblyAge()),true);
   const i=partTags[0]?.i??workHits.findIndex(Boolean);
   if(i>=0){const [x,y,w,h]=workHits[i];inspect(x+w/2,y+h/2)}
  }
  else if(!detail&&clock>=29.5&&clock<49.25&&/^[1-6]$/.test(e.key)){
   e.preventDefault();openStage([0,3,5,8,11,15][+e.key-1])
  }
  else if(!detail&&scaling()&&lensHits.length&&e.key==='ArrowDown'){
   e.preventDefault();inspect(lensHits[0].x,lensHits[0].y)
  }
  else if(scaling()&&boardRects.length){
   if(e.key==='Enter'){e.preventDefault();if(detail){detail=null;draw()}else openBoard(2,boardRects.find(b=>b.proof)?.j??featured[2]-1)}
   else if(/^([1-5])$/.test(e.key)){const i=Number(e.key)-1;openBoard(i,featured[i]-1)}
   else if(detail?.shot&&/^Arrow(Left|Right)$/.test(e.key)){
    e.preventDefault();const list=boards.flat(),off=e.key==='ArrowLeft'?-1:1;
    if(detail.proof){openBoard(2,detail.shotIndex===1?4:1);return}
    const name=list[(list.indexOf(detail.key)+list.length+off)%list.length];
    const i=Number(name[5])-1;openBoard(i,Number(name[6])-1)
   }
  }});
 film.muted=true;film.defaultMuted=true;film.playsInline=true;
 const refreshFilm=()=>{if(ready&&!playing&&!covered()&&clock>=filmAt)queueDraw()};
 film.addEventListener('error',refreshFilm);
 film.addEventListener('loadedmetadata',()=>{if(needSeek){needSeek=false;syncFilm(true,true)}});
 film.addEventListener('seeked',refreshFilm);
 film.addEventListener('loadeddata',refreshFilm);
 function visibility(){
  if(theater?.open)return;
  if(document.hidden||!inView){
   suspendBuild();
   if(returnAge>=0)goto(0);
   else if(playing){pause();autoResume=true}
  }
  else if(ready){
   askAgain();planBuild();
   if(!started){started=true;if(!rm.matches)start()}
   else if(autoResume&&!rm.matches)start()
  }
 }
 redraws.push(localize);
 rm.addEventListener('change',()=>{if(rm.matches){if(returnAge>=0)goto(0);else pause()}});
 document.addEventListener('visibilitychange',visibility);
 if('IntersectionObserver'in window)new IntersectionObserver(list=>{const now=list.at(-1);inView=now.intersectionRatio>.09;visibility();if(!inView&&now.boundingClientRect.top<0)letGo()},{threshold:[0,.1]}).observe(stage);
 else inView=true;
 new ResizeObserver(size).observe(stage);
 window.visualViewport?.addEventListener('resize',()=>{if(stageWidth){resolution();queueDraw()}});
 document.fonts.ready.then(queueDraw);
 // Controls and direct links never wait for other chapters to download.
 {
  size();ready=true;rail.hidden=false;
  const jump=new URLSearchParams(location.search).get('chapter');
  if(clock===0&&jump==='review'){
   setClock(reviewStart+(rm.matches?7.56:-.45));syncFilm(true)
  }else if(clock===0&&jump==='crew'){
   setClock((rm.matches?26.74:25.38)-advance+reviewExtra);syncFilm(true)
  }else if(clock===0&&jump==='handoff'){
   setClock(rm.matches?selectAt+splitTime:orbitAt+dollyExtra+19.15);syncFilm(true)
  }else if(clock===0&&jump==='build'){
   const params=new URLSearchParams(location.search);
   const part=Number(params.get('part'));
   if(Number.isInteger(part)&&part>=1&&part<=14){
    const [,a,b]=tracks[part-1],at=(a+b)/2;
    setClock(orbitAt+Math.min(at,18)*1.25+Math.max(0,at-18));
    started=true;detailTime=performance.now();detail={key:parts[part-1],build:part-1,from:[0,0,1,1]}
   }else if(['4k','3d'].includes(params.get('view'))){
    started=true;openingWide=true;setClock(orbitAt);syncUI();
    still('assembly0');
    requestAnimationFrame(()=>{openingWide=false;openStage(0,true)})
   }else{setClock(marks[2][rm.matches?1:0]);syncFilm(true)}
  }else if(clock===0&&['scenes','select','revise','render','film'].includes(jump)){
   const target=marks.find(m=>m[2].toLowerCase()===jump);
   setClock(target[rm.matches?1:0]);syncFilm(true)
  }else if(rm.matches&&clock===0){setClock(marks[0][1]);syncFilm(true)}
  size();alignChapters();
  visibility();
 }
})();
