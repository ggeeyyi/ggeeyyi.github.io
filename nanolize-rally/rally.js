(() => {
  "use strict";
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const views = [];
  let expanded;
  const icon = id => '<svg viewBox="0 0 20 20" aria-hidden="true"><use href="#' + id + '"/></svg>';
  const setLabel = (el, title) => {
    el.title = title;
    el.setAttribute('aria-label', title);
  };
  function screenMode(view, on) {
    if (expanded && expanded !== view) screenMode(expanded, false);
    view.stage.classList.toggle('fallback', on);
    html.classList.toggle('expanded', on);
    expanded = on ? view : null;
    view.update();
  }
  const isFull = stage => (document.fullscreenElement || document.webkitFullscreenElement) === stage;
  async function toggleScreen(view) {
    const {stage} = view;
    if (view === expanded) return screenMode(view, false);
    if (isFull(stage)) {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      try { await (stage.requestFullscreen || stage.webkitRequestFullscreen).call(stage); }
      catch { screenMode(view, true); }
    }
    view.update();
  }
  const id = name => document.getElementById(name);
  const sync=id('sync'), link=id('link-wipes'), seek=id('seek'), rate=id('rate');
  const pair=document.querySelector('.pair');
  const FRAMES=312, FPS=24, SECONDS=FRAMES/FPS;
  const frameAt=sec=>Math.min(FRAMES-1,Math.max(0,Math.floor(sec*FPS+.0001)));
  let active, visible=false, lastDivider, lastAdjustment=0, speed=1, scrubbing=false, lastFrame=-1;
  const go=(v,time)=>{
    if(v.failed)return;
    v.video.currentTime=Math.min((FRAMES-.5)/FPS,Math.max(0,time));
  };
  const targets=v=>sync.checked?views:[v];
  const setRate=r=>{
    speed=r;
    for (const v of targets(active)) { v.rate=r; v.video.playbackRate=r; }
    rate.textContent=speed.toFixed(2)+'×';
  };
  function select(view) {
    active=sync.checked ? views[0] : view;
    for (const v of views) v.stage.closest('.compare').classList.toggle('current',!sync.checked && active===v);
    pair.classList.toggle('ada-only',active===views[1]);
    speed=active.rate;
    rate.textContent=speed.toFixed(2)+'×';
    instruments(frameAt(active.video.currentTime));
    resetRail();
  }
  const travel=pair.querySelector('.car-travel'), distance=pair.querySelector('.distance');
  const gearValue=id('gear'), speedValue=id('speed'), rpmValue=id('rpm'), secondsValue=id('seconds');
  const tach=pair.querySelector('.tach');
  const finishTime=(FRAMES-1)/FPS;
  let railRequest=0, railTime=0, railStamp=0;

  function paintRail(seconds) {
    railTime=Math.min(finishTime,Math.max(0,seconds));
    const fraction=railTime/finishTime;
    travel.style.transform='translate3d('+(100*fraction)+'%,0,0)';
    distance.style.transform='scaleX('+fraction+')';
  }
  function running() {
    const video=active.video;
    return !scrubbing && !document.hidden && !video.paused && !video.ended &&
      !video.seeking && !active.waiting && video.readyState>=2;
  }
  // Video frames carry the instrument samples. Move the car at display cadence
  // and absorb the small jumps of the browser's audio clock between frames.
  function animateRail(stamp) {
    railRequest=0;
    if (!running()) return;
    const v=active.video, clock=v.currentTime;
    const predicted=railTime+Math.max(0,stamp-railStamp)*.001*v.playbackRate;
    const error=clock-predicted;
    const t=Math.abs(error)>.08 ? clock : predicted+error*.14;
    paintRail(Math.max(railTime, Math.min(t,clock+.032)));
    railStamp=stamp;
    railRequest=requestAnimationFrame(animateRail);
  }
  function resetRail() {
    cancelAnimationFrame(railRequest);
    railRequest=0;
    paintRail(scrubbing ? seek.valueAsNumber/FPS : active.video.currentTime);
    railStamp=performance.now();
    if (running()) railRequest=requestAnimationFrame(animateRail);
  }
  function instruments(f){
    if(f===lastFrame)return;
    lastFrame=f;
    const [gear,kmh,rpm]=window.stageTelemetry[f];
    if (gearValue.textContent!==String(gear)) gearValue.textContent=gear;
    if (speedValue.textContent!==String(kmh)) speedValue.textContent=kmh;
    rpmValue.textContent=rpm;
    tach.style.setProperty('--rpm',Math.min(100,rpm/76)+'%');
    const seconds=(3+f/FPS).toFixed(2);
    secondsValue.textContent=seconds.padStart(5,'0');
    seek.value=String(f);
    seek.setAttribute('aria-valuetext',seconds+' seconds');
  }
  function align(now) {
    if (!sync.checked || scrubbing || now-lastAdjustment<160) return;
    const lead=views[1].video.muted?0:1;
    const master=views[lead].video, peer=views[1-lead], slave=peer.video;
    if (master.playbackRate!==speed) master.playbackRate=speed;
    if (master.paused||slave.paused||master.seeking||slave.seeking||master.readyState<2||slave.readyState<2)return;
    const delta=(master.currentTime-slave.currentTime+SECONDS*1.5)%SECONDS-SECONDS*.5;
    // Correct tiny offsets smoothly. Seek only on real buffering or loop drift.
    if(Math.abs(delta)>.095 && master.currentTime<SECONDS-.15){
      slave.playbackRate=speed;
      go(peer,master.currentTime);
      lastAdjustment=now+260;
    } else {
      const target=Math.abs(delta)<.012?speed:speed+Math.min(.035,Math.max(-.035,delta*.65));
      if(Math.abs(slave.playbackRate-target)>.002)slave.playbackRate=target;
      lastAdjustment=now;
    }
  }
  function halt(v){v.video.pause();v.stop();v.draw();v.update();}
  function run(v) {
    if (!v.video.paused || !v.wants || v.failed)return;
    v.load();
    v.video.play().catch(err=>{
      if (err.name==='AbortError')return;
      for (const peer of targets(v)) {peer.wants=false;halt(peer);}
      if(err.name!=='NotAllowedError')v.stage.querySelector('.retry').hidden=false;
    });
  }
  function refresh(manual=false) {
    if (!visible||document.hidden) {views.forEach(halt);return;}
    for(const v of views) {
      if (!v.wants || (scrubbing && targets(active).includes(v))) {halt(v);continue;}
      if (manual || targets(v).every(w=>w.loaded && !w.waiting && !w.failed)) run(v);
      else if (!v.video.paused) halt(v);
    }
  }
  function playState(v,on) {
    for(const target of targets(v))target.wants=on;
    if(sync.checked&&views.every(w=>w.loaded)) {
      const [a,b]=views;
      if (!on) {
        const time=(frameAt(a.video.currentTime)+.1)/FPS;
        for (const v of views) {halt(v);go(v,time);}
      } else if(Math.abs(a.video.currentTime-b.video.currentTime)>1/FPS)go(b,a.video.currentTime);
    }
    refresh(on);
  }
  function setup(el) {
    const stage = el.querySelector('.stage');
    const picture = stage.querySelector('.picture');
    const canvas = stage.querySelector('canvas');
    const ctx = canvas.getContext('2d', {alpha:false});
    canvas.style.visibility='hidden';
    picture.insertAdjacentHTML('beforeend',
      '<input class="divider" type="range" min="0" max="100" step="any" value="57.5" aria-orientation="horizontal">' +
      '<div class="grip" aria-hidden="true"><div class="handle"><svg viewBox="0 0 30 16"><use href="#arrows"/></svg></div></div>');
    stage.insertAdjacentHTML('beforeend',
      '<video muted playsinline preload="metadata" tabindex="-1" aria-hidden="true" disablepictureinpicture></video>' +
      '<button type="button" class="retry" hidden></button>' +
      '<div class="controls"><button type="button" class="play"></button>' +
      '<button type="button" class="audio"></button><button type="button" class="expand"></button></div>');
    const play = stage.querySelector('.play');
    const audio = stage.querySelector('.audio');
    const expand = stage.querySelector('.expand');
    const retry = stage.querySelector('.retry');
    const slider = picture.querySelector('.divider');
    const video = stage.querySelector('video');
    video.muted = true;
    video.defaultMuted = true;
    const title = el.id==='comparison'?'nano-code2video':'GPT-Ada';
    const view={stage, video, update, load, position, draw, schedule, stop, rate:1,
                get split(){return split}, wants:!reduce.matches, waiting:false, loaded:false, failed:false};
    views.push(view);
    stage.addEventListener('pointerdown',()=>{if(!sync.checked)select(view)},{capture:true});
    stage.addEventListener('focusin',()=>{if(!sync.checked)select(view)});

    // Every decoded frame carries both views. Use the very same x coordinate
    // on each half so the cockpit never moves when only the divider moves.
    let split = .575, cb = null;
    const rvfc = !!video.requestVideoFrameCallback;
    function draw() {
      if (!ctx || video.readyState < 2 || video.videoWidth === 0) return;
      // Chromium may announce loadeddata before its first paused frame is drawable.
      if (video.paused && video.currentTime===0) {
        picture.classList.remove('painted');
        canvas.style.visibility='hidden';
        return;
      }
      const w=video.videoWidth, h=video.videoHeight/2, x=Math.round(w*split);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
      }
      if (x) ctx.drawImage(video, 0,0,x,h, 0,0,x,h);
      if (x<w) ctx.drawImage(video, x,h,w-x,h, x,0,w-x,h);
      canvas.style.visibility = 'visible';
      picture.classList.add('painted');
    }
    function tick(time,meta) {
      cb=null;
      draw();
      if(view===active) {
        if (!scrubbing) instruments(frameAt(meta ? meta.mediaTime : video.currentTime));
        align(time);
      }
      schedule();
    }
    function schedule() {
      if (cb != null || video.paused || document.hidden) return;
      cb = rvfc ? video.requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
    }
    function stop() {
      if (cb != null) {
        if (rvfc) video.cancelVideoFrameCallback(cb);
        else cancelAnimationFrame(cb);
        cb=null;
      }
    }
    function describe() {
      const percent = Math.round(split*100);
      const left = 'Mesh';
      const right = 'Final render';
      slider.setAttribute('aria-label',title+' · Compare '+left+' and '+right);
      slider.setAttribute('aria-valuetext',percent+'% '+left+', '+(100-percent)+'% '+right);
    }
    function position(p,mirror=false) {
      const next = Math.max(0,Math.min(100,p));
      slider.value=String(next);
      split=next/100;
      stage.style.setProperty('--split',next+'%');
      describe();
      draw();
      if (!mirror) {
        lastDivider=view;
        if (link.checked) for (const v of views) if (v!==view) v.position(next,true);
      }
    }
    slider.addEventListener('input',()=>position(slider.valueAsNumber));
    picture.addEventListener('dblclick',()=>position(57.5));
    let drag;
    const fromX = x => {
      const r=picture.getBoundingClientRect();
      position(x<=r.left+3?0:x>=r.right-3?100:100*(x-r.left)/r.width);
    };
    picture.addEventListener('pointerdown',e=>{
      if (!e.isPrimary || e.button!==0) return;
      if (e.pointerType==='mouse') e.preventDefault();
      // A native range may jump on initial touch, even during a vertical swipe.
      // Capture on the picture instead. The real range remains keyboard accessible.
      if(e.pointerType==='mouse') slider.focus({preventScroll:true});
      picture.setPointerCapture(e.pointerId);
      drag={id:e.pointerId, x:e.clientX, y:e.clientY, moving:e.pointerType!=='touch'};
      if (drag.moving) fromX(e.clientX);
    });
    picture.addEventListener('pointermove',e=>{
      if (!drag || drag.id!==e.pointerId) return;
      const dx=Math.abs(drag.x-e.clientX),dy=Math.abs(drag.y-e.clientY);
      if (!drag.moving && dy >= 6 && dy > dx) {drag=null;return;}
      if (!drag.moving && (dx<5 || dx<=dy)) return;
      drag.moving=true;
      fromX(e.clientX);
    });
    // A horizontal wipe belongs to the picture. Preserve vertical page pans and pinch zoom.
    picture.addEventListener('touchmove',e=>{
      if(drag?.moving && e.touches.length===1 && e.cancelable)e.preventDefault();
    },{passive:false});
    function finish(e) {
      if (!drag || drag.id!==e.pointerId) return;
      if (e.type==='pointerup' && (drag.moving || Math.abs(drag.y-e.clientY)<6)) fromX(e.clientX);
      drag=null;
    }
    for(const name of ['pointerup','pointercancel','lostpointercapture'])picture.addEventListener(name,finish);
    slider.addEventListener('keydown',e=>{
      const step=e.shiftKey?10:1;
      const map={ArrowLeft:-step,ArrowDown:-step,ArrowRight:step,ArrowUp:step,PageDown:-10,PageUp:10};
      if(Object.hasOwn(map,e.key)||e.key==='Home'||e.key==='End'){
        e.preventDefault();
        position(e.key==='Home'?0:e.key==='End'?100:slider.valueAsNumber+map[e.key]);
      }
    });

    function update() {
      const full=isFull(stage)||view===expanded;
      play.innerHTML=icon(video.paused?'play':'pause');
      audio.innerHTML=icon(video.muted?'mute':'loud');
      expand.innerHTML=icon(full?'shrink':'expand');
      setLabel(play, sync.checked
        ? (video.paused ? 'Play both videos' : 'Pause both videos')
        : (video.paused ? 'Play video' : 'Pause video'));
      setLabel(audio,title+' · '+(video.muted?'Unmute video':'Mute video'));
      setLabel(expand,full?'Exit fullscreen':'Fullscreen');
      retry.textContent='Retry video';
      describe();
    }
    function load(){
      if (!video.getAttribute('src')) video.src='media/'+el.dataset.media+'.mp4';
    }
    play.addEventListener('click',()=>playState(view,video.paused));
    audio.addEventListener('click',()=>{
      if (video.muted) for (const v of views) if(v!==view)v.video.muted=true;
      video.muted=!video.muted;
      if (sync.checked) setRate(speed);
      if(!video.muted && video.paused)playState(view,true);
    });
    expand.addEventListener('click',()=>toggleScreen(view));
    retry.addEventListener('click',()=>{
      retry.hidden=true;view.failed=false;view.loaded=false;view.waiting=false;
      video.load();playState(view,true);
    });
    stage.addEventListener('keydown',e=>{
      if(e.target!==slider || e.metaKey || e.ctrlKey || e.altKey)return;
      if(e.key===' '){e.preventDefault();play.click()}
      if(e.key.toLowerCase()==='m')audio.click();
      if(e.key.toLowerCase()==='f')expand.click();
    });
    video.addEventListener('loadeddata',draw);
    for (const event of ['playing','pause','seeking','seeked','ended','emptied']) {
      video.addEventListener(event,()=>{if(view===active)resetRail()});
    }
    video.addEventListener('canplay',()=>{
      view.loaded=true;view.waiting=false;retry.hidden=true;
      draw();refresh();
    });
    video.addEventListener('seeked',()=>{
      draw();
      if(view===active&&!scrubbing)instruments(frameAt(video.currentTime));
      if(video.readyState>=3){view.waiting=false;refresh();}
    });
    video.addEventListener('waiting',()=>{
      if(video.seeking||scrubbing||!view.loaded||video.readyState>=3)return;
      view.waiting=true;refresh();
    });
    for (const name of ['play','playing','volumechange']) video.addEventListener(name,()=>{update();schedule();});
    video.addEventListener('pause',()=>{
      if(!video.paused)return;
      stop();draw();update();
      if (sync.checked && view.wants && !video.ended && visible && !document.hidden && !scrubbing &&
          views.every(v=>!v.waiting&&!v.failed) && views.some(v=>!v.video.paused)) {
        playState(view,false);
      }
    });
    video.addEventListener('ended',()=>{
      if(!video.ended || !view.wants)return;
      const group=targets(view);
      for (const v of group) {halt(v); go(v,0);}
      if(sync.checked)setRate(speed);
      refresh();
    });
    video.addEventListener('error',()=>{
      view.failed=true;stop();retry.hidden=false;update();refresh();
    });
    update();
    return view;
  }
  document.querySelectorAll('.compare').forEach(setup);
  active=views[0];
  setLabel(rate,'Playback speed');
  setLabel(seek,'Seek on the original timeline');
  setLabel(document.querySelector('.stats'),'nano-code2video driving data');
  sync.addEventListener('change',()=>{
    const ref=active;
    if(sync.checked) {
      for (const v of views) {
        v.wants=ref.wants;
        if (v!==ref && ref.loaded) go(v,ref.video.currentTime);
      }
      setRate(ref.rate);
    } else {
      for(const v of views)v.video.playbackRate=v.rate;
    }
    select(ref);
    refresh();views.forEach(v=>v.update());
  });
  link.addEventListener('change',()=>{
    if(link.checked){const ref=lastDivider||views[0];ref.position(ref.split*100);}
  });
  rate.addEventListener('click',()=>setRate(speed===1?.5:speed===.5?.25:1));
  function seekFrame(f) {
    for(const v of targets(active)){v.load();go(v,(f+.1)/FPS);}
    instruments(f);
    paintRail(f/FPS);
  }
  seek.addEventListener('pointerdown',e=>{
    if (e.button!==0 || !e.isPrimary)return;
    scrubbing=true;seek.setPointerCapture(e.pointerId);refresh();
  });
  seek.addEventListener('input',()=>seekFrame(seek.valueAsNumber));
  function endSeek(){
    if(!scrubbing)return;
    scrubbing=false;seekFrame(seek.valueAsNumber);refresh();
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])seek.addEventListener(event,endSeek);
  seek.addEventListener('keydown',e=>{
    if(['ArrowRight','ArrowLeft','Home','End','PageUp','PageDown'].includes(e.key))playState(active,false);
  });
  instruments(0);
  function show(on) {
    visible=on;
    if(on) for (const view of views) {
      if(!reduce.matches)view.video.preload='auto';
      view.load();
    }
    refresh();
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>show(entry.isIntersecting||!!document.fullscreenElement||!!document.webkitFullscreenElement||!!expanded),{threshold:0}).observe(pair);
  } else show(true);
  document.addEventListener('visibilitychange',()=>refresh());
  for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,()=>views.forEach(v=>v.update()));
  document.addEventListener('keydown',e=>{if(expanded&&e.key==='Escape')screenMode(expanded,false);});
})();
