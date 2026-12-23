/* The 24 launch edits contain 1,827 samples at 24 fps. Each sample stores
   scene T, pad-relative XYZ, stack XYZ Euler, S-IC and ring offsets,
   camera XYZ relative to the stack origin, camera quaternion WXYZ,
   focal length, gate width and optical shifts. Distances are in metres. */
(()=>{
'use strict';
const host=document.getElementById('launch-viewer');
if(!host)return;
const path='./assets/ascent/', icons={
 play:'M6 4L20 12 6 20Z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',
 prev:'M6 5v14M18 5L8 12l10 7Z',next:'M18 5v14M6 5l10 7-10 7Z',
 out:'M5 12h14',in:'M5 12h14M12 5v14',reset:'M4 5v6h6M4.4 10.3a8 8 0 1 1 1.4 6.7',
 pan:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
 open:'M5 19L19 5M6 5h13v13'
};
const svg=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[id]+'"/></svg>';
const button=(id,title,body=svg(id))=>'<button type="button" class="av-'+id+'" title="'+title+'" aria-label="'+title+'">'+body+'</button>';
const transport=button('prev','Previous shot')+button('play','Play ascent')+button('next','Next shot');
host.innerHTML=`<div class="av-scene">
 <canvas class="av-plot" tabindex="0" role="img" aria-label="3D Saturn V and film camera. Drag or use arrow keys to orbit, Shift and drag to pan, plus and minus to zoom, Home to reset."></canvas>
 <div class="av-shot"><div class="av-label"></div><div class="av-title"></div></div>
 <div class="av-data"><span>Scene time</span><b></b><span>Above pad</span><b></b><span>Lens</span><b></b></div>
 <button type="button" class="av-inset" title="Play the film from this frame" aria-label="Play the film from this frame"><canvas width="320" height="180"></canvas><span>Play film ${svg('open')}</span></button>
 <div class="av-guide"></div>
 <div class="av-modes">${button('close','Follow the rocket','Rocket')+button('wide','Fit the camera and flight path to scale','Wide view')}</div>
 <div class="av-tools">${button('pan','Pan view')+button('out','Zoom out')+button('in','Zoom in')+button('reset','Reset view')}</div>
 </div><div class="av-deck"><div class="av-controls"><div class="av-arrows">${transport}</div>
 <div class="av-range"><div class="av-ruler" aria-hidden="true"></div><div class="av-track"><b></b></div><input type="range" min="0" max="1826" step="1" value="0" aria-label="Launch film frame"></div>
 <div class="av-time">00:00<span> / 01:16</span></div>
 <div class="av-rate"><span>Real time</span><b>1×</b></div>
 <div class="av-map" aria-hidden="true"><svg></svg><i class="av-thread"></i><i class="av-bead"></i></div>
 <div class="av-when" aria-hidden="true"><span>Scene</span><b></b></div>
 <p class="av-note"><b></b><span></span></p></div><div class="av-chapters"></div></div>`;
const get=k=>host.querySelector('.av-'+k), canvas=get('plot'), ctx=canvas.getContext('2d',{alpha:false});
const map=get('map'),chart=map.querySelector('svg'),thread=get('thread'),bead=get('bead'),fill=get('track').firstChild,clockText=get('time').firstChild;
const [rateWord,rateText]=get('rate').children,whenText=get('when').lastChild,[noteName,noteText]=get('note').children;
const write=(el,s)=>{if(el.textContent!==s)el.textContent=s};
const preview=get('inset').querySelector('canvas').getContext('2d'),readouts=get('data').querySelectorAll('b'), slider=host.querySelector('input');
const pi=Math.PI,tau=2*pi,{cos,sin,hypot,atan2,abs,min,max,round}=Math;
const clamp=(x,a,b)=>max(a,min(b,x)),add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=a=>mul(a,1/max(.000001,hypot(...a))),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const pad=n=>String(n).padStart(2,'0'),clock=f=>pad(Math.floor(f/1440))+':'+pad(Math.floor(f/24)%60);
const distance=d=>abs(d)>=1000?(d/1000).toFixed(2)+' km':d.toFixed(1)+' m';
const sceneT=t=>'T'+(t<0?'\u2212':'+')+abs(t).toFixed(2)+' s';
const chapters=[[0,'Pad'],[2,'Ignition'],[9,'Liftoff'],[15,'Ascent'],[21,'Separation']];
let cuts,trajectory,frames=[],frame=0,shot=-1,S,p,eye,F,R,U,w,h,mobile,cx,cy,scale,az,el,zoom,dx,dy,wide=false,pan=false,playing=false,visible=false,last=0,raf=0,dirty=true;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let wantsPlay=!reducedMotion.matches, inView=false;
let crossed=false; // Playback itself passed the latest cut, so the view may ease across it.
const images=new Map();
function filmTile(id){
 if(images.has(id))return images.get(id);
 const img=new Image();images.set(id,img);
 img.onload=()=>{if(id===Math.floor(frame/48))showFilm()};
 img.src=path+'view-'+pad(id)+'.webp';
 if(images.size>4)for(const [i] of images)if(abs(id-i)>1)images.delete(i);
 return img;
}
function showFilm(){
 const id=Math.floor(frame/48),img=filmTile(id);
 if(img.naturalWidth)preview.drawImage(img,320*(frame%6),180*Math.floor((frame%48)/6),320,180,0,0,320,180);
 if(playing&&frame%48>22&&id<38)filmTile(id+1);
}
function sync(){
 if(!frames.length)return;
 const row=frames[frame]; S=row.sample;p=S.slice(1,4);eye=S.slice(9,12);
 if(shot!==row.shot){
  shot=row.shot;
  get('label').textContent='Shot '+pad(shot+1)+' / '+cuts.length;
  get('title').textContent=cuts[shot].title;
  [...get('chapters').children].forEach((b,i)=>b.setAttribute('aria-pressed',shot>=chapters[i][0]&&shot<(chapters[i+1]?.[0]??24)));
  get('prev').disabled=shot===0; get('next').disabled=shot===cuts.length-1;
  noteName.textContent=cuts[shot].title;noteText.textContent=cuts[shot].note;
  lightMap();
 }
 const when=sceneT(S[0]),now=clock(frame),speed=pace(row.rate);
 write(readouts[0],when);write(whenText,when);write(readouts[1],distance(p[2]));write(readouts[2],+S[16].toFixed(1)+' mm');
 write(rateText,speed);write(rateWord,speed==='1×'?'Real time':'Slowed');
 slider.value=frame;slider.setAttribute('aria-valuetext',now+', '+cuts[shot].title+', frame '+(frame+1)+', scene time '+when+', speed '+speed);
 fill.style.transform='scaleX('+(frame/1826).toFixed(5)+')';
 if(clockText.data!==now)clockText.data=now;
 moveMap();showFilm();redraw();
}
/* Film time and scene time, drawn to one scale. A second is equally wide on
   both lines, so a slowed shot narrows on its way down from FILM to SCENE.
   Scene time the film never shows is folded into a short gap that grows with
   the square root of its length, and the seconds are printed underneath. */
const SPAN=1826/24,DROP=44;
const pace=r=>r>=.995?'1×':(r+.00001).toFixed(2)+'×';
let kept=[],unit=0,ribbons=[],bars=[],flags=[],scrub=null;
function measure(){
 const amount=s=>s.toFixed(s<1?2:1);
 cuts.forEach((c,k)=>{
  const T=f=>frames[f].sample[0],film=(c.end-c.start)/24;
  c.from=T(c.start);c.to=T(c.end);
  c.jump=k?c.from-T(c.start-1):0;
  const mean=(c.to-c.from)/film;
  for(let f=c.start;f<=c.end;f++){
   const g=min(f,c.end-1),r=(T(g+1)-T(g))*24;
   frames[f].rate=abs(r-mean)<.01?mean:r;
  }
  const lead=c.jump>1?'Skips '+amount(c.jump)+' s. ':c.jump<-.1?'Steps back '+(-c.jump).toFixed(2)+' s. ':'';
  c.note=lead+(abs(film-c.to+c.from)<.02?film.toFixed(1)+' s in real time.'
   :film.toFixed(1)+' s on screen. '+amount(c.to-c.from)+' s in the scene.');
  // The film cuts back and forth between two stations here. Keep both in sight.
  c.intercut=k>0&&(cuts[k+1]?.title===cuts[k-1].title||cuts[k-2]?.title===c.title);
 });
 kept=[];
 [...cuts].sort((a,b)=>a.from-b.from).forEach(c=>{
  const z=kept[kept.length-1];
  if(z&&c.from-z.to<.5)z.to=max(z.to,c.to);else kept.push({from:c.from,to:c.to,x:0});
 });
 const folds=kept.slice(1).map((z,i)=>Math.sqrt(z.from-kept[i].to));
 const room=SPAN-kept.reduce((n,z)=>n+z.to-z.from,0),total=folds.reduce((n,v)=>n+v,0)||1;
 let x=0;
 kept.forEach((z,i)=>{z.x=x;x+=z.to-z.from+(i<folds.length?room*folds[i]/total:0)});
 get('ruler').innerHTML=[10,20,30,40,50,60,70].map(s=>'<span style="left:calc(6.5px + '+(s/SPAN).toFixed(5)+' * (100% - 13px))">'+s+' s</span>').join('');
}
function place(t){let z=kept[0];for(const k of kept)if(t>=k.from-.0001)z=k;return z.x+clamp(t-z.from,0,z.to-z.from)}
function drawMap(){
 const W=map.clientWidth;
 unit=kept.length?W/SPAN:0;
 if(!unit)return;
 const n=v=>(v*unit).toFixed(1);let shapes='',rails='',ticks='',words='';
 cuts.forEach(c=>{
  const A=place(c.from),B=place(c.to);
  shapes+='<path class="av-ribbon" d="M'+n(c.start/24)+' 0H'+n(c.end/24)+'L'+n(B)+' '+DROP+'H'+n(A)+'Z"/>';
  rails+='<rect class="av-bar" x="'+n(A)+'" y="'+DROP+'" width="'+max(1.5,(B-A)*unit).toFixed(1)+'" height="4"/>';
 });
 for(let s=0;s<=SPAN;s++)ticks+='M'+n(s)+' 0v3';
 for(const z of kept)for(let s=Math.ceil(z.from);s<=z.to;s++)ticks+='M'+n(place(s))+' '+(DROP-3)+'v3';
 // Labels, most important first. One that would collide is left out.
 const taken=[],say=(k,x,anchor,text)=>{
  const wide=text.length*6,left=anchor==='middle'?x-wide/2:anchor==='end'?x-wide:x;
  if(left<-1||left+wide>W+1||taken.some(([a,b])=>left<b+5&&left+wide>a-5))return;
  taken.push([left,left+wide]);
  words+='<text class="av-flag" data-cut="'+k+'" text-anchor="'+anchor+'" x="'+x.toFixed(1)+'" y="'+(DROP+22)+'">'+text+'</text>';
 };
 cuts.forEach((c,k)=>{
  if(c.jump>=-.1)return;
  const a=place(cuts[k-1].to)*unit,b=place(c.from)*unit,y=DROP+7;
  words+='<path class="av-flag" data-cut="'+k+'" d="M'+a.toFixed(1)+' '+y+'v4H'+b.toFixed(1)+'v-4m-2.5 2.5 2.5-2.5 2.5 2.5"/>';
  say(k,(a+b)/2,'middle','back '+(-c.jump).toFixed(2)+' s');
 });
 const zero=place(0)*unit;
 ticks+='M'+zero.toFixed(1)+' '+(DROP+4)+'v6';
 say(-1,zero-3,'start','T0 liftoff');
 say(-1,0,'start',sceneT(kept[0].from).replace('.00',''));
 kept.slice(1).map((z,i)=>({z,last:kept[i],skip:z.from-kept[i].to})).sort((a,b)=>b.skip-a.skip).forEach(({z,last,skip})=>
  say(cuts.findIndex(c=>c.from===z.from),(last.x+last.to-last.from+z.x)/2*unit,'middle','+'+round(skip)+' s'));
 chart.setAttribute('viewBox','0 0 '+W+' '+map.clientHeight);
 chart.innerHTML=shapes+'<path class="av-seconds" d="'+ticks+'"/>'+rails+words;
 ribbons=[...chart.querySelectorAll('.av-ribbon')];bars=[...chart.querySelectorAll('.av-bar')];flags=[...chart.querySelectorAll('.av-flag')];
}
function lightMap(){
 ribbons.forEach((r,i)=>r.classList.toggle('is-on',i===shot));
 bars.forEach((b,i)=>{b.classList.toggle('is-on',i===shot);b.classList.toggle('is-past',i<shot)});
 flags.forEach(f=>f.classList.toggle('is-on',+f.dataset.cut===shot));
}
// Two transforms per film frame. The thread is sheared to join both playheads.
function moveMap(){
 if(!unit||!S)return;
 const x=frame/24*unit,X=place(S[0])*unit,lean=(X-x)/(DROP+2);
 thread.style.transform='matrix('+hypot(1,lean).toFixed(3)+',0,'+lean.toFixed(4)+',1,'+x.toFixed(2)+',0)';
 bead.style.transform='translateX('+X.toFixed(2)+'px)';
}
new ResizeObserver(()=>{drawMap();if(shot>=0)lightMap();moveMap()}).observe(map);
// Any point between the lines belongs to a ribbon, so it names a film frame.
function frameAt(e){
 const r=map.getBoundingClientRect(),k=clamp((e.clientY-r.top)/DROP,0,1),x=(e.clientX-r.left)/unit;
 let best=frame,miss=Infinity;
 cuts.forEach((c,i)=>{
  const a=c.start/24,b=c.end/24,L=a+(place(c.from)-a)*k,M=b+(place(c.to)-b)*k,d=max(L-x,x-M,0);
  if(d<miss||(d===miss&&i===shot)){miss=d;best=round(c.start+(c.end-c.start)*clamp((x-L)/max(M-L,.000001),0,1))}
 });
 return best;
}
map.onpointerdown=e=>{
 if(e.button||!unit)return;
 map.setPointerCapture(e.pointerId);
 scrub={x:e.clientX,live:e.pointerType!=='touch'};
 if(scrub.live)seek(frameAt(e));
};
map.onpointermove=e=>{
 if(!scrub)return;
 // A finger may be scrolling the page. Wait for a sideways drag.
 if(!scrub.live&&abs(e.clientX-scrub.x)<7)return;
 scrub.live=true;seek(frameAt(e));
};
map.onpointerup=e=>{if(scrub&&!scrub.live)seek(frameAt(e));scrub=null};
map.onlostpointercapture=map.onpointercancel=()=>{scrub=null};
// Scrolling away suspends playback. Pausing, seeking or finishing cancels it.
function play(on){wantsPlay=on;setPlaying(on)}
function setPlaying(on){
 if(playing===on)return;
 playing=on; last=0;
 const b=get('play');b.title=on?'Pause ascent':'Play ascent';b.setAttribute('aria-label',b.title);b.innerHTML=svg(on?'pause':'play');
 if(on&&frame===1826){frame=0;crossed=false;sync()}redraw();
}
function seek(f){play(false);crossed=false;frame=clamp(f,0,1826);sync()}
function tick(now){
 if(playing&&visible){
  if(!last)last=now;
  const n=Math.floor((now-last)*.024);
  if(n>0){
   const before=shot;
   last+=n/.024;frame=min(1826,frame+n);sync();
   if(shot!==before)crossed=!reducedMotion.matches;
   if(frame===1826)play(false);
  }
 }
 if(dirty&&visible&&S){dirty=false;draw()}
 raf=playing&&visible?requestAnimationFrame(tick):0;
}
function redraw(){dirty=true;if(visible&&!raf&&frames.length)raf=requestAnimationFrame(tick)}
function changeZoom(factor,clientX,clientY){
 const prev=zoom;
 zoom=clamp(zoom*factor,.25,18);
 if(clientX!=null&&zoom!==prev){
  const rect=canvas.getBoundingClientRect();
  const ax=clientX-rect.left-w*(wide?(mobile?.5:.452):(mobile?.535:.5));
  const ay=clientY-rect.top-h*(mobile?.505:.495);
  dx+=(ax-dx)*(1-zoom/prev);dy+=(ay-dy)*(1-zoom/prev);
 }
 get('in').disabled=zoom>=18;get('out').disabled=zoom<=.25;redraw()}
function setPan(on){pan=on;get('pan').setAttribute('aria-pressed',pan);canvas.style.cursor=pan?'move':''}
function reset(mode=wide){
 wide=mode;az=wide?-.98:.56;el=wide?.37:.19;zoom=1;dx=dy=0;setPan(false);changeZoom(1);
 get('wide').setAttribute('aria-pressed',wide);get('close').setAttribute('aria-pressed',!wide);
}
get('wide').onclick=()=>reset(true);get('close').onclick=()=>reset(false);get('reset').onclick=()=>reset();
get('pan').onclick=()=>setPan(!pan);get('in').onclick=()=>changeZoom(1.35);get('out').onclick=()=>changeZoom(1/1.35);
get('prev').onclick=()=>{if(cuts&&shot>0)seek(cuts[shot-1].start)};
get('next').onclick=()=>{if(cuts&&shot<23)seek(cuts[shot+1].start)};
get('play').onclick=()=>play(!playing);
slider.oninput=()=>seek(+slider.value);
window.addEventListener('apollo:play',()=>{if(playing)play(false)});
get('inset').onclick=()=>{play(false);window.dispatchEvent(new CustomEvent('apollo:play',{detail:{time:frame/24}}))};
const pointers=new Map();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])};
canvas.onpointermove=e=>{
 const a=pointers.get(e.pointerId);if(!a)return;
 const x=e.clientX,y=e.clientY,other=[...pointers.values()].find(v=>v!==a);
 if(other){
  changeZoom(hypot(x-other[0],y-other[1])/max(1,hypot(a[0]-other[0],a[1]-other[1])),(a[0]+other[0])*.5,(a[1]+other[1])*.5);
  dx+=(x-a[0])/2;dy+=(y-a[1])/2;
 }else if(pan||e.shiftKey||e.buttons===2){dx+=x-a[0];dy+=y-a[1]}
 else {az-=(x-a[0])*.009;el=clamp(el+(y-a[1])*.007,-1.45,1.45)}
 pointers.set(e.pointerId,[x,y]);redraw();
};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
canvas.oncontextmenu=e=>e.preventDefault();
canvas.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey||document.activeElement===canvas){e.preventDefault();changeZoom(Math.exp(-e.deltaY*.0025),e.clientX,e.clientY)}},{passive:false});
canvas.onkeydown=e=>{
 const op={ArrowLeft:()=>az-=.12,ArrowRight:()=>az+=.12,ArrowUp:()=>el=min(1.45,el+.09),ArrowDown:()=>el=max(-1.45,el-.09),'+':()=>changeZoom(1.2),'=':()=>changeZoom(1.2),'-':()=>changeZoom(1/1.2),Home:()=>reset(),' ':()=>play(!playing)}[e.key];
 if(op){e.preventDefault();op();redraw()}
};
new ResizeObserver(redraw).observe(canvas);
// Warm the first film tile before arrival, without advancing the clock.
const warmup=new IntersectionObserver(entries=>{
 if(entries.some(e=>e.isIntersecting)){
  warmup.disconnect();
  if(!frames.length)load();
 }
},{rootMargin:'360px 0px'});
warmup.observe(host);
// Below about a third in view the clock stops, and it resumes from the same
// frame. The two limits differ so that resting on the edge cannot flicker.
// wantsPlay stays false after a deliberate pause or seek, whatever scrolls by.
function updatePlayback(){
 if(!inView||document.hidden||document.querySelector('dialog[open]'))setPlaying(false);
 else if(wantsPlay&&frames.length)setPlaying(true);
}
new IntersectionObserver(entries=>{
 const e=entries[entries.length-1];
 visible=e.isIntersecting;
 inView=e.intersectionRatio>=(inView?.34:.4);
 if(visible&&!frames.length)load();
 updatePlayback();redraw();
},{threshold:[0,.34,.4]}).observe(host);
document.addEventListener('visibilitychange',updatePlayback);
document.querySelectorAll('dialog').forEach(dialog=>new MutationObserver(updatePlayback).observe(dialog,{attributes:true,attributeFilter:['open']}));
reducedMotion.addEventListener('change',e=>{if(e.matches)play(false)});
window.addEventListener('apollo:camera',e=>{
 if(!frames.length)load();
 if(frames.length){reset(false);seek(Math.round(e.detail.frame)-1)}
});
function load(){
 try{
  const data=window.apolloAscentData;
  cuts=data.cuts;trajectory=data.trajectory;
  cuts.forEach((c,shot)=>{
   c.start=frames.length;for(const sample of c.samples)frames.push({sample,shot});
   c.end=frames.length-1;
   const mark=document.createElement('i');mark.style.width=c.samples.length/1827*100+'%';get('track').append(mark);
  });
  measure();drawMap();
  chapters.forEach(([index,name])=>{
   const b=document.createElement('button');b.type='button';b.innerHTML='<small>'+clock(cuts[index].start)+'</small>'+name;
   b.onclick=()=>seek(cuts[index].start);get('chapters').append(b);
  });reset();sync();
 }catch{get('title').textContent='The launch data could not load.'}
}
function basis(x,y,z){
 const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z);
 return [[c*e,c*f,-d],[b*d*e-a*f,b*d*f+a*e,b*c],[a*d*e+b*f,a*d*f-b*e,a*c]];
}
function transform(B,x,y,z){return add(add(mul(B[0],x),mul(B[1],y)),mul(B[2],z))}
function project(v){return [cx+dot(v,R)*scale,cy-dot(v,U)*scale]}
function line(pts,color,width=1,dash=[],fill=null,close=false){
 if(pts.length<2)return;
 ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);if(close)ctx.closePath();
 if(fill){ctx.fillStyle=fill;ctx.fill()}if(color){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke()}
}
function poly(pts,color){line(pts.map(project),null,0,[],color,true)}
function rod(a,b,c,r=.2){line([project(a),project(b)],c,max(.44,r*scale))}
function dotAt(pt,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(...pt,r,0,tau);ctx.fill()}
function label(pt,text,color,align='center'){
 ctx.save();ctx.font=(mobile?10:12)+'px "Geist Mono",monospace';ctx.textAlign=align;ctx.fillStyle=color;ctx.shadowColor='#000';ctx.shadowBlur=4;ctx.fillText(text,...pt);ctx.restore();
}
function grid(origin,step,extent){
 const on=(x,y,z=0)=>add(origin,[x*step,y*step,z]);
 for(let i=-extent;i<=extent;i++){
  ctx.globalAlpha=clamp(2.25-abs(i)/extent*2.25,0,1);
  const a=i%5===0?'#8396ad34':'#7e97ae18';
  line([project(on(i,-extent)),project(on(i,extent))],a,.8);
  line([project(on(-extent,i)),project(on(extent,i))],a,.8);
 }
 ctx.globalAlpha=1;
 for(const k of [2.5,5,7.5])line(Array.from({length:97},(_,i)=>project(on(k*cos(i*tau/96),k*sin(i*tau/96)))),'#849cb039',1,[3,5]);
}
const settle=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const CUT_EASE=14,GHOST=1.2; // Film frames to reframe, film seconds to fade. The shortest shot is 17 frames.
// How one shot is framed at one sample. Centre and scale are in the rocket's
// own frame, so the view can ease between two shots while the rocket holds still.
function framing(index,s){
 const at=s.slice(1,4),axis=basis(...s.slice(4,7))[2],padMode=index<15,yaw=az+(!wide&&!padMode?-1.61:0);
 if(wide){
  const f=[cos(yaw)*cos(el),sin(yaw)*cos(el),sin(el)],r=[-sin(yaw),cos(yaw),0],u=cross(f,r),start=mul(at,-1);
  const pts=[start,s.slice(9,12),mul(axis,111),[0,0,0],add(start,[0,24,136]),add(start,[0,0,-16])];
  const bounds=v=>{const z=pts.map(a=>dot(v,a));return [(min(...z)+max(...z))/2,max(...z)-min(...z)]};
  const [mx,sx]=bounds(r),[my,sy]=bounds(u);
  return {yaw,center:add(mul(r,mx),mul(u,my)),scale:min((mobile?.74:.61)*w/max(60,sx),(mobile?.49:.69)*h/max(120,sy))};
 }
 const span=padMode?max(165,141+at[2]):index===23?115:index===16?286:index===18?212:166+s[7];
 const center=padMode?[0,0,58-.54*at[2]]:mul(axis,index===23?72-.44*s[8]:index===16?-18:index===18?24:46-.45*s[7]);
 const scale=(mobile?.56:.81)*h/span;
 return {yaw,center,scale:padMode?scale:min(scale,w*.72/span)};
}
function draw(){
 w=canvas.clientWidth;h=canvas.clientHeight;mobile=w<=610;
 const ratio=min(2.4,max(1.5,devicePixelRatio||1));
 const W=round(w*ratio),H=round(h*ratio);
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.lineJoin='round';ctx.lineCap='round';
 let view=framing(shot,S);
 // Counted in film frames, not wall-clock time: a paused film never animates.
 const ease=crossed&&shot?settle((frame-cuts[shot].start+1)/CUT_EASE):1;
 if(ease<1){
  const old=framing(shot-1,frames[cuts[shot].start-1].sample),mix=(a,b)=>a+(b-a)*ease;
  view={yaw:mix(old.yaw,view.yaw),center:old.center.map((v,i)=>mix(v,view.center[i])),scale:old.scale*Math.pow(view.scale/old.scale,ease)};
 }
 const {yaw,center}=view;
 scale=view.scale*zoom;
 F=[cos(yaw)*cos(el),sin(yaw)*cos(el),sin(el)];R=[-sin(yaw),cos(yaw),0];U=cross(F,R);
 const t=S[0],padMode=shot<15,start=mul(p,-1),B=basis(...S.slice(4,7));
 cx=w*(wide?(mobile?.5:.452):(mobile?.535:.5))+dx-dot(center,R)*scale;
 cy=h*(mobile?.505:.495)+dy+dot(center,U)*scale;
 const wash=ctx.createRadialGradient(w*.5,h*.55,0,w*.5,h*.55,max(w*.64,h*.85));
 wash.addColorStop(0,'#1e2935');wash.addColorStop(.47,'#10171f');wash.addColorStop(1,'#070a0e');
 ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
 if(wide||padMode){
  const step=wide?Math.pow(10,Math.round(Math.log10(35/scale))):10;
  grid(add(start,[0,0,-11.52]),step,50);
 }else{
  grid([0,0,-66],20,34);
 }
 const falloff=ctx.createLinearGradient(0,0,0,h);
 falloff.addColorStop(0,'#090d13ed');falloff.addColorStop(.26,'#0f161e9e');falloff.addColorStop(.76,'#10171f40');falloff.addColorStop(1,'#080c12b4');
 ctx.fillStyle=falloff;ctx.fillRect(0,0,w,h);
 const trail=[];
 for(let i=max(0,Math.floor(t*4)-(wide?800:50));i<t*4;i++)trail.push(project(sub(trajectory[i],p)));
 trail.push(project([0,0,0]));line(trail,'#f5b36e96',1.5,[4,4]);
 if(wide&&t>14){
  const a=project(start);dotAt(a,3,'#f4b577');label([a[0],a[1]+17],'39A','#efbb87');
 }
 const cam=frustum();
 if((padMode||wide)&&scale>.16)launcher(start,t);
 if(scale>.14)rocket(B,t);
 else {const a=project([0,0,0]);dotAt(a,7,'#ffb66530');dotAt(a,3.6,'#ffd09b');label([a[0],a[1]-12],'Saturn V','#ffd3a0')}
 if(zoom>1.25){
  const fade=ctx.createLinearGradient(0,0,0,h);
  fade.addColorStop(0,'#05090dc9');fade.addColorStop(.22,'#05090d00');
  fade.addColorStop(mobile?.65:.77,'#05090d00');
  fade.addColorStop(.86,'#05090d83');fade.addColorStop(1,'#05090dee');
  ctx.save();ctx.globalAlpha=min(mobile?.9:.4,(zoom-1.25)*1.5);
  ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);ctx.restore();
 }
 cameraLabel(cam);
 const unit=10**Math.floor(Math.log10(70/scale)),d=unit*(70/scale/unit>=5?5:70/scale/unit>=2?2:1);
 const x=w-(mobile?16:26),y=h-(mobile?105:84);
 line([[x-d*scale,y-4],[x-d*scale,y],[x,y],[x,y-4]],'#a3b2c4',1);
 label([x-d*scale/2,y-8],(d>=1000?d/1000+' km':+d.toPrecision(2)+' m'),'#b6bfca');
 get('guide').textContent=(pan?'Drag to pan':'Drag to orbit')+(cam.short?' \u00b7 Camera distance shortened':wide?' \u00b7 True scale':'');
}
// Station, aim point and frame corners for one sample of one shot. The offset
// moves a past station from its own rocket position to the current one.
function station(s,index,offset){
 const eye=s.slice(9,12),q=s.slice(13,16),rw=s[12],rot=v=>add(v,mul(cross(q,add(cross(q,v),mul(v,rw))),2));
 const lens=s[16],gate=s[17],power=index===17?19.9:index===19?5.74:1;
 function ray(x,y){
  const a=(x+s[18])*gate/lens,b=(y+s[19])*gate/lens,r=hypot(a,b);
  const factor=power===1?1:Math.tan((r-r*r*r/3)/power)/(r||1);
  return norm(rot([a*factor,b*factor,-1]));
 }
 const axis=ray(0,0),distance=hypot(...eye),short=!wide&&distance>270;
 const aimDepth=index===23?max(6,2+s[8]):max(2,-dot(eye,axis));
 const aim=add(eye,mul(axis,aimDepth)),show=v=>project(offset?add(v,offset):v);
 // In the close view, move a distant station down its own central ray.
 // The four corner directions and the lens shift stay unchanged.
 const reach=short?min(aimDepth,(mobile?.39:.317)*w*zoom/scale,156,
  max(12,((mobile?.765:.81)*h-project(aim)[1]+dy)/max(.00001,dot(axis,U)*scale))):aimDepth;
 const start=short?sub(aim,mul(axis,reach)):eye;
 const a=show(start),b=show(aim),z=short?min(reach*.83,83):wide&&distance>150?reach*.49:reach;
 const rays=[[-.5,-9/32],[.5,-9/32],[.5,9/32],[-.5,9/32]].map(v=>ray(...v));
 const corners=rays.map(d=>show(add(start,mul(d,z/dot(d,axis)))));
 return {a,b,start,corners,distance,short};
}
// The camera we just cut away from, thinning out over the first second of the
// new shot. Like the camera trail, it keeps its world position in Wide view
// and its place beside the rocket in the close view.
function ghost(){
 const cut=cuts[shot];
 if(!shot)return;
 const fade=max(cut.intercut?.3:0,.6*(1-settle((frame-cut.start)/24/GHOST)));
 if(fade<.02)return;
 const s=frames[cut.start-1].sample,{a,b,corners}=station(s,shot-1,wide?sub(s.slice(1,4),p):null);
 ctx.save();ctx.globalAlpha=fade;
 for(const c of corners)line([a,c],'#d5dfc6',.8);
 line(corners,'#d5dfc6',.9,[],null,true);
 line([a,b],'#d5dfc6',.8,[2,5]);
 ctx.translate(...a);ctx.rotate(atan2(b[1]-a[1],b[0]-a[0]));
 ctx.setLineDash([]);ctx.strokeStyle='#d5dfc6';ctx.lineWidth=1.1;ctx.fillStyle='#10171f';
 ctx.beginPath();ctx.roundRect(-8,-5,11,10,2);ctx.moveTo(4,-2.5);ctx.lineTo(9,-5);ctx.lineTo(9,5);ctx.lineTo(4,2.5);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.restore();
}
function frustum(){
 ghost();
 const {a,b,start,corners,distance,short}=station(S,shot,null);
 const glow=ctx.createLinearGradient(...a,...b);glow.addColorStop(0,'#c6ee7821');glow.addColorStop(1,'#c6ee7802');
 for(let i=0;i<4;i++){
  line([a,corners[i],corners[(i+1)%4]],null,0,[],glow,true);
  line([a,corners[i]],'#c8f68185',.95);
 }
 line(corners,'#c7ee78ac',1.1,[],null,true);
 line([a,b],'#e2ffaf9c',1,[5,5]);
 const trail=[];
 for(let f=cuts[shot].start;f<=frame;f+=2){
  const s=frames[f].sample,old=wide?sub(add(s.slice(9,12),s.slice(1,4)),p):s.slice(9,12);
  trail.push(project(short?add(start,sub(old,eye)):old));
 }
 trail.push(a);line(trail,'#c7ee7870',1.15,[3,4]);
 return {a,b,distance,short};
}
function cameraLabel({a,b,distance:d,short}){
 const [x,y]=a;
 ctx.save();ctx.translate(x,y);ctx.rotate(atan2(b[1]-y,b[0]-x));ctx.fillStyle='#c7ee78';
 ctx.shadowBlur=12;ctx.shadowColor='#b5ec605e';ctx.beginPath();ctx.roundRect(-10,-6,13,12,2.2);ctx.fill();
 line([[5,-3],[11,-6],[11,6],[5,3]],null,0,[],'#c7ee78',true);ctx.restore();
 const close=d<65&&!wide;
 if(close){
  const off=x>w*.57?1:-1,k=mobile?42:72;
  line([[x,y-6],[x+off*k*.5,y-24],[x+off*k,y-24]],'#d3ff998c',1);
  label([x+off*(k+4),y-21],'Camera','#d2f795',off===1?'left':'right');
 }else{
  const t=mobile?'Cam \u00b7 ':'Camera \u00b7 ';
  const align=x<80?'left':x>w-80?'right':'center';
  label([x,y+(y>h*.71?-20:25)],t+distance(d),'#d0f497',align);
 }
}
function launcher(origin,t){
 const at=(x,y,z)=>add(origin,[x,y,z]);
 function box(x,y,z,a,b,c,top,front,side){
  const X=F[0]<0?x-a:x+a,Y=F[1]<0?y-b:y+b;
  poly([at(X,y-b,z),at(X,y+b,z),at(X,y+b,z+c),at(X,y-b,z+c)],front);
  poly([at(x-a,Y,z),at(x+a,Y,z),at(x+a,Y,z+c),at(x-a,Y,z+c)],side);
  poly([at(x-a,y-b,z+c),at(x+a,y-b,z+c),at(x+a,y+b,z+c),at(x-a,y+b,z+c)],top);
 }
 box(0,14,-12,49.55,59.45,.48,'#303943','#1d232b','#283240');
 box(0,14,-11.54,7,59,.04,'#0a1016','#152331','#192a3a');
 for(const s of [-1,1]){
  for(const k of [-10,10,29])box(15*s,k,-11.52,1.8,2.4,6.7,'#75818a','#606b74','#353d44');
  box(s*13.69,9.8,-4.82,6.85,24.4,7.62,'#7c858c','#515b61','#424950');
  for(let i=-13;i<35;i+=3.5)rod(at(s*20.56,i,-4.82),at(s*20.56,i,2.8),'#8e9496',.31);
  for(const y of [-10.725,20.525])box(0,y,-4.82,6.85,y<0?3.875:13.675,7.62,'#767f87','#545963','#3b434b');
 }
 const corners=[[-6,18.3],[6,18.3],[6,30.5],[-6,30.5]];
 const levels=[0,30,60,...Array.from({length:16},(_,i)=>80+20*i)].map(k=>2.8+k*.3048);
 const burnt='#954e39',lit='#c27556',iron='#603c35',white='#a7b0b7';
 box(0,25.5,2.8,2.45,2.1,115.824,'#bda797','#7a4b3c','#433433');
 for(let j=0;j<levels.length-1;j++){
  const z=levels[j],end=levels[j+1];
  for(let i=0;i<4;i++){
   const a=corners[i],b=corners[(i+1)%4];
   const hue=i===1||i===2?lit:iron;
   rod(at(...a,z),at(...b,end),hue,.43);
   rod(at(...b,z),at(...a,end),hue,.37);
   rod(at(...a,z),at(...b,z),hue,.62);
  }
  if(j%3===1)box(0,24.4,z,6.6,6.6,.77,'#cb8e6b',burnt,iron);
  if(j%2===0)box(-2.6,20.25,z+.46,1.6,1.77,3.35,'#eedac8','#cfc7b7','#757c81');
 }
 for(const [x,y] of corners)rod(at(x,y,2.8),at(x,y,118.624),x<0?burnt:lit,.9);
 for(let i=0;i<4;i++)rod(at(5-i*.58,30.85,2.8),at(5-i*.58,30.85,116),i%2?'#6b7680':'#bdc3c5',.29);
 box(0,24.4,117.6,7.7,7.05,1.14,'#daa27e','#b96040',burnt);
 box(0,24.4,118.75,2.8,2.7,4.7,'#d9d3c6','#b8b4ac','#7a8389');
 rod(at(0,24.4,122),at(0,24.4,136.25),white,.63);
 for(const k of [120.5,123.7])rod(at(0,-6,k),at(0,35,k),lit,.55);
 for(let y=-6;y<34;y+=3)rod(at(0,y,120.5),at(0,y+3,123.7),burnt,.34);
 for(const y of [-6,34])rod(at(0,y,123.7),at(0,24.4,130),white,.14);
 box(0,32,120.4,2.2,3.3,3.8,'#d8b399','#ea8253','#b65330');
 const starts=[-30,-16.2,-43200,.45,.45,.45,.45,.45,-300],dur=[9.9,7,8,6.4,7.4,7.7,8.4,9,10];
 [24,41.1,46,53,66,73,84,96,100.336].forEach((z,i)=>{
  const x=i===8?8.49:i<5?2.76:3.72,y=i===0?15.16:16.04,r=[5.168,5.168,5.06,5.27,5.27,3.5,3.5,2.13,1.49][i];
  const len=i===8?17.21:hypot(x,y-r);let u=clamp((t-starts[i]-.08)/(dur[i]-.08),0,1);
  u=u*u*(3-2*u);u+=.36*u*(1-u);
  const a=-atan2(x,y-r)*(1-u)+(i===8?pi:-87.5*pi/180)*u;
  const arm=(q,k)=>at(x+sin(a)*len*q,y-cos(a)*len*q,z+k);
  for(const k of [0,1.9])rod(arm(0,k),arm(1,k),k?lit:'#bfc2c2',.53);
  for(let j=0;j<6;j++)rod(arm(j/6,(j%2)*1.9),arm((j+1)/6,(1-j%2)*1.9),lit,.36);
  rod(arm(0,.9),at(x,18.5,z+.9),burnt,1.6);
  rod(arm(1,-.25),arm(1,2.3),white,1.35);
 });
}
function engines(B,t,pass){
 const gap=S[7],fire=pass==='plume',axis=B[2];
 const tilt=clamp(dot(F,axis),-1,1),sx=dot(R,axis),sy=dot(U,axis),side=hypot(sx,sy);
 const view=atan2(dot(F,B[1]),dot(F,B[0]));
 const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 function paint(g,stops){
  for(const [f,c] of stops)g.addColorStop(f,c);
  return g;
 }
 function linear(x,y,X,Y,stops){return paint(ctx.createLinearGradient(x,y,X,Y),stops)}
 function fill(c){ctx.fillStyle=c;ctx.fill()}
 function stroke(c,d){ctx.strokeStyle=c;ctx.lineWidth=d;ctx.stroke()}

 // Metres in the image plane. +y is downstream, +x is tangent to the
 // vehicle at the near meridian. Depth also offsets the apparent exit.
 function group(j){
  const lit=j?t>=163:t>=-4.9&&t<161.63;
  if(fire&&!lit)return;
  const z=j?42.24:-gap,orbit=j?2.665:4.6215,k=j?.98/1.82:1;
  const glowTimes=[-4.6,-4.4,-4.6,-4.5,-4.9];
  const heat=lit?(j?ease((t-163)*3):ease((t+4.9)*4)*ease((161.63-t)*4)):0;
  const len=j?clamp((t-163)*14,.1,47):clamp((t+4.95)*5,1,76);
  const [x,y]=project(mul(axis,z)),margin=(j?9:12)*scale;
  const tx=x-sx*scale*(fire?len:0),ty=y+sy*scale*(fire?len:0);
  const pad=fire?margin*2:margin;
  if(max(x,tx)<-pad||min(x,tx)>w+pad||max(y,ty)<-pad||min(y,ty)>h+pad)return;
  const roots=[];
  for(let i=0;i<5;i++){
   const a=pi/4+i*pi/2-view,r=i===4?0:orbit,d=r*cos(a);
   const power=j?heat:ease((t-glowTimes[i])*4)*ease(((i===4?135.20:161.63)-t)*4);
   roots.push({x:r*sin(a),y:d*tilt,d,a,power});
  }
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(atan2(sx,sy));
  ctx.scale(scale,scale);
  if(fire)plume(roots,j,k,heat,len);
  else{
   // Recessed thrust plate behind the sockets, visible from underneath.
   const deck=-(j?5.394:4.1)*side,r=j?5.02:4.2;
   if(tilt<0){
    ctx.beginPath();ctx.ellipse(0,deck,r,-r*tilt,0,0,tau);
    fill(linear(-r,0,r,0,[[0,'#242930'],[.28,'#585452'],[.6,'#272527'],[1,'#11151a']]));
   }
   for(const root of roots.sort((a,b)=>a.d-b.d)){
    ctx.save();ctx.translate(root.x,root.y);ctx.scale(k,k);
    bell(j,k,root,root.power);
    ctx.restore();
   }
  }
  ctx.restore();
 }

 function bell(j,k,root,heat){
  const px=scale*k,detail=px>4,close=px>11,edge=min(.17,.48/px);
  const s=side*(j?1.29:1),top=(j?5.46:5.14)*side/k;
  const radius=z=>1.82-z*(.12+.066*z);
  const neck=radius(3.58),shoulder=-3.58*s;
  // A half hoop on the near side of a surface of revolution.
  function arc(z,r){
   ctx.beginPath();ctx.ellipse(0,-z*s,r,r*abs(tilt),0,0,pi,tilt<0);
  }
  const metal=linear(-1.82,0,1.82,0,[
   [0,'#14171c'],[.08,'#525459'],[.19,'#a89986'],[.255,'#d9d3c4'],
   [.34,'#8c8275'],[.49,'#514944'],[.66,'#292a2f'],[.82,'#141a21'],
   [.94,'#605854'],[1,'#93806c']]);
  const bronze=linear(-1.9,0,1.9,0,[
   [0,'#544336'],[.19,'#e3c69e'],[.34,'#987453'],[.55,'#573a2b'],
   [.78,'#987860'],[.94,'#ebc493'],[1,'#5a4333']]);
  // Chamber, socket and paired turbine exhaust ducts.
  ctx.fillStyle=linear(-.99,0,.99,0,[[0,'#1b2025'],[.28,'#817e77'],[.53,'#343338'],[1,'#11161e']]);
  ctx.fillRect(-.93,-top,1.86,top+shoulder+.65*s);
  if(detail){
   for(const z of [3.68,3.95]){arc(z,.98);stroke('#a39783',.091)}
  }
  function duct(sign,front){
   const a=root.a+sign*pi/2,u=sin(a),v=cos(a)*tilt;
   if((cos(a)>0)!==front)return;
   function pipe(dx){
    ctx.beginPath();ctx.moveTo(1.06*u+dx,-top+1.06*v);
    ctx.bezierCurveTo(.91*u+dx,-2.9*s+v,1.86*u+dx,-2.12*s+1.7*v,1.32*u+dx,-1.64*s+1.32*v);
   }
   pipe(0);stroke('#191b20',.48);stroke(front?'#756d62':'#434447',.33);
   if(detail){pipe(-.08);stroke('#b4b1a78c',.105)}
  }
  if(!j){duct(-1,false);duct(1,false)}

  // A continuous quadratic flare between the chamber and the rolled lip.
  // The same meridians carry the jacket seams and specular reflections.
  function meridian(a,reverse){
   const u=sin(a),v=tilt*cos(a);
   ctx.quadraticCurveTo(1.6052*u,shoulder*.5+1.6052*v,
    (reverse?1.82:neck)*u,reverse?1.82*v:shoulder+neck*v);
  }
  ctx.beginPath();ctx.ellipse(0,0,1.82,1.82*abs(tilt),0,0,pi);
  meridian(-pi/2,false);
  ctx.ellipse(0,shoulder,neck,neck*abs(tilt),0,pi,tau);
  meridian(pi/2,true);ctx.closePath();
  fill(metal);stroke('#10151b',max(edge,.04));
  ctx.save();ctx.clip();
  fill(linear(0,shoulder-.1,0,.16+abs(tilt),[
   [0,'#080f19e6'],[.29,'#0d162049'],[.63,'#0a0c1414'],[1,'#32190f93']]));
  if(detail){
   // Sixteen gores, fixed in engine coordinates during orbit.
   for(let n=0;n<16;n++){
    const a=root.a+n*pi/8;
    if(cos(a)<.06)continue;
    ctx.beginPath();ctx.moveTo(1.82*sin(a),1.82*tilt*cos(a));
    meridian(a,false);stroke('#130e1066',.046);
    if(close){
     ctx.beginPath();ctx.moveTo(1.82*sin(a+.026),1.82*tilt*cos(a+.026));
     meridian(a+.026,false);stroke('#f6e7cb55',.027);
    }
   }
  }
  if(heat){
   ctx.globalAlpha=heat;
   ctx.fillStyle=linear(0,-2.85*s-1.6*abs(tilt)-.3,0,1.55*tilt+.14,[
    [0,'#ff762000'],[.64,'#fa68142c'],[1,j?'#ffd5a654':'#ff973eae']]);
   ctx.fillRect(-2,-5,4,7);
  }
  ctx.globalAlpha=ease(.5-root.d*.18);
  ctx.fillStyle='#09101c66';ctx.fillRect(-2,-5,4,7);
  ctx.restore();
  if(!j){duct(-1,true);duct(1,true)}
  function band(z,d){
   const r=radius(z)+d*.33;
   arc(z,r);stroke('#130f10c9',d+max(.065,edge));
   arc(z+.021,r);stroke(bronze,max(edge,d));
   if(close){arc(z+d*.43,r);stroke('#ffedce99',.024)}
  }
  if(px>1.1)band(1.62,.17);
  if(detail){band(2.52,.116);band(.18,.054)}
  if(close){
   for(const z of [1.46,1.91,3.18])band(z,.055);
   // Catch light on the manifold fasteners.
   ctx.beginPath();
   for(let n=0;n<48;n++){
    const a=root.a+n*pi/24;
    if(cos(a)<.25)continue;
    const x=1.51*sin(a),y=1.51*cos(a)*tilt-1.62*s;
    ctx.moveTo(x+.032,y);ctx.arc(x,y,.032,0,tau);
   }
   fill('#f7e3c291');
  }

  if(tilt<0){
   // Compress the bore into the exit ellipse. Its dark throat recedes
   // towards the chamber as the viewing angle becomes more oblique.
   ctx.save();ctx.scale(1,-tilt);
   ctx.beginPath();ctx.arc(0,0,1.825,0,tau);
   const off=-.74*side;
   fill(paint(ctx.createRadialGradient(0,off,.25,0,0,1.83),[
    [0,'#040509'],[.48,'#100e11'],[.78,'#2c1915'],[.94,'#674030'],[1,'#171316']]));
   if(detail&&-tilt*px>2){
    ctx.beginPath();
    for(let n=0;n<64;n++){
     const a=root.a+n*pi/32;
     ctx.moveTo(.98*sin(a),.48*off+.98*cos(a));ctx.lineTo(1.77*sin(a),1.77*cos(a));
    }
    stroke('#f6b46c35',.026);
    ctx.beginPath();ctx.arc(0,.28*off,1.47,0,tau);stroke('#ba794c66',.036);
   }
   if(heat){
    ctx.globalAlpha=heat;
    ctx.beginPath();ctx.arc(0,0,1.79,0,tau);
    fill(paint(ctx.createRadialGradient(0,off,0,0,0,1.8),[
     [0,'#fff8dc5c'],[.62,j?'#acdaff65':'#ff812970'],[.93,'#ffb562b0'],[1,'#fc623b45']]));
   }
   ctx.restore();
   ctx.beginPath();ctx.ellipse(0,0,1.82,-1.82*tilt,0,0,tau);
   stroke(bronze,max(.084,edge));
  }
  arc(.055,1.84);stroke('#231c1b',max(.17,edge*1.9));
  stroke(bronze,max(.105,edge*1.2));
  if(heat){ctx.globalAlpha=heat;stroke(j?'#fff2d1aa':'#ffda8ae6',max(.062,edge))}
 }

 function plume(roots,j,k,heat,len){
  if(!heat)return;
  const L=side*len,detail=scale*k,phase=t*(j?2.1:2.8);
  const projection=.38+.62*side;
  let intensity=projection*roots.reduce((v,r)=>v+r.power,0)/roots.length;
  ctx.globalCompositeOperation='lighter';
  // A two-circle gradient places peak radiance upstream of the centre.
  // Stretch and shear its footprint, keeping all four edges transparent.
  function gas(focus,colors){
   return paint(ctx.createRadialGradient(0,focus,0,0,0,1),colors);
  }
  const glow=gas(0,[[0,'#ffb15c91'],[.32,'#ff803543'],[.67,'#ff572012'],[1,'#ef531000']]);
  const core=gas(-.48,[[0,'#fffdf7ff'],[.4,j?'#d2eaffcf':'#fff2c5ee'],
   [.74,j?'#82baff60':'#ffb24e9c'],[.92,j?'#85afff18':'#ff792534'],[1,'#ff813000']]);
  const veil=gas(-.34,[[0,j?'#99c6ffe3':'#ffbc72d9'],[.55,j?'#769ee573':'#ff652b83'],
   [.82,j?'#959ceb28':'#ff542225'],[1,'#d8856200']]);
  function puff(g,x,y,rx,ry,alpha,lean=0){
   if(ry*scale<.08||alpha<.003)return;
   ctx.save();ctx.transform(rx,0,lean,ry,x,y);
   ctx.globalAlpha=intensity*alpha;ctx.fillStyle=g;
   ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  const reach=min(1,len/(10*k)),width=(j?7:9)*reach;
  puff(glow,0,min(L*.24,4),18*k,17*k,reach*(j?.46:1));
  puff(veil,0,L*.5,width*1.69,L*.5,j?.19:.38);
  if(!j){
   puff(core,0,L*.457,width*.91,L*.405,.78*reach);
   puff(glow,0,L*.58,width*1.25,L*.42,.38);
  }
  for(const root of roots){
   const {x,y,a,power}=root;
   if(!power)continue;
   intensity=power*projection;
   const b=min(L,14*k),spread=j?x*.13:0;
   // Short dark gas cushion at the lip, then individual white-hot cores.
   const start=min((j?.35:2.44)*side,b*.24);
   puff(glow,x,y+start*.62,3.1*k,2.65*k,.35);
   puff(core,x,y+start+b*.21,2.04*k,b*.22+abs(tilt)*k,.58);
   if(!j&&b>start+.1){
    // Blend the narrow column at each exit into the common plume.
    const length=b-start;
    puff(veil,x,y+start*.5,2.6,1.4+start*.8,.18);
    puff(core,x,y+start+length*.46,2.38,length*.54,.55);
    puff(veil,x*.92,y+start+length*.85,3.2,length*.69,.38,-x*.1);
   }
   puff(core,x+spread*b*.5,y+(b+start)*.5,2.46*k,(b-start)*.5,.86,spread*b*.5);
   const end=L*(.87+.07*sin(2*a+phase*.32)),drift=spread*end;
   puff(j?core:veil,x+drift*.5,y+end*.5,(j?4.5:3.6)*reach,end*.5,j?.45:.32,drift*.5);
  }
  intensity=heat*projection;
  // Advect soft filaments through the column. Their phase, width and
  // brightness depend only on scene time, including when seeking backwards.
  const count=detail<.75?0:mobile?9:detail<5?14:24;
  for(let i=0;i<count;i++){
   const u=(i+.5)/count,v=2*u-1;
   const q=phase*.31+i*2.4142,f=q-Math.floor(q);
   const d=.14+.73*f,r=min(.4*d,.128+.067*cos(i*7.1));
   const x=(j?L*.26*d:5.4*(1-.41*d))*v;
   const wave=sin(phase*.72+i*3.7+f*4);
   puff(i%3?veil:core,x+wave*.56,d*L,(.75+.37*cos(i*4.1))*(1+d),
    L*r,(j?.13:.22)*sin(pi*f)**2*(1-.52*f),j?L*.26*v*r:wave*.64);
  }
 }
 if((fire||pass==='f1')&&shot!==23)group(false);
 // J-2s stay fixed to the upper stage as the ring (S[8]) drops past.
 if(fire||(pass==='j2'&&gap>0))group(true);
}
function rocket(B,t){
 const axis=B[2],viewA=atan2(dot(F,B[1]),dot(F,B[0])),gap=S[7],ring=S[8];
 const point=(a,r,z)=>transform(B,r*cos(a),r*sin(a),z);
 const pos=z=>mul(axis,z);
 const rim=(a,r,z)=>project(point(a,r,z));
 const wrap=x=>x-tau*round(x/tau),facing=a=>cos(a-viewA);
 const steel=['#47505a','#828e9a','#d4dce4','#5a6470','#313b44'];
 const white=['#8995a3','#dce3e8','#fffcf1','#dadbd7','#757e89'];
 const black=['#1f242a','#252d35','#414344','#17191b','#080b0d'];
 // Key light from the viewer's upper left, matching the skin gradient.
 const L=norm(add(add(mul(F,.78),mul(R,-.5)),mul(U,.38)));
 const tone=(c,k)=>'rgb('+c.map(v=>round(min(255,max(0,v*k))))+')';
 // Slice cylindrical shells at the two visible tangent points, then shade
 // the curved strip continuously across its width.
 function skin(lo,hi,r1,r2,colors=white,checks=false){
  const left=viewA-pi/2,right=viewA+pi/2;
  const [x1,y1]=rim(left,r1,lo),[x2,y2]=rim(right,r1,lo);
  const paint=pal=>{const g=ctx.createLinearGradient(x1,y1,x2,y2);pal.forEach((c,i)=>g.addColorStop([0,.16,.36,.66,1][i],c));return g};
  const bright=paint(colors),dark=checks?paint(black):null;
  function panel(a,b,fill){
   const pts=[];const n=max(2,Math.ceil((b-a)*8));
   for(let j=0;j<=n;j++)pts.push(rim(a+(b-a)*j/n,r1,lo));
   for(let j=n;j>=0;j--)pts.push(rim(a+(b-a)*j/n,r2,hi));
   line(pts,fill,.32,[],fill,true);
  }
  panel(left,right,bright);
  if(checks)for(let i=-5;i<=5;i++){
   const a=max(left,i*pi/2),b=min(right,i*pi/2+pi/4);if(a<b)panel(a,b,dark);
  }
 }
 // Lit flat facet, culled when it faces away from the viewer.
 function face(pts,c,out){
  let n=norm(cross(sub(pts[2],pts[0]),sub(pts[3],pts[1])));
  if(dot(n,out)<0)n=mul(n,-1);
  if(dot(n,F)<=0)return;
  const col=tone(c,.42+.2*dot(n,F)+.5*max(0,dot(n,L)));
  line(pts.map(project),col,.5,[],col,true);
 }
 // Corrugation stringers (dense) or weld seams (sparse): shadow line plus highlight.
 function ribs(lo,hi,r1,r2=r1,n=8*max(2,min(18,round(r1*scale/3.2))),al=.3){
  for(const [o,col] of [[0,`rgba(28,38,50,${al})`],[.42,`rgba(255,255,255,${al*.8})`]]){
   ctx.beginPath();
   for(let i=0;i<n;i++){
    const a=(i+o)*tau/n;if(facing(a)<.06)continue;
    ctx.moveTo(...rim(a,r1+.015,lo));ctx.lineTo(...rim(a,r2+.015,hi));
   }
   ctx.strokeStyle=col;ctx.lineWidth=max(.3,min(1.4,scale*.045));ctx.setLineDash([]);ctx.stroke();
  }
 }
 // Ring frame with a lit upper lip and, at high zoom, a row of fasteners.
 function hoop(z,r=5.05,col='#4a5866a8',weight=.1){
  const arc=dz=>Array.from({length:25},(_,j)=>rim(viewA-pi/2+pi*j/24,r,z+dz));
  line(arc(0),col,max(.45,scale*weight));
  if(scale>5)line(arc(weight),'#ffffff66',max(.4,scale*weight*.5));
  if(scale*r>45){
   const n=round(r*13),q=max(.45,scale*.022);ctx.beginPath();
   for(let i=0;i<n;i++){
    const a=i*tau/n;if(facing(a)<.12)continue;
    const p=rim(a,r,z-weight*1.7);ctx.moveTo(p[0]+q,p[1]);ctx.arc(p[0],p[1],q,0,tau);
   }
   ctx.fillStyle='#66727ecc';ctx.fill();
  }
 }
 // Painted panel wrapped on the hull, clipped at the limbs and fading into the skin shading.
 function patch(a0,a1,lo,hi,col,r1=5.05,r2=r1,stroke=null){
  const d=wrap((a0+a1)/2-viewA),h=(a1-a0)/2,p=max(d-h,-pi/2),q=min(d+h,pi/2);if(p>=q)return;
  const n=max(2,Math.ceil((q-p)*10)),pts=[];
  for(let j=0;j<=n;j++)pts.push(rim(viewA+p+(q-p)*j/n,r1,lo));
  for(let j=n;j>=0;j--)pts.push(rim(viewA+p+(q-p)*j/n,r2,hi));
  ctx.globalAlpha=min(1,.35+.8*cos((p+q)/2));line(pts,stroke,.4,[],col,true);ctx.globalAlpha=1;
 }
 function pipe(a,r,lo,hi,w=.26,col='#b4bcc2'){
  if(facing(a)<-.12)return;
  rod(point(a,r,lo),point(a,r,hi),'#46505a',w);
  rod(point(a,r+.02,lo+w/2),point(a,r+.02,hi-w/2),col,w*.5);
 }
 const cap=(z,r,col)=>dot(F,axis)>.02&&line(Array.from({length:40},(_,j)=>rim(j*tau/40,r,z)),'#20262c',.5,[],col,true);
 // Engine fairing lofted as a rounded half-cone, with a swept double-wedge stabilizer on its ridge.
 function fin(a){
  const er=point(a,1,0),et=point(a+pi/2,1,0),q=(r,w,z)=>add(point(a,r,z-gap),mul(et,w));
  const g=(u,s)=>q(4.8+1.98*s*cos(u*pi/2),1.55*s**.6*sin(u*pi/2),11.3-7.2*s);
  const hull=()=>{
   for(let i=0;i<5;i++)for(let j=0;j<6;j++){
    const u0=j/3-1,u1=u0+1/3,s0=i/5,s1=s0+.2,f=(u0+u1)*pi/4;
    face([g(u0,s0),g(u1,s0),g(u1,s1),g(u0,s1)],i===4?[150,158,166]:[226,229,228],add(mul(er,cos(f)),mul(et,sin(f))));
   }
   if(scale>4&&facing(a)>0)for(const s of [.4,.8])line(Array.from({length:9},(_,j)=>project(g(j/4-1,s))),'#55616c80',max(.4,scale*.04));
  };
  const blade=()=>{
   const A=q(5.4,0,9.1),T=q(9.2,0,5.35),C=q(9.62,0,3.7),D=q(6.7,0,3.95);
   for(const s of [-1,1]){
    const M=q(6.25,.3*s,6.3),N=q(9.42,.06*s,4.45),c=s>0?[62,67,72]:[224,227,226];
    face([A,T,N,M],c,mul(et,s));face([M,N,C,D],c,mul(et,s));
   }
   rod(q(5.45,0,9.05),q(6.8,0,4.1),'#aeb7bd',.2);
   rod(A,T,'#eef1f0',.07);rod(T,C,'#8d979f',.07);
  };
  if(facing(a)<0){blade();hull()}else{hull();blade()}
 }
 function decals(){
  for(let k=0;k<4;k++){
   const a=pi*k/2+3*pi/8;
   if(shot!==23){
    patch(a-.345,a+.345,29.107-gap,30.94-gap,'#f3f1ea');
    for(let i=0;i<13;i+=2)patch(a-.345,a+.345,30.80-i*.141-gap,30.94-i*.141-gap,'#b72c24');
    patch(a-.345,a-.075,29.95-gap,30.94-gap,'#183d72');
    if(scale>10&&facing(a-.21)>.26){
     ctx.fillStyle='#fffcf4';ctx.beginPath();
     for(let i=0;i<9;i++)for(let j=0;j<6-i%2;j++){
      const theta=a-.345+.27*(1+i%2+j*2)/12,z=30.94-gap-(i+1)*7*1.83/130;
      if(facing(theta)<.04)continue;
      for(let k=0;k<10;k++){
       const d=(k%2?.01177:.0308)*1.83,phi=k*pi/5;
       const xy=rim(theta-d*sin(phi)/5.03,5.055,z+d*cos(phi));
       if(k)ctx.lineTo(...xy);else ctx.moveTo(...xy);
      }
      ctx.closePath();
     }
     ctx.fill();
    }
   }
   for(const [word,angle,z,step,size] of [['USA',a,17.38-gap,1.97,1.83],['UNITED STATES',a-pi/4,63.32,.928,.88]]){
    const c=facing(angle);
    if((shot===23&&word==='USA')||c<.25||scale*size<1.15)continue;
    const up=project(pos(1)),base=project(pos(0));
    ctx.save();ctx.fillStyle='#b63e30';ctx.globalAlpha=min(1,(c-.2)*2.2);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 20px Arial,Helvetica,sans-serif';
    [...word].forEach((char,i)=>{
     const [x,y]=rim(angle,5.065,z-step*i);
     ctx.save();ctx.translate(x,y);ctx.rotate(atan2(up[0]-base[0],base[1]-up[1]));ctx.scale(size*scale*c/20,size*scale/20);ctx.fillText(char,0,0);ctx.restore();
    });ctx.restore();
   }
  }
 }
 engines(B,t,'plume');
 if(shot!==23){
  const fins=[0,1,2,3].map(i=>pi/4+i*pi/2);
  fins.filter(a=>facing(a)<0).forEach(fin);
  engines(B,t,'f1');
  skin(4.1-gap,5.12-gap,4.2,5.04,steel);
  skin(5.12-gap,18.77-gap,5.03,5.03,white,true);
  skin(18.77-gap,39.13-gap,5.03,5.03);
  skin(39.13-gap,42.656-gap,5.03,5.03,white,true);
  ribs(4.1-gap,5.12-gap,4.2,5.04,24);
  ribs(5.33-gap,11.98-gap,5.03);ribs(18.71-gap,25.345-gap,5.03);ribs(39.14-gap,42.6-gap,5.03);
  ribs(11.98-gap,18.71-gap,5.03,5.03,16,.14);ribs(25.345-gap,39.14-gap,5.03,5.03,16,.14);
  for(const z of [5.33,6.79,10.32,11.98,18.71,25.345,39.14,42.084,42.60])hoop(z-gap);
  if(gap>.01){cap(42.656-gap,5.03,'#2c3238');cap(42.5-gap,4.3,'#767d84')}
  for(const a of fins){pipe(a,5.1,18.78-gap,38.99-gap);pipe(a-.3,5.08,11.98-gap,39.1-gap,.12)}
  fins.filter(a=>facing(a)>=0).sort((a,b)=>facing(a)-facing(b)).forEach(fin);
 }
 if(gap>0)engines(B,t,'j2');
 const T=45.145-ring,turn=max(0,t-192.8),angle=pi/30*(turn-.5*(1-Math.exp(-2*turn)));
 if(ring>.01){
  const m=basis(angle,-.48*angle,.61*angle),v=(a,r,z)=>add(pos(T),transform(B,...transform(m,r*cos(a),r*sin(a),z)));
  const sides=Array.from({length:48},(_,i)=>[i*tau/48,(i+1)*tau/48]).sort((a,b)=>dot(F,sub(v(a[0],5,0),v(b[0],5,0))));
  for(const [a,b] of sides){
   const inside=dot(F,sub(v(a,5,0),pos(T)))<0,odd=round(a*48/tau)%2;
   const col=inside?(odd?'#5e5b53':'#55524b'):Math.floor(a*4/pi+.001)%2?(odd?'#dcdcd6':'#d0d0ca'):(odd?'#272b2f':'#1e2226');
   poly([v(a,5,-2.49),v(b,5,-2.49),v(b,5,2.49),v(a,5,2.49)],col);
   rod(v(a,5,2.49),v(b,5,2.49),'#cbcbc5',.18);rod(v(a,5,-2.49),v(b,5,-2.49),'#8f9498',.12);
  }
 }else{
  skin(42.656,47.634,5.03,5.03,white,true);ribs(42.656,47.634,5.03);hoop(45.145);
  for(let k=0;k<4;k++)pipe(k*pi/2+pi/8,5.2,44.6,46.3,.42,'#d8dcdc');
 }
 skin(47.634,48.57,5.03,5.03,white,true);skin(48.57,49.12,5.03,5.03,black);
 skin(49.12,66.913,5.03,5.03);skin(66.913,69.86,5.03,4.148,white,true);
 skin(69.86,72.691,4.148,3.3);skin(72.691,83.41,3.3,3.3);
 skin(83.41,85.697,3.3,3.3,black);skin(85.697,87.767,3.3,3.3);
 skin(87.767,94.232,3.3,1.956);skin(94.232,98.347,1.956,1.956,steel);
 skin(98.347,101.83,1.975,.48);
 // Corrugated skirts, tapered interstages, tank welds and adapter panel joints.
 ribs(47.634,49.12,5.03);ribs(64.63,66.913,5.03);ribs(66.913,69.86,5.03,4.148);ribs(69.86,72.691,4.148,3.3);
 ribs(72.691,74.61,3.3);ribs(81.95,83.41,3.3);
 ribs(49.12,64.63,5.03,5.03,16,.13);ribs(74.61,81.95,3.3,3.3,12,.13);
 ribs(85.697,87.767,3.3,3.3,8,.3);ribs(87.767,94.232,3.3,1.956,8,.3);
 for(const z of [47.63,49.12,64.63,66.91])hoop(z);
 hoop(69.86,4.17);
 for(const z of [72.69,74.61,81.95,83.41,85.69,87.767])hoop(z,3.34);
 hoop(91,2.65,'#4a586690',.06);
 for(let k=0;k<5;k++)pipe(k*tau/5+.3,5.12,47.9,50.6,.5,'#e4e6e2');
 pipe(1.02,5.1,49.3,66.7,.3);pipe(4.1,5.08,49.2,64.6,.1);
 pipe(1,3.36,74.7,81.9,.24);
 for(const o of [0,pi]){pipe(.2+o,3.5,72.95,74.5,.6,'#e6e8e4');pipe(1.9+o,3.42,72.8,73.6,.36)}
 // Service module: foil sectors, radiator panels and RCS quads.
 ribs(94.232,98.347,1.956,1.956,24,.22);
 for(let k=0;k<8;k++){
  const a=k*pi/4+.2;
  patch(a+.07,a+pi/4-.07,97.15,98.15,'#f1f2ec',1.962,1.962,'#7f8a94');
  if(k%4===1)patch(a+.1,a+.68,94.75,96.75,'#e9ece6',1.962,1.962,'#7f8a94');
  if(k%2===0&&facing(a)>-.15){
   rod(point(a,1.96,96.95),point(a,2.2,96.95),'#30363c',.34);
   for(const [da,dz] of [[.13,0],[-.13,0],[0,.3],[0,-.3]])rod(point(a,2.2,96.95),point(a+da,2.26,96.95+dz),'#c9ced2',.1);
  }
 }
 hoop(94.232,1.975,'#3c4650a8',.06);hoop(97,1.97,'#3c46508a',.04);hoop(98.347,1.99,'#3c4650a8',.07);
 // Command module boost cover: gores, seams, hatch and window.
 ribs(98.347,101.83,1.975,.48,8,.2);
 hoop(99.4,1.54,'#5462709c',.04);hoop(100.6,1.02,'#5462709c',.04);
 patch(.38,.82,99,99.75,'#d5d8d2',1.71,1.39,'#59636d');patch(.53,.67,99.3,99.52,'#2b343c',1.58,1.49);
 // Launch escape tower: four legs with ring and diagonal bracing, far sides first.
 const leg=(a,z)=>point(a,.98-.36*(z-100.9)/3.05,z);
 for(const i of [0,1,2,3].sort((p,q)=>facing(pi/2+p*pi/2)-facing(pi/2+q*pi/2))){
  const a=pi/4+i*pi/2,b=a+pi/2,c=facing(a+pi/4)>0?'#e6e8e3':'#9aa2a8';
  rod(leg(a,100.9),leg(a,103.95),c,.11);rod(leg(b,100.9),leg(b,103.95),c,.11);
  for(let j=0;j<3;j++){
   const z=101+j*.98;
   rod(leg(a,z+.98),leg(b,z+.98),c,.06);rod(leg(j%2?b:a,z),leg(j%2?a:b,z+.98),c,.06);
  }
 }
 for(let k=0;k<4;k++)rod(point(k*pi/2,.45,104.5),point(k*pi/2,.86,103.75),'#3b4249',.3);
 skin(103.88,104.58,.809,.336);skin(104.58,110,.336,.336);
 skin(108.45,108.95,.342,.342,black);
 skin(110,110.646,.336,.054);
 for(const z of [104.58,106.4,110])hoop(z,.35,'#5462709c',.03);
 decals();
}
})();
