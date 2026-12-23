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
 <div class="av-range"><div class="av-track"></div><input type="range" min="0" max="1826" step="1" value="902" aria-label="Launch film frame"></div>
 <div class="av-time"></div></div><div class="av-chapters"></div></div>`;
const get=k=>host.querySelector('.av-'+k), canvas=get('plot'), ctx=canvas.getContext('2d',{alpha:false});
const preview=get('inset').querySelector('canvas').getContext('2d'),readouts=get('data').querySelectorAll('b'), slider=host.querySelector('input');
const pi=Math.PI,tau=2*pi,{cos,sin,hypot,atan2,abs,min,max,round}=Math;
const clamp=(x,a,b)=>max(a,min(b,x)),add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=a=>mul(a,1/max(.000001,hypot(...a))),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const pad=n=>String(n).padStart(2,'0'),clock=f=>pad(Math.floor(f/1440))+':'+pad(Math.floor(f/24)%60);
const distance=d=>abs(d)>=1000?(d/1000).toFixed(2)+' km':d.toFixed(1)+' m';
const sceneT=t=>'T'+(t<0?'\u2212':'+')+abs(t).toFixed(2)+' s';
const chapters=[[0,'Pad'],[2,'Ignition'],[9,'Liftoff'],[15,'Ascent'],[21,'Separation']];
let cuts,trajectory,frames=[],frame=902,shot=-1,S,p,eye,F,R,U,w,h,mobile,cx,cy,scale,az,el,zoom,dx,dy,wide=false,pan=false,playing=false,visible=false,last=0,raf=0,dirty=true;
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
 }
 readouts[0].textContent=sceneT(S[0]); readouts[1].textContent=distance(p[2]);readouts[2].textContent=+S[16].toFixed(1)+' mm';
 slider.value=frame;slider.setAttribute('aria-valuetext',clock(frame)+', '+cuts[shot].title+', frame '+(frame+1));
 get('track').style.setProperty('--read',(frame/1826*100)+'%');
 get('time').innerHTML=clock(frame)+'<span> / 01:16</span>';
 get('prev').disabled=shot===0; get('next').disabled=shot===cuts.length-1;
 showFilm();redraw();
}
function play(on){
 playing=on; last=0;
 const b=get('play');b.title=on?'Pause ascent':'Play ascent';b.setAttribute('aria-label',b.title);b.innerHTML=svg(on?'pause':'play');
 if(on&&frame===1826){frame=0;sync()}redraw();
}
function seek(f){play(false);frame=clamp(f,0,1826);sync()}
function tick(now){
 if(playing&&visible){
  if(!last)last=now;
  const n=Math.floor((now-last)*.024);
  if(n>0){last+=n/.024;frame=min(1826,frame+n);sync();if(frame===1826)play(false)}
 }
 if(dirty&&visible&&S){dirty=false;draw()}
 raf=playing&&visible?requestAnimationFrame(tick):0;
}
function redraw(){dirty=true;if(visible&&!raf&&frames.length)raf=requestAnimationFrame(tick)}
function changeZoom(factor){zoom=clamp(zoom*factor,.25,18);get('in').disabled=zoom>=18;get('out').disabled=zoom<=.25;redraw()}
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
  changeZoom(hypot(x-other[0],y-other[1])/max(1,hypot(a[0]-other[0],a[1]-other[1])));
  dx+=(x-a[0])/2;dy+=(y-a[1])/2;
 }else if(pan||e.shiftKey||e.buttons===2){dx+=x-a[0];dy+=y-a[1]}
 else {az-=(x-a[0])*.009;el=clamp(el+(y-a[1])*.007,-1.45,1.45)}
 pointers.set(e.pointerId,[x,y]);redraw();
};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
canvas.oncontextmenu=e=>e.preventDefault();
canvas.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey||document.activeElement===canvas){e.preventDefault();changeZoom(Math.exp(-e.deltaY*.0025))}},{passive:false});
canvas.onkeydown=e=>{
 const op={ArrowLeft:()=>az-=.12,ArrowRight:()=>az+=.12,ArrowUp:()=>el=min(1.45,el+.09),ArrowDown:()=>el=max(-1.45,el-.09),'+':()=>changeZoom(1.2),'=':()=>changeZoom(1.2),'-':()=>changeZoom(1/1.2),Home:()=>reset(),' ':()=>play(!playing)}[e.key];
 if(op){e.preventDefault();op();redraw()}
};
new ResizeObserver(redraw).observe(canvas);
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
let started=false;
new IntersectionObserver(([e])=>{
 visible=e.isIntersecting;
 if(visible&&!started){started=true;load()}
 if(!visible&&playing)play(false);redraw();
},{rootMargin:'180px'}).observe(host);
window.addEventListener('apollo:camera',e=>{
 if(!started){started=true;load()}
 if(frames.length){reset(false);seek(Math.round(e.detail.frame)-1)}
});
function load(){
 try{
  const data=window.apolloAscentData;
  cuts=data.cuts;trajectory=data.trajectory;
  cuts.forEach((c,shot)=>{
   c.start=frames.length;for(const sample of c.samples)frames.push({sample,shot});
   const mark=document.createElement('i');mark.style.width=c.samples.length/1827*100+'%';get('track').append(mark);
  });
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
function draw(){
 w=canvas.clientWidth;h=canvas.clientHeight;mobile=w<=610;
 const ratio=min(2.4,max(1.5,devicePixelRatio||1));
 const W=round(w*ratio),H=round(h*ratio);
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.lineJoin='round';ctx.lineCap='round';
 const yaw=az+(!wide&&shot>=15?-1.61:0);
 F=[cos(yaw)*cos(el),sin(yaw)*cos(el),sin(el)];R=[-sin(yaw),cos(yaw),0];U=cross(F,R);
 const t=S[0],padMode=shot<15,start=mul(p,-1),B=basis(...S.slice(4,7)),axis=B[2];
 let center,span;
 if(wide){
  const pts=[start,eye,mul(axis,111),[0,0,0],add(start,[0,24,136]),add(start,[0,0,-16])];
  const bounds=v=>{const z=pts.map(a=>dot(v,a));return [(min(...z)+max(...z))/2,max(...z)-min(...z)]};
  const [mx,sx]=bounds(R),[my,sy]=bounds(U);
  center=add(mul(R,mx),mul(U,my));scale=zoom*min((mobile?.74:.61)*w/max(60,sx),(mobile?.49:.69)*h/max(120,sy));
 }else{
  span=padMode?max(165,141+p[2]):shot===23?115:shot===16?286:shot===18?212:166+S[7];
  center=padMode?[0,0,58-.54*p[2]]:mul(axis,shot===23?72-.44*S[8]:shot===16?-18:shot===18?24:46-.45*S[7]);
  scale=(mobile?.56:.81)*h/span*zoom;
  if(!padMode)scale=min(scale,w*.72/span*zoom);
 }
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
 cameraLabel(cam);
 const unit=10**Math.floor(Math.log10(70/scale)),d=unit*(70/scale/unit>=5?5:70/scale/unit>=2?2:1);
 const x=w-(mobile?16:26),y=h-(mobile?105:84);
 line([[x-d*scale,y-4],[x-d*scale,y],[x,y],[x,y-4]],'#a3b2c4',1);
 label([x-d*scale/2,y-8],(d>=1000?d/1000+' km':+d.toPrecision(2)+' m'),'#b6bfca');
 get('guide').textContent=(pan?'Drag to pan':'Drag to orbit')+(cam.short?' \u00b7 Camera distance shortened':wide?' \u00b7 True scale':'');
}
function frustum(){
 const q=S.slice(13,16),rw=S[12],rot=v=>add(v,mul(cross(q,add(cross(q,v),mul(v,rw))),2));
 const lens=S[16],gate=S[17],power=shot===17?19.9:shot===19?5.74:1;
 function ray(x,y){
  const a=(x+S[18])*gate/lens,b=(y+S[19])*gate/lens,r=hypot(a,b);
  const factor=power===1?1:Math.tan((r-r*r*r/3)/power)/(r||1);
  return norm(rot([a*factor,b*factor,-1]));
 }
 const axis=ray(0,0),distance=hypot(...eye),short=!wide&&distance>270;
 const aimDepth=shot===23?max(6,2+S[8]):max(2,-dot(eye,axis));
 const aim=add(eye,mul(axis,aimDepth));
 // In the close view, move a distant station down its own central ray.
 // The four corner directions and the lens shift stay unchanged.
 const reach=short?min(aimDepth,(mobile?.39:.317)*w*zoom/scale,156,
  max(12,((mobile?.765:.81)*h-project(aim)[1]+dy)/max(.00001,dot(axis,U)*scale))):aimDepth;
 const start=short?sub(aim,mul(axis,reach)):eye;
 const a=project(start),b=project(aim),z=short?min(reach*.83,83):wide&&distance>150?reach*.49:reach;
 const rays=[[-.5,-9/32],[.5,-9/32],[.5,9/32],[-.5,9/32]].map(v=>ray(...v));
 const corners=rays.map(d=>project(add(start,mul(d,z/dot(d,axis)))));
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
 const burnt='#ab5037',lit='#ec8058',iron='#713626',white='#acb4b9';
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
function rocket(B,t){
 const axis=B[2],viewA=atan2(dot(F,B[1]),dot(F,B[0]));
 const point=(a,r,z)=>transform(B,r*cos(a),r*sin(a),z);
 const pos=z=>mul(axis,z);
 const rim=(a,r,z)=>project(point(a,r,z));
 const steel=['#47505a','#828e9a','#d4dce4','#5a6470','#313b44'];
 const white=['#8995a3','#dce3e8','#fffcf1','#dadbd7','#757e89'];
 const black=['#1f242a','#252d35','#414344','#17191b','#080b0d'];
 const gap=S[7],ring=S[8];
 // Slice cylindrical shells at the two visible tangent points, then shade
 // the curved strip continuously across its width. Roll checks use the
 // vehicle's own azimuth, independent of the inspection camera.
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
 function hoop(z,r=5.05,col='#5462709c',weight=.12){
  line(Array.from({length:25},(_,j)=>rim(viewA-pi/2+pi*j/24,r,z)),col,max(.45,scale*weight));
 }
 function decaling(){
  for(let k=0;k<4;k++){
   const a=pi*k/2+3*pi/8;
   if(shot!==23&&cos(a-viewA)>.35){
    const flag=(left,right,top,bot,color)=>poly([point(a+left,5.05,top-gap),point(a+right,5.05,top-gap),point(a+right,5.05,bot-gap),point(a+left,5.05,bot-gap)],color);
    for(let i=0;i<13;i+=2)flag(-.345,.345,30.94-i*.141,30.80-i*.141,'#b72c24');
    flag(-.345,-.075,30.94,29.95,'#183d72');
   }
   for(const [word,angle,z,step,size] of [['USA',a,17.38-gap,1.97,1.83],['UNITED STATES',a-pi/4,63.32,.928,.88]]){
    if((shot===23&&word==='USA')||cos(angle-viewA)<.35||scale*size<1.15)continue;
    const up=project(pos(1)),base=project(pos(0));
    ctx.save();ctx.fillStyle='#b63e30';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 20px sans-serif';
    [...word].forEach((char,i)=>{
     const [x,y]=rim(angle,5.065,z-step*i);
     ctx.save();ctx.translate(x,y);ctx.rotate(atan2(up[0]-base[0],base[1]-up[1]));ctx.scale(size*scale*cos(angle-viewA)/20,size*scale/20);ctx.fillText(char,0,0);ctx.restore();
    });ctx.restore();
   }
  }
 }
 function exhaust(z,len,r,shade){
  const a=project(pos(z)),b=project(pos(z-len));
  const dx=b[0]-a[0],dy=b[1]-a[1];if(hypot(dx,dy)<.1)return;
  ctx.save();ctx.translate(...a);ctx.rotate(atan2(dy,dx));ctx.globalCompositeOperation='lighter';
  const l=hypot(dx,dy),width=scale*r;
  const flare=ctx.createRadialGradient(0,0,0,0,0,width*3.3);flare.addColorStop(0,'#ff902394');flare.addColorStop(1,'#ea5e0200');
  dotAt([0,0],width*3.3,flare);
  for(let i=0;i<30;i++){
   const y=sin(i*18.941)*width*.79,dist=l*(.55+.45*cos(i*5.01+frame*.15));
   const g=ctx.createLinearGradient(0,0,dist,0);g.addColorStop(0,'#fff3b058');g.addColorStop(.34,shade);g.addColorStop(1,'#ff632000');
   line([[0,y-width*.38],[dist,y*1.6],[0,y+width*.38]],null,0,[],g,true);
  }
  ctx.restore();
 }
 if(t>=-4.9&&t<161.63)exhaust(-gap,clamp((t+4.95)*5,1,76),6.18,'#ff741e37');
 if(t>=163)exhaust(43,clamp((t-163)*14,.1,47),3.68,'#749ff525');
 if(shot!==23){
  for(let i=0;i<5;i++){
   const a=pi/4+i*pi/2,r=i===4?0:4.62;
   const left=point(a,r,-gap),right=point(a,r,4.95-gap);
   rod(left,right,'#363a3d',2.1);
   for(let j=0;j<7;j++)rod(point(a,r,j*.47-gap),point(a,r,(j+1)*.47-gap),j%2?'#b3a28d':'#776e63',3.64-j*.34);
  }
  skin(4.1-gap,5.12-gap,4.2,5.04,steel);
  skin(5.12-gap,18.77-gap,5.03,5.03,white,true);
  skin(18.77-gap,39.13-gap,5.03,5.03);
  skin(39.13-gap,42.656-gap,5.03,5.03,white,true);
  for(const z of [5.33,6.79,10.32,11.98,18.71,25.345,39.14,42.084,42.60])hoop(z-gap);
  for(let i=0;i<4;i++){
   const a=pi/4+i*pi/2;
   if(cos(a-viewA)<-.45)continue;
   const q=(r,z,v=0)=>point(a+v,r,z-gap);
   poly([q(4.7,3.8),q(9.60,3.65),q(9.12,5.2),q(5,10.26)],'#c3ccd2');
   poly([q(4.7,11.3),q(4.95,4.1,-.27),q(6.6,4.1)],'#dce1e2');
   poly([q(4.7,11.3),q(6.6,4.1),q(4.95,4.1,.27)],'#828d96');
   rod(q(5.1,18.78),q(5.1,38.99),'#a2a9ad',.26);
  }
 }
 if(gap>0)for(let i=0;i<5;i++){
  const a=pi/4+i*pi/2,r=i===4?0:2.665;
  rod(point(a,r,43.3),point(a,r,47.7),'#8c8c86',1.88);
 }
 const T=45.145-ring,turn=max(0,t-192.8),angle=pi/30*(turn-.5*(1-Math.exp(-2*turn)));
 if(ring>.01){
  const m=basis(angle,-.48*angle,.61*angle),v=(a,r,z)=>add(pos(T),transform(B,...transform(m,r*cos(a),r*sin(a),z)));
  const sides=Array.from({length:48},(_,i)=>[i*tau/48,(i+1)*tau/48]).sort((a,b)=>dot(F,sub(v(a[0],5,0),v(b[0],5,0))));
  for(const [a,b] of sides){
   const inside=dot(F,sub(v(a,5,0),pos(T)))<0;
   const col=inside?'#5e5b53':Math.floor(a*4/pi+.001)%2?'#d9d9d3':'#22262a';
   poly([v(a,5,-2.49),v(b,5,-2.49),v(b,5,2.49),v(a,5,2.49)],col);
   rod(v(a,5,2.49),v(b,5,2.49),'#cbcbc5',.18);
  }
 }else skin(42.656,47.634,5.03,5.03,white,true);
 skin(47.634,48.57,5.03,5.03,white,true);skin(48.57,49.12,5.03,5.03,black);
 skin(49.12,66.913,5.03,5.03);skin(66.913,69.86,5.03,4.148,white,true);
 skin(69.86,72.691,4.148,3.3);skin(72.691,83.41,3.3,3.3);
 skin(83.41,85.697,3.3,3.3,black);skin(85.697,87.767,3.3,3.3);
 skin(87.767,94.232,3.3,1.956);skin(94.232,98.347,1.956,1.956,steel);
 skin(98.347,101.83,1.975,.48);skin(103.88,104.58,.809,.336);skin(104.58,110,.336,.336);
 skin(110,110.646,.336,.054);
 for(let i=0;i<4;i++){
  const a=pi/4+i*pi/2;
  rod(point(a,1.03,100.53),point(a,.71,103.94),'#d9dcd8',.104);
  rod(point(a,1,101.37),point(a+pi/2,.76,103.88),'#b8bec3',.07);
 }
 for(const z of [47.63,49.12,64.63,66.91])hoop(z);
 for(const z of [72.69,74.61,81.95,85.69,87.767])hoop(z,3.34);
 decaling();
}
})();
