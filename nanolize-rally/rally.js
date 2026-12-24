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
  const quality=id('quality'), choice=new URLSearchParams(location.search).get('quality');
  // Start with the 1080p layers, even on a 4K screen. Four 2160p streams
  // are opt-in and are not preloaded in the background.
  const defaultLevel=()=>{
    const net=navigator.connection;
    return net?.saveData || /^(slow-2g|2g|3g)$/.test(net?.effectiveType) ||
      (net?.downlink>0 && net.downlink<9.7) ? 'hd' : '1080p';
  };
  quality.value=['4k','1080p','hd'].includes(choice)?choice:choice==='720p'?'hd':'auto';
  let level=quality.value==='auto'?defaultLevel():quality.value;
  const FRAMES=312, FPS=24, SECONDS=FRAMES/FPS;
  const frameAt=sec=>Math.min(FRAMES-1,Math.max(0,Math.floor(sec*FPS+.0001)));
  let active, visible=false, lastDivider, speed=1, scrubbing=false, lastFrame=-1;
  const go=(v,time)=>{
    if(v.failed)return;
    const t=Math.min((FRAMES-.5)/FPS,Math.max(0,time));
    for(const m of v.streams)m.currentTime=t;
  };
  const targets=v=>sync.checked?views:[v];
  const clockView=v=>sync.checked?(views[1].video.muted?views[0]:views[1]):v;
  const setRate=r=>{
    speed=r;
    for (const v of targets(active)) { v.rate=r; for(const m of v.streams)m.playbackRate=r; }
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
  // Start the next lap only once every linked decoder has its target frame.
  // A seek against a moving clock would leave the slower decoders chasing it.
  function rendezvous(view,t) {
    const group=targets(view);
    drops.clear();
    for(const w of group) {
      w.waiting=true;
      w.strikes=0;
      w.adjusted=0;
      halt(w);
      for(const m of w.streams)m.playbackRate=w.rate;
      go(w,t);
    }
  }
  // Servo all followers against one clock. Small corrections do not flush the
  // decoder. Re-buffer together only after a sustained, large discrepancy.
  function align(view,now) {
    const clock=clockView(view);
    if(view!==clock||scrubbing||now-clock.adjusted<115)return;
    const a=clock.video,group=targets(clock);
    if(group.some(w=>w.waiting||w.streams.some(m=>m.paused||m.seeking||m.readyState<2)))return;
    clock.adjusted=now;
    if(a.playbackRate!==clock.rate)a.playbackRate=clock.rate;
    let deviation=0;
    for(const v of group)for(const m of v.streams){
      if(m===a)continue;
      const gap=a.currentTime-m.currentTime;
      deviation=Math.max(deviation,Math.abs(gap));
      const limit=clock.rate*.085;
      const target=clock.rate+(Math.abs(gap)<.006?0:Math.max(-limit,Math.min(limit,gap*1.95)));
      if(Math.abs(m.playbackRate-target)>.003)m.playbackRate=target;
    }
    clock.strikes=deviation>.16?clock.strikes+1:0;
    if(clock.strikes>=3&&a.currentTime<SECONDS-.35)rendezvous(clock,a.currentTime);
  }
  function halt(v){
    for (const m of v.streams) if(!m.paused)m.pause();
    v.stop();v.draw();v.update();
  }
  function run(v) {
    if (!v.wants||v.failed)return;
    v.load();
    const gen=v.generation;
    for (const m of v.streams) {
      if (!m.paused || (m.ended && m!==clockView(v).video))continue;
      m.play().catch(err=>{
        if (gen!==v.generation||err.name==='AbortError')return;
        if(err.name==='NotSupportedError'&&level!=='hd')return fallback('Decoder unavailable');
        for(const peer of targets(v)){peer.wants=false;halt(peer);}
        if(err.name!=='NotAllowedError')v.stage.querySelector('.retry').hidden=false;
      });
    }
  }
  function refresh(manual=false) {
    if (!visible||document.hidden) {views.forEach(halt);return;}
    for(const v of views) {
      if (!v.wants || (scrubbing && targets(active).includes(v))) {halt(v);continue;}
      if (manual || targets(v).every(w=>w.loaded && !w.waiting && !w.failed)) run(v);
      else if (v.streams.some(m=>!m.paused)) halt(v);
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
    const poster = picture.querySelector('img.poster');
    let ctx;
    picture.insertAdjacentHTML('beforeend',
      '<input class="divider" type="range" min="0" max="100" step="any" value="57.5" aria-orientation="horizontal">' +
      '<div class="grip" aria-hidden="true"><div class="handle"><svg viewBox="0 0 30 16"><use href="#arrows"/></svg></div></div>');
    stage.insertAdjacentHTML('beforeend',
      '<button type="button" class="retry" hidden></button>' +
      '<div class="controls"><button type="button" class="play"></button>' +
      '<button type="button" class="audio"></button><button type="button" class="expand"></button></div>');
    const play = stage.querySelector('.play');
    const audio = stage.querySelector('.audio');
    const expand = stage.querySelector('.expand');
    const retry = stage.querySelector('.retry');
    const slider = picture.querySelector('.divider');
    const video=picture.querySelector('.render-stream');
    const mesh=video.cloneNode(false);
    mesh.className='mesh-stream';
    mesh.muted=true;
    mesh.defaultMuted=true;
    video.muted = true;
    video.defaultMuted = true;
    const title = el.id==='comparison'?'nano-code2video':'GPT-Ada';
    const view={stage,video,mesh,update,load,position,draw,schedule,stop,rate:1,
                streams:[video],generation:0,adjusted:0,strikes:0,changing:false,
                get split(){return split}, wants:!reduce.matches, waiting:false, loaded:false, failed:false};
    views.push(view);
    stage.addEventListener('pointerdown',()=>{if(!sync.checked)select(view)},{capture:true});
    stage.addEventListener('focusin',()=>{if(!sync.checked)select(view)});

    let split=.575, cb=null, still=[];
    function freeze(){
      if(!picture.classList.contains('painted')||video.readyState<2||still.length)return;
      // Retain the two current layers while changing sources, including the live clip.
      for(const [i,m] of [video,view.streams.length===2?mesh:canvas].entries()){
        const frame=document.createElement('canvas');
        frame.width=1280;frame.height=720;frame.className='still'+(i?' still-mesh':'');
        const ctx=frame.getContext('2d',{alpha:false});
        if(m===video&&view.streams.length===1)ctx.drawImage(m,0,720,1280,720,0,0,1280,720);
        else ctx.drawImage(m,0,0,1280,720);
        picture.insertBefore(frame,picture.querySelector('.label'));
        still.push(frame);
      }
    }
    const rvfc=!!video.requestVideoFrameCallback;
    function draw() {
      if(!view.loaded||view.streams.some(m=>m.readyState<2||m.seeking))return;
      if(still.length){for(const f of still)f.remove();still=[];}
      if(level==='hd'){
        // A paused decoder can report loadeddata before its first frame is
        // available to drawImage. Keep the matching first-frame mesh visible.
        const first=video.paused && video.currentTime===0;
        if(first && !poster.complete){
          poster.addEventListener('load',draw,{once:true});
          return;
        }
        const source=first && poster.naturalWidth ? poster : video;
        ctx??=canvas.getContext('2d',{alpha:false});
        ctx.drawImage(source,0,0,1280,720,0,0,1280,720);
      }
      if(!picture.classList.contains('painted'))picture.classList.add('painted');
    }
    function tick(time,meta) {
      cb=null;
      draw();
      align(view,time);
      if(view===active) {
        if (!scrubbing) instruments(frameAt(meta ? meta.mediaTime : video.currentTime));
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
    function load(start=0,force=false) {
      if(!force&&video.hasAttribute('src'))return;
      view.generation++;
      view.changing=true;view.waiting=false;view.failed=false;view.loaded=false;
      stop();retry.hidden=true;
      if(force)freeze();
      picture.classList.remove('painted');
      for(const m of view.streams)m.pause();
      view.streams=level!=='hd'?[video,mesh]:[video];
      if(level!=='hd')video.after(mesh);
      else if(mesh.isConnected){mesh.remove();mesh.removeAttribute('src');mesh.load();}
      const suffix=level==='1080p'?'-1080':'';
      const files=level==='hd'?[el.dataset.media]:['-render','-mesh'].map(k=>el.dataset.uhd+k+suffix);
      view.streams.forEach((m,i)=>{
        m.preload=!force&&reduce.matches&&!view.wants?'metadata':'auto';
        m.src='media/'+files[i]+'.mp4'+(level==='1080p'?'':'?v=stream1');
        m.defaultPlaybackRate=view.rate;
        m.playbackRate=view.rate;
        if(start>0)m.currentTime=start;
      });
      update();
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
      load(video.currentTime,true);playState(view,true);
    });
    stage.addEventListener('keydown',e=>{
      if(e.target!==slider || e.metaKey || e.ctrlKey || e.altKey)return;
      if(e.key===' '){e.preventDefault();play.click()}
      if(e.key.toLowerCase()==='m')audio.click();
      if(e.key.toLowerCase()==='f')expand.click();
    });
    const ready=()=>{
      if(view.failed||view.streams.some(m=>m.readyState<2||m.seeking))return;
      const wasWaiting=view.waiting||!view.loaded;
      view.loaded=true;view.waiting=false;view.changing=false;retry.hidden=true;
      draw();
      if(wasWaiting)refresh();
    };
    for(const m of [video,mesh]){
      const current=()=>view.streams.includes(m);
      for(const event of ['loadeddata','canplay','seeked'])m.addEventListener(event,()=>{
        if(!current())return;
        ready();
        if(event==='seeked'&&m===video&&view===active&&!scrubbing)instruments(frameAt(video.currentTime));
      });
      m.addEventListener('waiting',()=>{
        if(!current()||m.seeking||scrubbing||!view.loaded||m.readyState>=3||m.ended)return;
        if(quality.value==='auto'&&level!=='hd'&&!view.waiting&&view.wants&&visible&&!document.hidden){
          const now=performance.now();
          if(now-previousStall>350 && now-previousStall<5000){fallback('Repeated buffering');return;}
          if(now-previousStall>350)previousStall=now;
        }
        view.waiting=true;
        refresh();
      });
      m.addEventListener('ended',()=>{
        if(!current()||!m.ended||!view.wants||view.changing||m!==clockView(view).video)return;
        rendezvous(view,0);
      });
      m.addEventListener('error',()=>{
        if(!current()||!m.error)return;
        if(level!=='hd'){fallback('Stream unavailable');return;}
        view.failed=true;stop();retry.hidden=false;update();refresh();
      });
      m.addEventListener('pause',()=>{
        if(!current()||!m.paused)return;
        if(m===video){stop();draw();update();}
        const group=targets(view);
        if (view.wants&&!view.changing&&visible&&!document.hidden&&!scrubbing&&
          group.every(v=>!v.waiting&&!v.failed&&v.loaded&&!v.streams.some(n=>n.ended||n.seeking))&&
          group.some(v=>v.streams.some(n=>!n.paused))) playState(view,false);
      });
    }
    for (const event of ['playing','pause','seeking','seeked','ended','emptied']) {
      video.addEventListener(event,()=>{if(view===active)resetRail()});
    }
    for(const event of ['play','playing','volumechange'])video.addEventListener(event,()=>{update();schedule()});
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
      }
      setRate(ref.rate);
      if(ref.loaded)rendezvous(ref,ref.video.currentTime);
    } else {
      for(const v of views)for(const m of v.streams)m.playbackRate=v.rate;
    }
    select(ref);
    refresh();views.forEach(v=>v.update());
  });
  link.addEventListener('change',()=>{
    if(link.checked){const ref=lastDivider||views[0];ref.position(ref.split*100);}
  });
  rate.addEventListener('click',()=>setRate(speed===1?.5:speed===.5?.25:1));
  function seekFrame(f) {
    for(const v of targets(active))v.load();
    rendezvous(active,(f+.1)/FPS);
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
  let lastHealth=0, blockedSince=0, score=0, drops=new Map(), previousStall=-Infinity;
  function describeQuality(reason=''){
    const text=level==='4k'?'4K':level==='1080p'?'1080p':'720p';
    html.dataset.quality=level;
    quality.options[0].textContent='Auto · '+text;
    quality.title=(reason?reason+'. ':'')+'Playback quality: '+(level==='4k'?'3840 × 2160':level==='1080p'?'1920 × 1080':'1280 × 720');
    id('quality-status').textContent=quality.title;
    id('ada-source').textContent=level==='4k'?'4K from 1080p':'1080p source';
  }
  function changeQuality(next,reason=''){
    lastHealth=performance.now();blockedSince=0;score=0;drops.clear();previousStall=-Infinity;
    if(next===level){describeQuality(reason);return;}
    const times=views.map(v=>clockView(v).video.currentTime);
    level=next;describeQuality(reason);
    views.forEach((v,i)=>v.load(times[i],true));
    resetRail();
  }
  function fallback(reason) {
    if(level==='hd')return;
    quality.value='auto';
    changeQuality(level==='4k'?'1080p':'hd',reason);
  }
  quality.addEventListener('change',()=>{
    changeQuality(quality.value==='auto'?defaultLevel():quality.value);
  });
  // If a weak connection stalls repeatedly or decoding falls behind,
  // keep the timeline and use just two small, packed streams.
  function health() {
    const now=performance.now();
    if(quality.value!=='auto'||level==='hd'||!visible||document.hidden||scrubbing||!views.some(v=>v.wants)){
      blockedSince=0;drops.clear();score=0;return;
    }
    const playing=views.filter(v=>v.wants);
    if(playing.some(v=>!v.loaded||v.waiting)){
      drops.clear();blockedSince||=now;
      const grace=playing.some(v=>!v.loaded)?4600:1700;
      if(now-blockedSince>grace)fallback('Slow connection');
      return;
    }
    blockedSince=0;
    if(now-lastHealth<1400)return;
    lastHealth=now;
    let bad=0,measured=0;
    for (const v of playing) for(const m of v.streams) {
      if(m.paused||m.seeking||m.ended){drops.delete(m);continue;}
      const q=m.getVideoPlaybackQuality?.(),old=drops.get(m);
      drops.set(m,{frames:q?.totalVideoFrames,lost:q?.droppedVideoFrames,at:now,time:m.currentTime,rate:m.playbackRate});
      if(!old)continue;
      const elapsed=(now-old.at)/1000, advance=m.currentTime-old.time;
      if(advance>=0 && elapsed<3 && advance<elapsed*Math.min(m.playbackRate,old.rate)*.65){
        measured++;bad=Math.max(bad,.12);
      }
      if(!q)continue;
      const frames=q.totalVideoFrames-old.frames;
      if(frames<6)continue;
      measured++;
      bad=Math.max(bad,(q.droppedVideoFrames-old.lost)/frames);
    }
    if(measured){
      score=bad>.20?score+2:bad>.10?score+1:0;
      if(score>=2)fallback('High frame loss');
    }
  }
  setInterval(health,500);
  describeQuality();
  instruments(0);
  function show(on) {
    visible=on;
    if(on) for (const view of views) {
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
