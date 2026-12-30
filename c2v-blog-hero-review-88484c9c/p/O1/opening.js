const SITE = '/nano-code2video-harness-blog/';
const W = 1280, H = 720, FPS = 24, HOLD = 60/FPS, END = 12;
const query = new URLSearchParams(location.search), zh = query.get('lang') === 'zh';
const $ = sel => document.querySelector(sel), lang = (en, cn) => zh ? cn : en;
const stage = $('#stage'), c = $('canvas').getContext('2d', {alpha:false});
const slider = $('input'), button = $('button'), movie = document.createElement('video');
const cyan = '#70e4ff', lime = '#cdf782', white = '#fffdf8', gold = '#ffda92', night = '#060b13';
const clamp = n => Math.max(0,Math.min(1,n)), mix = (a,b,k) => a+(b-a)*k;
const smooth = n => n*n*(3-2*n), ease = (s,a,b) => smooth(clamp((s-a)/(b-a)));
const fade = (k,fn,g=c) => {
  if(k<=0) return;
  g.save(); g.globalAlpha *= clamp(k); fn(); g.restore();
};
const surface = () => {
  const el = document.createElement('canvas');
  el.width=W; el.height=H;
  return el.getContext('2d');
};
const font = (size,face='sans',weight=500) => {
  const serif = face==='serif';
  const family = serif ? '"Source Serif", "Songti SC", "Noto Serif CJK SC", serif' :
    (face==='mono'?'"Geist Mono", monospace':'"DM Sans","PingFang SC","Microsoft YaHei",system-ui,sans-serif');
  size=Math.max(size,minFont);
  c.font = (serif&&!zh?'italic ':'')+weight+' '+size+'px '+family;
  c.textBaseline='middle';
};
function write(str,x,y,col=white,align='center') {
  c.fillStyle=col; c.textAlign=align; c.fillText(str,x,y);
}
function disk(x,y,r,col,width=0) {
  c.beginPath(); c.arc(x,y,r,0,2*Math.PI);
  if(width){c.strokeStyle=col; c.lineWidth=width; c.stroke()}
  else {c.fillStyle=col; c.fill()}
}
function line(points,col,width=2) {
  c.beginPath(); points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.strokeStyle=col; c.lineWidth=width; c.stroke();
}
function halo(g,x,y,r,color) {
  const grad=g.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,color); grad.addColorStop(1,color.slice(0,7)+'00');
  g.fillStyle=grad; g.fillRect(x-r,y-r,r*2,r*2);
}
function shadow(radius=8) {
  c.shadowColor='#010713f0'; c.shadowBlur=radius; c.shadowOffsetY=2;
}
let small=false, minFont=0;
const size = (a,b) => small ? b : a;
const arms = new Image(), rocket = new Image();
function loadArt(){
  const css = document.createElement('link');
  css.rel='stylesheet'; css.href=SITE+'assets/fonts.css';
  const fonts = new Promise((ok,fail)=>{css.onload=ok;css.onerror=fail}).then(()=>
    Promise.all(['italic 480 52px "Source Serif"','550 30px "DM Sans"','550 18px "Geist Mono"'].map(s=>document.fonts.load(s))));
  document.head.append(css);
  rocket.src=SITE+'assets/lift/builders/06.webp';
  arms.src=SITE+'assets/lift/builders/05.webp';
  movie.muted=true; movie.playsInline=true; movie.preload='auto';
  const loaded=new Promise((ok,fail)=>{movie.onloadeddata=ok;movie.onerror=fail});
  movie.src=SITE+'assets/lift/steam.mp4';
  return Promise.all([loaded,rocket.decode(),arms.decode(),fonts]);
}

// The filmed camera and both wire passes share a single 61-frame stream.
function pass(g,index){
  g.drawImage(movie,index%2*W,Math.floor(index/2)*H,W,H,0,0,W,H);
}
const film=surface(), wire=surface(), plume=surface(), focus=surface(), mask=surface();
let platesReady=false;
function holdPlates(){
  if(platesReady) return;
  pass(film,0); pass(wire,2); pass(plume,1);
  plume.save(); plume.globalCompositeOperation='multiply';
  plume.fillStyle='#97c8ed'; plume.fillRect(0,0,W,H); plume.restore();
  fade(.48,()=>wire.drawImage(plume.canvas,0,0),wire);
  wire.save(); wire.globalCompositeOperation='screen';
  wire.fillStyle='#05101b'; wire.fillRect(0,0,W,H); wire.restore();
  // Hold a feathered core of real exhaust, missing from the wire plates.
  focus.save(); focus.translate(636,462); focus.scale(1,2.85);
  const g=focus.createRadialGradient(0,0,1,0,0,68);
  g.addColorStop(0,'#fff');g.addColorStop(.38,'#fffc');g.addColorStop(1,'#fff0');
  focus.fillStyle=g;focus.fillRect(-68,-68,136,136);focus.restore();
  focus.save();focus.globalCompositeOperation='source-in';pass(focus,0);focus.restore();
  platesReady=true;
}
function tint(path,col,k){
  fade(k,()=>{
    c.globalCompositeOperation='multiply';c.fillStyle=col; c.fill(path);
  });
}
const stack = new Path2D('M636 109 L640 142 646 159 646 194 652 208 652 326 658 346 651 363 619 363 614 344 620 325 620 208 626 194 626 160 632 142 Z');
const tower = new Path2D('M654 300 L680 275 685 249 692 274 718 283 722 547 652 547 Z');
const swings = new Path2D('M649 297 H672 V478 H649 Z M678 314 H728 V335 H678 Z');
function background(s,rise,arm,all,dim){
  if(s<HOLD){pass(c,0);return}
  holdPlates();
  const reach=1-ease(s,HOLD,4)+ease(s,7.88,8.68);
  if(reach>=1)c.drawImage(film.canvas,0,0);
  else {
    c.drawImage(wire.canvas,0,0);
    fade(all*.9,()=>c.drawImage(plume.canvas,0,0));
    fade(all*.26,()=>{
      c.globalCompositeOperation='screen'; c.drawImage(wire.canvas,0,0);
      halo(c,638,591,260,'#76d6ff5b');
    });
    const edge=mix(442,103,rise);
    const sweep=c.createLinearGradient(636,edge-65,636,edge+48);
    sweep.addColorStop(0,white);sweep.addColorStop(1,cyan);
    tint(stack,sweep,1);
    tint(tower,'#b1ea78',arm);
    tint(swings,'#c6ff40',arm);
    fade(.23+.68*rise,()=>c.drawImage(focus.canvas,0,0));
    fade(rise,()=>{
      c.globalCompositeOperation='screen';halo(c,636,301,173,'#2abfff33');halo(c,636,393,135,'#ffb35548');
    });
    fade(arm,()=>{
      c.globalCompositeOperation='screen';halo(c,689,376,128,'#c6fa5844');
    });
    if(reach>0){
      // A travelling soft edge centered on the engine bell, identical in either direction.
      const r=1080*reach;
      mask.clearRect(0,0,W,H);
      mask.drawImage(film.canvas,0,0);
      const pool=mask.createRadialGradient(636,365,Math.max(0,r-336),636,365,r);
      pool.addColorStop(0,'#fff');pool.addColorStop(.42,'#fffc');pool.addColorStop(1,'#fff0');
      mask.save();mask.globalCompositeOperation='destination-in';mask.fillStyle=pool;
      mask.globalAlpha=clamp(r/235);mask.fillRect(0,0,W,H);mask.restore();
      c.drawImage(mask.canvas,0,0);
    }
  }
  fade(dim,()=>{c.fillStyle='#040b14dd';c.fillRect(0,0,W,H)});
}

function localScrim(x,y,rx,ry){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const grad=c.createRadialGradient(0,0,.06,0,0,1);
  grad.addColorStop(0,'#030812f7');grad.addColorStop(.5,'#030812d9');
  grad.addColorStop(.74,'#0308128c');grad.addColorStop(1,'#03081200');
  c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore();
}
function kicker(str,y,col=gold) {
  font(size(21,39),'mono',550);
  c.letterSpacing=zh?'3px':'1.8px';
  const w=c.measureText(str).width/2;
  write(str,640,y,col);
  c.letterSpacing='0px';
  for(const d of [-1,1])line([[640+d*(w+18),y],[640+d*(w+74),y]],col+'99',size(1.6,3));
}
function hook(s){
  const swap=ease(s,2.72,3.05), y=small?62:54;
  const a=lang('One written brief','一份书面简报'), b=lang('Coding agents','编程智能体'), right=lang('A film rendered from code','用代码渲染的影片');
  font(size(32,46),'sans',580);shadow();
  const before=c.measureText(a).width, after=c.measureText(b).width, w=c.measureText(right).width;
  const x=(W-w+mix(before,after,swap))/2;
  fade(1-ease(s,2.72,2.9),()=>write(a,x-54,y-19*swap,gold,'right'));
  fade(ease(s,2.84,3.05),()=>write(b,x-54,y+19*(1-swap),cyan,'right'));
  line([[x-30,y],[x+30,y]],white,3);
  line([[x+18,y-11],[x+30,y],[x+18,y+11]],white,3);
  write(right,x+54,y,white,'left');
}
const rows=zh ? [
  ['“拍下','火箭','缓缓','升空','的','最初','几秒，'],
  ['还有','塔架','摆臂','向后','收起','的','瞬间。”']
] : [
  ['“the ','slow ','first ','seconds ','of ','the ','rise,'],
  ['the ','arms ','of ','the ','tower ','swinging ','back”']
];
function quote(s,rise,arm){
  const left=small?101:118, labelY=small?507:518;
  localScrim(413,696,small?1030:840,small?235:224);
  fade(.55,()=>localScrim(240,555,439,177));
  shadow(7);
  font(size(21,39),'mono',550); c.letterSpacing='2px';
  line([[left,labelY],[left+53,labelY]],gold,small?4:2);
  write(lang('BRIEF EXCERPT','简报节选'),left+75,labelY,gold,'left');
  c.letterSpacing='0px';
  font(zh?size(45,54):size(52,58),'serif',490);
  rows.forEach((row,i)=>{
    const y=(small?578:582)+i*(small?75:68), w=row.map(word=>c.measureText(word).width);
    const x0=left-(i?0:c.measureText('“').width);
    const [lo,hi]=zh?(i?[1,3]:[1,4]):(i?[0,5]:[5,7]);
    const hot=i?arm:rise, color=i?lime:cyan;
    let x=x0;
    row.forEach((word,j)=>{
      const at=(j+7*i-1)*.124+(i ? .13 : 0);
      const reveal=ease(s,at-.14,at+.18);
      fade(reveal,()=>{
        const tagged=j>=lo&&j<hi;
        write(word,x,y+11*(1-reveal),white,'left');
        if(tagged)fade(hot,()=>write(word,x,y,color,'left'));
      });
      x+=w[j];
    });
    const start=x0+w.slice(0,lo).reduce((a,b)=>a+b,0);
    const len=c.measureText(row.slice(lo,hi).join('').trim().replace(/,$/,'')).width;
    fade(hot,()=>line([[start,y+32],[start+len*hot,y+32]],color,small?5:3));
  });
}

// Both builder atlases hold a 12 by 8 grid of views, read left to right.
function detail(s,id,x,y,r,col,close){
  const left=id===6;
  const frame=left?mix(70,85,ease(s,4.03,5.58)):mix(9,60,ease(s,4.77,6.55));
  const draw=n=>c.drawImage(left?rocket:arms,n%12*152+20,Math.floor(n/12)*114+1,112,112,x-r,y-r,2*r,2*r);
  fade(1-ease(close,.5,.96),()=>{
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.clip();
    const index=Math.floor(frame);
    draw(index);fade(frame-index,()=>draw(index+1));
  });
  fade(1-ease(s,6.57,6.79),()=>{
    shadow(11);
    font(size(29,41),'sans',610);
    write(left?lang('Saturn V','土星五号'):lang('Swing arms','塔架摆臂'),left?332:948,260+size(143,172),col);
  });
}

// prologueParts IDs and anchors, adjusted to the frozen crown and arm. Last column is the group slot.
const pins=[
  [12,.195,.376,154,189,0], [6,.497,.344,510,150,3], [14,.4835,.431,427,232,2],
  [7,.481,.482,328,318,1], [8,.4935,.501,410,406,9], [9,.4974,.658,493,492,10],
  [10,.470,.727,344,553,8], [1,.335,.871,198,580,7], [4,.545,.398,798,231,4],
  [5,.516,.446,924,305,5], [3,.537,.551,858,405,11], [11,.5595,.576,943,512,13],
  [13,.811,.566,1134,349,6], [2,.539,.811,832,623,12]
];
function builders(s,collect){
  const peel=ease(s,9.46,9.95), bloom=ease(s,6.76,7.4), arrive=ease(s,6.8,7.18);
  const close=ease(s,6.41,7.0), spread=size(56,78);
  const radius=mix(size(11,16),size(14,21),collect);
  for(const [id,u,v,px,py,slot] of pins){
    const featured=id===6||id===5, start=id===6?4.03:4.7;
    const k=featured?ease(s,start,start+.36):arrive;
    if(!k)continue;
    const ax=W*u,ay=H*v;
    const ox=featured?mix(ax,mix(id===6?332:948,px,close),k):mix(ax,px,bloom);
    const oy=featured?mix(ay,mix(260,py,close),k):mix(ay,py,bloom);
    const x=mix(ox,640+(slot%7-3)*spread,collect);
    const y=mix(oy,492+Math.floor(slot/7)*spread,collect);
    const col=id===3||id===5?lime:cyan;
    const inset=featured?1-close:0;
    fade(k*(1-peel),()=>{
      const w=small?4:2;
      const points=[[mix(ax,x,peel),mix(ay,y,peel)],[x,y]];
      line(points,'#07141fd9',w+3);
      line(points,col+'ef',w);
      const [a,b]=points[0], end=w*(1+inset)+1;
      disk(a,b,end+2,night);disk(a,b,end,col);
    });
    fade(k,()=>{
      const r=mix(radius,size(108,129),inset)*(.45+.55*k);
      halo(c,x,y,3*radius,col+'42');
      disk(x,y,r+4*(1-collect),night);
      disk(x,y,r,col);
      if(inset>0)detail(s,id,x,y,r,col,close);
      if(col===lime)fade(collect,()=>disk(x,y,r,cyan));
      fade(1-collect,()=>disk(x,y,r+5-3*inset,col,2+size(1,3)*inset));
    });
  }
}
function count(){
  fade(.49,()=>localScrim(1109,63,452,266));
  shadow(8);
  const numberSize=size(142,146), wordSize=size(38,44);
  const words=lang('builder agents','位搭建智能体');
  font(wordSize,'sans',630);
  const right=W-48-c.measureText(words).width;
  font(numberSize,'sans',650);
  const left=right-c.measureText('14').width-22;
  const x=(left+W-48)/2;
  font(size(23,39),'mono',580);
  c.letterSpacing='2px';
  write(lang('LIFTOFF SCENE','升空场景'),x,small?50:51,white);
  c.letterSpacing='0px';
  font(numberSize,'sans',650);
  write('14',left,small?153:138,cyan,'left');
  font(wordSize,'sans',630);
  write(words,right,small?128:117,white,'left');
  font(size(36,44),'sans',500);
  write(lang('in parallel','并行工作'),right,small?183:166,white,'left');
}
function handoff(s,k){
  const x=640, y=238+24*(1-k);
  fade(ease(s,9.86,10.18),()=>{
    shadow(10);
    kicker(lang('THE WRITTEN BRIEF','书面简报'),101,gold);
    const arrow=ease(s,9.91,10.32);
    line([[x,136],[x,136+40*arrow]],gold,3);
    line([[x-10,126+40*arrow],[x,136+40*arrow],[x+10,126+40*arrow]],gold,3);
  });
  fade(k,()=>{
    shadow(10);
    const title=lang('1 Showrunner agent','1 位总导演智能体');
    font(size(73,83),'sans',565);
    const left=x-c.measureText(title).width/2-28;
    halo(c,left,y,86,'#ffd47852');
    disk(left,y,20,gold);disk(left,y,29,gold+'aa',2);
    write(title,left+58,y,white,'left');
  });
}
function draw(s){
  const rise=ease(s,3.9,4.41), arm=ease(s,4.68,5.12), all=ease(s,6.2,7.45);
  const read=1-ease(s,6.42,6.8), show=ease(s,6.7,6.97), fold=ease(s,9.46,10.53);
  const dim=ease(s,9.48,10.41);
  background(s,rise,arm,all,dim);
  fade(1-ease(s,6.14,6.51),()=>hook(s));
  fade(read,()=>quote(s,ease(s,3.75,4.1),ease(s,4.5,4.92)));
  if(s>4)builders(s,fold);
  fade(show*(1-ease(s,9.57,9.86)),count);
  fade(ease(s,10.25,10.5),()=>{
    shadow();
    kicker(lang('LIFTOFF BUILDERS','升空场景的搭建智能体'),410,white);
  });
  handoff(s,ease(s,9.98,10.35));
}

let time=0, playing=false, last=0, raf=0, revision=0, initialized=false;
window.__ready=false;
window.__clock=()=>time;
document.documentElement.lang=zh?'zh-CN':'en';
document.title=lang('Apollo 11 · Liftoff','阿波罗 11 号 · 升空');
const timecode=t=>'0:'+String(Math.floor(t)).padStart(2,'0');
$('#duration').textContent=timecode(END);
slider.max=END;
slider.setAttribute('aria-label',lang('Seek','播放进度'));
$('canvas').setAttribute('aria-label',lang(
  'Apollo 11, rendered from code. Coding agents work from a written brief. 14 builder agents worked in parallel on Liftoff.',
  '阿波罗 11 号升空，由代码渲染。编程智能体根据书面简报制作影片，其中 14 位搭建智能体并行搭建升空场景。'));
function controls(){
  const title=playing?lang('Pause','暂停'):time>=END?lang('Replay','重播'):lang('Play','播放');
  button.setAttribute('aria-label',title);
  button.title=title;
  $('path').setAttribute('d',playing?'M6 4h4v16H6zm8 0h4v16h-4z':time>=END?
    'M12 4a9 9 0 1 1-8.9 10h2.6a6.4 6.4 0 1 0 6.3-7.4V10L5 5.3 12 .7Z':'M6 3l15 9L6 21z');
}
function paint(){
  const width=stage.clientWidth;
  small=width<725; minFont=Math.ceil(11*W/width);
  draw(time);
  slider.value=time;
  slider.style.setProperty('--played',(100*time/END)+'%');
  $('#elapsed').textContent=timecode(time);
}
function pause(){
  playing=false;movie.pause();cancelAnimationFrame(raf);controls();
}
function tick(now){
  if(!playing)return;
  if(time<HOLD){
    time=movie.ended?HOLD:Math.min(HOLD,movie.currentTime);
    if(time>=HOLD)movie.pause();
  } else time=Math.min(END,time+Math.max(0,now-last)/1000);
  last=now;
  paint();
  if(time>=END)pause();else raf=requestAnimationFrame(tick);
}
function play(){
  if(!initialized||playing)return;
  if(time>=END)return seek(0,true);
  playing=true;controls();
  if(time<HOLD)movie.play().catch(()=>{if(playing)pause()});
  last=performance.now();raf=requestAnimationFrame(tick);
}
async function seek(target,resume=false){
  const rev=++revision;
  pause();
  time=Math.max(0,Math.min(END,Number(target)||0));
  const frame=Math.floor(Math.min(time,HOLD)*FPS+1e-6);
  const wanted=Math.min((frame+.98)/FPS,Math.max(time,(frame+.08)/FPS));
  if(movie.seeking||Math.floor(movie.currentTime*FPS)!==frame||Math.abs(movie.currentTime-wanted)>1/FPS){
    const arrived=new Promise(ok=>movie.addEventListener('seeked',ok,{once:true}));
    movie.currentTime=wanted;
    await arrived;
  }
  if(rev!==revision)return;
  paint(); controls();
  if(resume)play();
}
function toggle(){if(playing)pause();else play()}
button.onclick=stage.onclick=toggle;
slider.oninput=()=>seek(slider.value);
document.addEventListener('keydown',e=>{
  if(!initialized||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key===' '&&e.target!==button){e.preventDefault();toggle()}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();seek(time+(e.key==='ArrowRight' ? .25 : -.25));
  }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause()});
window.addEventListener('resize',()=>{if(initialized&&!movie.seeking)paint()});
loadArt().then(async()=>{
  await seek(query.get('t'));
  initialized=true;
  slider.disabled=button.disabled=false;
  window.__ready=true;
  if(!query.has('t'))play();
}).catch(err=>{
  $('#error').hidden=false;
  $('#error').textContent=lang('Unable to load local artwork.','本地素材加载失败。');
  console.error(err);
});
