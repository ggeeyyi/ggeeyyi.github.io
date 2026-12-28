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
 const width16=16/9, startFilm=29.35, freeze=30/24, DIR='assets/lift/';
 // Keep the footage at 24 fps. Only the illustrated comparisons get longer holds.
 const seconds=n=>Math.round(n*100)/100;
 const scaleStart=4.5, advance=seconds(6.35-scaleStart), extra=seconds(16-advance), scaleEnd=seconds(9.35+extra);
 const buildAt=seconds(29.5+extra), orbitAt=seconds(buildAt+2.5), orbitLength=18;
 const selectAt=seconds(orbitAt+orbitLength+5.25), takesAt=seconds(selectAt+6.35), reviseAt=seconds(takesAt+6.4);
 const afterSelect=seconds(reviseAt-56.5), wideStart=68.95,gradeAt=73.48,renderAt=80.08,filmAt=84.68;
 const END=seconds(filmAt+afterSelect+5.67);
 const marks=[
 [0,1.0,'Brief','简报'],[scaleStart,22.55-advance,'Scenes','分场'],
 [buildAt,orbitAt+6.14,'Build','搭建'],[selectAt,selectAt+2.5,'Select','盲选'],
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
 const images={},awaited=[];
 const still=(key,url)=>{
  const image=new Image();images[key]=image;image.decoding='async';
  const pending=new Promise(done=>{image.onload=()=>{done();if(ready&&!playing)queueDraw()};image.onerror=()=>done()});
  image.src=url||DIR+key+'.webp'+(/^(block|task\d|w\d\d)$/.test(key)?'?v=crew1':'');return pending;
 };
 images.poster=poster;
 const shots=[2,6,5,5,4], featured=[2,3,4,3,4];
 const boards=shots.map((n,i)=>Array.from({length:n},(_,j)=>'board'+(i+1)+(j+1)));
 const all=['plumes',...boards.flat(),'built','detailed','southern','revised','southern61','revised61','gradeasis','gradedim','gradedimmer','gradeshallow',...['plan','task','take'].flatMap(s=>[1,2,3,4,5].map(i=>s+i)),'s41','block','w12','w13','set','cam0','cam1','cam2','cam3','a','b','c','fix',
  ...Array.from({length:5},(_,i)=>'early'+(i+1)),...parts,...slideFrames,
  'r109','r110','r202','r210','r408','r403','r505','r510','joint1','joint2','joint3','joint4','joint5',...Array.from({length:14},(_,i)=>'assembly'+i)];
 for(const key of new Set(all))awaited.push(still(key,key==='cam0'?DIR+'detail/cam0.webp':key.startsWith('assembly')?DIR+key+'.webp?v=layers1':undefined));
 const mediaReady=Promise.all(awaited);
 function queueDraw(){if(!drawQueued){drawQueued=true;requestAnimationFrame(()=>{drawQueued=false;draw()})}}
 // Only the selected frame gets a full-resolution download. Keep it with
 // the open view, so a late response cannot replace another selection.
 function inspectStill(view){
  if(!view.requested){
   view.requested=true;
   const image=new Image();
   image.decoding='async';
   image.fetchPriority='high';
   image.onload=()=>{
    view.image=image;
    if(detail===view)queueDraw()
   };
   image.onerror=()=>{
    view.failed=true;
    if(detail===view)queueDraw()
   };
   image.src=DIR+'detail/'+view.key+'.webp'+(view.key.startsWith('assembly')?'?v=layers1':/^(board34|task\d|w\d\d)$/.test(view.key)?'?v=crew1':'')
  }
  return view.image||view.preview||view.key
 }
 let stageWidth=0,detailScale=false;
 function resolution(){
  detailScale=!!detail;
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
 function fit(src,r=full,mag=1,ax=.5,ay=.5){
  let img=typeof src==='string'?images[src]:src;
  if(!img||!(img.videoWidth||img.naturalWidth)||img===film&&film.readyState<2)img=images.s41?.naturalWidth?images.s41:poster;
  const iw=img.videoWidth||img.naturalWidth,ih=img.videoHeight||img.naturalHeight;if(!iw||!ih)return;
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
 function brief(){
  const intro=cu(1,1.4),exit=atS(6.35,7.22);
  // Carry the last clean frame into the brief, including after replay.
  volumePass(0,1+.027*intro);
  overlay(intro,()=>{
   fill(0,0,W,H,'rgba(3,9,15,.68)');
   const center=H*.49-exit*32;
   label(lang('APOLLO 11   /   LAUNCH BRIEF','阿波罗 11 号   /   发射简报'),W/2,center-101,sm?21:18,lime,'center','mono',520);
   label(lang('“the slow first seconds of the rise,','“火箭缓缓升起的最初几秒，'),W/2,center-11,zh()?50:sm?49:59,ink,'center','serif',445,W*.94);
   label(lang('the arms of the tower swinging back”','塔架的摆臂向后收起。”'),W/2,center+55,zh()?50:sm?47:59,ink,'center','serif',445,W*.94);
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

 // All fourteen packages were developed in parallel. The order here follows
 // the camera around the reconstructed launch set, not a completion log.
 // The last field stores the projected part anchors every two frames at 24 fps.
 const assemblyBeats=[
  [1,0,1.25,[[0.4908,0.4631],[0.4907,0.4632],[0.4903,0.4634],[0.4897,0.4637],[0.4889,0.4643],[0.4878,0.465],[0.4863,0.4661],[0.4846,0.4675],[0.4825,0.4693],[0.4799,0.4717],[0.477,0.4748],[0.4736,0.4785],[0.4698,0.4831],[0.4656,0.4886],[0.4612,0.495],[0.4566,0.5021],[0.4522,0.5099]]],
  [2,1.25,2.53,[[0.4818,0.3247],[0.4789,0.3164],[0.4761,0.313],[0.4735,0.3169],[0.4713,0.3285],[0.4696,0.345],[0.4677,0.3619],[0.4658,0.377],[0.4636,0.3885],[0.4614,0.396],[0.4591,0.4012],[0.4567,0.4071],[0.4543,0.4147],[0.4519,0.424],[0.4496,0.4354],[0.4475,0.4496],[0.4455,0.4702]]],
  [3,2.53,4.38,[[0.584,0.4877],[0.5777,0.5048],[0.5694,0.5118],[0.5602,0.5095],[0.5508,0.5],[0.542,0.4858],[0.534,0.4686],[0.5271,0.4498],[0.5212,0.4303],[0.5164,0.4103],[0.5126,0.3893],[0.5097,0.3667],[0.5072,0.3465],[0.5048,0.3331],[0.5024,0.3249],[0.4999,0.3202],[0.4975,0.3175],[0.4952,0.3145],[0.493,0.3087],[0.4908,0.3049],[0.4882,0.3128],[0.4851,0.3373],[0.4815,0.3793],[0.4775,0.4283],[0.4731,0.4836]]],
  [4,4.38,5.55,[[0.4901,0.0202],[0.4871,0.035],[0.484,0.0623],[0.4808,0.1079],[0.478,0.1712],[0.4759,0.2443],[0.4748,0.3134],[0.4751,0.3623],[0.4783,0.3856],[0.4845,0.3861],[0.4923,0.3724],[0.5007,0.3551],[0.5086,0.3369],[0.5155,0.3184],[0.5224,0.2898],[0.5298,0.2486]]],
  [5,5.55,7.0,[[0.3596,1.2406],[0.3699,1.1678],[0.3806,1.087],[0.3918,1.0019],[0.4069,0.9163],[0.4277,0.8333],[0.4517,0.7556],[0.4746,0.6858],[0.4924,0.626],[0.5033,0.5778],[0.5083,0.5422],[0.5107,0.5192],[0.5122,0.509],[0.5129,0.509],[0.513,0.5146],[0.5128,0.5233],[0.5124,0.5332],[0.5119,0.543],[0.5115,0.5523]]],
  [6,7.0,8.85,[[0.4288,0.2908],[0.4349,0.3186],[0.4407,0.341],[0.4466,0.3578],[0.4524,0.3692],[0.4585,0.3788],[0.4648,0.3892],[0.4705,0.3992],[0.475,0.4077],[0.4778,0.4136],[0.4791,0.4157],[0.4792,0.4118],[0.4784,0.4009],[0.4768,0.3825],[0.4746,0.3555],[0.4717,0.3185],[0.4682,0.2704],[0.4644,0.2115],[0.4605,0.1438],[0.4568,0.0728],[0.4536,0.0043],[0.4494,-0.0793],[0.4437,-0.1839],[0.4364,-0.31]]],
  [7,8.85,10.08,[[0.5716,0.5429],[0.588,0.5342],[0.6032,0.5227],[0.613,0.508],[0.6144,0.4901],[0.6068,0.4701],[0.5933,0.4498],[0.5797,0.4323],[0.572,0.4197],[0.5717,0.4104],[0.5738,0.403],[0.5759,0.396],[0.5779,0.3879],[0.58,0.3772],[0.5859,0.3634],[0.5952,0.3475],[0.607,0.3307]]],
  [8,10.08,11.43,[[0.3746,0.8446],[0.3869,0.8235],[0.4021,0.7944],[0.419,0.7535],[0.4365,0.7026],[0.4537,0.6471],[0.4694,0.5943],[0.4825,0.5509],[0.4924,0.5211],[0.4981,0.5064],[0.4994,0.5034],[0.4994,0.5031],[0.4994,0.5028],[0.4994,0.5025],[0.4994,0.5022],[0.4993,0.502],[0.4993,0.502],[0.4997,0.5029],[0.5009,0.5068]]],
  [14,11.43,12.76,[[0.4683,0.3792],[0.4754,0.3809],[0.4832,0.3859],[0.4914,0.3986],[0.4994,0.4227],[0.5062,0.4565],[0.5107,0.4933],[0.5119,0.5222],[0.5094,0.5325],[0.5016,0.5207],[0.4865,0.4952],[0.4666,0.4635],[0.4445,0.4283],[0.4225,0.3918],[0.4026,0.3562],[0.3859,0.3229],[0.3731,0.2931],[0.3645,0.2672]]],
  [11,12.76,14.04,[[0.6471,0.8944],[0.6106,0.8202],[0.5796,0.7515],[0.5542,0.6891],[0.534,0.6331],[0.5186,0.5833],[0.5075,0.5394],[0.5001,0.5003],[0.4959,0.4654],[0.4945,0.4328],[0.4951,0.3895],[0.497,0.3351],[0.4997,0.275],[0.5029,0.2134],[0.5063,0.1536],[0.5096,0.0981],[0.5126,0.0486]]],
  [10,14.04,15.54,[[0.3813,0.7626],[0.3922,0.6794],[0.402,0.607],[0.4105,0.5464],[0.4176,0.498],[0.4235,0.4624],[0.428,0.4397],[0.4311,0.4307],[0.4332,0.4315],[0.4349,0.4333],[0.4365,0.4357],[0.4379,0.4389],[0.4393,0.4428],[0.4407,0.4473],[0.4422,0.4533],[0.4444,0.4715],[0.4473,0.5006],[0.4505,0.5356],[0.4539,0.5718],[0.4573,0.6059]]],
  [9,15.54,18,[[0.4629,0.2971],[0.4657,0.3484],[0.4683,0.3944],[0.4707,0.433],[0.4729,0.4631],[0.4747,0.4851],[0.4762,0.4991],[0.4774,0.5061],[0.4786,0.5128],[0.4799,0.5202],[0.4812,0.5282],[0.4826,0.5367],[0.4839,0.5456],[0.4853,0.5549],[0.4866,0.5645],[0.4878,0.5741],[0.489,0.5839],[0.4902,0.5936],[0.4913,0.6031],[0.4923,0.6124],[0.4932,0.6213],[0.4941,0.6297],[0.4949,0.6376],[0.4956,0.6448],[0.4962,0.6511],[0.4967,0.6566],[0.4971,0.6611],[0.4974,0.6644],[0.4976,0.6666],[0.4977,0.6673],[0.4977,0.6673],[0.4977,0.6673]]],
  [12,18,19.2,[[0.211,0.494],[0.211,0.494],[0.211,0.494],[0.211,0.494],[0.211,0.494],[0.211,0.494],[0.211,0.494],[0.211,0.494],[0.211,0.494],[0.211,0.494],[0.211,0.494],[0.211,0.494],[0.211,0.494],[0.211,0.494],[0.211,0.494],[0.211,0.494]]],
  [13,19.2,20.55,[[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607],[0.795,0.607]]]
 ];
 const workHits=[];
 let centreHit=null,layerHit=null,partTag=null;
 const hitAt=(list,x,y)=>list.findIndex(r=>r&&x>=r[0]&&x<r[0]+r[2]&&y>=r[1]&&y<r[1]+r[3]);
 const assemblyAge=()=>elapsed-orbitAt;
 const currentBeat=u=>assemblyBeats.find(b=>u>=b[1]&&u<b[2]);
 const layerIndex=u=>u<0?0:(currentBeat(u)?.[0]??13)-1;
 const buildFocus=[
  [.44,.901,2.46],[.143,.695,1.94],[.622,.594,2.70],[.626,.62,2.67],
  [.552,.32,3.02],[.43,.62,2.76],[.753,.668,2.26],[.485,.426,1.74],
  [.467,.612,3.12],[.70,.837,2.20],[.56,.56,2.46],[.142,.58,2.05],
  [.83,.65,2.17],[.222,.40,1.91]
 ];
 function builderStrip(u,active,opacity){
  const gap=sm?5:6,cols=sm?7:14,margin=sm?11:20;
  const w=(W-margin*2-gap*(cols-1))/cols,h=sm?43:64;
  const y=H-(sm?2*h+gap+9:h+16);
  const band=c.createLinearGradient(0,y-74,0,H);
  band.addColorStop(0,'#02060900');band.addColorStop(.55,'#020609ce');band.addColorStop(1,'#020609');
  fill(0,y-74,W,H-y+74,band);
  for(let i=0;i<14;i++){
   const id=i+1,beat=assemblyBeats.find(b=>b[0]===id);
   const current=beat===active,merged=u>=beat[2],appear=ease(u,-.88,-.40);
   const focus=current?ease(u,beat[1],beat[1]+.17)*(1-ease(u,beat[2]-.16,beat[2])):0;
   const x=margin+(i%cols)*(w+gap),top=y+Math.floor(i/cols)*(h+gap)-focus*(sm?0:5)+(1-appear)*13;
   const r=[x,top,w,h],img=images[parts[i]];
   if(opacity>.35&&appear>.4)workHits[i]=[x-gap/2,top-gap/2,w+gap,h+gap];
   fill(...r,'#112332');
   if(img?.naturalWidth){
    const [ax,ay,mag]=buildFocus[i],vw=img.naturalWidth,vh=img.naturalHeight;
    const z=Math.min(vw/w,vh/h)/mag,sw=w*z,sh=h*z;
    overlay(current?.92:merged?.61:.33,()=>c.drawImage(img,Math.max(0,Math.min(vw-sw,vw*ax-sw/2)),Math.max(0,Math.min(vh-sh,vh*ay-sh/2)),sw,sh,...r))
   }
   const size=sm?24:19,badge=sm?42:34;
   fill(x,top+h-size-8,badge,size+8,current?lime:'#040b13e6');
   label(String(id).padStart(2,'0'),x+badge/2,top+h-size/2-3,size,current?bg:merged?ink:'#c3cfda','center','mono',current?700:535);
   if(current)box(r,lime,2.6);
   else fill(x,top+h-2,w,2,merged?'#82b6cc':'#28445a')
  }
 }
 function partMarker(beat,u,view){
  const [id,first,end,pts]=beat,local=u-first;
  const f=clamp(local/.18)*(1-ease(u,end-.20,end));
  const v=Math.max(0,(u*24-Math.floor(first*24))/2),n=Math.min(pts.length-2,Math.floor(v));
  const [x,y]=pts[n].map((q,j)=>view[j]+view[j+2]*mix(q,pts[n+1][j],clamp(v-n)));
  const name=lang(taskEN[id-1],taskZH[id-1]);
  const sz=sm?27:26,number=sm?48:47;
  font(sz,'sans',550);
  const tw=Math.min(W*.345,Math.ceil(c.measureText(name).width)+number+30);
  const right=id===13,left=right?W-tw-24:24;
  const top=view[1]+view[3]*(id===12||id===13?.13:id===8||id===14?.60:.30);
  const h=sm?51:48,tag=[left,top,tw,h];
  partTag={r:tag,i:id-1};
  overlay(f,()=>{
   const cy=top+h/2,tx=left+tw/2;
   const visible=ease(y,view[1]+10,view[1]+65)*(1-ease(y,view[1]+view[3]*.78,view[1]+view[3]*.90));
   overlay(visible*ease(local,.09,.28),()=>{
    const towerCloud=id===12||id===13;
    const a=towerCloud?tx:left+tw,b=towerCloud?top+h:cy,knee=towerCloud?top+h+19:a+25;
    c.save();c.shadowColor='#000c';c.shadowBlur=4;c.beginPath();
    c.moveTo(a,b);c.lineTo(towerCloud?a:knee,towerCloud?knee:b);c.lineTo(x,y);
    c.strokeStyle='#ceeda9e0';c.lineWidth=sm?2:1.6;c.stroke();
    outer(x,y,id===14?(sm?13:18):(sm?10:8),lime,2.2);
    if(id!==14)dot(x,y,3,lime);
    c.restore()
   });
   fill(...tag,'#050b12ec');fill(left,top,number,h,lime);
   label(String(id).padStart(2,'0'),left+number/2,top+h/2+1,sm?24:22,bg,'center','mono',660);
   label(name,left+number+13,top+h/2+1,sz,ink,'left','sans',550,tw-number-23)
  })
 }
 function contributionUI(u,view){
  const a=ease(u,-1.09,-.58)*(1-ease(u,20.39,20.91));
  if(a<=0)return;
  const active=currentBeat(u);
  overlay(a,()=>{
   const shade=c.createLinearGradient(0,0,0,sm?76:98);
   shade.addColorStop(0,'#03080ef2');shade.addColorStop(1,'#03080e00');
   fill(0,0,W,sm?76:98,shade);
   label(lang('14 BUILDERS','14 位搭建智能体'),22,33,sm?22:19,ink,'left','mono',550,W*.31);
   const offset=sm?zh()?213:190:zh()?193:173;
   label(lang('49m 36s in parallel','并行工作 49 分 36 秒'),offset,33,sm?22:20,muted,'left','sans',485,W*.47);
   const btn=[W-(sm?119:110),12,sm?101:90,41];
   if(active){
    fill(...btn,'#08121ee0');box(btn,'#8da3b480',1.25);
    label('4K  ↗',btn[0]+btn[2]/2,34,sm?23:20,ink,'center','mono',550);
    if(a>.35)layerHit=btn
   }
   builderStrip(u,active,a);
   if(active)partMarker(active,u,view)
  })
 }
 function sharedBuild(){
  const u=assemblyAge(),intro=ease(u,-.51,.08),done=ease(u,20.46,21.23);
  const r=sm?rect([0,56,W,W/width16],full,done):full;
  workHits.length=0;centreHit=layerHit=partTag=null;
  if(u<-.83){scenes();return}
  if(intro<1){
   fit('block');
   if(intro<.5)centreHit=full
  }
  if(intro>0&&done<1)overlay(intro,()=>{
   const time=Math.min(431/24,Math.max(0,u));
   const available=orbit.readyState>=2&&Math.abs(orbit.currentTime-time)<.36;
   if(sm)fill(...full,bg);
   fit(available?orbit:'assembly'+(u>=18?8:layerIndex(u)),r);
   // These two transparent steam banks share the same locked frame and lens
   // as the last orbit frame. Neither hides the newly installed engine plume.
   if(u>=18&&!images.plumes?.naturalWidth){
    fit('assembly'+layerIndex(u),r)
   }else if(u>=18){
    for(const side of [0,1]){
     const a=ease(u,18+side*1.2,18.87+side*1.2);
     overlay(a,()=>clip([side*W/2,0,W/2,H],()=>fit('plumes',r)))
    }
   }
  });
  if(done>0)overlay(done,()=>volumePass(0));
  contributionUI(u,r);
  const next=ease(u,22.57,23.24);
  if(next>0){
   const area=rect([W*.5,H*.5,.1,.1],full,next);
   clip(area,()=>fit('cam0'));
   if(next<.995)box(area,'#eef7ffd6',1.9)
  }
 }
 // Four synchronized renders in one stream. The new volume pass is for this
 // article. The launch segment also includes a temporal cloud-edge pass.
 function volumePass(which,mag=1){
  if(steam.readyState<2||!steam.videoWidth){
   if(which===0||which===1)fit('s41',full,mag);
   else fit('assembly12',full,mag);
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
 function cameras(){
  const age=elapsed-selectAt,enter=ease(age,0,.76),pick=ease(age,4.02,4.37),leave=ease(age,5.36,6.35);
  const gap=6,ww=(W-gap)/2,hh=(H-gap)/2;
  const [,,w,h]=rect(full,[0,0,ww,hh],enter);
  for(let i=0;i<4;i++){
   const win=i===3;
   const tile=[(i%2)*(w+gap*enter),Math.floor(i/2)*(h+gap*enter),w,h];
   if(tile[0]>=W||tile[1]>=H)continue;
   const slot=win?rect(tile,full,leave):tile;
   const [x,y,rw,rh]=slot,[,rx,ry,en,cn]=camerasData[i];
   // Fit every complete frame while comparing, including on tall phones.
   const height=mix(rh,Math.min(rh,rw/width16),enter*(1-leave));
   const top=y+(rh-height)/2,r=[x,top,rw,height];
   overlay(win?1:1-leave,()=>{
    fit('cam'+i,r);
    if(!win)fill(...r,'rgba(0,4,10,'+.53*pick+')');
    overlay(ease(age,.57,.94)*(1-leave),()=>{
     const accent=win&&pick>.45?lime:ink;
     tint(r,.33,.62,.20);
     idTag(cameraTitle(i),x+10,y+10,accent,'left',sm?19:17);
     const p=ease(age,.85+.075*i,1.46+.075*i);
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
  const q=rect(r,[x-u*w*4,y-v*h*4,w*4,h*4],p),crop=images[d.key+'-4x'];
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
        if(images[key]?.naturalWidth)fit(key,slot);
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
 const reel=$('#story-scenes'),orbit=$('#story-build'),steam=$('#story-steam'), sources=[reel,orbit,steam];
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
   7:['Masts','脐带塔','Pull the masts clear','撤回脐带塔'],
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
  ['Three builders share one motion rig. As the arm retracts, nine hoses flex and three plugs pull free.','三位智能体共用同一套转轴和时间线。摆臂收回，九根软管弯曲，三枚插头脱开。'],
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
  if(v===steam){
   if(clock<9.35)return [11,Math.min(60/24,clock),clock<60/24];
   if(clock>=43.5&&clock<49.26)return [12,Math.min(60/24,Math.max(30/24,clock-45.83)),clock>=47.08&&clock<48.33];
   return null
  }
  if(v===reel){
   if(clock<8.8||clock>=29.5)return null;
   const age=stepTime(),ix=sceneNo(),at=ix*2.5+Math.min(59/24,Math.max(0,age-1.50));
   return [ix,at,age>=1.50&&age<3.965];
  }
  const u=assemblyAge();
  return u>=-2.5&&u<21.28?[10,Math.max(0,Math.min(orbitLength-1/24,u)),u>=0&&u<orbitLength]:null
 }
 function syncCuts(force){
  // Give the orbit footage a head start, but leave the network free for the opening shots.
  if(clock>=21&&clock<47.3&&orbit.preload!=='auto')orbit.preload='auto';
  for(const v of sources){
   const info=clipInfo(v);
   if(!info){if(!v.paused)v.pause();v._live=false;v._id=null;continue}
   const [id,at,move]=info,live=playing&&move;
   if(live&&v.ended&&v._id===id&&!force&&at>=v.duration-.22)continue;
   if(!live&&!v.paused)v.pause();
   if(v.readyState<1)continue;
   // The decoder already holds frame 61. A second seek into that same frame
   // briefly clears readyState in Chromium, exposing the fallback still.
   if(v===orbit&&!force&&!live&&at>=orbitLength-1/24&&v.currentTime>=at){v._live=false;continue}
   if(v===steam&&!force&&!live&&at>=2.5&&v._id===id&&v.currentTime>=2.5){
    v._live=false;continue
   }
   const target=live?at:(Math.floor(at*24+.00001)+.3)/24;
   if(force||v._live!==live||v._id!==id||(!v.seeking&&Math.abs(v.currentTime-target)>.11)){
    if(Math.abs(v.currentTime-target)>.003)v.currentTime=target
   }
   v._live=live;v._id=id;
   if(live&&v.paused&&!v.ended)v.play().catch(()=>{})
  }
 }
 for(const v of sources){
  v.muted=true;v.defaultMuted=true;
  v.addEventListener('loadedmetadata',()=>{if(ready)syncCuts(false)});
  v.addEventListener('seeked',()=>{if(!playing)queueDraw()});
  v.addEventListener('loadeddata',()=>{if(!playing)queueDraw()})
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
  if(!images[key]?.naturalWidth){overlay(q,()=>fit('take'+(i+1),r));return}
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
   ['Hull details follow the rocket’s shared flight path and rotate with the vehicle.','把箭身细节固定在火箭上，让它们随同一条飞行轨迹和箭体姿态一起运动。'],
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
 function openBoard(i,j){
  const match=boardRects.find(b=>b.i===i&&b.j===j)||boardRects.find(b=>b.i===i);
  if(!match)return false;
  const from=detail?.shot?full:match.r;
  pause();detailTime=performance.now();
  detail={key:boards[i][j],shot:true,scene:i,shotIndex:j,from:from.map((v,k)=>v/(k%2?H:W)),title:()=>lang(reelNames[i]+'   /   Shot ',reelZh[i]+'   /   镜头 ')+(j+1)+lang(' of ',' / ')+shots[i]};
  draw();return true
 }
 const atS=(a,b)=>ease(scaleTime,a,b);
 function scalingText(){
  if(scaleTime<7.72)return lang('How did the agents build this launch shot?','智能体是怎样做出这个发射镜头的？');
  if(scaleTime<9.28)return lang('One showrunner maps eight story beats to five scenes.','总导演把八个关键时刻分配到五场戏中。');
  if(scaleTime<12.15)return lang('Five leads get one brief each. They share a flight clock and a model library.','五位场景导演各领一份简报，共用同一张飞行时间表和模型库。');
  if(scaleTime<15.33)return lang('The leads plan 22 shots in parallel. These are their 3D blockouts.','五位导演并行规划了 22 个镜头。这里展示的是各镜头的粗模预演。');
  if(scaleTime<18.04)return lang('A reviewer suggests centring the moment the engines clear the tower.','评审建议让发动机越过塔顶的瞬间落在画面中央。');
  if(scaleTime<19.94)return lang('Builders are already at work. Each blue dot represents one builder.','此时搭建已经开始。每个蓝点代表一位搭建智能体。');
  if(scaleTime<21.98)return lang('More builders join to model the hardware, animate moving parts and simulate the steam.','更多搭建智能体加入，制作模型、给部件加上动作、模拟蒸汽。');
  return lang('Of the 62 builders, 14 work on liftoff. Follow three builders in each scene.','62 位搭建智能体中，14 位负责升空。接下来，每场看三位智能体如何合作。')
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
 function drawScale(){
  boardRects.length=0;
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
   overlay((.24-.18*rise)*(1-out),()=>volumePass(0,1.027+.04*rise));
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
  const focus=atS(21.98,22.49)*(1-atS(23.18,23.7));
  const showTeam=atS(23.12,23.6)*(1-atS(24.32,24.98));
  const particleSets=run.builders.map((n,i)=>Array.from({length:n},(_,j)=>{
   const rank=samples[i].indexOf(j+1),chosen=rank>=0;
   const pass=j-samples[i].filter(id=>id<=j).length;
   const first=Math.ceil(n/2),row=Number(j>=first),cell=row?j-first:j;
   const lane=cell-((row?n-first:first)-1)/2;
   const begin=cue(i)+(chosen?.39+.19*rank:1.39+pass*.119);
   return {lane,row,j,chosen,p:clamp((e-begin)/(.68+.023*Math.abs(lane)+.04*row))};
  }));
  const counts=particleSets.map(group=>group.filter(b=>b.p>=.82).length);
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
    overlay(atS(7.38,7.99)*(1-atS(8.56,9.1)),()=>label(lang('8 STORY BEATS    /    5 SCENE BRIEFS','8 个关键时刻    /    5 份分场简报'),mid,y+91,sm?23:18,lime,'center','mono',500))
   });
   overlay(first,()=>{
    const x=mix(mid,mix(.295,.174,team)*W,rise),y=mix(.367*H,yTitle,rise);
    hierarchy(x,y+12*(1-first),1,lang('Showrunner','总导演'),lime,mix(1.45,1,rise));
   });
   needle(mix(.448,.323,team)*W,mix(.557,.38,team)*W,yTitle,atS(8.61,9.52));
   overlay(head2,()=>hierarchy(mix(.705,.5,team)*W,yTitle+10*(1-head2),5,lang('Scene Leads','场景导演'),ink));
   needle(.643*W,.707*W,yTitle,atS(17.98,18.98));
   overlay(head3,()=>{
    hierarchy(.842*W,yTitle+12*(1-head3),sum,lang('Builders','搭建智能体'),blue);
   });
   for(let i=0;i<5;i++)branch(xRoot,yRoot,Xs[i],leadY,leads[i],1);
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
    fit(src,r);
    if(i!==2)overlay(.39*focus,()=>fill(...r,bg));else overlay(focus,()=>box(r,lime,2.6));
    if(shift>0){
     const [x,y,w,h]=r;
     overlay(shift,()=>{
      tint(r,.43,.82);
      label('0'+(i+1),x+14,y+30,sm?20:17,ink,'left','mono',530,w*.74);
      label(lang(reelNames[i],reelZh[i]),x+w*.5,y+h-35,sm?23:25,ink,'center','sans',540,w*.9)
     })
    }
   });
   if(a>.56&&match<.18)boardRects.push({r,i,j})
  }
  overlay(batch,()=>{
   label(lang('22 shot blockouts','22 个镜头的粗模预演'),mid,H*.877,sm?31:36,ink,'center','serif',470);
   label(lang('SELECT A FRAME TO ENLARGE','点选分镜可放大查看'),mid,H*.951,sm?19:16,muted,'center','mono')
  });
  if(match>0){
   overlay(match,()=>fill(...full,'rgba(3,7,12,.89)'));
   const sz=W*(sm?.48:.461),w=sz,h=w/width16,by=H*.5-h*.5;
   for(const shot of review){
    const a=shot.j===1?0:1;
    const r=rect(shot.r,[mid+(a?6:-6-w),by,w,h],match),[x,y,rw,rh]=r;
    fit(shot.src,r);
    const cross=atS(15.75+.22*a,16.54+.22*a)*(1-atS(17.15,17.72));
    overlay(cross,()=>{
     const px=x+rw*.593,py=y+rh*(a?.655:.184);
     c.beginPath();c.arc(px,py,rw*.061,-1.57,Math.PI*2*cross-1.57);c.lineWidth=2.5;c.strokeStyle=lime;c.stroke();
     label(lang('SHOT 0','镜头 0')+(shot.j+1),x+rw*.5,y+rh+32,sm?21:18,muted,'center','mono',520);
    });
    if(match>=.18)boardRects.push({r,i:2,j:shot.j})
   }
   overlay(atS(15.36,16.08)*(1-atS(17.35,17.92)),()=>{
    label(lang('STORYBOARD REVIEW    /    BRIEF WITHHELD','分镜评审    /    未读原始简报'),mid,by-55,sm?23:19,lime,'center','mono',535);
    label(lang('Can we see the engines clear the tower?','能看清发动机越过塔顶的瞬间吗？'),mid,by+h+(sm?101:94),sm?34:41,ink,'center','serif',445,W*.94)
   })
  }
  drawWorkers(particleSets,cx,leadY,shift,col,cue,focus,showTeam,counts);
  overlay(atS(24.47,25.24),()=>title(lang('Five scenes in parallel','五场并行搭建'),lang('62 BUILDERS','62 位搭建智能体')));
 }
 function drawWorkers(teams,cx,leadY,shift,col,cue,focus,showTeam,counts){
  const pitch=mix(sm?18:24,sm?15:19,shift);
  const gate=leadY+(sm?58:64),floor=gate+col/width16+(sm?24:17);
  const baseline=mix(floor+(sm?67:63),H*.789+35,shift);
  for(let i=0;i<5;i++){
   const x=cx(i),when=cue(i),light=atS(when,when+.66),alive=1-atS(23.76,24.45);
   if(!light)continue;
   const partial=1-counts[i]/teams[i].length;
   const intensity=i===2?1:1-focus*.56;
   overlay(light*alive*intensity,()=>{
    const r=7.5+Math.sqrt(partial)*5;
    outer(x,leadY,r,blue,1.7);
    if(partial>0)flare(x,leadY,22,blue,.35*partial);
    const hw=col*.5-3,ht=floor-gate;
    const trace=atS(when,when+.55),run=(hw*2+ht),y=leadY+(sm?32:35);
    for(const sign of [1,-1]){
     c.save();c.strokeStyle='#8ad1f5';c.lineWidth=1.9;
     c.beginPath();c.moveTo(x,gate);c.lineTo(x+hw*sign,gate);c.lineTo(x+hw*sign,floor);c.lineTo(x,floor);
     c.setLineDash([run*trace,run+1]);c.globalAlpha*=.85-.72*atS(when+.52,when+.99);c.stroke();c.restore();
     if(trace>0&&trace<1){
      const l=run*trace;
      const xx=x+sign*Math.min(hw,l,run-l),yy=gate+Math.min(ht,Math.max(0,l-hw));
      flare(xx,yy,11,blue,.6);dot(xx,yy,2.4,ink);
     }
    }
    overlay(trace,()=>{
     const len=baseline-floor;
     pathLine(x,floor,x,floor+(len-14)*trace,'#78b9e377',1.7);
     dot(x,floor,3.5,blue);flare(x,floor,19,blue,.42*partial)
    })
   });
   for(const {lane,row,p,j,chosen} of teams[i]){
    if(p<=0)continue;
    const colx=mix(lane,j%7-3,shift)*pitch;
    const pos=(u)=>{
     const k=1-Math.pow(1-u,3)*(1+3*u),h=k+.029*Math.sin(Math.PI*u)*ease(u,.55,.9);
     return [x+colx*smooth(Math.pow(u,.64)),mix(floor,baseline+row*pitch,h)]
    };
    const [xx,yy]=pos(p);
    const flash=ease(p,.67,.89)*(1-ease(p,.89,1)),hi=chosen?showTeam:0;
    overlay(intensity,()=>{
     if(p<1){
      c.beginPath();
      for(let j=0;j<=14;j++){
       const q=pos(Math.max(0,p-.29+.29*j/14));
       if(!j)c.moveTo(...q);else c.lineTo(...q)
      }
      c.lineWidth=1.5;c.strokeStyle='rgba(145,210,248,'+.8*(1-ease(p,.7,1))+')';c.stroke();
      flare(xx,yy,17,blue,.43*Math.sin(p*Math.PI));
     }
     const size=mix(sm?6.5:7.6,sm?5:5.6,shift);
     dot(xx,yy,size*ease(p,0,.24)*(1+.12*flash),blue);
     overlay(flash,()=>dot(xx,yy,size,ink));
     overlay(hi,()=>{dot(xx,yy,size,lime);outer(xx,yy,size+4.4,lime,1.5)});
     if(i===2)overlay(focus*.5,()=>dot(xx,yy,size,'#b2e2ff'))
    })
   }
   const n=counts[i]; if(!n)continue;
   const textY=mix(baseline+pitch+(sm?46:42),H-25,shift);
   overlay(intensity*atS(when+1.02,when+1.28),()=>{
    const fs=sm?22:19;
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
   const movieOK=i===ix&&reel.readyState>=2&&Math.abs(reel.currentTime-i*2.5-Math.min(2.48,Math.max(0,age-1.5)))<.32;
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
 // Full-resolution stages follow assembly order while preserving the original builder IDs.
 const layerOrder=assemblyBeats.map(b=>b[0]-1);
 function openGroup(scene){
  const r=plateBounds()[scene];
  pause();detailTime=performance.now();
  detail={group:scene,key:'joint'+(scene+1),from:r.map((v,i)=>v/(i%2?H:W)),
   title:()=>lang(reelNames[scene]+'   /   Three builders',reelZh[scene]+'   /   三位智能体的合成预览'),
   note:()=>collaborations[scene][zh()?1:0]+lang(' Select the picture to return.',' 点画面返回。')};
  draw();return true
 }
 function openCrew(scene,k,r=full){
  const id=samples[scene][k],key=crewViews[scene][k];
  pause();detailTime=performance.now();
  detail={key,scene,worker:k,from:r.map((v,i)=>v/(i%2?H:W)),
   title:()=>workerName(id)+'   /   '+roleLabel(scene,id),
   note:()=>crewNotes[scene][k][zh()?1:0]};
  draw();return true
 }
 function openStage(i){
  pause();detailTime=performance.now();
  detail={stage:i,key:'assembly'+i,from:[0,0,1,1],
   title:()=>lang('Assembly','搭建')+'   /   '+String(i+1).padStart(2,'0')+'   '+lang(taskEN[i],taskZH[i]),
   note:()=>lang('Combined view. Use the arrow keys to step through the assembly or click to return.','整合后的场景。用左右方向键逐步查看搭建过程，点画面返回。')};
  draw();return true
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
   if(u<0)return lang('Fourteen builders start with one blockout, a common scale and a shared clock.','14 位搭建智能体共用一份粗模、同一套比例和飞行时间表。');
   if(u<2.53)return lang('The launch platform sits above the flame trench, beside the lagoon.','潟湖畔，发射平台架在导流槽上方。');
   if(u<7)return lang('The tower rises from the platform. The crane and swing arms fit onto the frame.','塔架从平台向上搭起，塔顶吊车和摆臂依次就位。');
   if(u<11.43)return lang('Fin B and the five F-1 nozzles fit beneath Saturn V’s first stage.','镜头推近土星五号，看尾翼和五个发动机喷管如何接入箭体。');
   if(u<15.54)return lang('Ice falls from the rocket. Vapor drifts from the arms as water sprays over the deck.','冰片从箭体脱落，摆臂下冒出蒸汽，平台上喷出水雾。');
   if(u<18)return lang('Exhaust from the five engines merges on its way to the flame trench.','五个喷管下方的尾焰汇聚，直达导流槽。');
   if(u<20.65)return lang('Two builders simulate the steam rising on opposite sides of the pad.','两位智能体分别模拟发射台南北两侧的蒸汽云。');
   return lang('All 14 contributions come together in this view from across the lagoon.','从潟湖对岸看去，14 份成果已经汇入同一个场景。')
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
  const [cx,cy,mag]=r,im=images[key];
  if(!im?.naturalWidth){fit('c');return}
  const iw=im.naturalWidth,ih=im.naturalHeight,k=Math.min(iw/W,ih/H)/mag,w=W*k,h=H*k;
  c.drawImage(im,Math.max(0,Math.min(iw-w,cx*iw-w*.5)),Math.max(0,Math.min(ih-h,cy*ih-h*.5)),w,h,0,0,W,H)
 }
 function develop(key,r,f,vertical){
  if(f<=0)return;
  if(f>=1){cropMatch(key,r);return}
  if(mask.width!==canvas.width||mask.height!==canvas.height){mask.width=canvas.width;mask.height=canvas.height}
  const im=images[key];if(!im?.naturalWidth)return;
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
  [14.12,'Shot 4 from across the lagoon. The guides show where the rocket sits in the frame.','第 4 镜的四组机位都在潟湖对岸。刻度先量火箭的左右位置，再量顶部留白。'],
  [16.18,'Camera 3 wins all three matchups. Both plumes fit in the frame.','3 号机位完整拍下两侧蒸汽，在三场比较中全部胜出。'],
  [17.32,'Three agents adjust framing and light. Compare frame 1 above with frame 61 below.','三位智能体各自调整取景和光照。上排是第 1 帧，下排是第 61 帧。'],
  [19.94,'Take C wins both whole-frame comparisons.','方案 C 在两场整帧比较中都胜出。'],
  [24.95,'The GPU farm renders 351 frames at 4K for the five liftoff shots across eight nodes.','GPU 农场用 8 个节点并行渲染升空这一场的 5 个镜头，共 351 帧 4K 画面。']
 ];
 // The finished, full-resolution shot occupies the bottom third of the source.
 const frameAt=s=>Math.min(165,Math.floor(s*24+1e-5));
 let clock=0;
 function drawFilm(){
  if(film.readyState<2||!film.videoWidth){fit(elapsed>=END?'s52':'s41');return}
  const iw=film.videoWidth,ih=film.videoHeight/3;
  const q=Math.min(iw/W,ih/H),sw=W*q,sh=H*q;
  c.drawImage(film,(iw-sw)*.5,ih*2+(ih-sh)*.5,sw,sh,0,0,W,H)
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
   if(detail.failed)return lang('Showing the preview. Select it to return.','高清图加载失败，当前显示预览图。点画面返回。');
   if(!detail.image)return lang('Loading the high-resolution frame…','正在加载高清画面…');
   if(detail.note)return detail.note();
   if(detail.build!=null)return lang('Builder preview. Use the arrow keys to browse all 14 or select the image to return.','智能体的独立预览。用左右方向键浏览 14 项分工，点画面返回。');
   if(detail.shot)return lang('The original blockout, re-rendered in high resolution. Select it to return.','这是用原工程重新渲染的高清粗模预演。点画面返回。');
   return lang('Select the picture to return or press play to continue.','点画面返回，按播放键继续。')
  }
  if(chapter==='Film')return lang('Liftoff excerpt · Saturn V clears the launch tower.','升空片段节选 · 土星五号越过发射塔。');
  if(scaling())return scalingText();
  if(chapter==='Brief')return '';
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
  if(chapter==='Scenes'&&scaling()&&scaleTime>=12.15&&scaleTime<20)return lang(
   ' As building began, a reviewer checked box diagrams, the written plan and shot measurements. The previews illustrate the feedback.',
   '搭建开始时，独立评审同步查看方框分镜、文字方案和镜头数据。这里用粗模预演说明评审意见。');
  if(chapter==='Build'){
   if(assemblyAge()<0)return lang(' Three camera agents, two lighting agents and one sound agent also worked in parallel.','另有 3 位摄影、2 位灯光和 1 位声音智能体同步准备。');
   if(detail||assemblyAge()>=20.55)return lang(' The breakdown shows how the parts fit together. The builders worked in parallel.','整合顺序用于演示，各组实际并行搭建。');
   return lang(' Reassembled for this demonstration. Select a number for a builder’s preview or 4K for the combined view.','按部件重现并行搭建的成果。点编号看各自的预览，点 4K 看这一步的整合画面。')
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
 function syncUI(){
  const key=activeKey(),chapter=marks[key][2],idx=zh()?2:1,txt=caption(idx,chapter);
  const note=chapterNote(chapter);
  if(stageNote&&stageNote.textContent!==note)stageNote.textContent=note;
  if(txt!==lastText){story.textContent=txt;lastText=txt}
  if(lastActive!==key){
   [...choices.children].forEach((el,i)=>{if(i===key)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')});
   lastActive=key
  }
  const pos=elapsed,dur=END;
  thumb.style.setProperty('--at',100*pos/dur+'%');
  seek.value=Math.round(pos*100);
  const wholeSeconds=String(Math.floor(pos)).padStart(2,'0');
  stamp.textContent=Math.floor(pos/60)+':'+String(Math.floor(pos)%60).padStart(2,'0')+' / '+Math.floor(dur/60)+':'+String(Math.floor(dur)%60).padStart(2,'0');
  seek.setAttribute('aria-valuetext',marks[key][zh()?3:2]+' '+wholeSeconds+lang(' s',' 秒'));
  compare.hidden=!inProof();icon();
  canvas.style.cursor=detail?'zoom-out':((scaling()&&boardRects.length)||(clock>=9.35&&clock<29.5)||(clock>=29.5&&clock<49.25&&workHits.length)||((t>14.6&&t<16.8)||(t>17.8&&t<20.03)||(clock>=gradeAt+1.2&&clock<gradeAt+5.04))||(t>25.9&&t<28.2))?'zoom-in':'pointer';
 }
 function draw(){
  if(!ready||!W)return;
  if(detailScale!==!!detail)resolution();
  c.setTransform(scale,0,0,scale,0,0);fill(0,0,W,H,bg);
  loadComparisons();
  if(scaling())drawScale();
  else if(t<4.91)brief();
  if(clock>=9.35&&clock<29.5)director();
  else if(clock>=29.5&&clock<49.25)sharedBuild();
  else if(clock>=56.5&&clock<renderAt)proofs();
  else if(t>=14.12&&t<17.32)cameras();
  else if(t>=17.32&&t<20.98)comparison(false);
  else if(t>=24.95&&t<startFilm)renderWall();
  else if(t>=startFilm)drawFilm();
  if(detail){
   const now=performance.now(),p=rm.matches?1:ease(now,detailTime,detailTime+365);
   const w=Math.min(W,H*width16),h=w/width16;
   const r=rect(detail.from.map((v,i)=>v*(i%2?H:W)),[(W-w)/2,(H-h)/2,w,h],p);
   overlay(p,()=>fill(...full,bg));fit(inspectStill(detail),r);
   overlay(p,()=>{tint(full,.58,detail.shot?.94:.49,sm?.22:.34);
    if(detail.shot)shotFooter(detail.scene,detail.shotIndex);
    if(detail.group!=null)crewPins(detail.group,r,1,0,0,true);
    idTag(detail.title(),18,20,ink);idTag(lang('BACK  ×','返回  ×'),W-18,20,lime,'right');});
   if(p<1)queueDraw();
  }
  syncUI()
 }
 // The chapter clock and the embedded footage have separate time bases.
 function setClock(time){
  elapsed=Math.max(0,Math.min(END,time));
  scaleTime=elapsed+advance;
  clock=elapsed<scaleStart?elapsed:scaling()?6.35:
    elapsed<orbitAt?elapsed-extra:elapsed<orbitAt+orbitLength?32+12*assemblyAge()/orbitLength:
    elapsed<selectAt?44+assemblyAge()-orbitLength:elapsed<reviseAt?49.25:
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
 function syncFilm(force){
  syncCuts(force);
  const show=clock>=filmAt;
  const go=show&&playing,act=movieClock(),held=!go;
  if(held&&!film.paused)film.pause();
  if(film.readyState>=1){
   if(force||activeVideo!==show||go&&Math.abs(film.currentTime-act)>.11&&!film.seeking){
    const pt=held?(frameAt(act)+.28)/24:act;
    // The render wall already holds frame 31. Seeking within that same frame
    // clears the video buffer on some browsers, flashing the fallback still.
    if(frameAt(film.currentTime)!==frameAt(pt))film.currentTime=pt
   }
  }else needSeek=true;
  if(go&&(film.paused||!activeVideo)&&!film.ended)film.play().catch(()=>{});
  activeVideo=show
 }
 function pause(){playing=false;autoResume=false;cancelAnimationFrame(raf);film.pause();for(const v of sources)v.pause();icon()}
 function tick(now){
  if(!playing)return;
  let dt=Math.max(0,Math.min(.15,(now-prior)/1000));prior=now;
  if((clock<2.5||clock>=47.08&&clock<48.33)&&!steam.error){
   const vtime=clock<2.5?clock:clock-45.83;
   if((steam.readyState<2||steam.seeking)&&steam.networkState!==3){
    // Keep the last decoded render visible while seeking instead of substituting a still.
    syncFilm(false);if(playing)raf=requestAnimationFrame(tick);return
   }
   else if(steam.ended&&vtime>2.29)dt=Math.max(dt,2.501-vtime);
   else if(!steam.paused)dt=Math.min(.15,Math.max(0,steam.currentTime-vtime));
  }
  // Keep the label on the same delivered part, including after a seek or buffering.
  const u=assemblyAge();
  if(u>=0&&u<orbitLength&&!orbit.error&&orbit.networkState!==3){
   if(orbit.ended)dt=orbitLength-u;
   else if(orbit.seeking||orbit.readyState<2)dt=0;
   else if(!orbit.paused)dt=Math.max(0,Math.min(.15,orbit.currentTime-u))
  }
  // Let the decoder pace the final shot, including after buffering or a seek.
  if(clock>=filmAt&&!film.error&&film.networkState!==3){
   if(film.ended)dt=END-elapsed;
   else if(film.seeking||film.readyState<2)dt=0;
   else if(!film.paused)dt=Math.max(0,filmAt+film.currentTime-freeze-clock)
  }
  setClock(elapsed+dt);if(elapsed>=END)pause();
  syncFilm(false);draw();if(playing)raf=requestAnimationFrame(tick)
 }

 function invEase(v){let a=0,b=1;for(let i=0;i<14;i++){let m=(a+b)/2;if(smooth(m)<v)a=m;else b=m}return (a+b)/2}
 function start(){
  if(playing||!ready)return;
  if(elapsed>=END-.01)setClock(0);
  detail=null;
  if(override!==null){const k=fixIndex();setClock(reviseAt+k*4.15+1.45+.99*invEase(1-override));override=null}
  autoResume=false;playing=true;prior=performance.now();syncFilm(true);draw();raf=requestAnimationFrame(tick)
 }
 function goto(time,advance=false){
  pause();detail=null;override=null;setClock(time);syncFilm(true);draw();if(advance)start()
 }
 function toggle(){playing?pause():start()}
 function localize(){
  [...choices.children].forEach((btn,i)=>{btn.textContent=marks[i][zh()?3:2]});
  lastActive=-1;lastText='';draw()
 }
 marks.forEach(([time,sample,en,cn],i)=>{
  const button=document.createElement('button');button.type='button';button.textContent=lang(en,cn);
  button.onclick=()=>goto(rm.matches?sample:time,!rm.matches);
  choices.append(button);
  if(i){const tap=document.createElement('i');tap.style.left=(time*100/END)+'%';thumb.append(tap)}
 });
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
   if(hit)return openBoard(hit.i,hit.j);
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
   if(layerHit&&hitAt([layerHit],x,y)===0)return openStage(layerIndex(assemblyAge()));
   const tag=partTag&&hitAt([partTag.r],x,y)===0;
   const i=tag?partTag.i:hitAt(workHits,x,y);
   if(i>=0)return open(parts[i],tag?partTag.r:workHits[i],()=>workerName(i+1)+'   /   '+lang(taskEN[i],taskZH[i]),{build:i});
   if(centreHit&&hitAt([centreHit],x,y)===0)
    return open('board34',centreHit,()=>lang('Liftoff   /   3D preview','升空   /   三维预演'),{preview:'block'})
  }
  if(t>14.6&&t<16.8){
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
   else if(detail.stage!=null){e.preventDefault();openStage(layerOrder[(layerOrder.indexOf(detail.stage)+step+layerOrder.length)%layerOrder.length])}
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
   if(e.shiftKey&&partTag)return openStage(partTag.i);
   const i=partTag?.i??workHits.findIndex(Boolean);
   if(i>=0){const [x,y,w,h]=workHits[i];inspect(x+w/2,y+h/2)}
  }
  else if(!detail&&clock>=29.5&&clock<49.25&&/^[1-6]$/.test(e.key)){
   e.preventDefault();openStage([0,1,2,4,5,8][+e.key-1])
  }
  else if(scaling()&&boardRects.length){
   if(e.key==='Enter'){e.preventDefault();if(detail){detail=null;draw()}else openBoard(2,featured[2]-1)}
   else if(/^([1-5])$/.test(e.key)){const i=Number(e.key)-1;openBoard(i,featured[i]-1)}
   else if(detail?.shot&&/^Arrow(Left|Right)$/.test(e.key)){
    e.preventDefault();const list=boards.flat(),off=e.key==='ArrowLeft'?-1:1;
    const name=list[(list.indexOf(detail.key)+list.length+off)%list.length];
    const i=Number(name[5])-1;openBoard(i,Number(name[6])-1)
   }
  }});
 film.muted=true;film.defaultMuted=true;film.playsInline=true;
 film.addEventListener('error',()=>{if(ready)queueDraw()});
 film.addEventListener('loadedmetadata',()=>{if(needSeek){needSeek=false;syncFilm(true)}});
 film.addEventListener('seeked',()=>{if(!playing)queueDraw()});
 film.addEventListener('loadeddata',()=>{if(!playing)queueDraw()});
 function visibility(){
  if(document.hidden||!inView){if(playing){pause();autoResume=true}}
  else if(ready){
   if(!started){started=true;if(!rm.matches)start()}
   else if(autoResume&&!rm.matches)start()
  }
 }
 redraws.push(localize);
 rm.addEventListener('change',()=>{if(rm.matches)pause()});
 document.addEventListener('visibilitychange',visibility);
 if('IntersectionObserver'in window)new IntersectionObserver(list=>{inView=list.at(-1).intersectionRatio>.09;visibility()},{threshold:[0,.1]}).observe(stage);
 else inView=true;
 new ResizeObserver(size).observe(stage);
 window.visualViewport?.addEventListener('resize',()=>{if(stageWidth){resolution();queueDraw()}});
 size();document.fonts.ready.then(queueDraw);
 Promise.race([mediaReady,new Promise(r=>setTimeout(r,1500))]).then(()=>{
  ready=true;rail.hidden=false;
  const jump=new URLSearchParams(location.search).get('chapter');
  if(clock===0&&jump==='crew'){
   setClock((rm.matches?26.74:25.38)-advance);syncFilm(true)
  }else if(clock===0&&jump==='build'){
   setClock(marks[2][rm.matches?1:0]);syncFilm(true)
  }else if(clock===0&&['scenes','select','revise','render','film'].includes(jump)){
   const target=marks.find(m=>m[2].toLowerCase()===jump);
   setClock(target[rm.matches?1:0]);syncFilm(true)
  }else if(rm.matches&&clock===0){setClock(marks[0][1]);syncFilm(true)}
  size();localize();
  visibility()
 });
})();
