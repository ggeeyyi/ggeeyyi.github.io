/* One silent clip, one slider, one frame number.
   "Done by hand" and "The last twelve seconds" both draw from the frame their clip is on. */
window.frameClip = (root, { last, rest, stops, auto = false, draw }) => {
  const FPS = 24;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const $ = s => root.querySelector(s);
  const film = $('video'), range = $('.cl-range'), play = $('.cl-play'), scrub = $('.cl-scrub');
  const saver = !!navigator.connection?.saveData;
  auto = auto && !saver && !matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* at is the frame on screen. It carries a fraction while the clip runs, so a drawing can move between frames. */
  let at = rest, playing = false, touched = false, moved = false, raf = 0, before = 0, loading = false;
  /* The newest frame asked for, and the one the clip is looking for. Both are empty once it gets there. */
  let want = null, sent = null;

  const request = () => { if (!raf) raf = requestAnimationFrame(paint); };

  function paint(now) {
    raf = 0;
    const dt = before ? Math.min(.25, (now - before) / 1000) : 0;   // capped, so a tab that slept does not leap
    before = now;
    if (playing) {
      if (film.error) at += dt * FPS;                  // no clip: the drawing keeps its own time
      else if (want === null && film.readyState > 1 && !film.seeking) at = film.currentTime * FPS;
      if (want === null && (film.ended || at >= last + .95)) { at = last; stop(); }
    }
    show();
    if (playing) request(); else before = 0;
  }

  function show() {
    const f = clamp(Math.floor(at + .01), 0, last);
    if (+range.value !== f) range.value = f;
    scrub.style.setProperty('--at', f / last);
    draw(clamp(at, 0, last), f);
  }

  function load() {
    if (loading) return;
    loading = true;
    film.preload = 'auto';
    film.load();
  }

  /* One seek at a time, always to the middle of a frame. A newer request waits its turn and has the last word,
     even if the clip has been set running in the meantime. */
  function cue() {
    moved = true;
    if (film.error) return;
    want = Math.floor(at);
    if (film.readyState < 1) load();
    else if (!film.seeking) seek();
  }

  function seek() {
    sent = want;
    film.currentTime = (want + .5) / FPS;
  }

  function face() {
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    play.querySelector('use').setAttribute('href', playing ? '#i-pause' : '#i-play');
  }

  function start() {
    if (!moved || at >= last - 1) { at = 0; cue(); }
    playing = true;
    face();
    load();
    run();
    request();
  }

  function run() {
    if (!film.error) film.play().catch(e => { if (e.name === 'NotAllowedError') stop(); });
  }

  function stop() {
    if (!playing) return;
    playing = false;
    film.pause();
    at = clamp(Math.floor(at + .01), 0, last);
    face();
    request();
  }

  function touch() {
    if (!touched) root.querySelectorAll('[data-live]').forEach(el => el.setAttribute('aria-live', 'polite'));
    touched = true;
  }

  function toggle() {
    touch();
    if (playing) stop(); else start();
  }

  function go(f) {
    touch();
    stop();
    at = clamp(Math.round(f), 0, last);
    cue();
    request();
  }

  play.addEventListener('click', toggle);
  range.addEventListener('input', () => go(+range.value));

  /* Arrow keys step a frame. Page Up, Page Down and Shift with an arrow go from one marked moment to the next. */
  range.addEventListener('keydown', e => {
    if (e.key === ' ') { e.preventDefault(); toggle(); return; }
    const by = { PageUp: 1, PageDown: -1 }[e.key] || (e.shiftKey && { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]);
    if (!by) return;
    e.preventDefault();
    const f = Math.floor(at + .01);
    go(by > 0 ? stops.find(s => s > f) ?? last : [...stops].reverse().find(s => s < f) ?? 0);
  });
  root.querySelectorAll('[data-at]').forEach(b => b.addEventListener('click', () => go(+b.dataset.at)));
  root.querySelectorAll('[data-time]').forEach(b => b.addEventListener('click', () => { touch(); stop(); }));   // app.js opens the film

  /* Drag the picture sideways to move through time. Tap to play or pause. */
  root.querySelectorAll('[data-drag]').forEach(el => {
    let grab = null;
    el.addEventListener('pointerdown', e => {
      if (e.button || e.target.closest('button')) return;
      grab = { x: e.clientX, at: Math.floor(at), moved: false };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', e => {
      if (!grab) return;
      const dx = e.clientX - grab.x;
      if (!grab.moved && Math.abs(dx) < 4) return;
      grab.moved = true;
      go(grab.at + dx / el.clientWidth * last);
    });
    el.addEventListener('pointerup', () => { if (grab && !grab.moved) toggle(); grab = null; });
    el.addEventListener('pointercancel', () => { grab = null; });
  });

  film.addEventListener('loadedmetadata', () => { if (want !== null) seek(); });    // until then the poster stays up
  film.addEventListener('seeked', () => {
    if (want !== sent) { seek(); return; }
    want = sent = null;
    if (playing && film.paused) run();                  // it can reach its end, and stop, while a request waits
  });
  film.addEventListener('error', () => { want = sent = null; });                   // no clip: nothing to wait for
  film.controls = false;
  film.muted = true;
  root.classList.add('is-live');
  $('.cl-time').hidden = false;
  show();

  /* Load shortly before it is needed. If it may move by itself, let it run once. */
  const near = new IntersectionObserver(list => {
    if (!list.some(e => e.isIntersecting)) return;
    near.disconnect();
    if (!saver) load();
  }, { rootMargin: '700px 0px' });
  near.observe(root);

  const watch = new IntersectionObserver(list => {
    const e = list[list.length - 1];
    if (!e.isIntersecting) stop();
    else if (e.intersectionRatio > .5 && auto && !touched && !playing && (!moved || at < last)) start();
  }, { threshold: [0, .55] });
  watch.observe(film);

  /* For a link elsewhere on the page. Open on frame f, and run from there if the clip may move by itself. */
  function open(f) {
    stop();
    touched = false;
    at = clamp(f, 0, last);
    cue();
    request();
    watch.unobserve(film);                              // observing again reports where the clip is now
    watch.observe(film);
  }

  return { go, open, toggle, get at() { return at; }, redraw: request };
};
