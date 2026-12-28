/* The expanded player has its own clock. It returns to the same frame in
   the article, even when a visitor explores a separate model in between. */
window.launchTheater=function(opts){
 'use strict';
 const {root,lang,reduced,inline,finish,names,tracks,partFrame,duration}=opts;
 const dialog=document.createElement('dialog'),limit=(x,a,b)=>Math.min(b,Math.max(a,x));
 dialog.className='launch-wide';
 const paths={
  close:'M6 6l12 12M6 18L18 6',minus:'M5 12h14',plus:'M5 12h14M12 5v14',
  play:'M7 5l11 7-11 7z',pause:'M8 6v12M16 6v12',replay:'M4 10a8.1 8.1 0 1 1 2 8M4 4v6h6M11 9l4 3-4 3z',
  fit:'M3 9V4h6M3 15v5h6M21 9V4h-6M21 15v5h-6'
 };
 const btn=k=>'<button type="button" data-ui="'+k+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg></button>';
 dialog.innerHTML='<div class="wide-window"><div class="wide-head"><strong><b></b><span></span></strong><div>'+btn('minus')+'<output></output>'+btn('plus')+btn('fit')+btn('close')+'</div></div>'+
  '<div class="wide-field"><div class="wide-media"><canvas></canvas><video muted playsinline disablepictureinpicture preload="none"></video></div><span class="wide-notice" hidden></span></div>'+
  '<div class="wide-controls"><div class="wide-strip"></div><div class="wide-playback">'+btn('play')+
  '<div class="wide-line"><div><i></i></div><input type="range" min="0" max="601" step="1" value="0"></div><time></time></div>'+
  '<div class="wide-meta"><strong></strong><span></span></div></div></div>';
 root.append(dialog);
 const q=s=>dialog.querySelector(s),field=q('.wide-field'),media=q('.wide-media'),movie=q('video'),poster=q('canvas');
 const seek=q('input'),track=q('.wide-line'),parts=q('.wide-strip'),notice=q('.wide-notice'),head=q('.wide-head span');
 const ctrls=Object.fromEntries([...dialog.querySelectorAll('[data-ui]')].map(b=>[b.dataset.ui,b]));
 const led=q('.wide-meta strong'),hint=q('.wide-meta span'),opt={preventScroll:true};
 const pad=n=>String(n).padStart(2,'0');
 const keys=[28,62,99,135,164,201,234,272,308,344,384,435,491,539,576];
 keys.forEach(f=>{
  const mark=document.createElement('s');mark.style.left=f*100/601+'%';track.firstChild.append(mark)
 });
 let at=0,go=false,part=0,viewer=null,update=0,lastFrame=-1,quality='',wanted=0,loading=false;
 let x=0,y=0,zoom=1,vis=false,sender,hideTimer=0;
 const fingers=new Map();
 const tile=names.map((name,i)=>{
  const btn=document.createElement('button');
  btn.type='button';btn.innerHTML='<span></span><b>'+pad(i+1)+'</b>';
  btn.addEventListener('click',()=>openPart(i+1));
  parts.append(btn);
  return btn
 });
 function title(el,t){el.title=t;el.setAttribute('aria-label',t)}
 function localize(){
  head.textContent=lang('Launch assembly','发射场搭建');
  dialog.setAttribute('aria-label',head.textContent);
  hint.textContent=lang('Drag to pan · Scroll or pinch to zoom · Select a part for 3D','拖动平移 · 滚轮或双指缩放 · 点击部件进入三维视图');
  title(ctrls.minus,lang('Zoom out','缩小'));
  title(ctrls.plus,lang('Zoom in','放大'));
  title(ctrls.fit,lang('Fit to window','还原视图'));
  title(ctrls.close,lang('Back to the film','回到主片'));
  title(seek,lang('Assembly time','场景搭建进度'));
  tile.forEach((b,i)=>{
   title(b,pad(i+1)+' · '+lang(...names[i])+' · 3D');
   b.style.setProperty('--part',[1,4,6,8,10,13].includes(i+1)?'#6bdcff':'#b9e769');
   b.firstChild.style.backgroundImage='url("assets/lift/builders/'+pad(i+1)+'.webp")'
  })
 }
 function updatePlay(){
  const key=go?'pause':at>=duration-1/24-.0001?'replay':'play';
  ctrls.play.dataset.state=key;
  ctrls.play.querySelector('path').setAttribute('d',paths[key]);
  title(ctrls.play,key==='play'?lang('Play assembly','播放搭建过程'):key==='replay'?lang('Replay assembly','重新播放搭建过程'):lang('Pause assembly','暂停搭建'))
 }
 function refresh(force=false){
  const frame=limit(Math.floor(at*24+.0001),0,601);
  if(frame===lastFrame&&!force)return;
  lastFrame=frame;
  const a=at<22.5?at*.8:at-4.5;
  seek.value=String(frame);track.style.setProperty('--wide-at',frame/6.01+'%');
  const time='0:'+pad(Math.floor(at))+' / 0:25';
  q('time').textContent=time;
  seek.setAttribute('aria-valuetext',time);
  const active=[];
  tracks.forEach(([id,start,end],i)=>{
   const k=Math.round(95*partFrame(a,i)),hot=a>=start&&a<end;
   if(hot)active.push(pad(id)+' '+lang(...names[i]));
   tile[i].classList.toggle('is-building',hot);
   tile[i].firstChild.style.backgroundPosition=(k%12)*100/11+'% '+Math.floor(k/12)*100/7+'%';
   tile[i].style.setProperty('--done',(k/95)*100+'%')
  });
  led.textContent=active.join('  ·  ')||lang('All 14 parts','全部 14 个部件')
 }
 function status(s=''){
  notice.hidden=!s;notice.textContent=s
 }
 function tick(){
  update=0;
  if(!dialog.open||part||!go)return;
  if(!loading&&!movie.seeking&&movie.readyState>=2){at=movie.currentTime;refresh()}
  update=requestAnimationFrame(tick)
 }
 function resume(){
  if(!dialog.open||part||!go||loading||document.hidden)return;
  movie.play().catch(e=>{
   if(e.name==='NotAllowedError'){go=false;updatePlay()}
  });
  if(!update)update=requestAnimationFrame(tick)
 }
 function stop(){
  movie.pause();cancelAnimationFrame(update);update=0;
  if(!loading&&movie.readyState>=2&&!movie.seeking)at=movie.currentTime
 }
 function jump(t,run=false){
  stop();go=run;at=limit(t,0,duration);
  if(movie.readyState>=1&&!loading)movie.currentTime=Math.min(at,duration-.006);
  else wanted=at;
  refresh(true);updatePlay();resume()
 }
 function toggle(){
  if(part)return;
  if(go){stop();go=false;updatePlay();refresh();return}
  if(at>=duration-1/24-.0001){reset();jump(0,true)}
  else{go=true;updatePlay();resume()}
 }
 function visible(){
  if(!dialog.open||loading||movie.readyState<2||movie.seeking)return;
  media.classList.add('ready');
  clearTimeout(hideTimer);status()
 }
 function load(hd){
  loading=true;wanted=at;quality=hd?'HD':'4K';
  q('.wide-head b').textContent=quality;
  movie.src=hd?(inline.currentSrc||inline.src):'assets/lift/expanded.mp4?v=assembly1';
  movie.load();
  clearTimeout(hideTimer);hideTimer=setTimeout(()=>{if(loading)status(lang('Loading the assembly…','正在载入搭建动画…'))},700)
 }
 movie.muted=true;
 movie.onloadedmetadata=()=>{
  if(!dialog.open)return;
  loading=false;
  movie.currentTime=Math.min(wanted,duration-.006);
  resume()
 };
 movie.onseeked=movie.onloadeddata=movie.onplaying=movie.oncanplay=visible;
 movie.onended=()=>{
  stop();go=false;at=duration;refresh(true);updatePlay()
 };
 movie.onerror=()=>{
  if(!dialog.open)return;
  if(quality==='4K'){load(true);return}
  clearTimeout(hideTimer);loading=false;stop();go=false;updatePlay();
  status(lang('Video unavailable. Select a part below for 3D.','暂时无法播放，可选择下方部件查看三维模型。'))
 };
 function openPart(n){
  if(!part){stop();fingers.clear()}
  if(!viewer)viewer=window.launchInspector(field,{
   lang,reduced,onMode:()=>{},step:s=>openPart((part-1+s+14)%14+1),close:closePart,play:closePart
  });
  part=n;dialog.classList.add('has-part');
  viewer.show(n,lang(...names[n-1]));
  const back=q('[data-act=exit]');
  back.dataset.back=quality;
  back.querySelector('path').setAttribute('d','M20 12H4M11 5l-7 7 7 7');
  tile.forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===n)));
  field.querySelector('.part-inspector').focus(opt)
 }
 function closePart(){
  const old=part;if(!old)return;
  viewer.hide();part=0;dialog.classList.remove('has-part');position();
  tile[old-1].focus(opt);tile[old-1].setAttribute('aria-pressed','false');resume()
 }
 function position(){
  const w=field.clientWidth,h=field.clientHeight;
  if(part||!w||!h)return;
  const fw=Math.min(w,h*16/9),fh=fw*9/16;
  const limX=Math.max(fw*.12,fw*zoom/2-w*.35),limY=Math.max(fh*.12,fh*zoom/2-h*.35);
  x=limit(x,-limX,limX);y=limit(y,-limY,limY);
  media.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+zoom+')';
  q('output').textContent=zoom.toFixed(1)+'×';
  ctrls.minus.disabled=zoom<=1;ctrls.plus.disabled=zoom>=6
 }
 function scale(f,px=0,py=0){
  const before=zoom;zoom=limit(zoom*f,1,6);
  x=px+(x-px)*zoom/before;y=py+(y-py)*zoom/before;
  position()
 }
 function reset(){x=y=0;zoom=1;position()}
 const offset=(px,py)=>{
  const r=field.getBoundingClientRect();return [px-r.left-r.width/2,py-r.top-r.height/2]
 };
 const span=()=>{const [a,b]=fingers.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
 field.onpointerdown=e=>{
  if(part||e.button!==0)return;
  field.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  ctrls.play.focus(opt)
 };
 field.onpointermove=e=>{
  const p=fingers.get(e.pointerId);if(part||!p)return;
  const d=fingers.size>1?span():0,dx=e.clientX-p.x,dy=e.clientY-p.y;
  p.x=e.clientX;p.y=e.clientY;
  if(d){
   const [a,b]=fingers.values();
   scale(span()/d,...offset((a.x+b.x)/2,(a.y+b.y)/2))
  }
  x+=dx/(d?2:1);y+=dy/(d?2:1);position()
 };
 field.onpointerup=field.onpointercancel=field.onlostpointercapture=e=>fingers.delete(e.pointerId);
 field.onwheel=e=>{
  if(part)return;
  e.preventDefault();scale(Math.exp(-limit(e.deltaY*(e.deltaMode?15:1),-180,180)*.0025),...offset(e.clientX,e.clientY))
 };
 field.ondblclick=e=>{if(!part){if(zoom>1)reset();else scale(2,...offset(e.clientX,e.clientY))}};
 new ResizeObserver(position).observe(field);
 ctrls.minus.onclick=()=>scale(.8);ctrls.plus.onclick=()=>scale(1.25);ctrls.fit.onclick=reset;
 ctrls.close.onclick=leave;ctrls.play.onclick=toggle;
 seek.oninput=()=>jump(+seek.value/24);
 dialog.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Escape'){e.stopPropagation();e.preventDefault();part?closePart():leave();return}
  if(part||e.target===seek&&e.key!==' ')return;
  if(e.key===' '&&e.target.closest('button')&&e.target!==ctrls.play&&e.target.matches(':focus-visible'))return;
  const fn=({' ':toggle,0:reset,'+':ctrls.plus.onclick,'=':ctrls.plus.onclick,'-':ctrls.minus.onclick,
    ArrowLeft:()=>jump(at-2,go),ArrowRight:()=>jump(at+2,go),ArrowUp:()=>jump(at+2,go),ArrowDown:()=>jump(at-2,go)})[e.key];
  if(fn){e.preventDefault();e.stopPropagation();fn()}
 };
 dialog.oncancel=e=>{e.preventDefault();part?closePart():leave()};
 document.addEventListener('visibilitychange',()=>{
  if(!dialog.open||part)return;
  if(document.hidden){vis=go;stop()}else if(vis){vis=false;resume()}
 });
 function leave(){
  if(!dialog.open)return;
  stop();fingers.clear();if(part){part=0;viewer.hide()}
  clearTimeout(hideTimer);
  dialog.close();dialog.classList.remove('has-part');document.documentElement.classList.remove('has-wide');
  movie.removeAttribute('src');movie.load();
  finish(Math.min(at,duration),go&&at<duration-1/24-.0001);
  sender?.focus(opt)
 }
 return {
  get open(){return dialog.open},
  show(time,source,still,advance){
   if(dialog.open)return;
   tile.forEach(b=>b.removeAttribute('aria-pressed'));
   sender=source;vis=false;lastFrame=-1;
   go=advance;at=limit(time,0,duration);localize();
   poster.width=1920;poster.height=1080;
   const ctx=poster.getContext('2d');
   if(inline.readyState>=2&&Math.abs(inline.currentTime-at)<.16)ctx.drawImage(inline,0,0,1920,1080);
   else if(still?.naturalWidth)ctx.drawImage(still,0,0,1920,1080);
   media.classList.remove('ready');status();dialog.showModal();document.documentElement.classList.add('has-wide');
   reset();refresh(true);updatePlay();ctrls.play.focus(opt);
   if(!reduced()){
    const r=source.getBoundingClientRect();
    dialog.animate([{clipPath:'inset('+[r.top,innerWidth-r.right,innerHeight-r.bottom,r.left].map(v=>Math.round(Math.max(v,0))+'px').join(' ')+')'},{clipPath:'inset(0px)'}],{duration:490,easing:'cubic-bezier(.18,.82,.24,1)'})
   }
   load(false)
  }
 }
};
