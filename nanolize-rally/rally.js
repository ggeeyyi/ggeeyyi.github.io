(() => {
  "use strict";
  const html = document.documentElement;
  const lang = () => html.dataset.language;
  const t = (en, zh) => lang() === 'zh' ? zh : en;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const views = [];
  let expanded;
  const icon = id => '<svg viewBox="0 0 20 20" aria-hidden="true"><use href="#' + id + '"/></svg>';
  const translate = (el, title) => {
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
  function setup(el) {
    const stage = el.querySelector('.stage');
    const picture = stage.querySelector('.picture');
    const canvas = stage.querySelector('canvas');
    const ctx = canvas.getContext('2d', {alpha:false});
    canvas.style.visibility='hidden';
    picture.insertAdjacentHTML('beforeend',
      '<input class="divider" type="range" min="0" max="100" step="any" value="33" aria-orientation="horizontal">' +
      '<div class="grip" aria-hidden="true"><div class="handle"><svg viewBox="0 0 30 16"><use href="#arrows"/></svg></div></div>');
    stage.insertAdjacentHTML('beforeend',
      '<video muted playsinline loop preload="none" tabindex="-1" aria-hidden="true" disablepictureinpicture></video>' +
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
    const mesh = el.id === 'mesh';
    const view = { stage, video, update, load, visible:false, pausedByUser:false, automatic:true };
    views.push(view);

    // Every decoded frame carries both views. Use the very same x coordinate
    // on each half so the cockpit never moves when only the divider moves.
    let split = .33, cb = null;
    const rvfc = !!video.requestVideoFrameCallback;
    function draw() {
      if (!ctx || video.readyState < 2 || video.videoWidth === 0) return;
      const w=video.videoWidth, h=video.videoHeight/2, x=Math.round(w*split);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
      }
      if (x) ctx.drawImage(video, 0,0,x,h, 0,0,x,h);
      if (x<w) ctx.drawImage(video, x,h,w-x,h, x,0,w-x,h);
      canvas.style.visibility = 'visible';
      picture.classList.add('painted');
    }
    function tick() { cb = null; draw(); schedule(); }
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
      const left = mesh ? t('Mesh','网格') : 'nano-code2video';
      const right = mesh ? t('Final render','最终渲染') : 'OpenAI · GPT-Ada';
      slider.setAttribute('aria-label',t('Compare '+left+' and '+right, '对比'+left+'与'+right));
      slider.setAttribute('aria-valuetext',percent+'% '+left+', '+(100-percent)+'% '+right);
    }
    function position(p) {
      const next = Math.max(0,Math.min(100,p));
      slider.value=String(next);
      split=next/100;
      stage.style.setProperty('--split',next+'%');
      describe();
      draw();
    }
    slider.addEventListener('input',()=>position(slider.valueAsNumber));
    let drag;
    const fromX = x => {
      const r=picture.getBoundingClientRect();
      position(100*(x-r.left)/r.width);
    };
    picture.addEventListener('pointerdown',e=>{
      if (!e.isPrimary || e.button!==0) return;
      e.preventDefault();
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
      translate(play,video.paused?t('Play video','播放影片'):t('Pause video','暂停影片'));
      translate(audio,video.muted?t('Unmute video','取消视频静音'):t('Mute video','静音'));
      translate(expand,full?t('Exit fullscreen','退出全屏'):t('Fullscreen','全屏'));
      retry.textContent=t('Retry video','重新加载影片');
      describe();
    }
    function load(){
      if (!video.getAttribute('src')) video.src='media/'+el.dataset.media+'.mp4';
    }
    async function start(manual) {
      if (manual) view.pausedByUser=false;
      load();
      try { await video.play(); }
      catch (err) {
        if (err.name==='NotAllowedError') view.automatic=false;
        else if(err.name!=='AbortError') retry.hidden=false;
      }
      update();
    }
    function toggle() {
      if(video.paused) start(true);
      else {view.pausedByUser=true;video.pause();}
    }
    play.addEventListener('click',toggle);
    audio.addEventListener('click',()=>{
      if (video.muted) for(const other of views) if (other!==view) other.video.muted=true;
      video.muted=!video.muted;
      if (!video.muted && video.paused) start(true);
    });
    expand.addEventListener('click',()=>toggleScreen(view));
    retry.addEventListener('click',()=>{ retry.hidden=true;video.load();start(true); });
    stage.addEventListener('keydown',e=>{
      if(e.target!==slider || e.metaKey || e.ctrlKey || e.altKey)return;
      if (e.key===' '){e.preventDefault();toggle();}
      if (e.key.toLowerCase()==='m')audio.click();
      if (e.key.toLowerCase()==='f')expand.click();
    });
    for (const name of ['loadeddata','seeked','canplay']) video.addEventListener(name,()=>{retry.hidden=true;draw();});
    for (const name of ['play','playing','volumechange']) video.addEventListener(name,()=>{update();schedule();});
    video.addEventListener('pause',()=>{stop();draw();update();});
    video.addEventListener('error',()=>{stop();retry.hidden=false;update();});
    view.refresh=()=>{
      if (document.hidden||(!view.visible && !isFull(stage) && view!==expanded)) {video.pause();stop();}
      else if (video.paused&&!view.pausedByUser&&view.automatic&&!reduce.matches) start(false);
      else schedule();
    };
    update();
    return view;
  }
  document.querySelectorAll('.compare').forEach(setup);
  function localize() {
    document.title=t('A rally in the rain','雨中拉力赛')+' · nano-code2video';
    translate(document.getElementById('language'),t('切换到中文','Switch to English'));
    for (const view of views) view.update();
  }
  document.getElementById('language').addEventListener('click',()=>{
    const next=lang()==='zh'?'en':'zh';
    html.lang=next==='zh'?'zh-Hans':'en';
    html.dataset.language=next;
    try{localStorage.setItem('rally-language',next);}catch{}
    localize();
  });
  localize();
  if ('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      for (const item of entries) {
        const v=views.find(x=>x.stage===item.target);
        v.visible=item.isIntersecting&&item.intersectionRatio>=.22;
        v.refresh();
      }
    },{threshold:[0,.22]});
    views.forEach(v=>observer.observe(v.stage));
  } else views.forEach(v=>{v.visible=true;v.refresh();});
  document.addEventListener('visibilitychange',()=>views.forEach(v=>v.refresh()));
  for (const name of ['fullscreenchange','webkitfullscreenchange']) document.addEventListener(name,()=>views.forEach(v=>v.update()));
  document.addEventListener('keydown',e=>{if (expanded&&e.key==='Escape')screenMode(expanded,false);});
})();
