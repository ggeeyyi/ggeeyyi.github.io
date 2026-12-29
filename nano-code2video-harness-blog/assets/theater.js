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
 dialog.innerHTML='<div class="wide-window"><div class="wide-head"><strong><div class="wide-mode"><button data-ui="movie" type="button"><b>4K</b></button><button type="button" data-ui="world"></button></div><span></span></strong><div>'+btn('minus')+'<output></output>'+btn('plus')+btn('fit')+btn('close')+'</div></div>'+
  '<div class="wide-field"><div class="wide-media"><canvas></canvas><video muted playsinline disablepictureinpicture preload="none"></video></div><canvas class="wide-world" hidden></canvas><div class="wide-views" hidden></div><span class="wide-notice" hidden></span></div>'+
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
  btn.type='button';btn.innerHTML='<span class="waits" style="--n:'+i+'"></span><b>'+pad(i+1)+'</b>';
  btn.addEventListener('click',()=>openPart(i+1));
  btn.addEventListener('pointerenter',e=>{
   if(e.pointerType==='mouse'&&dialog.open&&!part)window.launchInspector.intent(i+1)
  });
  btn.addEventListener('pointerleave',()=>window.launchInspector.intent(0));
  btn.addEventListener('pointerdown',()=>window.launchInspector.fetch?.(i+1));
  parts.append(btn);
  return btn
 });
 function title(el,t){el.title=t;el.setAttribute('aria-label',t)}
 const surface=q('.wide-world'),views=q('.wide-views');
 let world=null,in3d=false,stamp=null,busy=false,hideWorld=0;
 const preset=[['track','Follow','跟拍'],['wide','Full scene','全景'],['top','Overhead','俯视'],['engines','Engines','发动机']];
 function readout(z,mode){
  if(!in3d)return;
  if(views.lastChild.disabled!==(at<9.32))views.lastChild.disabled=at<9.32;
  const out=q('output'),value=z.toFixed(1)+'×';
  if(out.textContent!==value)out.textContent=value;
  if(ctrls.minus.disabled!==(z<=122/1200))ctrls.minus.disabled=z<=122/1200;
  if(ctrls.plus.disabled!==(z>=61))ctrls.plus.disabled=z>=61;
  for(const b of views.children)if(b.getAttribute('aria-pressed')!==String(b.dataset.view===mode))
    b.setAttribute('aria-pressed',String(b.dataset.view===mode))
 }
 function modeUi(){
  ctrls.world.setAttribute('aria-pressed',String(in3d));
  ctrls.movie.setAttribute('aria-pressed',String(!in3d));
  ctrls.world.setAttribute('aria-busy',String(busy));
  hint.textContent=in3d?lang('Drag to orbit · Shift-drag or use two fingers to pan · Scroll or pinch to zoom','拖动旋转 · 按住 Shift 拖动或双指平移 · 滚轮或双指缩放'):
   lang('Drag to pan · Scroll to zoom · Choose 3D to orbit','拖动平移 · 滚轮或双指缩放 · 选择 3D 自由旋转');
  views.hidden=!in3d;
  fingers.clear()
 }
 // One job owns the same canvas, buffers and programs from preparation
 // through the first visible frame. A click joins it and lifts idle pacing.
 let job=null,script=null,mesh=null,attempted=false,loadingHint=0;
 function renderer(){
  if(window.launchWorld)return Promise.resolve();
  if(!script)script=window.launchTheater.script('assets/world.js?v=warm1',busy?'high':'low')
   .then(()=>{if(!window.launchWorld)throw Error('No scene renderer')}).catch(e=>{script=null;throw e});
  return script
 }
 function release(){
  clearTimeout(loadingHint);
  job?.controller.abort();job=null;world=null
 }
 function eligible(){
  return !part&&!document.hidden&&window.launchTheater.canWarm()&&
   (dialog.open?movie.readyState>=2&&!movie.seeking&&window.launchTheater.buffered(movie):opts.nearBuild())
 }
 function prepare(){
  if(job)return job.ready;
  const current=job={controller:new AbortController(),claimed:busy};
  const signal=current.controller.signal;
  const urgent=new Promise(resolve=>{current.hurry=resolve});
  const check=()=>{
   signal.throwIfAborted();
   if(!current.claimed&&!window.launchTheater.canWarm())throw new DOMException('Deferred','AbortError')
  };
  const yieldIdle=async()=>{
   if(!current.claimed)await Promise.race([window.launchTheater.idle(),urgent]);
   check()
  };
  current.ready=(async()=>{
   const loadMesh=async()=>{
    if(mesh)return;
    const bytes=await window.launchTheater.read('world-mesh.bin?v=1',signal,busy?'high':'low');
    signal.throwIfAborted();mesh=bytes
   };
   await Promise.all([renderer(),loadMesh()]);
   await yieldIdle();
   const scene=await window.launchWorld(surface,{
    signal,reduced,readout,mesh,yieldIdle,background:()=>!current.claimed,
    failed:e=>{
     if(current!==job)return;
     if(busy||in3d)fail(e);else release()
    }
   });
   check();world=scene
  })();
  return current.ready
 }
 // Prepare the individual animated models independently of the world
 // renderer. A slow or unavailable scene shader must not block the tiles.
 let partsController=null;
 function partSlots(){
  if(!window.launchTheater.canWarm()||busy||part)return 0;
  if(dialog.open){
   if(in3d)return 1;
   return !loading&&window.launchTheater.fed(movie)?1:0
  }
  const slots=opts.partSlots();
  // A slot fetches one model and its matching motion stream. Use a
  // single pair when speed is unknown or the world is being prepared.
  return slots>1&&(!(navigator.connection?.downlink>=8)||(job&&!world))?1:slots
 }
 function warmParts(){
  if(partsController||!window.launchTheater.canWarm())return;
  partsController=new AbortController();
  window.launchInspector.prepare(partsController.signal,partSlots,root.querySelector('.stage')).catch(()=>{})
 }
 function stopParts(){
  partsController?.abort();partsController=null
 }
 function warm(){
  warmParts();
  if(attempted||world||job||!eligible())return;
  attempted=true;
  const promise=prepare();
  promise.catch(e=>{
   if(job?.ready!==promise||job.claimed)return;
   if(e.name==='AbortError')attempted=false;else mesh=null;
   release()
  })
 }
 function cancelWarm(){
  stopParts();
  if(job&&!job.claimed){release();attempted=false}
 }
 function returnFilm(){
  if(!in3d&&!busy)return;
  if(busy){release();busy=false;status();modeUi();if(!movie.getAttribute('src'))load(false);else resume();return}
  stop();in3d=false;modeUi();position();
  clearTimeout(hideTimer);
  hideTimer=setTimeout(()=>{if(!in3d&&dialog.classList.contains('is-world'))status(lang('Matching the film frame…','正在对齐原片画面…'))},600);
  if(!movie.getAttribute('src')||movie.error)load(false);
  else if(loading)wanted=at;
  else{movie.currentTime=Math.min(at,duration-.006);resume()}
 }
 function fail(e){
  if(!dialog.open)return;
  if(e)console.warn('3D scene:',e.message);
  returnFilm();release();
  clearTimeout(hideTimer);status(lang('3D unavailable here. Playing the filmed view.','当前设备无法载入三维场景，已切回原片。'));
  hideTimer=setTimeout(()=>status(),4200)
 }
 async function explore(){
  if(busy||part||in3d)return;
  const joining=!!job;
  if(job){job.claimed=true;job.hurry()}
  if(!world){
   busy=true;modeUi();
   loadingHint=setTimeout(()=>{if(busy)status(lang('Loading 14 parts…','正在载入 14 个部件…'))},150);
   const request=prepare();
   try{await request}
   catch(e){
    if(job?.ready!==request)return;
    mesh=null;
    if(!joining){fail(e);return}
    // An interrupted background request gets one foreground attempt.
    release();busy=false;return explore()
   }
   if(job?.ready!==request||!dialog.open)return
  }
  clearTimeout(loadingHint);
  if(part){busy=false;status();modeUi();return}
  stop();busy=false;clearTimeout(hideWorld);clearTimeout(hideTimer);status();
  in3d=true;modeUi();surface.hidden=false;warmParts();
  world.select('track',false);world.draw(at);
  surface.getBoundingClientRect();dialog.classList.add('is-world');
  refresh(true);updatePlay();resume()
 }
 ctrls.movie.onclick=returnFilm;
 ctrls.world.onclick=()=>in3d?returnFilm():explore();
 // Limit outstanding thumbnail downloads. Leave bandwidth for the
 // selected model, the 4K stream and the initial view of the whole site.
 const strips=[];
 let nextTile=0,pending=0;
 function thumbnails(){
  if(!dialog.open||part)return;
  while(nextTile<tile.length&&pending<3){
   const i=nextTile++,src='assets/lift/builders/'+pad(i+1)+'.webp';
   const bitmap=strips[i]=new Image();
   pending++;bitmap.fetchPriority='low';bitmap.decoding='async';
   bitmap.onload=bitmap.onerror=()=>{
    pending--;
    if(bitmap.naturalWidth){tile[i].firstChild.style.backgroundImage='url("'+src+'")';tile[i].firstChild.classList.remove('waits')}
    thumbnails()
   };
   bitmap.src=src
  }
 }
 function localize(){
  title(ctrls.movie,lang('4K film','4K 原片'));
  ctrls.world.textContent=lang('Explore 3D','探索 3D');
  title(ctrls.world,lang('Explore the launch site in 3D','自由探索三维发射场'));
  title(surface,lang('Drag to orbit the launch site','拖动旋转发射场'));
  views.replaceChildren(...preset.map(([id,en,zh])=>{
   const b=document.createElement('button');b.type='button';b.dataset.view=id;b.textContent=lang(en,zh);
   b.onclick=()=>world?.select(id);return b
  }));
  head.textContent=lang('Launch assembly','发射场搭建');
  dialog.setAttribute('aria-label',head.textContent);
  modeUi();
  title(ctrls.minus,lang('Zoom out','缩小'));
  title(ctrls.plus,lang('Zoom in','放大'));
  title(ctrls.fit,lang('Fit to window','还原视图'));
  title(ctrls.close,lang('Back to the film','回到主片'));
  title(seek,lang('Assembly time','场景搭建进度'));
  tile.forEach((b,i)=>{
   title(b,pad(i+1)+' · '+lang(...names[i])+' · 3D');
   b.style.setProperty('--part',[1,4,6,8,10,13].includes(i+1)?'#6bdcff':'#b9e769');

  })
 }
 function updatePlay(){
  const key=go?'pause':at>=duration-1/24-.0001?'replay':'play';
  ctrls.play.dataset.state=key;
  ctrls.play.querySelector('path').setAttribute('d',paths[key]);
  title(ctrls.play,key==='play'?lang('Play assembly','播放搭建过程'):key==='replay'?lang('Replay assembly','重新播放搭建过程'):lang('Pause assembly','暂停搭建'))
 }
 const stamps=new Int16Array(tile.length).fill(-1);
 function refresh(force=false){
  const frame=limit(Math.floor(at*24+.0001),0,601);
  if(frame===lastFrame&&!force)return;
  lastFrame=frame;
  const a=at<22.5?at*.8:at-4.5;
  seek.value=String(frame);track.style.setProperty('--wide-at',frame/6.01+'%');
  const time='0:'+pad(Math.floor(at))+' / 0:25';
  const clock=q('time');
  if(clock.textContent!==time){
   clock.textContent=time;
   seek.setAttribute('aria-valuetext',time)
  }
  const active=[];
  tracks.forEach(([id,start,end],i)=>{
   const k=Math.round(95*partFrame(a,i)),hot=a>=start&&a<end;
   if(hot)active.push(pad(id)+' '+lang(...names[i]));
   if(tile[i].classList.contains('is-building')!==hot)tile[i].classList.toggle('is-building',hot);
   if(stamps[i]===k)return;
   stamps[i]=k;
   tile[i].firstChild.style.backgroundPosition=(k%12)*100/11+'% '+Math.floor(k/12)*100/7+'%';
   tile[i].style.setProperty('--done',(k/95)*100+'%')
  });
  const current=active.join('  ·  ')||lang('All 14 parts','全部 14 个部件');
  if(led.textContent!==current)led.textContent=current
 }
 function status(s=''){
  notice.hidden=!s;notice.textContent=s
 }
 function tick(ms){
  update=0;
  if(!dialog.open||part||!go)return;
  if(in3d){
   if(stamp!==null)at=Math.min(duration,at+Math.min(.18,(ms-stamp)/1000));
   stamp=ms;
   world.draw(at);refresh();
   if(at>=duration){go=false;stamp=null;world.drive(false);updatePlay();return}
  }else if(!loading&&!movie.seeking&&movie.readyState>=2){at=movie.currentTime;refresh()}
  update=requestAnimationFrame(tick)
 }
 function resume(){
  if(!dialog.open||part||!go||document.hidden)return;
  if(in3d){if(!update){world.drive(true);stamp=null;update=requestAnimationFrame(tick)}return}
  if(loading||!movie.getAttribute('src'))return;
  movie.play().catch(e=>{
   if(e.name==='NotAllowedError'){go=false;updatePlay()}
  });
  if(!update)update=requestAnimationFrame(tick)
 }
 function stop(){
  if(in3d)world.drive(false);
  movie.pause();cancelAnimationFrame(update);update=0;
  stamp=null;
  if(!in3d&&!loading&&movie.readyState>=2&&!movie.seeking)at=movie.currentTime
 }
 function jump(t,run=false){
  stop();go=run;at=limit(t,0,duration);
  if(in3d)world.draw(at);
  else if(movie.readyState>=1&&!loading)movie.currentTime=Math.min(at,duration-.006);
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
  if(!dialog.open||loading||in3d||movie.readyState<2||movie.seeking)return;
  dialog.classList.remove('is-world');
  if(!surface.hidden){
   clearTimeout(hideWorld);hideWorld=setTimeout(()=>{if(!in3d)surface.hidden=true},260)
  }
  if(busy)return;
  media.classList.add('ready');warmParts();
  if(!attempted&&!job&&eligible())window.launchTheater.idle().then(()=>{if(dialog.open&&!in3d)warm()})
  clearTimeout(hideTimer);status()
 }
 function load(hd){
  loading=true;wanted=at;quality=hd?'HD':'4K';
  q('.wide-head b').textContent=quality;
  movie.src=hd?(inline.currentSrc||inline.src):'assets/lift/expanded.mp4?v=assembly1';
  movie.load();
  clearTimeout(hideTimer);hideTimer=setTimeout(()=>{if(loading&&!busy&&!in3d)status(lang('Loading the assembly…','正在载入搭建动画…'))},700)
 }
 movie.muted=true;
 movie.onloadedmetadata=()=>{
  if(!dialog.open)return;
  loading=false;
  if(in3d)return;
  movie.currentTime=Math.min(wanted,duration-.006);
  resume()
 };
 movie.onseeked=movie.onloadeddata=movie.onplaying=movie.oncanplay=visible;
 movie.onended=()=>{
  if(in3d||!dialog.open)return;
  stop();go=false;at=duration;refresh(true);updatePlay()
 };
 movie.onerror=()=>{
  if(in3d)return;
  if(!dialog.open)return;
  if(quality==='4K'){load(true);return}
  clearTimeout(hideTimer);loading=false;stop();go=false;updatePlay();
  status(lang('Video unavailable. Select a part below for 3D.','暂时无法播放，可选择下方部件查看三维模型。'))
 };
 function openPart(n){
  if(busy)returnFilm();
  if(!part){stop();fingers.clear()}
  if(!viewer)viewer=window.launchInspector(field,{
   preview:(i,target)=>opts.partPreview(i,target,Math.max(0,stamps[i]),strips[i]),
   lang,reduced,onMode:()=>{},step:s=>openPart((part-1+s+14)%14+1),close:closePart,play:closePart
  });
  part=n;dialog.classList.add('has-part');
  viewer.show(n,lang(...names[n-1]));
  const back=q('[data-act=exit]');
  back.dataset.back=in3d?'3D':quality;
  back.querySelector('path').setAttribute('d','M20 12H4M11 5l-7 7 7 7');
  tile.forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===n)));
  field.querySelector('.part-inspector').focus(opt)
 }
 function closePart(){
  const old=part;if(!old)return;
  viewer.hide();part=0;thumbnails();dialog.classList.remove('has-part');position();
  tile[old-1].focus(opt);tile[old-1].setAttribute('aria-pressed','false');resume()
 }
 function position(){
  const w=field.clientWidth,h=field.clientHeight;
  if(part||!w||!h)return;
  if(in3d){world.draw(at);return}
  const fw=Math.min(w,h*16/9),fh=fw*9/16;
  const limX=Math.max(fw*.12,fw*zoom/2-w*.35),limY=Math.max(fh*.12,fh*zoom/2-h*.35);
  x=limit(x,-limX,limX);y=limit(y,-limY,limY);
  media.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+zoom+')';
  q('output').textContent=zoom.toFixed(1)+'×';
  ctrls.minus.disabled=zoom<=1;ctrls.plus.disabled=zoom>=6
 }
 function scale(f,px=0,py=0){
  if(in3d){world.scale(f,px,py);return}
  const before=zoom;zoom=limit(zoom*f,1,6);
  x=px+(x-px)*zoom/before;y=py+(y-py)*zoom/before;
  position()
 }
 function reset(){if(in3d){world.select('track');return}x=y=0;zoom=1;position()}
 const offset=(px,py)=>{
  const r=field.getBoundingClientRect();return [px-r.left-r.width/2,py-r.top-r.height/2]
 };
 const span=()=>{const [a,b]=fingers.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
 field.onpointerdown=e=>{
  if(part||e.button!==0||e.target.closest('button')||fingers.size>=2)return;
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
  if(in3d){world.move(dx/(d?2:1),dy/(d?2:1),d||e.shiftKey);return}
  x+=dx/(d?2:1);y+=dy/(d?2:1);position()
 };
 field.onpointerup=field.onpointercancel=field.onlostpointercapture=e=>fingers.delete(e.pointerId);
 field.onwheel=e=>{
  if(part)return;
  e.preventDefault();scale(Math.exp(-limit(e.deltaY*(e.deltaMode?15:1),-180,180)*.0025),...offset(e.clientX,e.clientY))
 };
 field.ondblclick=e=>{if(!part&&!e.target.closest('button')){if(!in3d&&zoom>1)reset();else scale(2,...offset(e.clientX,e.clientY))}};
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
  if(document.hidden){vis=go;stop();cancelWarm()}
  else{if(vis){vis=false;resume()}if(!in3d)warm();else warmParts()}
 });
 function leave(){
  if(!dialog.open)return;
  stop();fingers.clear();if(part){part=0;viewer.hide()}
  clearTimeout(hideTimer);
  stopParts();release();attempted=false;in3d=false;busy=false;loading=false;vis=false;
  clearTimeout(hideWorld);surface.hidden=true;dialog.classList.remove('is-world');
  dialog.close();dialog.classList.remove('has-part');document.documentElement.classList.remove('has-wide');
  movie.removeAttribute('src');movie.load();
  finish(Math.min(at,duration),go&&at<duration-1/24-.0001);
  sender?.focus(opt)
 }
 return {
  warm,warmParts,cancelWarm,
  get open(){return dialog.open},
  show(time,source,still,advance){
   if(dialog.open)return;
   tile.forEach(b=>b.removeAttribute('aria-pressed'));
   sender=source;vis=false;lastFrame=-1;quality='4K';q('.wide-head b').textContent=quality;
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
   if(new URLSearchParams(location.search).get('view')==='3d')explore();
   else load(false);
   thumbnails()
  }
 }
};

// Do no speculative work on constrained connections. Explicit opens bypass this.
window.launchTheater.canWarm=()=>{
 const net=navigator.connection;
 return !!window.WebGL2RenderingContext&&!document.hidden&&!net?.saveData&&!['slow-2g','2g','3g'].includes(net?.effectiveType)
  &&!(net?.downlink>0&&net.downlink<2)&&!(navigator.deviceMemory<=2)
};
// A paused reel may still be preparing its first shot.
window.launchTheater.fed=(v,s=4)=>{
 if(v.error||v.ended)return true;
 if(v.seeking||v.readyState<3)return false;
 const t=v.currentTime,buffer=v.buffered;
 for(let i=0;i<buffer.length;i++)
  if(buffer.start(i)<=t&&buffer.end(i)>=Math.min(t+s,v.duration-.15))return true;
 return false
};
window.launchTheater.buffered=v=>v.paused||window.launchTheater.fed(v);
window.launchTheater.idle=()=>new Promise(resolve=>{
 if(window.requestIdleCallback)requestIdleCallback(resolve,{timeout:240});
 else setTimeout(resolve,32)
});
// Everything here comes over one connection. While two long clips hold back,
// their unread data can fill its receive window, and nothing else arrives.
// What has brought nothing for a while is asked for again, this time without
// credentials: that opens a connection of its own.
window.launchTheater.bytes=async(name,signal,priority)=>{
 if(priority==='low'&&!name.startsWith('models/')&&!name.startsWith('motion/')&&AbortSignal.any&&AbortSignal.timeout)
  signal=signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000);
 for(let apart=false;;apart=true){
  const own=new AbortController(),stop=()=>own.abort();
  let timer=0,silent=false;
  // Look twice: after a busy moment, data may be waiting to be read.
  const listen=(ms=priority==='low'?3000:1500,sure=false)=>{
   clearTimeout(timer);
   if(!apart)timer=setTimeout(()=>{if(sure){silent=true;stop()}else listen(250,true)},ms)
  };
  signal?.throwIfAborted();
  signal?.addEventListener('abort',stop);
  try{
   listen();
   const r=await fetch('assets/lift/'+name,{signal:own.signal,priority,credentials:apart?'omit':'same-origin'});
   if(!r.ok)throw Error('Missing launch asset');
   const body=r.body.getReader(),chunks=[];
   let size=0,at=0;
   for(;;){
    listen();
    const {done,value}=await body.read();
    if(done)break;
    chunks.push(value);size+=value.length
   }
   const all=new Uint8Array(size);
   for(const k of chunks){all.set(k,at);at+=k.length}
   return all.buffer
  }catch(e){
   if(!silent||signal?.aborted)throw e
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',stop)}
 }
};
// The same for a script. Its first request goes on, and in the browser's
// cache the second would wait for it, so that one passes the cache by.
window.launchTheater.script=(url,priority='high',apart=false)=>new Promise((resolve,reject)=>{
 const add=src=>{
  const tag=document.createElement('script');
  tag.src=src;tag.fetchPriority=priority;
  tag.onload=()=>{clearTimeout(timer);resolve()};
  tag.onerror=()=>{clearTimeout(timer);tag.remove();reject(Error('Script unavailable'))};
  document.head.append(tag)
 };
 const timer=setTimeout(()=>fetch(url,{credentials:'omit',cache:'no-store'}).then(r=>r.blob()).then(b=>add(URL.createObjectURL(b))).catch(()=>{}),apart?0:2000);
 add(url)
});
// One worker inflates and unpacks for both players, so that neither the film
// nor a camera gesture waits for it. If it cannot start, the same
// jobs run on the page.
{
 const url='assets/lift-worker.js?v=1',open=new Map();
 let worker=null,page=null,n=0,late=0;
 // Browsers rank a worker below all else. On a link that keeps to this order
 // it would wait behind a film, so its few lines are fetched before the first.
 fetch(url).catch(()=>{});
 const here=async(job,args)=>{
  if(!page)page=window.launchTheater.script(url,'high',true).then(()=>window.launchJobs,e=>{page=null;throw e});
  return (await (await page)[job](...args))[0]
 };
 const start=()=>{
  try{worker=new Worker(url)}catch{worker=false;return}
  const quit=()=>{
   clearTimeout(late);worker.terminate();worker=false;
   for(const {job,args,resolve,reject} of open.values())here(job,args).then(resolve,reject);
   open.clear()
  };
  worker.onmessage=({data})=>{
   clearTimeout(late);
   const task=open.get(data.n);open.delete(data.n);
   if(data.error)task?.reject(Error(data.error));else task?.resolve(data.result)
  };
  worker.onerror=e=>{e.preventDefault();quit()};
  late=setTimeout(quit,3000)
 };
 // The first download brings the worker along.
 const bytes=window.launchTheater.bytes;
 window.launchTheater.bytes=(...args)=>{if(worker===null)start();return bytes(...args)};
 window.launchTheater.work=(job,...args)=>{
  if(worker===null)start();
  if(!worker)return here(job,args);
  return new Promise((resolve,reject)=>{open.set(++n,{job,args,resolve,reject});worker.postMessage({n,job,args})})
 }
}
window.launchTheater.read=async(name,signal,priority)=>
 window.launchTheater.work('inflate',await window.launchTheater.bytes(name,signal,priority));
