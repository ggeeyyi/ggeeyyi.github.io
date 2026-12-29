(() => {
  const $ = s => document.querySelector(s);
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* Hero reel. The small aircraft is the clock, and each leg ends by asking for the next still. */
  const art = $('#art'), line = $('#line'), cue = $('#cue'), toggle = $('#toggle'), reel = $('#reel'), fly = $('#fly');
  const stops = [...reel.querySelectorAll('button')];
  const stills = [art.querySelector('img')];
  const firstAlt = stills[0].alt;
  let releaseTimer;
  const holds = new Set();
  let flight, now = 0, ticket = 0, captionDelay;

  function sync() {
    if (flight && flight.playState !== 'finished') holds.size ? flight.pause() : flight.play();
  }
  function hold(why, on) {
    holds[on ? 'add' : 'delete'](why);
    sync();
  }
  function setPaused(on) {
    toggle.setAttribute('aria-label', on ? 'Play slides' : 'Pause slides');
    toggle.querySelector('use').setAttribute('href', on ? '#i-play' : '#i-pause');
    hold('user', on);
  }
  function load(i, ahead = false) {
    if (!stills[i]) {
      const { key, alt, pos } = stops[i].dataset;
      const img = stills[i] = new Image(3840, 2160);
      img.decoding = 'async';
      img.fetchPriority = ahead ? 'low' : 'high';
      img.alt = alt || firstAlt;
      if (pos) img.style.setProperty('--pos', pos);
      img.src = `assets/covers-4k/${key}.webp`;
      art.append(img);
    }
    return stills[i].decode().catch(() => {});
  }
  async function go(i) {
    clearTimeout(releaseTimer);
    const mine = ++ticket;
    await load(i);
    if (mine !== ticket) return;
    if (i && !stills[i].naturalWidth) return go((i + 1) % stops.length);

    const stop = stops[i], name = stop.querySelector('b').textContent;
    stills[i].offsetWidth;
    stills.forEach((img, n) => img.classList.toggle('on', n === i));
    art.classList.toggle('shade', 'shade' in stop.dataset);
    stops[now].removeAttribute('aria-current');
    stop.setAttribute('aria-current', 'true');
    now = i;

    clearTimeout(captionDelay); line.classList.remove('swap');
    if (line.textContent !== stop.dataset.line) {
      line.classList.add('swap');
      captionDelay=setTimeout(() => { line.textContent = stops[now].dataset.line; line.classList.remove('swap'); }, calm ? 0 : 200);
    }
    cue.hidden = !i;
    cue.dataset.time = stop.dataset.at;
    cue.querySelector('.tc').textContent = stop.querySelector('time').textContent;
    cue.querySelector('.name').textContent = name;
    cue.setAttribute('aria-label', `Play film from ${name}`);
    if (reel.scrollWidth > reel.clientWidth) reel.scrollTo({ left: stop.offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' });

    const leg = n => ({ transform: `translateX(${n / stops.length * 100}%)` });
    flight?.cancel();
    flight = fly.animate([leg(i), leg(i + 1)], { duration: i ? 7000 : 12000, fill: 'both' });
    flight.onfinish = () => go((i + 1) % stops.length);
    sync();
    const next = (i + 1) % stops.length;
    if (!holds.has('user') && !navigator.connection?.saveData) load(next, true);
    // Let the crossfade finish, then release the previous 4K surfaces.
    releaseTimer = setTimeout(() => {
      stills.forEach((img, n) => {
        if (n === now || n === next) return;
        img.remove();
        delete stills[n];
      });
    }, 1400);
  }

  stops.forEach((b, i) => b.addEventListener('click', () => { setPaused(true); go(i); }));
  toggle.addEventListener('click', () => setPaused(!holds.has('user')));
  cue.addEventListener('focus', () => hold('focus', true));
  cue.addEventListener('blur', () => hold('focus', false));
  document.addEventListener('visibilitychange', () => hold('tab', document.hidden));
  new IntersectionObserver(([e]) => hold('scroll', !e.isIntersecting)).observe($('.stage'));
  if (calm) setPaused(true);
  go(0);

  /* Nav */
  const links = [...document.querySelectorAll('.nav nav a')];

  let navFrame = 0;
  const trackSections=()=>{
    navFrame=0;
    const mark=Math.min(window.innerHeight*.34,228);
    let current=links[0];
    for(const a of links) {
      const s=document.getElementById(a.hash.slice(1));
      if(s && s.getBoundingClientRect().top <= mark)current=a;
    }
    if(window.innerHeight+window.scrollY >= document.documentElement.scrollHeight-3)current=links[links.length-1];
    for(const a of links){
      if(a===current){if(!a.hasAttribute('aria-current'))a.setAttribute('aria-current','true')}
      else a.removeAttribute('aria-current');
    }
  };
  const requestNav=()=>{if(!navFrame)navFrame=requestAnimationFrame(trackSections)};
  window.addEventListener('scroll',requestNav,{passive:true});
  window.addEventListener('resize',requestNav);trackSections();

  /* Dialogs */
  const theater = $('#theater'), video = $('#video'), viewer = $('#viewer');
  let back;
  function open(dialog) {
    if (dialog.open) return;
    const other = dialog === theater ? viewer : theater;
    if (other.open) other.close(); else back = document.activeElement;
    dialog.showModal();
    hold('dialog', true);
  }
  for (const d of [theater, viewer]) {
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
    d.addEventListener('close', () => {
      if (d === theater) stop();
      if (theater.open || viewer.open) return;
      hold('dialog', false);
      back?.focus({ preventScroll: true });
    });
  }

  /* Film */
  function stop() {
    if (window.stopProjection) return window.stopProjection();
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  window.playFilm = (seconds = 0) => {
    const at = clamp(Number(seconds) || 0, 0, 199);
    open(theater);
    video.focus({ preventScroll: true });
    if (window.startProjection) return window.startProjection(video, at);
    video.src = `assets/film.mp4?v=fa312abe23#t=${at}`;
    video.play().catch(() => {});
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('button[data-time],a[data-time]');
    if (!b) return;
    e.preventDefault();
    b.focus({ preventScroll: true });
    window.playFilm(b.dataset.time);
  });

  /* Stills */
  const pane = $('#pane'), still = $('#still'), zoomer = $('#zoom'), points = new Map();
  let s = 1, x = 0, y = 0, moved = 0, closer = 1;

  function paint() {
    const mx = Math.max(0, (still.offsetWidth * s - pane.clientWidth) / 2);
    const my = Math.max(0, (still.offsetHeight * s - pane.clientHeight) / 2);
    x = clamp(x, -mx, mx);
    y = clamp(y, -my, my);
    still.style.transform = `translate(${x}px,${y}px) scale(${s})`;
    pane.classList.toggle('zoomed', s > 1);
    zoomer.setAttribute('aria-pressed', s > 1);
    zoomer.setAttribute('aria-label', s > 1 ? 'Fit to screen' : 'Zoom in');
  }
  const full = () => Math.max(2, still.naturalWidth / (still.offsetWidth || 1));
  function zoom(to, px, py) {
    const r = pane.getBoundingClientRect(), next = clamp(to, 1, full());
    const cx = px === undefined ? 0 : px - r.left - r.width / 2, cy = py === undefined ? 0 : py - r.top - r.height / 2;
    x = cx - (cx - x) * next / s;
    y = cy - (cy - y) * next / s;
    s = next;
    paint();
  }
  window.openStill = (url, caption = '', from = 1) => {   // from is the zoom it opens at
    s = 1; x = y = 0; closer = from;
    points.clear();
    still.removeAttribute('src');
    still.alt = caption || 'Film still';
    still.src = url;
    $('#caption').textContent = caption;
    open(viewer);
    paint();
  };
  still.addEventListener('load', () => zoom(closer));
  addEventListener('resize', () => viewer.open && paint());
  zoomer.addEventListener('click', () => zoom(s > 1 ? 1 : full()));

  pane.addEventListener('wheel', e => { e.preventDefault(); zoom(s * Math.exp(-e.deltaY / 400), e.clientX, e.clientY); }, { passive: false });
  pane.addEventListener('pointerdown', e => {
    if (!points.size) moved = 0;
    points.set(e.pointerId, e);
    pane.setPointerCapture(e.pointerId);
  });
  pane.addEventListener('pointermove', e => {
    const was = points.get(e.pointerId);
    if (!was) return;
    const dx = e.clientX - was.clientX, dy = e.clientY - was.clientY;
    const other = [...points.values()].find(p => p.pointerId !== e.pointerId);
    points.set(e.pointerId, e);
    moved += Math.abs(dx) + Math.abs(dy);
    if (other) {
      const gap = p => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY) || 1;
      zoom(s * gap(e) / gap(was), (e.clientX + other.clientX) / 2, (e.clientY + other.clientY) / 2);
    } else if (s > 1) { x += dx; y += dy; paint(); }
  });
  for (const type of ['pointerup', 'pointercancel']) pane.addEventListener(type, e => points.delete(e.pointerId));
  pane.addEventListener('click', e => {
    if (moved > 6) return;
    const r = still.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (inside) zoom(s > 1 ? 1 : full(), e.clientX, e.clientY); else viewer.close();
  });
  viewer.addEventListener('keydown', e => {
    const pan = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key];
    if (pan) { x += pan[0]; y += pan[1]; paint(); }
    else if (e.key === '+' || e.key === '=') zoom(s * 1.4);
    else if (e.key === '-') zoom(s / 1.4);
    else if (e.key === '0') zoom(1);
    else return;
    e.preventDefault();
  });
})();
